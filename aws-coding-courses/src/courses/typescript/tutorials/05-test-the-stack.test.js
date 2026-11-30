// Tutorial 5's checks, tried the way learners will try them: for each practice
// step, wrong answers that must not pass (with the feedback they should get)
// and right answers written in other styles than the one shown, which must
// pass. Also: every planted copy compiles without a type error and differs
// from the right file, each check stays well under a second, and every ```ts
// block of the lesson text runs in the practice console.
import { describe, it, expect } from 'vitest';
import { nodeRunner, prepareFiles, transpile } from '../../../engine/js/nodeJs';
import tutorial, { BUCKET_BUGS, TABLE_BUGS, PERMISSION_BUGS, HANDLER_BUGS } from './05-test-the-stack';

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

// One press of the first file's Run button, as the page does it: every file
// (hidden ones included) goes to the compiler, the file runs, then the probe
// and the check
const press = async (id, changed = {}) => {
  const s = step(id);
  const sources = Object.fromEntries(s.files.map((f) => [f.path, changed[f.path] ?? f.starter ?? '']));
  await jsr.reset({ scenario: typeof s.scenario === 'function' ? s.scenario() : s.scenario });
  const prepared = await prepareFiles(sources);
  const result = await jsr.run({ path: s.files[0].path, files: prepared.files, lineMaps: prepared.lineMaps, probe: s.probe });
  const started = performance.now();
  const again = await jsr.run({ path: s.files[0].path, files: prepared.files, lineMaps: prepared.lineMaps, probe: s.probe });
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
  describe(`test-the-stack / ${id}`, () => {
    for (const [name, expected, changed] of cases) {
      it(name, async () => {
        const files = typeof changed === 'string' ? { [file]: changed } : changed;
        const { verdict, result, ms, diagnostics } = await press(id, files);
        expectVerdict(name, verdict, expected, `${diagnostics.map((d) => d.text).join('\n')}\n${result.stdout}\n${result.stderr}\n${JSON.stringify(result.probe)}`);
        // The check reruns the tests a few times: it must stay well under a second
        expect(ms).toBeLessThan(1000);
      });
    }
  });
};

// ---------------------------------------------------------------------------
// The bucket
// ---------------------------------------------------------------------------

const B = solutionOf('bucket-tests', 'bucket.test.ts');
const B_HEAD = B.slice(0, B.indexOf("test('the stack has one bucket'"));
const FOUR_TRUE = '{ BlockPublicAcls: true, BlockPublicPolicy: true, IgnorePublicAcls: true, RestrictPublicBuckets: true }';
const SSE = "{ ServerSideEncryptionConfiguration: [{ ServerSideEncryptionByDefault: { SSEAlgorithm: 'AES256' } }] }";

