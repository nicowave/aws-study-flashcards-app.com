// The pretend account's Amazon CloudWatch Logs (`aws logs ...`) and CloudWatch
// metrics and alarms (`aws cloudwatch ...`). Shapes and rules follow the AWS CLI
// 2.42 command reference and the CloudWatch Logs API reference as read on
// 2026-11-30: log events are { timestamp (ms), message }, times on the wire are
// milliseconds since 1970 (UTC), put-log-events ignores the sequence token,
// filter patterns are case sensitive.
//
// scenario.aws.logs = {
//   '/studyapp/web': { created: '2026-11-02T10:00:00Z', retention: 30, region: 'us-east-1',
//                      streams: { 'studyapp-web-1': [['2026-11-30T14:10:00Z', 'ERROR db timeout'], ...] } } }
// scenario.aws.metrics = [{ namespace, name, dimensions: { App: 'studyapp' }, unit, points: [['2026-11-30T14:00:00Z', 3]] }]
// scenario.aws.alarms = [{ AlarmName, ... }] (as put-metric-alarm stores them)
//
// Errors the services answer with use the error code and the description the
// API reference gives for it ("The specified resource does not exist."); the
// live service's sentence may name the thing more precisely.

export class LogsCliError extends Error {}
export class LogsServiceError extends Error {
  constructor(code, operation, message) {
    super(`aws: [ERROR]: An error occurred (${code}) when calling the ${operation} operation: ${message}`);
    this.code = code;
    this.status = 254;
  }
}

