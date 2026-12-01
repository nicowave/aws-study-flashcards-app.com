// Tutorial 6: automated tests for the Lambda functions of tutorials 3 and 4,
// with Node's built-in test runner (node:test, node:assert/strict), and the
// AWS SDK's send() replaced by a mock so no test touches AWS.
import { VALIDATE_HEAD, VALIDATE_FUNCTION, HANDLER_SOLUTION } from './03-contact-form';
import { LIST_SOLUTION, ANA, BEN } from './04-study-tracker';

// ---------------------------------------------------------------------------
// How the "try" steps are checked
//
// The learner's tests are run again, out of sight, against the right code and
// against copies with one bug planted in each. Real tests pass on the first
// and fail on every copy. A test with no assertion, an assertion that is
// always true, or a try/catch that swallows the failure passes on all of
// them, and so doesn't pass the step. Printed text plays no part.
// ---------------------------------------------------------------------------

// Swap one piece of code for another; fails loudly if the code has changed
const mutate = (source, from, to) => {
  if (!source.includes(from)) throw new Error(`Tutorial 6: this code is no longer in the source: ${from}`);
  return source.replace(from, () => to);
};

// Runs testPath with `target` replaced by each version: { right: {...}, bugName: {...} }
const variantProbe = (testPath, target, right, bugs) => `const brief = (r) => ({
  pass: r.pass, fail: r.fail, error: r.error && (r.error.name + ': ' + r.error.message),
  failed: r.tests.filter((t) => !t.ok && !t.skipped && !t.todo).map((t) => t.name), calls: r.aws.callCount,
});
const versions = ${JSON.stringify({ right, ...bugs })};
const out = {};
for (const [name, source] of Object.entries(versions)) {
  out[name] = brief(await practice.runTests({ path: ${JSON.stringify(testPath)}, files: { [${JSON.stringify(target)}]: source } }));
}
return out;`;

// bugs: [[name, what to tell the learner when their tests don't notice it]]
const judgeTests = ({ result, probe, probeError }, testFile, bugs, { offline, target } = {}) => {
  if (probeError || !probe?.right) return null;
  const { right } = probe;
  if (right.error) return result.error ? null : `${testFile} couldn't be loaded (${right.error}). Run the tests to see where.`;
  if (right.pass + right.fail === 0) return `No test ran. A test is a call like \`test('what should happen', () => { ... })\` in ${testFile}.`;
  if (right.fail) {
    // Green on screen, red here: the learner changed the code under test, and the test agrees with the change
    const shown = result.tests || [];
    if (target && shown.length && shown.every((t) => t.ok || t.skipped || t.todo)) {
      return `"${right.failed[0]}" passes with ${target} as it is in your editor, but fails with ${target} as it was given, and that is the code your tests are checked against. Press "Start over" above ${target} to get it back, then run the tests again.`;
    }
    return `${right.fail === 1 ? 'One of your tests fails' : `${right.fail} of your tests fail`} although the code is right: "${right.failed[0]}". Run the tests and read what's under "failing tests": the first line says what the test expected, and what it got.`;
  }
  if (offline && right.calls) return 'Your tests reached the practice AWS account. On your own computer they would call the real AWS: keep the `mock.method(...)` line at the top, so `send` never leaves the test.';
  for (const [name, message] of bugs) {
    const run = probe[name];
    if (run && !run.fail && !run.error) return message;
  }
  return true;
};

// ---------------------------------------------------------------------------
// Step: first tests, for validate() from Tutorial 3
// ---------------------------------------------------------------------------

export const VALIDATE_MJS = `${VALIDATE_HEAD}
${VALIDATE_FUNCTION}
`;

const VALIDATE_BUGS = {
  trim: mutate(VALIDATE_MJS, "typeof value === 'string' ? value.trim() : ''", "typeof value === 'string' ? value : ''"),
  email: mutate(VALIDATE_MJS, "  if (!EMAIL_SHAPE.test(email)) return { ok: false, error: 'Please enter a valid email address.' };\n", ''),
  emailReason: mutate(VALIDATE_MJS, "error: 'Please enter a valid email address.'", "error: 'Something is wrong.'"),
  limitOff: mutate(VALIDATE_MJS, 'if (value.length > LIMITS[field])', 'if (value.length > LIMITS[field] * 1000)'),
  limitTight: mutate(VALIDATE_MJS, 'if (value.length > LIMITS[field])', 'if (value.length >= LIMITS[field])'),
};

const FIRST_HEAD = `// validate.test.mjs: tests for validate(), the contact form's input check.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validate } from './validate.mjs';

const GOOD = { name: 'Ada Lovelace', email: 'ada@example.org', message: 'Do you run workshops in December?' };

test('a good message is accepted', () => {
  const result = validate(GOOD);   // act

  assert.equal(result.ok, true);   // assert
});
`;

export const FIRST_STARTER = `${FIRST_HEAD}
// TODO 1: a good message comes back trimmed. Call validate() with spaces around
//         the name, and compare the whole answer:
//         assert.deepEqual(result, { ok: true, value: GOOD })

// TODO 2: an email without @ is refused: result.ok is false,
//         and the error mentions the email: assert.match(result.error, /email/)

// TODO 3: a message of exactly 5,000 characters is accepted ('m'.repeat(5000)),
//         and one of 5,001 characters is refused. Two tests, or one with two asserts.
`;

export const FIRST_SOLUTION = `${FIRST_HEAD}
test('a good message comes back trimmed', () => {
  const result = validate({ ...GOOD, name: '  Ada Lovelace ', email: ' ada@example.org' });

  assert.deepEqual(result, { ok: true, value: GOOD });
});

test('an email without @ is refused, and the error says so', () => {
  const result = validate({ ...GOOD, email: 'ada.example.org' });

  assert.equal(result.ok, false);
  assert.match(result.error, /email/);
});

test('a message of exactly 5,000 characters is accepted', () => {
  const result = validate({ ...GOOD, message: 'm'.repeat(5000) });

  assert.equal(result.ok, true);
});

test('a message of 5,001 characters is refused', () => {
  const result = validate({ ...GOOD, message: 'm'.repeat(5001) });

  assert.equal(result.ok, false);
});`;

// ---------------------------------------------------------------------------
// Step: the contact form's handler, with SES replaced by a mock
// ---------------------------------------------------------------------------

export const CONTACT_MJS = `${HANDLER_SOLUTION}\n`;

const CONTACT_BUGS = {
  fromVisitor: mutate(CONTACT_MJS, 'FromEmailAddress: FROM_ADDRESS,', 'FromEmailAddress: email,'),
  noReplyTo: mutate(CONTACT_MJS, '      ReplyToAddresses: [email],\n', ''),
  wrongReplyTo: mutate(CONTACT_MJS, 'ReplyToAddresses: [email],', 'ReplyToAddresses: [TO_ADDRESS],'),
  badStatus: mutate(CONTACT_MJS, 'if (!check.ok) return reply(400, { error: check.error });', 'if (!check.ok) return reply(200, { ok: true });'),
  // sends the email first, and only then answers 400
  sendsInvalid: mutate(
    mutate(CONTACT_MJS, "if (!check.ok) return reply(400, { error: check.error });\n  const { name, email, message } = check.value;",
      "const { name, email, message } = check.ok ? check.value : { name: String(input?.name ?? ''), email: String(input?.email ?? ''), message: String(input?.message ?? '') };"),
    "  console.log('Message sent to the team');\n  return reply(200, { ok: true });",
    '  return check.ok ? reply(200, { ok: true }) : reply(400, { error: check.error });',
  ),
  noError: mutate(CONTACT_MJS, 'return reply(400, { error: check.error });', 'return reply(400, {});'),
  honeypotSends: mutate(CONTACT_MJS, "  if (input?.website) {\n    console.log('Honeypot field filled in: ignoring a bot');\n    return reply(200, { ok: true });\n  }\n", ''),
  honeypotTells: mutate(CONTACT_MJS, "console.log('Honeypot field filled in: ignoring a bot');\n    return reply(200, { ok: true });", "return reply(400, { error: 'Bots are not welcome.' });"),
  swallows: mutate(CONTACT_MJS, "return reply(500, { error: 'Sorry, your message could not be sent. Please try again later.' });", 'return reply(200, { ok: true });'),
  leaks: mutate(CONTACT_MJS, "return reply(500, { error: 'Sorry, your message could not be sent. Please try again later.' });", 'return reply(500, { error: err.message });'),
};