run('bucket-tests', 'bucket.test.ts', [
  ['the answer passes', 'PASS', B],
  ['the starter (only a count) is not enough', /BlockPublicPolicy were turned off/, starterOf('bucket-tests', 'bucket.test.ts')],
  ['no test at all', /No test ran/, B_HEAD],
  ['a test with no assertion', /turned off/, `${B_HEAD}test('the bucket is safe', () => {});\n`],
  ['anyValue() where the values matter', /turned off/, `${B_HEAD}test('safe', () => {
  template.hasResourceProperties('AWS::S3::Bucket', { PublicAccessBlockConfiguration: Match.anyValue(), BucketEncryption: Match.anyValue() });
});\n`],
  ['an empty pattern', /turned off/, `${B_HEAD}test('safe', () => { template.hasResourceProperties('AWS::S3::Bucket', Match.objectLike({})); });\n`],
  ['a try/catch that swallows the failure', /turned off/, edit(B, ['  template.hasResourceProperties(\'AWS::S3::Bucket\', {\n    PublicAccessBlockConfiguration', '  try { template.hasResourceProperties(\'AWS::S3::Bucket\', {\n    PublicAccessBlockConfiguration'],
    ['      RestrictPublicBuckets: true,\n    },\n  });', '      RestrictPublicBuckets: true,\n    },\n  }); } catch { /* fine */ }'])],
  ['three of the four settings', /IgnorePublicAcls were turned off/, swap(B, '      IgnorePublicAcls: true,\n', '')],
  ['public access only', /encryption/, `${B_HEAD}test('blocked', () => { template.hasResourceProperties('AWS::S3::Bucket', { PublicAccessBlockConfiguration: ${FOUR_TRUE} }); });\n`],
  ['a test that agrees with a weakened stack in the editor', /as it was given/, {
    'bucket.test.ts': swap(B, 'BlockPublicPolicy: true', 'BlockPublicPolicy: false'),
    'study-stack.ts': BUCKET_BUGS['policy-off'],
  }],
  ['right: one flat test, with Match.objectEquals', 'PASS', `${B_HEAD}test('the exports bucket is private and encrypted', () => {
  template.hasResourceProperties('AWS::S3::Bucket', { PublicAccessBlockConfiguration: Match.objectEquals(${FOUR_TRUE}), BucketEncryption: ${SSE} });
});\n`],
  ['right: t.assert from the test context', 'PASS', `${B_HEAD}test('private and encrypted', (t) => {
  const [bucket]: any[] = Object.values(template.findResources('AWS::S3::Bucket'));
  t.assert.equal(Object.keys(bucket.Properties.PublicAccessBlockConfiguration).filter((k) => bucket.Properties.PublicAccessBlockConfiguration[k] === true).length, 4);
  t.assert.equal(bucket.Properties.BucketEncryption.ServerSideEncryptionConfiguration[0].ServerSideEncryptionByDefault.SSEAlgorithm, 'AES256');
});\n`],
  ['right: the template from app.synth().getStackByName()', 'PASS', `import { test } from 'node:test';
import assert from 'node:assert/strict';
import { App } from 'aws-cdk-lib';
import { StudyStack } from './study-stack.js';

const app = new App();
new StudyStack(app, 'Study');
const resources = Object.values(app.synth().getStackByName('Study').template.Resources);
test('private and encrypted', () => {
  const [bucket] = resources.filter((r) => r.Type === 'AWS::S3::Bucket');
  assert.deepStrictEqual(bucket.Properties?.PublicAccessBlockConfiguration, ${FOUR_TRUE});
  assert.deepStrictEqual(bucket.Properties?.BucketEncryption, ${SSE});
});
`],
  ['right: findResources and assert.deepStrictEqual, with describe/it', 'PASS', `import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { App } from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { StudyStack } from './study-stack.js';

describe('the exports bucket', () => {
  const buckets = Object.values(Template.fromStack(new StudyStack(new App(), 'Study')).findResources('AWS::S3::Bucket'));
  it('is the only one', () => assert.equal(buckets.length, 1));
  it('blocks public access', () => assert.deepStrictEqual(buckets[0].Properties.PublicAccessBlockConfiguration, ${FOUR_TRUE}));
  it('is encrypted', () => assert.equal(buckets[0].Properties.BucketEncryption.ServerSideEncryptionConfiguration[0].ServerSideEncryptionByDefault.SSEAlgorithm, 'AES256'));
});
`],
]);

// ---------------------------------------------------------------------------
// The fix, test first
// ---------------------------------------------------------------------------

const S = solutionOf('keep-prod-data', 'study-stack.ts');
const S_START = starterOf('keep-prod-data', 'study-stack.ts');
const R = starterOf('keep-prod-data', 'retention.test.ts');
const typedOnly = (stack) => edit(stack, ['export class StudyStack extends Stack {\n  constructor(scope: Construct, id: string, props?: StackProps) {',
  "export interface StudyStackProps extends StackProps {\n  stage: 'dev' | 'prod';\n}\n\nexport class StudyStack extends Stack {\n  constructor(scope: Construct, id: string, props: StudyStackProps) {"]);

