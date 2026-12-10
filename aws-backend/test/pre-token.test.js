// The pre-token Lambda turns ENTITLEMENTS into the plan/certs claims every site reads. Pro unlocks
// every product, so a Pro member's certs claim lists all thirteen (course sites read certs).
// A free access-code pass (a GRANT#<campaign> row) gives the same claims until its end date.
// Every date-dependent case pins the clock, so none can fail because December started or ended.
//
//   cd aws-backend/lambda/callables && npm ci     (once, for the AWS SDK)
//   cd aws-backend && npm test
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { lib } = require("./helpers/sdk");

process.env.TABLE_NAME = "test-table";
process.env.USER_POOL_ID = "us-east-1_TestPool1"; // for ../lambda/callables/index.js (PASS_CEILING)
process.env.USER_POOL_CLIENT_ID = "test-client";

let table = new Map();
let queries = [];
let failQuery = false;
const key = (pk, sk) => `${pk}|${sk}`;
lib.DynamoDBDocumentClient.prototype.send = async function send(cmd) {
  const input = cmd.input;
  if (cmd instanceof lib.GetCommand) return { Item: table.get(key(input.Key.PK, input.Key.SK)) };
  if (cmd instanceof lib.PutCommand) { table.set(key(input.Item.PK, input.Item.SK), input.Item); return {}; }
  if (cmd instanceof lib.QueryCommand) {
    if (failQuery) throw new Error("DynamoDB is down");
    queries.push(input);
    // The one query the Lambda makes: a sort-key range, compared the way DynamoDB compares strings
    assert.equal(input.KeyConditionExpression, "PK = :pk AND SK BETWEEN :from AND :to");
    const { ":pk": pk, ":from": from, ":to": to } = input.ExpressionAttributeValues;
    return { Items: [...table.values()].filter((i) => i.PK === pk && i.SK >= from && i.SK <= to) };
  }
  throw new Error(`unexpected command ${cmd.constructor.name}`);
};

const preToken = require("../lambda/pre-token/index.js");
const { PRO_COVERS, PRODUCTS } = require("../lambda/callables/coverage");

const DURING = Date.parse("2026-12-15T12:00:00Z");
const ENDS = "2027-01-01T08:00:00Z";
// `grants`: { campaign: expiresAt } pass rows. `clock`: what the Lambda's clock answers.
const signIn = async (entitlements, { grants = {}, at = DURING, clock = () => at, extraRows = [] } = {}) => {
  table = new Map();
  queries = [];
  preToken._test.clock.now = clock;
  if (entitlements) table.set(key("USER#sub-1", "ENTITLEMENTS"), { PK: "USER#sub-1", SK: "ENTITLEMENTS", ...entitlements });
  for (const [campaign, expiresAt] of Object.entries(grants)) {
    table.set(key("USER#sub-1", `GRANT#${campaign}`), { PK: "USER#sub-1", SK: `GRANT#${campaign}`, code: "HOLIDAY-FAM-7KQ2XM9P", label: "family", expiresAt, redeemedAt: "2026-12-02T10:00:00.000Z" });
  }
  for (const row of extraRows) table.set(key(row.PK, row.SK), row);
  const event = await preToken.handler({ userName: "person", request: { userAttributes: { sub: "sub-1" } } });
  return event.response.claimsOverrideDetails.claimsToAddOrOverride;
};

test("its copy of the product list equals PRO_COVERS minus all-access (it can't require coverage.js)", () => {
  const { ALL_PRODUCTS } = preToken._test;
  assert.deepEqual([...ALL_PRODUCTS].sort(), [...PRO_COVERS].filter((p) => p !== "all-access").sort());
  assert.deepEqual([...ALL_PRODUCTS].sort(), [...PRODUCTS].sort());
});

test("Pro: plan pro, and certs lists all thirteen products once each", async () => {
  const claims = await signIn({ allAccess: true, certs: ["cloud-practitioner"] });
  assert.equal(claims.plan, "pro");
  const certs = claims.certs.split(",");
  assert.equal(certs.length, 13);
  assert.deepEqual([...certs].sort(), [...PRODUCTS].sort());
  assert.equal(claims.uid, "sub-1");
});

