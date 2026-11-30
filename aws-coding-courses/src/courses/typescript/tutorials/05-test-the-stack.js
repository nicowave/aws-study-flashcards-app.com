// Tutorial 5: tests for the infrastructure itself. The CDK stack from
// tutorials 3 and 4 is synthesized in a test and its CloudFormation template
// checked with aws-cdk-lib/assertions, before anything is deployed. Then one
// unit test for Tutorial 4's handler, and the tests in the pipeline.
//
// The TypeScript the learner edits lives in ./test-the-stack/ as real .ts
// files (imported as text), so the starters and answers stay readable.
//
// How the "try" steps that ask for tests are checked (as in JavaScript 6):
// the learner's tests are run again, out of sight, against the stack (or the
// handler) as given, where every test must pass, and against copies with one
// mistake planted in each, where at least one test must fail. The copies are
// hidden .ts files of the step (checks/…), so the real compiler builds them
// with the learner's files; a one-line stand-in at the path the tests import
// (`export * from './checks/….js'`) points the tests at one copy at a time.
// A test with no assertion, an assertion every copy satisfies (a count, an
// anyValue(), an empty objectLike) or a try/catch around the assertion passes
// on every copy, and so doesn't pass the step.
import STACK_START from './test-the-stack/study-stack.start.ts?raw';
import STACK from './test-the-stack/study-stack.ts?raw';
import BUCKET_STARTER from './test-the-stack/bucket.test.start.ts?raw';
import BUCKET_SOLUTION from './test-the-stack/bucket.test.ts?raw';
import RETENTION_TESTS from './test-the-stack/retention.test.ts?raw';
import TABLE_STARTER from './test-the-stack/table.test.start.ts?raw';
import TABLE_SOLUTION from './test-the-stack/table.test.ts?raw';
import PERMISSIONS_STARTER from './test-the-stack/permissions.test.start.ts?raw';
import PERMISSIONS_SOLUTION from './test-the-stack/permissions.test.ts?raw';
import HANDLER_TEST_STARTER from './test-the-stack/handler.test.start.ts?raw';
import HANDLER_TEST_SOLUTION from './test-the-stack/handler.test.ts?raw';
import TEST_EVENTS from './test-the-stack/test-events.ts?raw';
import HANDLER from './typed-api/old-items.ts?raw';
import API_TYPES from './typed-api/rename.api-types.ts?raw';
import { REPOSITORY_CLASS } from './04-typed-api';

// ---------------------------------------------------------------------------
// Planted mistakes: copies of the stack and of the handler, one mistake each
// ---------------------------------------------------------------------------

// Swap one piece of code for another; fails loudly if the code has changed
export const mutate = (source, from, to) => {
  if (!source.includes(from)) throw new Error(`Tutorial 5: this code is no longer in the source: ${from}`);
  return source.replace(from, () => to);
};

const IAM_IMPORT = (source) => mutate(source, "import * as cognito from 'aws-cdk-lib/aws-cognito';\n", "import * as cognito from 'aws-cdk-lib/aws-cognito';\nimport * as iam from 'aws-cdk-lib/aws-iam';\n");
const GRANT = "table.grant(fn, 'dynamodb:GetItem', 'dynamodb:Query', 'dynamodb:PutItem');";
const ROUTES = 'api.addRoutes({ path: \'/progress/{deckId}\', methods: [HttpMethod.GET, HttpMethod.PUT], integration, authorizer });';

// One of the four Block Public Access settings turned off
const blockAllBut = (off) => mutate(STACK_START, 's3.BlockPublicAccess.BLOCK_ALL', `new s3.BlockPublicAccess({ ${
  ['blockPublicAcls', 'blockPublicPolicy', 'ignorePublicAcls', 'restrictPublicBuckets'].map((k) => `${k}: ${k !== off}`).join(', ')} })`);

export const BUCKET_BUGS = {
  'policy-off': blockAllBut('blockPublicPolicy'),
  'restrict-off': blockAllBut('restrictPublicBuckets'),
  'block-acls-off': blockAllBut('blockPublicAcls'),
  'ignore-acls-off': blockAllBut('ignorePublicAcls'),
  'no-block': mutate(STACK_START, '      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,\n', ''),
  unencrypted: mutate(STACK_START, '      encryption: s3.BucketEncryption.S3_MANAGED,\n', ''),
};

export const TABLE_BUGS = {
  'swapped-keys': mutate(mutate(STACK, "partitionKey: { name: 'userId'", "partitionKey: { name: 'deckId'"), "sortKey: { name: 'deckId'", "sortKey: { name: 'userId'"),
  'no-sort-key': mutate(STACK, "      sortKey: { name: 'deckId', type: dynamodb.AttributeType.STRING },\n", ''),
  provisioned: mutate(STACK, '      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,\n', ''),
  'destroy-in-prod': mutate(STACK, "props.stage === 'prod' ? RemovalPolicy.RETAIN : RemovalPolicy.DESTROY", 'RemovalPolicy.DESTROY'),
  'retain-in-dev': mutate(STACK, "props.stage === 'prod' ? RemovalPolicy.RETAIN : RemovalPolicy.DESTROY", 'RemovalPolicy.RETAIN'),
};

export const PERMISSION_BUGS = {
  star: IAM_IMPORT(mutate(STACK, GRANT, "fn.addToRolePolicy(new iam.PolicyStatement({ actions: ['dynamodb:*'], resources: ['*'] }));")),
  'every-action': mutate(STACK, GRANT, 'table.grantReadWriteData(fn);'),
  'delete-too': mutate(STACK, GRANT, "table.grant(fn, 'dynamodb:GetItem', 'dynamodb:Query', 'dynamodb:PutItem', 'dynamodb:DeleteItem');"),
  'every-table': IAM_IMPORT(mutate(STACK, GRANT, "fn.addToRolePolicy(new iam.PolicyStatement({ actions: ['dynamodb:GetItem', 'dynamodb:Query', 'dynamodb:PutItem'], resources: ['*'] }));")),
  'extra-statement': IAM_IMPORT(mutate(STACK, GRANT, `${GRANT}\n    fn.addToRolePolicy(new iam.PolicyStatement({ actions: ['s3:*'], resources: ['*'] }));`)),
  'open-route': mutate(STACK, ROUTES, "api.addRoutes({ path: '/progress/{deckId}', methods: [HttpMethod.GET], integration, authorizer });\n    api.addRoutes({ path: '/progress/{deckId}', methods: [HttpMethod.PUT], integration });"),
  'secret-in-env': mutate(STACK, 'environment: { TABLE_NAME: table.tableName, STAGE: props.stage },', "environment: { TABLE_NAME: table.tableName, STAGE: props.stage, ADMIN_PASSWORD: 'study-hub-2026' },"),
};

