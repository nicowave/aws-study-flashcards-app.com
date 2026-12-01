// Tutorial 6: one event catalogue shared by a producer and a consumer, an
// Amazon SQS queue between two Lambda functions, the queue in the CDK, and
// tests for the consumer. The last TypeScript tutorial.
//
// The TypeScript the learner edits lives in ./events-queues/ as real .ts
// files (imported as text), so the starters and answers stay readable.
//
// Facts used here, read on 2026-11-30 (re-read them when editing):
// - Amazon SQS API Reference, CreateQueue: visibility timeout default 30 s
//   (0 to 12 hours), retention default 4 days (1 minute to 14 days), maximum
//   message size default and maximum 1 MiB (older material: 256 KiB),
//   maxReceiveCount default 10.
//   https://docs.aws.amazon.com/AWSSimpleQueueService/latest/APIReference/API_CreateQueue.html
// - SendMessageBatch: up to 10 entries, 1 MiB in all; check Failed even on a 200.
//   https://docs.aws.amazon.com/AWSSimpleQueueService/latest/APIReference/API_SendMessageBatch.html
// - ReceiveMessage: 1 to 10 messages, default 1; no Messages key when empty.
//   https://docs.aws.amazon.com/AWSSimpleQueueService/latest/APIReference/API_ReceiveMessage.html
// - Message quotas: 1 byte to 1 MiB, batch Ids up to 80 letters, digits, - and _.
//   https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/quotas-messages.html
// - Dead-letter queues: same account and Region; retention counts from the
//   original enqueue time, so give the DLQ a longer retention.
//   https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-dead-letter-queues.html
// - Lambda with SQS: at least once, idempotent code, the event's shape, batch
//   size default 10. https://docs.aws.amazon.com/lambda/latest/dg/with-sqs.html
// - Visibility timeout at least six times the function timeout (plus
//   MaximumBatchingWindowInSeconds when a batch window is set); maxReceiveCount
//   at least 5; function timeout must not exceed the visibility timeout.
//   https://docs.aws.amazon.com/lambda/latest/dg/services-sqs-configure.html
// - Partial batch responses, and what counts as success or complete failure.
//   https://docs.aws.amazon.com/lambda/latest/dg/services-sqs-errorhandling.html
// - Maximum concurrency 2 to 1,000. https://docs.aws.amazon.com/lambda/latest/dg/services-sqs-scaling.html
// - AWS::Lambda::EventSourceMapping (BatchSize default 10 for SQS, FunctionResponseTypes).
//   https://docs.aws.amazon.com/AWSCloudFormation/latest/TemplateReference/aws-resource-lambda-eventsourcemapping.html
// - aws-cdk-lib 2.278: sqs.Queue (removalPolicy DESTROY by default, grants'
//   actions) and SqsEventSourceProps (batchSize 10, reportBatchItemFailures false).
//   https://docs.aws.amazon.com/cdk/api/v2/docs/aws-cdk-lib.aws_sqs.Queue.html
//   https://docs.aws.amazon.com/cdk/api/v2/docs/aws-cdk-lib.aws_lambda_event_sources.SqsEventSourceProps.html
//   grantSendMessages / grantConsumeMessages are "discouraged" in favour of
//   queue.grants.sendMessages() / consumeMessages() (same actions).
//   DeadLetterQueue.maxReceiveCount is required in the CDK (no default).
//   https://docs.aws.amazon.com/cdk/api/v2/docs/aws-cdk-lib.aws_sqs.DeadLetterQueue.html
// - ApproximateReceiveCount: "received across all queues but not deleted", so
//   it carries over into the DLQ. Whether the receive that triggers the move
//   counts is not documented: the lesson says "at least 6".
//   https://docs.aws.amazon.com/AWSSimpleQueueService/latest/APIReference/API_ReceiveMessage.html
// - TS2820 ("Did you mean ...?") for the misspelled event type: TypeScript 6.0.3.
// - Prices: SQS 1 million requests a month free, each 64 KB chunk a request
//   (https://aws.amazon.com/sqs/pricing/); Lambda 1 million requests and
//   400,000 GB-seconds a month free (https://aws.amazon.com/lambda/pricing/).
// - aws lambda invoke needs --cli-binary-format raw-in-base64-out for a JSON
//   payload in AWS CLI 2. https://docs.aws.amazon.com/cli/latest/reference/lambda/invoke.html
import EVENTS_STARTER from './events-queues/events.start.ts?raw';
import EVENTS_SOLUTION from './events-queues/events.ts?raw';
import PRODUCER_STARTER from './events-queues/producer.start.ts?raw';
import PRODUCER_SOLUTION from './events-queues/producer.ts?raw';
import STATS from './events-queues/stats.ts?raw';
import CONSUMER_STARTER from './events-queues/consumer.start.ts?raw';
import CONSUMER_SOLUTION from './events-queues/consumer.ts?raw';
import STACK_STARTER from './events-queues/events-stack.start.ts?raw';
import STACK_SOLUTION from './events-queues/events-stack.ts?raw';
import TEST_EVENTS from './events-queues/test-events.ts?raw';
import TESTS_STARTER from './events-queues/consumer.test.start.ts?raw';
import TESTS_SOLUTION from './events-queues/consumer.test.ts?raw';
import { shortcutIn, bareCode } from './04-typed-api';
import { hiddenCopies, variantProbe, fromChecks } from './05-test-the-stack';

// events.ts without its "Try it" part: the module the later steps import
export const EVENTS_MODULE = `${EVENTS_SOLUTION.split('\n// --- Try it')[0]}\n`;
// The stack class without the three lines that make an app (cdk init writes those in bin/)
export const STACK_CLASS = `${STACK_SOLUTION.split('\nconst app = new App();')[0]}\n`;

// ---------------------------------------------------------------------------
// The practice account
// ---------------------------------------------------------------------------

const ACCOUNT = '111122223333';
const QUEUE = 'study-events';
const DLQ = 'study-events-dlq';
const QUEUE_URL = `https://sqs.us-east-1.amazonaws.com/${ACCOUNT}/${QUEUE}`;

const deck = (userId, deckId, score) => ({ type: 'deck.completed', userId, deckId, score });
const json = (v) => JSON.stringify(v);

// What the consumer finds on the queue: three good events, three it can't use
export const GOOD_BODIES = [json(deck('ana', 'aws-basics', 9)), json({ type: 'streak.reached', userId: 'ana', days: 7 }), json({ type: 'account.deleted', userId: 'carla' })];
export const BAD_BODIES = ['{"type":"deck.completed","userId":"ben"', json({ type: 'deck.started', userId: 'ben', deckId: 'iam' }), json(deck('ben', 'iam', 'nine'))];
const ON_THE_QUEUE = [GOOD_BODIES[0], GOOD_BODIES[1], BAD_BODIES[0], GOOD_BODIES[2], BAD_BODIES[1], BAD_BODIES[2]];

// For the consumer's check: a record whose write fails (DynamoDB refuses an empty key), then a good one
const WRITE_FAILS = json({ type: 'streak.reached', userId: '', days: 3 });
const AFTER_IT = json({ type: 'streak.reached', userId: 'ben', days: 4 });

const STATS_TABLE = () => ({
  key: ['userId', 'item'],
  types: { userId: 'S', item: 'S' },
  items: [{ userId: 'carla', item: 'deck#s3', best: 7 }, { userId: 'carla', item: 'streak', days: 2 }, { userId: 'ben', item: 'deck#iam', best: 6 }],
});

const queues = ({ messages = [], faults = [], maxReceiveCount = 3 } = {}) => ({
  [QUEUE]: { visibilityTimeout: 180, messages, sendFaults: faults, redrive: { dlq: DLQ, maxReceiveCount } },
  [DLQ]: { retention: 1209600 },
});

const PRODUCER_SCENARIO = () => ({
  env: { QUEUE_URL },
  aws: { account: ACCOUNT, region: 'us-east-1', sqs: queues({ faults: [{ match: '"userId":"carla"', times: 1, code: 'InternalError', message: 'The entry could not be sent. Try again.' }] }) },
});

const CONSUMER_SCENARIO = () => ({
  env: { STATS_TABLE: 'StudyStats' },
  aws: { account: ACCOUNT, region: 'us-east-1', sqs: queues({ messages: ON_THE_QUEUE }), dynamodb: { StudyStats: STATS_TABLE() } },
});

const LESSON_SCENARIO = () => ({
  env: { QUEUE_URL },
  aws: { account: ACCOUNT, region: 'us-east-1', sqs: queues() },
});

// The Test button of the producer: thirteen events, one that isn't one
const SAMPLE_PUBLISH = {
  events: [
    ...['aws-basics', 'iam', 's3', 'ec2', 'lambda', 'dynamodb', 'sqs', 'vpc', 'cloudfront', 'route53', 'kms'].map((d, i) => deck('ana', d, 5 + (i % 5))),
    { type: 'streak.reached', userId: 'carla', days: 30 },
    { type: 'deck.complete', userId: 'ben', deckId: 'iam', score: 8 },
  ],
};

// ---------------------------------------------------------------------------
// Shared pieces of the checks
// ---------------------------------------------------------------------------

const typeErrors = (diagnostics, hint = '') => {
  const mine = (diagnostics || []).filter((d) => !d.file || !d.file.startsWith('checks/'));
  if (!mine.length) return null;
  const n = mine.length;
  const severalFiles = new Set(mine.map((d) => d.file)).size > 1;
  const where = mine.slice(0, 4).map((d) => (severalFiles && d.file ? `${d.file} line ${d.line}` : `line ${d.line}`)).join(', ');
  return `TypeScript still reports ${n} error${n === 1 ? '' : 's'} (${where}${n > 4 ? ', …' : ''}). The console shows what ${n === 1 ? 'it says' : 'each one says'}.${hint ? ` ${hint}` : ''}`;
};

// Judge the run on a fresh copy of the account, then put the learner's back
const freshProbe = (body) => `const __saved = practice.checkpoint();
try {
  practice.restore();
${body}
} finally { practice.restore(__saved); }`;