test("no Pro: certs is what was owned one by one, no plan claim", async () => {
  const claims = await signIn({ allAccess: false, certs: ["python-for-aws", "tech-spanish"] });
  assert.equal(claims.plan, undefined);
  assert.equal(claims.certs, "python-for-aws,tech-spanish");
});

test("nothing owned: no paid claims", async () => {
  const claims = await signIn(null);
  assert.deepEqual(claims, { uid: "sub-1" });
});

// ---------------------------------------------------------------------------
// Access-code passes (GRANT#<campaign> rows)
// ---------------------------------------------------------------------------
const quietly = async (fn) => {
  const { error } = console;
  console.error = () => {};
  try { return await fn(); } finally { console.error = error; }
};

test("one strongly consistent read per sign-in, so a pass redeemed a moment ago is found", async () => {
  await signIn({ allAccess: true, certs: [] });
  assert.equal(queries.length, 1);
  assert.equal(queries[0].ConsistentRead, true);
  assert.deepEqual(queries[0].ExpressionAttributeValues, { ":pk": "USER#sub-1", ":from": "ENTITLEMENTS", ":to": "GRANT#\uffff" });
});

test("the range holds ENTITLEMENTS and GRANT# rows only: every other row kind sorts outside it", async () => {
  const inRange = (sk) => sk >= "ENTITLEMENTS" && sk <= "GRANT#\uffff";
  for (const sk of ["ENTITLEMENTS", "GRANT#DEC2026", "GRANT#ZZZ"]) assert.equal(inRange(sk), true, sk);
  const others = ["BILLING", "CODETRIES#2026-12-10", "PROFILE", "PROGRESS#cloud-practitioner", "PURCHASE#all-access", "UID", "META", "REDEEM#u1", "LOCK#abc"];
  for (const sk of others) assert.equal(inRange(sk), false, sk);
  // And with all of them on the account, the claims are the same as without
  const claims = await signIn({ allAccess: false, certs: ["tech-spanish"] }, { extraRows: others.map((SK) => ({ PK: "USER#sub-1", SK, allAccess: true, expiresAt: ENDS })) });
  assert.deepEqual(claims, { certs: "tech-spanish", uid: "sub-1" });
});

test("a pass that still runs: plan pro, all thirteen products, and the pass marker with its end", async () => {
  const claims = await signIn(null, { grants: { DEC2026: ENDS } });
  assert.equal(claims.plan, "pro");
  assert.deepEqual(claims.certs.split(",").sort(), [...PRODUCTS].sort());
  assert.equal(claims.pass, "DEC2026");
  assert.equal(claims.passEnds, "2027-01-01T08:00:00.000Z");
  assert.equal(claims.uid, "sub-1");
});

test("a pass on top of products owned one by one: still thirteen, each once", async () => {
  const claims = await signIn({ allAccess: false, certs: ["python-for-aws"] }, { grants: { DEC2026: ENDS } });
  assert.equal(claims.plan, "pro");
  assert.equal(claims.certs.split(",").length, 13);
});

test("the pass ends at its instant: on until the last millisecond, off from then", async () => {
  const end = Date.parse(ENDS);
  assert.equal((await signIn(null, { grants: { DEC2026: ENDS }, at: end - 1 })).plan, "pro");
  assert.deepEqual(await signIn(null, { grants: { DEC2026: ENDS }, at: end }), { uid: "sub-1" });
  assert.deepEqual(await signIn(null, { grants: { DEC2026: ENDS }, at: Date.parse("2027-06-01T00:00:00Z") }), { uid: "sub-1" });
});

test("an ended pass takes nothing away: products owned one by one stay, no plan claim", async () => {
  const claims = await signIn({ allAccess: false, certs: ["tech-spanish"] }, { grants: { DEC2026: "2026-12-05T00:00:00Z" } });
  assert.deepEqual(claims, { certs: "tech-spanish", uid: "sub-1" });
});

