// The server-side JavaScript runner and the pretend AWS SDK behave like
// Node.js and the real SDK v3 they stand in for.
import { describe, it, expect, beforeAll } from 'vitest';
import { nodeRunner, prepareFiles } from './nodeJs';
import { MiniBuffer } from './runner';

let r;
beforeAll(() => { r = nodeRunner(); });

const run = async (code, { scenario = {}, path = 'index.mjs', invoke, probe, extra = {} } = {}) => {
  await r.reset({ scenario });
  const prepared = await prepareFiles({ [path]: code, ...extra });
  return { ...(await r.run({ path, files: prepared.files, lineMaps: prepared.lineMaps, invoke, probe })), diagnostics: prepared.diagnostics };
};

describe('running modules', () => {
  it('prints like Node, imports other files, and waits for timers', async () => {
    const res = await run(`import { double } from './math.mjs';
console.log('hi', double(21), { a: [1, 'x'] });
setTimeout(() => console.error('later'), 30);`, { extra: { 'math.mjs': 'export const double = (n) => n * 2;' } });
    expect(res.error).toBeNull();
    expect(res.stdout).toBe("hi 42 { a: [ 1, 'x' ] }\n");
    expect(res.stderr).toBe('later\n');
  });

  it('names the learner file and line in errors, with a tip', async () => {
    const res = await run('const card = undefined;\n\nconsole.log(card.front);');
    expect(res.error).toMatchObject({ type: 'TypeError', line: 3, file: 'index.mjs' });
    expect(res.stderr).toContain('index.mjs:3');
    expect(res.transcript.some((c) => c.stream === 'tip')).toBe(true);
  });

  it('explains packages it does not have', async () => {
    const res = await run("import axios from 'axios';");
    expect(res.error.message).toContain("Cannot find package 'axios'");
  });

  it('gives process.env from the scenario and a pretend fetch', async () => {
    const res = await run(`const r = await fetch('https://status.example.com/api.json');
console.log(process.env.TABLE, r.status, (await r.json()).ok);
try { await fetch('https://nowhere.example.org'); } catch (e) { console.log(e.name, e.message); }
try { await fetch('https://slow.example.com', { signal: AbortSignal.timeout(50) }); } catch (e) { console.log(e.name); }`, {
      scenario: { env: { TABLE: 'Progress' }, web: { 'https://status.example.com/api.json': { json: { ok: true } }, 'https://slow.example.com': { hang: true } } },
    });
    expect(res.stdout).toBe('Progress 200 true\nTypeError Failed to fetch\nTimeoutError\n');
    expect(res.web.log).toHaveLength(3);
  });

  it('reports a Node.js 24 version, as the console label says', async () => {
    const res = await run('console.log(process.version, process.versions.node);');
    expect(res.stdout).toMatch(/^v24\.\d+\.\d+ 24\.\d+\.\d+\n$/);
  });
});

describe('Buffer in the browser worker', () => {
  it('reads and writes base64 and base64url the way Node.js does', () => {
    const texts = ['{"userId":"ana","sk":"SESSION#2026-11-30T08:15:00.000Z"}', 'ü?>~', '', 'a', 'ab'];
    for (const t of texts) {
      for (const enc of ['base64', 'base64url']) {
        const encoded = Buffer.from(t).toString(enc);
        expect(MiniBuffer.from(t).toString(enc)).toBe(encoded);
        expect(MiniBuffer.from(encoded, enc).toString('utf8')).toBe(t);
      }
      // each form reads the other's alphabet
      expect(MiniBuffer.from(Buffer.from(t).toString('base64'), 'base64url').toString()).toBe(t);
      expect(MiniBuffer.from(Buffer.from(t).toString('base64url'), 'base64').toString()).toBe(t);
    }
    for (const junk of ['%%%', 'abc', 'a', '!!e30', 'e30=garbage==']) {
      expect([...MiniBuffer.from(junk, 'base64url')]).toEqual([...Buffer.from(junk, 'base64url')]);
    }
  });
});

describe('Lambda invocations', () => {
  it('calls the exported handler with the event and prints the response', async () => {
    const res = await run(`export const handler = async (event, context) => {
  console.log('path', event.rawPath, context.getRemainingTimeInMillis() > 0);
  return { statusCode: 200, body: JSON.stringify({ hello: event.queryStringParameters.name }) };
};`, { invoke: { event: { rawPath: '/hello', queryStringParameters: { name: 'Dana' } }, timeout: 10 } });
    expect(res.invoke.response).toEqual({ statusCode: 200, body: '{"hello":"Dana"}' });
    expect(res.transcript[0].text).toMatch(/^START RequestId/);
    expect(res.stdout).toBe('path /hello true\n');
  });

  it('reports a missing handler and a timeout the way Lambda does', async () => {
    let res = await run('export const handlr = async () => 1;', { invoke: { event: {} } });
    expect(res.invoke.error.type).toBe('Runtime.HandlerNotFound');
    res = await run('export const handler = () => new Promise(() => {});', { invoke: { event: {}, timeout: 0.2 } });
    expect(res.invoke.error.type).toBe('Sandbox.Timedout');
  });

  it('builds API Gateway events with the fields the real aws-lambda types require', async () => {
    const res = await run('export const noop = 1;', { probe: 'return practice.apiEvent({ method: "GET", path: "/x", claims: { sub: "u1" } }).requestContext;' });
    expect(res.probe.value).toMatchObject({ apiId: 'abc123', domainName: 'abc123.execute-api.us-east-1.amazonaws.com', domainPrefix: 'abc123', stage: '$default' });
    expect(res.probe.value.authorizer.jwt).toMatchObject({ claims: { sub: 'u1' }, scopes: null });
    // @types/aws-lambda makes domainPrefix a required field of the request context: so do the practice typings
    const typed = await run(`import type { APIGatewayProxyEventV2 } from 'aws-lambda';
const context: APIGatewayProxyEventV2['requestContext'] = {
  accountId: '111122223333', apiId: 'abc123', domainName: 'abc123.execute-api.us-east-1.amazonaws.com',
  http: { method: 'GET', path: '/', protocol: 'HTTP/1.1', sourceIp: '203.0.113.20', userAgent: 'test' },
  requestId: 'id', routeKey: 'GET /', stage: '$default', time: 'now', timeEpoch: 0,
};
console.log(context.apiId);`, { path: 'app.ts' });
    expect(typed.diagnostics.map((d) => d.code)).toEqual([2741]); // Property 'domainPrefix' is missing
    expect(typed.diagnostics[0].message).toMatch(/domainPrefix/);
  });

  it('runs a probe with the module and a practice helper', async () => {
    const res = await run('export const add = (a, b) => a + b;', { probe: 'return [mod.add(2, 3), practice.apiEvent({ method: "POST", path: "/x", body: { a: 1 } }).requestContext.http.method];' });
    expect(res.probe).toEqual({ value: [5, 'POST'] });
  });
});

const TABLES = {
  aws: {
    dynamodb: { Progress: { key: ['userId', 'deck'], items: [{ userId: 'u1', deck: 'storage', score: 3 }] } },
    s3: { assets: Object.fromEntries(Array.from({ length: 1205 }, (_, n) => [`img/${String(n).padStart(4, '0')}.png`, 'x'])) },
    ses: { verified: ['team@example.com'] },
    cloudfront: { distributions: ['E2EXAMPLE'] },
  },
};

describe('pretend AWS SDK v3', () => {
  it('gives back the earlier invalidation for a CallerReference used again, as CloudFront does', async () => {
    const res = await run(`import { CloudFrontClient, CreateInvalidationCommand } from '@aws-sdk/client-cloudfront';
const cf = new CloudFrontClient({});
const batch = (ref, paths) => new CreateInvalidationCommand({ DistributionId: 'E2EXAMPLE', InvalidationBatch: { CallerReference: ref, Paths: { Quantity: paths.length, Items: paths } } });
const a = await cf.send(batch('deploy', ['/*']));
const b = await cf.send(batch('deploy', ['/*']));
try { await cf.send(batch('deploy', ['/index.html'])); } catch (e) { console.log(e.name, e.$metadata.httpStatusCode); }
console.log(a.Invalidation.Id === b.Invalidation.Id);`, { scenario: TABLES });
    expect(res.stdout).toBe('InvalidationBatchAlreadyExists 409\ntrue\n');
    expect(res.aws.cloudfront.E2EXAMPLE.invalidations).toHaveLength(1);
  });

  it('notes when each call started and ended, so a probe can tell one after another from all at once', async () => {
    const res = await run(`import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
const s3 = new S3Client({});
await s3.send(new PutObjectCommand({ Bucket: 'assets', Key: 'a', Body: 'a' }));
await Promise.all(['b', 'c'].map((Key) => s3.send(new PutObjectCommand({ Bucket: 'assets', Key, Body: Key }))));`, {
      scenario: TABLES,
      probe: 'return practice.state.calls.map((c) => [c.input.Key, c.started, c.ended]);',
    });
    const [a, b, c] = res.probe.value;
    expect(a[2]).toBeLessThan(b[1]);
    expect(c[1]).toBeLessThan(b[2]);
    // Not in the snapshot
    expect(Object.keys(res.aws.calls[0])).toEqual(['service', 'command', 'region', 'input']);
  });

  it('keeps an object\'s Cache-Control, as S3 does, and shows it in the snapshot', async () => {
    const res = await run(`import { S3Client, PutObjectCommand, HeadObjectCommand, GetObjectCommand, CopyObjectCommand } from '@aws-sdk/client-s3';
const s3 = new S3Client({});
await s3.send(new PutObjectCommand({ Bucket: 'assets', Key: 'index.html', Body: '<p>hi</p>', ContentType: 'text/html', CacheControl: 'no-cache' }));
await s3.send(new PutObjectCommand({ Bucket: 'assets', Key: 'plain.txt', Body: 'x' }));
const head = await s3.send(new HeadObjectCommand({ Bucket: 'assets', Key: 'index.html' }));
const got = await s3.send(new GetObjectCommand({ Bucket: 'assets', Key: 'index.html' }));
const plain = await s3.send(new HeadObjectCommand({ Bucket: 'assets', Key: 'plain.txt' }));
await s3.send(new CopyObjectCommand({ Bucket: 'assets', Key: 'kept.html', CopySource: 'assets/index.html' }));
await s3.send(new CopyObjectCommand({ Bucket: 'assets', Key: 'new.html', CopySource: 'assets/index.html', MetadataDirective: 'REPLACE', CacheControl: 'max-age=60' }));
console.log(head.CacheControl, got.CacheControl, 'CacheControl' in plain);`, { scenario: { aws: { s3: { assets: { 'old.js': { body: 'x', contentType: 'text/javascript', cacheControl: 'max-age=31536000' } } } } } });
    expect(res.stdout).toBe('no-cache no-cache false\n');
    const objects = res.aws.s3.assets;
    expect(objects['index.html']).toMatchObject({ contentType: 'text/html', cacheControl: 'no-cache' });
    expect(objects['plain.txt'].cacheControl).toBeUndefined();
    expect(objects['kept.html'].cacheControl).toBe('no-cache');
    expect(objects['new.html'].cacheControl).toBe('max-age=60');
    expect(objects['old.js'].cacheControl).toBe('max-age=31536000');
    expect(res.aws.calls.find((c) => c.command === 'PutObjectCommand').input).toMatchObject({ Key: 'index.html', CacheControl: 'no-cache' });
  });

  it('stores and reads items with the document client, with conditions and updates', async () => {
    const res = await run(`import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, GetCommand, QueryCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
const db = DynamoDBDocumentClient.from(new DynamoDBClient({}));
await db.send(new PutCommand({ TableName: 'Progress', Item: { userId: 'u1', deck: 'compute', score: 1.5 } }));
try {
  await db.send(new PutCommand({ TableName: 'Progress', Item: { userId: 'u1', deck: 'storage', score: 0 }, ConditionExpression: 'attribute_not_exists(userId)' }));
} catch (e) { console.log(e.name, e.$metadata.httpStatusCode); }
const up = await db.send(new UpdateCommand({ TableName: 'Progress', Key: { userId: 'u1', deck: 'storage' }, UpdateExpression: 'SET score = score + :one, #s = :s', ExpressionAttributeNames: { '#s': 'seen' }, ExpressionAttributeValues: { ':one': 1, ':s': true }, ReturnValues: 'ALL_NEW' }));
console.log(up.Attributes.score, up.Attributes.seen);
const q = await db.send(new QueryCommand({ TableName: 'Progress', KeyConditionExpression: 'userId = :u AND begins_with(deck, :d)', ExpressionAttributeValues: { ':u': 'u1', ':d': 'st' } }));
console.log(q.Count, (await db.send(new GetCommand({ TableName: 'Progress', Key: { userId: 'zz', deck: 'x' } }))).Item);
try { await db.send(new PutCommand({ TableName: 'Nope', Item: { userId: 'a', deck: 'b' } })); } catch (e) { console.log(e.name); }
try { await new DynamoDBClient({}).send(new PutCommand({ TableName: 'Progress', Item: {} })); } catch (e) { console.log(e.constructor.name); }`, { scenario: TABLES });
    expect(res.error).toBeNull();
    expect(res.stdout).toBe('ConditionalCheckFailedException 400\n4 true\n1 undefined\nResourceNotFoundException\nTypeError\n');
    expect(res.aws.dynamodb.Progress).toHaveLength(2);
  });

  it('lists S3 in pages of 1000, and the paginator follows them', async () => {
    const res = await run(`import { S3Client, ListObjectsV2Command, GetObjectCommand, paginateListObjectsV2, NoSuchKey } from '@aws-sdk/client-s3';
const s3 = new S3Client({});
const first = await s3.send(new ListObjectsV2Command({ Bucket: 'assets' }));
let n = 0;
for await (const page of paginateListObjectsV2({ client: s3 }, { Bucket: 'assets' })) n += page.Contents?.length ?? 0;
console.log(first.Contents.length, first.IsTruncated, n);
const obj = await s3.send(new GetObjectCommand({ Bucket: 'assets', Key: 'img/0001.png' }));
console.log(await obj.Body.transformToString());
try { await s3.send(new GetObjectCommand({ Bucket: 'assets', Key: 'nope' })); } catch (e) { console.log(e instanceof NoSuchKey, e.name); }`, { scenario: TABLES });
    expect(res.stdout).toBe('1000 true 1205\nx\ntrue NoSuchKey\n');
  });

  it('sends email only from verified addresses (the SES sandbox)', async () => {
    const res = await run(`import { SESv2Client, SendEmailCommand } from '@aws-sdk/client-sesv2';
const ses = new SESv2Client({});
const mail = (from, to) => new SendEmailCommand({ FromEmailAddress: from, Destination: { ToAddresses: [to] }, Content: { Simple: { Subject: { Data: 'Hi' }, Body: { Text: { Data: 'Hello' } } } } });
await ses.send(mail('team@example.com', 'team@example.com'));
try { await ses.send(mail('me@gmail.com', 'team@example.com')); } catch (e) { console.log(e.name, e.message.includes('me@gmail.com')); }`, { scenario: TABLES });
    expect(res.stdout).toBe('MessageRejected true\n');
    expect(res.aws.ses.sent).toHaveLength(1);
  });

  it('creates CloudFront invalidations and checks quantities', async () => {
    const res = await run(`import { CloudFrontClient, CreateInvalidationCommand } from '@aws-sdk/client-cloudfront';
const cf = new CloudFrontClient({});
const out = await cf.send(new CreateInvalidationCommand({ DistributionId: 'E2EXAMPLE', InvalidationBatch: { CallerReference: 'x', Paths: { Quantity: 1, Items: ['/*'] } } }));
console.log(out.Invalidation.Status, out.$metadata.httpStatusCode);
try { await cf.send(new CreateInvalidationCommand({ DistributionId: 'E2EXAMPLE', InvalidationBatch: { CallerReference: 'y', Paths: { Quantity: 2, Items: ['/*'] } } })); } catch (e) { console.log(e.name); }`, { scenario: TABLES });
    expect(res.stdout).toBe('InProgress 201\nInconsistentQuantities\n');
  });
});