const RUN_TESTS = { runLabel: 'Run the tests', command: 'npm test' };
// Files that only define things: their button checks the types
const CHECK_TYPES = { runLabel: 'Check the types', command: 'npx tsc --noEmit' };

// ---------------------------------------------------------------------------
// Step: the catalogue
// ---------------------------------------------------------------------------

const CATALOGUE_PROBE = `if (typeof mod.isStudyEvent !== 'function' || typeof mod.parseEvent !== 'function') return { missing: true };
const yes = [
  { type: 'deck.completed', userId: 'ana', deckId: 'aws-basics', score: 9 },
  { type: 'streak.reached', userId: 'ana', days: 7 },
  { type: 'account.deleted', userId: 'ben' },
].map((e) => mod.isStudyEvent(e) === true);
const no = [
  { type: 'streak.reached', userId: 'ana', days: '7' },
  { type: 'streak.reached', days: 7 },
  { type: 'deck.started', userId: 'ana' },
  { type: 'deck.completed', userId: 'ana', deckId: 'iam' },
  null, 'streak.reached', [],
].map((e) => { try { return mod.isStudyEvent(e) === true; } catch (err) { return 'crash: ' + err.message; } });
let parsed = null; let bad = 'not called';
try { parsed = mod.parseEvent('{"type":"streak.reached","userId":"ana","days":7}'); bad = mod.parseEvent('{"type":"streak.reached"'); } catch (err) { bad = 'crash: ' + err.message; }
return { yes, no, parsed, bad };`;

const checkCatalogue = ({ kind, diagnostics, probe, probeError, files, result }) => {
  if (kind !== 'run') return null; // (a console line passes no diagnostics)
  const errors = typeErrors(diagnostics, 'Most of them say a text is not a number: without `as const`, every value in CATALOGUE is just `string`, so no field can be a string. Add `as const` after the closing brace.');
  if (errors) return errors;
  if (probeError || !probe || result?.error) return null;
  if (probe.missing) return 'events.ts has to export isStudyEvent and parseEvent: the producer and the consumer import them. "Start over" brings them back.';
  const code = bareCode(files?.['events.ts'] || '');
  if (!/\bas\s+const\b/.test(code)) return 'Write `as const` after the catalogue, so its texts keep their exact values (`\'string\'`, not any string) and the types can be made from them.';
  if (!/\bsatisfies\b/.test(code)) return 'Add `satisfies Record<string, Record<string, FieldKind>>` after `as const`. It checks each entry (a typo like `\'strng\'` becomes an error) and, unlike a type annotation, keeps the exact types `as const` made.';
  if (!probe.yes[1]) return 'A streak.reached event ({ type: \'streak.reached\', userId: \'ana\', days: 7 }) is still refused. Add it to CATALOGUE: `\'streak.reached\': { userId: \'string\', days: \'number\' },`.';
  if (!probe.yes.every(Boolean)) return 'A good event from the catalogue is refused by isStudyEvent. Compare your CATALOGUE with the three events the "Try it" part prints.';
  const wrong = probe.no.findIndex((v) => v !== false);
  if (wrong !== -1) {
    const what = ['days written as text ("7")', 'an event without userId', 'a kind that isn\'t in the catalogue', 'a deck.completed without its score', 'null', 'a plain text', 'a list'][wrong];
    return `isStudyEvent says yes (or crashes) for ${what}. It must check the type and every field the catalogue lists for it.`;
  }
  if (probe.parsed?.days !== 7 || probe.bad !== null) return 'parseEvent should return the event for good JSON and null for text that isn\'t JSON. "Start over" brings the original back.';
  return shortcutIn(files, ['events.ts'], { casts: { 'events.ts': true } }) || true;
};

// ---------------------------------------------------------------------------
// Step: the producer
// ---------------------------------------------------------------------------

const PRODUCER_PROBE = freshProbe(`  if (typeof mod.publish !== 'function') return { missing: true };
  const events = Array.from({ length: 23 }, (_, i) => ({ type: 'deck.completed', userId: i === 13 ? 'carla' : 'ana', deckId: 'deck-' + i, score: i % 10 }));
  const first = practice.state.calls.length;
  let out = null; let error = null;
  try { out = await mod.publish(events); } catch (e) { error = (e && e.name) + ': ' + (e && e.message); }
  const calls = practice.state.calls.slice(first).filter((c) => c.service === 'sqs').map((c) => ({ command: c.command, bodies: Array.isArray(c.input.Entries) ? c.input.Entries.map((e) => e && e.MessageBody) : null }));
  const bodies = practice.aws().sqs['${QUEUE}'].messages.map((m) => m.body);
  practice.restore();
  const before = practice.state.calls.length;
  let empty = null; let emptyError = null;
  try { empty = await mod.publish([]); } catch (e) { emptyError = (e && e.name) + ': ' + (e && e.message); }
  const emptyCalls = practice.state.calls.length - before;
  return { out, error, calls, bodies, all: events.map((e) => JSON.stringify(e)), empty, emptyError, emptyCalls };`);

// The same texts, in any order: a standard queue promises no order
const sameBodies = (a, b) => {
  const sorted = [...b].sort();
  return a.length === b.length && [...a].sort().every((x, i) => x === sorted[i]);
};

const checkProducer = ({ kind, diagnostics, probe, probeError, files }) => {
  if (kind !== 'run') return null;
  const errors = typeErrors(diagnostics);
  if (errors) return errors;
  if (probeError || !probe) return null;
  if (probe.missing) return 'producer.ts has to export publish(events): the handler and the tests use it. "Start over" brings it back.';
  if (probe.error && /TooManyEntries/.test(probe.error)) return 'Sending 23 events failed with TooManyEntriesInBatchRequest: one SendMessageBatch takes at most 10 entries. Send them in chunks: `for (let start = 0; start < events.length; start += 10) { const chunk = events.slice(start, start + 10); … }`.';
  if (probe.error) return `Sending 23 events failed: ${String(probe.error).replace(/\.$/, '')}.`;
  if (probe.calls.some((c) => c.command === 'SendMessageCommand')) return `publish sent ${probe.calls.length} requests for 23 events. Send them with SendMessageBatchCommand, ten to a request: three requests instead of 23.`;
  if (probe.bodies.some((b) => { try { JSON.parse(b); return false; } catch { return true; } })) return 'The queue should hold each event as JSON, so the consumer can read it back: `MessageBody: JSON.stringify(event)`.';
  const batches = probe.calls.filter((c) => Array.isArray(c.bodies));
  // A request with an event not sent before is part of the first pass; one that only
  // sends again what was sent before is a retry of the entries in Failed (allowed)
  const seen = new Set();
  let firstPass = 0;
  for (const c of batches) {
    if (c.bodies.some((b) => !seen.has(b))) firstPass += 1;
    c.bodies.forEach((b) => seen.add(b));
  }
  if (firstPass !== 3 || batches.some((c) => c.bodies.length > 10)) return `publish made ${firstPass} requests for 23 events. Ten to a request makes three: 10, 10 and 3.`;
  const out = probe.out;
  const reported = out && out.sent === 22 && Array.isArray(out.failed) && out.failed.length === 1 && out.failed[0]?.userId === 'carla';
  // Sending carla's entry again works (the practice queue refuses it once): then nothing failed
  const retried = out && out.sent === 23 && Array.isArray(out.failed) && out.failed.length === 0 && batches.length > firstPass;
  if (!reported && !retried) {
    return `SQS refused one entry (carla's deck-13) and accepted the other 22, but publish answered ${JSON.stringify(out).slice(0, 160)}. A batch can succeed with entries in Failed: add up Successful for \`sent\`, and put the event behind each entry of Failed in \`failed\` (its Id tells you which).`;
  }
  const expected = reported ? probe.all.filter((b) => !b.includes('"userId":"carla"')) : probe.all;
  if (!sameBodies(probe.bodies, expected)) return `The queue should hold each of the ${expected.length} events once, as JSON: \`MessageBody: JSON.stringify(event)\`. Send again only the entries listed in Failed.`;
  if (probe.emptyError) return `publish([]) failed with ${probe.emptyError}. An empty list has nothing to send: SendMessageBatch refuses an empty batch, so make no request at all.`;
  if (probe.emptyCalls || probe.empty?.sent !== 0 || !Array.isArray(probe.empty?.failed) || probe.empty.failed.length) return 'publish([]) should make no request and answer { sent: 0, failed: [] }.';
  return shortcutIn(files, ['producer.ts'], { casts: { 'producer.ts': true } }) || true;
};

// ---------------------------------------------------------------------------
// Step: the consumer
// ---------------------------------------------------------------------------

const CONSUMER_PROBE = freshProbe(`  if (typeof mod.handler !== 'function') return { missing: true };
  const rounds = await practice.sqsDrain('${QUEUE}', mod.handler, { batchSize: 10, reportBatchItemFailures: true });
  const aws = practice.aws();
  practice.restore();
  let good = null; let goodError = null;
  try { good = await mod.handler(practice.sqsEvent(['${GOOD_BODIES[0]}', '${GOOD_BODIES[1]}'])); } catch (e) { goodError = (e && e.name) + ': ' + (e && e.message); }
  // A write that fails: DynamoDB refuses an empty key, so the first record's PutItem throws
  practice.restore();
  const failing = practice.sqsEvent(['${WRITE_FAILS}', '${AFTER_IT}']);
  let writeFail = null; let writeFailError = null;
  try { writeFail = await mod.handler(failing); } catch (e) { writeFailError = (e && e.name) + ': ' + (e && e.message); }
  return {
    writeFail, writeFailError, failingIds: failing.Records.map((r) => r.messageId), afterStats: practice.aws().dynamodb.StudyStats,
    rounds: rounds.map((r) => ({ outcome: r.outcome, why: r.why, error: r.error, returned: r.returned.length })),
    stats: aws.dynamodb.StudyStats, dlq: aws.sqs['${DLQ}'].messages.map((m) => m.body), left: aws.sqs['${QUEUE}'].messages.length,
    good, goodError,
  };`);

