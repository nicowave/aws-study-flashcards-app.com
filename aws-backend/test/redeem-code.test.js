// A code typed on the hub gives free Pro until a fixed date (the December 2026 pass). Table only:
// no Stripe object is made, so nothing can bill. Runs the real redeemAccessCode against an
// in-memory table that checks the transaction's conditions the way DynamoDB does.
//
//   cd aws-backend/lambda/callables && npm ci     (once, for the AWS SDK)
//   cd aws-backend && npm test
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { createRequire } = require("node:module");

const callables = path.join(__dirname, "../lambda/callables/index.js");
const req = createRequire(callables);

process.env.TABLE_NAME = "test-table";
process.env.USER_POOL_ID = "us-east-1_TestPool1";
process.env.USER_POOL_CLIENT_ID = "test-client";
process.env.SECRET_ID = "test-secret";

// A pretend table. `beforeWrite` lets a test change it between the callable's read and its write,
// which is how a seat race looks from inside; `writes` counts the transactions tried.
const lib = req("@aws-sdk/lib-dynamodb");
let table = new Map();
let beforeWrite = null;
let writes = 0;
const key = (pk, sk) => `${pk}|${sk}`;
const cancelled = (codes) => Object.assign(new Error("Transaction cancelled"), { name: "TransactionCanceledException", CancellationReasons: codes.map((Code) => ({ Code })) });
// The two conditions redeem uses, checked against the row as it is at write time
const holds = (condition, row) => {
  if (!condition) return true;
  if (condition === "attribute_not_exists(PK)") return !row;
  if (condition === "#active = :yes AND #used < #max") return Boolean(row) && row.active === true && row.used < row.max;
  throw new Error(`fake table: unknown condition ${condition}`);
};
lib.DynamoDBDocumentClient.prototype.send = async function send(cmd) {
  const input = cmd.input;
  if (cmd instanceof lib.GetCommand) return { Item: table.get(key(input.Key.PK, input.Key.SK)) };
  if (cmd instanceof lib.UpdateCommand) {
    assert.equal(input.UpdateExpression, "ADD #count :one"); // the wrong-try counter
    const k = key(input.Key.PK, input.Key.SK);
    table.set(k, { ...input.Key, count: (table.get(k)?.count || 0) + 1 });
    return {};
  }
  if (cmd instanceof lib.TransactWriteCommand) {
    writes += 1;
    if (beforeWrite) await beforeWrite(writes);
    const steps = input.TransactItems.map((t) => {
      const op = t.Put || t.Update;
      const k = t.Put ? key(op.Item.PK, op.Item.SK) : key(op.Key.PK, op.Key.SK);
      return { t, op, k, ok: holds(op.ConditionExpression, table.get(k)) };
    });
    // All or nothing, like DynamoDB: one failed condition and no row changes
    if (steps.some((s) => !s.ok)) throw cancelled(steps.map((s) => (s.ok ? "None" : "ConditionalCheckFailed")));
    for (const { t, op, k } of steps) {
      if (t.Put) table.set(k, op.Item);
      else {
        assert.equal(op.UpdateExpression, "SET #used = #used + :one");
        table.set(k, { ...table.get(k), used: table.get(k).used + 1 });
      }
    }
    return {};
  }
  throw new Error(`unexpected command ${cmd.constructor.name}`);
};

// For the handler: the Stripe secret and the sign-in check, without AWS or Cognito
const { SecretsManagerClient } = req("@aws-sdk/client-secrets-manager");
SecretsManagerClient.prototype.send = async () => ({ SecretString: JSON.stringify({ stripeApiKey: "sk_test_fake", stripeWebhookSecret: "whsec_fake" }) });
const { CognitoJwtVerifier } = req("aws-jwt-verify");
// What the token says about the email; a test swaps it to sign in another way
const VERIFIED = { email_verified: true };
let tokenClaims = VERIFIED;
CognitoJwtVerifier.prototype.verify = async (token) => {
  if (token !== "good-token") throw new Error("bad token");
  return { sub: "u1", uid: "u1", email: "Person@Example.test", ...tokenClaims };
};

// Every refusal and redemption writes a log line (wanted in CloudWatch, noise here)
console.log = console.warn = () => {};

const index = require(callables);
const { redeemAccessCode, emailLockKey, PASS_CEILING, MAX_WRONG_TRIES, REDEEM_MESSAGES } = index._test;
const { PRODUCTS } = require("../lambda/callables/coverage");

