// The pretend Amazon SQS (@aws-sdk/client-sqs), Lambda's event source mapping
// for a queue (invoke.sqs and the probe helpers), and the pretend CDK's
// aws-sqs and aws-lambda-event-sources. Limits and defaults are the AWS API
// Reference's and the aws-cdk-lib 2.278 reference's (read 2026-11-30).
import { describe, it, expect, beforeAll } from 'vitest';
import { nodeRunner, prepareFiles } from './nodeJs';

let r;
beforeAll(() => { r = nodeRunner(); });

const run = async (code, { scenario = {}, path = 'index.mjs', invoke, probe, extra = {} } = {}) => {
  await r.reset({ scenario });
  const prepared = await prepareFiles({ [path]: code, ...extra });
  return { ...(await r.run({ path, files: prepared.files, lineMaps: prepared.lineMaps, invoke, probe })), diagnostics: prepared.diagnostics };
};

const URL = 'https://sqs.us-east-1.amazonaws.com/111122223333/study-events';
const QUEUES = {
  aws: { sqs: { 'study-events': { redrive: { dlq: 'study-events-dlq', maxReceiveCount: 2 } }, 'study-events-dlq': {} } },
};
const HEAD = `import { SQSClient, SendMessageCommand, SendMessageBatchCommand, ReceiveMessageCommand, DeleteMessageCommand, GetQueueUrlCommand, GetQueueAttributesCommand } from '@aws-sdk/client-sqs';
const sqs = new SQSClient({});
const url = '${URL}';
const tryIt = async (f) => { try { console.log(JSON.stringify(await f())); } catch (e) { console.log(e.name, '|', e.message, '|', e.$metadata?.httpStatusCode ?? '-'); } };
`;

