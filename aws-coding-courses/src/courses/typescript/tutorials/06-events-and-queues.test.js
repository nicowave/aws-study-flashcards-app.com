// Tutorial 6's checks, tried the way learners will try them: for each practice
// step, wrong answers that must not pass (with the feedback they should get)
// and right answers written in other styles than the one shown, which must
// pass. Also: every planted copy compiles and differs from the right file,
// every ```ts block of the lesson text runs in the practice console, and the
// shell blocks learners copy are safe to paste into zsh.
import { describe, it, expect } from 'vitest';
import { nodeRunner, prepareFiles, transpile } from '../../../engine/js/nodeJs';
import tutorial, { CONSUMER_BUGS, EVENTS_MODULE, STACK_CLASS } from './06-events-and-queues';

const jsr = nodeRunner();
const step = (id) => tutorial.steps.find((s) => s.id === id);
const starterOf = (id, path) => step(id).files.find((f) => f.path === path).starter;
const solutionOf = (id, path) => {
  const s = step(id);
  if (typeof s.solution === 'string') return path === s.files[0].path ? s.solution : starterOf(id, path);
  return s.solution[path] ?? starterOf(id, path);
};
const swap = (text, from, to) => {
  if (!text.includes(from)) throw new Error(`"${from}" is not in the file`);
  return text.split(from).join(to);
};
const edit = (text, ...pairs) => pairs.reduce((t, [from, to]) => swap(t, from, to), text);

// One press of the first file's button, as the page does it: every file goes
// to the compiler, the file runs (invoked, for a Lambda step), then the probe
// and the check. Pressed twice: the second run must be judged the same, on
// the account the first one left behind (the page never resets it).
const press = async (id, changed = {}) => {
  const s = step(id);
  const sources = Object.fromEntries(s.files.map((f) => [f.path, changed[f.path] ?? f.starter ?? '']));
  await jsr.reset({ scenario: typeof s.scenario === 'function' ? s.scenario() : s.scenario });
  const prepared = await prepareFiles(sources);
  const once = () => jsr.run({ path: s.files[0].path, files: prepared.files, lineMaps: prepared.lineMaps, probe: s.probe, invoke: s.files[0].invoke });
  const result = await once();
  const started = performance.now();
  const again = await once();
  const ms = performance.now() - started;
  const verdict = s.check({
    result: again, invoke: again.invoke, aws: again.aws, web: again.web, cdk: again.cdk, probe: again.probe?.value, probeError: again.probe?.error,
    files: sources, diagnostics: prepared.diagnostics, kind: 'run', sources,
  });
  return { verdict, result, ms, diagnostics: prepared.diagnostics };
};

// expected: 'PASS', 'NULL' (no verdict), or a pattern the feedback must match
const expectVerdict = (name, verdict, expected, detail) => {
  const got = verdict === true ? 'PASS' : verdict === null || verdict === undefined ? 'NULL' : String(verdict);
  if (expected instanceof RegExp) {
    if (verdict === true || !expected.test(got)) throw new Error(`${name}: expected feedback like ${expected}, got: ${got}\n${detail}`);
  } else if (got !== expected) {
    throw new Error(`${name}: expected ${expected}, got: ${got}\n${detail}`);
  }
};

const run = (id, file, cases) => {
  describe(`events-and-queues / ${id}`, () => {
    for (const [name, expected, changed] of cases) {
      it(name, async () => {
        const files = typeof changed === 'string' ? { [file]: changed } : changed;
        const { verdict, result, ms, diagnostics } = await press(id, files);
        expectVerdict(name, verdict, expected, `${diagnostics.map((d) => d.text).join('\n')}\n${result.stdout}\n${result.stderr}\n${String(JSON.stringify(result.probe)).slice(0, 2000)}`);
        expect(ms).toBeLessThan(2000);
      });
    }
  });
};

// ---------------------------------------------------------------------------
// The catalogue
// ---------------------------------------------------------------------------

const E = solutionOf('catalogue', 'events.ts');
const SATISFIES = '} as const satisfies Record<string, Record<string, FieldKind>>;';
const STREAK = "  'streak.reached': { userId: 'string', days: 'number' },\n";