// Redeeming must never reach Stripe: any use of the client fails the test
const noStripe = new Proxy({}, { get: (_, name) => { throw new Error(`redeem touched stripe.${String(name)}`); } });

const CODE = "HOLIDAY-FAM-7KQ2XM9P";
const NOW = Date.parse("2026-12-10T15:00:00Z"); // every test pins the time: none depends on today's date
const ENDS = "2027-01-01T08:00:00.000Z";
const user = { uid: "u1", email: "Person@Example.test", emailVerified: true };
const other = { uid: "u2", email: "second@example.test", emailVerified: true };
const put = (item) => table.set(key(item.PK, item.SK), item);
const row = (pk, sk) => table.get(key(pk, sk));
function codeRow(extra = {}) {
  table = new Map();
  beforeWrite = null;
  writes = 0;
  tokenClaims = VERIFIED;
  delete process.env.ACCESS_PASSES;
  put({
    PK: `CODE#${CODE}`, SK: "META", campaign: "DEC2026", label: "family", max: 25, used: 0,
    redeemFrom: "2026-12-01T05:00:00.000Z", redeemUntil: "2026-12-25T05:00:00.000Z", expiresAt: ENDS, active: true,
    ...extra,
  });
}
const redeem = (data = { code: CODE, contactOk: false }, who = user, now = NOW) => redeemAccessCode(data, who, noStripe, now);
const triesToday = (uid = "u1") => row(`USER#${uid}`, "CODETRIES#2026-12-10")?.count || 0;
const refusedAsInvalid = (err) => err.status === "FAILED_PRECONDITION" && err.message === REDEEM_MESSAGES.invalid;
const nothingRedeemed = () => {
  assert.equal(row("USER#u1", "GRANT#DEC2026"), undefined, "no pass");
  assert.equal(row(`CODE#${CODE}`, "REDEEM#u1"), undefined, "no redemption record");
  assert.equal(row(emailLockKey("person@example.test").PK, emailLockKey("person@example.test").SK), undefined, "no lock");
};

test("the messages the hub matches on stay word for word", () => {
  assert.deepEqual(REDEEM_MESSAGES, {
    invalid: "That code is not valid or is no longer available.",
    hasAccess: "This account already has full access.",
    tooMany: "Too many tries. Try again tomorrow.",
  });
});

// ---------------------------------------------------------------------------
// Happy path
// ---------------------------------------------------------------------------

test("a good code: the pass, the seat, the report row and the lock are written together", async () => {
  codeRow();
  const res = await redeem({ code: CODE, contactOk: true });
  assert.deepEqual(res, { ok: true, expiresAt: ENDS });
  assert.deepEqual(row("USER#u1", "GRANT#DEC2026"), {
    PK: "USER#u1", SK: "GRANT#DEC2026", code: CODE, label: "family", expiresAt: ENDS, redeemedAt: "2026-12-10T15:00:00.000Z",
  });
  assert.equal(row(`CODE#${CODE}`, "META").used, 1);
  assert.deepEqual(row(`CODE#${CODE}`, "REDEEM#u1"), {
    PK: `CODE#${CODE}`, SK: "REDEEM#u1", email: "person@example.test", label: "family", code: CODE, contactOk: true, redeemedAt: "2026-12-10T15:00:00.000Z",
  });
  // The lock holds a hash, never the address
  const lock = emailLockKey("person@example.test");
  assert.equal(lock.PK, "CAMPAIGN#DEC2026");
  assert.equal(lock.SK, `LOCK#${createHash("sha256").update("person@example.test").digest("hex")}`);
  assert.deepEqual(row(lock.PK, lock.SK), { ...lock, redeemedAt: "2026-12-10T15:00:00.000Z" });
  assert.ok(![...table.keys()].some((k) => k.startsWith("CAMPAIGN#") && k.includes("@")), "no email in a lock key");
  assert.equal(writes, 1, "one transaction");
  assert.equal(triesToday(), 0);
});

test("codes are compared upper-cased and trimmed", async () => {
  codeRow();
  const res = await redeem({ code: `  ${CODE.toLowerCase()}\n` });
  assert.equal(res.ok, true);
  assert.equal(row("USER#u1", "GRANT#DEC2026").code, CODE);
});

test("contactOk is yes only for a real true; the box starts unticked", async () => {
  for (const sent of [undefined, "true", 1, null, false]) {
    codeRow();
    await redeem({ code: CODE, contactOk: sent });
    assert.equal(row(`CODE#${CODE}`, "REDEEM#u1").contactOk, false, String(sent));
  }
});