const NOT_FOUND = 'The specified resource does not exist.';
const EXISTS = 'The specified resource already exists.';
const BAD_PARAM = 'A parameter is specified incorrectly.';
const DAY = 864e5;
const RETENTION = [1, 3, 5, 7, 14, 30, 60, 90, 120, 150, 180, 365, 400, 545, 731, 1096, 1827, 2192, 2557, 2922, 3288, 3653];
const GROUP_NAME = /^[.\-_/#A-Za-z0-9]{1,512}$/;
const UNITS = ['Seconds', 'Microseconds', 'Milliseconds', 'Bytes', 'Kilobytes', 'Megabytes', 'Gigabytes', 'Terabytes', 'Bits', 'Kilobits', 'Megabits', 'Gigabits', 'Terabits', 'Percent', 'Count',
  'Bytes/Second', 'Kilobytes/Second', 'Megabytes/Second', 'Gigabytes/Second', 'Terabytes/Second', 'Bits/Second', 'Kilobits/Second', 'Megabits/Second', 'Gigabits/Second', 'Terabits/Second', 'Count/Second', 'None'];
const STATISTICS = ['SampleCount', 'Average', 'Sum', 'Minimum', 'Maximum'];
const OPERATORS = ['GreaterThanOrEqualToThreshold', 'GreaterThanThreshold', 'LessThanThreshold', 'LessThanOrEqualToThreshold'];

const pad = (n, w = 2) => String(n).padStart(w, '0');
// Python's datetime.isoformat(): 2026-11-30T14:10:00.123000+00:00 (microseconds only when asked or not zero)
const pyIso = (ms, micro = true) => {
  const d = new Date(ms);
  const base = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
  const frac = d.getUTCMilliseconds();
  return `${base}${micro || frac ? `.${pad(frac, 3)}000` : ''}+00:00`;
};
const awsTime = (ms) => new Date(ms).toISOString().replace(/\.\d{3}Z$/, '+00:00');
const toMs = (t) => (typeof t === 'number' ? t : new Date(t).getTime());
const digits = (seed, length) => {
  let h = 2166136261;
  let out = '';
  for (let round = 0; out.length < length; round++) {
    for (const ch of `${seed}:${round}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
    out += String(h).padStart(10, '0');
  }
  return out.slice(0, length);
};
// The CLI's NextToken is base64 of a little JSON, written the way Python writes it
const token = (n) => btoa(`{"nextToken": null, "boto_truncate_amount": ${n}}`);
const untoken = (t) => {
  try { return JSON.parse(atob(t)).boto_truncate_amount; } catch { return null; }
};

// --name value, --name=value, --list a b c, --flag / --no-flag, a unique prefix
// of a name; a value written file://path is read from that file
function options(spec, args, ctx, command) {
  const opts = {};
  const positional = [];
  const unknown = [];
  const known = [...(spec.values || []), ...(spec.lists || []), ...(spec.flags || []), ...(spec.flags || []).map((f) => `no-${f}`)];
  const fromFile = (v) => {
    if (typeof v !== 'string' || !v.startsWith('file://')) return v;
    const path = v.slice(7);
    if (!ctx.fs.isFile(path)) throw new LogsCliError(`(practice shell) Error parsing parameter: there is no file ${path} here (file:// reads a file from this folder)`);
    return ctx.fs.read(path);
  };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (!a.startsWith('--')) { positional.push(a); continue; }
    const [written, inline] = a.slice(2).split(/=(.*)/s);
    const starts = known.filter((k) => written && k.startsWith(written));
    const name = known.includes(written) || starts.length !== 1 ? written : starts[0];
    if ((spec.flags || []).includes(name)) opts[name] = true;
    else if ((spec.flags || []).map((f) => `no-${f}`).includes(name)) opts[name.slice(3)] = false;
    else if ((spec.lists || []).includes(name)) {
      const values = inline === undefined ? [] : [inline];
      while (i + 1 < args.length && !args[i + 1].startsWith('--')) values.push(args[++i]);
      if (!values.length) throw new LogsCliError(`argument --${name}: expected at least one argument`);
      opts[name] = values.map(fromFile);
    } else if ((spec.values || []).includes(name)) {
      const v = inline ?? args[++i];
      if (v === undefined || (inline === undefined && v.startsWith('--'))) throw new LogsCliError(`argument --${name}: expected one argument`);
      opts[name] = fromFile(v);
    } else unknown.push(a);
  }
  const takes = spec.positional || 0;
  if (positional.length > takes) unknown.push(...positional.slice(takes));
  if (unknown.length) throw new LogsCliError(`Unknown options: ${unknown.join(', ')}`);
  const missing = [...(takes && positional.length < takes ? [spec.positionalName] : []), ...(spec.required || []).filter((r) => opts[r] === undefined).map((r) => `--${r}`)];
  if (missing.length) throw new LogsCliError(`the following arguments are required: ${missing.join(', ')}`);
  for (const n of spec.ints || []) {
    if (opts[n] === undefined) continue;
    if (!/^-?\d+$/.test(String(opts[n]).trim())) throw new LogsCliError(`(practice shell) --${n} takes a whole number${spec.ms?.includes(n) ? ': milliseconds since January 1, 1970 (UTC), such as $(( $(date +%s) * 1000 ))' : ''}. It was given "${opts[n]}".`);
    opts[n] = Number(opts[n]);
  }
  opts._ = positional;
  void command;
  return opts;
}

// timestamp=1764511200000,message=hello  (several events: several words), or JSON
function logEvents(values) {
  const out = [];
  for (const raw of values) {
    if (/^\s*[[{]/.test(raw)) {
      let parsed;
      try { parsed = JSON.parse(raw); } catch { throw new LogsCliError(`Error parsing parameter '--log-events': Invalid JSON: ${raw}`); }
      out.push(...[].concat(parsed));
      continue;
    }
    const m = raw.match(/^timestamp=([^,]*),message=([\s\S]*)$/) || raw.match(/^message=([\s\S]*?),timestamp=([^,]*)$/);
    if (!m) throw new LogsCliError(`(practice shell) write each event as timestamp=<milliseconds>,message=<text>, for example "timestamp=$(( $(date +%s) * 1000 )),message=hello". It was given: ${raw}`);
    const [ts, message] = raw.startsWith('timestamp=') ? [m[1], m[2]] : [m[2], m[1]];
    out.push({ timestamp: ts, message });
  }
  return out.map((e, i) => {
    if (e.timestamp === undefined || e.message === undefined) throw new LogsCliError(`Parameter validation failed:\nMissing required parameter in logEvents[${i}]: "${e.timestamp === undefined ? 'timestamp' : 'message'}"`);
    if (!/^\d+$/.test(String(e.timestamp))) throw new LogsCliError(`(practice shell) the timestamp of event ${i + 1} should be a whole number of milliseconds since 1970, such as $(( $(date +%s) * 1000 )). It was "${e.timestamp}".`);
    if (String(e.message) === '') throw new LogsCliError(`Parameter validation failed:\nInvalid length for parameter logEvents[${i}].message, value: 0, valid min length: 1`);
    return { timestamp: Number(e.timestamp), message: String(e.message) };
  });
}

// ---------------------------------------------------------------------------
// Filter patterns: the parts the CloudWatch Logs user guide describes for
// unstructured and JSON log events. Terms are case sensitive; several terms must
// all be there; ?term is "any of these" and is ignored next to other terms;
// -term leaves out events that have it; "an exact phrase" in double quotes;
// %regex% alone; { $.field = value } for JSON, with && || ( ), = != < > <= >=,
// * as a wildcard, IS NULL / TRUE / FALSE and NOT EXISTS.
// ---------------------------------------------------------------------------
export class PatternError extends Error {}

const wildcardRe = (text) => new RegExp(`^${text.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^]*')}$`);
const regexOf = (body) => {
  // The user guide lists what a regex may hold: letters, digits, the symbols : _ # = @ / ; , -
  // and the operators ^ $ ? [ ] { } | \ * + . ("The ( and ) operators are not supported").
  // Other characters can be written \xhh.
  const other = body.match(/[^A-Za-z0-9:_#=@/;,\-^$?[\]{}|\\*+. ]/);
  if (other) throw new PatternError(`${other[0]} can't be used in a filter pattern's regular expression (%${body}%): write it as \\x${other[0].charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')}${'()'.includes(other[0]) ? ', and ( ) can\'t group' : ''}`);
  try { return new RegExp(body); } catch { throw new PatternError(`the regular expression %${body}% can't be read`); }
};

function termMatcher(text) {
  const tokens = [];
  let i = 0;
  while (i < text.length) {
    if (/\s/.test(text[i])) { i++; continue; }
    let sign = '';
    if (text[i] === '?' || text[i] === '-') sign = text[i++];
    if (text[i] === '"') {
      const end = text.indexOf('"', i + 1);
      if (end === -1) throw new PatternError('a double quote is opened and never closed');
      tokens.push({ sign, text: text.slice(i + 1, end), phrase: true });
      i = end + 1;
    } else {
      let j = i;
      while (j < text.length && !/\s/.test(text[j])) j++;
      const word = text.slice(i, j);
      if (!word) throw new PatternError(`"${sign}" needs a term right after it`);
      if (/^%.*%$/.test(word) && word.length > 1) tokens.push({ sign, re: regexOf(word.slice(1, -1)) });
      else tokens.push({ sign, text: word });
      i = j;
    }
  }
  const has = (t, m) => (t.re ? t.re.test(m) : t.phrase && !t.text.trim() ? true : m.includes(t.text));
  const plain = tokens.filter((t) => t.sign !== '?');
  const optional = tokens.filter((t) => t.sign === '?');
  // "?" terms count only when the pattern has nothing else
  if (!plain.length) return (m) => optional.some((t) => has(t, m));
  return (m) => plain.every((t) => (t.sign === '-' ? !has(t, m) : has(t, m)));
}

function jsonMatcher(text) {
  const src = text.trim().slice(1, -1);
  let i = 0;
  const ws = () => { while (/\s/.test(src[i] ?? '')) i++; };
  const fail = (what) => { throw new PatternError(`${what} in { ${src.trim()} }`); };
  const selector = () => {
    ws();
    if (!src.startsWith('$.', i) && !src.startsWith('$[', i)) fail('a property selector starts with $. (for example $.level)');
    i++;
    const path = [];
    while (i < src.length) {
      if (src[i] === '.') {
        i++;
        if (src[i] === '[') continue;
        const m = src.slice(i).match(/^(\*|[A-Za-z0-9_-]+)/);
        if (!m) fail('a property name is missing after "."');
        path.push(m[1]);
        i += m[1].length;
      } else if (src[i] === '[') {
        const end = src.indexOf(']', i);
        if (end === -1) fail('a [ is never closed');
        const inner = src.slice(i + 1, end).trim();
        path.push(/^\d+$/.test(inner) ? Number(inner) : inner === '*' ? '*' : inner.replace(/^'(.*)'$/, '$1'));
        i = end + 1;
      } else break;
    }
    return path;
  };
  const valueAt = (obj, path) => {
    let nodes = [obj];
    for (const key of path) {
      const next = [];
      for (const n of nodes) {
        if (n === null || typeof n !== 'object') continue;
        if (key === '*') next.push(...Object.values(n));
        else if (key in n) next.push(n[key]);
      }
      nodes = next;
    }
    return nodes;
  };
  const operand = () => {
    ws();
    if (src[i] === '"') {
      const end = src.indexOf('"', i + 1);
      if (end === -1) fail('a double quote is never closed');
      const t = src.slice(i + 1, end);
      i = end + 1;
      return { text: t, quoted: true };
    }
    if (src[i] === '%') {
      const end = src.indexOf('%', i + 1);
      if (end === -1) fail('a %regex% is never closed');
      const re = regexOf(src.slice(i + 1, end));
      i = end + 1;
      return { re };
    }
    const m = src.slice(i).match(/^[^\s)&|]+/);
    if (!m) fail('a value is missing after the operator');
    i += m[0].length;
    return { text: m[0] };
  };
  const compare = () => {
    ws();
    if (src[i] === '(') {
      i++;
      const inner = orExpr();
      ws();
      if (src[i] !== ')') fail('a ( is never closed');
      i++;
      return inner;
    }
    const path = selector();
    ws();
    const word = src.slice(i).match(/^(IS\s+(NULL|TRUE|FALSE)|NOT\s+EXISTS)\b/i);
    if (word) {
      i += word[0].length;
      const kind = word[0].toUpperCase().replace(/\s+/g, ' ');
      return (obj) => {
        const found = valueAt(obj, path);
        if (kind === 'NOT EXISTS') return found.length === 0;
        const want = { 'IS NULL': null, 'IS TRUE': true, 'IS FALSE': false }[kind];
        return found.some((v) => v === want);
      };
    }
    const op = src.slice(i).match(/^(!=|>=|<=|=|>|<)/)?.[0];
    if (!op) fail('an operator (= != > < >= <=) is missing');
    i += op.length;
    const v = operand();
    const number = !v.quoted && !v.re && /^[-+]?\d+(\.\d+)?(e[-+]?\d+)?$/i.test(v.text) ? Number(v.text) : null;
    if (['<', '>', '<=', '>='].includes(op) && number === null) fail(`${op} compares numbers`);
    return (obj) => valueAt(obj, path).some((actual) => {
      if (actual === null || typeof actual === 'object') return op === '!=' ;
      let equal;
      if (v.re) equal = v.re.test(String(actual));
      else if (number !== null && typeof actual === 'number') {
        if (op === '>') return actual > number;
        if (op === '<') return actual < number;
        if (op === '>=') return actual >= number;
        if (op === '<=') return actual <= number;
        equal = actual === number;
      } else if (number !== null) return op === '!=';
      else equal = wildcardRe(v.text).test(String(actual));
      return op === '!=' ? !equal : equal;
    });
  };
  const andExpr = () => {
    let left = compare();
    for (;;) {
      ws();
      if (!src.startsWith('&&', i)) return left;
      i += 2;
      const a = left;
      const b = compare();
      left = (o) => a(o) && b(o);
    }
  };
  function orExpr() {
    let left = andExpr();
    for (;;) {
      ws();
      if (!src.startsWith('||', i)) return left;
      i += 2;
      const a = left;
      const b = andExpr();
      left = (o) => a(o) || b(o);
    }
  }
  const test = orExpr();
  ws();
  if (i < src.length) fail(`"${src.slice(i).trim()}" can't be read`);
  return (message) => {
    let obj;
    try { obj = JSON.parse(message); } catch { return false; }
    return obj !== null && typeof obj === 'object' && test(obj);
  };
}

export function compilePattern(pattern) {
  const text = (pattern ?? '').trim();
  if (!text) return () => true;
  if (text.startsWith('{')) {
    if (!text.endsWith('}')) throw new PatternError('a JSON pattern starts with { and ends with }');
    return jsonMatcher(text);
  }
  if (text.startsWith('[')) throw new PatternError('space-delimited patterns ([w1, w2, ...]) are not in this practice account. Use terms, "phrases", ?term, -term, %regex% or a JSON pattern { $.field = value }');
  return termMatcher(text);
}

// ---------------------------------------------------------------------------
// The commands
// ---------------------------------------------------------------------------
export const LOGS_COMMANDS = {
  'describe-log-groups': { values: ['log-group-name-prefix', 'log-group-name-pattern', 'log-group-class', 'starting-token', 'max-items', 'page-size'], lists: ['log-group-identifiers'], ints: ['max-items', 'page-size'] },
  'describe-log-streams': { values: ['log-group-name', 'log-group-identifier', 'log-stream-name-prefix', 'order-by', 'starting-token', 'max-items', 'page-size'], flags: ['descending'], ints: ['max-items', 'page-size'] },
  'filter-log-events': {
    values: ['log-group-name', 'log-group-identifier', 'log-stream-name-prefix', 'start-time', 'end-time', 'filter-pattern', 'starting-token', 'max-items', 'page-size'],
    lists: ['log-stream-names'], flags: ['start-from-head', 'interleaved', 'unmask'], ints: ['start-time', 'end-time', 'max-items', 'page-size'], ms: ['start-time', 'end-time'],
  },
  tail: { positional: 1, positionalName: 'group_name', values: ['since', 'format', 'filter-pattern', 'log-stream-name-prefix'], lists: ['log-stream-names'], flags: ['follow'] },
  'create-log-group': { values: ['log-group-name', 'log-group-class', 'kms-key-id'], lists: ['tags'], flags: ['deletion-protection-enabled'], required: ['log-group-name'] },
  'create-log-stream': { values: ['log-group-name', 'log-stream-name'], required: ['log-group-name', 'log-stream-name'] },
  'put-log-events': { values: ['log-group-name', 'log-stream-name', 'sequence-token'], lists: ['log-events'], required: ['log-group-name', 'log-stream-name', 'log-events'] },
  'put-retention-policy': { values: ['log-group-name', 'retention-in-days'], required: ['log-group-name', 'retention-in-days'], ints: ['retention-in-days'] },
  'delete-retention-policy': { values: ['log-group-name'], required: ['log-group-name'] },
  'delete-log-stream': { values: ['log-group-name', 'log-stream-name'], required: ['log-group-name', 'log-stream-name'] },
  'delete-log-group': { values: ['log-group-name'], required: ['log-group-name'] },
};

export const CLOUDWATCH_COMMANDS = {
  'put-metric-data': { values: ['namespace', 'metric-name', 'value', 'unit', 'dimensions', 'timestamp', 'storage-resolution'], lists: ['metric-data'], required: ['namespace'] },
  'list-metrics': { values: ['namespace', 'metric-name', 'starting-token', 'max-items', 'page-size', 'recently-active'], lists: ['dimensions'], ints: ['max-items', 'page-size'] },
  'get-metric-statistics': { values: ['namespace', 'metric-name', 'start-time', 'end-time', 'period', 'unit'], lists: ['dimensions', 'statistics', 'extended-statistics'], ints: ['period'], required: ['namespace', 'metric-name', 'start-time', 'end-time', 'period'] },
  'put-metric-alarm': {
    values: ['alarm-name', 'alarm-description', 'metric-name', 'namespace', 'statistic', 'period', 'unit', 'evaluation-periods', 'datapoints-to-alarm', 'threshold', 'comparison-operator', 'treat-missing-data'],
    lists: ['dimensions', 'alarm-actions', 'ok-actions', 'insufficient-data-actions'], flags: ['actions-enabled'], ints: ['period', 'evaluation-periods', 'datapoints-to-alarm'],
    required: ['alarm-name', 'evaluation-periods', 'comparison-operator'],
  },
  'describe-alarms': { values: ['alarm-name-prefix', 'state-value', 'starting-token', 'max-items', 'page-size'], lists: ['alarm-names', 'alarm-types'], ints: ['max-items', 'page-size'] },
  'delete-alarms': { lists: ['alarm-names'], required: ['alarm-names'] },
};

// The CLI's own paging: --max-items cuts the list and adds NextToken, --starting-token goes on from there
function paged(list, opts) {
  let start = 0;
  if (opts['starting-token'] !== undefined) {
    start = untoken(opts['starting-token']);
    if (!Number.isInteger(start)) throw new LogsCliError(`(practice shell) --starting-token takes the NextToken of an earlier answer, word for word`);
  }
  const max = opts['max-items'];
  if (max === undefined || start + max >= list.length) return { items: list.slice(start), next: null };
  return { items: list.slice(start, start + max), next: token(start + max) };
}

export const logsMethods = {
  loadLogs(seed) {
    this.logGroups = {}; // `${region}|${name}` -> group
    for (const [name, g] of Object.entries(seed.logs || {})) {
      const region = g.region || 'us-east-1';
      const created = toMs(g.created || '2026-11-01T09:00:00Z');
      const group = { name, region, created, retention: g.retention ?? null, streams: {}, eventCount: 0 };
      for (const [streamName, events] of Object.entries(g.streams || {})) {
        const list = Array.isArray(events) ? events : events.events || [];
        const stream = this.newStream(group, streamName, list.length ? toMs(list[0][0]) : created);
        for (const [t, message] of list) this.addEvent(group, stream, toMs(t), message, toMs(t));
      }
      this.logGroups[`${region}|${name}`] = group;
    }
    this.metrics = [];
    for (const m of seed.metrics || []) {
      const metric = this.metric(m.namespace, m.name, Object.entries(m.dimensions || {}).map(([Name, Value]) => ({ Name, Value })), true);
      for (const [t, v] of m.points || []) metric.points.push({ t: toMs(t), v, unit: m.unit || 'None' });
    }
    this.alarms = [...(seed.alarms || [])].map((a) => ({ ...a }));
  },

  newStream(group, name, created) {
    const stream = { name, created, events: [] };
    group.streams[name] = stream;
    return stream;
  },

  addEvent(group, stream, timestamp, message, ingestionTime) {
    group.eventCount++;
    stream.events.push({ timestamp, message, ingestionTime, eventId: digits(`${group.name}/${stream.name}/${group.eventCount}/${timestamp}`, 56), stream: stream.name });
  },

  // Helpers for tutorial checks
  logGroupNames(region = 'us-east-1') { return Object.values(this.logGroups).filter((g) => g.region === region).map((g) => g.name).sort(); },
  logGroupOf(name, region = 'us-east-1') { return this.logGroups[`${region}|${name}`] ?? null; },
  eventsOf(name, region = 'us-east-1') {
    const g = this.logGroupOf(name, region);
    return g ? Object.values(g.streams).flatMap((s) => s.events).sort((a, b) => a.timestamp - b.timestamp) : [];
  },
  metricData(namespace, name) { return this.metrics.filter((m) => m.namespace === namespace && m.name === name); },

  group(name, region, op) {
    const g = this.logGroups[`${region}|${name}`];
    if (!g) throw new LogsServiceError('ResourceNotFoundException', op, NOT_FOUND);
    return g;
  },

  groupView(g) {
    const arn = `arn:aws:logs:${g.region}:${this.account}:log-group:${g.name}`;
    const stored = Object.values(g.streams).reduce((n, s) => n + s.events.reduce((k, e) => k + e.message.length + 26, 0), 0);
    return {
      logGroupName: g.name,
      creationTime: g.created,
      ...(g.retention ? { retentionInDays: g.retention } : {}),
      metricFilterCount: 0,
      arn: `${arn}:*`,
      storedBytes: stored,
      logGroupClass: 'STANDARD',
      logGroupArn: arn,
      deletionProtectionEnabled: false,
    };
  },

  // The events of a group that pass a FilterLogEvents request, oldest first
  filterEvents(g, opts, op) {
    if (opts['log-stream-names'] && opts['log-stream-name-prefix'] !== undefined) throw new LogsServiceError('InvalidParameterException', op, BAD_PARAM);
    let matches;
    try { matches = compilePattern(opts['filter-pattern']); } catch (e) {
      if (e instanceof PatternError) throw new LogsCliError(`(practice shell) the filter pattern can't be read here: ${e.message}. (The real service answers InvalidParameterException.)`);
      throw e;
    }
    const streams = Object.values(g.streams).filter((s) => (!opts['log-stream-names'] || opts['log-stream-names'].includes(s.name))
      && (opts['log-stream-name-prefix'] === undefined || s.name.startsWith(opts['log-stream-name-prefix'])));
    const start = opts['start-time'];
    const end = opts['end-time'];
    return streams.flatMap((s) => s.events)
      .filter((e) => (start === undefined || e.timestamp >= start) && (end === undefined || e.timestamp <= end) && matches(e.message))
      .sort((a, b) => a.timestamp - b.timestamp || a.ingestionTime - b.ingestionTime);
  },

  runLogs(ctx, command, args, { region, now, print }) {
    const spec = LOGS_COMMANDS[command];
    const op = command === 'tail' ? 'FilterLogEvents' : command.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join('');
    const opts = options(spec, args, ctx, command);
    const nameOf = () => {
      const name = opts['log-group-name'] ?? opts['log-group-identifier'];
      if (opts['log-group-name'] !== undefined && opts['log-group-identifier'] !== undefined) throw new LogsServiceError('InvalidParameterException', op, BAD_PARAM);
      if (name === undefined) throw new LogsServiceError('InvalidParameterException', op, `${BAD_PARAM} (practice shell: name the log group with --log-group-name)`);
      // An ARN is accepted for the identifier: arn:aws:logs:region:account:log-group:NAME
      return String(name).replace(/^arn:aws:logs:[^:]*:\d*:log-group:/, '').replace(/:\*$/, '');
    };
    switch (command) {
      case 'describe-log-groups': {
        if (opts['log-group-name-prefix'] !== undefined && opts['log-group-name-pattern'] !== undefined) throw new LogsServiceError('InvalidParameterException', op, BAD_PARAM);
        const groups = Object.values(this.logGroups).filter((g) => g.region === region)
          .filter((g) => opts['log-group-name-prefix'] === undefined || g.name.startsWith(opts['log-group-name-prefix']))
          .filter((g) => opts['log-group-name-pattern'] === undefined || g.name.includes(opts['log-group-name-pattern']))
          .filter((g) => !opts['log-group-identifiers'] || opts['log-group-identifiers'].includes(g.name))
          .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
        const { items, next } = paged(groups, opts);
        const view = (g) => {
          const v = this.groupView(g);
          // With a name pattern, the answer has only these three
          return opts['log-group-name-pattern'] === undefined ? v : { logGroupName: v.logGroupName, creationTime: v.creationTime, arn: v.arn };
        };
        return print({ logGroups: items.map(view), ...(next ? { NextToken: next } : {}) }, 'DescribeLogGroups');
      }
      case 'describe-log-streams': {
        const g = this.group(nameOf(), region, op);
        const order = opts['order-by'] ?? 'LogStreamName';
        if (!['LogStreamName', 'LastEventTime'].includes(order)) throw new LogsCliError(`(practice shell) --order-by is LogStreamName or LastEventTime, with that spelling. It was given "${order}".`);
        if (order === 'LastEventTime' && opts['log-stream-name-prefix'] !== undefined) throw new LogsServiceError('InvalidParameterException', op, `${BAD_PARAM} (practice shell: --log-stream-name-prefix can't be used with --order-by LastEventTime)`);
        const last = (s) => (s.events.length ? s.events[s.events.length - 1].timestamp : 0);
        let streams = Object.values(g.streams).filter((s) => opts['log-stream-name-prefix'] === undefined || s.name.startsWith(opts['log-stream-name-prefix']));
        streams.sort(order === 'LastEventTime' ? (a, b) => last(a) - last(b) : (a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
        if (opts.descending) streams = streams.reverse();
        const { items, next } = paged(streams, opts);
        return print({
          logStreams: items.map((s) => ({
            logStreamName: s.name,
            creationTime: s.created,
            ...(s.events.length ? { firstEventTimestamp: s.events[0].timestamp, lastEventTimestamp: last(s), lastIngestionTime: s.events[s.events.length - 1].ingestionTime } : {}),
            arn: `arn:aws:logs:${g.region}:${this.account}:log-group:${g.name}:log-stream:${s.name}`,
            storedBytes: 0,
          })),
          ...(next ? { NextToken: next } : {}),
        }, 'DescribeLogStreams');
      }
      case 'filter-log-events': {
        const g = this.group(nameOf(), region, op);
        let events = this.filterEvents(g, opts, op);
        if (opts['start-from-head'] === false) {
          if (opts['start-time'] === undefined || opts['start-time'] < Date.UTC(2024, 0, 1)) throw new LogsServiceError('InvalidParameterException', op, BAD_PARAM);
          events = events.reverse();
        }
        const { items, next } = paged(events, opts);
        return print({
          events: items.map((e) => ({ logStreamName: e.stream, timestamp: e.timestamp, message: e.message, ingestionTime: e.ingestionTime, eventId: e.eventId })),
          searchedLogStreams: [],
          ...(next ? { NextToken: next } : {}),
        }, 'FilterLogEvents');
      }
      case 'tail': {
        const format = opts.format ?? 'detailed';
        if (!['detailed', 'short', 'json'].includes(format)) throw new LogsCliError(`argument --format: Invalid choice, valid choices are:\n\ndetailed | short\njson`);
        const since = opts.since ?? '10m';
        let start;
        const rel = since.match(/^(\d+)(s|m|h|d|w)$/);
        if (rel) start = now - Number(rel[1]) * { s: 1e3, m: 6e4, h: 36e5, d: DAY, w: 7 * DAY }[rel[2]];
        else if (/^\d+$/.test(since)) throw new LogsCliError(`(practice shell) --since ${since} has no unit. The real aws CLI reads a number without a unit as seconds since 1970, so it would show every event the group has kept. Write a number and one unit: ${since}m, ${since}h or ${since}d.`);
        else {
          start = Date.parse(/[zZ]|[+-]\d\d:?\d\d$/.test(since) || !/T|\d:\d/.test(since) ? since : `${since}Z`);
          if (Number.isNaN(start)) throw new LogsCliError(`(practice shell) --since takes a number and one unit (30m, 2h, 1d: s, m, h, d or w) or an ISO 8601 time such as 2026-11-30T14:00:00Z. "${since}" is neither.${/^\d+[a-z]\d/i.test(since) ? ' Two units together, such as 5h30m, are not allowed: write 330m.' : ''}`);
        }
        const g = this.group(opts._[0], region, op);
        const events = this.filterEvents(g, { ...opts, 'start-time': start }, op);
        for (const e of events) {
          const message = e.message.replace(/\s+$/, '');
          if (format === 'short') ctx.out(`${pyIso(e.timestamp).slice(0, 19)} ${message}\n`);
          else if (format === 'json') {
            let text = message;
            try { text = `\n${JSON.stringify(JSON.parse(e.message), null, 4)}`; } catch { /* not JSON: as it is */ }
            ctx.out(`${pyIso(e.timestamp, false)} ${e.stream} ${text}\n`);
          } else ctx.out(`${pyIso(e.timestamp)} ${e.stream} ${message}\n`);
        }
        if (opts.follow) ctx.err('(practice shell) --follow keeps watching for new lines until you press Ctrl+C. Nothing new arrives in this practice account, so it stops here.\n');
        return 0;
      }
      case 'create-log-group': {
        const name = opts['log-group-name'];
        if (!GROUP_NAME.test(name) || name.startsWith('aws/')) throw new LogsServiceError('InvalidParameterException', op, `${BAD_PARAM} (practice shell: a log group name has 1 to 512 of a-z A-Z 0-9 _ - / . #, and can't start with aws/)`);
        if (this.logGroups[`${region}|${name}`]) throw new LogsServiceError('ResourceAlreadyExistsException', op, EXISTS);
        this.logGroups[`${region}|${name}`] = { name, region, created: now, retention: null, streams: {}, eventCount: 0 };
        return 0;
      }
      case 'create-log-stream': {
        const g = this.group(opts['log-group-name'], region, op);
        const name = opts['log-stream-name'];
        if (/[:*]/.test(name)) throw new LogsServiceError('InvalidParameterException', op, `${BAD_PARAM} (practice shell: a log stream name can't have : or * in it)`);
        if (g.streams[name]) throw new LogsServiceError('ResourceAlreadyExistsException', op, EXISTS);
        this.newStream(g, name, now);
        return 0;
      }
      case 'put-log-events': {
        const g = this.group(opts['log-group-name'], region, op);
        const stream = g.streams[opts['log-stream-name']];
        if (!stream) throw new LogsServiceError('ResourceNotFoundException', op, NOT_FOUND);
        const events = logEvents(opts['log-events']);
        if (events.some((e, i) => i && e.timestamp < events[i - 1].timestamp)) throw new LogsServiceError('InvalidParameterException', op, `${BAD_PARAM} (practice shell: the events of one call must be in time order, oldest first)`);
        // Too old (more than 14 days, or older than the group keeps) and too new
        // (more than 2 hours ahead) are left out, and the answer says which
        const oldest = now - Math.min(14, g.retention ?? 14) * DAY;
        const tooOld = events.filter((e) => e.timestamp < oldest).length;
        let tooNew = events.findIndex((e) => e.timestamp > now + 2 * 36e5);
        if (tooNew === -1) tooNew = null;
        // "For valid events (within 14 days in the past to 2 hours in future), the time span in a
        // single batch cannot exceed 24 hours. Otherwise, the operation fails."
        const valid = events.slice(tooOld, tooNew ?? events.length);
        if (valid.length && valid[valid.length - 1].timestamp - valid[0].timestamp > DAY) throw new LogsServiceError('InvalidParameterException', op, `${BAD_PARAM} (practice shell: the events of one call can't be more than 24 hours apart)`);
        events.forEach((e, i) => {
          if (i < tooOld || (tooNew !== null && i >= tooNew)) return;
          this.addEvent(g, stream, e.timestamp, e.message, now);
        });
        const rejected = {};
        if (tooNew !== null) rejected.tooNewLogEventStartIndex = tooNew;
        if (tooOld) rejected.tooOldLogEventEndIndex = tooOld;
        return print({ nextSequenceToken: digits(`${g.name}/${stream.name}/${g.eventCount}`, 56), ...(Object.keys(rejected).length ? { rejectedLogEventsInfo: rejected } : {}) }, 'PutLogEvents');
      }
      case 'put-retention-policy': {
        const g = this.group(opts['log-group-name'], region, op);
        if (!RETENTION.includes(opts['retention-in-days'])) throw new LogsServiceError('InvalidParameterException', op, `${BAD_PARAM} (practice shell: --retention-in-days is one of ${RETENTION.join(', ')})`);
        g.retention = opts['retention-in-days'];
        return 0;
      }
      case 'delete-retention-policy': {
        this.group(opts['log-group-name'], region, op).retention = null;
        return 0;
      }
      case 'delete-log-stream': {
        const g = this.group(opts['log-group-name'], region, op);
        if (!g.streams[opts['log-stream-name']]) throw new LogsServiceError('ResourceNotFoundException', op, NOT_FOUND);
        delete g.streams[opts['log-stream-name']];
        return 0;
      }
      case 'delete-log-group': {
        this.group(opts['log-group-name'], region, op);
        delete this.logGroups[`${region}|${opts['log-group-name']}`];
        return 0;
      }
      default: throw new LogsCliError(`(practice shell) "aws logs ${command}" is missing its handler`);
    }
  },

  // ---------------------------------------------------------------------------
  // CloudWatch metrics and alarms
  // ---------------------------------------------------------------------------
  metric(namespace, name, dimensions, create = false, region = 'us-east-1') {
    const key = (d) => JSON.stringify([...d].sort((a, b) => (a.Name < b.Name ? -1 : 1)));
    let m = this.metrics.find((x) => x.region === region && x.namespace === namespace && x.name === name && key(x.dimensions) === key(dimensions));
    if (!m && create) {
      m = { region, namespace, name, dimensions, points: [] };
      this.metrics.push(m);
    }
    return m ?? null;
  },

  runCloudwatch(ctx, command, args, { region, now, print }) {
    const spec = CLOUDWATCH_COMMANDS[command];
    const op = command.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join('');
    const opts = options(spec, args, ctx, command);
    // --dimensions Name=App,Value=studyapp Name=Env,Value=prod (or JSON)
    const dimensionList = (values) => (values || []).flatMap((raw) => {
      if (/^\s*[[{]/.test(raw)) {
        try { return [].concat(JSON.parse(raw)); } catch { throw new LogsCliError(`Error parsing parameter '--dimensions': Invalid JSON: ${raw}`); }
      }
      const m = raw.match(/^Name=([^,]+),Value=(.+)$/);
      if (!m) throw new LogsCliError(`(practice shell) here --dimensions takes Name=App,Value=studyapp (one word per dimension). put-metric-data is the one command that writes App=studyapp. It was given: ${raw}`);
      return [{ Name: m[1], Value: m[2] }];
    });
    const time = (v, name) => {
      const t = /^\d+(\.\d+)?$/.test(v) ? Number(v) * 1000 : Date.parse(/[zZ]|[+-]\d\d:?\d\d$/.test(v) || !/T|\d:\d/.test(v) ? v : `${v}Z`);
      if (Number.isNaN(t)) throw new LogsCliError(`(practice shell) --${name} takes a time such as 2026-11-30T14:00:00Z (ISO 8601, in UTC) or seconds since 1970. It was given "${v}".`);
      return t;
    };
    switch (command) {
      case 'put-metric-data': {
        const ns = opts.namespace;
        if (/^AWS\//.test(ns)) throw new LogsCliError('(practice shell) namespaces that start with AWS/ are where AWS services put their metrics, and the CloudWatch reference says not to use one. Pick your own, such as StudyCards.');
        if (!ns.trim()) throw new LogsCliError('(practice shell) --namespace needs at least one character that is not a space');
        let data;
        if (opts['metric-data']) {
          const raw = opts['metric-data'].join(' ');
          try { data = [].concat(JSON.parse(raw)); } catch { throw new LogsCliError('(practice shell) here --metric-data takes JSON (or file://metric.json). For one value, --metric-name, --value, --unit and --dimensions are simpler.'); }
        } else {
          if (opts['metric-name'] === undefined || opts.value === undefined) throw new LogsCliError('(practice shell) put-metric-data needs --metric-name and --value (or --metric-data)');
          const dims = opts.dimensions === undefined ? [] : String(opts.dimensions).split(',').map((pair) => {
            const m = pair.match(/^([^=]+)=(.+)$/);
            if (!m) throw new LogsCliError(`(practice shell) put-metric-data writes dimensions as Name=Value pairs with commas between them: --dimensions App=studyapp. It was given: ${opts.dimensions}`);
            return { Name: m[1], Value: m[2] };
          });
          data = [{ MetricName: opts['metric-name'], Value: opts.value, Unit: opts.unit, Dimensions: dims, Timestamp: opts.timestamp }];
        }
        for (const d of data) {
          const value = Number(d.Value);
          if (d.Value === undefined || String(d.Value).trim() === '' || !Number.isFinite(value)) throw new LogsCliError(`(practice shell) the value of ${d.MetricName} should be a number. It was given "${d.Value ?? ''}".`);
          if (d.Unit !== undefined && !UNITS.includes(d.Unit)) throw new LogsCliError(`(practice shell) "${d.Unit}" isn't a CloudWatch unit. Units are written like Count, Seconds, Milliseconds, Bytes, Percent or None.`);
          const t = d.Timestamp === undefined ? now : time(String(d.Timestamp), 'timestamp');
          if (t < now - 14 * DAY || t > now + 2 * 36e5) throw new LogsCliError('(practice shell) a time stamp can be at most two weeks in the past and two hours in the future');
          const metric = this.metric(ns, d.MetricName, d.Dimensions || [], true, region);
          metric.points.push({ t, v: value, unit: d.Unit ?? 'None' });
        }
        return 0;
      }
      case 'list-metrics': {
        const dims = dimensionList(opts.dimensions);
        const list = this.metrics
          .filter((m) => m.region === region && m.points.some((p) => p.t >= now - 14 * DAY))
          .filter((m) => (opts.namespace === undefined || m.namespace === opts.namespace) && (opts['metric-name'] === undefined || m.name === opts['metric-name']))
          .filter((m) => dims.every((d) => m.dimensions.some((x) => x.Name === d.Name && (d.Value === undefined || x.Value === d.Value))))
          .map((m) => ({ Namespace: m.namespace, MetricName: m.name, Dimensions: m.dimensions.map(({ Name, Value }) => ({ Name, Value })) }));
        const { items, next } = paged(list, opts);
        return print({ Metrics: items, ...(next ? { NextToken: next } : {}) }, 'ListMetrics');
      }
      case 'get-metric-statistics': {
        const stats = opts.statistics || [];
        if (!stats.length && !opts['extended-statistics']) throw new LogsCliError('(practice shell) name at least one statistic: --statistics Sum (or Average, Minimum, Maximum, SampleCount)');
        const bad = stats.find((s) => !STATISTICS.includes(s));
        if (bad) throw new LogsCliError(`(practice shell) "${bad}" isn't a statistic. They are ${STATISTICS.join(', ')}, written with that capital letter.`);
        if (opts['extended-statistics']) throw new LogsCliError('(practice shell) percentiles (--extended-statistics) are not in this practice account');
        const period = opts.period;
        if (!(period > 0) || (period >= 60 && period % 60) || (period < 60 && ![1, 5, 10, 20, 30].includes(period))) throw new LogsCliError('(practice shell) --period is a number of seconds: 60 or a multiple of 60 (1, 5, 10, 20 or 30 for high-resolution metrics)');
        const start = time(opts['start-time'], 'start-time');
        const end = time(opts['end-time'], 'end-time');
        const metric = this.metric(opts.namespace, opts['metric-name'], dimensionList(opts.dimensions), false, region);
        const buckets = new Map();
        for (const p of metric?.points || []) {
          if (p.t < start || p.t >= end || (opts.unit !== undefined && p.unit !== opts.unit)) continue;
          const at = start + Math.floor((p.t - start) / (period * 1000)) * period * 1000;
          if (!buckets.has(at)) buckets.set(at, []);
          buckets.get(at).push(p);
        }
        const datapoints = [...buckets.entries()].sort((a, b) => a[0] - b[0]).map(([at, points]) => {
          const values = points.map((p) => p.v);
          const sum = values.reduce((a, b) => a + b, 0);
          const all = { SampleCount: values.length, Average: sum / values.length, Sum: sum, Minimum: Math.min(...values), Maximum: Math.max(...values) };
          return { Timestamp: awsTime(at), ...Object.fromEntries(stats.map((s) => [s, all[s]])), Unit: points[0].unit };
        });
        return print({ Label: opts['metric-name'], Datapoints: datapoints }, 'GetMetricStatistics');
      }
      case 'put-metric-alarm': {
        if (opts['comparison-operator'] !== undefined && !OPERATORS.includes(opts['comparison-operator'])) throw new LogsCliError(`(practice shell) --comparison-operator is one of ${OPERATORS.join(', ')}`);
        if (!opts['metric-name'] || !opts.namespace || !opts.statistic || opts.period === undefined || opts.threshold === undefined) throw new LogsCliError('(practice shell) an alarm on a metric needs --metric-name, --namespace, --statistic, --period and --threshold');
        if (!STATISTICS.includes(opts.statistic)) throw new LogsCliError(`(practice shell) --statistic is one of ${STATISTICS.join(', ')}`);
        if (opts['treat-missing-data'] !== undefined && !['breaching', 'notBreaching', 'ignore', 'missing'].includes(opts['treat-missing-data'])) throw new LogsCliError('(practice shell) --treat-missing-data is breaching, notBreaching, ignore or missing');
        const name = opts['alarm-name'];
        const alarm = {
          AlarmName: name,
          AlarmArn: `arn:aws:cloudwatch:${region}:${this.account}:alarm:${name}`,
          ...(opts['alarm-description'] !== undefined ? { AlarmDescription: opts['alarm-description'] } : {}),
          AlarmConfigurationUpdatedTimestamp: awsTime(now),
          ActionsEnabled: opts['actions-enabled'] !== false,
          OKActions: opts['ok-actions'] || [],
          AlarmActions: opts['alarm-actions'] || [],
          InsufficientDataActions: opts['insufficient-data-actions'] || [],
          StateValue: 'INSUFFICIENT_DATA',
          StateUpdatedTimestamp: awsTime(now),
          MetricName: opts['metric-name'],
          Namespace: opts.namespace,
          Statistic: opts.statistic,
          Dimensions: dimensionList(opts.dimensions),
          Period: opts.period,
          ...(opts.unit !== undefined ? { Unit: opts.unit } : {}),
          EvaluationPeriods: opts['evaluation-periods'],
          ...(opts['datapoints-to-alarm'] !== undefined ? { DatapointsToAlarm: opts['datapoints-to-alarm'] } : {}),
          Threshold: Number(opts.threshold),
          ComparisonOperator: opts['comparison-operator'],
          TreatMissingData: opts['treat-missing-data'] ?? 'missing',
          region,
        };
        // An alarm with the same name is replaced; a new one starts as INSUFFICIENT_DATA
        const old = this.alarms.findIndex((a) => a.AlarmName === name && (a.region ?? 'us-east-1') === region);
        if (old !== -1) { alarm.StateValue = this.alarms[old].StateValue; this.alarms[old] = alarm; } else this.alarms.push(alarm);
        return 0;
      }
      case 'describe-alarms': {
        const list = this.alarms
          .filter((a) => (a.region ?? 'us-east-1') === region)
          .filter((a) => (!opts['alarm-names'] || opts['alarm-names'].includes(a.AlarmName)) && (opts['alarm-name-prefix'] === undefined || a.AlarmName.startsWith(opts['alarm-name-prefix'])))
          .filter((a) => opts['state-value'] === undefined || a.StateValue === opts['state-value'])
          .sort((a, b) => (a.AlarmName < b.AlarmName ? -1 : 1))
          .map(({ region: _r, ...a }) => a);
        const { items, next } = paged(list, opts);
        return print({ MetricAlarms: items, CompositeAlarms: [], ...(next ? { NextToken: next } : {}) }, 'DescribeAlarms');
      }
      case 'delete-alarms': {
        // Names that don't exist are skipped: the reference says the others are still deleted
        this.alarms = this.alarms.filter((a) => !((a.region ?? 'us-east-1') === region && opts['alarm-names'].includes(a.AlarmName)));
        return 0;
      }
      default: throw new LogsCliError(`(practice shell) "aws cloudwatch ${command}" is missing its handler`);
    }
  },
};
