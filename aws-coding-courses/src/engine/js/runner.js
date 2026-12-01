// The practice runner for server-side JavaScript and TypeScript: runs the
// learner's files as ES modules (like Node.js 24 on Lambda; nodeTest.js says
// how far that holds), as a script or as a Lambda invocation with a test
// event, plus a console that remembers variables between lines. A handler gets
// (event, context) and no callback: Lambda's Node.js 24 has no callback
// handlers either. Shared by the browser worker and the Node tests.
//
// Requests and results are plain objects:
//   reset({ scenario })               scenario: { aws, web, env, clock }
//   run({ path, files, lineMaps, probe, invoke })
//   cell({ source, files })
// A file that registers tests with node:test has them run after it loads, as
// `node --test` would: the result gets tests: [{ name, suite, ok, ... }].
// Files arrive as JavaScript (TypeScript is compiled first, see compiler.js).
import { linkModules, cellImports, SDK_URL, CDK_URL, ModuleError } from './modules';
import { inspect, formatArgs } from './inspect';
import { makeFakeFetch } from './fakeFetch';
import { makePresigner } from './presign';
import { TIPS } from './tips';
import { nodeTest } from './nodeTest';

export { TIPS };

const AsyncFunction = (async () => {}).constructor;
const MAX_OUTPUT = 200000;

class ExitSignal {
  constructor(code) { this.code = code; }
}

const tipFor = (text) => TIPS.find(([re]) => re.test(text))?.[1];

// Node.js on Lambda has Buffer; a browser worker doesn't. Enough of it for
// request bodies and page tokens: Buffer.from(text, 'base64' | 'base64url' | 'utf8'),
// .toString('utf8' | 'base64' | 'base64url'). As in Node, both base64 forms
// read either alphabet, and base64url is written without padding.
const fromBase64 = (text) => {
  const clean = text.split('=')[0].replace(/-/g, '+').replace(/_/g, '/').replace(/[^A-Za-z0-9+/]/g, ''); // Node stops at padding
  const usable = clean.slice(0, clean.length - (clean.length % 4 === 1 ? 1 : 0));
  return Uint8Array.from(atob(usable + '='.repeat((4 - (usable.length % 4)) % 4)), (c) => c.charCodeAt(0));
};
class MiniBuffer extends Uint8Array {
  static from(value, encoding = 'utf8') {
    let bytes;
    if (typeof value === 'string') {
      bytes = encoding === 'base64' || encoding === 'base64url'
        ? fromBase64(value)
        : new TextEncoder().encode(value);
    } else bytes = Uint8Array.from(value);
    const buf = new MiniBuffer(bytes.length);
    buf.set(bytes);
    return buf;
  }

  static byteLength(text) { return new TextEncoder().encode(String(text)).length; }

  static isBuffer(value) { return value instanceof MiniBuffer; }

  toString(encoding = 'utf8') {
    if (encoding === 'base64' || encoding === 'base64url') {
      let binary = '';
      for (let i = 0; i < this.length; i += 0x8000) binary += String.fromCharCode(...this.subarray(i, i + 0x8000));
      const b64 = btoa(binary);
      return encoding === 'base64' ? b64 : b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    }
    return new TextDecoder().decode(this);
  }
}
if (typeof globalThis.Buffer === 'undefined') globalThis.Buffer = MiniBuffer;
export { MiniBuffer };

// The practice clock (scenario.clock, an ISO time): the learner's code sees a
// Date that starts at that time when a run starts and runs on from there, so
// "last week" means the same week every time the lesson is opened. It is the
// real Date class behind a proxy: instanceof, Date.UTC, Date.parse and
// new Date(value) are untouched; only new Date() and Date.now() move.
const RealDate = Date;
export const practiceDate = (now) => new Proxy(RealDate, {
  construct: (target, args, newTarget) => Reflect.construct(target, args.length ? args : [now()], newTarget),
  apply: () => new RealDate(now()).toString(), // Date() without new: a string, as in JavaScript
  get: (target, key, receiver) => (key === 'now' ? now : Reflect.get(target, key, receiver)),
});