test("the end date and label come from the code row, never from the request", async () => {
  codeRow();
  const res = await redeem({ code: CODE, expiresAt: "2030-01-01T00:00:00Z", label: "vip", campaign: "FOREVER" });
  assert.equal(res.expiresAt, ENDS);
  assert.equal(row("USER#u1", "GRANT#DEC2026").label, "family");
});

test("a mistyped year on the code row is capped at the ceiling written in code", async () => {
  codeRow({ expiresAt: "2028-01-01T08:00:00Z" });
  const res = await redeem();
  assert.equal(res.expiresAt, new Date(PASS_CEILING).toISOString());
  assert.equal(row("USER#u1", "GRANT#DEC2026").expiresAt, new Date(PASS_CEILING).toISOString());
});

// ---------------------------------------------------------------------------
// Already redeemed
// ---------------------------------------------------------------------------

test("the same account again: the same answer, no second seat, not a wrong try", async () => {
  codeRow();
  await redeem();
  for (const code of [CODE, "SOME-OTHER-CODE", ""]) {
    const again = await redeem({ code });
    assert.deepEqual(again, { ok: true, expiresAt: ENDS, alreadyRedeemed: true }, code);
  }
  assert.equal(row(`CODE#${CODE}`, "META").used, 1);
  assert.equal(writes, 1);
  assert.equal(triesToday(), 0);
});

test("a double click (both read 'no pass yet'): one seat, and the second click gets alreadyRedeemed", async () => {
  codeRow();
  const [a, b] = await Promise.all([redeem(), redeem()]);
  assert.deepEqual([a.ok, b.ok], [true, true]);
  assert.equal([a, b].filter((r) => r.alreadyRedeemed).length, 1);
  assert.equal(row(`CODE#${CODE}`, "META").used, 1, "counted once");
  assert.equal(triesToday(), 0);
});

test("one account cannot stack a second code of the same campaign", async () => {
  codeRow();
  put({ PK: "CODE#HOLIDAY-FRI-AAAA2222", SK: "META", campaign: "DEC2026", label: "friends", max: 5, used: 0, redeemFrom: "2026-12-01T05:00:00Z", redeemUntil: "2026-12-25T05:00:00Z", expiresAt: ENDS, active: true });
  await redeem();
  const res = await redeem({ code: "HOLIDAY-FRI-AAAA2222" });
  assert.equal(res.alreadyRedeemed, true);
  assert.equal(row("CODE#HOLIDAY-FRI-AAAA2222", "META").used, 0);
});

// ---------------------------------------------------------------------------
// Every refusal
// ---------------------------------------------------------------------------

test("signed out: refused before anything is read", async () => {
  codeRow();
  await assert.rejects(() => redeemAccessCode({ code: CODE }, null, noStripe, NOW), (e) => e.status === "UNAUTHENTICATED");
  assert.equal(table.size, 1);
});

const BAD_CODES = {
  "unknown code": () => redeem({ code: "HOLIDAY-FAM-WRONG999" }),
  "switched off": () => { row(`CODE#${CODE}`, "META").active = false; return redeem(); },
  "active missing": () => { delete row(`CODE#${CODE}`, "META").active; return redeem(); },
  "not started": () => redeem(undefined, user, Date.parse("2026-11-30T23:00:00Z")),
  "redeeming ended": () => redeem(undefined, user, Date.parse("2026-12-25T05:00:00Z")),
  "access ended": () => { row(`CODE#${CODE}`, "META").redeemUntil = "2027-02-01T00:00:00Z"; return redeem(undefined, user, Date.parse("2027-01-01T08:00:00Z")); },
  "full": () => { row(`CODE#${CODE}`, "META").used = 25; return redeem(); },
  "no end date on the row": () => { delete row(`CODE#${CODE}`, "META").expiresAt; return redeem(); },
  "unreadable end date": () => { row(`CODE#${CODE}`, "META").expiresAt = "end of December"; return redeem(); },
  "no redeemFrom": () => { delete row(`CODE#${CODE}`, "META").redeemFrom; return redeem(); },
  "no redeemUntil": () => { delete row(`CODE#${CODE}`, "META").redeemUntil; return redeem(); },
  "code of another campaign": () => { row(`CODE#${CODE}`, "META").campaign = "JUL2027"; return redeem(); },
  "not a string": () => redeem({ code: 12345678 }),
  "empty": () => redeem({ code: "   " }),
  "no data": () => redeem(null),
  "odd characters": () => redeem({ code: "HOLIDAY#META" }),
  "far too long": () => redeem({ code: "A".repeat(200) }),
};
for (const [name, attempt] of Object.entries(BAD_CODES)) {
  test(`one identical refusal, nothing written, one try counted: ${name}`, async () => {
    codeRow();
    await assert.rejects(attempt, refusedAsInvalid);
    nothingRedeemed();
    assert.equal(writes, 0, "no transaction is even tried");
    const day = name === "not started" ? "2026-11-30" : name === "redeeming ended" ? "2026-12-25" : name === "access ended" ? "2027-01-01" : "2026-12-10";
    assert.equal(row("USER#u1", `CODETRIES#${day}`).count, 1);
  });
}