test("a missing or unreadable end date counts as ended", async () => {
  for (const bad of [undefined, null, "", "end of December", {}, []]) {
    assert.deepEqual(await signIn(null, { grants: { DEC2026: bad } }), { uid: "sub-1" }, String(bad));
  }
});

test("the ceiling in code beats the row: a 2028 typo ends with the campaign, not in 2028", async () => {
  const ceiling = preToken._test.PASS_CEILINGS.DEC2026;
  const before = await signIn(null, { grants: { DEC2026: "2028-01-01T08:00:00Z" }, at: ceiling - 1 });
  assert.equal(before.plan, "pro");
  assert.equal(before.passEnds, new Date(ceiling).toISOString(), "the end shown is the real one");
  assert.deepEqual(await signIn(null, { grants: { DEC2026: "2028-01-01T08:00:00Z" }, at: ceiling }), { uid: "sub-1" });
});

test("the ceiling is the same instant the redeem callable uses, and sits in early January 2027", () => {
  const { PASS_CAMPAIGN, PASS_CEILING } = require("../lambda/callables/index.js")._test;
  assert.deepEqual(preToken._test.PASS_CEILINGS, { [PASS_CAMPAIGN]: PASS_CEILING });
  assert.ok(PASS_CEILING > Date.parse("2027-01-01T08:00:00Z") && PASS_CEILING < Date.parse("2027-01-15T00:00:00Z"));
});

test("a GRANT# row of a campaign the code does not know counts for nothing", async () => {
  assert.deepEqual(await signIn(null, { grants: { FOREVER: "2099-01-01T00:00:00Z", "": "2099-01-01T00:00:00Z", constructor: "2099-01-01T00:00:00Z" } }), { uid: "sub-1" });
});

test("paid Pro with a pass as well: Pro as before, and no pass marker (it is paid, not a pass)", async () => {
  const claims = await signIn({ allAccess: true, certs: [] }, { grants: { DEC2026: ENDS } });
  assert.equal(claims.plan, "pro");
  assert.equal(claims.pass, undefined);
  assert.equal(claims.passEnds, undefined);
});

test("paid Pro does not depend on the clock or on any pass row", async () => {
  for (const at of [0, DURING, Date.parse("2031-01-01T00:00:00Z")]) {
    const claims = await signIn({ allAccess: true, certs: [] }, { at, grants: { DEC2026: "not a date" } });
    assert.equal(claims.plan, "pro");
    assert.equal(claims.certs.split(",").length, 13);
  }
});

test("HOLIDAY_PASS=off on the Lambda: passes stop at once, paid access is untouched", async () => {
  process.env.HOLIDAY_PASS = "off";
  try {
    assert.deepEqual(await signIn(null, { grants: { DEC2026: ENDS } }), { uid: "sub-1" });
    assert.deepEqual(await signIn({ allAccess: false, certs: ["bash-for-aws"] }, { grants: { DEC2026: ENDS } }), { certs: "bash-for-aws", uid: "sub-1" });
    assert.equal((await signIn({ allAccess: true, certs: [] }, { grants: { DEC2026: ENDS } })).plan, "pro");
  } finally {
    delete process.env.HOLIDAY_PASS;
  }
});

test("a pass check that blows up costs nobody what they paid for", async () => {
  const broken = () => { throw new Error("clock broke"); };
  const claims = await quietly(() => signIn({ allAccess: false, certs: ["python-for-aws"] }, { grants: { DEC2026: ENDS }, clock: broken }));
  assert.deepEqual(claims, { certs: "python-for-aws", uid: "sub-1" });
});

test("still fails open: a failed read means no paid claims, never a blocked sign-in", async () => {
  failQuery = true;
  try {
    const claims = await quietly(() => signIn({ allAccess: true, certs: [] }, { grants: { DEC2026: ENDS } }));
    assert.deepEqual(claims, { uid: "sub-1" });
  } finally {
    failQuery = false;
  }
});

test("another account's pass is not this account's", async () => {
  const claims = await signIn(null, { extraRows: [{ PK: "USER#sub-2", SK: "GRANT#DEC2026", expiresAt: ENDS }] });
  assert.deepEqual(claims, { uid: "sub-1" });
});