describe('test-the-stack / keep-prod-data', () => {
  const cases = [
    ['the answer passes', 'PASS', { 'study-stack.ts': S }],
    ['the starter: type errors first', /TypeScript still reports .* the stack needs an interface/, {}],
    ['typed props, but everything still DESTROY', /6 tests still fail|3 of 6 tests still fail/, { 'study-stack.ts': typedOnly(S_START) }],
    ['RETAIN everywhere: dev keeps its data too', /3 of 6 tests still fail/, { 'study-stack.ts': typedOnly(S_START).split('RemovalPolicy.DESTROY').join('RemovalPolicy.RETAIN') }],
    ['only the table fixed', /tests still fail/, { 'study-stack.ts': swap(typedOnly(S_START), "      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,\n      removalPolicy: RemovalPolicy.DESTROY,", "      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,\n      removalPolicy: props.stage === 'prod' ? RemovalPolicy.RETAIN : RemovalPolicy.DESTROY,") }],
    ['the dev tests deleted, RETAIN everywhere', /retention\.test\.ts has changed/, {
      'study-stack.ts': typedOnly(S_START).split('RemovalPolicy.DESTROY').join('RemovalPolicy.RETAIN'),
      'retention.test.ts': swap(R, "\n  test(`dev removes its ${type} with the stack`, () => {\n    templateFor('dev').hasResource(type, REMOVED);\n  });\n", '\n'),
    }],
    ['stage as any string', /'dev' \| 'prod'/, { 'study-stack.ts': swap(S, "stage: 'dev' | 'prod';", 'stage: string;') }],
    ['stage as any string, the union only in a comment', /'dev' \| 'prod'/, { 'study-stack.ts': swap(S, "stage: 'dev' | 'prod';", "stage: string; // 'dev' | 'prod'") }],
    ['the interface written, but the constructor takes any', /props: StudyStackProps/, { 'study-stack.ts': swap(S, 'props: StudyStackProps)', 'props: any)') }],
    ['right: applyRemovalPolicy() on each construct', 'PASS', { 'study-stack.ts': S.replace(/      removalPolicy,\n/g, '')
      .replace('    const fn = new lambda.Function', '    exportsBucket.applyRemovalPolicy(removalPolicy);\n    table.applyRemovalPolicy(removalPolicy);\n    const fn = new lambda.Function')
      .replace('    const client = pool.addClient', '    pool.applyRemovalPolicy(removalPolicy);\n    const client = pool.addClient') }],
    ['right: a type alias and if/else', 'PASS', { 'study-stack.ts': edit(S, ["export interface StudyStackProps extends StackProps {\n  stage: 'dev' | 'prod';\n}", "export type StudyStackProps = StackProps & { stage: 'prod' | 'dev' };"],
      ["    const removalPolicy = props.stage === 'prod' ? RemovalPolicy.RETAIN : RemovalPolicy.DESTROY;", "    let removalPolicy = RemovalPolicy.DESTROY;\n    if (props.stage === 'prod') removalPolicy = RemovalPolicy.RETAIN;"]) }],
  ];
  for (const [name, expected, changed] of cases) {
    it(name, async () => {
      const { verdict, result, ms, diagnostics } = await press('keep-prod-data', changed);
      expectVerdict(name, verdict, expected, `${diagnostics.map((d) => d.text).join('\n')}\n${result.stdout}\n${JSON.stringify(result.probe)}`);
      expect(ms).toBeLessThan(1000);
    });
  }

  it('the starter is red: type errors and failing tests', async () => {
    const { result, diagnostics } = await press('keep-prod-data');
    expect(diagnostics.map((d) => d.code)).toContain(2353); // 'stage' does not exist in type 'StackProps'
    expect(result.tests.filter((t) => !t.ok).length).toBe(3); // the prod tests (dev's are right already)
  });
});

// ---------------------------------------------------------------------------
// The table
// ---------------------------------------------------------------------------

const T = solutionOf('table-tests', 'table.test.ts');
const T_HEAD = T.slice(0, T.indexOf("describe('the progress table'"));
const KEYS = "[{ AttributeName: 'userId', KeyType: 'HASH' }, { AttributeName: 'deckId', KeyType: 'RANGE' }]";