describe('pretend Amazon SQS', () => {
  it('gives the queue URL, sends, receives and deletes', async () => {
    const res = await run(`${HEAD}
const { QueueUrl } = await sqs.send(new GetQueueUrlCommand({ QueueName: 'study-events' }));
console.log(QueueUrl);
const sent = await sqs.send(new SendMessageCommand({ QueueUrl, MessageBody: '{"type":"deck.completed"}' }));
console.log(sent.MD5OfMessageBody, typeof sent.MessageId, sent.$metadata.httpStatusCode);
const got = await sqs.send(new ReceiveMessageCommand({ QueueUrl, MaxNumberOfMessages: 10, MessageSystemAttributeNames: ['ApproximateReceiveCount'] }));
console.log(got.Messages.length, got.Messages[0].Body, got.Messages[0].Attributes.ApproximateReceiveCount, got.Messages[0].MessageId === sent.MessageId);
const again = await sqs.send(new ReceiveMessageCommand({ QueueUrl }));
console.log('Messages' in again);
await sqs.send(new DeleteMessageCommand({ QueueUrl, ReceiptHandle: got.Messages[0].ReceiptHandle }));
const attrs = await sqs.send(new GetQueueAttributesCommand({ QueueUrl, AttributeNames: ['VisibilityTimeout', 'MessageRetentionPeriod', 'MaximumMessageSize'] }));
console.log(JSON.stringify(attrs.Attributes));`, { scenario: QUEUES });
    expect(res.error).toBeNull();
    const lines = res.stdout.trim().split('\n');
    expect(lines[0]).toBe(URL);
    expect(lines[1]).toMatch(/^[0-9a-f]{32} string 200$/);
    expect(lines[2]).toBe('1 {"type":"deck.completed"} 1 true');
    expect(lines[3]).toBe('false'); // in flight: an empty receive has no Messages key at all
    expect(JSON.parse(lines[4])).toEqual({ VisibilityTimeout: '30', MessageRetentionPeriod: '345600', MaximumMessageSize: '1048576' });
    expect(res.aws.sqs['study-events']).toMatchObject({ url: URL, sent: 1, received: 1, deleted: 1, visible: 0, inflight: 0, dlq: 'study-events-dlq', maxReceiveCount: 2 });
    expect(res.aws.calls.map((c) => c.command)).toEqual(['GetQueueUrlCommand', 'SendMessageCommand', 'ReceiveMessageCommand', 'ReceiveMessageCommand', 'DeleteMessageCommand', 'GetQueueAttributesCommand']);
    expect(res.aws.calls[1]).toMatchObject({ service: 'sqs', input: { QueueUrl: URL } });
  });

  it('computes the MD5 of the body as SQS does', async () => {
    const res = await run(`${HEAD}
const a = await sqs.send(new SendMessageCommand({ QueueUrl: url, MessageBody: 'test message body 1' }));
console.log(a.MD5OfMessageBody);`, { scenario: QUEUES });
    // The API Reference's own example (SendMessageBatch): "test message body 1"
    expect(res.stdout.trim()).toBe('0e024d309850c78cba5eabbeff7cae71');
  });

  it('answers a wrong queue address with QueueDoesNotExist', async () => {
    const res = await run(`${HEAD}
await tryIt(() => sqs.send(new SendMessageCommand({ QueueUrl: 'study-events', MessageBody: 'x' })));
await tryIt(() => sqs.send(new SendMessageCommand({ QueueUrl: url.replace('study-events', 'nope'), MessageBody: 'x' })));
await tryIt(() => new SQSClient({ region: 'eu-west-1' }).send(new SendMessageCommand({ QueueUrl: url, MessageBody: 'x' })));
await tryIt(() => sqs.send(new GetQueueUrlCommand({ QueueName: 'nope' })));
await tryIt(() => sqs.send(new SendMessageCommand({ QueueUrl: url + '/', MessageBody: 'trailing slash is fine' })));`, { scenario: QUEUES });
    const lines = res.stdout.trim().split('\n');
    for (const line of lines.slice(0, 4)) expect(line).toBe('QueueDoesNotExist | The specified queue does not exist. | 400');
    expect(lines[4]).toMatch(/MessageId/);
  });

  it('checks bodies: text only, 1 byte to 1 MiB, allowed characters', async () => {
    const res = await run(`${HEAD}
await tryIt(() => sqs.send(new SendMessageCommand({ QueueUrl: url, MessageBody: { type: 'x' } })));
await tryIt(() => sqs.send(new SendMessageCommand({ QueueUrl: url, MessageBody: '' })));
await tryIt(() => sqs.send(new SendMessageCommand({ QueueUrl: url, MessageBody: 'a'.repeat(1048577) })));
await tryIt(() => sqs.send(new SendMessageCommand({ QueueUrl: url, MessageBody: 'bell \\u0007' })));
await tryIt(() => sqs.send(new SendMessageCommand({ QueueUrl: url, MessageBody: 'a'.repeat(1048576) })));
await tryIt(() => sqs.send(new SendMessageCommand({ QueueUrl: url, MessageBody: 'x', MessageGroupId: 'g' })));`, { scenario: QUEUES });
    const lines = res.stdout.trim().split('\n');
    expect(lines[0]).toMatch(/^Error \| \(practice account\) MessageBody must be text.*JSON\.stringify/);
    expect(lines[1]).toBe('InvalidParameterValue | The minimum message size is 1 byte (1 character). | 400');
    expect(lines[2]).toBe('InvalidParameterValue | One or more parameters are invalid. Reason: Message must be shorter than 1048576 bytes. | 400');
    expect(lines[3]).toMatch(/^InvalidMessageContents \|/);
    expect(lines[4]).toMatch(/MessageId/);
    expect(lines[5]).toMatch(/\(practice account\).*standard queues only/);
  });

  it('checks batches: 1 to 10 entries, distinct valid Ids, 1 MiB in all, and reports failed entries', async () => {
    const res = await run(`${HEAD}
const entries = (n, size = 1) => Array.from({ length: n }, (_, i) => ({ Id: 'e' + i, MessageBody: 'x'.repeat(size) }));
await tryIt(() => sqs.send(new SendMessageBatchCommand({ QueueUrl: url, Entries: [] })));
await tryIt(() => sqs.send(new SendMessageBatchCommand({ QueueUrl: url, Entries: entries(11) })));
await tryIt(() => sqs.send(new SendMessageBatchCommand({ QueueUrl: url, Entries: [{ Id: 'a', MessageBody: 'x' }, { Id: 'a', MessageBody: 'y' }] })));
await tryIt(() => sqs.send(new SendMessageBatchCommand({ QueueUrl: url, Entries: [{ Id: 'has space', MessageBody: 'x' }] })));
await tryIt(() => sqs.send(new SendMessageBatchCommand({ QueueUrl: url, Entries: entries(2, 600000) })));
const out = await sqs.send(new SendMessageBatchCommand({ QueueUrl: url, Entries: [{ Id: 'ok', MessageBody: 'fine' }, { Id: 'bad', MessageBody: 'POISON' }] }));
console.log(out.Successful.map((s) => s.Id).join(), JSON.stringify(out.Failed));`, {
      scenario: { aws: { sqs: { 'study-events': { sendFaults: [{ match: 'POISON', code: 'InternalError', message: 'try again' }] } } } },
    });
    const lines = res.stdout.trim().split('\n');
    expect(lines[0]).toMatch(/^EmptyBatchRequest \|/);
    expect(lines[1]).toBe('TooManyEntriesInBatchRequest | Maximum number of entries per request are 10. You have sent 11. | 400');
    expect(lines[2]).toMatch(/^BatchEntryIdsNotDistinct \|/);
    expect(lines[3]).toMatch(/^InvalidBatchEntryId \|/);
    expect(lines[4]).toMatch(/^BatchRequestTooLong \|/);
    expect(lines[5]).toBe('ok [{"Id":"bad","SenderFault":false,"Code":"InternalError","Message":"try again"}]');
    expect(res.aws.sqs['study-events'].sent).toBe(1);
  });

  it('modeled errors are classes, so instanceof works', async () => {
    const res = await run(`import { SQSClient, SendMessageCommand, QueueDoesNotExist, SQSServiceException } from '@aws-sdk/client-sqs';
try { await new SQSClient({}).send(new SendMessageCommand({ QueueUrl: 'x', MessageBody: 'y' })); } catch (e) { console.log(e instanceof QueueDoesNotExist, e instanceof SQSServiceException, e.$fault); }`);
    expect(res.stdout).toBe('true true client\n');
  });

  it('rejects a receipt handle that is not one, and lets a stale one through', async () => {
    const res = await run(`${HEAD}
await tryIt(() => sqs.send(new DeleteMessageCommand({ QueueUrl: url, ReceiptHandle: 'made-up' })));
await tryIt(() => sqs.send(new ReceiveMessageCommand({ QueueUrl: url, MaxNumberOfMessages: 11 })));`, { scenario: QUEUES });
    const lines = res.stdout.trim().split('\n');
    expect(lines[0]).toBe('ReceiptHandleIsInvalid | The input receipt handle "made-up" is not a valid receipt handle. | 400');
    expect(lines[1]).toBe('InvalidParameterValue | Value 11 for parameter MaxNumberOfMessages is invalid. Reason: Must be between 1 and 10, if provided. | 400');
  });

  it('typings: a body must be a string, and the commands are typed', async () => {
    const res = await run(`import { SQSClient, SendMessageCommand } from '@aws-sdk/client-sqs';
const sqs = new SQSClient({});
await sqs.send(new SendMessageCommand({ QueueUrl: 'x', MessageBody: { a: 1 } }));`, { path: 'index.ts' });
    expect(res.diagnostics.map((d) => d.code)).toContain(2322);
  });
});