test("Pro already (paid, or given by hand): refused with its own message, no seat, not a wrong try", async () => {
  codeRow();
  put({ PK: "USER#u1", SK: "ENTITLEMENTS", allAccess: true, certs: [], active: [] });
  await assert.rejects(redeem, (e) => e.status === "FAILED_PRECONDITION" && e.message === "This account already has full access.");
  nothingRedeemed();
  assert.equal(row(`CODE#${CODE}`, "META").used, 0);
  assert.equal(triesToday(), 0);
});

test("every product held one by one covers everything too: refused the same way", async () => {
  codeRow();
  put({ PK: "USER#u1", SK: "ENTITLEMENTS", allAccess: false, certs: [...PRODUCTS], active: [] });
  await assert.rejects(redeem, (e) => e.message === REDEEM_MESSAGES.hasAccess);
  nothingRedeemed();
});

test("some products held, not all: the code works", async () => {
  codeRow();
  put({ PK: "USER#u1", SK: "ENTITLEMENTS", allAccess: false, certs: ["python-for-aws"], active: [] });
  assert.equal((await redeem()).ok, true);
});

test("a pass that has ended does not come back: the code is refused like any bad code", async () => {
  codeRow({ redeemUntil: "2027-02-01T00:00:00Z", expiresAt: "2027-02-01T00:00:00Z" });
  put({ PK: "USER#u1", SK: "GRANT#DEC2026", code: CODE, label: "family", expiresAt: "2026-12-05T00:00:00.000Z", redeemedAt: "2026-12-02T00:00:00.000Z" });
  await assert.rejects(redeem, refusedAsInvalid);
  assert.equal(row(`CODE#${CODE}`, "META").used, 0, "the ended pass (say, after end-campaign) takes no new seat");
  assert.equal(row("USER#u1", "GRANT#DEC2026").expiresAt, "2026-12-05T00:00:00.000Z");
});

test("ACCESS_PASSES=off on the Lambda: nothing redeems", async () => {
  codeRow();
  process.env.ACCESS_PASSES = "off";
  try {
    await assert.rejects(redeem, refusedAsInvalid);
    nothingRedeemed();
  } finally {
    delete process.env.ACCESS_PASSES;
  }
});

// ---------------------------------------------------------------------------
// One per person, even after the account is deleted
// ---------------------------------------------------------------------------

test("delete the account, sign up again with the same email, redeem again: no second seat", async () => {
  codeRow();
  await redeem();
  // What DELETE /v1/me leaves behind: the USER# rows are gone, the hashed lock stays
  table.delete(key("USER#u1", "GRANT#DEC2026"));
  const reborn = { uid: "u1-again", email: "PERSON@example.test ", emailVerified: true }; // the same address, typed differently
  await assert.rejects(() => redeem(undefined, reborn), refusedAsInvalid);
  assert.equal(row(`CODE#${CODE}`, "META").used, 1);
  assert.equal(row("USER#u1-again", "GRANT#DEC2026"), undefined);
  assert.equal(row(`CODE#${CODE}`, "REDEEM#u1-again"), undefined);
  assert.equal(row("USER#u1-again", "CODETRIES#2026-12-10").count, 1);
});