const CONTACT_HEAD = `// index.test.mjs: tests for the contact form's Lambda function. No email is sent.
import { test, beforeEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { SESv2Client } from '@aws-sdk/client-sesv2';
import { handler } from './index.mjs';

// From here on, every SESv2Client "sends" through this function instead of calling AWS
const send = mock.method(SESv2Client.prototype, 'send', async () => ({ MessageId: 'test-message' }));
beforeEach(() => send.mock.resetCalls()); // each test starts with no calls recorded

const GOOD = { name: 'Ada Lovelace', email: 'ada@example.org', message: 'Do you run workshops in December?', website: '' };

// The event API Gateway sends for POST /contact with this body
const post = (body) => ({
  version: '2.0',
  routeKey: 'POST /contact',
  rawPath: '/contact',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
  isBase64Encoded: false,
});

test('a good message is emailed to the team', async () => {
  const res = await handler(post(GOOD));                 // act

  assert.equal(res.statusCode, 200);                     // assert: the answer
  assert.equal(send.mock.callCount(), 1);                // assert: one email
  const email = send.mock.calls[0].arguments[0].input;   // what the function asked SES to send
  assert.deepEqual(email.Destination.ToAddresses, ['team@example.com']);`;

export const CONTACT_STARTER = `${CONTACT_HEAD}
  // TODO 1: the email is from the verified sender ('contact-form@example.com'),
  //         and the visitor's address is in ReplyToAddresses
});

// TODO 2: a message without a name: the answer is 400, its body has the error
//         for the visitor (JSON.parse(res.body).error), and no email is sent

// TODO 3: a bot filled in the hidden "website" field: the answer is 200,
//         and no email is sent

// TODO 4: SES refuses to send. Make the next call fail:
//           send.mock.mockImplementationOnce(async () => { throw new Error('Email address is not verified.'); });
//         then the answer is 500, and its body doesn't repeat AWS's words:
//           assert.doesNotMatch(res.body, /verified/)
`;

export const CONTACT_SOLUTION = `${CONTACT_HEAD}
  assert.equal(email.FromEmailAddress, 'contact-form@example.com');
  assert.deepEqual(email.ReplyToAddresses, ['ada@example.org']);
});

test('a message without a name gets a 400 that says why, and no email', async () => {
  const res = await handler(post({ ...GOOD, name: '' }));

  assert.equal(res.statusCode, 400);
  assert.equal(JSON.parse(res.body).error, 'Please enter your name.');
  assert.equal(send.mock.callCount(), 0);
});

test('a bot that fills in the hidden field gets a 200, and no email', async () => {
  const res = await handler(post({ ...GOOD, website: 'https://spam.example' }));

  assert.equal(res.statusCode, 200);
  assert.equal(send.mock.callCount(), 0);
});

test('when SES refuses, the visitor gets a 500 without the words of AWS', async () => {
  const refused = new Error('Email address is not verified.');
  refused.name = 'MessageRejected';
  send.mock.mockImplementationOnce(async () => { throw refused; });

  const res = await handler(post(GOOD));

  assert.equal(res.statusCode, 500);
  assert.doesNotMatch(res.body, /verified/);
});`;

const CONTACT_SCENARIO = {
  env: { TO_ADDRESS: 'team@example.com', FROM_ADDRESS: 'contact-form@example.com' },
  aws: { ses: { verified: ['example.com'], sandbox: true } },
};

// ---------------------------------------------------------------------------
// Step: the study tracker's handler, with DynamoDB replaced by a mock
// ---------------------------------------------------------------------------

export const TRACKER_MJS = `${LIST_SOLUTION}\n`;

const QUERY_CALL = `  const { Items = [] } = await db.send(new QueryCommand({
    TableName: TABLE,
    KeyConditionExpression: 'userId = :u',
    ExpressionAttributeValues: { ':u': userId },
  }));`;
const PUT_CALL_END = `  }));
  return reply(200, { saved: true, deckId });`;

const TRACKER_BUGS = {
  scan: mutate(
    mutate(TRACKER_MJS, 'import { DynamoDBDocumentClient, PutCommand, QueryCommand }', 'import { DynamoDBDocumentClient, PutCommand, QueryCommand, ScanCommand }'),
    QUERY_CALL, '  const { Items = [] } = await db.send(new ScanCommand({ TableName: TABLE }));',
  ),
  keepsUserId: mutate(TRACKER_MJS, 'const decks = Items.map(({ userId: _owner, ...deck }) => deck);', 'const decks = Items;'),
  trustsBody: mutate(TRACKER_MJS, 'Item: { userId, deckId, index, known, unknown,', 'Item: { userId: progress.userId ?? userId, deckId, index, known, unknown,'),
  badJsonSaves: mutate(TRACKER_MJS, "  } catch {\n    return reply(400, { message: 'The body must be JSON' });\n  }", '  } catch {\n    progress = { index: 0, known: [], unknown: [] };\n  }'),
  no401: mutate(TRACKER_MJS, "  if (!userId) return reply(401, { message: 'Sign in first' });\n", ''),
  // nobody is signed in: an empty list instead of a 401, or a 401 after DynamoDB was asked anyway
  anon200: mutate(TRACKER_MJS, "if (!userId) return reply(401, { message: 'Sign in first' });", 'if (!userId) return reply(200, { decks: [] });'),
  anonAsks: mutate(TRACKER_MJS, "  if (!userId) return reply(401, { message: 'Sign in first' });\n",
    "  if (!userId) {\n    await db.send(new QueryCommand({ TableName: TABLE, KeyConditionExpression: 'userId = :u', ExpressionAttributeValues: { ':u': 'nobody' } }));\n    return reply(401, { message: 'Sign in first' });\n  }\n"),
  // a body that isn't JSON: "saved" although nothing was, or a 400 after empty progress was written
  badJsonSaid: mutate(TRACKER_MJS, "  } catch {\n    return reply(400, { message: 'The body must be JSON' });\n  }", '  } catch {\n    return reply(200, { saved: true, deckId });\n  }'),
  badJsonSends: mutate(TRACKER_MJS, "  } catch {\n    return reply(400, { message: 'The body must be JSON' });\n  }",
    "  } catch {\n    await db.send(new PutCommand({ TableName: TABLE, Item: { userId, deckId, index: 0, known: [], unknown: [] } }));\n    return reply(400, { message: 'The body must be JSON' });\n  }"),
  // DynamoDB fails, and the function says "saved" (or shows an empty list) anyway
  swallows: mutate(
    mutate(TRACKER_MJS, QUERY_CALL, QUERY_CALL.replace('  }));', '  })).catch(() => ({}));')),
    PUT_CALL_END, PUT_CALL_END.replace('  }));', '  })).catch(() => ({}));'),
  ),
};

const TRACKER_HEAD = `// index.test.mjs: tests for the study tracker's API. DynamoDB is never called.
import { test, describe, beforeEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { DynamoDBDocumentClient, PutCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { handler } from './index.mjs';

const ANA = '${ANA}';
const BEN = '${BEN}';

// What a Query finds, and a send() that answers from it instead of calling AWS
let rows = [];
const send = mock.method(DynamoDBDocumentClient.prototype, 'send', async (command) => (command instanceof QueryCommand ? { Items: rows } : {}));
beforeEach(() => {
  rows = [];
  send.mock.resetCalls();
});

// The event API Gateway sends once its JWT authorizer has accepted sub's token
const event = (routeKey, { sub, deckId, body } = {}) => ({
  version: '2.0',
  routeKey,
  pathParameters: deckId ? { deckId } : undefined,
  body: body === undefined || typeof body === 'string' ? body : JSON.stringify(body),
  isBase64Encoded: false,
  requestContext: sub ? { authorizer: { jwt: { claims: { sub } } } } : {},
});

// The commands the function sent to DynamoDB, in order
const sent = () => send.mock.calls.map((call) => call.arguments[0]);

describe('GET /progress', () => {
  test('asks DynamoDB for the decks of the signed-in user only', async () => {
    rows = [{ userId: ANA, deckId: 'aws-basics', index: 3, known: ['s3-1'], unknown: [] }];

    const res = await handler(event('GET /progress', { sub: ANA }));

    assert.equal(res.statusCode, 200);
    const [command] = sent();
    assert.ok(command instanceof QueryCommand);
    assert.deepEqual(command.input.ExpressionAttributeValues, { ':u': ANA });`;

const TRACKER_PROGRESS = `describe('PUT /progress/{deckId}', () => {
  const progress = { index: 3, known: ['s3-1', 'lambda-2'], unknown: ['iam-4'] };
`;

