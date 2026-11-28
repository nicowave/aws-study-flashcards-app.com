// Tutorial 6's steps ask for tests. Their checks must tell real tests from
// ones that can't fail, whatever style the learner writes in.
import { describe, it, expect } from 'vitest';
import { nodeRunner } from '../../engine/js/nodeJs';
import tutorial, { FIRST_STARTER, FIRST_SOLUTION, CONTACT_STARTER, CONTACT_SOLUTION, TRACKER_STARTER, TRACKER_SOLUTION } from './tutorials/06-api-tests';

const r = nodeRunner();
const step = (id) => tutorial.steps.find((s) => s.id === id);

// Runs `code` as the step's first file (or runs another of its files, with `run`)
const attempt = async (id, code, { run } = {}) => {
  const s = step(id);
  await r.reset({ scenario: s.scenario });
  const files = Object.fromEntries(s.files.map((f, i) => [f.path, i === 0 ? code : f.starter]));
  const result = await r.run({ path: run || s.files[0].path, files, probe: s.probe });
  const verdict = s.check({ result, aws: result.aws, probe: result.probe?.value, probeError: result.probe?.error, files, diagnostics: [], kind: 'run', sources: files });
  return { verdict, result, probe: result.probe?.value };
};

const HEAD = `import { test, describe, it, beforeEach, mock } from 'node:test';
import assert from 'node:assert/strict';
`;