// The lock is only as good as the email under it. A signed-in person can set their own email
// attribute to any made-up string (Cognito marks it unverified); each one would open a new lock.
test("an email nobody proved they own cannot redeem: same refusal, nothing written, no seat", async () => {
  for (const who of [
    { uid: "u1", email: "junk1@made-up.test", emailVerified: false },
    { uid: "u1", email: "junk1@made-up.test" }, // nothing said about the email is not a yes
    { uid: "u1", email: "junk1@made-up.test", emailVerified: "true" }, // only authFromHeader's own true counts
    { uid: "u1", email: null, emailVerified: true },
    { uid: "u1", email: "   ", emailVerified: true },
  ]) {
    codeRow();
    await assert.rejects(() => redeem({ code: CODE, contactOk: true }, who), refusedAsInvalid);
    assert.equal(table.size, 1, "only the code row: no pass, no report row, no lock, no wrong try");
    assert.equal(row(`CODE#${CODE}`, "META").used, 0);
    assert.equal(writes, 0);
  }
});

test("one mailbox, a made-up address per round: no round takes a seat", async () => {
  codeRow();
  await redeem(); // the honest redeem, with the verified mailbox
  // Change the email to junk and come back as a new account, round after round
  for (let i = 1; i <= 3; i += 1) {
    await assert.rejects(() => redeem(undefined, { uid: `fresh-${i}`, email: `junk${i}@made-up.test`, emailVerified: false }), refusedAsInvalid);
    assert.equal(row(`USER#fresh-${i}`, "GRANT#DEC2026"), undefined);
    assert.equal(row(`CODE#${CODE}`, `REDEEM#fresh-${i}`), undefined, "no made-up address in the owner's report");
  }
  assert.equal(row(`CODE#${CODE}`, "META").used, 1);
});

// ---------------------------------------------------------------------------
// Seats
// ---------------------------------------------------------------------------

test("the last seat, two people at once: one gets it, the other the usual refusal, never max + 1", async () => {
  codeRow({ max: 1 });
  const results = await Promise.allSettled([redeem(undefined, user), redeem(undefined, other)]);
  assert.deepEqual(results.map((r) => r.status).sort(), ["fulfilled", "rejected"]);
  assert.ok(refusedAsInvalid(results.find((r) => r.status === "rejected").reason));
  assert.equal(row(`CODE#${CODE}`, "META").used, 1);
  const passes = ["u1", "u2"].filter((u) => row(`USER#${u}`, "GRANT#DEC2026"));
  assert.equal(passes.length, 1);
  const loser = passes[0] === "u1" ? "u2" : "u1";
  assert.equal(row(`CODE#${CODE}`, `REDEEM#${loser}`), undefined, "the one refused left no rows at all");
});

test("the last seat goes between this click's read and its write: the transaction's condition refuses it", async () => {
  codeRow({ max: 3, used: 2 });
  beforeWrite = () => { row(`CODE#${CODE}`, "META").used = 3; };
  await assert.rejects(redeem, refusedAsInvalid);
  nothingRedeemed();
  assert.equal(row(`CODE#${CODE}`, "META").used, 3);
});

test("the code is switched off between the read and the write: refused, nothing written", async () => {
  codeRow();
  beforeWrite = () => { row(`CODE#${CODE}`, "META").active = false; };
  await assert.rejects(redeem, refusedAsInvalid);
  nothingRedeemed();
  assert.equal(row(`CODE#${CODE}`, "META").used, 0);
});

test("25 seats, 40 people at once: exactly 25 passes", async () => {
  codeRow();
  const people = Array.from({ length: 40 }, (_, i) => ({ uid: `p${i}`, email: `p${i}@example.test`, emailVerified: true }));
  const results = await Promise.allSettled(people.map((p) => redeem(undefined, p)));
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 25);
  assert.equal(row(`CODE#${CODE}`, "META").used, 25);
  assert.equal(people.filter((p) => row(`USER#${p.uid}`, "GRANT#DEC2026")).length, 25);
  assert.equal(people.filter((p) => row(`CODE#${CODE}`, `REDEEM#${p.uid}`)).length, 25);
});

test("two redeems collide inside DynamoDB (no condition failed): tried again, redeemed once", async () => {
  codeRow();
  beforeWrite = (n) => { if (n === 1) throw cancelled(["None", "TransactionConflict", "None", "None"]); };
  assert.deepEqual(await redeem(), { ok: true, expiresAt: ENDS });
  assert.equal(writes, 2);
  assert.equal(row(`CODE#${CODE}`, "META").used, 1);
});

test("a collision that keeps happening is an error, not a silent success", async () => {
  codeRow();
  beforeWrite = () => { throw cancelled(["None", "TransactionConflict", "None", "None"]); };
  await assert.rejects(redeem, (e) => e.name === "TransactionCanceledException");
  assert.equal(writes, 3);
  nothingRedeemed();
});

// ---------------------------------------------------------------------------
// Wrong-try cap
// ---------------------------------------------------------------------------