export const TRACKER_STARTER = `${TRACKER_HEAD}
    // TODO 1: the answer lists that deck without its userId:
    //         assert.deepEqual(JSON.parse(res.body), { decks: [{ deckId: 'aws-basics', ... }] })
  });

  // TODO 2: nobody is signed in (no sub): the answer is 401,
  //         and DynamoDB is never asked: send.mock.callCount() is 0
});

${TRACKER_PROGRESS}
  // TODO 3: Ana saves progress, and the body also claims userId: BEN.
  //         The answer is 200, one PutCommand was sent, and its
  //         input.Item.userId is ANA.

  // TODO 4: a body that isn't JSON ('{"index": 3, known: ['): 400, nothing sent

  // TODO 5: DynamoDB fails (send.mock.mockImplementationOnce, as in the last
  //         step). The function must not answer as if it worked:
  //         await assert.rejects(handler(event(...)))
});
`;

export const TRACKER_SOLUTION = `${TRACKER_HEAD}
    assert.deepEqual(JSON.parse(res.body), { decks: [{ deckId: 'aws-basics', index: 3, known: ['s3-1'], unknown: [] }] });
  });

  test('without a signed-in user: 401, and DynamoDB is never asked', async () => {
    const res = await handler(event('GET /progress'));

    assert.equal(res.statusCode, 401);
    assert.equal(send.mock.callCount(), 0);
  });
});

${TRACKER_PROGRESS}
  test('saves under the user from the token, whatever the body claims', async () => {
    const res = await handler(event('PUT /progress/{deckId}', { sub: ANA, deckId: 'aws-basics', body: { ...progress, userId: BEN } }));

    assert.equal(res.statusCode, 200);
    const [command] = sent();
    assert.ok(command instanceof PutCommand);
    assert.equal(command.input.Item.userId, ANA);
    assert.equal(command.input.Item.deckId, 'aws-basics');
    assert.deepEqual(command.input.Item.known, progress.known);
  });

  test('a body that is not JSON: 400, and nothing is saved', async () => {
    const res = await handler(event('PUT /progress/{deckId}', { sub: ANA, deckId: 'aws-basics', body: '{"index": 3, known: [' }));

    assert.equal(res.statusCode, 400);
    assert.equal(send.mock.callCount(), 0);
  });

  test('when DynamoDB fails, the function does not pretend it saved', async () => {
    const down = new Error('Internal server error');
    down.name = 'InternalServerError';
    send.mock.mockImplementationOnce(async () => { throw down; });

    await assert.rejects(
      handler(event('PUT /progress/{deckId}', { sub: ANA, deckId: 'aws-basics', body: progress })),
      { name: 'InternalServerError' },
    );
  });
});`;

const TRACKER_SCENARIO = {
  env: { TABLE_NAME: 'StudyProgress' },
  aws: { dynamodb: { StudyProgress: { key: ['userId', 'deckId'], types: { userId: 'S', deckId: 'S' }, items: [] } } },
};

// ---------------------------------------------------------------------------
// The Build step's workflow file (shown in the "ci" step too)
// ---------------------------------------------------------------------------

const WORKFLOW = `name: JavaScript API tests

on:
  push:
    paths:
      - 'javascript/api-tests/**'
      - '.github/workflows/javascript-api-tests.yml'

permissions:
  contents: read

jobs:
  test:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: javascript/api-tests
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 24
      - run: npm ci
      - run: npm test`;

// ---------------------------------------------------------------------------

