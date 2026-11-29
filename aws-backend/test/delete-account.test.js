// DELETE /v1/me must not delete an account while one of its subscriptions still bills: Stripe would
// keep charging someone we can no longer give access to. Runs the real API handler against an
// in-memory table and a stubbed Cognito.
//
//   cd aws-backend/lambda/callables && npm ci     (once, for the AWS SDK)
//   cd aws-backend && npm test
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { lib, sent } = require("./helpers/sdk");

process.env.TABLE_NAME = "test-table";
process.env.USER_POOL_ID = "us-east-1_TestPool1";

let table = new Map();
let failScrub = false;
const key = (pk, sk) => `${pk}|${sk}`;
lib.DynamoDBDocumentClient.prototype.send = async function send(cmd) {
  const input = cmd.input;
  if (cmd instanceof lib.QueryCommand) {
    const pk = input.ExpressionAttributeValues[":pk"];
    return { Items: [...table.values()].filter((i) => i.PK === pk) };
  }
  if (cmd instanceof lib.BatchWriteCommand) {
    for (const r of input.RequestItems[process.env.TABLE_NAME]) table.delete(key(r.DeleteRequest.Key.PK, r.DeleteRequest.Key.SK));
    return {};
  }
  if (cmd instanceof lib.UpdateCommand) {
    // The one update deleteMe makes: strip a redemption record of its personal fields
    if (failScrub) throw new Error("DynamoDB is down");
    assert.equal(input.UpdateExpression, "REMOVE #email, #contactOk SET #deletedAt = :now");
    assert.equal(input.ConditionExpression, "attribute_exists(PK)");
    const row = table.get(key(input.Key.PK, input.Key.SK));
    if (!row) throw Object.assign(new Error("The conditional request failed"), { name: "ConditionalCheckFailedException" });
    const { email, contactOk, ...rest } = row;
    table.set(key(row.PK, row.SK), { ...rest, accountDeletedAt: input.ExpressionAttributeValues[":now"] });
    return {};
  }
  if (cmd instanceof lib.DeleteCommand) {
    table.delete(key(input.Key.PK, input.Key.SK));
    return {};
  }
  throw new Error(`unexpected command ${cmd.constructor.name}`);
};

const api = require("../lambda/api/index.js");

const put = (item) => table.set(key(item.PK, item.SK), item);
function account(active) {
  table = new Map();
  sent.length = 0;
  put({ PK: "USER#u1", SK: "PROFILE", email: "person@example.test" });
  put({ PK: "USER#u1", SK: "PURCHASE#cloud-practitioner", plan: "cloud-practitioner" });
  if (active) put({ PK: "USER#u1", SK: "ENTITLEMENTS", allAccess: false, certs: [], active });
}
const deleteMe = () =>
  api.handler({
    routeKey: "DELETE /v1/me",
    requestContext: { authorizer: { jwt: { claims: { uid: "u1", email: "person@example.test", "cognito:username": "person" } } } },
  });
const subscription = (status, extra = {}) => ({ plan: "python-for-aws", status, interval: "month", cancelAtPeriodEnd: false, ...extra });

for (const status of ["active", "trialing", "past_due"]) {
  test(`a ${status} subscription: 409, nothing deleted`, async () => {
    account([subscription(status)]);
    const res = await deleteMe();
    assert.equal(res.statusCode, 409);
    assert.equal(JSON.parse(res.body).error, "Cancel your subscription in Manage billing first");
    assert.equal(table.size, 3, "every item is still there");
    assert.equal(sent.length, 0, "the Cognito user is not deleted");
  });
}

test("a subscription already set to end (cancelled in Manage billing) does not block", async () => {
  account([subscription("active", { cancelAtPeriodEnd: true })]);
  const res = await deleteMe();
  assert.equal(res.statusCode, 200);
  assert.equal(table.size, 0);
});