run('table-tests', 'table.test.ts', [
  ['the answer passes', 'PASS', T],
  ['the starter has no tests yet', /No test ran/, starterOf('table-tests', 'table.test.ts')],
  ['keys found with arrayWith: one key is enough to pass', /without the sort key/, swap(T, `      KeySchema: [
        { AttributeName: 'userId', KeyType: 'HASH' },
        { AttributeName: 'deckId', KeyType: 'RANGE' },
      ],
      AttributeDefinitions: Match.arrayWith([
        { AttributeName: 'userId', AttributeType: 'S' },
        { AttributeName: 'deckId', AttributeType: 'S' },
      ]),`, "      KeySchema: Match.arrayWith([{ AttributeName: 'userId', KeyType: 'HASH' }]),")],
  ['right: ProvisionedThroughput absent is enough for billing', 'PASS', swap(T, "      BillingMode: 'PAY_PER_REQUEST',\n", '')],
  ['no key test', /keys were swapped/, swap(T, `      KeySchema: [
        { AttributeName: 'userId', KeyType: 'HASH' },
        { AttributeName: 'deckId', KeyType: 'RANGE' },
      ],
      AttributeDefinitions: Match.arrayWith([
        { AttributeName: 'userId', AttributeType: 'S' },
        { AttributeName: 'deckId', AttributeType: 'S' },
      ]),`, '')],
  ['no billing test', /billingMode/, swap(T, `  test('is billed per request', () => {
    prod.hasResourceProperties('AWS::DynamoDB::Table', {
      BillingMode: 'PAY_PER_REQUEST',
      ProvisionedThroughput: Match.absent(),
    });
  });
`, '')],
  ['the prod test built on the dev stack', /fails although study-stack\.ts is right/, swap(T, "  const prod = templateFor('prod');", "  const prod = templateFor('dev');")],
  ['the dev test built on the prod stack (and expecting Retain)', /retain-in-dev|dev kept its table/, swap(T, "templateFor('dev').hasResource('AWS::DynamoDB::Table', { DeletionPolicy: 'Delete' });", "templateFor('prod').hasResource('AWS::DynamoDB::Table', { DeletionPolicy: 'Retain' });")],
  ['DeletionPolicy looked for among the properties', /next to Properties/, swap(T, "    prod.hasResource('AWS::DynamoDB::Table', { DeletionPolicy: 'Retain', UpdateReplacePolicy: 'Retain' });", "    prod.hasResourceProperties('AWS::DynamoDB::Table', { DeletionPolicy: 'Retain' });")],
  ['a swallowed failure', /keys were swapped/, swap(T, `  test('has the keys the function reads: userId, then deckId', () => {
    prod.hasResourceProperties`, `  test('has the keys the function reads: userId, then deckId', () => {
    try { prod.hasResourceProperties`).replace("        { AttributeName: 'deckId', AttributeType: 'S' },\n      ]),\n    });", "        { AttributeName: 'deckId', AttributeType: 'S' },\n      ]),\n    }); } catch {}")],
  ['right: flat tests, a beforeEach, findResources and assert', 'PASS', `${T_HEAD}import assert from 'node:assert/strict';
import { beforeEach } from 'node:test';

let table: { [key: string]: any };
beforeEach(() => {
  [table] = Object.values(templateFor('prod').findResources('AWS::DynamoDB::Table'));
});

test('keys', () => { assert.deepStrictEqual(table.Properties.KeySchema, ${KEYS}); });
test('billing', () => { assert.equal(table.Properties.BillingMode, 'PAY_PER_REQUEST'); });
test('prod keeps it', () => { assert.equal(table.DeletionPolicy, 'Retain'); assert.equal(table.UpdateReplacePolicy, 'Retain'); });
test('dev deletes it', () => {
  const [devTable] = Object.values(templateFor('dev').findResources('AWS::DynamoDB::Table'));
  assert.equal(devTable.DeletionPolicy, 'Delete');
});
`],
  ['right: keys without KeyType, but in order, and nested objectLike', 'PASS', swap(T, `      KeySchema: [
        { AttributeName: 'userId', KeyType: 'HASH' },
        { AttributeName: 'deckId', KeyType: 'RANGE' },
      ],`, "      KeySchema: [Match.objectLike({ AttributeName: 'userId' }), Match.objectLike({ AttributeName: 'deckId' })],")],
]);