test(`${MAX_WRONG_TRIES} wrong tries in a day, then even the right code is refused until tomorrow`, async () => {
  assert.equal(MAX_WRONG_TRIES, 10);
  codeRow();
  for (let i = 0; i < 10; i += 1) await assert.rejects(() => redeem({ code: `HOLIDAY-GUESS-${i}` }), refusedAsInvalid);
  assert.equal(triesToday(), 10);
  const tooMany = (e) => e.status === "RESOURCE_EXHAUSTED" && e.message === "Too many tries. Try again tomorrow.";
  await assert.rejects(() => redeem({ code: "HOLIDAY-GUESS-11" }), tooMany);
  await assert.rejects(redeem, tooMany);
  assert.equal(triesToday(), 10, "refusals at the cap are not counted again");
  nothingRedeemed();
  // Someone else is not affected, and tomorrow (UTC) the count starts again
  assert.equal((await redeem(undefined, other)).ok, true);
  assert.equal((await redeem(undefined, user, NOW + 24 * 3600 * 1000)).ok, true);
});

// ---------------------------------------------------------------------------
// Through the handler, as the hub calls it
// ---------------------------------------------------------------------------

const callEvent = ({ token = "good-token", data = { code: CODE, contactOk: true } } = {}) => ({
  rawPath: "/callable/redeemAccessCode",
  pathParameters: { name: "redeemAccessCode" },
  headers: token ? { authorization: `Bearer ${token}` } : {},
  body: JSON.stringify({ data }),
});
// The handler reads the real clock, so pin it: these must pass in any month of any year
const pinClock = (t) => t.mock.timers.enable({ apis: ["Date"], now: NOW });

test("handler: POST /callable/redeemAccessCode answers { result: { ok, expiresAt } }", async (t) => {
  pinClock(t);
  codeRow();
  const res = await index.handler(callEvent());
  assert.equal(res.statusCode, 200);
  assert.deepEqual(JSON.parse(res.body), { result: { ok: true, expiresAt: ENDS } });
  assert.equal(row(`CODE#${CODE}`, "REDEEM#u1").email, "person@example.test", "the email comes from the verified token");
});

test("handler: signed out is 401 UNAUTHENTICATED, a bad code 400, the cap 429, each in the callables' error shape", async (t) => {
  pinClock(t);
  codeRow();
  const signedOut = await index.handler(callEvent({ token: null }));
  assert.equal(signedOut.statusCode, 401);
  assert.equal(JSON.parse(signedOut.body).error.status, "UNAUTHENTICATED");

  const bad = await index.handler(callEvent({ data: { code: "NOPE-NOPE" } }));
  assert.equal(bad.statusCode, 400);
  assert.deepEqual(JSON.parse(bad.body), { error: { status: "FAILED_PRECONDITION", message: "That code is not valid or is no longer available." } });

  put({ PK: "USER#u1", SK: "CODETRIES#2026-12-10", count: 10 });
  const capped = await index.handler(callEvent());
  assert.equal(capped.statusCode, 429);
  assert.deepEqual(JSON.parse(capped.body), { error: { status: "RESOURCE_EXHAUSTED", message: "Too many tries. Try again tomorrow." } });
});

test("handler: a token whose email is not verified cannot redeem; a Google sign-in can", async (t) => {
  pinClock(t);
  // After UpdateUserAttributes set the email to a made-up string: Cognito marks it unverified
  for (const claims of [{ email_verified: false }, { email_verified: "false" }, {}]) {
    codeRow();
    tokenClaims = claims;
    const res = await index.handler(callEvent());
    assert.equal(res.statusCode, 400, JSON.stringify(claims));
    assert.deepEqual(JSON.parse(res.body), { error: { status: "FAILED_PRECONDITION", message: "That code is not valid or is no longer available." } });
    assert.equal(table.size, 1, "nothing written");
  }
  // Google only signs in people who own the address, whatever the flag says (the pre-token rule)
  for (const claims of [
    { email_verified: false, identities: [{ providerName: "Google", userId: "1234" }] },
    { email_verified: false, "cognito:username": "google_1234" },
    { email_verified: "true" }, // some tokens carry the flag as text
  ]) {
    codeRow();
    tokenClaims = claims;
    const res = await index.handler(callEvent());
    assert.equal(res.statusCode, 200, JSON.stringify(claims));
    assert.equal(row(`CODE#${CODE}`, "META").used, 1);
  }
});