test("no running subscription (none, or ended ones, or one-time purchases only): deleted", async () => {
  for (const active of [null, [], [subscription("canceled")], [subscription("incomplete")]]) {
    account(active);
    const res = await deleteMe();
    assert.equal(res.statusCode, 200, JSON.stringify(active));
    assert.equal(table.size, 0);
    assert.deepEqual(sent.map((s) => s.command), ["AdminDeleteUserCommand"]);
    assert.equal(sent[0].input.Username, "person");
  }
});

// ---------------------------------------------------------------------------
// An account that redeemed an access code (the December 2026 pass)
// ---------------------------------------------------------------------------
const CODE = "HOLIDAY-FAM-7KQ2XM9P";
const LOCK = { PK: "CAMPAIGN#DEC2026", SK: "LOCK#5f1c0de0aa" }; // a hash of the email, never the email
function passHolder() {
  account(null);
  put({ PK: "USER#u1", SK: "GRANT#DEC2026", code: CODE, label: "family", expiresAt: "2027-01-01T08:00:00.000Z", redeemedAt: "2026-12-02T10:00:00.000Z" });
  put({ PK: "USER#u1", SK: "CODETRIES#2026-12-02", count: 2 });
  put({ PK: `CODE#${CODE}`, SK: "META", campaign: "DEC2026", label: "family", max: 25, used: 3, active: true });
  put({ PK: `CODE#${CODE}`, SK: "REDEEM#u1", email: "person@example.test", label: "family", code: CODE, contactOk: true, redeemedAt: "2026-12-02T10:00:00.000Z" });
  put({ PK: `CODE#${CODE}`, SK: "REDEEM#u2", email: "other@example.test", label: "family", code: CODE, contactOk: true, redeemedAt: "2026-12-03T10:00:00.000Z" });
  put({ ...LOCK, redeemedAt: "2026-12-02T10:00:00.000Z" });
}

test("a pass holder deletes the account: the pass goes, the email leaves the code's record, the hashed lock stays", async () => {
  passHolder();
  const res = await deleteMe();
  assert.equal(res.statusCode, 200);
  assert.equal([...table.keys()].filter((k) => k.startsWith("USER#u1|")).length, 0, "pass, tries and every other USER# row are gone");

  const record = table.get(key(`CODE#${CODE}`, "REDEEM#u1"));
  assert.deepEqual(Object.keys(record).sort(), ["PK", "SK", "accountDeletedAt", "code", "label", "redeemedAt"], "no email, no contactOk");
  assert.ok(!JSON.stringify([...table.values()]).includes("person@example.test"), "the address is nowhere in the table");

  assert.deepEqual(table.get(key(LOCK.PK, LOCK.SK)), { ...LOCK, redeemedAt: "2026-12-02T10:00:00.000Z" }, "or delete, sign up again, redeem again takes a second seat");
  assert.equal(table.get(key(`CODE#${CODE}`, "META")).used, 3, "the seat stays counted");
  assert.equal(table.get(key(`CODE#${CODE}`, "REDEEM#u2")).email, "other@example.test", "nobody else's record is touched");
  assert.deepEqual(sent.map((s) => s.command), ["AdminDeleteUserCommand"]);
});

test("a pass whose redemption record is already gone still deletes cleanly, and no stray record is made", async () => {
  passHolder();
  table.delete(key(`CODE#${CODE}`, "REDEEM#u1"));
  const res = await deleteMe();
  assert.equal(res.statusCode, 200);
  assert.equal(table.get(key(`CODE#${CODE}`, "REDEEM#u1")), undefined);
  assert.equal([...table.keys()].filter((k) => k.startsWith("USER#u1|")).length, 0);
});

test("if the email cannot be stripped, nothing is deleted yet, so trying again can finish the job", async () => {
  passHolder();
  failScrub = true;
  const { error } = console;
  console.error = () => {};
  try {
    const res = await deleteMe();
    assert.equal(res.statusCode, 500);
    assert.ok(table.get(key("USER#u1", "GRANT#DEC2026")), "the pass row still says which code to clean");
    assert.equal(sent.length, 0, "the Cognito user is still there to sign in and retry");
  } finally {
    failScrub = false;
    console.error = error;
  }
});