// ---------------------------------------------------------------------------
// Permissions
// ---------------------------------------------------------------------------

const P = solutionOf('permission-tests', 'permissions.test.ts');
run('permission-tests', 'permissions.test.ts', [
  ['the answer passes', 'PASS', P],
  ['the starter has no tests yet', /No test ran/, starterOf('permission-tests', 'permissions.test.ts')],
  ['statements with arrayWith', /second statement/, edit(P, ['      Statement: [\n        {', '      Statement: Match.arrayWith([\n        {'], ['        },\n      ],\n    },\n  });\n});\n\ntest(\'every route', '        },\n      ]),\n    },\n  });\n});\n\ntest(\'every route'])],
  ['actions with arrayWith', /DeleteItem/, swap(P, "Action: ['dynamodb:GetItem', 'dynamodb:Query', 'dynamodb:PutItem'],", "Action: Match.arrayWith(['dynamodb:GetItem', 'dynamodb:Query', 'dynamodb:PutItem']),")],
  ['no resource in the pattern', /every table in the account/, swap(P, "          Resource: [{ 'Fn::GetAtt': [tableId, 'Arn'] }],\n", '')],
  ['routes: a typo in the type, and no count', /PUT \/progress\/\{deckId\}` had no authorizer/, edit(P, ["template.findResources('AWS::ApiGatewayV2::Route')", "template.findResources('AWS::ApiGateway::Route')"], ['  assert.equal(Object.keys(routes).length, 3);\n', ''])],
  ['environment: anyValue', /ADMIN_PASSWORD/, swap(P, "Variables: Match.objectEquals({ TABLE_NAME: { Ref: tableId }, STAGE: 'prod' }),", 'Variables: Match.anyValue(),')],
  ['environment: objectLike lets more in', /ADMIN_PASSWORD/, swap(P, 'Match.objectEquals(', 'Match.objectLike(')],
  ['right: allResourcesProperties for the routes, names for the secrets', 'PASS', edit(P,
    [`  const routes = template.findResources('AWS::ApiGatewayV2::Route');
  assert.equal(Object.keys(routes).length, 3);
  for (const route of Object.values(routes)) {
    assert.equal(route.Properties.AuthorizationType, 'JWT', \`\${route.Properties.RouteKey} is open to anyone\`);
  }`, `  template.resourceCountIs('AWS::ApiGatewayV2::Route', 3);
  template.allResourcesProperties('AWS::ApiGatewayV2::Route', { AuthorizationType: 'JWT', AuthorizerId: Match.anyValue() });`],
    [`  template.hasResourceProperties('AWS::Lambda::Function', {
    Environment: {
      Variables: Match.objectEquals({ TABLE_NAME: { Ref: tableId }, STAGE: 'prod' }),
    },
  });`, `  for (const fn of Object.values(template.findResources('AWS::Lambda::Function'))) {
    for (const name of Object.keys(fn.Properties.Environment?.Variables ?? {})) {
      assert.doesNotMatch(name, /SECRET|PASSWORD|TOKEN|API_?KEY/i);
    }
  }`])],
  ['right: no route with AuthorizationType NONE', 'PASS', edit(P,
    [`  const routes = template.findResources('AWS::ApiGatewayV2::Route');
  assert.equal(Object.keys(routes).length, 3);
  for (const route of Object.values(routes)) {
    assert.equal(route.Properties.AuthorizationType, 'JWT', \`\${route.Properties.RouteKey} is open to anyone\`);
  }`, `  template.resourceCountIs('AWS::ApiGatewayV2::Route', 3);
  template.resourcePropertiesCountIs('AWS::ApiGatewayV2::Route', { AuthorizationType: 'JWT' }, 3);`])],
]);

// ---------------------------------------------------------------------------
// The handler
// ---------------------------------------------------------------------------