// What EventBridge Scheduler and a scheduled rule (legacy) hand a Lambda function.
// Scheduler (EventBridge Scheduler User Guide, "Adding context attributes", and the
// Lambda Developer Guide, "Invoke a Lambda function on a schedule", read 2026-11-30):
// the schedule's Input as JSON, with <aws.scheduler.scheduled-time> and the other
// context attributes filled in, or an empty event {} when no input is set.
// A scheduled rule (EventBridge User Guide, "Scheduled Event") sends its own envelope.
const isoSeconds = (ms) => new RealDate(ms).toISOString().replace(/\.\d{3}Z$/, 'Z');
const hex16 = () => Array.from(globalThis.crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, '0')).join('');
export const scheduledEventFor = ({ input, at, attempt = 1, name = 'weekly-digest', group = 'default', rule = false, executionId } = {}, { now = RealDate.now(), region = 'us-east-1', account = '111122223333' } = {}) => {
  // A schedule fires on the minute (60-second precision): the scheduled time has no seconds
  const time = isoSeconds(at !== undefined ? RealDate.parse(at) : Math.floor(now / 60000) * 60000);
  if (rule) {
    return {
      version: '0', id: globalThis.crypto.randomUUID(), 'detail-type': 'Scheduled Event', source: 'aws.events', account, time, region,
      resources: [`arn:aws:events:${region}:${account}:rule/${name}`], detail: {},
    };
  }
  if (input === undefined || input === null) return {};
  const values = {
    '<aws.scheduler.scheduled-time>': time,
    '<aws.scheduler.schedule-arn>': `arn:aws:scheduler:${region}:${account}:schedule/${group}/${name}`,
    '<aws.scheduler.execution-id>': executionId || hex16(),
    '<aws.scheduler.attempt-number>': String(attempt),
  };
  const text = Object.entries(values).reduce((t, [k, v]) => t.split(k).join(v), typeof input === 'string' ? input : JSON.stringify(input));
  return JSON.parse(text); // a Lambda target's input must be well-formed JSON
};