run('catalogue', 'events.ts', [
  ['the answer passes', 'PASS', E],
  ['the starter has type errors', /TypeScript still reports 5 errors.*as const/, starterOf('catalogue', 'events.ts')],
  ['as const without satisfies', /satisfies/, swap(E, SATISFIES, '} as const;')],
  ['a type annotation instead of satisfies', /as const/, edit(E, ['export const CATALOGUE = {', 'export const CATALOGUE: Record<string, Record<string, FieldKind>> = {'], [SATISFIES, '};'])],
  ['streak.reached still missing', /TypeScript still reports/, swap(E, STREAK, '')],
  ['a guard that only looks at the type', /days written as text/, swap(E, '  return Object.entries(entry[1]).every(([field, kind]) => typeof value[field] === kind);', '  return true;')],
  ['a guard that crashes on null', /null/, swap(E, '  if (!isRecord(value)) return false;\n', "  if (typeof value !== 'object') return false;\n  const v: object = value as object;\n  if (!('type' in v)) return false;\n  if (!isRecord(value)) return false;\n")],
  ['any to quiet the compiler', /the type any/, swap(E, 'const examples: StudyEvent[] = [', 'const examples: any[] = [')],
  ['right: satisfies with an index signature, and a guard written with for...of', 'PASS', edit(E,
    [SATISFIES, '} as const satisfies { [type: string]: { [field: string]: FieldKind } };'],
    ['  return Object.entries(entry[1]).every(([field, kind]) => typeof value[field] === kind);', '  for (const [field, kind] of Object.entries(entry[1])) {\n    if (typeof value[field] !== kind) return false;\n  }\n  return true;'])],
  ['right: the new kind written first', 'PASS', edit(E, [STREAK, ''], ["export const CATALOGUE = {\n", `export const CATALOGUE = {\n${STREAK}`])],
]);

// ---------------------------------------------------------------------------
// The producer
// ---------------------------------------------------------------------------

const P = solutionOf('producer', 'producer.ts');
const P_LOOP = P.slice(P.indexOf('  let sent = 0;'), P.indexOf('  return { sent, failed };'));
const withLoop = (loop) => swap(P, P_LOOP, loop);