// The handler's copies live in checks/, one folder down from the files they import
export const fromChecks = (source) => source.replace(/from '\.\//g, "from '../");
export const HANDLER_BUGS = {
  'accepts-bad-json': mutate(HANDLER, "  } catch {\n    return fail({ kind: 'invalid_json' });\n  }", '  } catch {\n    body = {};\n  }'),
  // (a type guard that lets text through: it still compiles, and "s3" is saved as the list)
  'no-known-check': mutate(HANDLER, "return Array.isArray(value) && value.every((item) => typeof item === 'string');", "return typeof value === 'string' || (Array.isArray(value) && value.every((item) => typeof item === 'string'));"),
  'wrong-status': mutate(HANDLER, "case 'invalid_input': return answer(422,", "case 'invalid_input': return answer(400,"),
  'saves-nothing': mutate(HANDLER, '    await progress.put(item);\n', ''),
  'saves-for-anyone': mutate(HANDLER, '    const item: ProgressItem = { userId,', "    const item: ProgressItem = { userId: 'someone-else',"),
};

// The copies go to the run as hidden files, so the compiler builds them with the learner's
export const hiddenCopies = (right, bugs, prepare = (s) => s) => [
  { path: 'checks/right.ts', starter: prepare(right), hidden: true },
  ...Object.entries(bugs).map(([name, source]) => ({ path: `checks/${name}.ts`, starter: prepare(source), hidden: true })),
];

// ---------------------------------------------------------------------------
// The checks
// ---------------------------------------------------------------------------

// Runs testPath against each copy, with `target` pointing at it: { right: {...}, name: {...} }
export const variantProbe = (testPath, target, names) => `const brief = (r) => ({
  pass: r.pass, fail: r.fail, error: r.error && (r.error.name + ': ' + r.error.message),
  failed: r.tests.filter((t) => !t.ok && !t.skipped && !t.todo).map((t) => t.name), calls: r.aws.callCount,
});
const out = {};
for (const name of ${JSON.stringify(['right', ...names])}) {
  out[name] = brief(await practice.runTests({ path: ${JSON.stringify(testPath)}, files: { ${JSON.stringify(target)}: "export * from './checks/" + name + ".js';" } }));
}
return out;`;

// bugs: [[name, what to tell the learner when their tests don't notice it]]
const judgeTests = ({ result, probe, probeError, files }, testFile, target, bugs, { offline } = {}) => {
  if (probeError || !probe?.right) return null;
  const { right } = probe;
  if (right.error) return result.error ? null : `${testFile} couldn't be loaded (${right.error}). Run the tests to see where.`;
  if (right.pass + right.fail === 0) return `No test ran. A test is a call like \`test('what must be true', () => { ... })\` in ${testFile}.`;
  if (right.fail) {
    // Green on screen, red here: the learner changed the file under test, and the test agrees with the change
    const shown = result.tests || [];
    if (shown.length && shown.every((t) => t.ok || t.skipped || t.todo)) {
      return `"${right.failed[0]}" passes with ${target} as it is in your editor, but fails with ${target} as it was given, and that is the code your tests are checked against. Write the test for the code as it is: press "Start over" above ${target} to get it back, then run the tests again.`;
    }
    // The usual mix-up: an attribute looked for among the properties
    if (/hasResourceProperties\([^;]*(DeletionPolicy|UpdateReplacePolicy)/.test(files?.[testFile] || '')) {
      return `"${right.failed[0]}" fails although ${target} is right. DeletionPolicy and UpdateReplacePolicy sit next to Properties, not inside them, so hasResourceProperties never finds them: use \`hasResource(type, { DeletionPolicy: ... })\`.`;
    }
    return `${right.fail === 1 ? 'One of your tests fails' : `${right.fail} of your tests fail`} although ${target} is right: "${right.failed[0]}". Run the tests and read the failure: the lines marked !! say what the template has where your test expected something else.`;
  }
  if (offline && right.calls) return 'Your tests reached the practice AWS account. On your own computer they would call the real DynamoDB: keep the `mock.method(...)` line at the top of the file, so `send` never leaves the test.';
  for (const [name, message] of bugs) {
    const run = probe[name];
    if (run && !run.fail && !run.error) return message;
  }
  return true;
};

const FOUR = 'Check all four settings of PublicAccessBlockConfiguration, each `true`: BlockPublicAcls, BlockPublicPolicy, IgnorePublicAcls and RestrictPublicBuckets.';
const BUCKET_FEEDBACK = [
  ['policy-off', `Your tests would still pass if BlockPublicPolicy were turned off, so a bucket policy could put every export on the internet. ${FOUR}`],
  ['restrict-off', `Your tests would still pass if RestrictPublicBuckets were turned off, so a public bucket policy, once there, would let anyone in. ${FOUR}`],
  ['block-acls-off', `Your tests would still pass if BlockPublicAcls were turned off, so uploads could make files public with an ACL. ${FOUR}`],
  ['ignore-acls-off', `Your tests would still pass if IgnorePublicAcls were turned off, so public ACLs already on files would work again. ${FOUR}`],
  ['no-block', 'Your tests would still pass if someone deleted the `blockPublicAccess` line. Add a test that the bucket has a PublicAccessBlockConfiguration with all four settings `true`.'],
  ['unencrypted', 'Your tests would still pass if the `encryption` line were deleted. Add a test that the bucket has BucketEncryption with SSEAlgorithm `AES256` (it sits inside a list: `ServerSideEncryptionConfiguration: [{ ServerSideEncryptionByDefault: { SSEAlgorithm: \'AES256\' } }]`).'],
];

const TABLE_FEEDBACK = [
  ['swapped-keys', 'Your tests would still pass if the keys were swapped: deckId as the partition key and userId as the sort key. The function\'s Query asks for one person\'s items, and that would stop working. Check the whole KeySchema, in order: `[{ AttributeName: \'userId\', KeyType: \'HASH\' }, { AttributeName: \'deckId\', KeyType: \'RANGE\' }]`.'],
  ['no-sort-key', 'Your tests would still pass without the sort key, and each person could then keep only one deck. Check the whole KeySchema: a list in a pattern must match the whole list, so both keys have to be in it.'],
  ['provisioned', 'Your tests would still pass if the `billingMode` line were deleted, and the table went back to provisioned capacity, billed every hour. Check `BillingMode: \'PAY_PER_REQUEST\'`.'],
  ['destroy-in-prod', 'Your tests would still pass if prod deleted the table with the stack: the incident, all over again. Build the prod stack (`templateFor(\'prod\')`) and check with `hasResource` that the table has `DeletionPolicy: \'Retain\'`. It isn\'t a property, so `hasResourceProperties` can\'t see it.'],
  ['retain-in-dev', 'Your tests would still pass if dev kept its table too, and every practice deploy left a table behind. Add a test on the dev stack (`templateFor(\'dev\')`) that the table has `DeletionPolicy: \'Delete\'`.'],
];

const PERMISSION_FEEDBACK = [
  ['star', 'Your tests would still pass if the function were allowed `dynamodb:*` on `*`: every action, on every table in the account. Check the policy\'s Statement as a whole list with one statement in it: Action `[\'dynamodb:GetItem\', \'dynamodb:Query\', \'dynamodb:PutItem\']` and Resource `[{ \'Fn::GetAtt\': [tableId, \'Arn\'] }]`.'],
  ['every-action', 'Your tests would still pass with `grantReadWriteData`, which also allows Scan, DeleteItem, BatchWriteItem and more. Check the Action list exactly: `[\'dynamodb:GetItem\', \'dynamodb:Query\', \'dynamodb:PutItem\']`, as a plain list, not inside `Match.arrayWith()`.'],
  ['delete-too', 'Your tests would still pass if the function were also allowed `dynamodb:DeleteItem`, so a bug in it could delete people\'s progress. Check the Action list exactly: `[\'dynamodb:GetItem\', \'dynamodb:Query\', \'dynamodb:PutItem\']`, as a plain list, not inside `Match.arrayWith()`.'],
  ['every-table', 'Your tests would still pass if the three actions were allowed on `*`, every table in the account. Check the Resource too: `[{ \'Fn::GetAtt\': [tableId, \'Arn\'] }]`.'],
  ['extra-statement', 'Your tests would still pass if a second statement gave the function `s3:*` on `*`. `Match.arrayWith()` finds your statement and ignores the rest: write `Statement: [ ... ]` as a plain list, which must match exactly, one statement long.'],
  ['open-route', 'Your tests would still pass if `PUT /progress/{deckId}` had no authorizer, so anyone on the internet could write anyone\'s progress. Check every route: `findResources(\'AWS::ApiGatewayV2::Route\')`, then for each one `assert.equal(route.Properties.AuthorizationType, \'JWT\')`. Check how many routes there are too, so a typo in the type can\'t make the loop run zero times.'],
  ['secret-in-env', 'Your tests would still pass if someone added `ADMIN_PASSWORD` to the function\'s environment variables, where anyone who can read the template or the function\'s settings sees it. Check the variables exactly: `Variables: Match.objectEquals({ TABLE_NAME: { Ref: tableId }, STAGE: \'prod\' })`.'],
];

const HANDLER_FEEDBACK = [
  ['accepts-bad-json', 'Your tests would still pass if a body that isn\'t JSON were treated as an empty object: the caller would get a 422 about `position` instead of being told the body isn\'t JSON. Add a test with the body `\'not json\'` and assert the status is 400 and the code is `\'invalid_json\'`.'],
  ['no-known-check', 'Your tests would still pass if `known` were never checked, and `"s3"` (text, not a list) were saved. Add a test with `known: \'s3\'` that asserts the status is 422 and that `send` was not called: `assert.equal(send.mock.callCount(), 0)`.'],
  ['wrong-status', 'Your tests would still pass if a field of the wrong kind were answered with 400 instead of 422. Assert the status itself: `assert.equal(res.statusCode, 422)`.'],
  ['saves-nothing', 'Your tests would still pass if the handler answered 200 and saved nothing. In the first test, also assert what it sent: `assert.equal(send.mock.callCount(), 1)`, and that the first call\'s command is a `PutCommand`.'],
  ['saves-for-anyone', 'Your tests would still pass if progress were saved under someone else\'s userId. Look inside the command: `const command = send.mock.calls[0].arguments[0];`, check `command instanceof PutCommand`, then `assert.equal(command.input.Item?.userId, ANA)`.'],
];

const typeErrors = (diagnostics, files) => {
  const mine = (diagnostics || []).filter((d) => !d.file || !d.file.startsWith('checks/'));
  if (!mine.length) return null;
  const n = mine.length;
  const where = mine.slice(0, 4).map((d) => `${d.file} line ${d.line}`).join(', ');
  return `TypeScript still reports ${n} error${n === 1 ? '' : 's'} (${where}${n > 4 ? ', …' : ''}). The console shows what ${n === 1 ? 'it says' : 'each one says'}: ${files}`;
};

// The fix step: the tests as given (a hidden copy) must pass against the learner's stack
const RETENTION_COPY = RETENTION_TESTS.replace("from './study-stack.js'", "from '../study-stack.js'");
const RETENTION_PROBE = `const r = await practice.runTests({ path: 'checks/retention.test.ts' });
return { pass: r.pass, fail: r.fail, error: r.error && (r.error.name + ': ' + r.error.message), failed: r.tests.filter((t) => !t.ok).map((t) => t.name) };`;

const checkRetention = ({ result, probe, probeError, diagnostics, files, kind }) => {
  if (kind !== 'run' || probeError || !probe) return null; // (a console line passes no diagnostics)
  const errors = typeErrors(diagnostics, 'start with the props: the tests call `new StudyStack(app, \'Study\', { stage })`, so the stack needs an interface with `stage: \'dev\' | \'prod\'` that extends StackProps, and a constructor that takes it.');
  if (errors) return errors;
  if (probe.error) return result.error ? null : `The tests couldn't load study-stack.ts (${probe.error}). Run them to see where.`;
  if (probe.pass + probe.fail === 0) return null;
  const stack = (files?.['study-stack.ts'] || '').replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, ''); // (code only, not comments)
  const loose = /constructor\s*\([^)]*\bprops\s*\??\s*:\s*(any|StackProps)\b/.test(stack); // (a union nothing uses)
  if (loose || !/'dev'\s*\|\s*'prod'|'prod'\s*\|\s*'dev'/.test(stack)) return 'Give `stage` the type `\'dev\' | \'prod\'`, in an interface that extends StackProps (`export interface StudyStackProps extends StackProps { stage: \'dev\' | \'prod\'; }`), and take it in the constructor (`props: StudyStackProps`), so a copy of the stack can only be dev or prod.';
  if (files?.['retention.test.ts'] !== undefined && files['retention.test.ts'] !== RETENTION_TESTS && probe.fail) {
    return `retention.test.ts has changed, and with the tests as they were given, "${probe.failed[0]}" still fails. The tests say what must be true: fix study-stack.ts, not the tests. ("Start over" above retention.test.ts puts them back.)`;
  }
  if (probe.fail) return `${probe.fail} of ${probe.pass + probe.fail} tests still fail, the first: "${probe.failed[0]}". Make the removal policy depend on the stage: \`const removalPolicy = props.stage === 'prod' ? RemovalPolicy.RETAIN : RemovalPolicy.DESTROY;\`, then use it for the bucket, the table and the user pool.`;
  return true;
};

// ---------------------------------------------------------------------------
// Scenarios
// ---------------------------------------------------------------------------

const ANA = 'f81a2c3e-7b54-4d0a-9c61-3e5d2b8a1f07';
const HANDLER_SCENARIO = () => ({
  env: { TABLE_NAME: 'StudyProgress' },
  aws: { account: '111122223333', region: 'us-east-1', dynamodb: { StudyProgress: { key: ['userId', 'deckId'], types: { userId: 'S', deckId: 'S' }, items: [] } } },
});

// ---------------------------------------------------------------------------
// The tutorial
// ---------------------------------------------------------------------------

const RUN_TESTS = { runLabel: 'Run the tests', command: 'npm test' };
// The other files only define things: running one prints nothing, so its
// button checks the types (the errors print; none means nothing to fix)
const CHECK_TYPES = { runLabel: 'Check the types', command: 'npx tsc --noEmit' };

const tutorial = {
  slug: 'test-the-stack',
  number: 5,
  title: 'Test the stack before it ships',
  situation: 'A teammate cleaned up old stacks with `cdk destroy` and picked the wrong one. The production table went with it, three weeks of everyone\'s progress, because its removal policy was `DESTROY`, copied from a practice stack. It compiled, it deployed, and nobody had a reason to look. You write tests that read the template before anything is deployed, so the next copy-and-paste is a failing test instead of an apology email.',
  level: 'Advanced',
  hours: 6,
  free: false,
  skills: ['infrastructure tests', 'aws-cdk-lib/assertions', 'matchers', 'reading IAM policies', 'typed stack props', 'red, then green', 'unit tests with node:test', 'tests in CI'],
  aws: ['AWS CDK', 'CloudFormation', 'IAM', 'Amazon S3', 'DynamoDB', 'API Gateway', 'Lambda', 'GitHub Actions'],
  overview: 'You\'ll learn why a synthesized template is cheap to test, then write the tests a team relies on: the bucket is never public and always encrypted, the table has the right keys and survives in production, the function may do three things to one table, every route asks who is calling, and no secret sits in an environment variable. You\'ll fix the incident test-first, with typed stack props for dev and prod, add one unit test for Tutorial 4\'s handler, and put the tests in front of every deploy.',
  steps: [
    {
      id: 'it-compiled',
      kind: 'read',
      title: 'It compiled. It deployed. It was wrong.',
      minutes: 10,
      body: `Tutorial 3 showed how much the compiler catches in a CDK app: a misspelled setting, a wrong kind of value, a missing \`handler\`. It can't catch a setting that is the right type and the wrong choice. Each of these compiles without a word:

| The line | What it means |
|---|---|
| \`removalPolicy: RemovalPolicy.DESTROY\` | deleting the stack deletes the table and everything in it |
| \`blockPublicAccess: BlockPublicAccess.BLOCK_ACLS_ONLY\` | a bucket policy can make the bucket public |
| \`partitionKey: { name: 'deckId', ... }, sortKey: { name: 'userId', ... }\` | the keys are swapped, and the function's query stops working |
| \`new PolicyStatement({ actions: ['dynamodb:*'], resources: ['*'] })\` | the function can do anything to any table in the account |

All four are valid TypeScript, and valid CloudFormation. Only the team knows they're wrong, so the team writes it down where a machine can check it: in a test.

### What a test of a stack reads

The CDK turns your stack into a **template**: the CloudFormation JSON that lists each resource, its settings and how the resources refer to each other. You read one in Tutorial 3. Each resource in it has a **logical ID**, the name CloudFormation knows it by (\`Progress46A8DAB4\`: the construct's path, then 8 characters made from that path).

A test of a stack builds the stack in memory, asks for its template, and checks things in it. Each check is an **assertion**: a line that does nothing when what it states is true, and stops the test with a message when it isn't. A test fails when one of its assertions fails.

### Why this is cheap

Making the template runs on your computer: no AWS account, no sign-in, no cost, nothing to clean up. A test file with a dozen tests finishes in a few seconds, most of it spent loading the CDK. Compare that with finding the same mistake after a deploy, which takes minutes and leaves you something to undo. The deleted table here couldn't be undone at all.

That's why these tests go first in the pipeline, before \`cdk deploy\` is allowed to run.

### What these tests can't tell you

A template test checks what you *asked* CloudFormation for. It can't tell you that the deploy will succeed, that the function's code works, or that the API answers. Those need other tests: **unit tests** of the function's code, which you'll write for Tutorial 4's handler near the end, and **integration tests**, which call a deployed copy of the stack. Integration tests are slower and need an AWS account, so teams run them less often. This tutorial is about the first, cheapest line.`,
    },
    {
      id: 'first-assertions',
      kind: 'read',
      runtime: 'node',
      lang: 'ts',
      title: 'Your first assertion on a template',
      minutes: 15,
      body: `The CDK has a module for testing templates: \`aws-cdk-lib/assertions\`. It's part of the \`aws-cdk-lib\` package you already have. Its \`Template\` class takes a stack and makes the template, and has methods that each make one kind of assertion.

Press **Run**:

\`\`\`ts
import { App, Stack } from 'aws-cdk-lib';
import * as s3 from 'aws-cdk-lib/aws-s3';
import { Template } from 'aws-cdk-lib/assertions';

const stack = new Stack(new App(), 'Demo');
new s3.Bucket(stack, 'Exports', { blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL });
const template = Template.fromStack(stack);
template.resourceCountIs('AWS::S3::Bucket', 1);
template.toJSON().Resources
\`\`\`

\`Template.fromStack(stack)\` synthesizes the stack, as \`cdk synth\` would, and keeps the template. \`resourceCountIs\` passed, so it printed nothing; the last line shows the template it read. Two methods do most of the work:

| Method | Passes when |
|---|---|
| \`resourceCountIs(type, n)\` | the template has exactly \`n\` resources of that type |
| \`hasResourceProperties(type, props)\` | at least one resource of that type has those properties |

### Matching is partial, lists are exact

\`hasResourceProperties\` compares your pattern with each resource's \`Properties\`. Objects match **partially**: the resource may have more keys than your pattern, at every depth, and you write only the ones you care about. **Lists** must match **exactly**: the same number of items, in the same order. That difference matters later, when a list of permissions must not grow.

Now a bucket that blocks only half of what it should. Press **Run** and read the failure:

\`\`\`ts
import { App, Stack } from 'aws-cdk-lib';
import * as s3 from 'aws-cdk-lib/aws-s3';
import { Template } from 'aws-cdk-lib/assertions';

const stack = new Stack(new App(), 'Leaky');
new s3.Bucket(stack, 'Exports', { blockPublicAccess: s3.BlockPublicAccess.BLOCK_ACLS_ONLY });
Template.fromStack(stack).hasResourceProperties('AWS::S3::Bucket', {
  PublicAccessBlockConfiguration: { BlockPublicPolicy: true },
});
\`\`\`

The message has the same shape every time:

- the first line says how many resources of that type there are, and that none matched;
- then the closest matches, each as its logical ID and its JSON, with the parts nobody asked about shortened to \`{ ... }\`;
- and a line starting with **\`!!\`** right above each value that was wrong: \`Expected true but received false\`.

Read the \`!!\` lines first. They're the answer to "what's different?".

### Tests: node:test, in TypeScript

A test is a function with a name, given to \`test()\` from \`node:test\`, the test runner built into Node.js:

\`\`\`text
import { test } from 'node:test';

test('the bucket blocks all public access', () => {
  template.hasResourceProperties('AWS::S3::Bucket', { ... });
});
\`\`\`

When an assertion inside fails, it **throws** an error, and the runner marks that test as failed and moves on to the next. \`describe('name', () => { ... })\` groups tests under a heading. On your computer, \`npm test\` runs every test file and prints a report; the **Run the tests** button in the next steps does the same here.

> **Why TypeScript for tests?** The tests import your stack class, so the compiler checks that they build it the way it's meant to be built, with the props it really takes. When the props change, the tests that no longer fit stop compiling.`,
      scenario: {},
    },
    {
      id: 'bucket-tests',
      kind: 'try',
      runtime: 'node',
      title: 'The bucket is never public',
      minutes: 20,
      body: `The study tracker now keeps progress exports, the files behind a "Download my progress" button, in an S3 bucket. \`study-stack.ts\` in the second editor is the team's stack. You don't need to change it.

S3 does two things for every new bucket today: it encrypts new objects with keys S3 manages (**SSE-S3**, \`AES256\` in the template), and it doesn't allow public access. So why test? Because both can be switched off in one line of a stack, and that line compiles. The bucket's **Block Public Access** settings are four switches, and each closes a different door:

| Setting | When \`true\` |
|---|---|
| \`BlockPublicAcls\` | requests that would add a public ACL (an old kind of per-object permission) are refused |
| \`IgnorePublicAcls\` | public ACLs that already exist are ignored |
| \`BlockPublicPolicy\` | a bucket policy that makes the bucket public is refused |
| \`RestrictPublicBuckets\` | if the bucket has a public policy anyway, only AWS services and people in your account get in |

\`BlockPublicAccess.BLOCK_ALL\` sets all four. Look at the template's \`PublicAccessBlockConfiguration\` and \`BucketEncryption\`: add \`console.log(JSON.stringify(template.toJSON().Resources, null, 2));\` under \`const template = …\` in \`bucket.test.ts\` and press **Run the tests**, or read them in the failure messages when your tests fail.

\`bucket.test.ts\` has one finished test as the pattern. It passes, and it would also pass for a public bucket: it only counts. Your tests must fail if someone weakens the bucket.

> **How this step is checked:** your tests are run again, out of sight: once against the stack as it's given, where every test must pass, and then against copies with **one mistake planted in each**, where at least one test must fail. If a mistake gets past your tests, you're told which one.`,
      task: 'Add two tests to `bucket.test.ts`: the bucket blocks all four kinds of public access, and it is encrypted with S3 managed keys (`AES256`). Both must pass on the stack as given, and fail when the bucket is weakened.',
      hint: '`template.hasResourceProperties(\'AWS::S3::Bucket\', { PublicAccessBlockConfiguration: { BlockPublicAcls: true, BlockPublicPolicy: true, IgnorePublicAcls: true, RestrictPublicBuckets: true } });` in one test. In the other: `{ BucketEncryption: { ServerSideEncryptionConfiguration: [{ ServerSideEncryptionByDefault: { SSEAlgorithm: \'AES256\' } }] } }`. That one is a list, so write it as a list with its one item.',
      solution: BUCKET_SOLUTION,
      files: [
        { path: 'bucket.test.ts', starter: BUCKET_STARTER, ...RUN_TESTS },
        { path: 'study-stack.ts', starter: STACK_START, ...CHECK_TYPES },
        ...hiddenCopies(STACK_START, BUCKET_BUGS),
      ],
      scenario: {},
      probe: variantProbe('bucket.test.ts', 'study-stack.ts', Object.keys(BUCKET_BUGS)),
      check: (attempt) => judgeTests(attempt, 'bucket.test.ts', 'study-stack.ts', BUCKET_FEEDBACK),
      success: 'Six copies of the stack, each with the bucket weakened in one line, and your tests failed on every one. A public bucket now has to get past a red test first.',
    },
    {
      id: 'deletion-policies',
      kind: 'read',
      runtime: 'node',
      lang: 'ts',
      title: 'What happens to the data: hasResource and typed props',
      minutes: 12,
      body: `Back to the incident. A construct's \`removalPolicy\` doesn't become a property in the template. It becomes two **resource attributes**, next to \`Properties\`:

- **\`DeletionPolicy\`**: what CloudFormation does with the resource when it's removed from the stack, or the whole stack is deleted. \`Delete\`, the default for most resources, deletes it. \`Retain\` leaves it in the account.
- **\`UpdateReplacePolicy\`**: what it does with the *old* resource when a change replaces it with a new one (a change of the table's keys, for example). \`Delete\` or \`Retain\` again.

| In the CDK | DeletionPolicy | UpdateReplacePolicy |
|---|---|---|
| \`RemovalPolicy.RETAIN\` (the default for tables, buckets and user pools) | \`Retain\` | \`Retain\` |
| \`RemovalPolicy.DESTROY\` | \`Delete\` | \`Delete\` |
| \`RemovalPolicy.RETAIN_ON_UPDATE_OR_DELETE\` | \`RetainExceptOnCreate\` | \`Retain\` |

\`RetainExceptOnCreate\` keeps the resource like \`Retain\`, except when the deploy that created it is rolled back: then the new, empty resource is deleted.

\`hasResourceProperties\` looks only inside \`Properties\`, so it can't see these. **\`hasResource\`** matches the whole resource, attributes included:

\`\`\`ts
import { App, Stack, RemovalPolicy } from 'aws-cdk-lib';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import { Template } from 'aws-cdk-lib/assertions';

const stack = new Stack(new App(), 'Demo');
new dynamodb.Table(stack, 'Notes', { partitionKey: { name: 'noteId', type: dynamodb.AttributeType.STRING }, removalPolicy: RemovalPolicy.RETAIN });
const template = Template.fromStack(stack);
template.hasResource('AWS::DynamoDB::Table', { DeletionPolicy: 'Retain', UpdateReplacePolicy: 'Retain' });
Object.values(template.toJSON().Resources)[0]
\`\`\`

### One class, two copies: typed props

The team runs the same stack twice: **dev**, where people try things and \`cdk destroy\` is routine, and **prod**, where people's progress lives. The difference belongs in one place, a prop the stack is given:

\`\`\`text
export interface StudyStackProps extends StackProps {
  stage: 'dev' | 'prod';
}
\`\`\`

\`extends StackProps\` keeps everything a stack already takes (\`env\`, \`description\`, …) and adds \`stage\`, a union of two literal types, as in Tutorial 3's trust policy: \`'staging'\` or a typo is a compile error. And because \`stage\` isn't optional, a copy of the stack can't be made without saying which one it is. The constructor then takes \`props: StudyStackProps\` instead of \`props?: StackProps\`.

### Red, then green

The usual order for a bug like the incident: first write the test that would have caught it, and run it. It must fail (**red**): a test that passes before the fix proves nothing. Then fix the code until it passes (**green**). The test stays, so the bug can't come back unnoticed.

### One app per template

\`Template.fromStack\` synthesizes the whole app the stack is in. Add a construct to that app afterwards and the next \`Template.fromStack\` on it fails (\`ConstructTreeModifiedAfterSynth\`). So a test that needs a dev and a prod template makes a new \`App\` for each:

\`\`\`text
const templateFor = (stage: 'dev' | 'prod') => Template.fromStack(new StudyStack(new App(), 'Study', { stage }));
\`\`\``,
      scenario: {},
    },
    {
      id: 'keep-prod-data',
      kind: 'try',
      runtime: 'node',
      title: 'Fix the incident, test first',
      minutes: 20,
      body: `\`retention.test.ts\` is the team's new rule, written before the fix: in prod, the table, the bucket and the user pool are kept when the stack is deleted or a resource replaced; in dev, they go with the stack.

Press **Run the tests**. Red twice over: the compiler reports that \`StudyStack\` doesn't take a \`stage\`, and the three prod tests fail, because everything is \`DESTROY\`. That's the incident, in a test.

Now fix \`study-stack.ts\` (the second editor), not the tests.`,
      task: 'Give `StudyStack` typed props: an interface `StudyStackProps` that extends `StackProps` with `stage: \'dev\' | \'prod\'`, taken by the constructor. Use `RemovalPolicy.RETAIN` for the bucket, the table and the user pool in prod, and `RemovalPolicy.DESTROY` in dev, so every test in `retention.test.ts` passes. **Zero type errors**, and the tests unchanged.',
      hint: 'Above the class: `export interface StudyStackProps extends StackProps { stage: \'dev\' | \'prod\'; }`. The constructor: `constructor(scope: Construct, id: string, props: StudyStackProps)`. Then, after `super(...)`: `const removalPolicy = props.stage === \'prod\' ? RemovalPolicy.RETAIN : RemovalPolicy.DESTROY;`, and write `removalPolicy,` in the bucket, the table and the user pool.',
      solution: { 'study-stack.ts': STACK },
      files: [
        { path: 'retention.test.ts', starter: RETENTION_TESTS, ...RUN_TESTS },
        { path: 'study-stack.ts', starter: STACK_START, ...CHECK_TYPES },
        { path: 'checks/retention.test.ts', starter: RETENTION_COPY, hidden: true },
      ],
      scenario: {},
      probe: RETENTION_PROBE,
      check: checkRetention,
      success: 'Green. Look at what the fix took: one prop, one line that decides, and the compiler made sure every copy of the stack says which one it is. If someone copies a practice stack into prod again, three tests go red before `cdk deploy` can run.',
    },
    {
      id: 'matchers',
      kind: 'read',
      runtime: 'node',
      lang: 'ts',
      title: 'Matchers, and tests that can\'t fail',
      minutes: 12,
      body: `Sometimes "partial objects, exact lists" isn't what you mean. A **matcher** is a value from \`Match\` that you put in a pattern, at any depth, to say how that part should be compared:

| Matcher | Matches |
|---|---|
| \`Match.objectLike({ ... })\` | an object with at least these keys (what plain objects do anyway) |
| \`Match.objectEquals({ ... })\` | an object with exactly these keys, no more |
| \`Match.arrayWith([ ... ])\` | a list that contains these items, in this order, with anything around them |
| \`Match.arrayEquals([ ... ])\` | exactly this list (what a plain list does anyway) |
| \`Match.absent()\` | the key isn't there at all |
| \`Match.anyValue()\` | anything except \`null\` or a missing value |
| \`Match.stringLikeRegexp('...')\` | text that matches a regular expression |

Two you'll use often: \`Match.absent()\` to say a setting must *not* be there, and \`Match.arrayWith\` when the order or the other items don't matter:

\`\`\`ts
import { App, Stack } from 'aws-cdk-lib';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import { Template, Match } from 'aws-cdk-lib/assertions';

const stack = new Stack(new App(), 'Demo');
new dynamodb.Table(stack, 'Notes', {
  partitionKey: { name: 'noteId', type: dynamodb.AttributeType.STRING },
  billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
});
const template = Template.fromStack(stack);
template.hasResourceProperties('AWS::DynamoDB::Table', {
  BillingMode: 'PAY_PER_REQUEST',
  ProvisionedThroughput: Match.absent(), // no capacity billed by the hour
  AttributeDefinitions: Match.arrayWith([{ AttributeName: 'noteId', AttributeType: 'S' }]),
});
Object.keys(template.findResources('AWS::DynamoDB::Table'))
\`\`\`

### Reading the template as data

\`findResources(type)\` doesn't assert anything: it returns the matching resources, \`{ logicalId: resource }\`, for you to check with \`node:assert\`, the assertions built into Node.js. Use it when a rule is about *every* resource of a type, or when plain code says it more clearly than a pattern. \`getResourceId(type)\` returns the logical ID of the one resource of a type (and fails if there are none, or several); a test uses it to say "*this* table" in a reference like \`{ 'Fn::GetAtt': [tableId, 'Arn'] }\`.

### Tests that can't fail

A test is only worth something if it fails when the thing it protects breaks. These pass on every version of the stack, broken or not:

- \`resourceCountIs('AWS::S3::Bucket', 1)\` as the only check of a bucket: a public bucket is still one bucket;
- \`Match.anyValue()\` for the very value that matters, or a pattern of \`{}\` (which every resource matches);
- \`Match.arrayWith([...])\` on a list that must not grow, like a policy's statements;
- a \`try { ... } catch {}\` around the assertion, which swallows the failure;
- a test about prod that builds the dev stack.

So when you write a test, break the stack on purpose once and watch the test go red. A test you've never seen fail is a test you can't trust yet. That's also how the next steps check yours.`,
      scenario: {},
    },
    {
      id: 'table-tests',
      kind: 'try',
      runtime: 'node',
      title: 'Pin down the table',
      minutes: 20,
      body: `\`study-stack.ts\` is now the fixed stack, with its \`stage\` prop (it also passes the stage to the function as \`STAGE\`). The function behind the API reads the progress table by person, then deck, so the table's keys aren't a detail: change them and the function's \`Query\` returns nothing.

Write the table's tests in \`table.test.ts\`. \`templateFor\` is ready, and one \`describe\` holds them together.

A table's keys appear twice in the template:

- \`KeySchema\`: which attribute is the partition key (\`KeyType: 'HASH'\`) and which is the sort key (\`'RANGE'\`), in that order;
- \`AttributeDefinitions\`: the type of each key attribute (\`'S'\` for a string).`,
      task: 'Write the four tests in `table.test.ts`: the keys are `userId` (partition) and `deckId` (sort), both strings; the table is billed per request; the prod table is kept when the stack is deleted or the table replaced; the dev table is deleted with its stack.',
      hint: 'Keys: `prod.hasResourceProperties(\'AWS::DynamoDB::Table\', { KeySchema: [{ AttributeName: \'userId\', KeyType: \'HASH\' }, { AttributeName: \'deckId\', KeyType: \'RANGE\' }] })`. Billing: `{ BillingMode: \'PAY_PER_REQUEST\' }`. Kept: `prod.hasResource(\'AWS::DynamoDB::Table\', { DeletionPolicy: \'Retain\', UpdateReplacePolicy: \'Retain\' })`. Dev: `templateFor(\'dev\').hasResource(...)` with `\'Delete\'`.',
      solution: TABLE_SOLUTION,
      files: [
        { path: 'table.test.ts', starter: TABLE_STARTER, ...RUN_TESTS },
        { path: 'study-stack.ts', starter: STACK, ...CHECK_TYPES },
        ...hiddenCopies(STACK, TABLE_BUGS),
      ],
      scenario: {},
      probe: variantProbe('table.test.ts', 'study-stack.ts', Object.keys(TABLE_BUGS)),
      check: (attempt) => judgeTests(attempt, 'table.test.ts', 'study-stack.ts', TABLE_FEEDBACK),
      success: 'Swapped keys, a missing sort key, provisioned billing, a prod table that would be deleted and a dev table that would never go: five planted mistakes, five red tests.',
    },
    {
      id: 'reading-permissions',
      kind: 'read',
      runtime: 'node',
      lang: 'ts',
      title: 'Reading permissions in a template',
      minutes: 12,
      body: `Grants write IAM for you, which is why it's easy never to look at what they wrote. The template has it all. Press **Run**:

\`\`\`ts
import { App, Stack } from 'aws-cdk-lib';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import { Template } from 'aws-cdk-lib/assertions';

const stack = new Stack(new App(), 'Demo');
const table = new dynamodb.Table(stack, 'Notes', { partitionKey: { name: 'noteId', type: dynamodb.AttributeType.STRING } });
const fn = new lambda.Function(stack, 'Reader', {
  runtime: lambda.Runtime.NODEJS_22_X,
  handler: 'index.handler',
  code: lambda.Code.fromInline('export const handler = async () => "hi";'),
});
table.grant(fn, 'dynamodb:GetItem', 'dynamodb:Query');
const template = Template.fromStack(stack);
const [policy] = Object.values(template.findResources('AWS::IAM::Policy'));
console.log(JSON.stringify(policy.Properties, null, 2));
\`\`\`

The grant became an \`AWS::IAM::Policy\` resource attached to the function's role (\`Roles\`). Its \`PolicyDocument\` is the policy itself:

- **\`Statement\`**: a list of rules. Each says **\`Effect\`** (\`Allow\` or \`Deny\`), which **\`Action\`** (the API calls, like \`dynamodb:GetItem\`), and on which **\`Resource\`** (by ARN, the Amazon Resource Name).
- The table's ARN doesn't exist until it's deployed, so the template refers to it: \`{ "Fn::GetAtt": ["Notes…", "Arn"] }\` means "the \`Arn\` attribute of the resource with this logical ID".
- \`*\` in an action or a resource means "all". \`"Resource": "*"\` is every resource of that kind in the account.

\`table.grant(fn, ...actions)\` allows exactly the actions you name. The ready-made grants allow more: \`grantReadData\` allows every read action (Scan included) and \`grantReadWriteData\` adds every write (DeleteItem included). Convenient, and more than a function that reads one item, lists one person's items and saves one needs. The study stack names its three.

### Two more things a reviewer looks for

**Routes without an authorizer.** In the template, a route with an authorizer has \`AuthorizationType: 'JWT'\` and an \`AuthorizerId\`. A route without one has \`AuthorizationType: 'NONE'\`: anyone on the internet can call it.

**Secrets in environment variables.** A function's environment variables are written into the template in plain text, and the Lambda console lists them for anyone allowed to see the function's settings. Settings like a table's name belong there. Passwords and API keys don't: AWS recommends AWS Secrets Manager for them, with the function reading the secret when it runs.`,
      scenario: {},
    },
    {
      id: 'permission-tests',
      kind: 'try',
      runtime: 'node',
      title: 'Who may do what',
      minutes: 25,
      body: `Three tests a security reviewer would ask for, in \`permissions.test.ts\`. The prod template and the table's logical ID (\`tableId\`) are ready.

- **The policy.** The function needs \`GetItem\`, \`Query\` and \`PutItem\` on the progress table, and nothing else. "Nothing else" is the hard part: a pattern that finds your statement still passes when there are more. Write \`Statement\` as a plain list, which must match exactly.
- **The routes.** Every route asks for a signed-in user. Use \`findResources\` and a loop, and count the routes first: if a typo in the type finds none, the loop runs zero times and asserts nothing.
- **The environment.** The function gets settings, not secrets: exactly \`TABLE_NAME\` (a \`Ref\` to the table) and \`STAGE\`.

\`node:assert/strict\` is imported as \`assert\`. \`assert.equal(actual, expected, message)\` fails with your message when the two differ.`,
      task: 'Write the three tests in `permissions.test.ts`: the function\'s policy has one statement allowing exactly `dynamodb:GetItem`, `dynamodb:Query` and `dynamodb:PutItem` on the progress table; there are three routes and each has `AuthorizationType` `JWT`; the function\'s environment variables are exactly `TABLE_NAME` and `STAGE`.',
      hint: 'Policy: `template.hasResourceProperties(\'AWS::IAM::Policy\', { PolicyDocument: { Statement: [{ Effect: \'Allow\', Action: [\'dynamodb:GetItem\', \'dynamodb:Query\', \'dynamodb:PutItem\'], Resource: [{ \'Fn::GetAtt\': [tableId, \'Arn\'] }] }] } })`. Routes: `const routes = template.findResources(\'AWS::ApiGatewayV2::Route\'); assert.equal(Object.keys(routes).length, 3);` then `for (const route of Object.values(routes)) assert.equal(route.Properties.AuthorizationType, \'JWT\');`. Environment: `{ Environment: { Variables: Match.objectEquals({ TABLE_NAME: { Ref: tableId }, STAGE: \'prod\' }) } }`.',
      solution: PERMISSIONS_SOLUTION,
      files: [
        { path: 'permissions.test.ts', starter: PERMISSIONS_STARTER, ...RUN_TESTS },
        { path: 'study-stack.ts', starter: STACK, ...CHECK_TYPES },
        ...hiddenCopies(STACK, PERMISSION_BUGS),
      ],
      scenario: {},
      probe: variantProbe('permissions.test.ts', 'study-stack.ts', Object.keys(PERMISSION_BUGS)),
      check: (attempt) => judgeTests(attempt, 'permissions.test.ts', 'study-stack.ts', PERMISSION_FEEDBACK),
      success: 'Seven planted mistakes, and every one a real finding from real reviews: `dynamodb:*` on `*`, a grant wider than needed, one action too many, the right actions on every table, one extra statement, one open route, one password in plain text. Each is now a red test, found in a second instead of in an audit.',
    },
    {
      id: 'snapshots',
      kind: 'read',
      title: 'Snapshot tests, honestly',
      minutes: 8,
      body: `There's another kind of template test, and you'll meet it in other projects. A **snapshot test** saves the whole template once, as the **snapshot**, and from then on fails whenever the template differs from it in any way. You read the difference, and either fix your code or accept the new template as the next snapshot. The CDK's own guide shows one with Jest (\`expect(template.toJSON()).toMatchSnapshot()\`), and Node's test runner has \`t.assert.snapshot(value)\` (Node.js 22.13 or newer), with the snapshot files written when you run it with \`--test-update-snapshots\`.

**What they're good at:** refactoring. Move constructs into a helper, rename variables, split a file: if the snapshot still matches, the template didn't change, so what you deploy didn't change.

**Why they're noisy:** they test everything at once. A newer version of the CDK writes a template a little differently, a construct adopts a new default, a context value changes, and the snapshot fails although nothing you wrote changed. After a few of those, people accept new snapshots without reading them, and then the snapshot protects nothing. The AWS CDK guide says the same: CDK upgrades can change synthesized templates, so you can't rely on snapshots alone to know your stack is right, and they're best used sparingly.

So: write the rules that matter as fine-grained assertions, like the ones you've written. A failing assertion names one thing that's wrong. A failing snapshot names a diff, and you have to work out whether it matters.`,
    },
    {
      id: 'handler-test',
      kind: 'try',
      runtime: 'node',
      title: 'One unit test for the handler',
      minutes: 20,
      body: `The template tests check what the stack asks for. They can't see what the function *does*. That's a **unit test**: call the function's code directly, with a made-up event, and check what it answers.

\`handler.ts\` is your API from Tutorial 4, as it ended. A handler is just an exported async function, so a test can call it with an event and \`await\` the answer. \`test-events.ts\` builds a typed event for \`PUT /progress/{deckId}\`, the shape API Gateway sends, so the test doesn't have to write out every field.

### Without AWS

The handler saves through DynamoDB's \`send()\`. In a unit test it must not reach AWS: the test would need an account, cost money, and fail when the network does. The first lines replace \`send\`:

\`\`\`text
const send = mock.method(DynamoDBDocumentClient.prototype, 'send', async () => ({}));
\`\`\`

\`mock\` comes from \`node:test\`. \`mock.method(object, 'name', replacement)\` swaps a method for a stand-in that answers what you tell it (here, an empty object) and **records every call**. Putting it on \`DynamoDBDocumentClient.prototype\` (the place every document client looks its methods up) covers the client inside \`repository.ts\` too. Then:

- \`send.mock.callCount()\` is how many times it was called;
- \`send.mock.calls[0].arguments[0]\` is the first argument of the first call: the command the handler sent, like a \`PutCommand\`, whose \`input\` holds the \`Item\`;
- \`send.mock.resetCalls()\` forgets the calls. \`beforeEach(fn)\`, also from \`node:test\`, runs \`fn\` before every test (at the top of a file, every test in the file), so \`beforeEach(() => send.mock.resetCalls())\` lets each test count its own.

Assert two things in each test: what the handler **answered**, and what it **did**. A handler that answers 200 and saves nothing is broken, and so is one that saves first and answers 422 after.

\`res.body\` has the type \`string | undefined\` (Tutorial 4's answer type), so parse it as \`JSON.parse(res.body ?? '')\`.`,
      task: 'Finish `handler.test.ts`. Good progress: 200, one `send` call, a `PutCommand` whose `Item` has `ANA`\'s `userId` and the deck `aws-basics`. A body that isn\'t JSON: 400 with the code `invalid_json`, and nothing sent. `known: \'s3\'` (text instead of a list): 422 with a message that names `known`, and nothing sent.',
      hint: 'TODO 1: `assert.equal(send.mock.callCount(), 1); const command = send.mock.calls[0].arguments[0]; assert.ok(command instanceof PutCommand); assert.equal(command.input.Item?.userId, ANA); assert.equal(command.input.Item?.deckId, \'aws-basics\');`. TODO 2: `const res = await handler(putProgress(\'aws-basics\', \'not json\'));` then `assert.equal(res.statusCode, 400)`, `assert.equal(JSON.parse(res.body ?? \'\').code, \'invalid_json\')` and `assert.equal(send.mock.callCount(), 0)`. TODO 3: the same shape with `JSON.stringify({ position: 4, known: \'s3\', review: [] })`, 422 and `assert.match(JSON.parse(res.body ?? \'\').message, /known/)`.',
      solution: HANDLER_TEST_SOLUTION,
      files: [
        { path: 'handler.test.ts', starter: HANDLER_TEST_STARTER, ...RUN_TESTS },
        { path: 'handler.ts', starter: HANDLER, ...CHECK_TYPES },
        { path: 'test-events.ts', starter: TEST_EVENTS, ...CHECK_TYPES },
        { path: 'api-types.ts', starter: API_TYPES, hidden: true },
        { path: 'repository.ts', starter: REPOSITORY_CLASS, hidden: true },
        ...hiddenCopies(HANDLER, HANDLER_BUGS, fromChecks),
      ],
      scenario: HANDLER_SCENARIO,
      probe: variantProbe('handler.test.ts', 'handler.ts', Object.keys(HANDLER_BUGS)),
      check: (attempt) => judgeTests(attempt, 'handler.test.ts', 'handler.ts', HANDLER_FEEDBACK, { offline: true }),
      success: 'The handler\'s three answers for a save are pinned down, and each test also checks what reached the table, without a single call to AWS. Five planted bugs, including the one that saves progress under someone else\'s name, and your tests caught all five.',
    },
    {
      id: 'in-the-pipeline',
      kind: 'read',
      title: 'Tests in front of every deploy',
      minutes: 10,
      body: `Tests nobody runs protect nothing. Tutorial 3's deploy workflow already has the line that makes them count, if GitHub runs it (see where the file goes, below):

\`\`\`yaml
      - run: npm ci
      - run: npm test
      - uses: aws-actions/configure-aws-credentials@v6
        with:
          role-to-assume: arn:aws:iam::111122223333:role/github-deploy-study-tracker
          aws-region: us-east-1
      - run: npx cdk diff
      - run: npx cdk deploy --require-approval never
\`\`\`

A step that fails stops the job, and \`npm test\` fails when any test does. So a red test means no \`cdk diff\` and no \`cdk deploy\`: the stack that would have deleted the table never reaches AWS. The order matters for a second reason. The tests need no AWS credentials, so they run *before* the job signs in to AWS: code that hasn't passed its tests never holds a deploy role.

Until now, \`npm test\` in that project ran the sample test \`cdk init\` wrote. The Build step replaces it with yours.

A workflow for pull requests can run the same tests without deploying, so a reviewer sees the result before merging:

\`\`\`yaml
on:
  pull_request:

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 22
      - run: npm ci
      - run: npx tsc
      - run: npm test
\`\`\`

\`npx tsc\` checks the types of the stack, the handler and the tests; \`npm test\` runs them.

### Where the workflow file goes

GitHub reads workflows from one place only: the \`.github/workflows\` folder at the **top of the repository**. If the CDK project is a subfolder of a bigger repository (like \`typescript/study-api\` inside \`aws-study-projects\`), the workflow stays at the top and points at the project with \`working-directory\`. A workflow file inside the project folder never runs. The Build step works out which case is yours.

### Further: rules you don't write yourself

**cdk-nag** is an open-source tool in the \`cdklabs\` GitHub organization that checks a CDK app against packs of rules (AWS Solutions, HIPAA Security, NIST 800-53 rev 4 and rev 5, PCI DSS 3.2.1, Serverless) and reports what breaks them, such as a bucket without server access logs. It complements your tests: its rules are generic, yours say what *your* stack must be.`,
    },
    {
      id: 'exam-tips',
      kind: 'read',
      title: 'For the exam: templates, environments and tests',
      minutes: 8,
      body: `The AWS Certified Developer – Associate exam's Deployment domain asks you to implement infrastructure as code templates, manage environments (development, test, production), create application test events, and write tests that mock APIs for external dependencies. What this tutorial covered, the way the exam asks it:

- **\`DeletionPolicy\`** says what happens to a resource when its stack is deleted (or it's removed from the template): \`Delete\` (the default for most resources), \`Retain\`, \`RetainExceptOnCreate\`, or \`Snapshot\` for resources that support snapshots. Some Amazon RDS resources are the exception: their default is \`Snapshot\`.
- **\`UpdateReplacePolicy\`** says what happens to the *old* resource when an update replaces it: \`Delete\` (the default), \`Retain\` or \`Snapshot\`. A replacement happens when a property that can't change in place changes, like a table's keys.
- **To protect data in production:** \`Retain\` on stateful resources (tables, buckets, user pools), and preview every change set or \`cdk diff\` for replacements before you deploy.
- **One template, several environments:** the same stack deployed as dev and prod, with the differences as parameters or stack props, not copies of the code.
- **Least privilege:** grant the actions a function calls, on the resources it uses. \`*\` in an action or resource is the first thing a reviewer asks about.
- **Secrets don't go in environment variables.** AWS recommends AWS Secrets Manager for credentials and API keys; the function reads them when it runs.
- **Test events:** a Lambda function can be tested with a JSON event shaped like the one the calling service sends (API Gateway, S3, SQS…). In TypeScript, \`@types/aws-lambda\` types them, so a test event that's missing a field doesn't compile.
- **Mocks:** a unit test replaces a call to another service (here DynamoDB's \`send\`) with a stand-in that records what it was asked, so the test runs without that service.
- **In a pipeline,** tests run before the deploy stage, and a failed test stops the pipeline. In AWS CodeBuild, the commands go in \`buildspec.yml\`.`,
    },
    {
      id: 'quiz',
      kind: 'quiz',
      title: 'Check yourself',
      minutes: 6,
      questions: [
        { q: 'What does `Template.fromStack(stack)` need to make the template?', options: ['A deployed stack', 'AWS credentials for the account', 'Nothing outside your computer: it synthesizes the stack in memory', 'The `cdk.out` folder from the last `cdk deploy`'], answer: 2, explain: 'It synthesizes the stack the way `cdk synth` does, locally. No account, no sign-in, no cost, which is why these tests can run first in the pipeline.' },
        { q: 'A table has `removalPolicy: RemovalPolicy.RETAIN`. Which call can check that?', options: ['`hasResource(\'AWS::DynamoDB::Table\', { DeletionPolicy: \'Retain\' })`', '`hasResourceProperties(\'AWS::DynamoDB::Table\', { DeletionPolicy: \'Retain\' })`', '`resourceCountIs(\'AWS::DynamoDB::Table\', 1)`', '`hasOutput(\'DeletionPolicy\', \'Retain\')`'], answer: 0, explain: 'A removal policy becomes the resource attributes `DeletionPolicy` and `UpdateReplacePolicy`, next to `Properties`. `hasResourceProperties` only looks inside `Properties`; `hasResource` matches the whole resource.' },
        { q: 'A policy has two statements. Your pattern is `Statement: Match.arrayWith([ yourStatement ])`. Someone adds a third statement allowing `s3:*` on `*`. What happens?', options: ['The test fails: arrayWith needs the exact list', 'The test still passes: arrayWith only needs your statement to be in the list', 'The test fails because of the `*`', 'It depends on the order of the statements'], answer: 1, explain: '`arrayWith` finds your items and ignores the rest. To say "these statements and no others", write the list as a plain list: in a pattern, a plain list must match exactly.' },
        { q: 'Which test can fail when the bucket stops blocking public access?', options: ['`resourceCountIs(\'AWS::S3::Bucket\', 1)`', '`hasResourceProperties(\'AWS::S3::Bucket\', {})`', '`hasResourceProperties(\'AWS::S3::Bucket\', { PublicAccessBlockConfiguration: Match.anyValue() })`', '`hasResourceProperties(\'AWS::S3::Bucket\', { PublicAccessBlockConfiguration: { BlockPublicAcls: true, BlockPublicPolicy: true, IgnorePublicAcls: true, RestrictPublicBuckets: true } })`'], answer: 3, explain: 'The count and the empty pattern pass for any bucket, and `anyValue()` passes as long as there is some configuration, even a weak one. Only the values themselves can fail.' },
        { q: 'Why do snapshot tests often fail when nothing in your code changed?', options: ['They need AWS credentials', 'A newer CDK version, a new construct default or a context value can change the template', 'They only work with Jest', 'Snapshots expire after 30 days'], answer: 1, explain: 'A snapshot compares the whole template, so any change counts, including ones you didn\'t make. That\'s why they\'re best kept for refactoring, next to fine-grained assertions.' },
        { q: 'In a unit test of the handler, `send` is replaced with `mock.method(DynamoDBDocumentClient.prototype, \'send\', ...)`. Why check `send.mock.callCount()` and not only the status code?', options: ['The status code is always 200 in tests', 'Mocks fail the test unless they are called', 'A handler can answer correctly and still do the wrong thing: save nothing, or save before refusing the request', 'callCount makes the test run faster'], answer: 2, explain: 'A good test checks what the code answered and what it did. "200 and nothing saved" and "422, but saved anyway" are both bugs that the status code alone can\'t see.' },
        { q: 'Your CDK project is the folder `typescript/study-api` inside the repository `aws-study-projects`. Where does the GitHub Actions workflow go?', options: ['typescript/study-api/.github/workflows/', '.github/workflows/ at the top of the repository, with `working-directory: typescript/study-api`', 'Next to cdk.json', 'Anywhere, as long as the file ends in .yml'], answer: 1, explain: 'GitHub only reads workflows from `.github/workflows` at the top of the repository. The workflow then runs its steps in the project folder with `working-directory`.' },
      ],
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards',
      minutes: 5,
      cards: [
        { id: 'ts5-fromstack', front: 'Get a stack\'s template in a test', back: '`const template = Template.fromStack(stack);` with `Template` from `aws-cdk-lib/assertions`. It synthesizes locally: no account, no deploy.', tags: ['cdk', 'testing'], difficulty: 'easy' },
        { id: 'ts5-partial', front: 'How does `hasResourceProperties` compare objects and lists?', back: 'Objects partially (the resource may have more keys, at every depth). Lists exactly (same items, same order), unless you use `Match.arrayWith`.', tags: ['cdk', 'testing'], difficulty: 'medium' },
        { id: 'ts5-hasresource', front: 'Check that a table is kept when its stack is deleted', back: '`template.hasResource(\'AWS::DynamoDB::Table\', { DeletionPolicy: \'Retain\', UpdateReplacePolicy: \'Retain\' })`: attributes, not properties', tags: ['cdk', 'cloudformation'], difficulty: 'medium' },
        { id: 'ts5-removal', front: 'What does `RemovalPolicy.DESTROY` become in the template?', back: '`DeletionPolicy: Delete` and `UpdateReplacePolicy: Delete`. RETAIN becomes `Retain` for both.', tags: ['cdk', 'cloudformation'], difficulty: 'medium' },
        { id: 'ts5-absent', front: 'Say in a pattern that a key must not be there', back: '`Match.absent()`, e.g. `ProvisionedThroughput: Match.absent()`', tags: ['cdk', 'testing'], difficulty: 'easy' },
        { id: 'ts5-objectequals', front: 'Match an object with exactly these keys and no others', back: '`Match.objectEquals({ ... })`, e.g. for a function\'s environment variables', tags: ['cdk', 'testing'], difficulty: 'medium' },
        { id: 'ts5-findresources', front: 'Get every route in a template, to check each one with node:assert', back: '`template.findResources(\'AWS::ApiGatewayV2::Route\')`: `{ logicalId: resource }`. Count them first.', tags: ['cdk', 'testing'], difficulty: 'medium' },
        { id: 'ts5-props', front: 'Give a stack a required, typed setting for dev and prod', back: '`interface StudyStackProps extends StackProps { stage: \'dev\' | \'prod\' }`, taken by the constructor as `props: StudyStackProps`', tags: ['typescript', 'cdk'], difficulty: 'medium' },
        { id: 'ts5-snapshot', front: 'What a snapshot test is good for, and why it\'s noisy', back: 'Refactoring: the template didn\'t change. Noisy because any change fails it, including CDK upgrades and new defaults.', tags: ['testing'], difficulty: 'easy' },
        { id: 'ts5-mock', front: 'Keep a handler\'s DynamoDB calls inside a test, and count them', back: '`const send = mock.method(DynamoDBDocumentClient.prototype, \'send\', async () => ({}));` then `send.mock.callCount()`', hint: 'mock comes from node:test', tags: ['testing', 'lambda'], difficulty: 'hard' },
      ],
    },
    {
      id: 'build',
      kind: 'build',
      title: 'Build it for real',
      minutes: 60,
      body: `Add the tests to your Tutorial 4 project, \`study-api\`, run them on your computer, then let GitHub run them on every push. Nothing in this step creates anything in AWS: the tests synthesize the stack locally, and the handler's test never calls DynamoDB.

You need the project from Tutorial 4's Build step in \`~/aws-study-projects/typescript/study-api\`, and Node.js 22 or newer (\`node --version\`). If you skipped Tutorial 4's Build step, do its steps 1 to 3 first: they make the project.

1. **Run TypeScript tests with Node's test runner.** \`cdk init\` set the project up for a different test runner, Jest, with one sample test. You'll use \`node:test\`, as in the practice steps, through \`tsx\` (a small tool that runs TypeScript files directly; \`tsx --test\` starts Node's test runner with TypeScript support). Remove the sample test and point \`npm test\` at yours:

\`\`\`sh
cd ~/aws-study-projects/typescript/study-api
npm install --save-dev tsx @types/node
rm test/study-api.test.ts
npm pkg set scripts.test='TABLE_NAME=test-table tsx --test test/*.test.ts'
\`\`\`

\`cdk init\` already lists \`tsx\` and \`@types/node\`; the first line just makes sure they're installed. \`TABLE_NAME=test-table\` sets an environment variable for the tests only: the handler reads \`TABLE_NAME\` when it loads, as on Lambda, and stops if it's missing.

2. **Typed props for the stack.** Open \`lib/study-api-stack.ts\` and make three changes, as in the practice steps:

- Above the class, add the props, and take them in the constructor:

\`\`\`lib/study-api-stack.ts
export interface StudyApiStackProps extends StackProps {
  stage: 'dev' | 'prod';
}
\`\`\`

  Change the constructor's last parameter from \`props?: StackProps\` to \`props: StudyApiStackProps\`, and add this line right after \`super(scope, id, props);\`:

\`\`\`lib/study-api-stack.ts
    const removalPolicy = props.stage === 'prod' ? RemovalPolicy.RETAIN : RemovalPolicy.DESTROY;
\`\`\`

- Replace \`removalPolicy: RemovalPolicy.DESTROY, // practice only…\` with \`removalPolicy,\` in the table and in the user pool.
- Replace \`table.grantReadWriteData(fn);\` (or the \`table.grant(...)\` line, if you took Tutorial 4's tip) with the three actions the function uses, in this order, because the test compares the list exactly. Then add the stage to the function's environment:

\`\`\`lib/study-api-stack.ts
    table.grant(fn, 'dynamodb:GetItem', 'dynamodb:Query', 'dynamodb:PutItem');
\`\`\`

\`\`\`lib/study-api-stack.ts
      environment: { TABLE_NAME: table.tableName, STAGE: props.stage },
\`\`\`

Then give the stack its stage in \`bin/study-api.ts\`: the stack line becomes \`new StudyApiStack(app, 'StudyApiStack', { stage: 'dev' });\` (keep any \`env\` you added: \`{ stage: 'dev', env: ... }\`).

Check: \`npx tsc\` prints nothing.

3. **The stack's tests.** Save this as \`test/stack.test.ts\`. It's the practice tests, adapted to this stack (no bucket here, and the environment test looks for secret-sounding names, since \`NodejsFunction\` is free to add variables of its own):

\`\`\`test/stack.test.ts
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { App } from 'aws-cdk-lib';
import { Template, Match } from 'aws-cdk-lib/assertions';
import { StudyApiStack } from '../lib/study-api-stack.js';

const templateFor = (stage: 'dev' | 'prod') => Template.fromStack(new StudyApiStack(new App(), 'StudyApiStack', { stage }));
const prod = templateFor('prod');
const dev = templateFor('dev');
const tableId = prod.getResourceId('AWS::DynamoDB::Table');

describe('the progress table', () => {
  test('has the keys the function reads', () => {
    prod.hasResourceProperties('AWS::DynamoDB::Table', {
      KeySchema: [
        { AttributeName: 'userId', KeyType: 'HASH' },
        { AttributeName: 'deckId', KeyType: 'RANGE' },
      ],
      BillingMode: 'PAY_PER_REQUEST',
    });
  });

  test('is kept in prod, and removed with dev', () => {
    prod.hasResource('AWS::DynamoDB::Table', { DeletionPolicy: 'Retain', UpdateReplacePolicy: 'Retain' });
    dev.hasResource('AWS::DynamoDB::Table', { DeletionPolicy: 'Delete' });
  });
});

test('the user pool is kept in prod', () => {
  prod.hasResource('AWS::Cognito::UserPool', { DeletionPolicy: 'Retain' });
});

test('the function may do three things, to the progress table only', () => {
  prod.hasResourceProperties('AWS::IAM::Policy', {
    PolicyDocument: {
      Statement: [
        {
          Effect: 'Allow',
          Action: ['dynamodb:GetItem', 'dynamodb:Query', 'dynamodb:PutItem'],
          Resource: [{ 'Fn::GetAtt': [tableId, 'Arn'] }],
        },
      ],
    },
  });
});

test('every route asks for a signed-in user', () => {
  const routes = prod.findResources('AWS::ApiGatewayV2::Route');
  assert.equal(Object.keys(routes).length, 3);
  for (const route of Object.values(routes)) {
    assert.equal(route.Properties.AuthorizationType, 'JWT', \`\${route.Properties.RouteKey} is open to anyone\`);
  }
});

test('the function gets its settings, and no secrets', () => {
  prod.hasResourceProperties('AWS::Lambda::Function', {
    Environment: { Variables: Match.objectLike({ TABLE_NAME: { Ref: tableId }, STAGE: 'prod' }) },
  });
  for (const fn of Object.values(prod.findResources('AWS::Lambda::Function'))) {
    for (const name of Object.keys(fn.Properties.Environment?.Variables ?? {})) {
      assert.doesNotMatch(name, /SECRET|PASSWORD|TOKEN|API_?KEY/i, \`\${name} looks like a secret: use AWS Secrets Manager\`);
    }
  }
});
\`\`\`

The stack's function is a \`NodejsFunction\`, so making the template also bundles \`src/handler.ts\` with esbuild, as \`cdk synth\` does. That takes a moment the first time.

4. **The handler's test.** Copy \`test-events.ts\` and \`handler.test.ts\` from the *One unit test for the handler* step (yours, or the one under **Show an answer**) into the \`test\` folder, and change the two imports of your code in \`handler.test.ts\` to point at \`src\`:

\`\`\`test/handler.test.ts
import { handler } from '../src/handler.js';
import { putProgress, ANA } from './test-events.js';
\`\`\`

5. **Run them:**

\`\`\`sh
npx tsc
npm test
\`\`\`

The report ends with a summary like \`ℹ pass 9\` and \`ℹ fail 0\`.

6. **Watch one go red.** In \`lib/study-api-stack.ts\`, change \`RemovalPolicy.RETAIN\` to \`RemovalPolicy.DESTROY\` and run \`npm test\` again: two tests fail, and the \`!!\` lines name \`DeletionPolicy\`. \`echo $?\` right after prints \`1\`, the exit code that stops a pipeline. Put \`RETAIN\` back and run \`npm test\` once more: green.

7. **Let GitHub run them.** GitHub only reads workflows from \`.github/workflows\` at the top of a repository, so first find out where this project sits in its repository:

\`\`\`sh
git rev-parse --show-toplevel
git rev-parse --show-prefix
\`\`\`

The first command prints the top of the repository, the second this project's folder inside it. If the first line is \`~/aws-study-projects\` (shown in full) and the second is \`typescript/study-api/\`, the project is part of your \`aws-study-projects\` repository from *Start here*. Make the workflow at the top, pointing at the project:

\`\`\`sh
DIR=$(git rev-parse --show-prefix)
WD="\${DIR:-.}"
cd "$(git rev-parse --show-toplevel)"
mkdir -p .github/workflows
cat > .github/workflows/typescript-study-api-tests.yml <<EOF
name: TypeScript study-api tests

on:
  push:
    paths:
      - '\${DIR}**'
      - '.github/workflows/typescript-study-api-tests.yml'
  pull_request:
    paths:
      - '\${DIR}**'
      - '.github/workflows/typescript-study-api-tests.yml'

permissions:
  contents: read

jobs:
  test:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: \${WD}
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 22
      - run: npm ci
      - run: npx tsc
      - run: npm test
EOF
cat .github/workflows/typescript-study-api-tests.yml
git add .github/workflows/typescript-study-api-tests.yml "\${WD}"
git commit -m "Test the study-api stack on every push"
git push
\`\`\`

\`cat\` shows the file with the folder filled in: check that \`working-directory\` says \`typescript/study-api/\`. If \`--show-prefix\` printed nothing, the project is its own repository: run the same commands, and the workflow lands at its top, with \`working-directory: .\`, the top itself. (If that repository has no GitHub remote yet, create an empty repository on GitHub and push it as in Tutorial 3's step 7.) If \`git push\` is refused with a message about the \`workflow\` scope, run \`gh auth refresh --scopes workflow\` with the GitHub command line, then push again.

Open the repository's **Actions** tab: the run installs, checks the types and runs the tests. Push the \`DESTROY\` change from step 6 once to see a red run, then undo it and push again.

8. **Tutorial 3's deploy workflow.** If you set up Tutorial 3's \`deploy.yml\`, it runs \`npm test\` before \`cdk diff\` and \`cdk deploy\`. Give that project tests the same way: step 1 (with its own sample test, \`test/study-tracker.test.ts\`, and without \`TABLE_NAME=test-table\`, since it has no handler test), then a \`test/stack.test.ts\` written for its \`StudyTrackerStack\`. That stack has no \`stage\` and uses \`grantReadWriteData\`, so build it as \`new StudyTrackerStack(new App(), 'StudyTracker')\` and test what it really has. From then on, a failing test stops its deploy before the job signs in to AWS. This holds only if GitHub runs that workflow: its file must be in \`.github/workflows\` at the top of its repository (step 7). If \`study-tracker\` is a folder inside \`aws-study-projects\`, Tutorial 3's \`deploy.yml\` is in the project folder and has never run: move it to the top the same way, with \`working-directory\` pointing at the project.

**Cost:** nothing. The tests run on your computer and on GitHub's runners, which are free for public repositories (a private repository has a monthly amount included in its plan), and nothing is created in AWS.

**To clean up:** there's nothing in AWS to delete. The next time you deploy \`study-api\`, it deploys as \`dev\`: \`cdk destroy\` then removes the table and the user pool with the stack, and leaves the function's log group behind, as in Tutorial 4 (delete it the same way). To stop the workflow, delete its file and push.`,
      checklist: [
        '`npx tsc` reports no errors, and `npm test` ends with `fail 0`',
        'With `RETAIN` changed to `DESTROY`, two tests failed and the exit code was 1',
        'The workflow file is in `.github/workflows` at the top of my repository, with the project as its working directory',
        'The Actions tab shows a green run, and showed a red one when I pushed the change',
        'Nothing was created in my AWS account',
      ],
    },
  ],
};

export default tutorial;