const row = (stats, userId, item) => (stats || []).find((i) => i.userId === userId && i.item === item) || null;

const checkConsumer = ({ kind, diagnostics, probe, probeError, files }) => {
  if (kind !== 'run') return null;
  const errors = typeErrors(diagnostics, 'If one says a type "is not assignable to type \'never\'", that is the switch telling you which kind of event has no case yet.');
  if (errors) return errors;
  const shortcut = shortcutIn(files, ['consumer.ts'], { casts: { 'consumer.ts': true } });
  if (shortcut) return shortcut;
  if (probeError || !probe) return null;
  if (probe.missing) return 'consumer.ts has to export the function Lambda calls: export const handler = async (event: SQSEvent) => { … }.';
  const failed = probe.rounds.find((r) => r.outcome === 'failure');
  if (failed) return `On the practice queue the function threw (${failed.error?.type}: ${failed.error?.message}), so Lambda put the whole batch back, the good events with the bad ones. Catch what can go wrong for one record (a body that isn't an event, a failed write), put that record's messageId in batchItemFailures, and go on with the next.`;
  const invalid = probe.rounds.find((r) => r.outcome === 'invalid');
  if (invalid) return `Lambda couldn't use the function's answer (${invalid.why}), so it counted the whole batch as failed. Each entry is { itemIdentifier: record.messageId }: the messageId, not the receiptHandle.`;
  const dlq = [...probe.dlq].sort();
  const lost = BAD_BODIES.filter((b) => !probe.dlq.includes(b));
  if (lost.length) return `A message the function can't use was deleted instead of reported: ${lost[0]}. Report it in batchItemFailures; after the queue's maxReceiveCount, SQS moves it to the dead-letter queue, where someone can look at it.`;
  if (dlq.length !== BAD_BODIES.length) return `Good events ended in the dead-letter queue: ${dlq.filter((b) => !BAD_BODIES.includes(b)).join(', ')}. Report only the records that failed.`;
  if (row(probe.stats, 'ana', 'deck#aws-basics')?.best !== 9) return 'Ana\'s deck.completed (aws-basics, 9) wasn\'t recorded: call recordDeck(event.userId, event.deckId, event.score).';
  if (row(probe.stats, 'ana', 'streak')?.days !== 7) return 'Ana\'s streak.reached (7 days) wasn\'t recorded: call recordStreak(event.userId, event.days).';
  if ((probe.stats || []).some((i) => i.userId === 'carla')) return 'Carla closed her account, but her rows are still in StudyStats: the case for account.deleted calls forgetUser(event.userId).';
  if (probe.left) return `${probe.left} message${probe.left === 1 ? ' is' : 's are'} still on the queue after Lambda polled it to the end.`;
  if (probe.goodError) return `A batch of two good events made the function throw: ${probe.goodError}.`;
  if (!probe.good || !Array.isArray(probe.good.batchItemFailures) || probe.good.batchItemFailures.length) return `For a batch of good events the function should answer { batchItemFailures: [] }, and it answered ${JSON.stringify(probe.good)}.`;
  // A batch of two streaks where DynamoDB refuses the first write
  if (probe.writeFailError) return `When a write fails, the function throws (${probe.writeFailError}), so Lambda would put the whole batch back. Put \`await handle(studyEvent)\` in a try/catch, and in the catch push that record's messageId to batchItemFailures.`;
  const reportedIds = (probe.writeFail?.batchItemFailures || []).map((f) => f && f.itemIdentifier);
  if (!reportedIds.includes(probe.failingIds[0])) return `When DynamoDB refused a write, the function answered ${JSON.stringify(probe.writeFail)}: the record wasn't reported, so Lambda would delete it as if it had worked. In the catch around \`await handle(studyEvent)\`, push the record's messageId.`;
  if (row(probe.afterStats, 'ben', 'streak')?.days !== 4) return 'When the first record\'s write failed, the record after it wasn\'t written. Report the failure and go on with the next record (no `break`, no `return` in the loop).';
  if (reportedIds.length !== 1) return `When only the first record's write failed, the function reported ${reportedIds.length} records. Report only the one that failed.`;
  return true;
};

// ---------------------------------------------------------------------------
// Step: the stack
// ---------------------------------------------------------------------------

const resourcesOf = (cdk) => cdk?.stacks?.StudyEvents?.Resources || null;
const getAtt = (v) => (v && Array.isArray(v['Fn::GetAtt']) ? v['Fn::GetAtt'][0] : null);
const statementsOf = (resources, fnId) => {
  const fn = resources[fnId];
  const roleId = getAtt(fn?.Properties?.Role);
  return Object.values(resources)
    .filter((r) => r.Type === 'AWS::IAM::Policy' && (r.Properties.Roles || []).some((x) => x.Ref === roleId))
    .flatMap((r) => r.Properties.PolicyDocument.Statement);
};
const actionsOn = (statements, queueId) => statements
  .filter((s) => [].concat(s.Resource).some((x) => getAtt(x) === queueId || x === '*'))
  .flatMap((s) => [].concat(s.Action));

const checkStack = ({ kind, diagnostics, cdk, result, files }) => {
  if (kind !== 'run') return null;
  const errors = typeErrors(diagnostics);
  if (errors) return errors;
  if (result?.error) return null; // the console shows what the CDK refused
  const resources = resourcesOf(cdk);
  if (!resources) return 'No StudyEvents stack was synthesized. Keep the last three lines: the app, `new StudyEventsStack(app, \'StudyEvents\')` and `app.synth()`.';
  const ids = (type) => Object.keys(resources).filter((k) => resources[k].Type === type);
  const fnId = (entry) => ids('AWS::Lambda::Function').find((k) => k.startsWith(entry));
  const consumerId = fnId('Consumer');
  const producerId = fnId('Producer');
  if (!consumerId || !producerId) return 'The stack should still have the Producer and Consumer functions.';
  const queueIds = ids('AWS::SQS::Queue');
  const mappings = ids('AWS::Lambda::EventSourceMapping').map((k) => resources[k].Properties);
  if (queueIds.length < 2) return 'The stack has one queue. Make a second one for the dead letters, before the main queue: `const deadLetters = new sqs.Queue(this, \'EventsDlq\', { retentionPeriod: Duration.days(14) });`.';
  if (queueIds.length > 2) return `The stack has ${queueIds.length} queues: it needs two, the main queue and its dead-letter queue.`;
  const main = queueIds.find((k) => resources[k].Properties?.RedrivePolicy);
  if (!main) return 'Neither queue has a dead-letter queue. Give the main queue `deadLetterQueue: { queue: deadLetters, maxReceiveCount: 5 }`.';
  const dlq = queueIds.find((k) => k !== main);
  const redrive = resources[main].Properties.RedrivePolicy;
  if (getAtt(redrive.deadLetterTargetArn) !== dlq) return 'The main queue\'s dead-letter queue should be the other queue.';
  if (redrive.maxReceiveCount < 1) return `maxReceiveCount is ${redrive.maxReceiveCount}: a message must be allowed at least one receive before it moves to the dead-letter queue. AWS recommends at least 5 for a queue Lambda reads: \`maxReceiveCount: 5\`.`;
  if (redrive.maxReceiveCount < 5) return `maxReceiveCount is ${redrive.maxReceiveCount}: a message would go to the dead-letter queue after ${redrive.maxReceiveCount} failed ${redrive.maxReceiveCount === 1 ? 'try' : 'tries'}, before a short outage is over. AWS recommends at least 5 for a queue Lambda reads.`;
  const retention = (id) => resources[id].Properties?.MessageRetentionPeriod ?? 345600;
  if (retention(dlq) <= retention(main)) {
    const fix = retention(dlq) >= 1209600
      ? 'The dead-letter queue already has 14 days, the most SQS allows, so shorten the main queue\'s `retentionPeriod` (or leave it out: 4 days).'
      : 'Give the dead-letter queue `retentionPeriod: Duration.days(14)`, the most SQS allows.';
    return `The dead-letter queue keeps messages for ${retention(dlq) / 86400} days, no longer than the main queue (${retention(main) / 86400}). A message's age counts from when it was first sent, so it could expire there before anyone looks. ${fix}`;
  }
  const fnTimeout = resources[consumerId].Properties.Timeout ?? 3;
  const visibility = resources[main].Properties?.VisibilityTimeout ?? 30;
  if (visibility < 6 * fnTimeout) return `The main queue's visibility timeout is ${visibility} seconds, and the consumer may run for ${fnTimeout}. Lambda's guide says at least six times the function's timeout (${6 * fnTimeout} seconds), so a batch retried after throttling isn't handed out twice: \`visibilityTimeout: Duration.seconds(consumerTimeout.toSeconds() * 6)\`.`;
  if (!mappings.length) return 'Nothing invokes the consumer yet. Connect it to the main queue: `consumer.addEventSource(new SqsEventSource(queue, { batchSize: 10, reportBatchItemFailures: true }));`.';
  if (mappings.length > 1) return 'The consumer reads more than one queue. It reads only the main queue: the dead-letter queue is for people to look at.';
  const [mapping] = mappings;
  if (getAtt(mapping.EventSourceArn) !== main) return 'The consumer reads the dead-letter queue. Give SqsEventSource the main queue.';
  if (mapping.FunctionName?.Ref !== consumerId) return 'The event source should invoke the consumer.';
  if (!(mapping.FunctionResponseTypes || []).includes('ReportBatchItemFailures')) return 'The consumer answers with batchItemFailures, but Lambda only reads that answer when the event source says so: add `reportBatchItemFailures: true`. Without it, a batch that returns normally counts as a full success, and the failed messages are deleted.';
  if ((mapping.BatchSize ?? 10) > 10) return 'Keep the batch size at 10 or less: a larger one needs a batching window.';
  const producerActions = actionsOn(statementsOf(resources, producerId), main);
  if (!producerActions.includes('sqs:SendMessage')) return 'The producer may not send to the queue yet: `queue.grantSendMessages(producer);`. (The consumer needs nothing more: SqsEventSource gives it what it needs to read and delete.)';
  if (statementsOf(resources, producerId).some((s) => [].concat(s.Resource).includes('*'))) return 'The producer\'s policy allows something on every resource (`*`). Give it what it needs on the queue only: `queue.grantSendMessages(producer);`.';
  if (producerActions.some((a) => /Receive|Delete|Purge|\*/.test(a))) return 'The producer may also read or delete from the queue. It only sends: use `grantSendMessages`, not `grantConsumeMessages` or `grant(...)` with more actions.';
  if (resources[producerId].Properties.Environment?.Variables?.QUEUE_URL?.Ref !== main) return 'The producer\'s QUEUE_URL should be the main queue\'s URL: `environment: { QUEUE_URL: queue.queueUrl }`.';
  return shortcutIn(files, ['events-stack.ts'], { casts: { 'events-stack.ts': true } }) || true;
};