run('producer', 'producer.ts', [
  ['the answer passes', 'PASS', P],
  ['the starter sends everything at once', /TooManyEntriesInBatchRequest.*chunks/, starterOf('producer', 'producer.ts')],
  ['chunks of 10, but Failed ignored', /SQS refused one entry/, swap(P, "    for (const entry of out.Failed ?? []) {\n      const event = chunk.find((_, i) => `e${i}` === entry.Id);\n      if (event) failed.push(event);\n    }\n", '')],
  ['counts every entry as sent', /SQS refused one entry/, swap(P, 'sent += out.Successful?.length ?? 0;', 'sent += chunk.length;')],
  ['one SendMessage per event', /SendMessageBatchCommand, ten to a request/, edit(P,
    ["import { SQSClient, SendMessageBatchCommand } from '@aws-sdk/client-sqs';", "import { SQSClient, SendMessageCommand } from '@aws-sdk/client-sqs';"],
    [P_LOOP, '  let sent = 0;\n  const failed: StudyEvent[] = [];\n  for (const event of events) {\n    await sqs.send(new SendMessageCommand({ QueueUrl: queueUrl, MessageBody: JSON.stringify(event) }));\n    sent += 1;\n  }\n'])],
  ['chunks of 5', /made 5 requests/, edit(P, ['start += 10', 'start += 5'], ['start + 10', 'start + 5'])],
  ['an empty list still makes a request', /publish\(\[\]\) failed with EmptyBatchRequest/, withLoop(`  let sent = 0;
  const failed: StudyEvent[] = [];
  let start = 0;
  do {
    const chunk = events.slice(start, start + 10);
    const out = await sqs.send(new SendMessageBatchCommand({
      QueueUrl: queueUrl,
      Entries: chunk.map((event, i) => ({ Id: \`e\${i}\`, MessageBody: JSON.stringify(event) })),
    }));
    sent += out.Successful?.length ?? 0;
    for (const entry of out.Failed ?? []) {
      const event = chunk.find((_, i) => \`e\${i}\` === entry.Id);
      if (event) failed.push(event);
    }
    start += 10;
  } while (start < events.length);
`)],
  ['the events sent as text that is not JSON', /as JSON/, swap(P, 'MessageBody: JSON.stringify(event)', 'MessageBody: `${event.type}:${event.userId}`')],
  ['right: Ids numbered across the whole list, and a Map back to the events', 'PASS', withLoop(`  let sent = 0;
  const failed: StudyEvent[] = [];
  const byId = new Map<string, StudyEvent>();
  events.forEach((event, n) => byId.set(\`event-\${n}\`, event));
  const ids = [...byId.keys()];
  while (ids.length) {
    const chunk = ids.splice(0, 10);
    const out = await sqs.send(new SendMessageBatchCommand({
      QueueUrl: queueUrl,
      Entries: chunk.map((Id) => ({ Id, MessageBody: JSON.stringify(byId.get(Id)) })),
    }));
    sent += (out.Successful ?? []).length;
    for (const { Id } of out.Failed ?? []) {
      const event = Id === undefined ? undefined : byId.get(Id);
      if (event !== undefined) failed.push(event);
    }
  }
`)],
  ['right: the entries in Failed sent once more', 'PASS', withLoop(`  let sent = 0;
  const failed: StudyEvent[] = [];
  for (let start = 0; start < events.length; start += 10) {
    const chunk = events.slice(start, start + 10);
    const entries = chunk.map((event, i) => ({ Id: \`e\${i}\`, MessageBody: JSON.stringify(event) }));
    const out = await sqs.send(new SendMessageBatchCommand({ QueueUrl: queueUrl, Entries: entries }));
    sent += out.Successful?.length ?? 0;
    const again = entries.filter((e) => (out.Failed ?? []).some((f) => f.Id === e.Id));
    if (!again.length) continue;
    const retry = await sqs.send(new SendMessageBatchCommand({ QueueUrl: queueUrl, Entries: again }));
    sent += retry.Successful?.length ?? 0;
    for (const entry of retry.Failed ?? []) {
      const event = chunk.find((_, i) => \`e\${i}\` === entry.Id);
      if (event) failed.push(event);
    }
  }
`)],
  ['a retry that sends the whole chunk again', /each of the 23 events once/, withLoop(`  let sent = 0;
  const failed: StudyEvent[] = [];
  for (let start = 0; start < events.length; start += 10) {
    const chunk = events.slice(start, start + 10);
    const entries = chunk.map((event, i) => ({ Id: \`e\${i}\`, MessageBody: JSON.stringify(event) }));
    const out = await sqs.send(new SendMessageBatchCommand({ QueueUrl: queueUrl, Entries: entries }));
    if (!out.Failed?.length) { sent += chunk.length; continue; }
    await sqs.send(new SendMessageBatchCommand({ QueueUrl: queueUrl, Entries: entries }));
    sent += chunk.length;
  }
`)],
  ['right: the chunks sent last to first', 'PASS', withLoop(`  let sent = 0;
  const failed: StudyEvent[] = [];
  for (let end = events.length; end > 0; end -= 10) {
    const chunk = events.slice(Math.max(0, end - 10), end);
    const out = await sqs.send(new SendMessageBatchCommand({
      QueueUrl: queueUrl,
      Entries: chunk.map((event, i) => ({ Id: \`e\${i}\`, MessageBody: JSON.stringify(event) })),
    }));
    sent += out.Successful?.length ?? 0;
    for (const entry of out.Failed ?? []) {
      const event = chunk.find((_, i) => \`e\${i}\` === entry.Id);
      if (event) failed.push(event);
    }
  }
`)],
  ['right: the chunks sent at the same time with Promise.all', 'PASS', withLoop(`  const chunks: StudyEvent[][] = [];
  for (let i = 0; i < events.length; i += 10) chunks.push(events.slice(i, i + 10));
  const results = await Promise.all(chunks.map(async (chunk) => {
    const out = await sqs.send(new SendMessageBatchCommand({
      QueueUrl: queueUrl,
      Entries: chunk.map((event, i) => ({ Id: String(i), MessageBody: JSON.stringify(event) })),
    }));
    const lost = (out.Failed ?? []).map((f) => chunk[Number(f.Id)]).filter((e): e is StudyEvent => e !== undefined);
    return { sent: out.Successful?.length ?? 0, lost };
  }));
  const sent = results.reduce((n, r) => n + r.sent, 0);
  const failed = results.flatMap((r) => r.lost);
`)],
]);