// A table with a sort key and a global secondary index, for Query and Scan
const SESSIONS = {
  aws: {
    dynamodb: {
      Study: {
        key: ['userId', 'sk'],
        indexes: { ByDeck: { key: ['deckId', 'studiedAt'], projection: 'KEYS_ONLY' } },
        items: [
          { userId: 'ana', sk: 'PROGRESS#aws-basics', deckId: 'aws-basics', index: 3 },
          ...Array.from({ length: 12 }, (_, n) => ({
            userId: 'ana', sk: `SESSION#2026-11-${String(n + 1).padStart(2, '0')}`, studiedAt: `2026-11-${String(n + 1).padStart(2, '0')}`,
            deckId: n % 3 ? 'aws-basics' : 'exam-traps', minutes: 10 + n,
          })),
          { userId: 'ana', sk: 'SETTINGS', dailyGoal: 20 },
          { userId: 'ben', sk: 'SESSION#2026-11-05', studiedAt: '2026-11-05', deckId: 'aws-basics', minutes: 30 },
        ],
      },
    },
  },
};
const DOC = `import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, QueryCommand, ScanCommand, paginateQuery } from '@aws-sdk/lib-dynamodb';
const db = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const tryIt = async (input, C = QueryCommand) => { try { const o = await db.send(new C({ TableName: 'Study', ...input })); return o; } catch (e) { console.log(e.name + ': ' + e.message); return null; } };
`;

describe('DynamoDB Query and Scan', () => {
  it('reads one partition in sort key order, a page at a time, and records what each read cost', async () => {
    const res = await run(`${DOC}
const newest = { KeyConditionExpression: 'userId = :u AND begins_with(sk, :s)', ExpressionAttributeValues: { ':u': 'ana', ':s': 'SESSION#' }, ScanIndexForward: false, Limit: 5 };
const p1 = await db.send(new QueryCommand({ TableName: 'Study', ...newest }));
console.log(p1.Items.map((i) => i.studiedAt.slice(8)).join(','), p1.Count, p1.ScannedCount, JSON.stringify(p1.LastEvaluatedKey));
const p2 = await db.send(new QueryCommand({ TableName: 'Study', ...newest, ExclusiveStartKey: p1.LastEvaluatedKey }));
console.log(p2.Items.map((i) => i.studiedAt.slice(8)).join(','));
const range = await db.send(new QueryCommand({ TableName: 'Study', KeyConditionExpression: 'userId = :u AND sk BETWEEN :a AND :b', ExpressionAttributeValues: { ':u': 'ana', ':a': 'SESSION#2026-11-03', ':b': 'SESSION#2026-11-05' } }));
console.log(range.Count, 'LastEvaluatedKey' in range);
const all = await db.send(new QueryCommand({ TableName: 'Study', KeyConditionExpression: 'userId = :u', ExpressionAttributeValues: { ':u': 'ana' }, ScanIndexForward: false, Limit: 1 }));
console.log(all.Items[0].sk);`, { scenario: SESSIONS });
    expect(res.error).toBeNull();
    expect(res.stdout).toBe('12,11,10,09,08 5 5 {"userId":"ana","sk":"SESSION#2026-11-08"}\n07,06,05,04,03\n3 false\nSETTINGS\n');
    const reads = res.aws.calls.map((c) => c.read);
    expect(reads[0]).toMatchObject({ scanned: 5, count: 5, capacity: 0.5 });
    expect(reads[2]).toMatchObject({ scanned: 3, count: 3 });
  });

  it('filters after it reads: Limit counts items read, and the cost is the same', async () => {
    const res = await run(`${DOC}
const q = await db.send(new QueryCommand({ TableName: 'Study', KeyConditionExpression: 'userId = :u AND begins_with(sk, :s)', FilterExpression: 'deckId = :d', ExpressionAttributeValues: { ':u': 'ana', ':s': 'SESSION#', ':d': 'exam-traps' }, Limit: 6 }));
console.log(q.Count, q.ScannedCount, q.LastEvaluatedKey.sk);
const s = await db.send(new ScanCommand({ TableName: 'Study', FilterExpression: 'userId = :u AND deckId = :d', ExpressionAttributeValues: { ':u': 'ben', ':d': 'aws-basics' }, ReturnConsumedCapacity: 'TOTAL' }));
console.log(s.Count, s.ScannedCount, JSON.stringify(s.ConsumedCapacity), 'LastEvaluatedKey' in s);
const few = await db.send(new ScanCommand({ TableName: 'Study', Limit: 4, FilterExpression: 'userId = :u', ExpressionAttributeValues: { ':u': 'ben' } }));
console.log(few.Count, few.ScannedCount, !!few.LastEvaluatedKey);`, { scenario: SESSIONS });
    expect(res.error).toBeNull();
    expect(res.stdout).toBe('2 6 SESSION#2026-11-06\n1 15 {"TableName":"Study","CapacityUnits":0.5} false\n0 4 true\n');
    expect(res.aws.calls[1].read).toMatchObject({ scanned: 15, count: 1 });
  });

  it('refuses key conditions DynamoDB refuses, with its words', async () => {
    const res = await run(`${DOC}
const v = (o) => ({ ':u': 'ana', ':s': 'SESSION#', ':d': 'aws-basics', ...o });
await tryIt({ KeyConditionExpression: 'deckId = :d', ExpressionAttributeValues: v() });
await tryIt({ KeyConditionExpression: 'begins_with(sk, :s)', ExpressionAttributeValues: v() });
await tryIt({ KeyConditionExpression: 'begins_with(userId, :u)', ExpressionAttributeValues: v() });
await tryIt({ KeyConditionExpression: 'userId = :u OR sk = :s', ExpressionAttributeValues: v() });
await tryIt({ KeyConditionExpression: 'userId = :u AND deckId = :d', ExpressionAttributeValues: v() });
await tryIt({ KeyConditionExpression: 'userId = :u AND sk > :s AND sk < :d', ExpressionAttributeValues: v() });
await tryIt({ KeyConditionExpression: 'userId = :u', FilterExpression: 'begins_with(sk, :s)', ExpressionAttributeValues: v() });
await tryIt({ KeyConditionExpression: 'userId = :u AND begins_with(sk, :s)', ExpressionAttributeValues: v(), ExclusiveStartKey: { userId: 'ben', sk: 'SESSION#2026-11-05' } });
await tryIt({ KeyConditionExpression: 'userId = :u AND begins_with(sk, :s)', ExpressionAttributeValues: v(), ExclusiveStartKey: { userId: 'ana', sk: 'PROGRESS#aws-basics' } });
await tryIt({ KeyConditionExpression: 'userId = :u', ExpressionAttributeValues: v(), ExclusiveStartKey: { userId: 'ana' } });
await tryIt({ KeyConditionExpression: 'userId = :u', ExpressionAttributeValues: v(), Limit: 0 });`, { scenario: SESSIONS });
    expect(res.stdout.split('\n').filter(Boolean)).toEqual([
      'ValidationException: Query condition missed key schema element: userId',
      'ValidationException: Query condition missed key schema element: userId',
      'ValidationException: Query key condition not supported',
      'ValidationException: Invalid KeyConditionExpression: Invalid operator used in KeyConditionExpression',
      'ValidationException: Query condition missed key schema element: sk',
      'ValidationException: Invalid KeyConditionExpression: KeyConditionExpressions must only contain one condition per key',
      'ValidationException: Filter Expression can only contain non-primary key attributes: Primary key attribute: sk',
      'ValidationException: The provided starting key is outside query boundaries based on provided conditions',
      'ValidationException: The provided starting key does not match the range key predicate',
      'ValidationException: The provided starting key is invalid',
      "ValidationException: 1 validation error detected: Value '0' at 'limit' failed to satisfy constraint: Member must have value greater than or equal to 1",
    ]);
  });

  it('queries a global secondary index: sparse, projected, eventually consistent only', async () => {
    const res = await run(`${DOC}
const byDeck = { IndexName: 'ByDeck', KeyConditionExpression: 'deckId = :d AND studiedAt >= :since', ExpressionAttributeValues: { ':d': 'aws-basics', ':since': '2026-11-05' } };
const q = await db.send(new QueryCommand({ TableName: 'Study', ...byDeck, Limit: 3 }));
console.log(q.Count, JSON.stringify(q.Items[0]), JSON.stringify(q.LastEvaluatedKey));
const all = await db.send(new QueryCommand({ TableName: 'Study', ...byDeck }));
console.log(all.Count, [...new Set(all.Items.map((i) => i.userId))].join(','));
await tryIt({ ...byDeck, ProjectionExpression: 'userId, minutes' });
await tryIt({ ...byDeck, ConsistentRead: true });
await tryIt({ ...byDeck, IndexName: 'ByUser' });
await tryIt({ ...byDeck, Select: 'ALL_ATTRIBUTES' });
await tryIt({ IndexName: 'ByDeck', KeyConditionExpression: 'userId = :u', ExpressionAttributeValues: { ':u': 'ana' } });
const scan = await db.send(new ScanCommand({ TableName: 'Study', IndexName: 'ByDeck' }));
console.log(scan.Count);`, { scenario: SESSIONS });
    expect(res.error).toBeNull();
    expect(res.stdout.split('\n').filter(Boolean)).toEqual([
      '3 {"userId":"ana","sk":"SESSION#2026-11-05","studiedAt":"2026-11-05","deckId":"aws-basics"} {"deckId":"aws-basics","studiedAt":"2026-11-06","userId":"ana","sk":"SESSION#2026-11-06"}',
      '7 ana,ben',
      'ValidationException: One or more parameter values were invalid: Global secondary index ByDeck does not project [minutes]',
      'ValidationException: Consistent reads are not supported on global secondary indexes',
      'ValidationException: The table does not have the specified index: ByUser',
      'ValidationException: One or more parameter values were invalid: Select type ALL_ATTRIBUTES is not supported for global secondary index ByDeck because its projection type is not ALL',
      'ValidationException: Query condition missed key schema element: deckId',
      '13',
    ]);
  });

  it('stops a page at 1 MB, and paginateQuery follows LastEvaluatedKey to the end', async () => {
    const big = { aws: { dynamodb: { Notes: { key: ['userId', 'sk'], items: Array.from({ length: 30 }, (_, n) => ({ userId: 'ana', sk: `N#${String(n).padStart(2, '0')}`, text: 'x'.repeat(100000) })) } } } };
    const res = await run(`import { DynamoDBClient, QueryCommand as LowQuery, paginateQuery as lowPages } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, QueryCommand, paginateQuery } from '@aws-sdk/lib-dynamodb';
const db = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const input = { TableName: 'Notes', KeyConditionExpression: 'userId = :u', ExpressionAttributeValues: { ':u': 'ana' } };
const one = await db.send(new QueryCommand(input));
console.log(one.Count, one.LastEvaluatedKey.sk);
const sizes = [];
for await (const page of paginateQuery({ client: db }, { ...input })) sizes.push(page.Count);
console.log(sizes.join('+'));
const small = [];
for await (const page of paginateQuery({ client: db, pageSize: 12 }, { ...input, ProjectionExpression: 'sk' })) small.push(page.Count);
console.log(small.join('+'));
const low = await new DynamoDBClient({}).send(new LowQuery({ TableName: 'Notes', KeyConditionExpression: 'userId = :u', ExpressionAttributeValues: { ':u': { S: 'ana' } }, Limit: 2 }));
console.log(JSON.stringify(low.LastEvaluatedKey));
let n = 0;
for await (const page of lowPages({ client: new DynamoDBClient({}), pageSize: 25 }, { TableName: 'Notes', KeyConditionExpression: 'userId = :u', ExpressionAttributeValues: { ':u': { S: 'ana' } } })) n += page.Count;
console.log(n);
try { for await (const page of paginateQuery({ client: {} }, { ...input })) console.log(page); } catch (e) { console.log(e.message); }`, { scenario: big });
    expect(res.error).toBeNull();
    expect(res.stdout).toBe('11 N#10\n11+11+8\n11+11+8\n{"userId":{"S":"ana"},"sk":{"S":"N#01"}}\n30\nInvalid client, expected instance of DynamoDBDocumentClient\n');
    // A projection doesn't make the read cheaper: the same items were read
    expect(res.aws.calls[1].read.capacity).toBe(res.aws.calls[4].read.capacity);
  });

  it('has typings for pages, indexes and paginators', async () => {
    const res = await run(`import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, QueryCommand, paginateQuery, type QueryCommandInput } from '@aws-sdk/lib-dynamodb';
const db = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const input: QueryCommandInput = { TableName: 'Study', IndexName: 'ByDeck', KeyConditionExpression: 'deckId = :d', ExpressionAttributeValues: { ':d': 'aws-basics' }, Limit: 2, ScanIndexForward: false, ProjectionExpression: 'userId' };
const first = await db.send(new QueryCommand(input));
const next: Record<string, unknown> | undefined = first.LastEvaluatedKey;
let n = 0;
for await (const page of paginateQuery({ client: db, pageSize: 2 }, { ...input, ExclusiveStartKey: next })) n += page.Count ?? 0;
console.log(first.Count, n);`, { path: 'app.ts', scenario: SESSIONS });
    expect(res.diagnostics).toEqual([]);
    expect(res.stdout).toBe('2 7\n'); // 9 aws-basics sessions, after the first 2
  });

  it('describes the indexes of a table', async () => {
    const res = await run(`import { DynamoDBClient, DescribeTableCommand } from '@aws-sdk/client-dynamodb';
const { Table } = await new DynamoDBClient({}).send(new DescribeTableCommand({ TableName: 'Study' }));
console.log(JSON.stringify(Table.GlobalSecondaryIndexes));`, { scenario: SESSIONS });
    expect(JSON.parse(res.stdout)).toEqual([{
      IndexName: 'ByDeck', KeySchema: [{ AttributeName: 'deckId', KeyType: 'HASH' }, { AttributeName: 'studiedAt', KeyType: 'RANGE' }],
      Projection: { ProjectionType: 'KEYS_ONLY' }, IndexStatus: 'ACTIVE', ItemCount: 13,
    }]);
  });
});