describe('a queue as a Lambda event source (invoke.sqs)', () => {
  const HANDLER = `export const handler = async (event) => {
  const batchItemFailures = [];
  for (const record of event.Records) {
    if (record.body.includes('bad')) batchItemFailures.push({ itemIdentifier: record.messageId });
    else console.log('done', record.body, record.eventSource, record.attributes.ApproximateReceiveCount);
  }
  return { batchItemFailures };
};`;
  const SCENARIO = { aws: { sqs: { jobs: { visibilityTimeout: 30, messages: ['one', 'bad two', 'three'], redrive: { dlq: 'jobs-dlq', maxReceiveCount: 2 } }, 'jobs-dlq': {} } } };

  it('takes a batch, invokes, keeps only batchItemFailures, and moves a message to the DLQ after maxReceiveCount', async () => {
    await r.reset({ scenario: SCENARIO });
    const prepared = await prepareFiles({ 'index.mjs': HANDLER });
    const press = () => r.run({ path: 'index.mjs', files: prepared.files, invoke: { sqs: { queue: 'jobs', batchSize: 10, reportBatchItemFailures: true } } });
    const first = await press();
    expect(first.invoke.sqs).toMatchObject({ batch: 3, outcome: 'partial', bodies: ['one', 'bad two', 'three'] });
    expect(first.invoke.sqs.returned).toHaveLength(1);
    expect(first.stdout).toContain('done one aws:sqs 1');
    expect(first.transcript.map((c) => c.text).join('')).toContain('The 1 in batchItemFailures stays on the queue, visible again after the queue\'s visibility timeout (30 seconds).');
    expect(first.aws.sqs.jobs).toMatchObject({ deleted: 2, inflight: 1 });
    const second = await press();
    expect(second.invoke.sqs).toMatchObject({ batch: 1, outcome: 'partial', bodies: ['bad two'] });
    expect(second.invoke.sqs.waited).toBeGreaterThanOrEqual(30);
    const third = await press();
    expect(third.invoke).toMatchObject({ skipped: true });
    expect(third.invoke.sqs.deadLettered).toHaveLength(1);
    expect(third.aws.sqs['jobs-dlq'].messages.map((m) => m.body)).toEqual(['bad two']);
    expect(third.aws.sqs.jobs.deadLettered).toBe(1);
  });

  it('an error, or a response Lambda cannot read, keeps the whole batch', async () => {
    for (const [code, outcome] of [
      ['export const handler = async () => { throw new Error("boom"); };', 'failure'],
      ['export const handler = async (e) => ({ batchItemFailures: [{ itemIdentifier: "" }] });', 'invalid'],
      ['export const handler = async (e) => ({ batchItemFailures: [{ id: e.Records[0].messageId }] });', 'invalid'],
      ['export const handler = async (e) => ({ batchItemFailures: [{ itemIdentifier: e.Records[0].receiptHandle }] });', 'invalid'],
      ['export const handler = async (e) => ({ batchItemFailures: [] });', 'success'],
      ['export const handler = async (e) => {};', 'success'],
    ]) {
      await r.reset({ scenario: SCENARIO });
      const prepared = await prepareFiles({ 'index.mjs': code });
      const res = await r.run({ path: 'index.mjs', files: prepared.files, invoke: { sqs: { queue: 'jobs', reportBatchItemFailures: true } } });
      expect(res.invoke.sqs.outcome, code).toBe(outcome);
      expect(res.aws.sqs.jobs.deleted, code).toBe(outcome === 'success' ? 3 : 0);
    }
  });

  it('without reportBatchItemFailures, a batchItemFailures list counts for nothing', async () => {
    await r.reset({ scenario: SCENARIO });
    const prepared = await prepareFiles({ 'index.mjs': HANDLER });
    const res = await r.run({ path: 'index.mjs', files: prepared.files, invoke: { sqs: { queue: 'jobs', reportBatchItemFailures: false } } });
    expect(res.invoke.sqs.outcome).toBe('success');
    expect(res.aws.sqs.jobs.deleted).toBe(3);
  });

  it('probes: sqsEvent, sqsDrain, checkpoint and restore', async () => {
    const res = await run(HANDLER, {
      scenario: SCENARIO,
      probe: `const sample = practice.sqsEvent(['a', { type: 'x' }]);
const saved = practice.checkpoint();
practice.restore();
const rounds = await practice.sqsDrain('jobs', mod.handler, { reportBatchItemFailures: true });
const after = practice.aws().sqs;
practice.restore(saved);
return { sample, rounds: rounds.map((r) => r.outcome), dlq: after['jobs-dlq'].messages.length, back: practice.aws().sqs.jobs.visible };`,
    });
    const p = res.probe.value;
    expect(p.sample.Records.map((x) => x.body)).toEqual(['a', '{"type":"x"}']);
    expect(p.sample.Records[0]).toMatchObject({ eventSource: 'aws:sqs', eventSourceARN: 'arn:aws:sqs:us-east-1:111122223333:practice-queue', awsRegion: 'us-east-1' });
    expect(p.rounds).toEqual(['partial', 'partial']);
    expect(p.dlq).toBe(1);
    expect(p.back).toBe(3);
  });

  it('types SQSHandler, SQSEvent and SQSBatchResponse like @types/aws-lambda', async () => {
    const good = await run(`import type { SQSHandler, SQSBatchItemFailure } from 'aws-lambda';
export const handler: SQSHandler = async (event) => {
  const batchItemFailures: SQSBatchItemFailure[] = [];
  for (const r of event.Records) if (!r.body) batchItemFailures.push({ itemIdentifier: r.messageId });
  return { batchItemFailures };
};`, { path: 'index.ts' });
    expect(good.diagnostics).toEqual([]);
    const bad = await run(`import type { SQSHandler } from 'aws-lambda';
export const handler: SQSHandler = async (event) => ({ batchItemFailures: event.Records.map((r) => r.messageId) });`, { path: 'index.ts' });
    expect(bad.diagnostics.length).toBeGreaterThan(0);
  });
});