// ---------------------------------------------------------------------------
// Step: tests for the consumer (checked against planted copies, as in Tutorial 5)
// ---------------------------------------------------------------------------

const mutate = (source, from, to) => {
  if (!source.includes(from)) throw new Error(`Tutorial 6: this code is no longer in the source: ${from}`);
  return source.split(from).join(to);
};
const BAD_BODY_BRANCH = '      console.error(`Not an event from the catalogue: ${record.messageId}`);\n      batchItemFailures.push({ itemIdentifier: record.messageId });\n      continue;';
const TRY_HANDLE = '    try {\n      await handle(studyEvent);\n    } catch (err) {\n      console.error(`${studyEvent.type} failed: ${err instanceof Error ? err.message : String(err)}`);\n      batchItemFailures.push({ itemIdentifier: record.messageId });\n    }';

export const CONSUMER_BUGS = {
  'throws-on-bad-body': mutate(CONSUMER_SOLUTION, BAD_BODY_BRANCH, '      throw new Error(`Not an event from the catalogue: ${record.messageId}`);'),
  'drops-bad-body': mutate(CONSUMER_SOLUTION, BAD_BODY_BRANCH, '      continue;'),
  'reports-everything': mutate(CONSUMER_SOLUTION, BAD_BODY_BRANCH, '      for (const r of event.Records) batchItemFailures.push({ itemIdentifier: r.messageId });\n      continue;'),
  'receipt-handle': mutate(CONSUMER_SOLUTION, 'itemIdentifier: record.messageId', 'itemIdentifier: record.receiptHandle'),
  'skips-deck': mutate(CONSUMER_SOLUTION, '      await recordDeck(event.userId, event.deckId, event.score);\n', ''),
  'db-error-throws': mutate(CONSUMER_SOLUTION, TRY_HANDLE, '    await handle(studyEvent);'),
  'db-error-swallowed': mutate(CONSUMER_SOLUTION, TRY_HANDLE, '    try {\n      await handle(studyEvent);\n    } catch {\n      // (nothing reported)\n    }'),
  'stops-at-failure': mutate(CONSUMER_SOLUTION, '      batchItemFailures.push({ itemIdentifier: record.messageId });\n    }', '      batchItemFailures.push({ itemIdentifier: record.messageId });\n      break;\n    }'),
};

const TEST_FEEDBACK = [
  ['throws-on-bad-body', 'Your tests would still pass if a body that isn\'t an event made the handler throw, and Lambda put the whole batch back. Add the test with \'not json\' in the middle of three, and check the answer: `assert.deepEqual(res.batchItemFailures, [{ itemIdentifier: event.Records[1].messageId }])`.'],
  ['drops-bad-body', 'Your tests would still pass if a body that isn\'t an event were dropped without a word, and deleted from the queue. Check that its messageId is in batchItemFailures.'],
  ['reports-everything', 'Your tests would still pass if one bad body made the handler report the whole batch, so the good events would run again. Check the list exactly, with deepEqual: only the bad record\'s messageId.'],
  ['receipt-handle', 'Your tests would still pass if the handler reported receiptHandle instead of messageId, which Lambda can\'t use: it would count the whole batch as failed. Compare with `event.Records[1].messageId` itself.'],
  ['skips-deck', 'Your tests would still pass if deck.completed did nothing at all. Keep the first test\'s checks on send(): one call, an UpdateCommand, the right Key.'],
  ['db-error-throws', 'Your tests would still pass if a failed write made the handler throw. Add the test where the first send() fails: `send.mock.mockImplementationOnce(async () => { throw new Error(\'…\'); });`, then check that the handler answers with only the first record\'s messageId.'],
  ['db-error-swallowed', 'Your tests would still pass if a failed write were swallowed, and the message deleted as if it had worked. When the first send() fails, check that the first record is in batchItemFailures.'],
  ['stops-at-failure', 'Your tests would still pass if the handler stopped at the first failure and never got to the records after it. In the test where the first send() fails, also check `send.mock.callCount()`: the second record was still written.'],
];

const judgeTests = ({ result, probe, probeError }) => {
  if (probeError || !probe?.right) return null;
  const { right } = probe;
  if (right.error) return result?.error ? null : `consumer.test.ts couldn't be loaded (${right.error}). Run the tests to see where.`;
  if (right.pass + right.fail === 0) return 'No test ran. A test is a call like `test(\'what must be true\', async () => { ... })` in consumer.test.ts.';
  if (right.fail) {
    const shown = result?.tests || [];
    if (shown.length && shown.every((t) => t.ok || t.skipped || t.todo)) {
      return `"${right.failed[0]}" passes with consumer.ts as it is in your editor, but fails with consumer.ts as it was given, and that is the code your tests are checked against. Press "Start over" above consumer.ts, then run the tests again.`;
    }
    return `${right.fail === 1 ? 'One of your tests fails' : `${right.fail} of your tests fail`} although consumer.ts is right: "${right.failed[0]}". Run the tests and read what the assertion expected and what it got.`;
  }
  if (right.calls) return 'Your tests reached the practice AWS account. On your own computer they would call the real DynamoDB: keep the `mock.method(...)` line at the top of the file, so `send` never leaves the test.';
  for (const [name, message] of TEST_FEEDBACK) {
    const run = probe[name];
    if (run && !run.fail && !run.error) return message;
  }
  return true;
};

// ---------------------------------------------------------------------------
// The tutorial
// ---------------------------------------------------------------------------