const tutorial = {
  slug: 'api-tests',
  number: 6,
  title: 'Automated tests for your API',
  situation: 'The contact form and the study tracker are live, and both keep changing. Last Friday someone tidied up the tracker\'s function, tried one request by hand, saw it work, and deployed. By Monday, anyone could save progress under any user ID they typed into a request. Nobody noticed, because the one request that was tried still worked. You write the tests that would have stopped that deploy in under a second: every status code, every refused input, and the rule that keeps users apart, without sending one email or touching one table. Then GitHub runs them on every push.',
  level: 'Advanced',
  hours: 5,
  free: false,
  skills: ['automated tests', 'assertions', 'edge cases', 'testing async code', 'mocks', 'testing error paths', 'continuous integration'],
  aws: ['AWS Lambda', 'Amazon SES', 'Amazon DynamoDB', 'API Gateway HTTP API'],
  overview: 'You\'ll write automated tests with the test runner that comes with Node.js: first for `validate()` from the contact form, then for both Lambda functions you built in Tutorials 3 and 4. You\'ll learn what makes a test worth having (it can fail), how to test code that calls Amazon SES and Amazon DynamoDB without calling AWS, and how to test the paths where something goes wrong. The Build step runs the tests on your computer with `node --test`, and on GitHub Actions on every push.',
  steps: [
    {
      id: 'why-tests',
      kind: 'read',
      runtime: 'node',
      title: 'Code that checks your code',
      minutes: 12,
      body: `So far you've tested by hand: press **Test with the sample event**, send a few requests with \`curl\`, look at the answers. That works while you're building. It stops working the day after, for three reasons:

- **Nobody repeats it.** The contact form has seven ways to answer (a good message, a missing field, a bad email, a message that's too long, broken JSON, a bot, SES refusing). After a small change, people try the one they changed.
- **It's slow, and it costs.** Each manual check of the real thing sends a real email.
- **It leaves nothing behind.** The next person can't see what you checked, or that you checked at all.

An **automated test** is a small function that calls your code and complains when the answer is wrong. You write it once and it runs in milliseconds, every time, for everyone. A bug that comes back after it was fixed is called a **regression**. Tests are how you stop them.

### The two pieces

Both come with Node.js, so there's nothing to install (the test runner has been a stable part of it since version 20):

| Module | Gives you |
|---|---|
| \`node:assert/strict\` | **Assertions**: functions that compare what you got with what you expected, and throw an error when they differ. |
| \`node:test\` | The **test runner**: \`test('name', fn)\` registers a test, runs it, and reports which ones passed. |

The console below runs like Node.js. Start with an assertion that holds:

\`\`\`js
import assert from 'node:assert/strict';
assert.equal(1 + 1, 2)
\`\`\`

Nothing is printed. **A passing assertion is silent.** Now one that doesn't hold:

\`\`\`js
assert.equal(1 + 1, 3)
\`\`\`

An \`AssertionError\`, showing both values: \`2 !== 3\`. That error is the whole mechanism. **A test passes when its function finishes without throwing, and fails when anything in it throws.**

Now wrap an assertion in a test:

\`\`\`js
import { test } from 'node:test';
test('adding works', () => {
  assert.equal(1 + 1, 2);
});
\`\`\`

\`✔ adding works\`, and a summary: how many tests ran, passed and failed. And a failing one:

\`\`\`js
test('adding is broken', () => {
  assert.equal(1 + 1, 3);
});
\`\`\`

\`✖\`, and under **failing tests** the reason, with both values. You'll read that part a lot: it says what the test expected, and what it got. For a test in a file, it also names the file and the line.

### Arrange, act, assert

Nearly every test has three parts, in this order:

\`\`\`text
test('a message without a name is refused', () => {
  const input = { name: '', email: 'ada@example.org', message: 'Hi' };   // arrange: set up the input
  const result = validate(input);                                        // act: call the code once
  assert.equal(result.ok, false);                                        // assert: check what came back
});
\`\`\`

The name is a sentence about what should happen. When it fails at 5 p.m. in six months, the name is the first thing someone reads.

### Where tests live

Tests go in their own file next to the code: \`validate.mjs\` and \`validate.test.mjs\`. On your computer, one command runs them all:

\`\`\`text
node --test
\`\`\`

It looks through the folder and its subfolders for files whose names say they're tests, such as anything ending in \`.test.mjs\` or \`.test.js\`, and runs each one. In this tutorial the **Run the tests** button does the same for one file, and prints what \`node --test\` prints in a terminal.`,
      scenario: {},
    },
    {
      id: 'first-tests',
      kind: 'try',
      runtime: 'node',
      title: 'Your first tests',
      minutes: 20,
      body: `Start with the easiest kind of code to test: a function that takes a value and returns a value, with no AWS in sight. \`validate()\` from the contact form is exactly that. It's in the second editor, as you wrote it in Tutorial 3. You don't need to change it.

\`validate.test.mjs\` has one finished test. Use it as the pattern. Three assertions cover most of what you'll write:

| Assertion | Passes when |
|---|---|
| \`assert.equal(actual, expected)\` | the two are the same value (like \`===\`) |
| \`assert.deepEqual(actual, expected)\` | two objects or arrays have the same contents, all the way down |
| \`assert.match(text, /pattern/)\` | the text matches the regular expression |

Why two kinds of "equal"? Because \`===\` on two objects asks whether they are the *same object*, not whether they look alike:

\`\`\`js
import assert from 'node:assert/strict';
assert.equal({ ok: true }, { ok: true })
\`\`\`

"Values have same structure but are not reference-equal". For objects and arrays, use \`deepEqual\`:

\`\`\`js
assert.deepEqual({ ok: true, value: ['a', 'b'] }, { ok: true, value: ['a', 'b'] })
\`\`\`

> **Try breaking the code.** Once your tests pass, change something in \`validate.mjs\` (make \`>\` a \`>=\`, or delete the email check) and run the tests again. A test you've never seen fail is a test you can't trust yet. **Start over** on that editor puts the code back. (The step is checked against \`validate.mjs\` as it was given, not your experiment, so it can say Done while the report on screen has a red test. That's expected.)`,
      task: 'Add tests to `validate.test.mjs`: a good message comes back trimmed (compare the whole answer), an email without `@` is refused with an error that mentions the email, and the limit is exactly where it should be: a 5,000-character message is accepted and a 5,001-character one is refused.',
      hint: 'Copy the shape of the first test. Trimmed: `const result = validate({ ...GOOD, name: \'  Ada Lovelace \' }); assert.deepEqual(result, { ok: true, value: GOOD });`. Email: `validate({ ...GOOD, email: \'ada.example.org\' })`, then `assert.equal(result.ok, false)` and `assert.match(result.error, /email/)`. Limit: `validate({ ...GOOD, message: \'m\'.repeat(5000) }).ok` is `true`, and with `5001` it\'s `false`.',
      solution: FIRST_SOLUTION,
      files: [
        { path: 'validate.test.mjs', starter: FIRST_STARTER, runLabel: 'Run the tests', command: 'node --test' },
        { path: 'validate.mjs', starter: VALIDATE_MJS, runLabel: 'Run validate.mjs' },
      ],
      scenario: {},
      probe: variantProbe('validate.test.mjs', 'validate.mjs', VALIDATE_MJS, VALIDATE_BUGS),
      check: (attempt) => judgeTests(attempt, 'validate.test.mjs', [
        ['trim', 'Your tests would still pass if validate() stopped trimming spaces. Add a test that sends a name with spaces around it and compares the whole answer: `assert.deepEqual(result, { ok: true, value: GOOD })`.'],
        ['email', 'Your tests would still pass if validate() accepted an email without @. Add a test that calls it with `{ ...GOOD, email: \'ada.example.org\' }` and asserts that `result.ok` is `false`. (A test with no assertion can never fail.)'],
        ['emailReason', 'Your test for the bad email would still pass if the message were refused for some other reason. Say which one you expect: `assert.match(result.error, /email/)`.'],
        ['limitOff', 'Your tests would still pass if validate() stopped checking lengths. Add a test with a message of 5,001 characters, `\'m\'.repeat(5001)`, that asserts `result.ok` is `false`.'],
        ['limitTight', 'Your tests would still pass if validate() refused a message of exactly 5,000 characters. Bugs live at the edges: test both sides, `\'m\'.repeat(5000)` (accepted) and `\'m\'.repeat(5001)` (refused).'],
      ], { target: 'validate.mjs' }),
      success: 'Four rules are now written down twice: once in the code, and once in a test that fails the moment the code stops following them. This step was checked the same way you\'d check a smoke alarm: your tests were run against five copies of `validate()` with one rule broken in each, and they caught every one.',
    },
    {
      id: 'good-tests',
      kind: 'read',
      runtime: 'node',
      title: 'A test that can\'t fail is worth nothing',
      minutes: 12,
      body: `A green check mark only means "nothing threw". It's easy to write tests that are green whatever the code does. Here are the three classic ones. Run them:

\`\`\`js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validate } from './validate.mjs';
const bad = { name: 'Ada', email: 'not an email', message: 'Hi' };

test('1. no assertion', () => {
  validate(bad);
});
test('2. an assertion that is always true', () => {
  const result = validate(bad);
  assert.ok(result);
});
test('3. the failure is swallowed', () => {
  try {
    assert.equal(validate(bad).ok, true);
  } catch {
    // it complained once, so someone wrapped it
  }
});
\`\`\`

Three check marks, and none of them checks anything:

1. **No assertion.** The test only proves that \`validate\` doesn't crash.
2. **Always true.** \`assert.ok(x)\` passes for anything "truthy", meaning anything an \`if\` would treat as true: every value except \`false\`, \`0\`, \`''\`, \`null\`, \`undefined\` and \`NaN\`. And \`validate\` always returns an object. An object is truthy, even \`{ ok: false }\`.
3. **Swallowed.** The assertion inside *does* fail (the email is bad, so \`ok\` is \`false\`), but \`catch\` throws the failure away.

Here is the honest version of the same test:

\`\`\`js
test('an email without @ is refused', () => {
  const result = validate(bad);
  assert.equal(result.ok, false);
  assert.match(result.error, /email/);
});
\`\`\`

### One question for every test

**"Which bug would make this test fail?"** If you can't name one, the test is decoration. It also tells you what to assert:

- **The exact value, not "something".** \`assert.equal(res.statusCode, 400)\`, not \`assert.ok(res.statusCode)\`.
- **The reason, not only the refusal.** A request can be refused for the wrong reason, and the test still be green.
- **What must *not* happen.** "No email was sent" is as much a rule as "the answer was 400".
- **Both sides of every limit.** 5,000 characters is allowed and 5,001 isn't. A \`>=\` typed instead of \`>\` only shows at the edge. These are **edge cases**: the smallest, the largest, the empty, the missing.
- **What it does, not how.** Test what goes in and what comes out. A test that checks which helper functions were called breaks every time someone tidies up, although nothing is wrong.

### Strict on purpose

Always import from \`node:assert/strict\`. Try this with the strict version you imported above:

\`\`\`js
assert.equal('200', 200)
\`\`\`

It fails, as it should: \`'200' !== 200\`. The older \`node:assert\` compares with \`==\`, which thinks the text \`'200'\` and the number \`200\` are equal, and would stay silent.

### How this tutorial checks your tests

Not by reading them, and not by looking at what they print. Your tests are run several times out of sight: once against the right code, where every test must pass, and then against copies with **one bug planted in each**, where at least one test must fail. If a bug gets past your tests, you're told which one. (The idea has a name, *mutation testing*, and there are tools that do it for real projects.)`,
      files: [{ path: 'validate.mjs', starter: VALIDATE_MJS, hidden: true }],
      scenario: {},
    },
    {
      id: 'test-doubles',
      kind: 'read',
      runtime: 'node',
      title: 'Testing code that calls AWS, without AWS',
      minutes: 15,
      body: `\`validate()\` was easy: a value in, a value out. The contact form's handler does something else as well: it calls Amazon SES. If a test ran the real thing, it would need AWS credentials, send a real email on every run, take a second instead of a millisecond, and fail whenever the network hiccups. And you could never test "SES refuses to send", because you can't make SES fail on request.

So in a test, you swap the part that talks to AWS for a stand-in. The general word is a **test double**, like a stunt double in a film. The kind you'll use most is a **mock**: a function that does nothing real, answers what you tell it to, and **remembers every call** so the test can ask about them afterwards.

### mock.fn: a function that takes notes

\`\`\`js
import { mock } from 'node:test';
const send = mock.fn(async () => ({ MessageId: 'test-message' }));
await send({ to: 'team@example.com' });
send.mock.callCount()
\`\`\`

\`\`\`js
send.mock.calls[0].arguments
\`\`\`

\`send.mock.calls\` is a list with one entry per call, and each entry has the \`arguments\` the function was called with. That's how a test asks "was an email sent, and what was in it?" without any email.

### mock.method: replace one method of something that exists

Your handler doesn't take a \`send\` function from outside. It has its own SES client, created at the top of \`index.mjs\`:

\`\`\`text
const ses = new SESv2Client({});
…
await ses.send(new SendEmailCommand({ ... }));
\`\`\`

\`mock.method(object, 'name', replacement)\` swaps one method of an existing object for a mock. But which object? The test can't reach the \`ses\` variable inside \`index.mjs\`. It doesn't have to. \`SESv2Client\` is a *class*: a template that \`new\` makes objects from. A class keeps its methods in one shared place, its \`prototype\`, and every object made from it looks them up there. So every client made with \`new SESv2Client()\` finds \`send\` through \`SESv2Client.prototype\`. Replace \`send\` there, and every SES client uses your function, including the one inside the handler:

\`\`\`js
import { SESv2Client, SendEmailCommand } from '@aws-sdk/client-sesv2';
const fake = mock.method(SESv2Client.prototype, 'send', async () => ({ MessageId: 'test-message' }));
const ses = new SESv2Client({});
await ses.send(new SendEmailCommand({ FromEmailAddress: 'contact-form@example.com' }));
fake.mock.calls[0].arguments[0].input
\`\`\`

The argument of \`send\` is the command, and a command keeps what you gave it in **\`.input\`**. So \`calls[0].arguments[0].input\` is exactly the object your handler built for SES: \`FromEmailAddress\`, \`Destination\`, \`ReplyToAddresses\` and the rest. Notice that this command would have been refused by the real SES (it has no recipient). The mock didn't mind: nothing was sent anywhere.

### Three things a mock can do for a test

| You write | Then |
|---|---|
| \`send.mock.callCount()\` | how often it was called: \`0\` proves "no email was sent" |
| \`send.mock.calls[0].arguments[0].input\` | what the first call asked AWS to do |
| \`send.mock.mockImplementationOnce(async () => { throw new Error('…'); })\` | the **next** call fails, then it's back to normal |

The third one is how you test the day SES is down, on any day you like.

### Each test starts clean

The mock keeps counting from test to test, so a test that expects "one call" would see the calls of the tests before it. \`beforeEach\` runs a function before every test in the file:

\`\`\`text
beforeEach(() => send.mock.resetCalls());
\`\`\`

Tests must not depend on each other, or on the order they run in. If a test only passes when another one ran first, both are broken.

### What a mock can't tell you

A mock answers what *you* told it to. So tests with mocks check **your code's decisions**: the status codes, what it asks AWS for, what it refuses. They can't check that the function's role is allowed to send, that the table exists, or that AWS really accepts the request you built. That takes the real thing: the \`curl\` commands against the deployed API, as in the Build steps of Tutorials 3 and 4. AWS's own testing guide says the same: mocks for the logic, tests in the cloud for how the pieces fit together.

> **Settings come first.** \`index.mjs\` reads \`TO_ADDRESS\` and \`FROM_ADDRESS\` from \`process.env\` when it's loaded, so they must exist before the tests start. Here the practice runner sets them, as Lambda does. On your computer, the command that starts the tests will set them (in the Build step).`,
      scenario: {},
    },
    {
      id: 'test-contact',
      kind: 'try',
      runtime: 'node',
      title: 'Test the contact form, without one email',
      minutes: 30,
      body: `\`index.mjs\` in the second editor is your finished contact function from Tutorial 3, unchanged. \`index.test.mjs\` already has the setup:

- \`mock.method(...)\` replaces \`send\`, so nothing reaches SES.
- \`post(body)\` builds the event API Gateway would send. A handler is just a function: a test calls it with an event and looks at what it returns.
- One test is nearly finished, as the pattern.

Two things are new in that test.

**It's \`async\`, and it \`await\`s the handler.** The handler returns a promise. Without \`await\`, \`res\` would be the promise, not the answer, and \`res.statusCode\` would be \`undefined\`. A test function may be async: the runner waits for it.

**It asserts on two things**: what the function *answered* (\`res.statusCode\`), and what it *did* (the calls to \`send\`). For code that talks to another service, the second matters as much as the first. A function that answers 200 and sends nothing is broken, and so is one that answers 400 after it sent the email.

When your tests are done, the report will have lines without a mark between the ✔ lines, such as "Sending the email failed" with a short stack trace. Those aren't failures. They are your function's own \`console.log\` and \`console.error\`, and that one comes from the test where SES refuses, doing its job.

The body of an answer is a string, as always. To look inside it, parse it:

\`\`\`js
const res = { statusCode: 400, body: '{"error":"Please enter your name."}' };
JSON.parse(res.body).error
\`\`\`

For "the text does *not* contain this", there's the opposite of \`match\`:

\`\`\`js
import assert from 'node:assert/strict';
assert.doesNotMatch('Sorry, your message could not be sent.', /verified/)
\`\`\``,
      task: 'Finish the tests in `index.test.mjs`. A good message: the email goes out from `contact-form@example.com` with the visitor in Reply-To. A message without a name: 400, the error for the visitor in the body, and no email. A bot (the `website` field filled in): 200, and no email. SES refusing: 500, and the body doesn\'t repeat AWS\'s message.',
      hint: 'TODO 1: `assert.equal(email.FromEmailAddress, \'contact-form@example.com\')` and `assert.deepEqual(email.ReplyToAddresses, [\'ada@example.org\'])`. TODO 2: `const res = await handler(post({ ...GOOD, name: \'\' }));` then assert `res.statusCode` is 400, `JSON.parse(res.body).error` is `\'Please enter your name.\'`, and `send.mock.callCount()` is 0. TODO 3: the same with `website: \'https://spam.example\'`, expecting 200 and 0 calls. TODO 4: `send.mock.mockImplementationOnce(async () => { throw new Error(\'Email address is not verified.\'); });` before calling the handler, then 500 and `assert.doesNotMatch(res.body, /verified/)`. Every test is `async`, and every call to `handler` has `await` in front.',
      solution: CONTACT_SOLUTION,
      files: [
        { path: 'index.test.mjs', starter: CONTACT_STARTER, runLabel: 'Run the tests', command: 'node --test' },
        { path: 'index.mjs', starter: CONTACT_MJS, runLabel: 'Run index.mjs' },
      ],
      scenario: CONTACT_SCENARIO,
      probe: variantProbe('index.test.mjs', 'index.mjs', CONTACT_MJS, CONTACT_BUGS),
      check: (attempt) => judgeTests(attempt, 'index.test.mjs', [
        ['fromVisitor', 'Your tests would still pass if the email were sent from the visitor\'s address, which SES refuses. In the first test, assert the sender: `assert.equal(email.FromEmailAddress, \'contact-form@example.com\')`.'],
        ['noReplyTo', 'Your tests would still pass if Reply-To were missing, and the team could no longer answer with one click. In the first test: `assert.deepEqual(email.ReplyToAddresses, [\'ada@example.org\'])`.'],
        ['wrongReplyTo', 'Your tests would still pass if Reply-To held the wrong address, and the team\'s answer went to themselves. Say whose address you expect there: `assert.deepEqual(email.ReplyToAddresses, [\'ada@example.org\'])`.'],
        ['badStatus', 'Your tests would still pass if a message without a name were answered with 200. Add a test that calls `handler(post({ ...GOOD, name: \'\' }))` and asserts `res.statusCode` is 400.'],
        ['sendsInvalid', 'Your tests would still pass if a message without a name were emailed to the team before the 400 went out. In that test, also assert that nothing was sent: `assert.equal(send.mock.callCount(), 0)`.'],
        ['noError', 'Your test for the missing name would still pass if the 400 came without a word for the visitor. Look inside the body: `assert.equal(JSON.parse(res.body).error, \'Please enter your name.\')`.'],
        ['honeypotSends', 'Your tests would still pass if bots\' messages reached the team\'s inbox. Add a test with `{ ...GOOD, website: \'https://spam.example\' }` that asserts no email was sent: `assert.equal(send.mock.callCount(), 0)`.'],
        ['honeypotTells', 'Your test for the bot would still pass if the function answered it with an error, which teaches the bot to skip the hidden field. Assert that the answer is 200.'],
        ['swallows', 'Your tests would still pass if the function answered 200 although SES refused to send: the visitor would see "Thanks" for a message nobody got. Add a test where the next `send` fails (`send.mock.mockImplementationOnce(async () => { throw new Error(\'Email address is not verified.\'); })`) and assert the answer is 500.'],
        ['leaks', 'Your test for SES refusing would still pass if the 500 showed the visitor AWS\'s own error text. Assert that it doesn\'t: `assert.doesNotMatch(res.body, /verified/)`.'],
      ], { offline: true, target: 'index.mjs' }),
      success: 'Every way the contact form can answer is now pinned down, and each test also checks what the function did, not only what it said. The check planted ten bugs in your handler, one at a time: a wrong sender, a missing Reply-To, emails for bots, AWS\'s error text shown to visitors. Your tests caught all ten, and no email left the building.',
    },
    {
      id: 'errors-async',
      kind: 'read',
      runtime: 'node',
      title: 'Testing what goes wrong',
      minutes: 10,
      body: `Most bugs that reach users aren't on the path where everything works: that path gets tried by hand. They're on the paths where something fails. You tested one such path through a status code, the 500 of the contact form. Sometimes the right behavior is an **error**, and you need to assert that too.

### assert.throws: this call must throw

Give it a **function** that makes the call, and what kind of error you expect:

\`\`\`js
import assert from 'node:assert/strict';
assert.throws(() => JSON.parse('{"index": 3, known: ['), SyntaxError)
\`\`\`

Silent: it threw, as expected. If the call *doesn't* throw, the assertion fails:

\`\`\`js
assert.throws(() => JSON.parse('{"index": 3}'), SyntaxError)
\`\`\`

"Missing expected exception". Notice the \`() =>\` in front. \`assert.throws(JSON.parse('…'))\` would run \`JSON.parse\` *before* \`assert.throws\` gets a chance to catch anything.

The second argument says which error you mean. Three forms are worth knowing:

| You pass | It checks |
|---|---|
| \`SyntaxError\` (a class) | the error is of that kind |
| \`/JSON/\` (a regular expression) | the error's name and message, as text, match |
| \`{ name: 'SyntaxError' }\` (an object) | each property you list is the same on the error |

Say which error you expect whenever you can. Without it, a typo in your test (which throws a \`TypeError\`) counts as "it threw", and the test is green for the wrong reason.

### assert.rejects: this promise must fail

Async code doesn't throw in the same moment: it returns a promise that fails later. \`assert.rejects\` waits for it:

\`\`\`js
const failing = async () => { throw new Error('the table is gone'); };
await assert.rejects(failing(), { message: 'the table is gone' })
\`\`\`

Silent again: the promise failed, with that message.

**It needs \`await\`.** \`assert.rejects\` returns a promise itself. Without \`await\`, the test function ends before the check has happened, so the test gets its ✔ whatever your code does. The real \`node --test\` often notices the late failure afterwards and prints a warning that the test "generated asynchronous activity after the test ended", but it's a warning under the report, not a ✖ on the test, and it only appears if the failure arrives before the run is over. The same goes for every \`await handler(...)\`: an assertion that runs after its test has ended can't fail that test.

### Should a handler ever throw?

Look at the study tracker's function. When DynamoDB fails, it has no \`try\` / \`catch\` around \`db.send\`, so the error leaves the handler. That is a decision, and a reasonable one: Lambda writes the error and its stack to the function's log, and API Gateway answers the caller with a generic "Internal server error" of its own, without any of your details in it. What would be *wrong* is catching the error and answering \`200 { saved: true }\`. The page would show "saved" for progress that is gone.

Decisions like that are exactly what tests are for. Nobody will remember in a year why there's no \`try\` there. A test called "when DynamoDB fails, the function does not pretend it saved" will.

### Groups

When a file tests several things, \`describe\` groups its tests under a heading, and the report indents them:

\`\`\`text
describe('PUT /progress/{deckId}', () => {
  test('saves under the user from the token', async () => { ... });
  test('a body that is not JSON: 400', async () => { ... });
});
\`\`\`

A \`const\` inside the \`describe\` function can be used by every test in the group.`,
      scenario: {},
    },
    {
      id: 'test-tracker',
      kind: 'try',
      runtime: 'node',
      title: 'Keep users apart, and prove it',
      minutes: 30,
      body: `The study tracker's most important rule isn't about a status code: **the user comes from the token, never from the request**. It's also the rule that last Friday's tidy-up broke. A request with \`"userId": "…"\` in its body started saving under that ID, and the one request that was tried by hand had no such field, so it still worked.

\`index.mjs\` in the second editor is your finished function from Tutorial 4. The test file has the setup:

- \`send\` is mocked on \`DynamoDBDocumentClient.prototype\`. This mock looks at the command it gets: for a \`QueryCommand\` it answers with \`{ Items: rows }\`, for anything else with \`{}\`. A test puts in \`rows\` what the table should "contain".
- \`event(routeKey, { sub, deckId, body })\` builds what API Gateway sends after its JWT authorizer accepted the token of user \`sub\`. Leave \`sub\` out, and nobody is signed in.
- \`sent()\` lists the commands the function sent, in order.

To ask what kind of command was sent, use \`instanceof\`, which is \`true\` when the object was made with \`new\` and that name (\`new PutCommand(...)\` is an \`instanceof PutCommand\`):

\`\`\`js
import { PutCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
const command = new PutCommand({ TableName: 'StudyProgress', Item: { userId: 'ana', deckId: 'aws-basics' } });
[command instanceof PutCommand, command instanceof QueryCommand, command.input.Item.userId]
\`\`\`

The first test is nearly done. Read it before you write yours: it doesn't only check the answer, it checks that DynamoDB was asked for **Ana's partition and nothing else**. A function that read the whole table and happened to return the right rows would fail it.`,
      task: 'Finish the tests in `index.test.mjs`. GET: the answer lists the deck without its `userId`, and a request with nobody signed in gets 401 without DynamoDB being asked. PUT: progress is saved under the token\'s user even when the body claims another `userId`; a body that isn\'t JSON gets 400 and nothing is sent; and when DynamoDB fails, the handler rejects instead of answering as if it worked.',
      hint: 'TODO 1: `assert.deepEqual(JSON.parse(res.body), { decks: [{ deckId: \'aws-basics\', index: 3, known: [\'s3-1\'], unknown: [] }] })`. TODO 2: `const res = await handler(event(\'GET /progress\'));` then 401 and `send.mock.callCount()` is 0. TODO 3: `await handler(event(\'PUT /progress/{deckId}\', { sub: ANA, deckId: \'aws-basics\', body: { ...progress, userId: BEN } }))`, then `const [command] = sent();`, `assert.ok(command instanceof PutCommand)` and `assert.equal(command.input.Item.userId, ANA)`. TODO 4: `body: \'{"index": 3, known: [\'`, then 400 and 0 calls. TODO 5: `send.mock.mockImplementationOnce(async () => { throw new Error(\'Internal server error\'); });` then `await assert.rejects(handler(event(\'PUT /progress/{deckId}\', { sub: ANA, deckId: \'aws-basics\', body: progress })));`.',
      solution: TRACKER_SOLUTION,
      files: [
        { path: 'index.test.mjs', starter: TRACKER_STARTER, runLabel: 'Run the tests', command: 'node --test' },
        { path: 'index.mjs', starter: TRACKER_MJS, runLabel: 'Run index.mjs' },
      ],
      scenario: TRACKER_SCENARIO,
      probe: variantProbe('index.test.mjs', 'index.mjs', TRACKER_MJS, TRACKER_BUGS),
      check: (attempt) => judgeTests(attempt, 'index.test.mjs', [
        ['scan', 'Your tests would still pass if the function read the whole table with a Scan. Keep the first test\'s `assert.ok(command instanceof QueryCommand)` and its check of `ExpressionAttributeValues`.'],
        ['keepsUserId', 'Your tests would still pass if each deck in the answer carried its `userId`. In the first test, compare the whole body: `assert.deepEqual(JSON.parse(res.body), { decks: [{ deckId: \'aws-basics\', index: 3, known: [\'s3-1\'], unknown: [] }] })`.'],
        ['no401', 'Your tests would still pass if the function stopped checking that someone is signed in. Add a test that calls `handler(event(\'GET /progress\'))`, with no `sub`, and asserts the answer is 401.'],
        ['anon200', 'Your test for a request with nobody signed in would still pass if the answer were 200 with an empty list. Assert the status: `assert.equal(res.statusCode, 401)`.'],
        ['anonAsks', 'Your test for a request with nobody signed in would still pass if DynamoDB were asked before the 401 went out. In that test, also assert that nothing was sent: `assert.equal(send.mock.callCount(), 0)`.'],
        ['trustsBody', 'Your tests would still pass with last Friday\'s bug: a request that says `userId: BEN` in its body saves under Ben\'s ID. Add a test where Ana sends `{ ...progress, userId: BEN }`, then look at what went to DynamoDB: `const [command] = sent(); assert.equal(command.input.Item.userId, ANA)`.'],
        ['badJsonSaves', 'Your tests would still pass if a body that isn\'t JSON were saved as empty progress, wiping what the person had. Add a test with `body: \'{"index": 3, known: [\'` that asserts the answer is 400 and `send.mock.callCount()` is 0.'],
        ['badJsonSaid', 'Your test for the body that isn\'t JSON would still pass if the function answered 200 and "saved" for it. Assert the status: `assert.equal(res.statusCode, 400)`.'],
        ['badJsonSends', 'Your test for the body that isn\'t JSON would still pass if empty progress were written before the 400 went out. In that test, also assert that nothing was sent: `assert.equal(send.mock.callCount(), 0)`.'],
        ['swallows', 'Your tests would still pass if the function answered "saved" although DynamoDB failed. Make the next call fail with `send.mock.mockImplementationOnce(async () => { throw new Error(\'Internal server error\'); })`, then `await assert.rejects(handler(event(\'PUT /progress/{deckId}\', { sub: ANA, deckId: \'aws-basics\', body: progress })))`. Don\'t forget the `await`.'],
      ], { offline: true, target: 'index.mjs' }),
      success: 'Last Friday\'s bug can\'t come back unnoticed: the check planted it in your function, with nine others, and your tests failed each time. That includes the two that matter most here: saving under a user ID from the body, and saying "saved" when DynamoDB said no.',
    },
    {
      id: 'ci',
      kind: 'read',
      title: 'Tests that run themselves',
      minutes: 10,
      body: `Tests only protect you if they run. People forget, most of all on a Friday afternoon. So teams have a machine run the tests **on every push**, and treat a red result as "this change doesn't go out". That practice is called **continuous integration** (CI).

GitHub has it built in, as **GitHub Actions**: you add a small file to your repository that says "when this happens, on a fresh computer, run these commands". The computer is a **runner**: a virtual machine GitHub starts for the job and throws away afterwards. The file is a **workflow**, written in YAML (a text format where indentation shows what belongs to what). This is the one you'll use in the Build step:

\`\`\`text
${WORKFLOW}
\`\`\`

| Part | Means |
|---|---|
| \`on: push: paths:\` | Run when a push changes a file under \`javascript/api-tests/\`, or this workflow file. Pushes that only touch your other projects don't start it. |
| \`permissions: contents: read\` | All the job may do with your repository is read it. |
| \`runs-on: ubuntu-latest\` | The runner is a Linux machine. |
| \`defaults: run: working-directory:\` | Run every command in the project's folder, not at the top of the repository. |
| \`actions/checkout@v7\` | A ready-made step that copies your repository onto the runner. |
| \`actions/setup-node@v7\` with \`node-version: 24\` | Installs Node.js 24, the version your functions run on in Lambda (\`nodejs24.x\`). |
| \`npm ci\` | Installs exactly the package versions written in \`package-lock.json\`. |
| \`npm test\` | Runs the \`test\` script from \`package.json\`: \`node --test\`. |

### Where the file goes

GitHub only looks for workflows in one place: the folder **\`.github/workflows\` at the top of the repository**. Your \`aws-study-projects\` repository holds many projects in subfolders, so the workflow lives at the top and *points* at the project with \`working-directory\` and \`paths\`. A workflow file inside \`javascript/api-tests/\` would simply never run.

### How a machine knows the tests failed

Every command ends with an **exit code**: a number, where \`0\` means "it worked" and anything else means "it didn't". \`node --test\` exits with \`1\` when any test fails. The runner stops at the first step that doesn't exit with \`0\`, marks the run as failed, and GitHub shows a red ✖ next to the commit.

### Two files that make it repeatable

- **\`package.json\`** names the packages the tests need (the AWS SDK clients: on Lambda they come with the runtime, on your computer and on the runner they don't) and holds the \`test\` script.
- **\`package-lock.json\`** records the exact version of every package that was installed. \`npm ci\` refuses to run without it, and installs exactly those versions, so the runner tests what you tested. Commit both files. Never commit \`node_modules\`.

> **This checks your code, not your AWS account.** With \`send\` mocked, the workflow needs no AWS credentials at all, so there are none to leak. Tests against deployed resources are a separate, later stage, with their own account and their own care.`,
    },
    {
      id: 'exam-tips',
      kind: 'read',
      title: 'Exam tips: Developer Associate',
      minutes: 8,
      body: `The AWS Certified Developer – Associate exam guide has two tasks about testing in its Deployment domain: *test applications in development environments* and *automate deployment testing*. It asks about the AWS side of what you just did:

- **Unit, integration, end-to-end.** A unit test runs an isolated piece of code, usually with mocks, as in this tutorial. An integration test checks two or more components working together, typically in the cloud. AWS's guidance for serverless: mocks for your logic, and tests against deployed resources for everything between the services, because permissions, quotas and configuration only exist there.
- **Test events.** A test event is the JSON you invoke a function with, like this tutorial's \`post(body)\`. The Lambda console saves them per function: **private** ones (up to 10, only for their creator) or **shareable** ones, which Lambda stores in an Amazon EventBridge schema registry called \`lambda-testevent-schemas\`. "Developers need to share test events" → shareable test events.
- **\`aws lambda invoke\`** runs a deployed function with a payload from the command line. The payload can be up to 6 MB for a synchronous call, 1 MB for an asynchronous one.
- **AWS SAM CLI.** \`sam local invoke\` runs a function once on your computer, in a Docker container like Lambda's runtime. \`sam local start-api\` serves your functions behind a local HTTP server. \`sam local generate-event\` writes sample event payloads for many services. "Test a function locally before deploying" → \`sam local invoke\`.
- **Mock integrations in API Gateway.** A REST API method can answer straight from API Gateway, with no backend at all. The classic use: another team needs to build against your API before your function exists.
- **Stages and aliases.** An API Gateway **stage** (\`dev\`, \`prod\`) is a named reference to a deployment of the API, with its own URL. A Lambda **alias** is a pointer to a function version that you can move, or use to split traffic between two versions. "Test the new version without touching production" usually means one of these two.
- **AWS CodeBuild** is AWS's service for what GitHub Actions did here. Its commands live in a \`buildspec.yml\` with four phases: \`install\`, \`pre_build\`, \`build\`, \`post_build\`. If a command fails, its phase fails. Its \`reports\` section collects test results into **test reports**, in JUnit XML unless you say otherwise (\`node --test --test-reporter=junit\` writes that format), and a report is kept for 30 days.
- **An error your function doesn't catch** reaches the caller as API Gateway's own "Internal server error", and API Gateway doesn't retry. On a REST API with Lambda proxy integration that is a 502 (a 500 when API Gateway couldn't invoke the function at all). To choose the status code and the message yourself, catch the error and return a proper response, as the contact form does.
- **Generated tests.** The exam guide lists using Amazon Q Developer to generate automated tests. Whoever writes a test, the question from this tutorial decides whether it's worth keeping: which bug would make it fail?`,
    },
    {
      id: 'quiz',
      kind: 'quiz',
      title: 'Check yourself',
      minutes: 6,
      questions: [
        { q: 'A test calls `validate(badInput)` and has no assertion. When does it fail?', options: ['Whenever validate returns { ok: false }', 'Only when validate throws an error', 'Whenever the input is bad', 'Never, under any circumstances'], answer: 1, explain: 'A test fails when something in it throws. Without an assertion, only a crash can do that. Whatever validate returns, right or wrong, the test is green.' },
        { q: 'Which assertion checks that `result` equals `{ ok: true, value: { name: \'Ada\' } }`?', options: ['assert.deepEqual(result, { ok: true, value: { name: \'Ada\' } })', 'assert.equal(result, { ok: true, value: { name: \'Ada\' } })', 'assert.ok(result)', 'assert.match(result, /Ada/)'], answer: 0, explain: 'equal compares like ===, which for two objects asks whether they are the same object. deepEqual compares the contents, all the way down.' },
        { q: 'Your tests replace `SESv2Client.prototype.send` with a mock. What do they no longer tell you?', options: ['Which status code the function answers', 'What the function asks SES to send', 'Whether the function\'s role is allowed to send email', 'Whether a bot\'s message is dropped'], answer: 2, explain: 'A mock answers what you told it to. Permissions, verified addresses and quotas only exist in AWS: check those against the deployed function.' },
        { q: 'A test contains `assert.rejects(handler(event));` without `await`, and the handler doesn\'t reject. What does the test report?', options: ['It fails with "Missing expected rejection"', 'The test gets a ✔: it ended before the check happened', 'It is skipped', 'It fails with a SyntaxError'], answer: 1, explain: 'assert.rejects returns a promise. Without await, the test function finishes first, so the test itself is reported as passed. Node may print a warning about "asynchronous activity after the test ended" later, but the ✔ is already given.' },
        { q: 'How do you test "when SES is down, the visitor gets a 500"?', options: ['Wait for an SES outage', 'Delete the verified address before each test run', 'It can\'t be tested', 'Make the mocked send throw for the next call, then assert on the answer'], answer: 3, explain: '`send.mock.mockImplementationOnce(...)` with a function that throws makes the next call fail. Failure paths are where mocks are most useful: you can\'t order a real outage.' },
        { q: 'Your repository holds many projects. The tests of one are in `javascript/api-tests/`. Where does its GitHub Actions workflow file go?', options: ['javascript/api-tests/.github/workflows/', 'javascript/api-tests/workflow.yml', '.github/workflows/ at the top of the repository, with working-directory set to the project', 'Anywhere, as long as it ends in .yml'], answer: 2, explain: 'GitHub only reads workflows from .github/workflows at the top of the repository. The workflow points at the project folder with working-directory (and paths, to run only when that project changes).' },
      ],
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards',
      minutes: 5,
      cards: [
        { id: 'js6-test', front: 'A test with Node\'s built-in runner', back: '`import { test } from \'node:test\'; import assert from \'node:assert/strict\'; test(\'what should happen\', () => { assert.equal(actual, expected); });`', tags: ['testing'], difficulty: 'easy' },
        { id: 'js6-pass', front: 'When does a test pass, and when does it fail?', back: 'It passes when its function finishes (or its promise fulfills) without throwing. It fails when anything in it throws, such as a failed assertion.', tags: ['testing'], difficulty: 'easy' },
        { id: 'js6-aaa', front: 'Arrange, act, assert', back: 'Set up the input, call the code once, check what came back (and what it did).', tags: ['testing'], difficulty: 'easy' },
        { id: 'js6-deep', front: '`assert.equal` vs `assert.deepEqual`', back: '`equal`: the same value (like ===). `deepEqual`: objects or arrays with the same contents, all the way down.', tags: ['assert'], difficulty: 'medium' },
        { id: 'js6-mock', front: 'Replace the SDK\'s `send` for every SES client in a test file', back: '`const send = mock.method(SESv2Client.prototype, \'send\', async () => ({ MessageId: \'test\' }));`', hint: 'mock comes from node:test', tags: ['mocks'], difficulty: 'hard' },
        { id: 'js6-calls', front: 'What did the code ask AWS to do, in the first call of a mocked `send`?', back: '`send.mock.calls[0].arguments[0].input`: the command\'s input. `send.mock.callCount()` says how many calls there were.', tags: ['mocks'], difficulty: 'medium' },
        { id: 'js6-rejects', front: 'Assert that an async call fails', back: '`await assert.rejects(handler(event), { name: \'InternalServerError\' })`: with `await`, or the test ends before the check.', tags: ['assert', 'async'], difficulty: 'medium' },
        { id: 'js6-ci', front: 'Where does a GitHub Actions workflow file live, and what makes a run fail?', back: 'In `.github/workflows/` at the top of the repository. A step that exits with anything but 0 fails the run: `node --test` exits with 1 when a test fails.', tags: ['ci'], difficulty: 'medium' },
      ],
    },
    {
      id: 'build',
      kind: 'build',
      title: 'Build it for real',
      minutes: 50,
      body: `Run the same tests on your own computer with the real \`node --test\`, then let GitHub run them on every push. Nothing is created in AWS, and no AWS credentials are used: the tests never leave your machine.

**Before you start:** Node.js 24 or newer with \`npm\` (\`node --version\`; install it from [nodejs.org](https://nodejs.org) if it's missing or older), and the \`aws-study-projects\` repository from *Start here*, cloned in your home folder and pushed to GitHub.

1. **A project folder inside your repository**, with one subfolder per function:

\`\`\`sh
cd ~/aws-study-projects
mkdir -p javascript/api-tests/contact-form javascript/api-tests/study-tracker
cd javascript/api-tests
\`\`\`

2. **Save the six files** from this tutorial's editors:

| From the step | Save as |
|---|---|
| *Your first tests* | \`contact-form/validate.mjs\` and \`contact-form/validate.test.mjs\` |
| *Test the contact form, without one email* | \`contact-form/index.mjs\` and \`contact-form/index.test.mjs\` |
| *Keep users apart, and prove it* | \`study-tracker/index.mjs\` and \`study-tracker/index.test.mjs\` |

Each test file imports \`./index.mjs\` or \`./validate.mjs\`, the file next to it, so the two folders don't get in each other's way. These are copies, so this step works even if you skipped the earlier Build steps. On a real project the test file sits in the function's own folder, next to the \`index.mjs\` you zip and deploy, so the tests can't drift from what's live.

3. **\`package.json\`, and the AWS SDK.** On Lambda, the SDK comes with the runtime. On your computer it doesn't, so the tests need it installed. \`--save-dev\` records the packages as *development* dependencies: needed to work on the project. That fits these two functions, which you deployed as one file that uses the SDK inside Lambda. When you ship the SDK in the zip, as AWS recommends and as you did in Tutorial 5, install it without \`--save-dev\`, and the same lock file then pins what you test and what you deploy.

\`\`\`sh
npm init -y
npm install --save-dev @aws-sdk/client-sesv2 @aws-sdk/client-dynamodb @aws-sdk/lib-dynamodb
\`\`\`

That created \`package.json\`, \`package-lock.json\` and a \`node_modules\` folder.

4. **The test script.** Your functions read their settings from environment variables when they're loaded, so the script sets them first. The values are the ones your tests expect, and nothing is sent to these addresses:

\`\`\`sh
npm pkg set scripts.test="TO_ADDRESS=team@example.com FROM_ADDRESS=contact-form@example.com TABLE_NAME=StudyProgress node --test --test-reporter=spec"
\`\`\`

\`npm pkg set\` writes that line into the \`scripts\` part of \`package.json\` (open the file and look). \`NAME=value\` in front of a command sets a variable for that one command.

\`node --test\` finds every \`*.test.mjs\` file in the folder and its subfolders (it leaves \`node_modules\` alone). \`--test-reporter=spec\` asks for the report you saw in practice. In a terminal that's what you get anyway, but when the output goes somewhere else, as it does on GitHub, Node switches to a format meant for other programs, and this flag keeps it readable.

5. **Run them:**

\`\`\`sh
npm test
\`\`\`

Three test files, a \`✔\` in front of every test, and at the end \`ℹ fail 0\`. The lines without a mark are your function's own \`console.log\` and \`console.error\`, the lines that would be in its log in Amazon CloudWatch: "Message sent to the team", and "Sending the email failed" with a few lines of stack trace under it. That one isn't a failing test. It's the test where SES refuses, doing its job. To run only the tests whose name contains a word:

\`\`\`sh
npm test -- --test-name-pattern="bot"
\`\`\`

Files in which no test matches show up as one ✔ line with the file's name.

6. **Break it on purpose.** Open \`study-tracker/index.mjs\` and put last Friday's bug back: in \`saveProgress\`, change \`Item: { userId,\` to \`Item: { userId: progress.userId ?? userId,\`. Then:

\`\`\`sh
npm test
echo "exit code: $?"
\`\`\`

A \`✖\` on the test that caught it and on its group, then under **failing tests** the test's name and the two user IDs it compared, \`ℹ fail 1\`, and \`exit code: 1\`. Now **undo the change** and run \`npm test\` again: back to \`fail 0\`.

7. **Keep \`node_modules\` out of Git**, and commit the rest:

\`\`\`sh
echo "node_modules/" > .gitignore
git add .
git commit -m "Tests for the contact form and the study tracker"
\`\`\`

8. **The workflow.** It goes at the **top** of the repository, not in the project folder:

\`\`\`sh
cd ~/aws-study-projects
mkdir -p .github/workflows
cat > .github/workflows/javascript-api-tests.yml <<'EOF'
${WORKFLOW}
EOF
git add .github/workflows/javascript-api-tests.yml
git commit -m "Run the API tests on every push"
git push
\`\`\`

Indentation matters in this file: use the spaces exactly as shown, never tabs. If \`git push\` is refused with a message about the \`workflow\` scope, your sign-in isn't allowed to change workflow files yet. With the GitHub command line: \`gh auth refresh --scopes workflow\`, then push again.

9. **Watch it run.** Open your repository on GitHub and click the **Actions** tab. A run called "Run the API tests on every push" is in progress, or already has a green check mark. Click it, then the **test** job, and open the \`npm test\` step: the same report as on your computer.

10. **Let it catch something.** Put the bug from step 6 back, then:

\`\`\`sh
git commit -am "Trust the userId in the body (a bad idea)"
git push
\`\`\`

A red ✖ appears next to the commit. Open the run in the **Actions** tab: the failing test is named in the log. Undo the bug, then commit and push once more:

\`\`\`sh
git commit -am "Take the user from the token again"
git push
\`\`\`

The check mark is green again. On a team, that red mark is what stops a change before it's deployed.

**When you move to a newer runtime:** Lambda retires each Node.js runtime around the time Node.js itself stops supporting that version; the dates are in AWS's [Lambda runtimes](https://docs.aws.amazon.com/lambda/latest/dg/lambda-runtimes.html) table (read 2026-11-30: \`nodejs24.x\` is deprecated on April 30, 2028, and the newer \`nodejs26.x\` is already there). Change \`node-version\` in the workflow to the new version and push. If the tests are green, you know the move is safe before you touch the function.

**Cost:** nothing. No AWS resources are involved, and GitHub's standard runners are free for public repositories. (A private repository has a monthly amount included in its plan.)

**To clean up:** there's nothing to delete in AWS. If you'd rather not have the workflow run any more, remove it and push. \`node_modules\` can go at any time: \`npm ci\` brings it back.

\`\`\`sh
cd ~/aws-study-projects
git rm .github/workflows/javascript-api-tests.yml
git commit -m "Stop running the API tests"
git push
rm -rf javascript/api-tests/node_modules
\`\`\``,
      checklist: [
        '`npm test` on my computer ends with `fail 0`',
        'With the bug put back, one test failed and the exit code was 1',
        '`package.json` and `package-lock.json` are committed, `node_modules` is not',
        'The workflow file is in `.github/workflows` at the top of my repository',
        'The Actions tab shows a green run, and showed a red one when I pushed the bug',
        'I undid the bug, and the last run is green',
      ],
    },
  ],
};

export default tutorial;