describe('pretend CDK: aws-sqs and aws-lambda-event-sources', () => {
  const STACK = (extra = '') => `import { App, Stack, Duration } from 'aws-cdk-lib';
import * as sqs from 'aws-cdk-lib/aws-sqs';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import { SqsEventSource } from 'aws-cdk-lib/aws-lambda-event-sources';

const app = new App();
const stack = new Stack(app, 'Events');
const dlq = new sqs.Queue(stack, 'Dead', { retentionPeriod: Duration.days(14) });
const queue = new sqs.Queue(stack, 'Jobs', { visibilityTimeout: Duration.seconds(180), deadLetterQueue: { queue: dlq, maxReceiveCount: 5 } });
const code = lambda.Code.fromInline('export const handler = async () => {};');
const consumer = new lambda.Function(stack, 'Consumer', { runtime: lambda.Runtime.NODEJS_24_X, handler: 'index.handler', code, timeout: Duration.seconds(30) });
const producer = new lambda.Function(stack, 'Producer', { runtime: lambda.Runtime.NODEJS_24_X, handler: 'index.handler', code, environment: { QUEUE_URL: queue.queueUrl } });
${extra}
app.synth();`;

  it('writes the queues, the redrive policy, the event source mapping and the grants', async () => {
    const res = await run(STACK(`consumer.addEventSource(new SqsEventSource(queue, { batchSize: 10, reportBatchItemFailures: true, maxConcurrency: 5 }));
queue.grantSendMessages(producer);`), { path: 'index.ts' });
    expect(res.diagnostics).toEqual([]);
    expect(res.error).toBeNull();
    const t = res.cdk.stacks.Events.Resources;
    const id = (type, pred = () => true) => Object.keys(t).find((k) => t[k].Type === type && pred(t[k]));
    const dlqId = id('AWS::SQS::Queue', (x) => x.Properties?.MessageRetentionPeriod);
    const jobsId = id('AWS::SQS::Queue', (x) => x.Properties?.RedrivePolicy);
    expect(dlqId).toMatch(/^Dead[0-9A-F]{8}$/);
    expect(t[dlqId]).toEqual({ Type: 'AWS::SQS::Queue', Properties: { MessageRetentionPeriod: 1209600 }, UpdateReplacePolicy: 'Delete', DeletionPolicy: 'Delete' });
    expect(t[jobsId].Properties).toEqual({ RedrivePolicy: { deadLetterTargetArn: { 'Fn::GetAtt': [dlqId, 'Arn'] }, maxReceiveCount: 5 }, VisibilityTimeout: 180 });
    const mappingId = id('AWS::Lambda::EventSourceMapping');
    expect(mappingId).toMatch(/^ConsumerSqsEventSourceEventsJobs[0-9A-F]{8}[0-9A-F]{8}$/);
    const consumerId = id('AWS::Lambda::Function', (x) => x.Properties.Timeout === 30);
    expect(t[mappingId].Properties).toEqual({
      BatchSize: 10, EventSourceArn: { 'Fn::GetAtt': [jobsId, 'Arn'] }, FunctionName: { Ref: consumerId },
      FunctionResponseTypes: ['ReportBatchItemFailures'], ScalingConfig: { MaximumConcurrency: 5 },
    });
    const policies = Object.values(t).filter((x) => x.Type === 'AWS::IAM::Policy').map((x) => x.Properties.PolicyDocument.Statement);
    expect(policies).toContainEqual([{ Action: ['sqs:ReceiveMessage', 'sqs:ChangeMessageVisibility', 'sqs:GetQueueUrl', 'sqs:DeleteMessage', 'sqs:GetQueueAttributes'], Effect: 'Allow', Resource: { 'Fn::GetAtt': [jobsId, 'Arn'] } }]);
    expect(policies).toContainEqual([{ Action: ['sqs:SendMessage', 'sqs:GetQueueAttributes', 'sqs:GetQueueUrl'], Effect: 'Allow', Resource: { 'Fn::GetAtt': [jobsId, 'Arn'] } }]);
    const producerFn = Object.values(t).find((x) => x.Type === 'AWS::Lambda::Function' && x.Properties.Environment);
    expect(producerFn.Properties.Environment.Variables).toEqual({ QUEUE_URL: { Ref: jobsId } });
  });

  it('a queue with no settings has no Properties, and is deleted with the stack', async () => {
    const res = await run(`import { App, Stack } from 'aws-cdk-lib';
import { Queue } from 'aws-cdk-lib/aws-sqs';
const app = new App(); new Queue(new Stack(app, 'S'), 'Q'); app.synth();`);
    expect(Object.values(res.cdk.stacks.S.Resources)).toEqual([{ Type: 'AWS::SQS::Queue', UpdateReplacePolicy: 'Delete', DeletionPolicy: 'Delete' }]);
  });

  it('refuses settings out of range, as aws-cdk-lib does', async () => {
    for (const [extra, message] of [
      ["new sqs.Queue(stack, 'Q2', { visibilityTimeout: Duration.hours(13) });", 'visibilityTimeout must be between 0 and 43200'],
      ["new sqs.Queue(stack, 'Q2', { retentionPeriod: Duration.days(15) });", 'retentionPeriod must be between 60 and 1209600'],
      ['new SqsEventSource(queue, { batchSize: 20 });', 'Maximum batch size must be between 1 and 10 inclusive (given 20) when batching window is not specified.'],
      ['new SqsEventSource(queue, { maxConcurrency: 1 });', 'maxConcurrency must be between 2 and 1000'],
    ]) {
      const res = await run(STACK(extra), { path: 'index.ts' });
      expect(res.error?.message, extra).toContain(message);
    }
  });

  it('assertions read the new resources', async () => {
    const res = await run(STACK(`consumer.addEventSource(new SqsEventSource(queue, { reportBatchItemFailures: true }));
const { Template, Match } = await import('aws-cdk-lib/assertions');
const template = Template.fromStack(stack);
template.resourceCountIs('AWS::SQS::Queue', 2);
template.hasResourceProperties('AWS::SQS::Queue', { RedrivePolicy: { maxReceiveCount: 5 } });
template.hasResourceProperties('AWS::Lambda::EventSourceMapping', { FunctionResponseTypes: ['ReportBatchItemFailures'], BatchSize: Match.absent() });
console.log('ok');`));
    expect(res.error).toBeNull();
    expect(res.stdout).toContain('ok');
  });
});