const Hs = solutionOf('handler-test', 'handler.test.ts');
run('handler-test', 'handler.test.ts', [
  ['the answer passes', 'PASS', Hs],
  ['the starter (only the status of a good save)', /isn't JSON were treated as an empty object/, starterOf('handler-test', 'handler.test.ts')],
  ['statuses only', /saved nothing/, Hs.split('\n').filter((l) => !/callCount|command/.test(l)).join('\n')],
  ['no look inside the command', /someone else's userId/, Hs.split('\n').filter((l) => !/command\.input\.Item\?\.userId/.test(l)).join('\n')],
  ['400 instead of 422 accepted', /422/, swap(Hs, 'assert.equal(res.statusCode, 422);', 'assert.ok(res.statusCode && res.statusCode >= 400);')],
  ['the mock line removed', /reached the practice AWS account/, Hs.split('\n').filter((l) => !/callCount|command|mock\.method|beforeEach\(/.test(l)).join('\n')],
  ['a swallowed failure', /isn't JSON/, edit(Hs, ["  const res = await handler(putProgress('aws-basics', 'not json'));", "  try {\n  const res = await handler(putProgress('aws-basics', 'not json'));"],
    ["  assert.equal(JSON.parse(res.body ?? '').code, 'invalid_json');\n  assert.equal(send.mock.callCount(), 0);", "  assert.equal(JSON.parse(res.body ?? '').code, 'invalid_json');\n  assert.equal(send.mock.callCount(), 0);\n  } catch (e) { console.log('never mind', e); }"])],
  ['right: describe/it, deepStrictEqual on the parsed body', 'PASS', `import { describe, it, beforeEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';
import { handler } from './handler.js';
import { putProgress, ANA } from './test-events.js';

const send = mock.method(DynamoDBDocumentClient.prototype, 'send', async () => ({}));

describe('PUT /progress/{deckId}', () => {
  beforeEach(() => send.mock.resetCalls());

  it('saves good progress', async () => {
    const res = await handler(putProgress('aws-basics', '{"position":2,"known":[],"review":["s3"]}'));
    assert.equal(res.statusCode, 200);
    assert.equal(send.mock.callCount(), 1);
    const [command] = send.mock.calls[0].arguments;
    assert.ok(command instanceof PutCommand);
    assert.deepEqual({ userId: command.input.Item?.userId, deckId: command.input.Item?.deckId }, { userId: ANA, deckId: 'aws-basics' });
  });

  it('refuses text that is not JSON', async () => {
    const res = await handler(putProgress('aws-basics', '{oops'));
    assert.deepStrictEqual([res.statusCode, JSON.parse(String(res.body)).code, send.mock.callCount()], [400, 'invalid_json', 0]);
  });

  it('names a field of the wrong kind', async () => {
    const res = await handler(putProgress('aws-basics', JSON.stringify({ position: 1, known: 's3', review: [] })));
    assert.equal(res.statusCode, 422);
    assert.match(String(res.body), /known/);
    assert.equal(send.mock.callCount(), 0);
  });
});
`],
]);

// ---------------------------------------------------------------------------
// The planted copies
// ---------------------------------------------------------------------------

describe('test-the-stack: planted copies', () => {
  const sets = { 'bucket-tests': BUCKET_BUGS, 'table-tests': TABLE_BUGS, 'permission-tests': PERMISSION_BUGS, 'handler-test': HANDLER_BUGS };
  for (const [id, bugs] of Object.entries(sets)) {
    it(`${id}: every copy is a hidden file that compiles with no type error, and differs from the right one`, async () => {
      const s = step(id);
      const hidden = s.files.filter((f) => f.hidden && f.path.startsWith('checks/'));
      expect(hidden.map((f) => f.path).sort()).toEqual(['checks/right.ts', ...Object.keys(bugs).map((n) => `checks/${n}.ts`)].sort());
      const right = hidden.find((f) => f.path === 'checks/right.ts').starter;
      for (const f of hidden) if (f.path !== 'checks/right.ts') expect(f.starter).not.toBe(right);
      const prepared = await prepareFiles(Object.fromEntries(s.files.map((f) => [f.path, f.starter])));
      expect(prepared.diagnostics.map((d) => d.text)).toEqual([]);
    });
  }

  it('the right copy is the file the learner sees', () => {
    for (const id of ['bucket-tests', 'table-tests', 'permission-tests', 'handler-test']) {
      const s = step(id);
      const visible = s.files[1];
      const right = s.files.find((f) => f.path === 'checks/right.ts').starter;
      expect(right.replace(/from '\.\.\//g, "from './")).toBe(visible.starter);
    }
  });
});

// ---------------------------------------------------------------------------
// The ```ts blocks in the lesson text have a Run button: each must run in the
// practice console (a failed assertion only where the text says so)
// ---------------------------------------------------------------------------

describe('test-the-stack: the code in the lesson text runs', () => {
  const blocksOf = (text = '') => [...text.matchAll(/```ts\n([\s\S]*?)\n```/g)].map((m) => m[1]);
  const expected = {
    'first-assertions': [["PublicAccessBlockConfiguration: {", 'BlockPublicAcls: true'], ['Template has 1 resources with type AWS::S3::Bucket, but none match as expected.', '!!', 'Expected true but received false']],
    'deletion-policies': [["DeletionPolicy: 'Retain'"]],
    matchers: [['Notes']],
    'reading-permissions': [['"dynamodb:GetItem"', '"Fn::GetAtt"', '"Roles"']],
  };
  const failing = { 'first-assertions': [1] }; // the bucket that blocks only half

  for (const s of tutorial.steps.filter((x) => x.body && blocksOf(x.body).length)) {
    it(`${s.id}: ${blocksOf(s.body).length} block(s)`, async () => {
      expect(s.runtime).toBe('node');
      expect(s.lang).toBe('ts');
      expect(s.scenario).toBeTruthy();
      expect(Object.keys(expected)).toContain(s.id);
      await jsr.reset({ scenario: s.scenario });
      const blocks = blocksOf(s.body);
      for (const [n, block] of blocks.entries()) {
        const result = await jsr.cell({ source: transpile(block), files: {} });
        const text = result.stdout + result.stderr;
        if ((failing[s.id] || []).includes(n)) expect(result.error?.type, text).toBe('AssertionError');
        else expect(result.error, `${block}\n${text}`).toBeNull();
        for (const want of expected[s.id][n] || []) expect(text).toContain(want);
      }
    });
  }
});

// ---------------------------------------------------------------------------
// What the lesson text tells the learner to do
// ---------------------------------------------------------------------------

describe('test-the-stack: lesson text', () => {
  it('the bucket step\'s console.log tip prints the template and still passes', async () => {
    const line = 'console.log(JSON.stringify(template.toJSON().Resources, null, 2));';
    expect(step('bucket-tests').body).toContain(line);
    const tests = B.replace('const template = Template.fromStack(stack);', `const template = Template.fromStack(stack);\n${line}`);
    expect(tests).toContain(line);
    const { verdict, result } = await press('bucket-tests', { 'bucket.test.ts': tests });
    expect(verdict).toBe(true);
    expect(result.stdout).toContain('"PublicAccessBlockConfiguration"');
    expect(result.stdout).toContain('"BucketEncryption"');
  });

  it('files that only define things check the types instead of printing nothing', () => {
    for (const s of tutorial.steps) {
      for (const f of s.files || []) {
        if (f.hidden || /\.test\.ts$/.test(f.path)) continue;
        expect(f.runLabel, `${s.id} ${f.path}`).toBe('Check the types');
      }
    }
  });

  it('the Build step stages the workflow whether or not the project is its own repository', () => {
    const build = step('build').body;
    expect(build).toContain('git add .github/workflows/typescript-study-api-tests.yml "${WD}"');
    expect(build).not.toContain('"${DIR}"\ngit commit');
  });

  it('the fix step counts the red tests the way its check does', () => {
    const fix = step('keep-prod-data');
    expect(fix.body).toContain('the three prod tests fail');
    expect(fix.success).toContain('three tests go red');
  });
});
