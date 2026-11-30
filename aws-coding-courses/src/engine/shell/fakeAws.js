// A pretend AWS account for the practice shell. `aws s3 ...`, `aws ec2 ...`,
// `aws cloudfront ...`, `aws secretsmanager ...` and `aws sts ...` behave
// like the real AWS command line (same output shapes), but everything lives
// in memory. Tutorials check this state to see if a step worked.
import { globToRegex, baseOf } from './fs';
import { search, parse as parseQuery, QueryError } from './jmespath';
import { logsMethods, LOGS_COMMANDS, CLOUDWATCH_COMMANDS, LogsCliError, LogsServiceError } from './fakeLogs';

const pad = (n, w = 2) => String(n).padStart(w, '0');
const stamp = (ms) => {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
};
const iso = (ms) => new Date(ms).toISOString().replace(/\.\d{3}Z$/, '+00:00');

class AwsError extends Error {
  constructor(code, operation, message, status = 254) {
    // The words of the command line's default error format ("Structured error output" in its user guide)
    super(`aws: [ERROR]: An error occurred (${code}) when calling the ${operation} operation: ${message}`);
    // aws s3 cp / sync / mv / rm / mb print their own lines, without the prefix
    this.plain = `An error occurred (${code}) when calling the ${operation} operation: ${message}`;
    this.code = code;
    this.status = status;
  }
}

const parseS3 = (uri) => {
  const m = uri.match(/^s3:\/\/([^/]+)\/?(.*)$/);
  return m ? { bucket: m[1], key: m[2] } : null;
};

// ---------------------------------------------------------------------------
// --output text and --output table, the way the AWS command line prints them
// ---------------------------------------------------------------------------
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isContainer = (v) => v !== null && typeof v === 'object';
// Python's words: a missing value prints as None, true as True
// A list or an object that lands in a column is written the way Python writes it: [{'Key': 'Env', 'Value': 'dev'}]
const pythonText = (v) => (Array.isArray(v) ? `[${v.map(pythonText).join(', ')}]`
  : isObject(v) ? `{${Object.entries(v).map(([k, x]) => `'${k}': ${pythonText(x)}`).join(', ')}}`
    : typeof v === 'string' ? `'${v}'` : scalarText(v));
const scalarText = (v) => (v === null || v === undefined ? 'None' : v === true ? 'True' : v === false ? 'False' : isContainer(v) ? pythonText(v) : String(v));
const byKey = ([a], [b]) => (a < b ? -1 : a > b ? 1 : 0);

// Text: tab-separated values. A list of plain values is one line; a list of
// lists is one line per inner list; an object prints its plain values in the
// alphabetical order of their keys, then each list or object inside it on
// lines that start with that key's name in capitals.
function formatText(item, out, identifier = null, scalarKeys = null) {
  if (isObject(item)) {
    const entries = Object.entries(item).sort(byKey);
    const scalars = scalarKeys === null
      ? entries.filter(([, v]) => !isContainer(v)).map(([, v]) => scalarText(v))
      : scalarKeys.map((k) => (k in item ? scalarText(item[k]) : ''));
    if (scalars.length) out(`${(identifier === null ? scalars : [identifier.toUpperCase(), ...scalars]).join('\t')}\n`);
    for (const [key, v] of entries) if (isContainer(v)) formatText(v, out, key);
  } else if (Array.isArray(item)) {
    if (!item.length) return;
    const scalarList = (elements) => {
      if (identifier !== null) for (const x of elements) out(`${identifier.toUpperCase()}\t${scalarText(x)}\n`);
      else out(`${elements.map(scalarText).join('\t')}\n`);
    };
    if (item.some(isObject)) {
      const keys = [...new Set(item.flatMap((d) => (isObject(d) ? Object.keys(d).filter((k) => !isContainer(d[k])) : [])))].sort();
      for (const element of item) formatText(element, out, identifier, keys);
    } else if (item.some(Array.isArray)) {
      const scalars = item.filter((x) => !isContainer(x));
      if (scalars.length) scalarList(scalars);
      for (const inner of item) if (isContainer(inner)) formatText(inner, out, identifier);
    } else scalarList(item);
  } else out(`${scalarText(item)}\n`);
}

// Table: a title, then one row per item. Rows that are objects get a header
// row, with the columns in the alphabetical order of their names.
function formatTable(value, title) {
  const cell = (v) => (v === null || v === undefined ? '' : isContainer(v) ? null : scalarText(v));
  let header = null;
  let rows;
  const list = Array.isArray(value) ? value : [value];
  if (list.length && list.every(isObject)) {
    header = [...new Set(list.flatMap((r) => Object.keys(r)))].sort();
    rows = list.map((r) => header.map((k) => cell(r[k])));
  } else if (list.length && list.every(Array.isArray)) rows = list.map((r) => r.map(cell));
  else rows = list.map((v) => [cell(v)]);
  if (rows.some((r) => r.includes(null))) return null; // lists inside lists: not a flat table
  const columns = Math.max(header?.length ?? 0, ...rows.map((r) => r.length), 1);
  const widths = Array.from({ length: columns }, (_, i) => Math.max(header?.[i]?.length ?? 0, ...rows.map((r) => (r[i] ?? '').length)) + 4);
  let inner = widths.reduce((a, b) => a + b, 0) + columns - 1;
  if (title.length + 2 > inner) { widths[columns - 1] += title.length + 2 - inner; inner = title.length + 2; }
  const center = (text, width) => { const left = Math.floor((width - text.length) / 2); return ' '.repeat(left) + text + ' '.repeat(width - text.length - left); };
  const rule = `+${widths.map((w) => '-'.repeat(w)).join('+')}+`;
  const lines = ['-'.repeat(inner + 2), `|${center(title, inner)}|`, rule];
  if (header) lines.push(`|${header.map((h, i) => center(h, widths[i])).join('|')}|`, rule);
  for (const r of rows) lines.push(`|${widths.map((w, i) => `  ${r[i] ?? ''}`.padEnd(w)).join('|')}|`);
  if (rows.length) lines.push(rule);
  return `${lines.join('\n')}\n`;
}