describe('Tutorial 6 / first-tests', () => {
  const head = `${HEAD}import { validate } from './validate.mjs';
const GOOD = { name: 'Ada Lovelace', email: 'ada@example.org', message: 'Do you run workshops in December?' };
`;

  it('the answer catches every planted bug, and passes on the right code', async () => {
    const { verdict, probe, result } = await attempt('first-tests', FIRST_SOLUTION);
    expect(verdict).toBe(true);
    expect(probe.right).toMatchObject({ pass: 5, fail: 0, error: null });
    for (const [name, run] of Object.entries(probe)) if (name !== 'right') expect([name, run.fail > 0]).toEqual([name, true]);
    expect(result.tests).toHaveLength(5);
    expect(result.stdout).toContain('ℹ pass 5\nℹ fail 0\n');
  });

  it('accepts the same tests written another way', async () => {
    const { verdict } = await attempt('first-tests', `${head}
describe('validate', () => {
  it('accepts and trims', () => {
    const { ok, value } = validate({ name: ' Ada Lovelace ', email: 'ada@example.org ', message: ' Do you run workshops in December?' });
    assert.strictEqual(ok, true);
    assert.deepStrictEqual(value, GOOD);
  });
  it('refuses a bad email', () => {
    assert.deepStrictEqual(validate({ ...GOOD, email: 'ada@@example.org' }), { ok: false, error: 'Please enter a valid email address.' });
  });
  it('has its limit at 5000', () => {
    assert.ok(validate({ ...GOOD, message: 'x'.repeat(5000) }).ok);
    assert.ok(!validate({ ...GOOD, message: 'x'.repeat(5001) }).ok);
  });
});`);
    expect(verdict).toBe(true);
  });

  it('says what to do when there are no tests, or one that fails on the right code', async () => {
    expect((await attempt('first-tests', `${head}console.log('✔ a good message is accepted (0.3ms)\\nℹ tests 5\\nℹ pass 5\\nℹ fail 0');`)).verdict).toMatch(/^No test ran/);
    expect((await attempt('first-tests', `${head}test('wrong', () => { assert.equal(validate(GOOD).ok, false); });`)).verdict).toMatch(/One of your tests fails although the code is right: "wrong"/);
  });

  it('is not fooled by tests that cannot fail', async () => {
    const bad = "{ ...GOOD, email: 'ada.example.org' }";
    const long = "{ ...GOOD, message: 'm'.repeat(5001) }";
    const fakes = {
      starter: FIRST_STARTER,
      noAssertions: `${head}test('trimmed', () => { validate({ ...GOOD, name: ' Ada ' }); });
test('email', () => { validate(${bad}); });
test('5000', () => { validate({ ...GOOD, message: 'm'.repeat(5000) }); });
test('5001', () => { validate(${long}); });`,
      alwaysTrue: `${head}test('trimmed', () => { assert.ok(validate({ ...GOOD, name: ' Ada ' })); });
test('email', () => { assert.ok(validate(${bad})); assert.equal(typeof validate(${bad}).ok, 'boolean'); });
test('5001', () => { assert.notEqual(validate(${long}), undefined); });`,
      swallowed: `${head}test('trimmed', () => { try { assert.deepEqual(validate({ ...GOOD, name: ' Ada Lovelace ' }), { ok: true, value: GOOD }); } catch {} });
test('email', () => { try { assert.equal(validate(${bad}).ok, false); assert.match(validate(${bad}).error, /email/); } catch {} });
test('5000', () => { try { assert.equal(validate({ ...GOOD, message: 'm'.repeat(5000) }).ok, true); } catch {} });
test('5001', () => { try { assert.equal(validate(${long}).ok, false); } catch {} });`,
      skipped: FIRST_SOLUTION.replace(/test\('a (good message comes|message of 5,001)/g, "test.skip('a $1"),
    };
    for (const [name, code] of Object.entries(fakes)) {
      const { verdict } = await attempt('first-tests', code);
      expect([name, typeof verdict, /would still pass if/.test(verdict)]).toEqual([name, 'string', true]);
    }
  }, 60000);

  it('names the gap: each missing test gets its own message', async () => {
    const without = (name) => FIRST_SOLUTION.replace(new RegExp(`\\ntest\\('${name}[\\s\\S]*?\\n}\\);(\\n|$)`), '\n');
    expect((await attempt('first-tests', without('a good message comes back trimmed'))).verdict).toMatch(/stopped trimming spaces/);
    expect((await attempt('first-tests', without('an email without @'))).verdict).toMatch(/accepted an email without @/);
    expect((await attempt('first-tests', FIRST_SOLUTION.replace("  assert.match(result.error, /email/);\n", ''))).verdict).toMatch(/refused for some other reason/);
    expect((await attempt('first-tests', without('a message of 5,001'))).verdict).toMatch(/stopped checking lengths/);
    expect((await attempt('first-tests', without('a message of exactly 5,000'))).verdict).toMatch(/exactly 5,000 characters/);
  }, 60000);

  it('judges the tests whichever file was run, and stays quiet on a syntax error', async () => {
    expect((await attempt('first-tests', FIRST_SOLUTION, { run: 'validate.mjs' })).verdict).toBe(true);
    expect((await attempt('first-tests', `${FIRST_SOLUTION}\ntest('oops', () => {`)).verdict).toBeNull();
    expect((await attempt('first-tests', `${FIRST_SOLUTION}\ntest('oops', () => {`, { run: 'validate.mjs' })).verdict).toMatch(/validate\.test\.mjs couldn't be loaded/);
  });
});

describe('Tutorial 6 / test-contact', () => {
  it('the answer catches every planted bug without reaching AWS', async () => {
    const { verdict, probe, result } = await attempt('test-contact', CONTACT_SOLUTION);
    expect(verdict).toBe(true);
    expect(probe.right).toMatchObject({ pass: 4, fail: 0, error: null, calls: 0 });
    for (const [name, run] of Object.entries(probe)) if (name !== 'right') expect([name, run.fail > 0]).toEqual([name, true]);
    expect(result.aws.ses.sent).toEqual([]);
  });

  it('accepts another style: describe, strictEqual, mock.fn through mockImplementation, try/catch', async () => {
    const { verdict } = await attempt('test-contact', `${HEAD}import { SESv2Client, SendEmailCommand } from '@aws-sdk/client-sesv2';
import { handler } from './index.mjs';

const send = mock.method(SESv2Client.prototype, 'send');
const call = (fields) => handler({ body: JSON.stringify({ name: 'Grace', email: 'grace@example.org', message: 'Hello', ...fields }) });

describe('POST /contact', () => {
  beforeEach(() => {
    send.mock.resetCalls();
    send.mock.mockImplementation(async () => ({ MessageId: '1' }));
  });

  it('sends one email, from us, with the visitor in Reply-To', async () => {
    const { statusCode } = await call();
    assert.strictEqual(statusCode, 200);
    assert.strictEqual(send.mock.calls.length, 1);
    const [command] = send.mock.calls[0].arguments;
    assert.ok(command instanceof SendEmailCommand);
    assert.strictEqual(command.input.FromEmailAddress, process.env.FROM_ADDRESS);
    assert.deepStrictEqual(command.input.ReplyToAddresses, ['grace@example.org']);
  });
  it('refuses a bad email', async () => {
    const res = await call({ email: 'nope' });
    assert.deepStrictEqual([res.statusCode, send.mock.callCount()], [400, 0]);
    assert.match(JSON.parse(res.body).error, /email/);
  });
  it('drops bots quietly', async () => {
    const res = await call({ website: 'x' });
    assert.deepStrictEqual({ status: res.statusCode, emails: send.mock.callCount() }, { status: 200, emails: 0 });
  });
  it('hides the reason when SES fails', async () => {
    send.mock.mockImplementation(async () => { throw new Error('Email address is not verified.'); });
    const res = await call();
    assert.strictEqual(res.statusCode, 500);
    assert.ok(!res.body.includes('verified'));
  });
});`);
    expect(verdict).toBe(true);
  });

  it('is not fooled, and says what is missing', async () => {
    expect((await attempt('test-contact', CONTACT_STARTER)).verdict).toMatch(/from the visitor's address/);
    const without = (name) => CONTACT_SOLUTION.replace(new RegExp(`\\ntest\\('${name}[\\s\\S]*?\\n}\\);`), '');
    expect((await attempt('test-contact', CONTACT_SOLUTION.replace("  assert.deepEqual(email.ReplyToAddresses, ['ada@example.org']);\n", ''))).verdict).toMatch(/Reply-To were missing/);
    // counting the addresses isn't saying whose they are
    expect((await attempt('test-contact', CONTACT_SOLUTION.replace("  assert.deepEqual(email.ReplyToAddresses, ['ada@example.org']);", '  assert.equal(email.ReplyToAddresses.length, 1);'))).verdict).toMatch(/Reply-To held the wrong address/);
    expect((await attempt('test-contact', without('a message without a name'))).verdict).toMatch(/answered with 200/);
    expect((await attempt('test-contact', CONTACT_SOLUTION.replace("  assert.equal(JSON.parse(res.body).error, 'Please enter your name.');\n  assert.equal(send.mock.callCount(), 0);", "  assert.equal(JSON.parse(res.body).error, 'Please enter your name.');"))).verdict).toMatch(/emailed to the team before the 400/);
    expect((await attempt('test-contact', CONTACT_SOLUTION.replace("  assert.equal(JSON.parse(res.body).error, 'Please enter your name.');\n", ''))).verdict).toMatch(/without a word for the visitor/);
    expect((await attempt('test-contact', without('a bot that fills'))).verdict).toMatch(/bots' messages reached/);
    expect((await attempt('test-contact', CONTACT_SOLUTION.replace("website: 'https://spam.example' }));\n\n  assert.equal(res.statusCode, 200);", "website: 'https://spam.example' }));\n"))).verdict).toMatch(/answered it with an error/);
    expect((await attempt('test-contact', without('when SES refuses'))).verdict).toMatch(/although SES refused/);
    expect((await attempt('test-contact', CONTACT_SOLUTION.replace('  assert.doesNotMatch(res.body, /verified/);\n', ''))).verdict).toMatch(/AWS's own error text/);
    // the handler is never awaited, so nothing is checked
    expect((await attempt('test-contact', CONTACT_SOLUTION.replace(/const res = await handler/g, 'const res = handler').replace(/assert\.(equal|deepEqual|doesNotMatch)\(/g, 'void ('))).verdict).not.toBe(true);
  }, 60000);

  it('notices tests that would call the real AWS', async () => {
    const real = CONTACT_SOLUTION
      .replace("const send = mock.method(SESv2Client.prototype, 'send', async () => ({ MessageId: 'test-message' }));", "const send = mock.method(SESv2Client.prototype, 'send');")
      .replace(/\ntest\('when SES refuses[\s\S]*$/, '');
    const { verdict, result } = await attempt('test-contact', real);
    expect(result.tests.every((t) => t.ok)).toBe(true);
    expect(verdict).toMatch(/reached the practice AWS account/);
  });
});

describe('Tutorial 6 / test-tracker', () => {
  it('the answer catches every planted bug without reaching AWS', async () => {
    const { verdict, probe, result } = await attempt('test-tracker', TRACKER_SOLUTION);
    expect(verdict).toBe(true);
    expect(probe.right).toMatchObject({ pass: 5, fail: 0, error: null, calls: 0 });
    for (const [name, run] of Object.entries(probe)) if (name !== 'right') expect([name, run.fail > 0]).toEqual([name, true]);
    expect(result.stdout).toContain('▶ GET /progress\n  ✔ asks DynamoDB for the decks of the signed-in user only (');
    expect(result.aws.dynamodb.StudyProgress).toEqual([]);
  });

  it('accepts try/catch instead of assert.rejects, and a 401 test on the other route', async () => {
    const code = TRACKER_SOLUTION
      .replace("const res = await handler(event('GET /progress'));", "const res = await handler(event('PUT /progress/{deckId}', { deckId: 'aws-basics', body: { index: 1, known: [], unknown: [] } }));")
      .replace(/    await assert\.rejects\([\s\S]*?\n    \);/, `    let caught = null;
    try {
      await handler(event('GET /progress', { sub: ANA }));
    } catch (err) {
      caught = err;
    }
    assert.strictEqual(caught, down);`);
    expect(code).toContain('caught = err');
    expect((await attempt('test-tracker', code)).verdict).toBe(true);
  });

  it('is not fooled, and says what is missing', async () => {
    expect((await attempt('test-tracker', TRACKER_STARTER)).verdict).toMatch(/carried its `userId`/);
    const without = (name) => TRACKER_SOLUTION.replace(new RegExp(`\\n  test\\('${name}[\\s\\S]*?\\n  }\\);\\n`), '\n');
    expect((await attempt('test-tracker', TRACKER_SOLUTION.replace("    assert.ok(command instanceof QueryCommand);\n    assert.deepEqual(command.input.ExpressionAttributeValues, { ':u': ANA });\n    assert.deepEqual(JSON.parse(res.body)", '    assert.ok(JSON.parse(res.body)'))).verdict).toMatch(/whole table with a Scan/);
    expect((await attempt('test-tracker', without('without a signed-in user'))).verdict).toMatch(/stopped checking that someone is signed in/);
    expect((await attempt('test-tracker', without('saves under the user from the token'))).verdict).toMatch(/last Friday's bug/);
    // the body claims nothing, so the test can't see the bug
    expect((await attempt('test-tracker', TRACKER_SOLUTION.replace('body: { ...progress, userId: BEN } }', 'body: progress }'))).verdict).toMatch(/last Friday's bug/);
    expect((await attempt('test-tracker', without('a body that is not JSON'))).verdict).toMatch(/saved as empty progress/);
    expect((await attempt('test-tracker', without('when DynamoDB fails'))).verdict).toMatch(/although DynamoDB failed/);
  }, 60000);

  it('wants both halves: the status and what was (not) sent', async () => {
    const only = (from, to) => TRACKER_SOLUTION.replace(from, to);
    expect((await attempt('test-tracker', only("    assert.equal(res.statusCode, 401);\n", ''))).verdict).toMatch(/200 with an empty list/);
    expect((await attempt('test-tracker', only("    assert.equal(res.statusCode, 401);\n    assert.equal(send.mock.callCount(), 0);", '    assert.equal(res.statusCode, 401);'))).verdict).toMatch(/asked before the 401/);
    expect((await attempt('test-tracker', only("    assert.equal(res.statusCode, 400);\n", ''))).verdict).toMatch(/answered 200 and "saved"/);
    expect((await attempt('test-tracker', only("    assert.equal(res.statusCode, 400);\n    assert.equal(send.mock.callCount(), 0);", '    assert.equal(res.statusCode, 400);'))).verdict).toMatch(/written before the 400/);
  }, 60000);

  it('says so when a test only passes because the code under test was edited', async () => {
    const s = step('test-tracker');
    await r.reset({ scenario: s.scenario });
    const files = {
      'index.test.mjs': TRACKER_SOLUTION.replace('assert.equal(res.statusCode, 401);', 'assert.equal(res.statusCode, 403);'),
      'index.mjs': s.files[1].starter.replace('reply(401', 'reply(403'),
    };
    const result = await r.run({ path: 'index.test.mjs', files, probe: s.probe });
    expect(result.tests.every((t) => t.ok)).toBe(true);
    expect(s.check({ result, probe: result.probe?.value, probeError: result.probe?.error, files })).toMatch(/passes with index\.mjs as it is in your editor, but fails with index\.mjs as it was given/);
  });
});