const tutorial = {
  slug: 'events-and-queues',
  number: 6,
  title: 'Events and queues, typed',
  situation: 'Finishing a deck now does three things: save the progress, update the learner\'s stats, and check for a streak badge. The API does all three while the learner waits, and when the stats write is slow, the whole request is slow; when it fails, the learner sees an error for work they already did. The team wants the API to answer at once and hand the rest to a second function, through a queue. Two functions, written months apart, must agree on every message: a type both of them import makes that a compiler error instead of a lost message.',
  level: 'Advanced',
  hours: 6,
  free: false,
  skills: ['as const', 'satisfies', 'discriminated unions', 'types from data', 'exhaustive switch', 'Amazon SQS', 'partial batch responses', 'dead-letter queues', 'SQS in the CDK', 'testing a consumer'],
  aws: ['Amazon SQS', 'Lambda', 'AWS CDK', 'CloudFormation', 'IAM', 'DynamoDB'],
  overview: 'You\'ll learn why a queue sits between two functions, then build one event catalogue both sides import, typed with `as const` and `satisfies`, so a producer can\'t send an event that doesn\'t exist and a consumer can\'t forget one that does. You\'ll send events ten to a request with `@aws-sdk/client-sqs`, write a consumer that reports only the messages that failed, define the queue, its dead-letter queue and the event source in the CDK with least-privilege grants, and test the consumer with `node:test`.',
  steps: [
    {
      id: 'why-a-queue',
      kind: 'read',
      title: 'Why put a queue between two functions?',
      minutes: 10,
      body: `When a learner finishes a deck, the API saves the progress, updates their stats and checks for a badge, all before it answers. Only the first part needs to happen while they wait. The rest can happen a second later, and it shouldn't be able to break the answer.

An **Amazon SQS queue** is a list of messages kept for you. The **producer** sends a message and goes on; the **consumer** receives messages when it's ready, does the work, and deletes each one it's done with. Neither needs the other to be running at the same moment.

### What a queue gives you

- **A fast answer.** The API sends one small message and answers. The slow work happens elsewhere.
- **Failures don't spread.** If the stats table is slow or down, messages wait on the queue. The API keeps answering.
- **Retries for free.** A message the consumer couldn't finish comes back and is tried again.
- **A buffer.** A thousand learners finishing at once is a thousand messages, worked through as fast as the consumer can.

### How a message comes back

Receiving a message doesn't remove it: it **hides** it for the queue's **visibility timeout** (30 seconds unless you choose otherwise). If the consumer deletes it in that time, it's gone. If not, because the consumer crashed or failed, it becomes visible again and someone receives it again.

Each receive counts. A queue can have a **dead-letter queue** (DLQ) and a **maxReceiveCount**: a message received that many times without being deleted is moved to the DLQ instead of being tried forever. A message no consumer can handle is called a **poison message**: the DLQ is where it waits for a person to look at it.

### At least once

A standard queue delivers each message **at least once**: now and then, the same message arrives twice. So the consumer must be **idempotent**: handling a message twice must leave the same result as handling it once. "Set the best score to 9 if it's better" is idempotent; "add 1 to the count of finished decks" isn't.

### Where Lambda fits

You won't call ReceiveMessage yourself. Lambda does it for you with an **event source mapping**: it polls the queue, invokes your function with a **batch** of up to 10 messages (by default), and deletes the batch when the function returns. If the function throws, every message in the batch comes back, including the ones that worked. The way out of that, reporting only the failures, is a step of its own.

### Where TypeScript fits

The producer and the consumer are separate functions, deployed separately, maybe written by different people. Nothing at runtime checks that the message one sends is the message the other expects. One file of types that both import does that check before deploy.`,
    },
    {
      id: 'one-catalogue',
      kind: 'read',
      runtime: 'node',
      lang: 'ts',
      title: 'One catalogue for both sides: as const and satisfies',
      minutes: 15,
      body: `The study tracker sends three kinds of event. You could write a type for each by hand and keep a separate list for checking messages when they arrive. Two lists drift apart. Instead, write the list once, as data, and make the types from it.

### as const keeps the exact values

\`\`\`ts
const loose = { 'deck.completed': { score: 'number' } };
const exact = { 'deck.completed': { score: 'number' } } as const;
type Loose = typeof loose;
type Exact = typeof exact;
const a: Loose = { 'deck.completed': { score: 'anything at all' } };
console.log(a);
\`\`\`

For \`loose\`, TypeScript assumes the value can change later, so \`score\` is any \`string\`. With **\`as const\`** the object can't change, so \`score\` has the type \`'number'\`, that exact text. Only then can a type be made from it.

### satisfies checks without forgetting

You'd also like the compiler to check each entry: a field kind written \`'strng'\` should be an error. A type annotation does check, but it throws the exact types away:

\`\`\`text
const checked: Record<string, Record<string, FieldKind>> = { ... } as const;
// typeof checked is now just Record<string, ...>: the event names are gone
\`\`\`

**\`satisfies\`** checks the value against a type and keeps the value's own, exact type:

\`\`\`ts
type FieldKind = 'string' | 'number';
const CATALOGUE = {
  'deck.completed': { userId: 'string', deckId: 'string', score: 'number' },
  'account.deleted': { userId: 'string' },
} as const satisfies Record<string, Record<string, FieldKind>>;
type EventType = keyof typeof CATALOGUE;
const kinds: EventType[] = ['deck.completed', 'account.deleted'];
kinds
\`\`\`

\`EventType\` is \`'deck.completed' | 'account.deleted'\`. Write \`'strng'\` in the catalogue and \`satisfies\` reports it; write \`'deck.complete'\` in \`kinds\` and the assignment does.

### A discriminated union, made from the data

events.ts turns each entry into an object type and joins them in a **union**:

\`\`\`text
{ type: 'deck.completed'; userId: string; deckId: string; score: number }
| { type: 'streak.reached'; userId: string; days: number }
| { type: 'account.deleted'; userId: string }
\`\`\`

All three have \`type\`, and each has its own value of it, so \`type\` **discriminates**: after \`if (event.type === 'streak.reached')\`, TypeScript knows \`event.days\` is there. The mapped type that builds this is in the file; you don't need to write one yourself.

### Two kinds of checking

The types protect the **producer**: it can't build an event that isn't in the catalogue. They can't protect the **consumer**, because a message body arrives as text from outside, and a message from an older or newer producer may not match. So the same catalogue drives a runtime check too, \`isStudyEvent\`, a type guard as in Tutorial 4: it looks up the event's \`type\` and checks every field's \`typeof\`. One list, two uses.`,
      scenario: {},
    },
    {
      id: 'catalogue',
      kind: 'try',
      runtime: 'node',
      title: 'The event catalogue',
      minutes: 20,
      body: `\`events.ts\` is the catalogue the producer and the consumer will import. Press **Run events.ts**: five type errors.

Most say a text is not assignable to a number. The catalogue has no \`as const\`, so each field kind is just \`string\`, and the type made from it can't tell \`'string'\` from \`'number'\`: every field has become a number.

The other one is the product team's news: there's a new event, \`streak.reached\`, with a \`userId\` (text) and \`days\` (a number). The "Try it" part already uses it.`,
      task: 'Fix `events.ts`: add `as const` and `satisfies Record<string, Record<string, FieldKind>>` to `CATALOGUE`, and add `\'streak.reached\'` with `userId` (`\'string\'`) and `days` (`\'number\'`). **Zero type errors**, and `isStudyEvent` must accept the three good events and refuse the rest.',
      hint: 'The end of the catalogue becomes `} as const satisfies Record<string, Record<string, FieldKind>>;`. Inside it, between the two others: `\'streak.reached\': { userId: \'string\', days: \'number\' },`. Nothing else in the file needs to change: the types and isStudyEvent follow the catalogue.',
      solution: EVENTS_SOLUTION,
      files: [{ path: 'events.ts', starter: EVENTS_STARTER, runLabel: 'Run events.ts', command: 'npx tsx events.ts' }],
      scenario: {},
      probe: CATALOGUE_PROBE,
      check: checkCatalogue,
      success: 'One list, and everything else follows it: the union type the producer must build, and the runtime check the consumer runs on every message. When the next event kind arrives, it\'s one line here, and the compiler then shows every place that has to learn about it.',
    },
    {
      id: 'sending',
      kind: 'read',
      runtime: 'node',
      lang: 'ts',
      title: 'Sending: @aws-sdk/client-sqs',
      minutes: 12,
      body: `The producer needs two things: the queue's **URL** and a client. A queue is addressed by its URL (\`https://sqs.us-east-1.amazonaws.com/111122223333/study-events\`), not its name. In a stack, the CDK passes the URL to the function as an environment variable, here \`QUEUE_URL\`. \`GetQueueUrlCommand\` looks one up by name, when that's all you have.

Press **Run**:

\`\`\`ts
import { SQSClient, SendMessageCommand } from '@aws-sdk/client-sqs';

const sqs = new SQSClient({});
const out = await sqs.send(new SendMessageCommand({
  QueueUrl: process.env.QUEUE_URL,
  MessageBody: JSON.stringify({ type: 'deck.completed', userId: 'ana', deckId: 'aws-basics', score: 9 }),
}));
console.log(out.MessageId, out.MD5OfMessageBody);
\`\`\`

A message body is **text**, from 1 byte to 1 MiB (1,048,576 bytes; older material says 256 KiB, the limit until 2025). An event becomes text with \`JSON.stringify\`, and the consumer turns it back with \`JSON.parse\`.

### Ten at a time

Each request costs the same whether it carries one message or ten, as long as they're small (each 64 KB of a request counts as one request), so the producer sends in batches. **SendMessageBatchCommand** takes up to **10 entries**, up to 1 MiB together, each with an \`Id\` you choose (letters, digits, \`-\` and \`_\`, unique in the request):

\`\`\`ts
import { SQSClient, SendMessageBatchCommand } from '@aws-sdk/client-sqs';

const sqs = new SQSClient({});
const out = await sqs.send(new SendMessageBatchCommand({
  QueueUrl: process.env.QUEUE_URL,
  Entries: [
    { Id: 'e0', MessageBody: JSON.stringify({ type: 'streak.reached', userId: 'ana', days: 7 }) },
    { Id: 'e1', MessageBody: JSON.stringify({ type: 'account.deleted', userId: 'ben' }) },
  ],
}));
console.log(out.Successful?.map((s) => s.Id), out.Failed);
\`\`\`

Two rules that catch people out:

- **Eleven entries is an error** (\`TooManyEntriesInBatchRequest\`), and so is **zero** (\`EmptyBatchRequest\`). Split a long list into chunks of ten, and send nothing when there's nothing.
- **A batch can succeed partly.** The request returns 200 with some entries in \`Successful\` and others in \`Failed\`, each with its \`Id\`, a \`Code\` and whether it was the sender's fault. Code that only checks that \`send\` didn't throw loses those messages without a word.

### Let the types guard the door

Give \`publish\` a parameter of type \`StudyEvent[]\`, and a typo can't leave the producer:

\`\`\`text
publish([{ type: 'deck.complete', userId: 'ana', deckId: 'iam', score: 8 }]);
// error TS2820: Type '"deck.complete"' is not assignable to type '"deck.completed" | "streak.reached" | "account.deleted"'. Did you mean '"deck.completed"'?
\`\`\`

The compiler even suggests the fix: the closest name in the union.

Only where events come from outside (a request body, a test event) does the producer need \`isStudyEvent\`.`,
      scenario: LESSON_SCENARIO,
    },
    {
      id: 'producer',
      kind: 'try',
      runtime: 'node',
      title: 'The producer',
      minutes: 20,
      body: `\`producer.ts\` has \`publish(events)\`, which the API's code will call, and a \`handler\` for testing it on its own. \`events.ts\` is your catalogue from the last step.

Press **Test with the sample event**: thirteen events (one of them misspelled, so the handler refuses it), and \`publish\` fails. It sends everything in one request.

There's a second problem you can't see yet. The practice queue refuses carla's event once (it does that on purpose, as a real queue now and then does), and \`publish\` says nothing about it.`,
      task: 'Make `publish` send the events in batches of at most 10 with `SendMessageBatchCommand`, make no request for an empty list, and answer `{ sent, failed }`: how many SQS accepted, and the events behind the entries in `Failed`. **Zero type errors.**',
      hint: 'Loop over chunks: `for (let start = 0; start < events.length; start += 10) { const chunk = events.slice(start, start + 10); … }`. Give each entry an Id from its place in the chunk, `Id: \'e\' + i`. After each send: `sent += out.Successful?.length ?? 0;`, and for each `entry` of `out.Failed ?? []`, find the event with `chunk.find((_, i) => \'e\' + i === entry.Id)` and push it to `failed`. An empty list never enters the loop, so it makes no request.',
      solution: { 'producer.ts': PRODUCER_SOLUTION },
      files: [
        { path: 'producer.ts', starter: PRODUCER_STARTER, invoke: { handler: 'handler', event: SAMPLE_PUBLISH, timeout: 10 } },
        { path: 'events.ts', starter: EVENTS_MODULE, ...CHECK_TYPES },
      ],
      scenario: PRODUCER_SCENARIO,
      probe: PRODUCER_PROBE,
      check: checkProducer,
      success: 'Twenty-three events, three requests, and the one SQS refused comes back to the caller by name instead of disappearing. The caller can now try it again, log it, or alarm on it.',
    },
    {
      id: 'receiving',
      kind: 'read',
      runtime: 'node',
      lang: 'ts',
      title: 'Receiving: a handler for a batch',
      minutes: 15,
      body: `Lambda invokes the consumer with an **SQSEvent**: a list of \`Records\`, one per message. Each has a \`messageId\`, a \`receiptHandle\` (what a delete needs; Lambda uses it for you), the \`body\` as text, and \`attributes\` such as \`ApproximateReceiveCount\`, how many times this message has been received. \`@types/aws-lambda\` types all of it:

\`\`\`ts
import type { SQSEvent } from 'aws-lambda';

const show = (event: SQSEvent) => {
  for (const record of event.Records) {
    console.log(record.messageId.slice(0, 8), record.attributes.ApproximateReceiveCount, record.body);
  }
};
show({ Records: [] });
console.log('(an empty batch prints nothing; the practice steps send real ones)');
\`\`\`

### One bad message shouldn't sink the batch

By default, Lambda treats the batch as one unit: if the function returns, every message is deleted; if it throws, every message comes back after the visibility timeout. So one poison message among ten makes nine good ones run again, and again, until all ten reach the dead-letter queue.

**Partial batch responses** fix that. Turn on \`ReportBatchItemFailures\` for the event source, catch failures per record, and return the ones that failed:

\`\`\`text
return { batchItemFailures: [{ itemIdentifier: record.messageId }] };
\`\`\`

Lambda deletes the rest and leaves only those on the queue. The rules, from Lambda's guide:

| The function returns | Lambda treats the batch as |
|---|---|
| \`{ batchItemFailures: [] }\`, or nothing | a complete success: all deleted |
| some \`itemIdentifier\`s, each a \`messageId\` of this batch | a partial success: only those stay |
| an \`itemIdentifier\` that is empty, or isn't a \`messageId\` of this batch (a \`receiptHandle\`, say), or an entry without the key | a complete failure: all stay |
| it throws | a complete failure: all stay |

\`SQSBatchResponse\` and \`SQSBatchItemFailure\` are the types of that answer.

### What to report

- **A failed write** (the table was busy): report it. Next time it may work.
- **A body that isn't an event**: it will never work, but report it anyway. After \`maxReceiveCount\` receives SQS moves it to the dead-letter queue, where it's kept for a person to look at. Deleting it would lose the evidence of a producer bug.

### The switch that can't forget

Narrow on \`event.type\` with a \`switch\`, one \`case\` per kind, and end with the check from Tutorial 2:

\`\`\`text
default: {
  const forgotten: never = event;
  throw new Error(\`No case for \${JSON.stringify(forgotten)}\`);
}
\`\`\`

If every kind has a case, nothing is left for \`default\`, so \`event\` there has the type \`never\` and the line compiles. Add a kind to the catalogue, and this line becomes an error that names it: the consumer can't be deployed until it handles the new event.

### Typing the handler

\`aws-lambda\` also has \`SQSHandler\`, a type for the whole function. This tutorial writes the types out instead, \`async (event: SQSEvent): Promise<SQSBatchResponse>\`, as in Lambda's own TypeScript example: a test can then call \`handler(event)\` and read \`res.batchItemFailures\` with nothing more.`,
      scenario: {},
    },
    {
      id: 'consumer',
      kind: 'try',
      runtime: 'node',
      title: 'The consumer',
      minutes: 25,
      body: `\`consumer.ts\` is a first draft. \`stats.ts\` (given) does the work for each event in the StudyStats table, and \`events.ts\` is the catalogue.

The practice queue \`study-events\` has six messages: three good events, and three the consumer can't use (cut-off JSON, a kind from a newer producer, a score written as text). Its maxReceiveCount is 3, so a message received three times without being deleted moves to \`study-events-dlq\`. (3 keeps the practice short; Lambda's guide recommends at least 5, and the CDK step asks for that.)

Press **Test with the queue**. The compiler reports first: the \`never\` line says which kind has no case. Then the run: the first bad message makes the function throw, and Lambda puts all six back. Press it a few more times and watch the receive counts climb, until the good events end in the dead-letter queue with the bad ones. ("Reset the practice account" fills the queue again.)`,
      task: 'Make the consumer handle all three kinds (`forgetUser` for `account.deleted`), check each body with `parseEvent` instead of `JSON.parse(...) as StudyEvent`, and return `{ batchItemFailures }` with the `messageId` of each record that isn\'t an event or whose work failed. The good events must be recorded, and only the bad ones may reach the dead-letter queue. **Zero type errors**, no `as`.',
      hint: 'Add `case \'account.deleted\': await forgetUser(event.userId); return;` to the switch. In the handler: `const batchItemFailures: SQSBatchItemFailure[] = [];` (import the type from aws-lambda), then for each record: `const studyEvent = parseEvent(record.body);` (import parseEvent from ./events.js); if it is null, push `{ itemIdentifier: record.messageId }` and `continue`; otherwise `try { await handle(studyEvent); } catch { batchItemFailures.push({ itemIdentifier: record.messageId }); }`. End with `return { batchItemFailures };`.',
      solution: { 'consumer.ts': CONSUMER_SOLUTION },
      files: [
        { path: 'consumer.ts', starter: CONSUMER_STARTER, runLabel: 'Test with the queue', command: 'test consumer.ts with the next batch from study-events', invoke: { handler: 'handler', timeout: 30, sqs: { queue: QUEUE, batchSize: 10, reportBatchItemFailures: true } } },
        { path: 'events.ts', starter: EVENTS_MODULE, ...CHECK_TYPES },
        { path: 'stats.ts', starter: STATS, ...CHECK_TYPES },
      ],
      scenario: CONSUMER_SCENARIO,
      probe: CONSUMER_PROBE,
      check: checkConsumer,
      success: 'Three good events recorded once, three poison messages moved to the dead-letter queue after three tries, and not one good event retried because of a bad one. The `never` line will stop the next deploy that adds an event kind without a case for it.',
    },
    {
      id: 'queue-as-code',
      kind: 'read',
      runtime: 'node',
      lang: 'ts',
      title: 'The queue as code',
      minutes: 15,
      body: `Three constructs connect it all: \`sqs.Queue\` for the queues, \`SqsEventSource\` (from \`aws-cdk-lib/aws-lambda-event-sources\`) for Lambda's polling, and grants for the permissions. Press **Run** and read the template:

\`\`\`ts
import { App, Stack, Duration } from 'aws-cdk-lib';
import * as sqs from 'aws-cdk-lib/aws-sqs';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import { SqsEventSource } from 'aws-cdk-lib/aws-lambda-event-sources';

const app = new App();
const stack = new Stack(app, 'Demo');
const deadLetters = new sqs.Queue(stack, 'JobsDlq', { retentionPeriod: Duration.days(14) });
const jobs = new sqs.Queue(stack, 'Jobs', {
  visibilityTimeout: Duration.seconds(60),
  deadLetterQueue: { queue: deadLetters, maxReceiveCount: 5 },
});
const worker = new lambda.Function(stack, 'Worker', {
  runtime: lambda.Runtime.NODEJS_24_X,
  handler: 'index.handler',
  code: lambda.Code.fromInline('export const handler = async () => ({ batchItemFailures: [] });'),
  timeout: Duration.seconds(10),
});
worker.addEventSource(new SqsEventSource(jobs, { batchSize: 10, reportBatchItemFailures: true }));
console.log(JSON.stringify(app.synth().stacks[0].template.Resources, null, 2));
\`\`\`

Find these in the output:

- **\`AWS::SQS::Queue\`** twice. The main one has \`VisibilityTimeout\` and a \`RedrivePolicy\` naming the DLQ's ARN and \`maxReceiveCount\`. Both have \`DeletionPolicy: Delete\`: a queue's removal policy is \`DESTROY\` unless you say otherwise, because its messages are passing through, not kept.
- **\`AWS::Lambda::EventSourceMapping\`**: the queue's ARN, the function, \`BatchSize\` and \`FunctionResponseTypes: ["ReportBatchItemFailures"]\`.
- **\`AWS::IAM::Policy\`** for the worker: \`sqs:ReceiveMessage\`, \`sqs:ChangeMessageVisibility\`, \`sqs:GetQueueUrl\`, \`sqs:DeleteMessage\` and \`sqs:GetQueueAttributes\` on the main queue. \`SqsEventSource\` granted those itself (\`grantConsumeMessages\`).

### The settings, and why

| Setting | Default | For a queue Lambda reads |
|---|---|---|
| \`visibilityTimeout\` | 30 seconds | at least **6 ×** the function's timeout (Lambda's guide), so a batch still being retried isn't handed out again; and never less than the timeout, or Lambda refuses to create the mapping. With a batching window, add the window to that |
| \`retentionPeriod\` | 4 days (1 minute to 14 days) | the DLQ's **longer** than the source's: a message's age counts from when it was first sent, and the move doesn't reset it |
| \`maxReceiveCount\` | required in the CDK (the SQS API's default is 10) | at least **5** (Lambda's guide), so a short outage doesn't send good messages to the DLQ |
| \`batchSize\` | 10 | 1 to 10; up to 10,000 with a batching window |
| \`reportBatchItemFailures\` | \`false\` | \`true\` whenever the handler returns \`batchItemFailures\`: without it, Lambda ignores the list and deletes the whole batch |
| \`maxConcurrency\` | no limit | 2 to 1,000, to keep one queue from using all of the function's concurrency |

### The producer's side

The producer only sends, so it gets \`queue.grantSendMessages(producer)\`: \`sqs:SendMessage\`, \`sqs:GetQueueAttributes\` and \`sqs:GetQueueUrl\`, on that queue. (The current CDK reference calls \`grantSendMessages\` "discouraged" and writes \`queue.grants.sendMessages(producer)\`: both give the same policy, and the older name, used here, still works.) And it gets the URL: \`environment: { QUEUE_URL: queue.queueUrl }\`, a reference the template fills in at deploy time.`,
      scenario: {},
    },
    {
      id: 'stack',
      kind: 'try',
      runtime: 'node',
      title: 'Define it in the CDK',
      minutes: 25,
      body: `\`events-stack.ts\` has the StudyStats table, the producer and the consumer (both \`NodejsFunction\` on Node.js 24, built from the files you wrote), and a queue with no settings at all. Press **Synthesize** and look at what's missing: no dead-letter queue, a 30-second visibility timeout for a consumer that may run for 30 seconds, nothing that invokes the consumer, and a producer that isn't allowed to send.`,
      task: 'Finish the stack: a dead-letter queue (`EventsDlq`) that keeps messages 14 days; the main queue with `deadLetterQueue` (`maxReceiveCount: 5`) and a visibility timeout of six times the consumer\'s timeout; an `SqsEventSource` on the main queue for the consumer, with `batchSize: 10` and `reportBatchItemFailures: true`; and `grantSendMessages` for the producer. **Zero type errors.**',
      hint: 'Above `const queue`: `const deadLetters = new sqs.Queue(this, \'EventsDlq\', { retentionPeriod: Duration.days(14) });`. The queue: `new sqs.Queue(this, \'Events\', { visibilityTimeout: Duration.seconds(consumerTimeout.toSeconds() * 6), deadLetterQueue: { queue: deadLetters, maxReceiveCount: 5 } });`. After the producer: `queue.grantSendMessages(producer);`. After the consumer: `consumer.addEventSource(new SqsEventSource(queue, { batchSize: 10, reportBatchItemFailures: true }));`.',
      solution: STACK_SOLUTION,
      files: [{ path: 'events-stack.ts', starter: STACK_STARTER, runLabel: 'Synthesize', command: 'npx cdk synth' }],
      scenario: {},
      check: checkStack,
      success: 'Two queues, one mapping, and two policies that each allow only what that function does: the producer sends, the consumer receives and deletes. Every setting the guides recommend is now in code, where a review (or a Tutorial 5 test) can see it.',
    },
    {
      id: 'consumer-tests',
      kind: 'try',
      runtime: 'node',
      title: 'Test the consumer',
      minutes: 25,
      body: `The consumer decides which messages come back, so its mistakes are quiet: a message deleted that should have stayed, or a good one retried forever. Unit tests catch those before deploy.

\`consumer.ts\` is the consumer as it should be. \`test-events.ts\` builds an \`SQSEvent\` from events or plain text, the shape Lambda sends: \`sqsEventOf(event1, 'not json', event2)\`, each record with its own \`messageId\`. As in Tutorial 5, \`mock.method\` keeps DynamoDB out of the tests: \`send\` answers \`{}\` and records each call. To make one call fail:

\`\`\`text
send.mock.mockImplementationOnce(async () => { throw new Error('ProvisionedThroughputExceededException'); });
\`\`\`

\`mockImplementationOnce\` changes only the next call; the ones after it get the usual answer.

> **How this step is checked:** as in Tutorial 5, your tests run again, out of sight: against the consumer as given, where every test must pass, then against copies with **one mistake planted in each**, where at least one test must fail.`,
      task: 'Finish `consumer.test.ts` with two tests: in a batch of three with `\'not json\'` in the middle, only that record\'s `messageId` is reported; and when the first `send()` throws in a batch of two `streak.reached` events, only the first record is reported and `send()` was still called for the second.',
      hint: 'Test 1: `const event = sqsEventOf({ type: \'streak.reached\', userId: \'ana\', days: 7 }, \'not json\', { type: \'account.deleted\', userId: \'ben\' }); const res = await handler(event); assert.deepEqual(res.batchItemFailures, [{ itemIdentifier: event.Records[1].messageId }]);`. Test 2: the `mockImplementationOnce` line, an event of two streaks, then `assert.deepEqual(res.batchItemFailures, [{ itemIdentifier: event.Records[0].messageId }])` and `assert.equal(send.mock.callCount(), 2)`.',
      solution: TESTS_SOLUTION,
      files: [
        { path: 'consumer.test.ts', starter: TESTS_STARTER, ...RUN_TESTS },
        { path: 'consumer.ts', starter: CONSUMER_SOLUTION, ...CHECK_TYPES },
        { path: 'test-events.ts', starter: TEST_EVENTS, ...CHECK_TYPES },
        { path: 'events.ts', starter: EVENTS_MODULE, hidden: true },
        { path: 'stats.ts', starter: STATS, hidden: true },
        ...hiddenCopies(CONSUMER_SOLUTION, CONSUMER_BUGS, fromChecks),
      ],
      scenario: CONSUMER_SCENARIO,
      probe: variantProbe('consumer.test.ts', 'consumer.ts', Object.keys(CONSUMER_BUGS)),
      check: judgeTests,
      success: 'Eight planted mistakes, from a thrown error that sinks the whole batch to a receipt handle where a message ID belongs, and your three tests caught every one, without a queue, a table or an AWS account.',
    },
    {
      id: 'exam-tips',
      kind: 'read',
      title: 'For the exam: queues and Lambda',
      minutes: 8,
      body: `The AWS Certified Developer – Associate exam asks about decoupling with queues, Lambda event sources and error handling. What this tutorial covered, the way the exam asks it:

- **Decoupling:** a queue lets a producer and a consumer fail, scale and deploy separately. SQS for one consumer working through messages; SNS or EventBridge when many receivers need the same event.
- **Standard queues** deliver at least once, in roughly the order sent. **FIFO queues** (names ending in \`.fifo\`) keep order within a message group and remove duplicates, with lower throughput.
- **Visibility timeout:** default 30 seconds, up to 12 hours. Too short and a message is processed twice while the first try is still running. For Lambda: at least 6 × the function timeout (plus the batching window, if you set one).
- **Dead-letter queue** and **maxReceiveCount:** where poison messages go after too many receives. Same account and Region, same queue type. Give it a longer retention than the source. Move messages back with a **redrive**.
- **Retention:** 1 minute to 14 days, default 4 days. **Message size:** up to 1 MiB (older practice questions say 256 KB). Larger payloads: the Extended Client Library stores them in S3 (up to 2 GB).
- **Long polling** (\`WaitTimeSeconds\` up to 20) cuts empty receives and cost; short polling is the default for ReceiveMessage. Lambda uses long polling for you.
- **Batches:** SendMessageBatch, DeleteMessageBatch and ChangeMessageVisibilityBatch take up to 10 entries; check \`Failed\` even when the call succeeds.
- **Lambda event source mapping for SQS:** Lambda polls, invokes synchronously with up to 10 messages by default, and deletes on success. An error returns the whole batch, unless \`ReportBatchItemFailures\` is on and the function returns \`batchItemFailures\`.
- **Idempotency:** event sources deliver at least once, so make the handler safe to run twice.
- **Permissions:** the function's execution role needs \`sqs:ReceiveMessage\`, \`sqs:DeleteMessage\` and \`sqs:GetQueueAttributes\` (the managed policy \`AWSLambdaSQSQueueExecutionRole\` has them); the producer needs \`sqs:SendMessage\`.`,
    },
    {
      id: 'quiz',
      kind: 'quiz',
      title: 'Check yourself',
      minutes: 6,
      questions: [
        { q: 'Why `as const satisfies Record<string, Record<string, FieldKind>>` and not a type annotation `const CATALOGUE: Record<...> = { ... }`?', options: ['satisfies runs faster', 'The annotation would make the type just Record<string, …>, losing the event names; satisfies checks the shape and keeps the exact type', 'An annotation can\'t be used with objects', 'satisfies also checks the values when the code runs'], answer: 1, explain: 'A type annotation replaces the value\'s type with the annotation, so `keyof typeof CATALOGUE` would be `string`. `satisfies` checks against the type and leaves the exact, `as const` type in place. Neither runs at runtime: types are gone by then.' },
        { q: 'A batch of 10 messages reaches a function without partial batch responses. The 4th message makes it throw. What happens?', options: ['Messages 1 to 3 are deleted, 4 to 10 come back', 'Only the 4th comes back', 'All 10 come back after the visibility timeout', 'All 10 go straight to the dead-letter queue'], answer: 2, explain: 'Without ReportBatchItemFailures, the batch succeeds or fails as a whole. An error means none are deleted: all 10 become visible again after the visibility timeout, including the 3 that worked.' },
        { q: 'With `ReportBatchItemFailures` on, which response makes Lambda treat the whole batch as failed?', options: ['`{ batchItemFailures: [] }`', '`{ batchItemFailures: [{ itemIdentifier: record.receiptHandle }] }`', '`{ batchItemFailures: [{ itemIdentifier: record.messageId }] }`', 'No return value at all'], answer: 1, explain: 'An itemIdentifier must be the messageId of a record in the batch. A receipt handle isn\'t one, so Lambda can\'t read the response and fails the whole batch. An empty list or no return value counts as complete success.' },
        { q: 'A consumer function has a 2-minute timeout. What visibility timeout does Lambda\'s guide recommend for its queue?', options: ['30 seconds, the default', '2 minutes', 'At least 12 minutes', '14 days'], answer: 2, explain: 'At least six times the function timeout. It gives Lambda room to retry a throttled batch before the messages become visible to another poller. Shorter than the timeout itself, and Lambda refuses to create the mapping.' },
        { q: 'Why should a dead-letter queue keep messages longer than its source queue?', options: ['A DLQ is slower', 'A message\'s age counts from when it was first sent, and moving it doesn\'t reset that, so it could expire in the DLQ before anyone looks', 'SQS requires it', 'So the redrive is faster'], answer: 1, explain: 'For standard queues, expiry is based on the original enqueue timestamp. A message that spent 3 days in a 4-day queue has 1 day left in a 4-day DLQ. 14 days, the most allowed, is a common choice.' },
        { q: 'SendMessageBatch returns HTTP 200. What must the producer still check?', options: ['Nothing: 200 means every message was sent', 'The `Failed` list, because entries can fail one by one inside a successful request', 'The MD5 of every queue', 'That the queue is empty'], answer: 1, explain: 'A batch request reports each entry separately. The call succeeds, and entries that couldn\'t be sent are listed in `Failed` with their Id and a code.' },
        { q: 'A standard queue delivers a `deck.completed` event twice. Which handler gives the same result either way?', options: ['Add the score to a running total', 'Increase the count of finished decks by 1', 'Set the best score to this score if it is higher than the one stored', 'Send a congratulations email'], answer: 2, explain: 'Setting a value from the message, only if it improves it, is idempotent: the second time changes nothing. Counters, totals and emails happen twice unless you remember which messages you\'ve handled.' },
      ],
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards',
      minutes: 5,
      cards: [
        { id: 'ts6-as-const', front: 'What does `as const` do to an object literal?', back: 'Makes it read-only and keeps every value\'s exact type: `\'number\'` stays the text `\'number\'`, not `string`.', tags: ['typescript'], difficulty: 'medium' },
        { id: 'ts6-satisfies', front: '`satisfies` vs a type annotation', back: 'Both check the value against the type. An annotation then uses the annotated type; `satisfies` keeps the value\'s own, exact type.', tags: ['typescript'], difficulty: 'hard' },
        { id: 'ts6-never', front: 'Make a switch fail to compile when a union gets a new member', back: '`default: { const forgotten: never = event; … }`: with every case handled, `event` is `never` there; a new member makes it an error.', tags: ['typescript'], difficulty: 'medium' },
        { id: 'ts6-batch', front: 'Limits of SendMessageBatch', back: '1 to 10 entries, 1 MiB in all, distinct Ids (letters, digits, - and _). Check `Failed` even when the call succeeds.', tags: ['sqs'], difficulty: 'medium' },
        { id: 'ts6-visibility', front: 'Visibility timeout for a queue Lambda reads', back: 'At least 6 × the function\'s timeout (and never less than it). Default 30 seconds, maximum 12 hours.', tags: ['sqs', 'lambda'], difficulty: 'medium' },
        { id: 'ts6-partial', front: 'Report only the failed messages of a batch', back: 'Turn on ReportBatchItemFailures (`reportBatchItemFailures: true`) and return `{ batchItemFailures: [{ itemIdentifier: record.messageId }] }`.', tags: ['lambda', 'sqs'], difficulty: 'hard' },
        { id: 'ts6-dlq', front: 'What maxReceiveCount means', back: 'How many times a message can be received without being deleted before SQS moves it to the dead-letter queue. Lambda\'s guide: at least 5.', tags: ['sqs'], difficulty: 'easy' },
        { id: 'ts6-dlq-retention', front: 'Retention of a dead-letter queue', back: 'Longer than the source queue\'s: a message\'s age counts from its first send. Up to 14 days.', tags: ['sqs'], difficulty: 'medium' },
        { id: 'ts6-grants', front: 'Least-privilege grants for a producer and a consumer of a queue', back: '`queue.grantSendMessages(producer)`; `SqsEventSource` grants the consumer receive, delete and the rest (`grantConsumeMessages`).', tags: ['cdk', 'iam'], difficulty: 'medium' },
        { id: 'ts6-at-least-once', front: 'Why a queue consumer must be idempotent', back: 'Standard queues and Lambda event sources deliver at least once: the same message can arrive twice.', tags: ['sqs', 'lambda'], difficulty: 'easy' },
      ],
    },
    {
      id: 'build',
      kind: 'build',
      title: 'Build it for real',
      minutes: 75,
      body: `Deploy the two functions and the queues to your own AWS account, send events through, then send a poison message and watch it reach the dead-letter queue. You need Node.js 24 or newer and the AWS command line signed in (*Start here*). If you kept the \`CDKToolkit\` stack from Tutorial 3, the account is already bootstrapped. If \`cdk deploy\` says the account isn't bootstrapped, run \`npx cdk bootstrap\` once and deploy again.

1. **A CDK project, with the functions' packages.** The folder's name becomes the stack's name:

\`\`\`sh
mkdir -p ~/aws-study-projects/typescript/study-events
cd ~/aws-study-projects/typescript/study-events
npx aws-cdk@latest init app --language typescript
npm install @aws-sdk/client-sqs @aws-sdk/client-dynamodb @aws-sdk/lib-dynamodb
npm install --save-dev @types/aws-lambda esbuild
\`\`\`

2. **The code.** Make a folder \`src\` and save four files in it, from the practice steps (yours, or the one under **Show an answer**). Keep the \`.js\` at the end of every relative import (\`'./events.js'\`): the practice editor also finds \`'./events'\`, but Node.js modules on Lambda need the extension.

| File | From the step |
|---|---|
| \`src/events.ts\` | *The event catalogue*, without the "Try it" part at the bottom |
| \`src/producer.ts\` | *The producer* |
| \`src/consumer.ts\` | *The consumer* |
| \`src/stats.ts\` | *The consumer* (the second editor) |

3. **The stack.** Replace everything in \`lib/study-events-stack.ts\` with this: the stack from *Define it in the CDK*, plus outputs that print the names you'll need.

\`\`\`lib/study-events-stack.ts
${STACK_CLASS.replace("import { App, Stack, StackProps, Duration, RemovalPolicy } from 'aws-cdk-lib';", "import { Stack, StackProps, Duration, RemovalPolicy, CfnOutput } from 'aws-cdk-lib';")
    .replace("      reportBatchItemFailures: true,\n    }));\n", `      reportBatchItemFailures: true,
    }));

    new CfnOutput(this, 'ProducerName', { value: producer.functionName });
    new CfnOutput(this, 'ConsumerName', { value: consumer.functionName });
    new CfnOutput(this, 'QueueUrl', { value: queue.queueUrl });
    new CfnOutput(this, 'DeadLetterQueueUrl', { value: deadLetters.queueUrl });
    new CfnOutput(this, 'StatsTable', { value: stats.tableName });