describe('presigned URLs for S3', () => {
  const PHOTOS = { aws: { s3: { 'study-photos': { 'uploads/ana/old.jpg': { size: 1200, contentType: 'image/jpeg', modified: '2026-11-20T18:02:11Z' } } } } };
  const SIGN = `import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
const s3 = new S3Client({ requestChecksumCalculation: 'WHEN_REQUIRED' });
export const put = (input, options) => getSignedUrl(s3, new PutObjectCommand({ Bucket: 'study-photos', ...input }), options);
export const get = (key, options) => getSignedUrl(s3, new GetObjectCommand({ Bucket: 'study-photos', Key: key }), options);
export const plain = (input) => getSignedUrl(new S3Client({}), new PutObjectCommand({ Bucket: 'study-photos', ...input }));
`;

  it('signs a URL shaped like the real SDK\'s, without calling AWS', async () => {
    const res = await run(SIGN, {
      scenario: PHOTOS,
      probe: `const url = await mod.put({ Key: 'uploads/ana/a b (1).jpg', ContentType: 'image/jpeg', ContentLength: 48211, Metadata: { Shot: 'whiteboard' } }, { expiresIn: 300, signableHeaders: new Set(['content-type']) });
const bare = await mod.put({ Key: 'k.jpg', ContentType: 'image/jpeg' });
const upper = await mod.put({ Key: 'k.jpg', ContentType: 'image/jpeg' }, { signableHeaders: new Set(['Content-Type']) });
const errors = [];
for (const bad of [() => mod.put({ Key: 'k' }, { expiresIn: 604801 }), () => mod.put({}), () => mod.put({ Key: 'k' }, { signableHeaders: ['content-type'] })]) {
  try { await bad(); errors.push(null); } catch (e) { errors.push(e.message); }
}
return { url, bare, upper, defaults: await mod.plain({ Key: 'k.jpg' }), get: await mod.get('k.jpg'), errors, calls: practice.aws().calls.length, presigned: practice.aws().presigned[0] };`,
    });
    expect(res.error).toBeNull();
    const { url, bare, upper, defaults, get, errors, calls, presigned } = res.probe.value;
    const [address, query] = url.split('?');
    expect(address).toBe('https://study-photos.s3.us-east-1.amazonaws.com/uploads/ana/a%20b%20%281%29.jpg');
    expect(query.split('&').map((p) => p.split('=')[0])).toEqual([
      'X-Amz-Algorithm', 'X-Amz-Content-Sha256', 'X-Amz-Credential', 'X-Amz-Date', 'X-Amz-Expires', 'X-Amz-Security-Token', 'X-Amz-Signature',
      'X-Amz-SignedHeaders', 'x-amz-meta-shot', 'x-id',
    ]);
    const params = new URL(url).searchParams;
    expect(params.get('X-Amz-Algorithm')).toBe('AWS4-HMAC-SHA256');
    expect(params.get('X-Amz-Expires')).toBe('300');
    expect(params.get('X-Amz-SignedHeaders')).toBe('content-length;content-type;host');
    expect(params.get('X-Amz-Signature')).toMatch(/^[0-9a-f]{64}$/);
    expect(params.get('X-Amz-Date')).toMatch(/^\d{8}T\d{6}Z$/);
    expect(params.get('x-id')).toBe('PutObject');
    // Like the real presigner: 15 minutes by default, and Content-Type is only signed when asked for (in lower case)
    expect(new URL(bare).searchParams.get('X-Amz-Expires')).toBe('900');
    expect(new URL(bare).searchParams.get('X-Amz-SignedHeaders')).toBe('host');
    expect(new URL(upper).searchParams.get('X-Amz-SignedHeaders')).toBe('host');
    // A client with default settings adds the SDK's checksum parameters
    expect(new URL(defaults).searchParams.get('x-amz-checksum-crc32')).toBe('AAAAAA==');
    expect(new URL(defaults).searchParams.get('x-amz-sdk-checksum-algorithm')).toBe('CRC32');
    expect(new URL(get).searchParams.get('x-id')).toBe('GetObject');
    expect(errors[0]).toMatch(/less than one week/);
    expect(errors[1]).toBe('No value provided for input HTTP label: Key.');
    expect(errors[2]).toBe('signableHeaders.has is not a function');
    expect(calls).toBe(0);
    expect(presigned).toMatchObject({ command: 'PutObjectCommand', key: 'uploads/ana/a b (1).jpg', expiresIn: 300, signedHeaders: ['content-length', 'content-type', 'host'] });
  });

  it('lets a PUT to the URL store the object, only as it was signed', async () => {
    const res = await run(SIGN, {
      scenario: PHOTOS,
      probe: `const sign = () => mod.put({ Key: 'uploads/ana/new.jpg', ContentType: 'image/jpeg', ContentLength: 2000 }, { expiresIn: 300, signableHeaders: new Set(['content-type']) });
const send = async (url, init) => { const r = await practice.fetch(url, init); const text = await r.text(); return [r.status, (text.match(/<Code>(.*?)<\\/Code>/) || [])[1] || text, r.headers.get('content-type')]; };
const out = {};
const url = await sign();
out.wrongType = await send(url, { method: 'PUT', headers: { 'Content-Type': 'text/html' }, body: new Uint8Array(2000) });
out.wrongSize = await send(url, { method: 'PUT', headers: { 'Content-Type': 'image/jpeg' }, body: new Uint8Array(2001) });
out.wrongMethod = await send(url, { method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: new Uint8Array(2000) });
out.otherKey = await send(url.replace('new.jpg', 'old.jpg'), { method: 'PUT', headers: { 'Content-Type': 'image/jpeg' }, body: new Uint8Array(2000) });
out.unsigned = await send(url.split('?')[0], { method: 'PUT', headers: { 'Content-Type': 'image/jpeg' }, body: new Uint8Array(2000) });
out.before = Object.keys(practice.aws().s3['study-photos']);
out.good = await send(url, { method: 'PUT', headers: { 'Content-Type': 'image/jpeg' }, body: new Uint8Array(2000) });
out.blob = await send(await sign(), { method: 'PUT', body: new Blob([new Uint8Array(2000)], { type: 'image/jpeg' }) });
out.expired = await send(await mod.put({ Key: 'uploads/ana/late.jpg' }, { expiresIn: 0 }), { method: 'PUT', body: 'x' });
const text = await mod.put({ Key: 'notes/hello.txt' });
out.text = await send(text, { method: 'PUT', body: 'héllo' });
out.read = await send(await mod.get('notes/hello.txt', { expiresIn: 60 }));
out.missing = await send(await mod.get('notes/nope.txt'));
out.nowhere = await practice.fetch('https://another-bucket.s3.us-east-1.amazonaws.com/a.jpg').then(() => 'answered', (e) => e.message);
out.log = practice.webLog.filter((e) => e.method === 'PUT').slice(-3).map((e) => [e.bodySize, e.sent['content-type'], e.result]);
return out;`,
    });
    expect(res.error).toBeNull();
    const out = res.probe.value;
    expect(out.wrongType).toEqual([403, 'SignatureDoesNotMatch', 'application/xml']);
    expect(out.wrongSize.slice(0, 2)).toEqual([403, 'SignatureDoesNotMatch']);
    expect(out.wrongMethod.slice(0, 2)).toEqual([403, 'SignatureDoesNotMatch']);
    expect(out.otherKey.slice(0, 2)).toEqual([403, 'SignatureDoesNotMatch']);
    expect(out.unsigned.slice(0, 2)).toEqual([403, 'AccessDenied']);
    expect(out.before).toEqual(['uploads/ana/old.jpg']);
    expect(out.good).toEqual([200, '', null]);
    expect(out.blob[0]).toBe(200); // a Blob's own type is the Content-Type a browser sends
    expect(out.expired.slice(0, 2)).toEqual([403, 'AccessDenied']);
    expect(out.text[0]).toBe(200);
    expect(out.read).toEqual([200, 'héllo', 'text/plain;charset=UTF-8']);
    expect(out.missing.slice(0, 2)).toEqual([404, 'NoSuchKey']);
    expect(out.nowhere).toBe('answered'); // S3 answers for every bucket name: see the next test
    expect(out.log).toEqual([[2000, 'image/jpeg', 200], [1, 'text/plain;charset=UTF-8', 403], [6, 'text/plain;charset=UTF-8', 200]]);
    expect(res.aws.s3['study-photos']['uploads/ana/new.jpg']).toMatchObject({ size: 2000, contentType: 'image/jpeg' });
    expect(res.aws.s3['study-photos']['notes/hello.txt']).toMatchObject({ size: 6, text: 'héllo' });
    expect(res.aws.s3['study-photos']['uploads/ana/late.jpg']).toBeUndefined();
    expect(res.aws.calls).toEqual([]);
  });

  it('refuses what the real presigner refuses, and signs the odd cases the same way', async () => {
    const res = await run(`${SIGN}
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { ListObjectsV2Command, HeadObjectCommand } from '@aws-sdk/client-s3';
export const raw = getSignedUrl;
export const things = { s3, dynamo: new DynamoDBClient({}), list: new ListObjectsV2Command({ Bucket: 'study-photos' }), head: new HeadObjectCommand({ Bucket: 'study-photos', Key: 'k.jpg' }), noBucket: new PutObjectCommand({ Key: 'k' }) };`, {
      scenario: PHOTOS,
      probe: `const { s3, dynamo, list, head, noBucket } = mod.things;
const errors = {};
const refuse = async (name, fn) => { try { await fn(); errors[name] = null; } catch (e) { errors[name] = e.name + ': ' + e.message; } };
await refuse('otherClient', () => mod.raw(dynamo, head));
await refuse('noClient', () => mod.raw(undefined, head));
await refuse('plainInput', () => mod.raw(s3, { Bucket: 'study-photos', Key: 'k' }));
await refuse('list', () => mod.raw(s3, list));
await refuse('noBucket', () => mod.raw(s3, noBucket));
const param = (url, name) => new URL(url).searchParams.get(name);
return {
  errors,
  week: param(await mod.put({ Key: 'k' }, { expiresIn: 604800 }), 'X-Amz-Expires'),
  text: param(await mod.put({ Key: 'k' }, { expiresIn: '300' }), 'X-Amz-Expires'),
  zero: param(await mod.put({ Key: 'k' }, { expiresIn: 0 }), 'X-Amz-Expires'),
  emptyLength: param(await mod.put({ Key: 'k', ContentLength: 0 }), 'X-Amz-SignedHeaders'),
  noTypeToSign: param(await mod.put({ Key: 'k' }, { signableHeaders: new Set(['content-type']) }), 'X-Amz-SignedHeaders'),
  climbs: (await mod.put({ Key: 'uploads/carla/../ben/x.png' })).split('?')[0],
  headId: param(await mod.raw(s3, head), 'x-id'),
  getMode: param(await mod.get('k.jpg'), 'x-amz-checksum-mode'),
};`,
    });
    expect(res.error).toBeNull();
    const out = res.probe.value;
    expect(out.errors.otherClient).toMatch(/needs an S3Client first/);
    expect(out.errors.noClient).toMatch(/needs an S3Client first/);
    expect(out.errors.plainInput).toMatch(/needs an S3 command second/);
    expect(out.errors.list).toMatch(/can presign PutObjectCommand, GetObjectCommand, HeadObjectCommand and DeleteObjectCommand, not ListObjectsV2Command/);
    expect(out.errors.noBucket).toBe('Error: No value provided for input HTTP label: Bucket.');
    // As SDK 3.1179.0 does: a week is allowed, text counts as a number, 0 is signed (and expired at once)
    expect([out.week, out.text, out.zero]).toEqual(['604800', '300', '0']);
    expect(out.emptyLength).toBe('content-length;host');
    expect(out.noTypeToSign).toBe('host'); // nothing to sign when the command has no ContentType
    expect(out.climbs).toBe('https://study-photos.s3.us-east-1.amazonaws.com/uploads/ben/x.png');
    expect(out.headId).toBeNull(); // the SDK adds x-id for every operation except HeadObject
    expect(out.getMode).toBe('ENABLED');
  });

  it('answers the other requests the way S3 does: HEAD, DELETE, a second auth, buckets that are not yours', async () => {
    const res = await run(`${SIGN}
import { HeadObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
export const sign = (Command, input, options) => getSignedUrl(s3, new Command({ Bucket: 'study-photos', ...input }), options);
export const other = (Bucket) => getSignedUrl(s3, new PutObjectCommand({ Bucket, Key: 'a.jpg' }));
export const read = async (Key) => { const got = await s3.send(new GetObjectCommand({ Bucket: 'study-photos', Key })); return [got.ContentType, got.ContentLength, got.Metadata, await got.Body.transformToString()]; };
export { HeadObjectCommand, DeleteObjectCommand, PutObjectCommand, GetObjectCommand };`, {
      scenario: { aws: { ...PHOTOS.aws, s3Denied: ['someone-elses-bucket'] } },
      probe: `const send = async (url, init) => { const r = await practice.fetch(url, init); const text = await r.text(); return [r.status, (text.match(/<Code>(.*?)<\\/Code>/) || [])[1] || text, (text.match(/<Message>(.*?)<\\/Message>/) || [])[1] || '']; };
const out = {};
const OLD = { Key: 'uploads/ana/old.jpg' };
const head = await practice.fetch(await mod.sign(mod.HeadObjectCommand, OLD), { method: 'HEAD' });
out.head = [head.status, await head.text(), head.headers.get('content-length'), head.headers.get('content-type'), /GMT$/.test(head.headers.get('last-modified')), /^"/.test(head.headers.get('etag'))];
const missing = await practice.fetch(await mod.sign(mod.HeadObjectCommand, { Key: 'nope.jpg' }), { method: 'HEAD' });
out.headMissing = [missing.status, await missing.text()];
out.headUrlForGet = await send(await mod.sign(mod.HeadObjectCommand, OLD));
out.getUrlForPut = await send(await mod.sign(mod.GetObjectCommand, OLD), { method: 'PUT', body: 'x' });
out.twoAuths = await send(await mod.sign(mod.PutObjectCommand, { Key: 'auth.jpg' }), { method: 'PUT', headers: { Authorization: 'Bearer eyJ.token' }, body: 'x' });
out.afterTwoAuths = Object.keys(practice.aws().s3['study-photos']);
out.negative = await send(await mod.sign(mod.PutObjectCommand, { Key: 'k' }, { expiresIn: -5 }), { method: 'PUT', body: 'x' });
const odd = 'uploads/a+b &c/ñ ü?.jpg';
const oddUrl = await mod.sign(mod.PutObjectCommand, { Key: odd, Metadata: { Shot: 'whiteboard' } });
out.odd = await send(new URL(oddUrl).toString(), { method: 'PUT', body: 'one' });
out.again = await send(oddUrl, { method: 'PUT', body: 'second' }); // not single-use: the second upload replaces the first
out.sdkReads = await mod.read(odd);
out.bodyThroughJson = await practice.fetch(oddUrl, { method: 'PUT', body: 'x' }).then((r) => r.json()).catch((e) => e.name + ': ' + e.message);
const del = await mod.sign(mod.DeleteObjectCommand, OLD);
out.deleted = [await send(del, { method: 'DELETE' }), await send(del, { method: 'DELETE' }), 'uploads/ana/old.jpg' in practice.aws().s3['study-photos']];
out.noSuchBucket = await send(await mod.other('no-such-bucket-anywhere'), { method: 'PUT', body: 'x' });
out.notYours = await send(await mod.other('someone-elses-bucket'), { method: 'PUT', body: 'x' });
out.website = await practice.fetch('https://study-photos.s3-website-us-east-1.amazonaws.com/index.html').then(() => 'answered', (e) => e.message);
return out;`,
    });
    expect(res.error).toBeNull();
    const out = res.probe.value;
    expect(out.head).toEqual([200, '', '1200', 'image/jpeg', true, true]);
    expect(out.headMissing).toEqual([404, '']); // no body on an answer to HEAD, errors included
    expect(out.headUrlForGet.slice(0, 2)).toEqual([403, 'SignatureDoesNotMatch']);
    expect(out.getUrlForPut.slice(0, 2)).toEqual([403, 'SignatureDoesNotMatch']);
    expect(out.twoAuths).toEqual([400, 'InvalidArgument', 'Only one auth mechanism allowed; only the X-Amz-Algorithm query parameter, Signature query string parameter or the Authorization header should be specified']);
    expect(out.afterTwoAuths).toEqual(['uploads/ana/old.jpg']);
    expect(out.negative).toEqual([400, 'AuthorizationQueryParametersError', 'X-Amz-Expires must be non-negative']);
    expect(out.odd[0]).toBe(200);
    expect(out.again[0]).toBe(200);
    expect(out.sdkReads).toEqual(['text/plain;charset=UTF-8', 6, { shot: 'whiteboard' }, 'second']);
    expect(out.bodyThroughJson).toBe('SyntaxError: Unexpected end of JSON input'); // a successful PUT has an empty body
    expect(out.deleted).toEqual([[204, '', ''], [204, '', ''], false]);
    expect(out.noSuchBucket).toEqual([404, 'NoSuchBucket', 'The specified bucket does not exist']);
    expect(out.notYours).toEqual([403, 'AccessDenied', 'Access Denied']);
    expect(out.website).toBe('Failed to fetch'); // a website endpoint is not a bucket's API address
  });

  it('answers an address from the request with respond, per method', async () => {
    const res = await run(`const api = 'https://api.example.com/uploads';
const ask = async (init) => { const r = await fetch(api, init); return [r.status, await r.json()]; };
console.log(JSON.stringify(await ask({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ size: 5 }) })));
console.log(JSON.stringify(await ask({ method: 'POST', body: JSON.stringify({ size: 500 }) })));
console.log(JSON.stringify(await ask()));
console.log(JSON.stringify(await ask()));`, {
      scenario: {
        web: {
          'POST https://api.example.com/uploads': { respond: "return request.json.size > 100 ? { status: 400, json: { message: 'Too big' } } : { json: { type: request.headers['content-type'], listed: s3.list('study-photos', 'uploads/').length } };" },
          'GET https://api.example.com/uploads': { sequence: [{ json: { n: 1 } }, { json: { n: 2 } }] },
        },
        ...PHOTOS,
      },
    });
    expect(res.stdout).toBe('[200,{"type":"application/json","listed":1}]\n[400,{"message":"Too big"}]\n[200,{"n":1}]\n[200,{"n":2}]\n');
  });

  it('knows the presigner\'s types in TypeScript', async () => {
    const res = await run(`import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
const s3 = new S3Client({ requestChecksumCalculation: 'WHEN_REQUIRED' });
const url: string = await getSignedUrl(s3, new PutObjectCommand({ Bucket: 'study-photos', Key: 'a.jpg', ContentType: 'image/jpeg', ContentLength: 10 }), { expiresIn: 300, signableHeaders: new Set(['content-type']) });
console.log(new URL(url).searchParams.get('X-Amz-Expires'));
await getSignedUrl(s3, new PutObjectCommand({ Bucket: 'study-photos', Key: 'a.jpg' }), { expires: 300 });`, { path: 'index.ts', scenario: PHOTOS });
    expect(res.diagnostics.map((d) => d.code)).toEqual([2561]); // 'expires' does not exist… did you mean 'expiresIn'?
    expect(res.stdout).toBe('300\n');
  });
});