// ---------------------------------------------------------------------------
// The consumer
// ---------------------------------------------------------------------------

const C = solutionOf('consumer', 'consumer.ts');
const C_LOOP = C.slice(C.indexOf('  for (const record of event.Records) {'), C.indexOf('  return { batchItemFailures };'));
const C_START = starterOf('consumer', 'consumer.ts');
const ALL_CASES = swap(C_START, "      await recordStreak(event.userId, event.days);\n      return;\n", "      await recordStreak(event.userId, event.days);\n      return;\n    case 'account.deleted':\n      await forgetUser(event.userId);\n      return;\n");

run('consumer', 'consumer.ts', [
  ['the answer passes', 'PASS', C],
  ['the starter: the switch forgets a kind', /TypeScript still reports 1 error.*never/, C_START],
  ['every case, but JSON.parse(...) as StudyEvent', /uses "as"/, ALL_CASES],
  ['throws on a body that is not an event', /the function threw.*Error: Not an event/, swap(C, "      console.error(`Not an event from the catalogue: ${record.messageId}`);\n      batchItemFailures.push({ itemIdentifier: record.messageId });\n      continue;", '      throw new Error(`Not an event from the catalogue: ${record.messageId}`);')],
  ['reports the receipt handle', /messageId, not the receiptHandle/, swap(C, 'itemIdentifier: record.messageId', 'itemIdentifier: record.receiptHandle')],
  ['drops a body that is not an event', /deleted instead of reported/, swap(C, "      console.error(`Not an event from the catalogue: ${record.messageId}`);\n      batchItemFailures.push({ itemIdentifier: record.messageId });\n      continue;", '      continue;')],
  ['account.deleted does nothing', /Carla closed her account/, swap(C, '      await forgetUser(event.userId);\n', '')],
  ['reports everything when one fails', /Good events ended in the dead-letter queue/, swap(C, "      batchItemFailures.push({ itemIdentifier: record.messageId });\n      continue;", '      for (const r of event.Records) batchItemFailures.push({ itemIdentifier: r.messageId });\n      continue;')],
  ['a failed write makes the function throw', /When a write fails, the function throws/, CONSUMER_BUGS['db-error-throws']],
  ['a failed write is swallowed', /the record wasn't reported/, CONSUMER_BUGS['db-error-swallowed']],
  ['stops at the first failed write', /the record after it wasn't written/, CONSUMER_BUGS['stops-at-failure']],
  ['right: Promise.allSettled over the records', 'PASS', swap(C, C_LOOP, `  const settled = await Promise.allSettled(event.Records.map(async (record) => {
    const studyEvent = parseEvent(record.body);
    if (studyEvent === null) throw new Error('not an event');
    await handle(studyEvent);
  }));
  settled.forEach((outcome, i) => {
    const record = event.Records[i];
    if (outcome.status === 'rejected' && record) batchItemFailures.push({ itemIdentifier: record.messageId });
  });
`)],
  ['right: typed with SQSHandler, and if/else instead of a switch', 'PASS', edit(C,
    ["import type { SQSEvent, SQSBatchResponse, SQSBatchItemFailure } from 'aws-lambda';", "import type { SQSHandler, SQSBatchItemFailure } from 'aws-lambda';"],
    ['export const handler = async (event: SQSEvent): Promise<SQSBatchResponse> => {', 'export const handler: SQSHandler = async (event) => {'],
    [C.slice(C.indexOf('  switch (event.type) {'), C.indexOf('};\n\nexport const handler')), `  if (event.type === 'deck.completed') await recordDeck(event.userId, event.deckId, event.score);
  else if (event.type === 'streak.reached') await recordStreak(event.userId, event.days);
  else if (event.type === 'account.deleted') await forgetUser(event.userId);
  else {
    const forgotten: never = event;
    throw new Error(\`No case for \${JSON.stringify(forgotten)}\`);
  }
`])],
]);

// ---------------------------------------------------------------------------
// The stack
// ---------------------------------------------------------------------------

const S = solutionOf('stack', 'events-stack.ts');
const GRANT = '    queue.grantSendMessages(producer);\n';

run('stack', 'events-stack.ts', [
  ['the answer passes', 'PASS', S],
  ['the starter: one queue', /one queue/, starterOf('stack', 'events-stack.ts')],
  ['a dead-letter queue kept no longer than the source', /keeps messages for 4 days/, swap(S, '      retentionPeriod: Duration.days(14),\n', '')],
  ['maxReceiveCount 1', /maxReceiveCount is 1/, swap(S, 'maxReceiveCount: 5', 'maxReceiveCount: 1')],
  ['maxReceiveCount 0', /at least one receive/, swap(S, 'maxReceiveCount: 5', 'maxReceiveCount: 0')],
  ['both queues kept 14 days', /shorten the main queue/, swap(S, '      visibilityTimeout: Duration.seconds(consumerTimeout.toSeconds() * 6),\n', '      visibilityTimeout: Duration.seconds(consumerTimeout.toSeconds() * 6),\n      retentionPeriod: Duration.days(14),\n')],
  ['the default visibility timeout', /visibility timeout is 30 seconds.*180/, swap(S, '      visibilityTimeout: Duration.seconds(consumerTimeout.toSeconds() * 6),\n', '')],
  ['no reportBatchItemFailures', /reportBatchItemFailures: true/, swap(S, '      reportBatchItemFailures: true,\n', '')],
  ['the consumer reads the dead-letter queue', /reads the dead-letter queue/, swap(S, 'new SqsEventSource(queue, {', 'new SqsEventSource(deadLetters, {')],
  ['no event source', /Nothing invokes the consumer/, swap(S, "    consumer.addEventSource(new SqsEventSource(queue, {\n      batchSize: 10,\n      reportBatchItemFailures: true,\n    }));\n", '')],
  ['no grant for the producer', /may not send/, swap(S, GRANT, '')],
  ['the producer may consume as well', /read or delete/, swap(S, GRANT, `${GRANT}    queue.grantConsumeMessages(producer);\n`)],
  ['a retention the CDK refuses', 'NULL', swap(S, 'retentionPeriod: Duration.days(14)', 'retentionPeriod: Duration.days(15)')],
  ['right: other values in range, and maxConcurrency', 'PASS', edit(S,
    ['retentionPeriod: Duration.days(14)', 'retentionPeriod: Duration.days(10)'],
    ['visibilityTimeout: Duration.seconds(consumerTimeout.toSeconds() * 6)', 'visibilityTimeout: Duration.minutes(5)'],
    ['maxReceiveCount: 5', 'maxReceiveCount: 8'],
    ['      batchSize: 10,\n', '      batchSize: 5,\n      maxConcurrency: 5,\n'])],
]);

// ---------------------------------------------------------------------------
// The consumer's tests (planted copies)
// ---------------------------------------------------------------------------

const T = solutionOf('consumer-tests', 'consumer.test.ts');
const T_HEAD = T.slice(0, T.indexOf("test('a finished deck"));
const T_FIRST = T.slice(T.indexOf("test('a finished deck"), T.indexOf("test('a body that is not"));
const T_SECOND = T.slice(T.indexOf("test('a body that is not"), T.indexOf("test('when DynamoDB fails"));
const T_THIRD = T.slice(T.indexOf("test('when DynamoDB fails"));

run('consumer-tests', 'consumer.test.ts', [
  ['the answer passes', 'PASS', T],
  ['the starter (one test) is not enough', /isn't an event made the handler throw/, starterOf('consumer-tests', 'consumer.test.ts')],
  ['no test at all', /No test ran/, T_HEAD],
  ['counting the failures instead of naming them', /receiptHandle instead of messageId/, edit(T,
    ['assert.deepEqual(res.batchItemFailures, [{ itemIdentifier: event.Records[1].messageId }]);', 'assert.equal(res.batchItemFailures.length, 1);'],
    ['assert.deepEqual(res.batchItemFailures, [{ itemIdentifier: event.Records[0].messageId }]);', 'assert.equal(res.batchItemFailures.length, 1);'])],
  ['no check that the next record still ran', /stopped at the first failure/, swap(T, '  assert.equal(send.mock.callCount(), 2);\n', '')],
  ['no DynamoDB failure test', /a failed write made the handler throw/, `${T_HEAD}${T_FIRST}${T_SECOND}`],
  ['a test that fails on the right code', /although consumer.ts is right/, swap(T, 'event.Records[1].messageId }]', 'event.Records[0].messageId }]')],
  ['no mock: the tests reach the practice account', /reached the practice AWS account/, `${swap(T_HEAD, "const send = mock.method(DynamoDBDocumentClient.prototype, 'send', async () => ({}));\nbeforeEach(() => send.mock.resetCalls());\n", '')}${T_SECOND}`],
  ['right: describe/it, and assert.ok with some()', 'PASS', `${T_HEAD.replace("import { test, mock, beforeEach } from 'node:test';", "import { describe, it, mock, beforeEach } from 'node:test';")}describe('the consumer', () => {
  it('records a finished deck', async () => {
    const res = await handler(sqsEventOf({ type: 'deck.completed', userId: 'ana', deckId: 'aws-basics', score: 9 }));
    assert.equal(res.batchItemFailures.length, 0);
    const [call] = send.mock.calls;
    assert.ok(call && call.arguments[0] instanceof UpdateCommand);
    assert.deepEqual(call.arguments[0].input.Key, { userId: 'ana', item: 'deck#aws-basics' });
    assert.equal(send.mock.callCount(), 1);
  });
  it('reports only the body that is not an event', async () => {
    const event = sqsEventOf('{"type":"deck.completed"', { type: 'account.deleted', userId: 'ben' }, { type: 'streak.reached', userId: 'ana', days: 2 });
    const res = await handler(event);
    assert.deepEqual(res.batchItemFailures.map((f) => f.itemIdentifier), [event.Records[0].messageId]);
  });
  it('reports a failed write and goes on', async () => {
    send.mock.mockImplementationOnce(async () => { throw new Error('busy'); });
    const event = sqsEventOf({ type: 'streak.reached', userId: 'ana', days: 7 }, { type: 'streak.reached', userId: 'ben', days: 3 });
    const res = await handler(event);
    assert.ok(res.batchItemFailures.some((f) => f.itemIdentifier === event.Records[0].messageId));
    assert.equal(res.batchItemFailures.length, 1);
    assert.equal(send.mock.callCount(), 2);
  });
});
`],
]);

describe('events-and-queues: planted copies', () => {
  it('every copy is a hidden file that compiles with no type error, and differs from the right one', async () => {
    const s = step('consumer-tests');
    const hidden = s.files.filter((f) => f.hidden && f.path.startsWith('checks/'));
    expect(hidden.map((f) => f.path).sort()).toEqual(['checks/right.ts', ...Object.keys(CONSUMER_BUGS).map((n) => `checks/${n}.ts`)].sort());
    const right = hidden.find((f) => f.path === 'checks/right.ts').starter;
    for (const f of hidden) if (f.path !== 'checks/right.ts') expect(f.starter).not.toBe(right);
    expect(right.replace(/from '\.\.\//g, "from './")).toBe(starterOf('consumer-tests', 'consumer.ts'));
    const prepared = await prepareFiles(Object.fromEntries(s.files.map((f) => [f.path, f.starter])));
    expect(prepared.diagnostics.map((d) => d.text)).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// The lesson text
// ---------------------------------------------------------------------------

describe('events-and-queues: the code in the lesson text runs', () => {
  const blocksOf = (text = '') => [...text.matchAll(/```ts\n([\s\S]*?)\n```/g)].map((m) => m[1]);
  const expected = {
    'one-catalogue': [["'deck.completed': { score: 'anything at all' }"], ["'deck.completed', 'account.deleted'"]],
    sending: [[/^[0-9a-f-]{36} [0-9a-f]{32}$/m], ["[ 'e0', 'e1' ] []"]],
    receiving: [['(an empty batch prints nothing']],
    'queue-as-code': [['"AWS::Lambda::EventSourceMapping"', '"FunctionResponseTypes": [', '"sqs:ReceiveMessage"', '"maxReceiveCount": 5', '"DeletionPolicy": "Delete"']],
  };

  for (const s of tutorial.steps.filter((x) => x.body && blocksOf(x.body).length)) {
    it(`${s.id}: ${blocksOf(s.body).length} block(s)`, async () => {
      expect(s.runtime).toBe('node');
      expect(s.lang).toBe('ts');
      expect(s.scenario).toBeTruthy();
      expect(Object.keys(expected)).toContain(s.id);
      await jsr.reset({ scenario: typeof s.scenario === 'function' ? s.scenario() : s.scenario });
      for (const [n, block] of blocksOf(s.body).entries()) {
        const result = await jsr.cell({ source: transpile(block), files: {} });
        const text = result.stdout + result.stderr;
        expect(result.error, `${block}\n${text}`).toBeNull();
        for (const want of expected[s.id][n] || []) {
          if (want instanceof RegExp) expect(text).toMatch(want);
          else expect(text).toContain(want);
        }
      }
    });
  }

  it('the types in the lesson blocks check, as the editor would', async () => {
    for (const s of tutorial.steps.filter((x) => x.lang === 'ts' && x.body)) {
      for (const block of blocksOf(s.body)) {
        const prepared = await prepareFiles({ 'block.ts': `${block}\nexport {};\n` });
        expect(prepared.diagnostics.map((d) => d.text), block).toEqual([]);
      }
    }
  });
});

describe('events-and-queues: lesson text and wiring', () => {
  it('shell blocks have no comments, so they paste into zsh', () => {
    for (const s of tutorial.steps) {
      for (const [, block] of (s.body || '').matchAll(/```sh\n([\s\S]*?)\n```/g)) {
        for (const line of block.split('\n')) expect(line, `${s.id}: ${line}`).not.toMatch(/(^|\s)#/);
      }
    }
  });

  it('the build step uses the code of the practice steps', () => {
    const build = step('build').body;
    expect(build).toContain(STACK_CLASS.split('\n').find((l) => l.includes('maxReceiveCount')));
    expect(build).toContain('lambda.Runtime.NODEJS_24_X');
    expect(build).not.toContain('const app = new App();');
    expect(build).toContain('`cdk destroy` leaves the functions\' log groups behind');
    expect(EVENTS_MODULE).not.toContain('Try it');
  });

  it('files that only define things check the types instead of printing nothing', () => {
    for (const s of tutorial.steps) {
      for (const f of (s.files || []).slice(1)) {
        if (f.hidden) continue;
        expect(f.runLabel, `${s.id} ${f.path}`).toBe('Check the types');
      }
    }
  });

  it('the build step\'s stack compiles and synthesizes, with its outputs', async () => {
    const stack = step('build').body.match(/```lib\/study-events-stack\.ts\n([\s\S]*?)\n```/)[1];
    const files = { 'lib/study-events-stack.ts': stack, 'bin/app.ts': "import { App } from 'aws-cdk-lib';\nimport { StudyEventsStack } from '../lib/study-events-stack.js';\nconst app = new App();\nnew StudyEventsStack(app, 'StudyEventsStack');\napp.synth();\n" };
    await jsr.reset({ scenario: {} });
    const prepared = await prepareFiles(files);
    expect(prepared.diagnostics.map((d) => d.text)).toEqual([]);
    const res = await jsr.run({ path: 'bin/app.ts', files: prepared.files, lineMaps: prepared.lineMaps });
    expect(res.error).toBeNull();
    expect(Object.keys(res.cdk.stacks.StudyEventsStack.Outputs).sort()).toEqual(['ConsumerName', 'DeadLetterQueueUrl', 'ProducerName', 'QueueUrl', 'StatsTable']);
  });
});