`).trim()}
\`\`\`

\`bin/study-events.ts\`, which \`cdk init\` wrote, already makes the app and a \`StudyEventsStack\`.

4. **Check the types, then deploy.**

\`\`\`sh
npx tsc --noEmit
npx cdk deploy
\`\`\`

(\`--noEmit\` only checks: without it, \`tsc\` writes \`.js\` files next to the \`.ts\` ones, and the bundler could pick up an old copy.)

Answer \`y\` when it lists the new permissions: the producer may send to the queue, and the consumer may receive and delete from it and write to the table.

5. **Send events through the producer.**

\`\`\`sh
out() { aws cloudformation describe-stacks --stack-name StudyEventsStack --query "Stacks[0].Outputs[?OutputKey=='$1'].OutputValue" --output text; }
PRODUCER=$(out ProducerName); CONSUMER=$(out ConsumerName); QUEUE=$(out QueueUrl); DLQ=$(out DeadLetterQueueUrl); TABLE=$(out StatsTable)
aws lambda invoke response.json --function-name "$PRODUCER" --cli-binary-format raw-in-base64-out \\
  --payload '{"events":[{"type":"deck.completed","userId":"ana","deckId":"aws-basics","score":9},{"type":"streak.reached","userId":"ana","days":7}]}'
cat response.json
\`\`\`

\`response.json\` says \`{"sent":2,"failed":0,"refused":0}\`. A few seconds later the consumer has run. Read its log and the table:

\`\`\`sh
aws logs tail "/aws/lambda/$CONSUMER" --since 10m
aws dynamodb scan --table-name "$TABLE" --query "Items[].[userId.S, item.S]" --output text
\`\`\`

6. **A poison message.** Send a body that isn't an event straight to the queue, as a buggy producer might:

\`\`\`sh
aws sqs send-message --queue-url "$QUEUE" --message-body 'not json'
\`\`\`

The consumer reports it each time, so it comes back after each visibility timeout (3 minutes), and after its 5th receive SQS moves it to the dead-letter queue. That takes about 15 minutes. Then:

\`\`\`sh
aws sqs get-queue-attributes --queue-url "$DLQ" --attribute-names ApproximateNumberOfMessages
aws sqs receive-message --queue-url "$DLQ" --message-system-attribute-names ApproximateReceiveCount
\`\`\`

The DLQ holds one message, \`not json\`. Its \`ApproximateReceiveCount\` counts receives across all queues, so it is at least 6: the five from the main queue carry over, plus the one you just made. In a real system a CloudWatch alarm on the DLQ's \`ApproximateNumberOfMessagesVisible\` would tell someone. When the bug is fixed, the SQS console's **Start DLQ redrive** sends such messages back to the source queue.

7. **The compiler as a gate.** In \`src/events.ts\`, add a fourth kind to the catalogue, \`'badge.earned': { userId: 'string', badge: 'string' },\`, and run \`npx tsc --noEmit\`. It stops at the \`never\` line in \`consumer.ts\`: the consumer can't be deployed until it has a case for the new event. Remove the line again, and check that \`npx tsc --noEmit\` prints nothing.

**To clean up:**

\`\`\`sh
npx cdk destroy
\`\`\`

That deletes both queues, the table (its removal policy is \`DESTROY\`) and both functions. \`cdk destroy\` leaves the functions' log groups behind. Find and delete them:

\`\`\`sh
aws logs describe-log-groups --log-group-name-prefix /aws/lambda/StudyEventsStack --query "logGroups[].logGroupName" --output text
\`\`\`

\`\`\`sh
aws logs delete-log-group --log-group-name NAME-FROM-ABOVE
\`\`\`

Run the second command once for each name the first one printed.

**Cost:** close to nothing. The first 1 million SQS requests a month are free (each 64 KB of a message counts as one request), and Lambda's free amount is 1 million requests a month. Lambda's polling of an idle queue makes requests too, but far fewer than that in the hour this takes. A few items in an on-demand DynamoDB table and a few lines of logs cost a fraction of a cent.`,
      checklist: [
        '`npx tsc --noEmit` reports no errors, and `npx cdk deploy` created the stack',
        'The producer answered `{"sent":2,"failed":0,"refused":0}`, and the consumer\'s log and the table show both events',
        'The poison message reached the dead-letter queue after 5 receives',
        'A new event kind in events.ts made `npx tsc --noEmit` stop at the `never` line in consumer.ts',
        'I ran `npx cdk destroy` and deleted the log groups',
      ],
    },
  ],
};

export default tutorial;