// ---------------------------------------------------------------------------
// Amazon EC2: instances, their tags and their Regions
// ---------------------------------------------------------------------------
const STATE_CODES = { pending: 0, running: 16, 'shutting-down': 32, terminated: 48, stopping: 64, stopped: 80 };
const REGION_NAME = /^[a-z]{2}(-[a-z]+)+-\d+$/;
const DRY = ['dry-run', 'no-dry-run'];
// Options this practice account refuses, with what to do instead
const NO_PAGES = Object.fromEntries(['max-items', 'page-size', 'starting-token', 'max-results', 'next-token'].map((o) => [o, 'this practice account answers in one page, so leave it out']));
const EC2_COMMANDS = {
  'describe-instances': { op: 'DescribeInstances', lists: ['instance-ids', 'filters'], flags: [...DRY, 'no-paginate'], refused: NO_PAGES },
  'describe-regions': { op: 'DescribeRegions', lists: ['region-names', 'filters'], flags: [...DRY, 'all-regions', 'no-all-regions'] },
  'stop-instances': {
    op: 'StopInstances', lists: ['instance-ids'], flags: DRY, required: ['instance-ids'],
    refused: Object.fromEntries(['force', 'hibernate', 'skip-os-shutdown'].map((o) => [o, 'this practice account only does a normal stop'])),
  },
  'start-instances': { op: 'StartInstances', lists: ['instance-ids'], flags: DRY, required: ['instance-ids'] },
  'terminate-instances': { op: 'TerminateInstances', lists: ['instance-ids'], flags: DRY, required: ['instance-ids'] },
  'create-tags': { op: 'CreateTags', lists: ['resources', 'tags'], flags: DRY, required: ['resources', 'tags'] },
  'delete-tags': { op: 'DeleteTags', lists: ['resources', 'tags'], flags: DRY, required: ['resources'] },
};
const EC2_WAITS = { 'instance-running': 'running', 'instance-stopped': 'stopped', 'instance-terminated': 'terminated' };

// A mistake in how the command was written: refused before AWS is asked (exit code 252)
class CliError extends Error {}
const CLI_USAGE = 'aws [options] <command> <subcommand> [<subcommand> ...] [parameters]\nTo see help text, you can run:\n\n  aws help\n  aws <command> help\n  aws <command> <subcommand> help\n';

// --instance-ids i-1 i-2, --filters A B: every word up to the next option belongs to the list
function ec2Options(command, args) {
  const spec = EC2_COMMANDS[command];
  const opts = {};
  const unknown = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (!a.startsWith('--')) { unknown.push(a); continue; }
    const [written, inline] = a.slice(2).split(/=(.*)/s);
    // Like the real command line, the start of an option's name is enough when only one option starts that way (--filter)
    const known = [...spec.flags, ...spec.lists, ...Object.keys(spec.refused || {})];
    const starts = known.filter((k) => written && k.startsWith(written));
    const name = known.includes(written) || starts.length !== 1 ? written : starts[0];
    if (spec.flags.includes(name)) opts[name] = true;
    else if (spec.lists.includes(name)) {
      const values = inline === undefined ? [] : [inline];
      while (i + 1 < args.length && !args[i + 1].startsWith('--')) values.push(args[++i]);
      if (!values.length) throw new CliError(`argument --${name}: expected at least one argument`);
      // An option written twice: the real command line keeps the last one only
      opts[name] = values;
    } else if (spec.refused?.[name] || spec.refused?.[name.replace(/^no-/, '')]) {
      throw new CliError(`(practice shell) --${name} isn't supported here: ${spec.refused[name] || spec.refused[name.replace(/^no-/, '')]}`);
    } else unknown.push(a);
  }
  if (unknown.length) throw new CliError(`Unknown options: ${unknown.join(', ')}`);
  const missing = (spec.required || []).filter((r) => !opts[r]);
  if (missing.length) throw new CliError(`the following arguments are required: ${missing.map((m) => `--${m}`).join(', ')}`);
  return opts;
}