describe('the console', () => {
  it('keeps variables between lines, awaits, and sees the last run\'s exports', async () => {
    await r.reset({ scenario: TABLES });
    await r.run({ path: 'index.mjs', files: { 'index.mjs': 'export const greet = (n) => `hi ${n}`;' } });
    let res = await r.cell({ source: 'const x = 40' });
    res = await r.cell({ source: 'x + 2' });
    expect(res.stdout).toBe('42\n');
    res = await r.cell({ source: "greet('Dana')" });
    expect(res.stdout).toBe("'hi Dana'\n");
    res = await r.cell({ source: "import { STSClient, GetCallerIdentityCommand } from '@aws-sdk/client-sts';\n(await new STSClient({}).send(new GetCallerIdentityCommand({}))).Account" });
    expect(res.stdout).toBe("'111122223333'\n");
    res = await r.cell({ source: 'nope + 1' });
    expect(res.error.type).toBe('ReferenceError');
  });
});

describe('TypeScript', () => {
  it('type-checks in strict mode, still runs, and maps errors to the TypeScript lines', async () => {
    const res = await run(`interface Card { front: string; back: string }

const cards: Card[] = [{ front: 'S3', back: 'Storage' }];
console.log(cards[0].fornt);
const n: number = cards.length;
console.log(n);`, { path: 'app.ts' });
    expect(res.diagnostics).toHaveLength(1);
    expect(res.diagnostics[0]).toMatchObject({ code: 2551, line: 4, file: 'app.ts' });
    expect(res.diagnostics[0].text).toMatch(/^app\.ts\(4,\d+\): error TS2551/);
    expect(res.stdout).toBe('undefined\n1\n');
  });

  it('knows the SDK\'s types, so send() returns typed output', async () => {
    const res = await run(`import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand } from '@aws-sdk/lib-dynamodb';
import type { APIGatewayProxyEventV2, APIGatewayProxyResultV2 } from 'aws-lambda';
const db = DynamoDBDocumentClient.from(new DynamoDBClient({}));
export const handler = async (event: APIGatewayProxyEventV2): Promise<APIGatewayProxyResultV2> => {
  const out = await db.send(new GetCommand({ TableName: process.env.TABLE ?? 'Progress', Key: { userId: 'u1', deck: 'storage' } }));
  const score: number = out.Item?.score ?? 0;
  return { statusCode: 200, body: JSON.stringify({ score, path: event.rawPath }) };
};`, { path: 'index.ts', scenario: TABLES, invoke: { event: { rawPath: '/p' }, timeout: 5 } });
    expect(res.diagnostics).toEqual([]);
    expect(res.invoke.response).toEqual({ statusCode: 200, body: '{"score":3,"path":"/p"}' });
  });

  it('catches wrong SDK input with a type error', async () => {
    const res = await run(`import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3';
const s3 = new S3Client({});
const out = await s3.send(new GetObjectCommand({ bucket: 'assets', Key: 'a' }));
console.log(out.Body);`, { path: 'index.ts', scenario: TABLES });
    expect(res.diagnostics.map((d) => d.code)).toContain(2561);
  });

  it('synthesizes a CDK app into a template', async () => {
    const res = await run(`import { App, Stack, StackProps, RemovalPolicy, CfnOutput, Duration } from 'aws-cdk-lib';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import { aws_lambda as lambda } from 'aws-cdk-lib';
import { Construct } from 'constructs';
class TrackerStack extends Stack {
  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);
    const table = new dynamodb.Table(this, 'Progress', { partitionKey: { name: 'userId', type: dynamodb.AttributeType.STRING }, billingMode: dynamodb.BillingMode.PAY_PER_REQUEST, removalPolicy: RemovalPolicy.DESTROY });
    const fn = new lambda.Function(this, 'Api', { runtime: lambda.Runtime.NODEJS_24_X, handler: 'index.handler', code: lambda.Code.fromAsset('lambda'), timeout: Duration.seconds(10), environment: { TABLE: table.tableName } });
    table.grantReadWriteData(fn);
    new CfnOutput(this, 'TableName', { value: table.tableName });
  }
}
const app = new App();
new TrackerStack(app, 'StudyTracker');
app.synth();`, { path: 'app.ts' });
    expect(res.diagnostics).toEqual([]);
    expect(res.error).toBeNull();
    const t = res.cdk.stacks.StudyTracker;
    const types = Object.values(t.Resources).map((x) => x.Type);
    expect(types).toEqual(expect.arrayContaining(['AWS::DynamoDB::Table', 'AWS::Lambda::Function', 'AWS::IAM::Role', 'AWS::IAM::Policy']));
    expect(t.Outputs.TableName.Value).toEqual({ Ref: expect.stringMatching(/^Progress[0-9A-F]{8}$/) });
    expect(res.transcript.some((c) => c.text.includes('Synthesized stack StudyTracker'))).toBe(true);
  });

  it('knows the Node.js 24 and 26 runtimes, and suggests the _X name for a name without it', async () => {
    const stack = (runtime) => `import { App, Stack } from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import { NodejsFunction } from 'aws-cdk-lib/aws-lambda-nodejs';
const app = new App();
const stack = new Stack(app, 'S');
new NodejsFunction(stack, 'Fn', { entry: 'src/handler.ts', handler: 'handler', runtime: lambda.Runtime.${runtime} });
app.synth();`;
    const res = await run(stack('NODEJS_24_X'), { path: 'app.ts' });
    expect(res.diagnostics).toEqual([]);
    expect(res.error).toBeNull();
    const fn = Object.values(res.cdk.stacks.S.Resources).find((x) => x.Type === 'AWS::Lambda::Function');
    expect(fn.Properties).toMatchObject({ Runtime: 'nodejs24.x', Handler: 'index.handler' });
    const newest = await run(stack('NODEJS_26_X'), { path: 'app.ts' });
    expect(newest.diagnostics).toEqual([]);
    expect(Object.values(newest.cdk.stacks.S.Resources).find((x) => x.Type === 'AWS::Lambda::Function').Properties.Runtime).toBe('nodejs26.x');
    // TypeScript tutorial 3's hint relies on this suggestion
    const typo = await run(stack('NODEJS_24'), { path: 'app.ts' });
    expect(typo.diagnostics.map((d) => d.message).join(' ')).toMatch(/Did you mean 'NODEJS_24_X'\?/);
    const older = await run(stack('NODEJS_22'), { path: 'app.ts' });
    expect(older.diagnostics.map((d) => d.message).join(' ')).toMatch(/Did you mean 'NODEJS_22_X'\?/);
  });

  it('has Runtime.NODEJS_LATEST, and a NodejsFunction without a runtime gets it (nodejs24.x, as in aws-cdk-lib 2.278.0)', async () => {
    const src = (props) => `import { App, Stack } from 'aws-cdk-lib';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import { NodejsFunction } from 'aws-cdk-lib/aws-lambda-nodejs';
const app = new App();
const stack = new Stack(app, 'S');
void lambda;
new NodejsFunction(stack, 'Fn', { entry: 'src/handler.ts', handler: 'handler'${props} });
app.synth();`;
    for (const props of [', runtime: lambda.Runtime.NODEJS_LATEST', '']) {
      const res = await run(src(props), { path: 'app.ts' });
      expect(res.diagnostics).toEqual([]);
      expect(Object.values(res.cdk.stacks.S.Resources).find((x) => x.Type === 'AWS::Lambda::Function').Properties.Runtime).toBe('nodejs24.x');
    }
  });

  it('turns a wrong CDK prop into a type error', async () => {
    const res = await run(`import { App, Stack } from 'aws-cdk-lib';
import { Table, AttributeType } from 'aws-cdk-lib/aws-dynamodb';
const app = new App();
const stack = new Stack(app, 'S');
new Table(stack, 'T', { partitionKey: { name: 'id', type: AttributeType.STRING }, billing: 'cheap' });`, { path: 'app.ts' });
    expect(res.diagnostics.map((d) => d.code)).toContain(2353);
  });
});