export const createJsRunner = ({ importModule = (url) => import(/* @vite-ignore */ url) } = {}) => {
  let sdk = null;
  let cdk = null;
  let scenario = {};
  let transcript = [];
  let size = 0;
  let webLog = [];
  let lastFiles = {};
  let lineMaps = {};
  let scope = null;
  let pendingTimers = 0;
  let epoch = 0; // which run started a timer: one left over from an earlier run must not count in this one
  let activity = 0;
  // The practice clock: null for the real time, else where a run's clock started
  let clockAt = null;
  let clockBase = 0;
  const now = () => (clockAt === null ? RealDate.now() : clockAt + (RealDate.now() - clockBase));
  const setClock = (iso) => {
    const at = iso === undefined || iso === null ? NaN : RealDate.parse(iso);
    clockAt = Number.isNaN(at) ? null : at;
    clockBase = RealDate.now();
  };
  const PracticeDate = practiceDate(now);
  // One presigner signs URLs (the SDK's getSignedUrl) and checks requests to them (the pretend fetch)
  const presigner = makePresigner();

  const proc = {
    env: {},
    argv: ['/usr/local/bin/node', '/var/task/index.mjs'],
    exitCode: undefined,
    platform: 'linux',
    // The latest Node.js 24 release on nodejs.org/dist (read 2026-11-30); Lambda's
    // nodejs24.x may report a nearby patch release, as AWS updates it on its own schedule.
    version: 'v24.23.0',
    versions: { node: '24.23.0' },
    cwd: () => '/var/task',
    exit(code = 0) { throw new ExitSignal(code); },
    memoryUsage: () => ({ rss: 52428800, heapUsed: 8388608, heapTotal: 16777216 }),
  };
  globalThis.__practiceProcess = proc;

  const write = (stream, text) => {
    activity += 1;
    if (size > MAX_OUTPUT) return;
    size += text.length;
    if (size > MAX_OUTPUT) text = `${text.slice(0, Math.max(0, text.length - (size - MAX_OUTPUT)))}\n... (output cut off after 200,000 characters)\n`;
    const last = transcript[transcript.length - 1];
    if (last && last.stream === stream) last.text += text;
    else transcript.push({ stream, text });
  };
  const say = (stream, text) => write(stream, text.endsWith('\n') ? text : `${text}\n`);

  const makeConsole = () => {
    const counts = {};
    const timers = {};
    const line = (stream) => (...args) => say(stream, formatArgs(args));
    return {
      log: line('out'), info: line('out'), debug: line('out'), trace: line('err'), warn: line('err'), error: line('err'),
      dir: (v) => say('out', inspect(v, 1).replace(/^/, '')),
      table: (v) => say('out', inspect(v, 1)),
      assert: (ok, ...args) => { if (!ok) say('err', `Assertion failed${args.length ? `: ${formatArgs(args)}` : ''}`); },
      count: (label = 'default') => { counts[label] = (counts[label] || 0) + 1; say('out', `${label}: ${counts[label]}`); },
      time: (label = 'default') => { timers[label] = performance.now(); },
      timeEnd: (label = 'default') => { if (timers[label] !== undefined) say('out', `${label}: ${(performance.now() - timers[label]).toFixed(3)}ms`); delete timers[label]; },
      group: line('out'), groupEnd: () => {},
    };
  };

  // Timers the learner's code starts, so a run waits for them like Node does
  const timerApi = () => ({
    setTimeout: (fn, ms, ...args) => {
      const mine = epoch;
      pendingTimers += 1;
      const id = setTimeout(() => { if (mine === epoch) pendingTimers -= 1; activity += 1; fn(...args); }, ms);
      return id;
    },
    clearTimeout: (id) => { if (id !== undefined) { clearTimeout(id); pendingTimers = Math.max(0, pendingTimers - 1); } },
  });

  const install = () => {
    const fetchFn = makeFakeFetch(scenario.web || {}, webLog, 0.1, { presigner, store: sdk?.presignedStore });
    const trackedFetch = (...args) => {
      activity += 1;
      const mine = epoch;
      pendingTimers += 1;
      const p = fetchFn(...args);
      p.finally(() => { if (mine === epoch) pendingTimers -= 1; activity += 1; }).catch(() => {});
      return p;
    };
    globalThis.__practice = { console: makeConsole(), fetch: trackedFetch, process: proc, Date: PracticeDate, ...timerApi() };
    return globalThis.__practice;
  };

  // Wait for timers, fetches and AWS calls started by the code, like Node waits for its event loop
  const settle = async (limitMs) => {
    const start = Date.now();
    let quiet = 0;
    let seen = -1;
    while (Date.now() - start < limitMs) {
      await new Promise((r) => setTimeout(r, pendingTimers ? 5 : 0));
      const now = activity + (sdk ? sdk.state.calls.length : 0);
      if (pendingTimers === 0 && now === seen) quiet += 1;
      else quiet = 0;
      seen = now;
      if (quiet >= 4) return true;
    }
    return false;
  };

  const mapLine = (file, line) => {
    const map = lineMaps[file];
    return map && map[line - 1] !== undefined ? map[line - 1] + 1 : line;
  };

  // The learner's own frames of an error's stack: [{ fn, file, line, column }], first one first
  const ownFrames = (e) => {
    const fileNames = Object.keys(lastFiles).map((f) => f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
    const frameRe = fileNames ? new RegExp(`(${fileNames}|<console>):(\\d+):(\\d+)`) : null;
    const frames = [];
    for (const raw of String(e?.stack || '').split('\n').slice(1)) {
      // A module's top-level frames show its data: URL; its sourceURL comment names the file
      const inline = raw.match(/data:text\/javascript\S*?sourceURL%3D([^%\s]+)%0A\S*?:(\d+):(\d+)\)?$/); // (encoded code can contain ")")
      const m = inline || (frameRe && raw.match(frameRe));
      if (!m) continue;
      const mapped = m[1] === '<console>' ? Number(m[2]) : mapLine(m[1], Number(m[2]));
      const fn = raw.trim().replace(/^at\s+/, '').replace(/\s*\(?(data:|[\w./<>-]+:\d+:\d+).*$/, '');
      frames.push({ fn, file: m[1], line: mapped, column: Number(m[3]) });
    }
    return { frames, line: frames[0]?.line ?? null, file: frames[0]?.file ?? null };
  };
  nodeTest.setLocator(ownFrames);

  // The tests a file registered with node:test, run and printed like `node --test`
  const runTests = async (quiet) => {
    const out = await nodeTest.run({ write: quiet ? undefined : (text) => write('out', text) });
    return out;
  };

  // "TypeError: x (index.mjs:3:12)" with only the learner's own frames
  const report = (e, label = '') => {
    if (e instanceof ExitSignal) return null;
    if (!(e instanceof Error)) {
      say('err', `${label}Uncaught ${inspect(e, 1)}`);
      return { type: typeof e, message: String(e), line: null };
    }
    const { frames, line, file } = ownFrames(e);
    const head = e.$metadata
      ? `${e.name}: ${e.message}\n  $metadata: { httpStatusCode: ${e.$metadata.httpStatusCode}, requestId: '${e.$metadata.requestId}' }`
      : `${e.name}${e.code === 'ERR_ASSERTION' ? ' [ERR_ASSERTION]' : ''}: ${e.message}`; // as Node prints a failed assert
    say('err', `${label}${head}${frames.length ? `\n${frames.slice(0, 6).map((f) => `    at ${f.fn ? `${f.fn} ` : ''}(${f.file}:${f.line}:${f.column})`).join('\n')}` : ''}`);
    const tip = e.$metadata
      ? 'AWS answered with an error. err.name says which (here ' + e.name + '): catch it with try/catch and decide what to do.'
      : e instanceof ModuleError ? null : tipFor(`${e.name}: ${e.message}`);
    if (tip) say('tip', `Tip: ${tip}`);
    return { type: e.name, message: e.message, line, file, aws: !!e.$metadata };
  };

  const load = async () => {
    if (!sdk) {
      sdk = await importModule(SDK_URL);
      globalThis.__practiceSdk = sdk; // what '@aws-sdk/…' imports resolve to (modules.js)
      sdk.usePresigner(presigner);
    }
    if (!cdk) {
      cdk = await importModule(CDK_URL);
      globalThis.__practiceCdk = cdk; // what 'aws-cdk-lib…' and 'constructs' imports resolve to (modules.js)
    }
  };

  const begin = () => {
    transcript = [];
    size = 0;
    pendingTimers = 0;
    epoch += 1;
  };

  const snapshot = () => {
    const last = cdk.practice.synths[cdk.practice.synths.length - 1];
    return {
      aws: sdk.snapshot(),
      web: { log: webLog.map((e) => ({ ...e })) },
      cdk: last ? { stacks: Object.fromEntries(last.stacks.map((s) => [s.stackName, s.template])) } : null,
    };
  };

  const finish = (result) => ({
    ...result,
    transcript,
    stdout: transcript.filter((c) => c.stream === 'out').map((c) => c.text).join(''),
    stderr: transcript.filter((c) => c.stream === 'err').map((c) => c.text).join(''),
    ...snapshot(),
  });

  const newScope = () => {
    const base = Object.create(null);
    const p = globalThis.__practice || install();
    Object.assign(base, { console: p.console, fetch: p.fetch, process: proc, Date: PracticeDate });
    return base;
  };

  const runProbe = async (body, mod) => {
    if (!body) return undefined;
    const saved = transcript;
    const savedSize = size;
    transcript = [];
    try {
      const fn = new AsyncFunction('mod', 'practice', body);
      const value = await Promise.race([
        fn(mod || {}, practiceHelper()),
        new Promise((_, reject) => setTimeout(() => reject(new Error('The check timed out')), 8000)),
      ]);
      return { value: JSON.parse(JSON.stringify(value ?? null)) };
    } catch (e) {
      return { error: e?.name || 'Error', message: String(e?.message || e) };
    } finally {
      transcript = saved;
      size = savedSize;
    }
  };

  const practiceHelper = () => ({
    aws: () => sdk.snapshot(),
    state: sdk.state,
    resetAws: (aws) => sdk.reset(aws),
    web: scenario.web || {},
    webLog,
    fetch: (...args) => globalThis.__practice.fetch(...args), // the pretend internet, presigned S3 URLs included
    setSite: (url, entry) => { (scenario.web = scenario.web || {})[url] = entry; },
    context: lambdaContext,
    apiEvent,
    // EventBridge Scheduler's event ({ input, at, attempt, name, rule }), and the practice clock
    scheduledEvent: (opts) => scheduledEventFor(opts, { now: now(), region: scenario.aws?.region || 'us-east-1', account: scenario.aws?.account || '111122223333' }),
    clock: (iso) => { if (iso !== undefined) setClock(iso); return new RealDate(now()).toISOString(); },
    runTests: testVariant,
    cdk: () => snapshot().cdk,
    output: () => transcript.map((c) => c.text).join(''),
    // The whole practice account: judge a run on a fresh copy, then put the learner's back
    checkpoint: () => sdk.checkpoint(),
    restore: (saved) => (saved ? sdk.restore(saved) : sdk.reset(scenario.aws || {})),
    // Amazon SQS and Lambda's event source mapping (sqsBegin/sqsFinish are the pieces)
    sqsEvent: (bodies, queue) => sdk.sampleSqsEvent(bodies, queue),
    sqsBegin: (queue, batchSize) => sdk.sqsBegin(queue, batchSize),
    sqsFinish: (batch, response, error, report) => sdk.sqsFinish(batch, response, error, report),
    sqsPoll,
    sqsDrain: async (queue, handler, opts = {}) => {
      const rounds = [];
      for (let i = 0; i < (opts.maxPolls || 20); i += 1) {
        const round = await sqsPoll(queue, handler, opts);
        if (!round) break;
        rounds.push(round);
      }
      return rounds;
    },
  });

  // One round of the event source mapping: receive a batch, invoke the handler, delete what succeeded.
  // Returns null when the queue has nothing to give.
  const sqsPoll = async (queue, handler, { batchSize = 10, reportBatchItemFailures = false } = {}) => {
    const batch = sdk.sqsBegin(queue, batchSize);
    if (!batch.event) return null;
    let response = null;
    let error = null;
    try {
      response = await handler(JSON.parse(JSON.stringify(batch.event)), lambdaContext());
      response = response === undefined ? null : JSON.parse(JSON.stringify(response)); // what Lambda reads is the JSON
    } catch (e) {
      error = { type: e?.name || 'Error', message: String(e?.message || e) };
    }
    const done = sdk.sqsFinish(batch, response, error, reportBatchItemFailures);
    return { ...done, bodies: batch.messages.map((m) => m.body), messageIds: batch.messages.map((m) => m.id), response, error, waited: batch.waited, deadLettered: batch.deadLettered };
  };

  // For checks of steps where the learner writes tests: run the tests in `path`
  // again, quietly, with some files swapped (say, the code under test with a
  // bug planted in it). The pretend AWS goes back to the scenario's first.
  // Returns { tests, pass, fail, error, aws }; real tests pass on the right
  // code and fail on every copy with a bug.
  const testVariant = async ({ path, files: swapped = {} } = {}) => {
    const files = { ...lastFiles, ...swapped };
    if (!(path in files)) throw new Error(`runTests: no file ${path}`);
    sdk.reset(scenario.aws || {});
    nodeTest.end();
    let error = null;
    let tests = [];
    try {
      await importModule(linkModules(files).url(path));
      ({ tests } = await runTests(true));
    } catch (e) {
      error = { name: e?.name || 'Error', message: String(e?.message || e) };
    } finally {
      nodeTest.end();
    }
    const ran = tests.filter((t) => !t.skipped && !t.todo);
    return { tests, pass: ran.filter((t) => t.ok).length, fail: ran.filter((t) => !t.ok).length, error, aws: sdk.snapshot() };
  };

  // An API Gateway HTTP API event (payload format 2.0), optionally signed in through Cognito
  const apiEvent = ({ method = 'GET', path = '/', body, headers = {}, query, pathParameters, claims, routeKey } = {}) => {
    const now = new Date();
    const qs = query ? new URLSearchParams(query).toString() : '';
    const event = {
      version: '2.0',
      routeKey: routeKey || `${method} ${path}`,
      rawPath: path,
      rawQueryString: qs,
      headers: { 'content-type': 'application/json', host: 'abc123.execute-api.us-east-1.amazonaws.com', 'user-agent': 'Mozilla/5.0', ...headers },
      requestContext: {
        accountId: scenario.aws?.account || '111122223333', apiId: 'abc123', domainName: 'abc123.execute-api.us-east-1.amazonaws.com', domainPrefix: 'abc123',
        http: { method, path, protocol: 'HTTP/1.1', sourceIp: '203.0.113.20', userAgent: 'Mozilla/5.0' },
        requestId: 'JKJaXmPLvHcESHA=', routeKey: routeKey || `${method} ${path}`, stage: '$default',
        time: now.toUTCString(), timeEpoch: now.getTime(),
      },
      isBase64Encoded: false,
    };
    if (query) event.queryStringParameters = { ...query };
    if (pathParameters) event.pathParameters = { ...pathParameters };
    if (body !== undefined) event.body = typeof body === 'string' ? body : JSON.stringify(body);
    if (claims) {
      event.requestContext.authorizer = { jwt: { claims: { iss: 'https://cognito-idp.us-east-1.amazonaws.com/us-east-1_EXAMPLE', token_use: 'id', ...claims }, scopes: null } };
    }
    return event;
  };

  const lambdaContext = (timeoutMs = 30000, name = 'practice-function') => {
    const started = Date.now();
    const id = globalThis.crypto.randomUUID();
    return {
      functionName: name,
      functionVersion: '$LATEST',
      invokedFunctionArn: `arn:aws:lambda:${scenario.aws?.region || 'us-east-1'}:${scenario.aws?.account || '111122223333'}:function:${name}`,
      memoryLimitInMB: '128',
      awsRequestId: id,
      logGroupName: `/aws/lambda/${name}`,
      logStreamName: `2026/10/30/[$LATEST]${id.replace(/-/g, '')}`,
      getRemainingTimeInMillis: () => Math.max(0, timeoutMs - (Date.now() - started)),
      callbackWaitsForEmptyEventLoop: true,
    };
  };

  const invokeHandler = async (mod, invoke) => {
    const name = invoke.handler || 'handler';
    const fn = mod?.[name];
    if (typeof fn !== 'function') {
      say('err', `Runtime.HandlerNotFound: index.${name} is undefined or not exported`);
      say('tip', `Tip: Lambda calls the function the file exports as "${name}": export const ${name} = async (event) => { ... }`);
      return { error: { type: 'Runtime.HandlerNotFound', message: `${name} is undefined or not exported` } };
    }
    const timeoutS = invoke.timeout || 3;
    const ctx = lambdaContext(timeoutS * 1000, invoke.function);
    // invoke.sqs = { queue, batchSize, reportBatchItemFailures }: the event is the next batch of the
    // practice queue, and afterwards the queue is treated the way Lambda's event source mapping treats it
    const source = invoke.sqs;
    let batch = null;
    if (source) {
      const size = source.batchSize || 10;
      batch = sdk.sqsBegin(source.queue, size);
      if (batch.waited) say('info', `Practice clock: ${batch.waited} seconds later, the messages left on the queue are visible again.`);
      if (batch.deadLettered.length) {
        const n = batch.deadLettered.length;
        say('info', `Amazon SQS moved ${n} message${n === 1 ? '' : 's'} to the dead-letter queue: received too many times without being deleted.`);
      }
      if (!batch.event) {
        say('info', `The queue ${source.queue} is empty, so Lambda has nothing to invoke the function with. "Reset the practice account" fills it again.`);
        return { skipped: true, sqs: { batch: 0, deadLettered: batch.deadLettered, waited: batch.waited } };
      }
      const n = batch.messages.length;
      say('info', `Lambda took ${n} message${n === 1 ? '' : 's'} from ${source.queue} (batch size ${size}) and invokes the function with them:`);
    }
    // invoke.schedule = { input, at, attempt, name, rule }: the event EventBridge Scheduler sends (scheduledEventFor)
    let event;
    if (invoke.schedule) {
      const s = invoke.schedule;
      event = scheduledEventFor(s, { now: now(), region: scenario.aws?.region || 'us-east-1', account: scenario.aws?.account || '111122223333' });
      const what = s.rule ? `The scheduled rule ${s.name || 'weekly-digest'} sends the function a Scheduled Event` : `EventBridge Scheduler runs the schedule ${s.name || 'weekly-digest'} and invokes the function (asynchronously) with ${s.input === undefined || s.input === null ? 'an empty event, because the schedule has no input' : 'the schedule\'s input'}`;
      say('info', `${what}:\n${JSON.stringify(event)}`);
    } else event = JSON.parse(JSON.stringify(batch ? batch.event : invoke.event ?? {}));
    say('info', `START RequestId: ${ctx.awsRequestId} Version: $LATEST`);
    const started = performance.now();
    const out = {};
    const limit = Math.min(timeoutS * 1000, 8000);
    try {
      const response = await Promise.race([
        Promise.resolve().then(() => fn(event, ctx)),
        new Promise((_, reject) => setTimeout(() => reject(Object.assign(new Error(`Task timed out after ${timeoutS.toFixed(2)} seconds`), { name: 'Sandbox.Timedout' })), limit)),
      ]);
      try {
        const text = JSON.stringify(response === undefined ? null : response, null, 2);
        out.response = JSON.parse(text);
        out.text = text;
      } catch (e) {
        out.error = { type: 'Runtime.MarshalError', message: `Unable to marshal response: ${e.message}` };
      }
    } catch (e) {
      if (e?.name === 'Sandbox.Timedout') {
        say('err', e.message);
        out.error = { type: 'Sandbox.Timedout', message: e.message };
      } else {
        out.error = report(e, '') || { type: 'Error', message: 'exit' };
      }
    }
    const took = performance.now() - started;
    say('info', `END RequestId: ${ctx.awsRequestId}`);
    say('info', `REPORT RequestId: ${ctx.awsRequestId}\tDuration: ${took.toFixed(2)} ms\tBilled Duration: ${Math.ceil(took)} ms\tMemory Size: 128 MB`);
    if (out.error) say('info', `Response:\n${JSON.stringify({ errorType: out.error.type, errorMessage: out.error.message }, null, 2)}`);
    else say('info', `Response:\n${out.text}`);
    delete out.text;
    if (batch) {
      const done = sdk.sqsFinish(batch, out.response, out.error, source.reportBatchItemFailures ?? false);
      const n = batch.messages.length;
      const kept = done.returned.length;
      const again = `visible again after the queue's visibility timeout (${sdk.state.sqs[source.queue].attrs.VisibilityTimeout} seconds)`;
      if (done.outcome === 'success') say('info', `Lambda took that as success for the whole batch and deleted ${n > 1 ? 'all ' : ''}${n} message${n === 1 ? '' : 's'} from the queue.`);
      else if (done.outcome === 'partial') say('info', `Lambda deleted ${n - kept} message${n - kept === 1 ? '' : 's'}. The ${kept} in batchItemFailures stay${kept === 1 ? 's' : ''} on the queue, ${again}.`);
      else if (done.outcome === 'failure') say('info', `The function failed, so Lambda deleted nothing: all ${n} message${n === 1 ? '' : 's'} stay on the queue, ${again}.`);
      else say('info', `Lambda can't use that response (${done.why}), so it counts the whole batch as failed: all ${n} message${n === 1 ? '' : 's'} stay on the queue, ${again}.`);
      out.sqs = { batch: n, messageIds: batch.messages.map((m) => m.id), bodies: batch.messages.map((m) => m.body), waited: batch.waited, deadLettered: batch.deadLettered, ...done };
    }
    return out;
  };

  return {
    async reset({ scenario: next = {} } = {}) {
      await load();
      scenario = JSON.parse(JSON.stringify(next || {}));
      sdk.reset(scenario.aws || {});
      cdk.practice.reset();
      webLog = [];
      setClock(scenario.clock);
      for (const k of Object.keys(proc.env)) delete proc.env[k];
      Object.assign(proc.env, { AWS_REGION: scenario.aws?.region || 'us-east-1', AWS_LAMBDA_FUNCTION_NAME: 'practice-function', ...(scenario.env || {}) });
      install();
      scope = newScope();
      lastFiles = {};
      return { ok: true };
    },

    async run({ path, files, lineMaps: maps = {}, probe, invoke }) {
      await load();
      begin();
      lastFiles = files;
      lineMaps = maps;
      setClock(scenario.clock); // every run starts at the practice time
      install();
      cdk.practice.reset();
      nodeTest.end();
      let mod = null;
      let error = null;
      let exitCode = 0;
      let tests = [];
      try {
        mod = await importModule(linkModules(files).url(path));
      } catch (e) {
        if (e instanceof ExitSignal) exitCode = e.code;
        else { error = report(e); exitCode = 1; }
      }
      if (!error) {
        const settled = await settle(invoke ? 1000 : 7000);
        if (!settled && !invoke) say('info', '(still waiting on timers or requests after 7 seconds: stopped waiting)');
        if (nodeTest.pending()) {
          const ran = await runTests(false);
          tests = ran.tests;
          if (!ran.ok) exitCode = 1; // as node --test does
        }
      }
      nodeTest.end();
      if (proc.exitCode !== undefined) { exitCode = proc.exitCode; proc.exitCode = undefined; }
      const result = { error, exitCode, tests };
      if (mod && invoke) {
        result.invoke = await invokeHandler(mod, invoke);
        await settle(500);
      }
      if (!invoke && cdk.practice.synths.length) {
        for (const stack of cdk.practice.synths[cdk.practice.synths.length - 1].stacks) {
          say('info', `Synthesized stack ${stack.stackName} (CloudFormation template):\n${JSON.stringify(stack.template, null, 2)}`);
        }
      }
      result.probe = await runProbe(probe, mod);
      // The console can use what the file exported, as `mod` and by name
      scope = newScope();
      if (mod) { scope.mod = mod; Object.assign(scope, mod); }
      return finish(result);
    },

    async cell({ source, files = lastFiles, probe }) {
      await load();
      begin();
      if (!scope) scope = newScope();
      if (Object.keys(files || {}).length) lastFiles = files; // so errors and a step's check can name them
      const p = globalThis.__practice;
      Object.assign(scope, { console: p.console, fetch: p.fetch, Date: PracticeDate });
      const proxy = new Proxy(scope, {
        has: (t, k) => typeof k === 'string' && !['__scope', '__import', 'arguments'].includes(k),
        get: (t, k) => {
          if (k === Symbol.unscopables) return undefined;
          if (k in t) return t[k];
          if (k in globalThis) {
            // Called through `with`, a global function's `this` would be the scope, and the
            // browser refuses (atob, setTimeout: "Illegal invocation"). Classes keep their statics.
            const v = globalThis[k];
            return typeof v === 'function' && /^[a-z]/.test(k) ? v.bind(globalThis) : v;
          }
          throw new ReferenceError(`${String(k)} is not defined`);
        },
        set: (t, k, v) => { t[k] = v; return true; },
      });
      let error = null;
      let tests = [];
      nodeTest.end();
      try {
        let code = cellImports(source, files);
        // Top-level declarations become console variables that last between lines
        code = code
          .replace(/^(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=/gm, '$1 =')
          .replace(/^(async\s+)?function\s*(\*?)\s*([A-Za-z_$][\w$]*)\s*\(/gm, (m, a, star, name) => `${name} = ${a || ''}function${star} ${name}(`)
          .replace(/^class\s+([A-Za-z_$][\w$]*)/gm, '$1 = class $1');
        let fn;
        try {
          fn = new AsyncFunction('__scope', '__import', `with (__scope) { return (${code}\n) }`);
        } catch {
          const lines = code.trimEnd().split('\n');
          const last = lines.pop();
          try {
            fn = new AsyncFunction('__scope', '__import', `with (__scope) { ${lines.join('\n')}\n; return (${last.replace(/;\s*$/, '')}\n) }`);
          } catch {
            fn = new AsyncFunction('__scope', '__import', `with (__scope) { ${code}\n }`);
          }
        }
        const value = await fn(proxy, importModule);
        await settle(3000);
        if (nodeTest.pending()) ({ tests } = await runTests(false)); // a test() typed in the console runs right away
        else if (value !== undefined) say('out', inspect(value, typeof value === 'string' ? 1 : 0)); // strings in quotes, like Node's console
      } catch (e) {
        if (e instanceof ExitSignal) say('info', `(process.exit(${e.code}) ends a program; in the console it does nothing)`);
        else error = report(e, 'Uncaught ');
      }
      nodeTest.end();
      return finish({ error, exitCode: error ? 1 : 0, tests, probe: await runProbe(probe, scope.mod) });
    },
  };
};