// --filters Name=tag:Env,Values=dev,test   --tags Key=Owner,Value=sam   (or the same as JSON)
function structures(values, option, member, keys, listKey) {
  const out = [];
  const bad = (text) => new CliError(`Error parsing parameter '--${option}': ${text}`);
  for (const raw of values) {
    if (/^\s*[[{]/.test(raw)) {
      let parsed;
      try { parsed = JSON.parse(raw); } catch { throw bad(`Invalid JSON: ${raw}`); }
      out.push(...[].concat(parsed));
      continue;
    }
    const item = {};
    let last = null;
    for (const part of raw.split(',')) {
      const m = part.match(/^([A-Za-z][A-Za-z0-9]*)=(.*)$/s);
      if (m) {
        last = m[1];
        // Key=A,Value=1,Key=B,Value=2: two tags glued together with a comma
        if (last in item) throw bad(`Second instance of key "${last}" encountered for input:\n${raw}\nThis is often because there is a preceding "," instead of a space.`);
        item[last] = last === listKey ? [m[2]] : m[2];
      } else if (last !== null && last === listKey) item[last].push(part);
      else throw bad(`Expected: '=', received: '${part ? part[part.length - 1] : 'EOF'}' for input:\n${raw}`);
    }
    out.push(item);
  }
  out.forEach((item, i) => {
    const extra = Object.keys(item).find((k) => !keys.includes(k));
    if (extra !== undefined) throw new ParamError(`Unknown parameter in ${member}[${i}]: "${extra}", must be one of: ${keys.join(', ')}`);
  });
  return out;
}

// What the command line prints when a parameter has the wrong shape (also exit code 252)
class ParamError extends Error {}

const wildcard = (pattern) => new RegExp(`^${pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^]*').replace(/\?/g, '[^]?')}$`); // ? is "zero or one character" in the EC2 user guide
const awsTime = (ms) => new Date(ms).toISOString().replace(/\.\d{3}Z$/, '+00:00');
const hex = (text, length) => {
  let h = 2166136261;
  let out = '';
  for (let round = 0; out.length < length; round++) {
    for (const ch of `${text}${round}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
    out += h.toString(16).padStart(8, '0');
  }
  return out.slice(0, length);
};

const ec2Methods = {
  loadEc2(seed) {
    this.guard = seed.guard || {};
    this.down = seed.down || []; // Regions that can't be reached tonight
    this.ec2 = {};
    for (const [region, d] of Object.entries(seed.ec2 || {})) {
      this.ec2[region] = (d.instances || []).map((i, n) => ({
        id: i.id, type: i.type || 't3.micro', state: i.state || 'running',
        launched: new Date(i.launched || '2026-01-05T09:00:00Z').getTime(),
        stoppedAt: i.stoppedAt ? new Date(i.stoppedAt).getTime() : null,
        tags: { ...(i.tags || {}) }, az: i.az || `${region}a`, image: i.image || 'ami-0abcdef1234567890',
        privateIp: i.privateIp || `10.0.1.${10 + n}`, publicIp: i.publicIp || null,
        volume: i.volume || `vol-0${hex(i.id, 16)}`,
      }));
    }
    // The Regions that are switched on for the account
    this.regions = seed.regions || [...new Set(['us-east-1', ...Object.keys(this.ec2)])];
  },

  // Helpers for tutorial checks
  instances(region) { return this.ec2[region] || []; },
  instance(id) {
    for (const [region, list] of Object.entries(this.ec2)) {
      const found = list.find((i) => i.id === id);
      if (found) return { ...found, region };
    }
    return null;
  },

  instanceView(i, region) {
    const running = i.state === 'running';
    const view = {
      AmiLaunchIndex: 0,
      ImageId: i.image,
      InstanceId: i.id,
      InstanceType: i.type,
      LaunchTime: awsTime(i.launched),
      Monitoring: { State: 'disabled' },
      Placement: { AvailabilityZone: i.az, GroupName: '', Tenancy: 'default' },
      PrivateDnsName: `ip-${i.privateIp.replace(/\./g, '-')}.${region === 'us-east-1' ? 'ec2' : `${region}.compute`}.internal`,
      PrivateIpAddress: i.privateIp,
      ProductCodes: [],
      PublicDnsName: running && i.publicIp ? `ec2-${i.publicIp.replace(/\./g, '-')}.${region === 'us-east-1' ? 'compute-1' : `${region}.compute`}.amazonaws.com` : '',
      ...(running && i.publicIp ? { PublicIpAddress: i.publicIp } : {}),
      State: { Code: STATE_CODES[i.state], Name: i.state },
      StateTransitionReason: i.stoppedAt && i.state !== 'running' ? `User initiated (${stamp(i.stoppedAt)} GMT)` : '',
      SubnetId: `subnet-0${hex(i.az, 16)}`,
      VpcId: `vpc-0${hex(region, 16)}`,
      Architecture: 'x86_64',
      BlockDeviceMappings: i.state === 'terminated' ? [] : [{ DeviceName: '/dev/xvda', Ebs: { AttachTime: awsTime(i.launched), DeleteOnTermination: true, Status: 'attached', VolumeId: i.volume } }],
      EbsOptimized: false,
      RootDeviceName: '/dev/xvda',
      RootDeviceType: 'ebs',
      SecurityGroups: i.state === 'terminated' ? [] : [{ GroupName: 'default', GroupId: `sg-0${hex(`sg${region}`, 16)}` }],
    };
    // An instance without tags has no Tags key at all, as in real EC2
    if (Object.keys(i.tags).length) view.Tags = Object.entries(i.tags).map(([Key, Value]) => ({ Key, Value }));
    return view;
  },

  // The instances behind a list of IDs, or the error the real service gives
  resolve(region, ids, op) {
    const malformed = ids.find((id) => !/^i-([0-9a-f]{8}|[0-9a-f]{17})$/.test(id));
    if (malformed !== undefined) throw new AwsError('InvalidInstanceID.Malformed', op, `Invalid id: "${malformed}"`);
    const here = this.instances(region);
    const missing = ids.filter((id) => !here.some((i) => i.id === id));
    if (missing.length) {
      const elsewhere = this.instance(missing[0]);
      const e = new AwsError('InvalidInstanceID.NotFound', op, missing.length === 1 ? `The instance ID '${missing[0]}' does not exist` : `The instance IDs '${missing.join(', ')}' do not exist`);
      if (elsewhere) e.hint = `(practice shell: ${missing[0]} is in ${elsewhere.region}, and this command asked ${region}. Add --region ${elsewhere.region})`;
      throw e;
    }
    return ids.map((id) => here.find((i) => i.id === id));
  },

  // The practice sign-in may be limited to instances with certain tags, or
  // refused an action altogether:
  // scenario.aws.guard = { 'ec2:StopInstances': { Env: 'dev' }, 'ec2:TerminateInstances': false, 'ec2:CreateTags': 'RequestLimitExceeded' }
  authorize(action, op, region, targets) {
    const rule = this.guard[action];
    if (rule === undefined || rule === true) return;
    // A text rule is an error code the service answers with instead, e.g. 'RequestLimitExceeded'
    if (typeof rule === 'string') throw new AwsError(rule, op, rule === 'RequestLimitExceeded' ? 'Request limit exceeded.' : 'The request failed.');
    const refused = targets.find((i) => rule === false || Object.entries(rule).some(([k, v]) => i.tags[k] !== v));
    if (refused) {
      throw new AwsError('UnauthorizedOperation', op, `You are not authorized to perform this operation. User: arn:aws:iam::${this.account}:user/learner is not authorized to perform: ${action} on resource: arn:aws:ec2:${region}:${this.account}:instance/${refused.id} because no identity-based policy allows the ${action} action`);
    }
  },

  runEc2(ctx, command, args, { region, now, print }) {
    if (command === 'wait') {
      const [what, ...rest] = args;
      if (!EC2_WAITS[what]) throw new CliError(`(practice shell) "aws ec2 wait ${what ?? ''}" isn't here. It knows: ${Object.keys(EC2_WAITS).join(', ')}`);
      const opts = ec2Options('start-instances', rest);
      const stuck = this.resolve(region, opts['instance-ids'], 'DescribeInstances').find((i) => i.state !== EC2_WAITS[what]);
      if (stuck) { ctx.err(`\nWaiter ${what.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join('')} failed: ${stuck.id} is ${stuck.state} (practice shell: nothing here changes while you wait)\n`); return 255; }
      return 0;
    }
    const spec = EC2_COMMANDS[command];
    const opts = ec2Options(command, args);
    const dry = () => { if (opts['dry-run'] && !opts['no-dry-run']) throw new AwsError('DryRunOperation', spec.op, 'Request would have succeeded, but DryRun flag is set.'); };

    switch (command) {
      case 'describe-regions': {
        dry();
        const filters = structures(opts.filters || [], 'filters', 'Filters', ['Name', 'Values'], 'Values');
        const getters = { 'region-name': (r) => r, endpoint: (r) => `ec2.${r}.amazonaws.com`, 'opt-in-status': () => 'opt-in-not-required' };
        const names = this.regions.filter((r) => !opts['region-names'] || opts['region-names'].includes(r)).filter((r) => filters.every((f) => {
          if (!getters[f.Name]) throw new AwsError('InvalidParameterValue', spec.op, `The filter '${f.Name}' is invalid`);
          return (f.Values || []).some((v) => wildcard(v).test(getters[f.Name](r)));
        }));
        const unknown = (opts['region-names'] || []).find((r) => !this.regions.includes(r));
        if (unknown) throw new AwsError('InvalidParameterValue', spec.op, `Invalid region name '${unknown}' (practice shell: this account's Regions are ${this.regions.join(', ')})`);
        return print({ Regions: names.map((r) => ({ Endpoint: `ec2.${r}.amazonaws.com`, RegionName: r, OptInStatus: 'opt-in-not-required' })) }, spec.op);
      }
      case 'describe-instances': {
        const filters = structures(opts.filters || [], 'filters', 'Filters', ['Name', 'Values'], 'Values');
        const getters = {
          'instance-state-name': (i) => i.state, 'instance-state-code': (i) => String(STATE_CODES[i.state]), 'instance-type': (i) => i.type,
          'instance-id': (i) => i.id, 'availability-zone': (i) => i.az, 'image-id': (i) => i.image,
          'launch-time': (i) => new Date(i.launched).toISOString(), 'tag-key': (i) => Object.keys(i.tags),
        };
        for (const f of filters) {
          if (!f.Name) throw new ParamError('Missing required parameter in Filters: "Name" (write each filter as Name=...,Values=...)');
          if (!f.Values || !f.Values.length) throw new CliError(`(practice shell) the filter ${f.Name} has no Values. Write it as Name=${f.Name},Values=...`);
          if (!f.Name.startsWith('tag:') && !getters[f.Name]) throw new AwsError('InvalidParameterValue', spec.op, `The filter '${f.Name}' is invalid`);
        }
        const wanted = opts['instance-ids'] ? this.resolve(region, opts['instance-ids'], spec.op) : this.instances(region);
        dry();
        const found = wanted.filter((i) => filters.every((f) => {
          const actual = [].concat(f.Name.startsWith('tag:') ? i.tags[f.Name.slice(4)] ?? [] : getters[f.Name](i));
          return (f.Values || []).some((v) => actual.some((a) => wildcard(v).test(a)));
        }));
        return print({
          Reservations: found.map((i) => ({ Groups: [], Instances: [this.instanceView(i, region)], OwnerId: this.account, ReservationId: `r-0${hex(`r${i.id}`, 16)}` })),
        }, spec.op);
      }
      case 'stop-instances':
      case 'start-instances':
      case 'terminate-instances': {
        const targets = this.resolve(region, opts['instance-ids'], spec.op);
        this.authorize(`ec2:${spec.op}`, spec.op, region, targets);
        const verb = command.split('-')[0];
        const blocked = targets.find((i) => (verb === 'stop' || verb === 'start') && (i.state === 'terminated' || i.state === 'shutting-down'));
        if (blocked) throw new AwsError('IncorrectInstanceState', spec.op, `The instance '${blocked.id}' is not in a state from which it can be ${verb === 'stop' ? 'stopped' : 'started'}.`);
        dry();
        // What the answer says (the state the instance moves through), and where
        // the instance ends up. The practice account finishes the change at once.
        const [during, after] = { stop: ['stopping', 'stopped'], start: ['pending', 'running'], terminate: ['shutting-down', 'terminated'] }[verb];
        const changes = targets.map((i) => {
          const previous = i.state;
          const changed = previous !== after;
          if (changed) {
            i.state = after;
            if (verb === 'start') { i.launched = now; i.stoppedAt = null; } else i.stoppedAt = now;
          }
          const current = changed ? during : after;
          return { InstanceId: i.id, CurrentState: { Code: STATE_CODES[current], Name: current }, PreviousState: { Code: STATE_CODES[previous], Name: previous } };
        });
        return print({ [`${{ stop: 'Stopping', start: 'Starting', terminate: 'Terminating' }[verb]}Instances`]: changes }, spec.op);
      }
      case 'create-tags':
      case 'delete-tags': {
        const adding = command === 'create-tags';
        const tags = structures(opts.tags || [], 'tags', 'Tags', ['Key', 'Value'], null);
        tags.forEach((t, n) => { if (t.Key === undefined) throw new ParamError(`Missing required parameter in Tags[${n}]: "Key" (write each tag as Key=...,Value=...)`); });
        const other = opts.resources.find((id) => !id.startsWith('i-'));
        if (other !== undefined) throw new CliError(`(practice shell) "${other}" isn't an instance ID. This practice account tags EC2 instances only (IDs that start with i-)`);
        const targets = this.resolve(region, opts.resources, spec.op);
        const reserved = tags.find((t) => /^aws:/i.test(t.Key));
        if (reserved) throw new AwsError('InvalidParameterValue', spec.op, `Tag keys starting with 'aws:' are reserved for internal use`);
        this.authorize(`ec2:${spec.op}`, spec.op, region, targets);
        dry();
        for (const i of targets) {
          if (adding) for (const t of tags) i.tags[t.Key] = t.Value ?? '';
          else if (!tags.length) i.tags = {};
          else for (const t of tags) if (t.Value === undefined || i.tags[t.Key] === t.Value) delete i.tags[t.Key];
        }
        return 0; // like the real commands: no output
      }
      default: throw new CliError(`(practice shell) "aws ec2 ${command}" is missing its handler`);
    }
  },
};

export class FakeAws {
  constructor(seed = {}) {
    this.account = seed.account || '123456789012';
    this.configured = seed.configured !== false;
    this.buckets = {};
    for (const [name, objects] of Object.entries(seed.buckets || {})) {
      this.buckets[name] = { created: Date.now() - 30 * 864e5, objects: {} };
      for (const [key, spec] of Object.entries(objects || {})) {
        const o = typeof spec === 'string' ? { body: spec } : spec;
        this.buckets[name].objects[key] = { body: o.body ?? '', size: o.size ?? (o.body ?? '').length, mtime: o.mtime ?? Date.now(), cacheControl: o.cacheControl, contentType: o.contentType };
      }
    }
    this.distributions = {};
    for (const [id, d] of Object.entries(seed.distributions || {})) {
      this.distributions[id] = { domain: d.domain || `${id.toLowerCase()}.cloudfront.net`, aliases: d.aliases || [], origin: d.origin || '', invalidations: [] };
    }
    this.secrets = { ...(seed.secrets || {}) };
    this.loadEc2(seed);
    this.loadLogs(seed);
    this.calls = []; // every aws command run, for tutorial checks
    this.counter = 0;
  }

  run(ctx) {
    const argv = [...ctx.args];
    const global = { output: 'json', query: null, region: null };
    const rest = [];
    for (let i = 0; i < argv.length; i++) {
      const a = argv[i];
      const [name, inline] = a.split(/=(.*)/s);
      const value = () => inline ?? argv[++i];
      if (name === '--output') global.output = value();
      else if (name === '--query') global.query = value();
      else if (name === '--region') global.region = value();
      else if (name === '--profile' || name === '--endpoint-url' || name === '--color') value();
      else if (a === '--no-cli-pager' || a === '--no-paginate') continue;
      else rest.push(a);
    }
    // A command written wrong ends with 252. The words follow awscli/errorhandler.py:
    // "An error occurred (ParamValidation): ..." (argparse's own complaints end with the
    // usage text), and for unknown options the usage text first, then the message.
    // Messages of the practice shell itself stay plain.
    const refuse = (message) => {
      if (message.startsWith('(practice shell)')) ctx.err(`\naws: [ERROR]: ${message}\n`);
      else if (message.startsWith('Unknown options:')) ctx.err(`\nusage: ${CLI_USAGE}\naws: [ERROR]: ${message}\n`);
      else ctx.err(`\naws: [ERROR]: An error occurred (ParamValidation): ${message}${/^(argument |the following arguments)/.test(message) ? `\n\nusage: ${CLI_USAGE.trimEnd()}` : ''}\n`);
      return 252;
    };
    if (global.output === undefined || global.query === undefined || global.region === undefined) return refuse(`argument ${argv[argv.length - 1]}: expected one argument`);
    if (!['json', 'text', 'table', 'off'].includes(global.output)) {
      return refuse(['yaml', 'yaml-stream'].includes(global.output)
        ? `(practice shell) --output ${global.output} isn't supported here. Use json, text or table.`
        : `argument --output: Invalid choice, valid choices are:\n\njson\ntext\ntable\nyaml\nyaml-stream\noff`);
    }
    // A --query that can't be read is refused before AWS is asked
    if (global.query !== null) {
      try { parseQuery(global.query); } catch (e) {
        if (e instanceof QueryError) return refuse(`Bad value for --query ${global.query}: ${e.message}`);
        throw e;
      }
    }
    if (rest[0] === '--version') { ctx.out('aws-cli/2.42.5 Python/3.13.9 Linux/6.1.0-amzn exe/x86_64 (practice shell)\n'); return 0; }
    const [service, command, ...args] = rest;
    if (!service || service === 'help') {
      ctx.err('usage: aws [options] <command> <subcommand> [parameters]\nThis practice account supports: s3, ec2, logs, cloudwatch, cloudfront, secretsmanager, sts\n');
      return 252;
    }
    // The Region asked: --region, else the environment, else the configured default
    // (like any program, aws only sees variables that are exported or written in front of the command)
    const env = (name) => (ctx.shell.exported.has(name) && ctx.shell.vars[name] ? ctx.shell.vars[name] : undefined);
    const region = global.region ?? env('AWS_REGION') ?? env('AWS_DEFAULT_REGION') ?? 'us-east-1';
    this.calls.push({ service, command, args, region });
    if (!this.configured && service !== 'configure') {
      ctx.err('Unable to locate credentials. You can configure credentials by running "aws configure".\n');
      return 253;
    }
    const opts = parseOptions(args);
    const now = ctx.shell.now().getTime();
    // Prints an answer the way --query and --output ask. `title` heads a table.
    const print = (value, title = '') => {
      const v = global.query === null ? value : search(global.query, value);
      if (global.output === 'off') return 0;
      if (global.output === 'text') formatText(v, ctx.out);
      else if (global.output === 'table') {
        const table = formatTable(v, title);
        if (table === null) { ctx.err('\naws: [ERROR]: (practice shell) --output table needs rows of plain values here. Add a --query that picks the columns, such as "Reservations[].Instances[].{ID: InstanceId, State: State.Name}" or "Regions[].{Name: RegionName}"\n'); return 255; }
        ctx.out(table);
      } else ctx.out(`${JSON.stringify(v, null, 4)}\n`);
      return 0;
    };
    try {
      if (service === 'ec2') {
        if (command !== 'wait' && !EC2_COMMANDS[command]) {
          throw new CliError(`(practice shell) "aws ec2 ${command ?? ''}" isn't in this pretend account. Its ec2 commands: ${Object.keys(EC2_COMMANDS).join(', ')}, wait ${Object.keys(EC2_WAITS).join(' | ')}. Launching an instance is for the Build step, on your own account.`);
        }
        if (!REGION_NAME.test(region) || this.down.includes(region)) {
          ctx.err(`\naws: [ERROR]: Could not connect to the endpoint URL: "https://ec2.${region}.amazonaws.com/"\n${this.down.includes(region) ? '' : `(practice shell: "${region}" isn't the name of a Region. This account uses ${this.regions.join(', ')})\n`}`);
          return 255;
        }
        return this.runEc2(ctx, command, args, { region, now, print });
      }
      if (service === 'logs' || service === 'cloudwatch') {
        const known = service === 'logs' ? LOGS_COMMANDS : CLOUDWATCH_COMMANDS;
        if (!known[command]) throw new CliError(`(practice shell) "aws ${service} ${command ?? ''}" isn't in this pretend account. Its ${service} commands: ${Object.keys(known).join(', ')}.`);
        if (!REGION_NAME.test(region) || this.down.includes(region)) {
          ctx.err(`\naws: [ERROR]: Could not connect to the endpoint URL: "https://${service === 'logs' ? 'logs' : 'monitoring'}.${region}.amazonaws.com/"\n${this.down.includes(region) ? '' : `(practice shell: "${region}" isn't the name of a Region. This account uses ${this.regions.join(', ')})\n`}`);
          return 255;
        }
        return service === 'logs' ? this.runLogs(ctx, command, args, { region, now, print }) : this.runCloudwatch(ctx, command, args, { region, now, print });
      }
      switch (`${service} ${command}`) {
        case 'sts get-caller-identity':
          return print({ UserId: 'AIDAPRACTICELEARNER', Account: this.account, Arn: `arn:aws:iam::${this.account}:user/learner` });
        case 'configure get': {
          const value = { region, output: 'json' }[args[0]];
          if (value === undefined) return args[0] ? 1 : refuse('the following arguments are required: varname');
          ctx.out(`${value}\n`);
          return 0;
        }
        case 'configure list':
        case 'configure undefined':
          ctx.out(`      Name                    Value             Type    Location\n      ----                    -----             ----    --------\n   profile                <not set>             None    None\naccess_key     ****************LRNR shared-credentials-file\nsecret_key     ****************LRNR shared-credentials-file\n    region                us-east-1      config-file    ~/.aws/config\n`);
          return 0;
        case 's3 ls': return this.s3ls(ctx, opts, now);
        case 's3 mb': {
          const t = parseS3(opts._[0] || '');
          if (!t) throw new UsageErr('aws s3 mb s3://bucket-name');
          if (this.buckets[t.bucket]) throw new AwsError('BucketAlreadyOwnedByYou', 'CreateBucket', 'Your previous request to create the named bucket succeeded and you already own it.', 1);
          this.buckets[t.bucket] = { created: now, objects: {} };
          ctx.out(`make_bucket: ${t.bucket}\n`);
          return 0;
        }
        case 's3 cp': return this.s3cp(ctx, opts, now);
        case 's3 mv': {
          const status = this.s3cp(ctx, opts, now, 'move');
          return status;
        }
        case 's3 sync': return this.s3sync(ctx, opts, now);
        case 's3 rm': return this.s3rm(ctx, opts);
        case 'cloudfront create-invalidation': {
          // Like the real command line: a missing parameter is refused (252) before AWS is asked
          if (!opts['distribution-id']) throw new UsageErr('aws cloudfront create-invalidation --distribution-id ID --paths "/*"\n\naws: error: the following arguments are required: --distribution-id');
          const paths = opts.paths ? [].concat(opts.paths).flatMap((p) => p.split(/\s+/)).filter(Boolean) : [];
          // The real one's words (aws-cli 2.42, run without --paths), also exit code 252
          if (!paths.length) { ctx.err('\nParameter validation failed:\nMissing required parameter in input: "InvalidationBatch"\n(practice shell: add --paths "/*")\n'); return 252; }
          const d = this.distribution(opts['distribution-id'], 'CreateInvalidation');
          const id = `I${(++this.counter).toString().padStart(3, '0')}PRACTICE${Math.floor(now / 1000) % 100000}`;
          const inv = { Id: id, Status: 'InProgress', CreateTime: iso(now), InvalidationBatch: { Paths: { Quantity: paths.length, Items: paths }, CallerReference: `cli-${Math.floor(now / 1000)}` } };
          d.invalidations.push(inv);
          return print({ Location: `https://cloudfront.amazonaws.com/2020-05-31/distribution/${opts['distribution-id']}/invalidation/${id}`, Invalidation: inv });
        }
        case 'cloudfront get-invalidation': {
          if (!opts['distribution-id'] || !opts.id) throw new UsageErr(`aws cloudfront get-invalidation --distribution-id ID --id INVALIDATION_ID\n\naws: error: the following arguments are required: ${!opts['distribution-id'] ? '--distribution-id' : '--id'}`);
          const d = this.distribution(opts['distribution-id'], 'GetInvalidation');
          const inv = d.invalidations.find((x) => x.Id === opts.id);
          if (!inv) throw new AwsError('NoSuchInvalidation', 'GetInvalidation', 'The specified invalidation does not exist.');
          inv.Status = 'Completed';
          return print({ Invalidation: inv });
        }
        case 'cloudfront list-distributions':
          return print({ DistributionList: { Items: Object.entries(this.distributions).map(([Id, d]) => ({ Id, DomainName: d.domain, Aliases: { Quantity: d.aliases.length, Items: d.aliases }, Status: 'Deployed' })) } });
        case 'secretsmanager get-secret-value': {
          const id = opts['secret-id'];
          if (!(id in this.secrets)) throw new AwsError('ResourceNotFoundException', 'GetSecretValue', "Secrets Manager can't find the specified secret.");
          return print({ ARN: `arn:aws:secretsmanager:us-east-1:${this.account}:secret:${id}-AbCdEf`, Name: id, VersionId: 'practice-v1', SecretString: this.secrets[id], VersionStages: ['AWSCURRENT'], CreatedDate: iso(now) });
        }
        case 'secretsmanager create-secret': {
          const name = opts.name;
          if (!name) throw new UsageErr('aws secretsmanager create-secret --name NAME --secret-string VALUE');
          if (name in this.secrets) throw new AwsError('ResourceExistsException', 'CreateSecret', `The operation failed because the secret ${name} already exists.`);
          this.secrets[name] = opts['secret-string'] ?? '';
          return print({ ARN: `arn:aws:secretsmanager:us-east-1:${this.account}:secret:${name}-AbCdEf`, Name: name, VersionId: 'practice-v1' });
        }
        case 'secretsmanager put-secret-value': {
          const id = opts['secret-id'];
          if (!(id in this.secrets)) throw new AwsError('ResourceNotFoundException', 'PutSecretValue', "Secrets Manager can't find the specified secret.");
          this.secrets[id] = opts['secret-string'] ?? '';
          return print({ ARN: `arn:aws:secretsmanager:us-east-1:${this.account}:secret:${id}-AbCdEf`, Name: id, VersionId: 'practice-v2', VersionStages: ['AWSCURRENT'] });
        }
        case 'secretsmanager list-secrets':
          return print({ SecretList: Object.keys(this.secrets).map((Name) => ({ Name })) });
        default:
          ctx.err(`aws: (practice shell) "aws ${service} ${command ?? ''}" isn't in this pretend account. It supports s3 (ls, mb, cp, mv, sync, rm), ec2 (${Object.keys(EC2_COMMANDS).join(', ')}, wait), logs (${Object.keys(LOGS_COMMANDS).join(', ')}), cloudwatch (${Object.keys(CLOUDWATCH_COMMANDS).join(', ')}), cloudfront (create-invalidation, get-invalidation, list-distributions), secretsmanager (get-secret-value, create-secret, put-secret-value, list-secrets) and sts get-caller-identity.\n`);
          return 252;
      }
    } catch (e) {
      if (e instanceof AwsError) { ctx.err(`\n${service === 's3' ? e.plain : e.message}\n${e.hint ? `${e.hint}\n` : ''}`); return e.status; }
      if (e instanceof LogsServiceError) { ctx.err(`\n${e.message}\n`); return e.status; }
      if (e instanceof LogsCliError) return refuse(e.message);
      if (e instanceof UsageErr) { ctx.err(`usage: ${e.message}\n`); return 252; }
      if (e instanceof CliError) return refuse(e.message);
      if (e instanceof ParamError) return refuse(`Parameter validation failed:\n${e.message}`);
      // A --query that reads fine but can't be worked out on this answer (a function given the wrong kind of value)
      if (e instanceof QueryError) { ctx.err(`\naws: [ERROR]: ${e.message}\n`); return 255; }
      throw e;
    }
  }

  distribution(id, op) {
    const d = this.distributions[id];
    if (!d) throw new AwsError('NoSuchDistribution', op, 'The specified distribution does not exist.');
    return d;
  }

  bucket(name, op) {
    const b = this.buckets[name];
    if (!b) throw new AwsError('NoSuchBucket', op, 'The specified bucket does not exist', 1);
    return b;
  }

  s3ls(ctx, opts, now) {
    const target = opts._[0];
    if (!target) {
      for (const [name, b] of Object.entries(this.buckets).sort()) ctx.out(`${stamp(b.created)} ${name}\n`);
      return 0;
    }
    const t = parseS3(target);
    if (!t) throw new UsageErr('aws s3 ls s3://bucket/prefix/');
    const b = this.bucket(t.bucket, 'ListObjectsV2');
    const keys = Object.keys(b.objects).filter((k) => k.startsWith(t.key)).sort();
    const human = (n) => (n < 1024 ? `${n} Bytes` : n < 1024 ** 2 ? `${(n / 1024).toFixed(1)} KiB` : `${(n / 1024 ** 2).toFixed(1)} MiB`);
    const size = (n) => (opts['human-readable'] ? human(n).padStart(10) : String(n).padStart(10));
    let total = 0;
    if (opts.recursive) {
      for (const k of keys) { const o = b.objects[k]; total += o.size; ctx.out(`${stamp(o.mtime)} ${size(o.size)} ${k}\n`); }
    } else {
      const prefixLen = t.key.endsWith('/') || !t.key ? t.key.length : t.key.lastIndexOf('/') + 1;
      const dirs = new Set();
      const files = [];
      for (const k of keys) {
        const tail = k.slice(prefixLen);
        if (tail.includes('/')) dirs.add(tail.slice(0, tail.indexOf('/') + 1));
        else files.push(k);
      }
      for (const d of [...dirs].sort()) ctx.out(`                           PRE ${d}\n`);
      for (const k of files) { const o = b.objects[k]; total += o.size; ctx.out(`${stamp(o.mtime)} ${size(o.size)} ${k.slice(prefixLen)}\n`); }
      if (!keys.length && t.key) return 1;
    }
    if (opts.summarize) ctx.out(`\nTotal Objects: ${keys.length}\n   Total Size: ${opts['human-readable'] ? human(total) : total}\n`);
    void now;
    return 0;
  }

  putObject(t, body, opts, now) {
    const b = this.bucket(t.bucket, 'PutObject');
    b.objects[t.key] = { body, size: body.length, mtime: now, cacheControl: opts['cache-control'], contentType: opts['content-type'] };
  }

  s3cp(ctx, opts, now, mode = 'copy') {
    const [src, dest] = opts._;
    if (!src || !dest) throw new UsageErr(`aws s3 ${mode === 'move' ? 'mv' : 'cp'} <LocalPath> <S3Uri> or <S3Uri> <LocalPath>`);
    const { fs } = ctx;
    const s3Src = parseS3(src);
    const s3Dest = parseS3(dest);
    const verb = (v) => (opts.dryrun ? `(dryrun) ${v}` : v);
    const say = (s) => { if (!opts.quiet && !opts['only-show-errors']) ctx.out(`${s}\n`); };
    if (!s3Src && s3Dest) {
      if (!fs.exists(src)) { ctx.err(`\nThe user-provided path ${src} does not exist.\n`); return 255; }
      if (fs.isDir(src)) {
        if (!opts.recursive) { ctx.err(`\nupload failed: ${src} to ${dest} [Errno 21] Is a directory: '${src}'\n`); return 1; }
        const base = fs.resolve(src);
        for (const { path, node } of fs.walk(src)) {
          if (node.type !== 'file') continue;
          const rel = path.slice(base.length + 1);
          const key = `${s3Dest.key.replace(/\/?$/, s3Dest.key ? '/' : '')}${rel}`;
          if (!opts.dryrun) this.putObject({ bucket: s3Dest.bucket, key }, node.content, opts, now);
          say(verb(`upload: ${src.replace(/\/$/, '')}/${rel} to s3://${s3Dest.bucket}/${key}`));
        }
        if (mode === 'move' && !opts.dryrun) fs.remove(src, { recursive: true });
        return 0;
      }
      this.bucket(s3Dest.bucket, 'PutObject');
      const key = !s3Dest.key || s3Dest.key.endsWith('/') ? `${s3Dest.key}${baseOf(fs.resolve(src))}` : s3Dest.key;
      if (!opts.dryrun) this.putObject({ bucket: s3Dest.bucket, key }, fs.read(src), opts, now);
      say(verb(`${mode === 'move' ? 'move' : 'upload'}: ${src.startsWith('/') || src.startsWith('.') ? src : `./${src}`} to s3://${s3Dest.bucket}/${key}`));
      if (mode === 'move' && !opts.dryrun) fs.remove(src);
      return 0;
    }
    if (s3Src && !s3Dest) {
      const b = this.bucket(s3Src.bucket, 'GetObject');
      const o = b.objects[s3Src.key];
      if (!o) { ctx.err('fatal error: An error occurred (404) when calling the HeadObject operation: Key "' + s3Src.key + '" does not exist\n'); return 1; }
      const target = dest === '-' ? null : fs.isDir(dest) ? `${dest.replace(/\/$/, '')}/${baseOf('/' + s3Src.key)}` : dest;
      if (target === null) { ctx.out(o.body); return 0; }
      if (!opts.dryrun) fs.write(target, o.body);
      say(verb(`download: ${src} to ${target}`));
      return 0;
    }
    if (s3Src && s3Dest) {
      const o = this.bucket(s3Src.bucket, 'CopyObject').objects[s3Src.key];
      if (!o) { ctx.err(`fatal error: Key "${s3Src.key}" does not exist\n`); return 1; }
      if (!opts.dryrun) this.putObject(s3Dest, o.body, opts, now);
      say(verb(`copy: ${src} to ${dest}`));
      return 0;
    }
    throw new UsageErr('aws s3 cp <LocalPath> <S3Uri> or <S3Uri> <LocalPath>');
  }

  s3sync(ctx, opts, now) {
    const [src, dest] = opts._;
    const { fs } = ctx;
    const s3Dest = parseS3(dest || '');
    if (!src || !s3Dest || parseS3(src)) throw new UsageErr('aws s3 sync <LocalPath> <S3Uri> (this practice shell syncs local folders up to S3)');
    if (!fs.isDir(src)) { ctx.err(`\nThe user-provided path ${src} does not exist.\n`); return 255; }
    const b = this.bucket(s3Dest.bucket, 'ListObjectsV2');
    const prefix = s3Dest.key ? s3Dest.key.replace(/\/?$/, '/') : '';
    const excludes = [].concat(opts.exclude || []).map((p) => new RegExp(globToRegex(p).source.replace(/\[\^\/\]\*/g, '.*')));
    const includes = [].concat(opts.include || []).map((p) => new RegExp(globToRegex(p).source.replace(/\[\^\/\]\*/g, '.*')));
    const skipped = (rel) => excludes.some((r) => r.test(rel)) && !includes.some((r) => r.test(rel));
    const base = fs.resolve(src);
    const seen = new Set();
    const say = (s) => { if (!opts.quiet && !opts['only-show-errors']) ctx.out(`${opts.dryrun ? '(dryrun) ' : ''}${s}\n`); };
    for (const { path, node } of fs.walk(src)) {
      if (node.type !== 'file') continue;
      const rel = path.slice(base.length + 1);
      if (skipped(rel)) continue;
      const key = prefix + rel;
      seen.add(key);
      const existing = b.objects[key];
      if (existing && existing.body === node.content) continue;
      if (!opts.dryrun) this.putObject({ bucket: s3Dest.bucket, key }, node.content, opts, now);
      say(`upload: ${src.replace(/\/$/, '')}/${rel} to s3://${s3Dest.bucket}/${key}`);
    }
    if (opts.delete) {
      for (const key of Object.keys(b.objects).sort()) {
        if (!key.startsWith(prefix) || seen.has(key) || skipped(key.slice(prefix.length))) continue;
        if (!opts.dryrun) delete b.objects[key];
        say(`delete: s3://${s3Dest.bucket}/${key}`);
      }
    }
    return 0;
  }

  s3rm(ctx, opts) {
    const t = parseS3(opts._[0] || '');
    if (!t) throw new UsageErr('aws s3 rm s3://bucket/key');
    const b = this.bucket(t.bucket, 'DeleteObject');
    const keys = opts.recursive ? Object.keys(b.objects).filter((k) => k.startsWith(t.key)).sort() : [t.key];
    for (const k of keys) {
      if (!opts.dryrun) delete b.objects[k];
      if (!opts.quiet) ctx.out(`${opts.dryrun ? '(dryrun) ' : ''}delete: s3://${t.bucket}/${k}\n`);
    }
    return 0;
  }

  // Helpers for tutorial checks
  objects(bucket) { return this.buckets[bucket]?.objects ?? {}; }
  keys(bucket, prefix = '') { return Object.keys(this.objects(bucket)).filter((k) => k.startsWith(prefix)).sort(); }
}

Object.assign(FakeAws.prototype, ec2Methods, logsMethods);

class UsageErr extends Error {}

// --flag value / --flag=value / --boolean, positional in _
function parseOptions(args) {
  const BOOL = new Set(['recursive', 'delete', 'dryrun', 'quiet', 'only-show-errors', 'human-readable', 'summarize', 'exact-timestamps', 'no-progress']);
  const out = { _: [] };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a.startsWith('--')) {
      const [k, inline] = a.slice(2).split(/=(.*)/s);
      if (BOOL.has(k)) { out[k] = true; continue; }
      let v = inline ?? args[++i];
      // --paths takes several values: --paths /index.html /about.html
      if (k === 'paths') {
        const vals = [v];
        while (args[i + 1] && !args[i + 1].startsWith('--')) vals.push(args[++i]);
        v = vals;
      }
      if (k in out && (k === 'exclude' || k === 'include')) out[k] = [].concat(out[k], v);
      else out[k] = v;
    } else out._.push(a);
  }
  return out;
}