// aws-cdk-lib/assertions (cdkCore.js): the matching rules, the failure
// messages and the templates of the real library. The expected IDs and texts
// below were copied from aws-cdk-lib 2.278.0 run offline on the same stacks.
describe('aws-cdk-lib/assertions', () => {
  const STACK = `import { App, Stack, StackProps, RemovalPolicy, CfnOutput, Duration } from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import { HttpApi, HttpMethod } from 'aws-cdk-lib/aws-apigatewayv2';
import { HttpLambdaIntegration } from 'aws-cdk-lib/aws-apigatewayv2-integrations';
import { HttpUserPoolAuthorizer } from 'aws-cdk-lib/aws-apigatewayv2-authorizers';
import * as cognito from 'aws-cdk-lib/aws-cognito';

export interface StudyProps extends StackProps { stage: 'dev' | 'prod'; }
export class Study extends Stack {
  constructor(scope: Construct, id: string, props: StudyProps) {
    super(scope, id, props);
    const removalPolicy = props.stage === 'prod' ? RemovalPolicy.RETAIN : RemovalPolicy.DESTROY;
    new s3.Bucket(this, 'Exports', { blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL, encryption: s3.BucketEncryption.S3_MANAGED, removalPolicy });
    const table = new dynamodb.Table(this, 'Progress', {
      partitionKey: { name: 'userId', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'deckId', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST, removalPolicy,
    });
    const fn = new lambda.Function(this, 'ProgressFunction', {
      runtime: lambda.Runtime.NODEJS_24_X, handler: 'index.handler', code: lambda.Code.fromAsset('lambda'),
      timeout: Duration.seconds(10), environment: { TABLE_NAME: table.tableName, STAGE: props.stage },
    });
    table.grantReadWriteData(fn);
    const pool = new cognito.UserPool(this, 'Users', { selfSignUpEnabled: true, signInAliases: { email: true }, autoVerify: { email: true }, removalPolicy });
    const client = pool.addClient('WebClient', { generateSecret: false, authFlows: { userPassword: true, userSrp: true } });
    const authorizer = new HttpUserPoolAuthorizer('StudyAuth', pool, { userPoolClients: [client] });
    const api = new HttpApi(this, 'StudyApi');
    const integration = new HttpLambdaIntegration('Progress', fn);
    api.addRoutes({ path: '/progress', methods: [HttpMethod.GET], integration, authorizer });
    api.addRoutes({ path: '/progress/{deckId}', methods: [HttpMethod.GET, HttpMethod.PUT], integration });
    new CfnOutput(this, 'ApiUrl', { value: api.url! });
  }
}
`;
  const TESTS = `import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { App } from 'aws-cdk-lib';
import { Template, Match } from 'aws-cdk-lib/assertions';
import { Study } from './study.js';

const templateFor = (stage: 'dev' | 'prod') => Template.fromStack(new Study(new App(), 'Study', { stage }));
const prod = templateFor('prod');
const tableId: string = prod.getResourceId('AWS::DynamoDB::Table');

describe('passing', () => {
  test('counts', () => { prod.resourceCountIs('AWS::S3::Bucket', 1); });
  test('partial objects', () => { prod.hasResourceProperties('AWS::S3::Bucket', { PublicAccessBlockConfiguration: { BlockPublicPolicy: true } }); });
  test('exact lists', () => {
    prod.hasResourceProperties('AWS::DynamoDB::Table', { KeySchema: [{ AttributeName: 'userId', KeyType: 'HASH' }, { AttributeName: 'deckId', KeyType: 'RANGE' }] });
  });
  test('attributes', () => { prod.hasResource('AWS::DynamoDB::Table', { DeletionPolicy: 'Retain', UpdateReplacePolicy: 'Retain' }); });
  test('matchers', () => {
    prod.hasResourceProperties('AWS::DynamoDB::Table', { BillingMode: Match.stringLikeRegexp('^PAY'), ProvisionedThroughput: Match.absent(), KeySchema: Match.arrayWith([{ AttributeName: 'deckId', KeyType: 'RANGE' }]) });
    prod.hasResourceProperties('AWS::Lambda::Function', { Environment: { Variables: Match.objectEquals({ TABLE_NAME: { Ref: tableId }, STAGE: 'prod' }) } });
    prod.hasResourceProperties('AWS::IAM::Policy', { PolicyDocument: { Statement: Match.not(Match.arrayWith([Match.objectLike({ Resource: '*' })])) } });
    prod.hasOutput('ApiUrl', { Value: Match.anyValue() });
  });
  test('reading the template', () => {
    const routes = prod.findResources('AWS::ApiGatewayV2::Route');
    assert.deepEqual(Object.values(routes).map((r) => r.Properties.AuthorizationType), ['JWT', 'NONE', 'NONE']);
    assert.equal(Object.keys(prod.findOutputs('*')).length, 1);
    assert.deepEqual(prod.toJSON().Resources[tableId].DeletionPolicy, 'Retain');
  });
});

describe('failing', () => {
  test('a list must match exactly', () => {
    prod.hasResourceProperties('AWS::DynamoDB::Table', { KeySchema: [{ AttributeName: 'userId', KeyType: 'HASH' }] });
  });
  test('dev deletes', () => { templateFor('dev').hasResource('AWS::DynamoDB::Table', { DeletionPolicy: 'Retain' }); });
  test('every route', () => { prod.allResourcesProperties('AWS::ApiGatewayV2::Route', { AuthorizationType: 'JWT' }); });
  test('a count', () => { prod.resourceCountIs('AWS::SQS::Queue', 1); });
});
`;

  it('runs a TypeScript test file on a stack, with no type errors, and fails the way the real library does', async () => {
    const res = await run(TESTS, { path: 'study.test.ts', extra: { 'study.ts': STACK } });
    expect(res.diagnostics).toEqual([]);
    expect(res.error).toBeNull();
    const byName = Object.fromEntries(res.tests.map((t) => [t.name, t]));
    for (const name of ['counts', 'partial objects', 'exact lists', 'attributes', 'matchers', 'reading the template']) expect(byName[name].ok, `${name}: ${byName[name].error?.message}`).toBe(true);
    for (const name of ['a list must match exactly', 'dev deletes', 'every route', 'a count']) expect(byName[name].ok).toBe(false);
    // The real library's messages, word for word
    expect(res.stdout).toContain(`AssertionError: Template has 1 resources with type AWS::DynamoDB::Table, but none match as expected.
  The 1 closest matches:
  Progress46A8DAB4 :: {`);
    expect(res.stdout).toContain('  !!     Too many elements in array (expecting 1, got 2)');
    expect(res.stdout).toContain('  !! Expected Retain but received Delete\n    "DeletionPolicy": "Delete",');
    expect(res.stdout).toContain('Template has 3 resource(s) with type AWS::ApiGatewayV2::Route, but only 1 match as expected.');
    expect(res.stdout).toContain('Expected 1 resources of type AWS::SQS::Queue but found 0');
    // No template printed: a test synthesizes without app.synth()
    expect(res.stdout).not.toContain('Synthesized stack');
  });

  it('names resources the way the real CDK does', async () => {
    const res = await run(`${STACK}
import { Template } from 'aws-cdk-lib/assertions';
const t = Template.fromStack(new Study(new App(), 'Study', { stage: 'prod' })).toJSON();
console.log(Object.keys(t.Resources).join(' '));`, { path: 'study.ts' });
    expect(res.diagnostics).toEqual([]);
    expect(res.stdout.trim().split(' ')).toEqual([
      'Exports25637AFB', 'Progress46A8DAB4', 'ProgressFunctionServiceRoleBB04EF5C', 'ProgressFunctionServiceRoleDefaultPolicy4B8AF569',
      'ProgressFunctionF8A41D43', 'Users0A0EEA89', 'UsersWebClient8EE36D42', 'StudyApi232DD4D6', 'StudyApiDefaultStage820BBF87',
      'StudyApiGETprogressProgress2AE14BF9', 'StudyApiGETprogressProgressPermission1B1E59FC', 'StudyApiGETprogressE4DB37F8', 'StudyApiStudyAuth7B4F7B41',
      'StudyApiGETprogressdeckIdProgressPermission13294ABB', 'StudyApiGETprogressdeckIdA7C3F272', 'StudyApiPUTprogressdeckIdProgressPermissionE702E90D', 'StudyApiPUTprogressdeckIdBA3394EA',
    ]);
  });

  it('writes the policies, public access blocks and removal policies the real CDK writes', async () => {
    const res = await run(`import { App, Stack, RemovalPolicy } from 'aws-cdk-lib';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import { Template } from 'aws-cdk-lib/assertions';
const stack = new Stack(new App(), 'S');
new s3.Bucket(stack, 'Plain');
new s3.Bucket(stack, 'AclsOnly', { blockPublicAccess: s3.BlockPublicAccess.BLOCK_ACLS_ONLY, removalPolicy: RemovalPolicy.DESTROY });
new s3.Bucket(stack, 'Custom', { blockPublicAccess: new s3.BlockPublicAccess({ blockPublicAcls: true, ignorePublicAcls: true }), removalPolicy: RemovalPolicy.RETAIN_ON_UPDATE_OR_DELETE });
const t = new dynamodb.Table(stack, 'T', { partitionKey: { name: 'pk', type: dynamodb.AttributeType.STRING } });
const fn = new lambda.Function(stack, 'F', { runtime: lambda.Runtime.NODEJS_24_X, handler: 'index.handler', code: lambda.Code.fromInline('x') });
t.grantReadData(fn);
t.grant(fn, 'dynamodb:PutItem');
console.log(JSON.stringify(Template.fromStack(stack).toJSON().Resources));`, { path: 'app.ts' });
    expect(res.diagnostics).toEqual([]);
    const r = JSON.parse(res.stdout);
    expect(Object.keys(r)).toEqual(['Plain295EB121', 'AclsOnlyF3B1EBF0', 'Custom8166710A', 'TD925BC7E', 'FServiceRole3AC82EE1', 'FServiceRoleDefaultPolicy17A19BFA', 'FC4345940']);
    expect(r.Plain295EB121).toEqual({ Type: 'AWS::S3::Bucket', UpdateReplacePolicy: 'Retain', DeletionPolicy: 'Retain' });
    expect(r.AclsOnlyF3B1EBF0).toMatchObject({
      Properties: { PublicAccessBlockConfiguration: { BlockPublicAcls: true, BlockPublicPolicy: false, IgnorePublicAcls: true, RestrictPublicBuckets: false } },
      UpdateReplacePolicy: 'Delete', DeletionPolicy: 'Delete',
    });
    expect(r.Custom8166710A).toEqual({ Type: 'AWS::S3::Bucket', Properties: { PublicAccessBlockConfiguration: { BlockPublicAcls: true, IgnorePublicAcls: true } }, UpdateReplacePolicy: 'Retain', DeletionPolicy: 'RetainExceptOnCreate' });
    const policy = Object.values(r).find((x) => x.Type === 'AWS::IAM::Policy').Properties.PolicyDocument;
    const arn = [{ 'Fn::GetAtt': ['TD925BC7E', 'Arn'] }];
    expect(policy).toEqual({
      Statement: [
        { Action: ['dynamodb:BatchGetItem', 'dynamodb:Query', 'dynamodb:GetItem', 'dynamodb:Scan', 'dynamodb:ConditionCheckItem', 'dynamodb:DescribeTable'], Effect: 'Allow', Resource: arn },
        { Action: ['dynamodb:GetRecords', 'dynamodb:GetShardIterator'], Effect: 'Allow', Resource: arn },
        { Action: 'dynamodb:PutItem', Effect: 'Allow', Resource: arn },
      ],
      Version: '2012-10-17',
    });
  });

  it('refuses what the real library refuses, and names what the practice one leaves out', async () => {
    const res = await run(`import { App, Stack } from 'aws-cdk-lib';
import * as s3 from 'aws-cdk-lib/aws-s3';
import { Template, Match, Capture } from 'aws-cdk-lib/assertions';
const app = new App();
const stack = new Stack(app, 'S');
new s3.Bucket(stack, 'B');
const template = Template.fromStack(stack);
const errors: string[] = [];
const refuse = (fn: () => unknown) => { try { fn(); errors.push('no error'); } catch (e) { errors.push(String((e as Error).message).split('\\n')[0]); } };
refuse(() => Template.fromJSON({ Resources: { A: { Type: 'X::Y', Properties: { L: [1] } } } }).hasResourceProperties('X::Y', { L: Match.arrayWith([Match.anyValue()]) }));
refuse(() => { new s3.Bucket(stack, 'Late'); Template.fromStack(stack); });
refuse(() => new Capture());
refuse(() => (Match as any).serializedJson({}));
refuse(() => new s3.Bucket(new Stack(new App(), 'P'), 'Open', { publicReadAccess: true }));
console.log(JSON.stringify(errors));`, { path: 'app.ts' });
    expect(res.diagnostics).toEqual([]);
    const errors = JSON.parse(res.stdout);
    expect(errors[0]).toBe('The Matcher anyValue() cannot be nested within arrayWith()');
    expect(errors[1]).toBe('Synthesis has been called multiple times and the construct tree was modified after the first synthesis (+S/Late) This is not allowed. Remove multple synth() calls and do not modify the construct tree after the first synth().');
    expect(errors[2]).toMatch(/Capture isn't included/);
    expect(errors[3]).toMatch(/Match\.serializedJson\(\) isn't included/);
    expect(errors[4]).toBe("Cannot use 'publicReadAccess' property on a bucket without allowing bucket-level public access through 'blockPublicAccess' property.");
  });

  it('lets a check run the tests against another copy of a file (practice.runTests)', async () => {
    const res = await run(TESTS, {
      path: 'study.test.ts',
      extra: { 'study.ts': STACK, 'copies/all-jwt.ts': STACK.replace('methods: [HttpMethod.GET, HttpMethod.PUT], integration });', 'methods: [HttpMethod.GET, HttpMethod.PUT], integration, authorizer });') },
      probe: `const r = await practice.runTests({ path: 'study.test.ts', files: { 'study.ts': "export * from './copies/all-jwt.js';" } });
return r.tests.filter((t) => !t.ok).map((t) => t.name);`,
    });
    expect(res.diagnostics).toEqual([]);
    // With every route behind the authorizer, 'every route' passes and 'reading the template' fails
    expect(res.probe.value).toEqual(['reading the template', 'a list must match exactly', 'dev deletes', 'a count']);
  });
});

// node:test and node:assert (nodeTest.js): the same answers and the same
// printed shape as `node --test --test-reporter=spec` on Node.js 22.23 (the
// runner is described as Node.js 24: the top of nodeTest.js says why).
describe('node:test and node:assert', () => {
  const TESTS = `import { test, describe, it, before, beforeEach, afterEach, after, mock } from 'node:test';
import assert from 'node:assert/strict';
import { double } from './math.mjs';

const order = [];
before(() => order.push('before'));
beforeEach(() => order.push('each'));
afterEach(() => order.push('after-each'));
after(() => console.log(order.join(' ')));

test('doubles a number', () => {
  order.push('t1');
  assert.equal(double(21), 42);
});
test('fails with both values', () => {
  assert.equal(double(200), 200);
});
describe('group', () => {
  beforeEach(() => order.push('inner-each'));
  it('waits for async work', async () => {
    order.push('t3');
    await new Promise((r) => setTimeout(r, 5));
    assert.deepEqual({ a: [1, double(1)] }, { a: [1, 2] });
  });
  it('shows a diff', () => {
    assert.deepEqual({ ok: true, value: { name: 'Ada', email: 'a@b.c' } }, { ok: true, value: { name: 'Ada ', email: 'a@b.c' } });
  });
  it.skip('is skipped', () => { throw new Error('never runs'); });
  it('is still to do', { todo: true }, () => { assert.ok(false); });
});
test('an error that is not an assertion', () => {
  null.x;
});
`;
  const MATH = 'export const double = (n) => n * 2;';

  it('runs the tests a file registers, in order, hooks included, and reports each one', async () => {
    const res = await run(TESTS, { path: 'math.test.mjs', extra: { 'math.mjs': MATH } });
    expect(res.error).toBeNull();
    expect(res.exitCode).toBe(1);
    expect(res.tests.map((t) => [t.suite, t.name, t.ok, t.skipped, t.todo])).toEqual([
      ['', 'doubles a number', true, false, false],
      ['', 'fails with both values', false, false, false],
      ['group', 'waits for async work', true, false, false],
      ['group', 'shows a diff', false, false, false],
      ['group', 'is skipped', true, true, false],
      ['group', 'is still to do', false, false, true],
      ['', 'an error that is not an assertion', false, false, false],
    ]);
    expect(res.tests[1].error).toMatchObject({ name: 'AssertionError', message: 'Expected values to be strictly equal:\n\n400 !== 200\n', file: 'math.test.mjs', line: 16 });
    expect(res.tests[6].error).toMatchObject({ name: 'TypeError', line: 32 });
    // before once, beforeEach outer then inner, afterEach after every test that ran, after last
    expect(res.stdout).toContain('before each t1 after-each each after-each each inner-each t3 after-each each inner-each after-each each inner-each after-each each after-each\n');
  });

  it('prints what node --test prints in a terminal', async () => {
    const res = await run(TESTS, { path: 'math.test.mjs', extra: { 'math.mjs': MATH } });
    const shape = res.stdout.replace(/\(\d+(\.\d+)?ms\)/g, '(1ms)').replace(/duration_ms .*/, 'duration_ms 1').split('\n').filter((l) => !l.startsWith('before each'));
    expect(shape.slice(0, 19)).toEqual([
      '✔ doubles a number (1ms)',
      '✖ fails with both values (1ms)',
      '▶ group',
      '  ✔ waits for async work (1ms)',
      '  ✖ shows a diff (1ms)',
      '  ﹣ is skipped (1ms) # SKIP',
      '  ✖ is still to do (1ms) # TODO',
      '✖ group (1ms)',
      '✖ an error that is not an assertion (1ms)',
      'ℹ tests 7',
      'ℹ suites 1',
      'ℹ pass 2',
      'ℹ fail 3',
      'ℹ cancelled 0',
      'ℹ skipped 1',
      'ℹ todo 1',
      'ℹ duration_ms 1',
      '',
      '✖ failing tests:',
    ]);
    const text = shape.join('\n');
    expect(text).toContain(`test at math.test.mjs:15:1
✖ fails with both values (1ms)
  AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:
  
  400 !== 200
  `);
    expect(text).toContain(`  AssertionError [ERR_ASSERTION]: Expected values to be strictly deep-equal:
  + actual - expected
  
    {
      ok: true,
      value: {
        email: 'a@b.c',
  +     name: 'Ada'
  -     name: 'Ada '
      }
    }`);
    expect(text).toContain("  TypeError: Cannot read properties of null (reading 'x')\n      at ");
    expect(text).toMatch(/\n {6}at (\S+ \()?math\.test\.mjs:32:\d+\)?\n/);
  });

  it('a file without tests has none, and a passing file exits 0', async () => {
    expect((await run('console.log(1);')).tests).toEqual([]);
    const res = await run("import test from 'node:test';\nimport { strictEqual } from 'node:assert';\ntest('ok', () => strictEqual(1, 1));");
    expect(res.exitCode).toBe(0);
    expect(res.tests).toEqual([{ name: 'ok', suite: '', ok: true, skipped: false, todo: false, error: null, ms: expect.any(Number) }]);
    expect(res.stdout).toMatch(/^✔ ok \([\d.]+ms\)\nℹ tests 1\nℹ suites 0\nℹ pass 1\nℹ fail 0\n/);
  });

  it('has the assertions of node:assert/strict, with Node\'s messages', async () => {
    const res = await run(`import assert, { AssertionError } from 'node:assert/strict';
import loose from 'node:assert';
const cases = {
  eqObj: () => assert.equal({ a: 1 }, { a: 1 }),
  eqStr: () => assert.equal('Please enter your name.', 'Please enter a valid email address.'),
  eqTypes: () => assert.equal('200', 200),
  eqOwn: () => assert.equal(1, 2, 'my own message'),
  notEq: () => assert.notEqual(1, 1),
  deepArr: () => assert.deepEqual([1, 2, 3], [1, 2, 4]),
  deepMissing: () => assert.deepEqual({ a: 1 }, { a: 1, b: 2 }),
  deepEmpty: () => assert.deepEqual([], [{ userId: 'x', deckId: 'y' }]),
  deepProto: () => assert.deepEqual(new (class Foo { constructor() { this.a = 1; } })(), { a: 1 }),
  deepUndefined: () => assert.deepEqual({ a: undefined }, {}),
  deepZero: () => assert.deepEqual(-0, 0),
  notDeep: () => assert.notDeepEqual({ a: 1 }, { a: 1 }),
  ok: () => assert.ok(''),
  okFn: () => assert(false),
  okNone: () => assert.ok(),
  throwsNone: () => assert.throws(() => {}),
  throwsClass: () => assert.throws(() => { throw new Error('x'); }, TypeError),
  throwsObj: () => assert.throws(() => { throw new Error('x'); }, { name: 'TypeError', message: 'x' }),
  throwsRe: () => assert.throws(() => { throw new Error('x'); }, /y/),
  throwsFn: () => assert.throws(() => { throw new Error('x'); }, (e) => false),
  throwsNotFn: () => assert.throws('nope'),
  rejNone: () => assert.rejects(Promise.resolve(1)),
  rejFn: () => assert.rejects(async () => 1),
  rejObj: () => assert.rejects(Promise.reject(new Error('x')), { name: 'TypeError' }),
  rejNotPromise: () => assert.rejects(5),
  dnt: () => assert.doesNotThrow(() => { throw new Error('x'); }),
  dnr: () => assert.doesNotReject(Promise.reject(new Error('x'))),
  match: () => assert.match('abc', /x/),
  dnm: () => assert.doesNotMatch('abc', /b/),
  fail: () => assert.fail(),
  failMsg: () => assert.fail('boom'),
  looseEq: () => loose.equal(1, 2),
  // these pass
  passes: async () => {
    assert.equal(NaN, NaN); assert.deepEqual(NaN, NaN); assert.deepEqual({ a: [1, { b: new Date(5) }], s: new Set([1]), m: new Map([[1, { x: 1 }]]) }, { a: [1, { b: new Date(5) }], s: new Set([1]), m: new Map([[1, { x: 1 }]]) });
    assert.notDeepEqual([1, 2], [2, 1]); assert.notEqual('1', 1); assert.match('abc', /b/); assert.doesNotMatch('abc', /x/);
    assert.throws(() => { throw new TypeError('bad id'); }, TypeError); assert.throws(() => { throw new TypeError('bad id'); }, { name: 'TypeError', message: /bad/ });
    assert.throws(() => { throw new TypeError('bad id'); }, /bad id/); assert.throws(() => { throw new TypeError('bad id'); }, (e) => e instanceof TypeError);
    await assert.rejects(Promise.reject(new RangeError('r')), RangeError); await assert.rejects(async () => { throw new Error('later'); }, { message: 'later' });
    await assert.doesNotReject(Promise.resolve(1)); assert.doesNotThrow(() => 1);
    loose.equal('1', 1); loose.deepEqual({ a: '1' }, { a: 1 }); loose.strictEqual(1, 1);
    assert.equal(assert.strict, assert); assert.equal(assert.strictEqual, assert.equal); assert.equal(loose.strict, assert);
    assert.ok(new AssertionError({ message: 'm' }) instanceof Error);
  },
  unknown: () => assert.partialDeepStrictEqual({ a: 1 }, { a: 1 }),
};
export const out = {};
for (const [k, f] of Object.entries(cases)) {
  try { await f(); out[k] = 'passed'; } catch (e) { out[k] = { name: e.name, code: e.code, operator: e.operator, generated: e.generatedMessage, message: e.message }; }
}`, { probe: 'return mod.out;' });
    expect(res.error).toBeNull();
    const out = res.probe.value;
    const failed = (k, operator, message, generated = true) => expect([k, out[k]]).toEqual([k, { name: 'AssertionError', code: 'ERR_ASSERTION', operator, generated, message }]);
    // Each message below was copied from Node.js 22.23 (minus the "^" that points into a string)
    failed('eqObj', 'strictEqual', 'Values have same structure but are not reference-equal:\n\n{\n  a: 1\n}\n');
    failed('eqStr', 'strictEqual', "Expected values to be strictly equal:\n+ actual - expected\n\n+ 'Please enter your name.'\n- 'Please enter a valid email address.'\n");
    failed('eqTypes', 'strictEqual', "Expected values to be strictly equal:\n\n'200' !== 200\n");
    failed('eqOwn', 'strictEqual', 'my own message', false);
    failed('notEq', 'notStrictEqual', 'Expected "actual" to be strictly unequal to: 1');
    failed('deepArr', 'deepStrictEqual', 'Expected values to be strictly deep-equal:\n+ actual - expected\n\n  [\n    1,\n    2,\n+   3\n-   4\n  ]\n');
    failed('deepMissing', 'deepStrictEqual', 'Expected values to be strictly deep-equal:\n+ actual - expected\n\n  {\n    a: 1,\n-   b: 2\n  }\n');
    failed('deepEmpty', 'deepStrictEqual', "Expected values to be strictly deep-equal:\n+ actual - expected\n\n+ []\n- [\n-   {\n-     deckId: 'y',\n-     userId: 'x'\n-   }\n- ]\n");
    failed('deepProto', 'deepStrictEqual', 'Expected values to be strictly deep-equal:\n+ actual - expected\n\n+ Foo {\n- {\n    a: 1\n  }\n');
    failed('deepUndefined', 'deepStrictEqual', 'Expected values to be strictly deep-equal:\n+ actual - expected\n\n+ {\n+   a: undefined\n+ }\n- {}\n');
    failed('deepZero', 'deepStrictEqual', 'Expected values to be strictly deep-equal:\n\n-0 !== 0\n');
    failed('notDeep', 'notDeepStrictEqual', 'Expected "actual" not to be strictly deep-equal to:\n\n{\n  a: 1\n}\n');
    failed('ok', '==', "The expression evaluated to a falsy value:\n\n  assert.ok('')\n");
    failed('okFn', '==', 'The expression evaluated to a falsy value:\n\n  assert(false)\n');
    failed('okNone', '==', 'No value argument passed to `assert.ok()`');
    failed('throwsNone', 'throws', 'Missing expected exception.', false);
    failed('throwsClass', 'throws', 'The error is expected to be an instance of "TypeError". Received "Error"\n\nError message:\n\nx');
    failed('throwsObj', 'throws', "Expected values to be strictly deep-equal:\n+ actual - expected\n\n  Comparison {\n    message: 'x',\n+   name: 'Error'\n-   name: 'TypeError'\n  }\n");
    failed('throwsRe', 'throws', "The input did not match the regular expression /y/. Input:\n\n'Error: x'\n");
    failed('throwsFn', 'throws', 'The validation function is expected to return "true". Received false\n\nCaught error:\n\nError: x');
    expect(out.throwsNotFn).toMatchObject({ name: 'TypeError', code: 'ERR_INVALID_ARG_TYPE', message: 'The "fn" argument must be of type function. Received type string (\'nope\')' });
    failed('rejNone', 'rejects', 'Missing expected rejection.', false);
    failed('rejFn', 'rejects', 'Missing expected rejection.', false);
    failed('rejObj', 'rejects', "Expected values to be strictly deep-equal:\n+ actual - expected\n\n  Comparison {\n+   name: 'Error'\n-   name: 'TypeError'\n  }\n");
    expect(out.rejNotPromise).toMatchObject({ name: 'TypeError', code: 'ERR_INVALID_ARG_TYPE' });
    failed('dnt', 'doesNotThrow', 'Got unwanted exception.\nActual message: "x"', false);
    failed('dnr', 'doesNotReject', 'Got unwanted rejection.\nActual message: "x"', false);
    failed('match', 'match', "The input did not match the regular expression /x/. Input:\n\n'abc'\n");
    failed('dnm', 'doesNotMatch', "The input was expected to not match the regular expression /b/. Input:\n\n'abc'\n");
    failed('fail', 'fail', 'Failed');
    failed('failMsg', 'fail', 'boom', false);
    failed('looseEq', '==', '1 == 2');
    expect(out.passes).toBe('passed');
    expect(out.unknown.message).toMatch(/assert\.partialDeepStrictEqual\(\) isn't included\. It has: ok, equal/);
  });

  it('mock.fn records calls, and mock.method replaces a method until the run ends', async () => {
    const code = `import { test, mock, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { SESv2Client, SendEmailCommand } from '@aws-sdk/client-sesv2';

const ses = new SESv2Client({});
const send = mock.method(SESv2Client.prototype, 'send', async () => ({ MessageId: 'test' }));
beforeEach(() => send.mock.resetCalls());

test('mock.fn', () => {
  const sum = mock.fn((a, b) => a + b);
  assert.equal(sum.mock.callCount(), 0);
  assert.equal(sum(3, 4), 7);
  const [call] = sum.mock.calls;
  assert.deepEqual(call.arguments, [3, 4]);
  assert.equal(call.result, 7);
  assert.equal(call.error, undefined);
  sum.mock.mockImplementationOnce(() => { throw new Error('once'); });
  assert.throws(() => sum(1, 1), /once/);
  assert.equal(sum.mock.calls[1].error.message, 'once');
  assert.equal(sum(1, 1), 2);
  sum.mock.mockImplementation(() => 0);
  assert.equal(sum(5, 5), 0);
  sum.mock.resetCalls();
  assert.equal(sum.mock.callCount(), 0);
  sum.mock.restore();
  assert.equal(sum(5, 5), 10);
  const twice = mock.fn(() => 'real', () => 'fake', { times: 2 });
  assert.deepEqual([twice(), twice(), twice()], ['fake', 'fake', 'real']);
  assert.equal(mock.fn()(), undefined);
});
test('mock.method on the SDK: nothing reaches AWS', async () => {
  const out = await ses.send(new SendEmailCommand({ FromEmailAddress: 'a@example.com' }));
  assert.equal(out.MessageId, 'test');
  assert.equal(send.mock.callCount(), 1);
  assert.ok(send.mock.calls[0].arguments[0] instanceof SendEmailCommand);
  assert.deepEqual(send.mock.calls[0].arguments[0].input, { FromEmailAddress: 'a@example.com' });
  assert.equal(send.mock.calls[0].this, ses);
});
test('one failing call, then back to normal', async () => {
  assert.equal(send.mock.callCount(), 0);
  send.mock.mockImplementationOnce(async () => { throw Object.assign(new Error('Email address is not verified.'), { name: 'MessageRejected' }); });
  await assert.rejects(ses.send(new SendEmailCommand({})), { name: 'MessageRejected' });
  assert.equal((await ses.send(new SendEmailCommand({}))).MessageId, 'test');
});
test('t.mock is put back when the test ends', (t) => {
  const box = { size: () => 1 };
  t.mock.method(box, 'size', () => 2);
  assert.equal(box.size(), 2);
  globalThis.__box = box;
});
test('after the test', () => {
  assert.equal(globalThis.__box.size(), 1);
  delete globalThis.__box;
  assert.throws(() => mock.timers.enable(), /mock\\.timers\\(\\) isn't included/);
  assert.throws(() => send.mock.accessCount(), /isn't included/);
  assert.throws(() => mock.method({ a: 1 }, 'a'), { code: 'ERR_INVALID_ARG_VALUE' });
});`;
    const scenario = { aws: { ses: { verified: ['example.com'] } } };
    const res = await run(code, { path: 'mock.test.mjs', scenario });
    expect(res.tests.filter((t) => !t.ok).map((t) => [t.name, t.error])).toEqual([]);
    expect(res.tests).toHaveLength(5);
    expect(res.aws.callCount).toBe(0);
    // The next run gets the real (pretend) send() back
    const after = await r.run({ path: 'send.mjs', files: { 'send.mjs': `import { SESv2Client, SendEmailCommand } from '@aws-sdk/client-sesv2';
await new SESv2Client({}).send(new SendEmailCommand({ FromEmailAddress: 'a@example.com', Destination: { ToAddresses: ['b@example.com'] }, Content: { Simple: { Subject: { Data: 's' }, Body: { Text: { Data: 't' } } } } }));` } });
    expect(after.error).toBeNull();
    expect(after.aws.ses.sent).toHaveLength(1);
  });

  it('says so when a file uses a part of node:test it lacks', async () => {
    const res = await run(`import { test } from 'node:test';
test('outer', async (t) => { await t.test('inner', () => {}); });
test('nested', () => { test('inside', () => {}); });`, { path: 'a.test.mjs' });
    expect(res.tests.map((t) => t.error?.message)).toEqual([
      expect.stringMatching(/t\.test\(\) isn't included\. It has: name, fullName, mock/),
      expect.stringMatching(/doesn't run a test created inside another test/),
    ]);
    expect((await run("import test from 'test';")).error.message).toContain("only available as 'node:test'");
    expect((await run("import { run } from 'node:test';")).error.type).toBe('SyntaxError');
  });

  it('supports callbacks, timeouts, skip reasons and a failing hook', async () => {
    const res = await run(`import { test, describe, it, beforeEach } from 'node:test';
test('callback', (t, done) => { setTimeout(done, 5); });
test('too slow', { timeout: 20 }, async () => { await new Promise((r) => setTimeout(r, 300)); });
test('not now', { skip: 'waiting for the API' }, () => {});
test('decides inside', (t) => { t.skip('later'); });
test('throws text', () => { throw 'just text'; });
describe('hook fails', () => {
  beforeEach(() => { throw new Error('hook broke'); });
  it('c', () => {});
});`, { path: 'a.test.mjs' });
    expect(res.tests.map((t) => [t.name, t.ok, t.skipped, t.error?.message ?? null])).toEqual([
      ['callback', true, false, null],
      ['too slow', false, false, 'test timed out after 20ms'],
      ['not now', true, true, null],
      ['decides inside', true, true, null],
      ['throws text', false, false, 'just text'],
      ['c', false, false, 'hook broke'],
    ]);
    expect(res.stdout).toContain('﹣ not now (');
    expect(res.stdout).toContain(' # waiting for the API\n');
    expect(res.stdout).toContain('ℹ cancelled 1\n');
    expect(res.stdout).toContain("\n  'just text'\n");
  });

  it('runs a test typed in the console', async () => {
    await r.reset({ scenario: {} });
    const res = await r.cell({ source: "import test from 'node:test';\nimport assert from 'node:assert/strict';\ntest('in the console', () => assert.equal(1 + 1, 2));" });
    expect(res.stdout).toMatch(/^✔ in the console \(/);
    expect(res.tests).toHaveLength(1);
    const failed = await r.cell({ source: "import assert from 'node:assert/strict';\nassert.equal(1 + 1, 3)" });
    expect(failed.stderr).toContain('Uncaught AssertionError [ERR_ASSERTION]: Expected values to be strictly equal:\n\n2 !== 3\n');
  });

  it('lets a check run the same tests against other versions of the code', async () => {
    const tests = `import test from 'node:test';
import assert from 'node:assert/strict';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';
import { double } from './math.mjs';
test('doubles', () => assert.equal(double(4), 8));
test('nothing to check', () => { double(4); });
test('reaches AWS', async () => { await DynamoDBDocumentClient.from(new DynamoDBClient({})).send(new PutCommand({ TableName: 'T', Item: { id: 'x' } })); });`;
    const res = await run(tests, {
      path: 'math.test.mjs',
      extra: { 'math.mjs': MATH },
      scenario: { aws: { dynamodb: { T: { key: ['id'], items: [] } } } },
      probe: `const summary = ({ pass, fail, error, tests, aws }) => ({ pass, fail, error, names: tests.filter((t) => !t.ok).map((t) => t.name), items: aws.dynamodb.T.length, calls: aws.callCount });
return {
  right: summary(await practice.runTests({ path: 'math.test.mjs' })),
  bug: summary(await practice.runTests({ path: 'math.test.mjs', files: { 'math.mjs': 'export const double = (n) => n + 2;' } })),
  broken: summary(await practice.runTests({ path: 'math.test.mjs', files: { 'math.mjs': 'export const triple = 3;' } })),
  output: practice.output(),
};`,
    });
    expect(res.probe.error).toBeUndefined();
    expect(res.probe.value).toEqual({
      right: { pass: 3, fail: 0, error: null, names: [], items: 1, calls: 1 }, // each run starts from the scenario's AWS
      bug: { pass: 2, fail: 1, error: null, names: ['doubles'], items: 1, calls: 1 },
      broken: { pass: 0, fail: 0, error: { name: 'SyntaxError', message: expect.any(String) }, names: [], items: 0, calls: 0 },
      output: '',
    });
    // What the learner sees is their own run, not the check's
    expect(res.stdout.match(/ℹ tests 3/g)).toHaveLength(1);
  });

  it('agrees with Node on the edges: falsy throws, done() misuse, deep equality, ambiguous throws()', async () => {
    const res = await run(`import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import loose from 'node:assert';
test('throws null', () => { throw null; });
test('rejects with nothing', () => Promise.reject());
test('callback and promise', async (t, done) => { done(); });
test('done twice', (t, done) => { done(); done(); });
test('message taken for the expected error', () => { assert.throws(() => { throw new Error('abc'); }, 'abc'); });
test('rejects: the same', async () => { await assert.rejects(Promise.reject(new Error('abc')), 'abc'); });
test('loose notEqual(NaN, NaN)', () => { loose.notEqual(NaN, NaN); });
test('two objects that differ', () => { assert.equal({ ok: true }, { ok: false }); });
test('symbol keys count', () => { const k = Symbol('k'); assert.deepEqual({ [k]: 1 }, { [k]: 2 }); });
test('URLs differ', () => { assert.deepEqual(new URL('https://a.example/x'), new URL('https://a.example/y')); });
test('boxed numbers differ', () => { assert.deepEqual(new Number(1), new Number(2)); });
test('these pass', () => {
  assert.deepEqual(new Map([[{ k: 1 }, 'v']]), new Map([[{ k: 1 }, 'v']]));
  loose.deepEqual(new Map([[1, 'a']]), new Map([['1', 'a']]));
  const f = mock.fn(function original(a, b) {});
  assert.equal(f.length, 2);
  assert.throws(() => f.mock.mockImplementationOnce(() => 1, -1), { code: 'ERR_OUT_OF_RANGE' });
  assert.throws(() => mock.fn(() => {}, { times: 0 }), { code: 'ERR_OUT_OF_RANGE' });
  assert.equal(typeof test.describe, 'function');
  assert.equal(test.mock, mock);
});`);
    const verdicts = Object.fromEntries(res.tests.map((t) => [t.name, t.ok]));
    expect(verdicts).toEqual({
      'throws null': false, 'rejects with nothing': false, 'callback and promise': false, 'done twice': false, 'message taken for the expected error': false,
      'rejects: the same': false, 'loose notEqual(NaN, NaN)': false, 'two objects that differ': false, 'symbol keys count': false, 'URLs differ': false,
      'boxed numbers differ': false, 'these pass': true,
    });
    expect(res.stdout).toContain("  'passed a callback but also returned a Promise'");
    expect(res.stdout).toContain("  'callback invoked multiple times'");
    expect(res.stdout).toContain('TypeError [ERR_AMBIGUOUS_ARGUMENT]: The "error/message" argument is ambiguous. The error message "abc" is identical to the message.');
    expect(res.stdout).toContain('Expected "actual" to be reference-equal to "expected":');
    expect(res.exitCode).toBe(1);
  });

  it('imports a file with import() too, and a timer left over from one run does not hold up the next', async () => {
    const dynamic = await r.run({ path: 'a.test.mjs', files: { 'math.mjs': MATH, 'a.test.mjs': "import test from 'node:test';\nimport assert from 'node:assert/strict';\nconst { double } = await import('./math.mjs');\ntest('doubles', () => assert.equal(double(2), 4));" } });
    expect(dynamic.error).toBeNull();
    expect(dynamic.tests.map((t) => t.ok)).toEqual([true]);
    // a test starts a timer and doesn't wait; the check's runs (runTests) leave it behind
    const leaky = "import test from 'node:test';\ntest('leaves a timer', () => { setTimeout(() => {}, 30); });";
    await r.run({ path: 'b.test.mjs', files: { 'b.test.mjs': leaky }, probe: "await practice.runTests({ path: 'b.test.mjs' }); return 1;" });
    const started = Date.now();
    const next = await r.run({ path: 'c.test.mjs', files: { 'c.test.mjs': "import test from 'node:test';\ntest('quick', () => {});" } });
    expect(next.stdout).not.toContain('still waiting');
    expect(Date.now() - started).toBeLessThan(3000);
  });

  it('type-checks a TypeScript test file', async () => {
    const res = await run(`import { test, describe, beforeEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { SESv2Client, SendEmailCommand } from '@aws-sdk/client-sesv2';
import { double } from './math.js';

const send = mock.method(SESv2Client.prototype, 'send', async () => ({ MessageId: 'test' }));
beforeEach(() => send.mock.resetCalls());

describe('double', () => {
  test('doubles', async (t) => {
    const n: number = double(4);
    assert.equal(n, 8);
    assert.deepEqual([n], [8]);
    const spy = t.mock.fn((a: number) => a + 1);
    assert.equal(spy(1), 2);
    const args: [number] = spy.mock.calls[0].arguments;
    assert.equal(args[0], 1);
    await new SESv2Client({}).send(new SendEmailCommand({ FromEmailAddress: 'a@example.com', Destination: { ToAddresses: ['b@example.com'] }, Content: { Simple: { Subject: { Data: 's' }, Body: { Text: { Data: 't' } } } } }));
    assert.equal(send.mock.callCount(), 1);
    await assert.rejects(Promise.reject(new TypeError('no')), { name: 'TypeError' });
    assert.throws(() => { throw new TypeError('no'); }, TypeError);
    assert.match('abc', /b/);
  });
  test.skip('later', () => {});
  test('to do', { todo: true });
});`, { path: 'math.test.ts', extra: { 'math.ts': 'export const double = (n: number): number => n * 2;' } });
    expect(res.diagnostics).toEqual([]);
    expect(res.tests.map((t) => [t.name, t.ok])).toEqual([['doubles', true], ['later', true], ['to do', true]]);

    const wrong = await run(`import { test } from 'node:test';
import assert from 'node:assert/strict';
test('wrong', () => { assert.equal(1); assert.matches('a', /a/); });
test(42);`, { path: 'bad.test.ts' });
    expect(wrong.diagnostics.map((d) => d.code).sort()).toEqual([2551, 2554, 2769]);
  }, 30000);

  it('warns, as Node does, when an assert.rejects nobody awaited fails after its test got its mark', async () => {
    const res = await run(`import { test } from 'node:test';
import assert from 'node:assert/strict';
test('forgot await', () => { assert.rejects(Promise.resolve('fine')); });
test('awaited', async () => { await assert.rejects(Promise.reject(new Error('no'))); });
test('awaited and failing', async () => { await assert.rejects(Promise.resolve('fine')); });`, { path: 'late.test.mjs' });
    expect(res.tests.map((t) => [t.name, t.ok])).toEqual([['forgot await', true], ['awaited', true], ['awaited and failing', false]]);
    // copied from Node.js 22.23 (the warning sits above the summary, and the run exits with 1)
    expect(res.stdout).toContain('✔ forgot await (');
    expect(res.stdout).toContain('ℹ Error: Test "forgot await" at late.test.mjs:3:1 generated asynchronous activity after the test ended. This activity created the error "AssertionError [ERR_ASSERTION]: Missing expected rejection." and would have caused the test to fail, but instead triggered an unhandledRejection event.\nℹ tests 3\n');
    expect(res.stdout.match(/generated asynchronous activity/g)).toHaveLength(1);

    const only = await run(`import { test } from 'node:test';
import assert from 'node:assert/strict';
test('forgot await', () => { assert.rejects(Promise.resolve('fine')); });`, { path: 'late.test.mjs' });
    expect(only.tests).toMatchObject([{ name: 'forgot await', ok: true }]);
    expect(only.stdout).toContain('ℹ pass 1\nℹ fail 0\n');
    expect(only.exitCode).toBe(1);
    // and nothing is left over for the next run
    const next = await run("import test from 'node:test';\ntest('fine', () => {});", { path: 'late.test.mjs' });
    expect(next.exitCode).toBe(0);
    expect(next.stdout).not.toContain('asynchronous activity');
  });

  it('a describe() whose callback throws fails that suite, and the rest of the file still runs', async () => {
    const res = await run(`import { test, describe } from 'node:test';
test('before it', () => {});
describe('g', () => { throw new Error('describe broke'); });
describe('h', () => { test('still runs', () => {}); });`, { path: 'd.test.mjs' });
    expect(res.error).toBeNull();
    expect(res.tests.map((t) => [t.suite, t.name, t.ok])).toEqual([['', 'before it', true], ['h', 'still runs', true]]);
    expect(res.exitCode).toBe(1);
    const shape = res.stdout.replace(/\(\d+(\.\d+)?ms\)/g, '(1ms)');
    expect(shape).toContain('✔ before it (1ms)\n✖ g (1ms)\n▶ h\n  ✔ still runs (1ms)\n✔ h (1ms)\nℹ tests 2\nℹ suites 2\nℹ pass 2\nℹ fail 0\n');
    expect(shape).toContain('✖ failing tests:\n\ntest at d.test.mjs:3:1\n✖ g (1ms)\n  Error: describe broke\n');
  });

  it('explains assert.CallTracker instead of "is not a constructor"', async () => {
    const res = await run("import assert from 'node:assert';\ntry { new assert.CallTracker(); } catch (e) { console.log(e.message); }");
    expect(res.stdout).toMatch(/assert\.CallTracker\(\) isn't included\. It has: ok, equal/);
  });
});
