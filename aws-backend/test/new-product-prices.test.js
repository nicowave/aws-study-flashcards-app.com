// A product added to the backend (React for AWS, like Tech Spanish before it) sells only when its
// three names agree: PRODUCT_ENV in callables/index.js, PRICE_PRODUCTS in the stack (which passes the
// STRIPE_PRICE_* lines from aws-backend/.env to the function) and the setup script's PRODUCTS[].env
// (which writes them). This file also loads the function WITH React's prices set, as it will run once
// the owner adds them (docs/launch-react.md step 2): checkout uses them and the webhook grants the
// course for them. checkout-guard.test.js covers the state before launch (no prices: not for sale).
// node --test runs each file in its own process, so the env set here doesn't leak into the others.
//
//   cd aws-backend/lambda/callables && npm ci     (once, for the AWS SDK)
//   cd aws-backend && npm test
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { createRequire } = require("node:module");

const callables = path.join(__dirname, "../lambda/callables/index.js");
const req = createRequire(callables);

process.env.TABLE_NAME = "test-table";
process.env.USER_POOL_ID = "us-east-1_TestPool1";
process.env.USER_POOL_CLIENT_ID = "test-client";
process.env.STRIPE_PRICE_ALL_ACCESS_YEARLY = "price_pro_year";
process.env.STRIPE_PRICE_REACT_COURSE_MONTHLY = "price_react_month";
process.env.STRIPE_PRICE_REACT_COURSE_YEARLY = "price_react_year";
process.env.STRIPE_PRICE_UNDERSTANDING_GIS_COURSE_MONTHLY = "price_gis_month";
process.env.STRIPE_PRICE_UNDERSTANDING_GIS_COURSE_YEARLY = "price_gis_year";
process.env.STRIPE_PRICE_DATA_ANALYTICS_BASICS_COURSE_MONTHLY = "price_analytics_month";
process.env.STRIPE_PRICE_DATA_ANALYTICS_BASICS_COURSE_YEARLY = "price_analytics_year";
process.env.STRIPE_PRICE_TECH_BASICS_COURSE_MONTHLY = "price_tech_month";
process.env.STRIPE_PRICE_TECH_BASICS_COURSE_YEARLY = "price_tech_year";

const lib = req("@aws-sdk/lib-dynamodb");
let table = new Map();
const key = (pk, sk) => `${pk}|${sk}`;
lib.DynamoDBDocumentClient.prototype.send = async function send(cmd) {
  const input = cmd.input;
  if (cmd instanceof lib.GetCommand) return { Item: table.get(key(input.Key.PK, input.Key.SK)) };
  if (cmd instanceof lib.PutCommand) {
    table.set(key(input.Item.PK, input.Item.SK), input.Item);
    return {};
  }
  if (cmd instanceof lib.QueryCommand) {
    const pk = input.ExpressionAttributeValues[":pk"];
    const prefix = input.ExpressionAttributeValues[":sk"];
    return { Items: [...table.values()].filter((i) => i.PK === pk && i.SK.startsWith(prefix)) };
  }
  throw new Error(`unexpected command ${cmd.constructor.name}`);
};

const { createCheckoutSession, handleStripeEvent, planForPrice, resetSwitchConfiguration, PRODUCT_ENV } = require(callables)._test;
const { PRODUCTS } = require("../lambda/callables/coverage");

const user = { uid: "u1", email: "person@example.test" };
function fresh() {
  table = new Map();
  resetSwitchConfiguration();
  table.set(key("USER#u1", "BILLING"), { PK: "USER#u1", SK: "BILLING", stripeCustomerId: "cus_me" });
}
// Just enough Stripe for a checkout and a webhook sync: no subscriptions yet, then the one checkout made
function fakeStripe(subs = [], portalConfigs = []) {
  const sessions = [];
  const portal = [];
  return {
    sessions,
    portal,
    customers: {
      retrieve: async (id) => ({ id }),
      create: async () => ({ id: "cus_me" }),
      list: async () => ({ data: [{ id: "cus_me" }] }),
    },
    subscriptions: { list: async () => ({ data: subs }) },
    checkout: {
      sessions: {
        create: async (params) => {
          sessions.push(params);
          return { id: "cs_test", url: "https://checkout.stripe.test/session" };
        },
      },
    },
    billingPortal: {
      configurations: { list: async () => ({ data: portalConfigs, has_more: false }) },
      sessions: {
        create: async (params) => {
          portal.push(params);
          return { url: "https://billing.stripe.test/switch" };
        },
      },
    },
  };
}

test("the plan's env name is the same in the function, the stack and the setup script", async () => {
  const stack = fs.readFileSync(path.join(__dirname, "../lib/study-hub-stack.ts"), "utf8");
  const block = stack.match(/const PRICE_PRODUCTS = \[([\s\S]*?)\];/);
  assert.ok(block, "PRICE_PRODUCTS not found in lib/study-hub-stack.ts");
  const stackNames = [...block[1].matchAll(/'([A-Z_]+)'/g)].map((m) => m[1]);
  const setup = await import(pathToFileURL(path.join(__dirname, "../../scripts/stripe-subscription-setup.mjs")).href);

  assert.deepEqual(Object.keys(PRODUCT_ENV).sort(), [...PRODUCTS].sort(), "PRODUCT_ENV lists every product in coverage.js");
  assert.deepEqual(Object.values(PRODUCT_ENV).sort(), [...stackNames].sort(), "the stack passes each product's prices to the function");
  assert.deepEqual(
    Object.fromEntries(setup.PRODUCTS.map((p) => [p.plan, p.env])),
    PRODUCT_ENV,
    "the setup script writes the names the function reads"
  );
  assert.equal(PRODUCT_ENV["react-for-aws"], "REACT_COURSE");
  assert.equal(PRODUCT_ENV["understanding-gis"], "UNDERSTANDING_GIS_COURSE");
  assert.equal(PRODUCT_ENV["data-analytics-basics"], "DATA_ANALYTICS_BASICS_COURSE");
  assert.equal(PRODUCT_ENV["tech-basics"], "TECH_BASICS_COURSE");
});

test("with its prices set, React for AWS sells monthly and yearly with those prices", async () => {
  for (const [interval, price] of [["month", "price_react_month"], ["year", "price_react_year"]]) {
    fresh();
    const stripe = fakeStripe();
    const res = await createCheckoutSession(
      { plan: "react-for-aws", interval, returnUrl: "https://react.aws-study-flashcards-app.com" },
      user,
      stripe
    );
    assert.equal(res.url, "https://checkout.stripe.test/session");
    assert.equal(stripe.sessions.length, 1);
    const params = stripe.sessions[0];
    assert.equal(params.mode, "subscription");
    assert.deepEqual(params.line_items, [{ price, quantity: 1 }]);
    assert.equal(params.metadata.plan, "react-for-aws");
    assert.equal(params.subscription_data.metadata.plan, "react-for-aws");
    assert.equal(params.subscription_data.trial_period_days, undefined, "products get no trial");
    assert.match(params.success_url, /^https:\/\/react\.aws-study-flashcards-app\.com\/\?checkout=success/);
  }
});

test("the webhook grants React for AWS for its prices, even without plan metadata", async () => {
  assert.equal(planForPrice("price_react_month"), "react-for-aws");
  assert.equal(planForPrice("price_react_year"), "react-for-aws");
  for (const [interval, price] of [["month", "price_react_month"], ["year", "price_react_year"]]) {
    fresh();
    const stripe = fakeStripe([
      {
        id: `sub_${price}`,
        object: "subscription",
        customer: "cus_me",
        status: "active",
        cancel_at_period_end: false,
        metadata: { firebaseUID: "u1" },
        items: { data: [{ id: `si_${price}`, current_period_end: 1798761600, price: { id: price, recurring: { interval } } }] },
      },
    ]);
    await handleStripeEvent(stripe, {
      type: "checkout.session.completed",
      data: { object: { id: "cs_1", mode: "subscription", customer: "cus_me", metadata: { firebaseUID: "u1" } } },
    });
    const ent = table.get(key("USER#u1", "ENTITLEMENTS"));
    assert.ok(ent, "entitlements written");
    assert.equal(ent.allAccess, false);
    assert.deepEqual(ent.certs, ["react-for-aws"]);
  }
});

test("with its prices set, Understanding GIS sells monthly and yearly, back to maps.", async () => {
  for (const [interval, price] of [["month", "price_gis_month"], ["year", "price_gis_year"]]) {
    fresh();
    const stripe = fakeStripe();
    const res = await createCheckoutSession(
      { plan: "understanding-gis", interval, returnUrl: "https://maps.aws-study-flashcards-app.com" },
      user,
      stripe
    );
    assert.equal(res.url, "https://checkout.stripe.test/session");
    const params = stripe.sessions[0];
    assert.deepEqual(params.line_items, [{ price, quantity: 1 }]);
    assert.equal(params.metadata.plan, "understanding-gis");
    assert.match(params.success_url, /^https:\/\/maps\.aws-study-flashcards-app\.com\/\?checkout=success/);
  }
  assert.equal(planForPrice("price_gis_year"), "understanding-gis");
});

test("Understanding GIS, the 11th product, switches monthly to yearly through group 2's portal configuration", async () => {
  fresh();
  // Stripe allows 10 products per configuration: the setup script puts the 11th in a second group
  const configs = [
    { id: "bpc_switch", is_default: false, metadata: { purpose: "interval-switch", group: "1", plans: "cloud-practitioner,react-for-aws" } },
    { id: "bpc_switch2", is_default: false, metadata: { purpose: "interval-switch", group: "2", plans: "understanding-gis" } },
  ];
  const monthly = {
    id: "sub_gis",
    status: "active",
    customer: "cus_me",
    metadata: { plan: "understanding-gis" },
    items: { data: [{ id: "si_gis", price: { id: "price_gis_month", recurring: { interval: "month" } } }] },
  };
  const stripe = fakeStripe([monthly], configs);
  const res = await createCheckoutSession(
    { plan: "understanding-gis", interval: "year", returnUrl: "https://maps.aws-study-flashcards-app.com" },
    user,
    stripe
  );
  assert.equal(res.switchInterval, true);
  assert.equal(stripe.portal[0].configuration, "bpc_switch2");
  assert.deepEqual(stripe.portal[0].flow_data.subscription_update_confirm.items, [{ id: "si_gis", price: "price_gis_year", quantity: 1 }]);
});

test("with its prices set, Data Analytics Basics sells monthly and yearly, back to analytics.", async () => {
  for (const [interval, price] of [["month", "price_analytics_month"], ["year", "price_analytics_year"]]) {
    fresh();
    const stripe = fakeStripe();
    const res = await createCheckoutSession(
      { plan: "data-analytics-basics", interval, returnUrl: "https://analytics.aws-study-flashcards-app.com" },
      user,
      stripe
    );
    assert.equal(res.url, "https://checkout.stripe.test/session");
    const params = stripe.sessions[0];
    assert.deepEqual(params.line_items, [{ price, quantity: 1 }]);
    assert.equal(params.metadata.plan, "data-analytics-basics");
    assert.match(params.success_url, /^https:\/\/analytics\.aws-study-flashcards-app\.com\/\?checkout=success/);
  }
  assert.equal(planForPrice("price_analytics_year"), "data-analytics-basics");
});

test("Data Analytics Basics, the 12th product, switches monthly to yearly through group 2's portal configuration", async () => {
  fresh();
  // Group 1 holds the first ten products; group 2 the 11th (Understanding GIS) and the 12th
  const configs = [
    { id: "bpc_switch", is_default: false, metadata: { purpose: "interval-switch", group: "1", plans: "cloud-practitioner,react-for-aws" } },
    { id: "bpc_switch2", is_default: false, metadata: { purpose: "interval-switch", group: "2", plans: "understanding-gis,data-analytics-basics" } },
  ];
  const monthly = {
    id: "sub_analytics",
    status: "active",
    customer: "cus_me",
    metadata: { plan: "data-analytics-basics" },
    items: { data: [{ id: "si_analytics", price: { id: "price_analytics_month", recurring: { interval: "month" } } }] },
  };
  const stripe = fakeStripe([monthly], configs);
  const res = await createCheckoutSession(
    { plan: "data-analytics-basics", interval: "year", returnUrl: "https://analytics.aws-study-flashcards-app.com" },
    user,
    stripe
  );
  assert.equal(res.switchInterval, true);
  assert.equal(stripe.portal[0].configuration, "bpc_switch2");
  assert.deepEqual(stripe.portal[0].flow_data.subscription_update_confirm.items, [{ id: "si_analytics", price: "price_analytics_year", quantity: 1 }]);
});

test("with its prices set, Tech Basics for Everyone sells monthly and yearly, back to tech.", async () => {
  for (const [interval, price] of [["month", "price_tech_month"], ["year", "price_tech_year"]]) {
    fresh();
    const stripe = fakeStripe();
    const res = await createCheckoutSession(
      { plan: "tech-basics", interval, returnUrl: "https://tech.aws-study-flashcards-app.com" },
      user,
      stripe
    );
    assert.equal(res.url, "https://checkout.stripe.test/session");
    const params = stripe.sessions[0];
    assert.deepEqual(params.line_items, [{ price, quantity: 1 }]);
    assert.equal(params.metadata.plan, "tech-basics");
    assert.match(params.success_url, /^https:\/\/tech\.aws-study-flashcards-app\.com\/\?checkout=success/);
  }
  assert.equal(planForPrice("price_tech_year"), "tech-basics");
});

test("Tech Basics, the 13th product, switches monthly to yearly through group 2's portal configuration", async () => {
  fresh();
  // Group 1 holds the first ten products; group 2 the 11th to 13th (Understanding GIS, Data Analytics Basics, Tech Basics)
  const configs = [
    { id: "bpc_switch", is_default: false, metadata: { purpose: "interval-switch", group: "1", plans: "cloud-practitioner,react-for-aws" } },
    { id: "bpc_switch2", is_default: false, metadata: { purpose: "interval-switch", group: "2", plans: "understanding-gis,data-analytics-basics,tech-basics" } },
  ];
  const monthly = {
    id: "sub_tech",
    status: "active",
    customer: "cus_me",
    metadata: { plan: "tech-basics" },
    items: { data: [{ id: "si_tech", price: { id: "price_tech_month", recurring: { interval: "month" } } }] },
  };
  const stripe = fakeStripe([monthly], configs);
  const res = await createCheckoutSession(
    { plan: "tech-basics", interval: "year", returnUrl: "https://tech.aws-study-flashcards-app.com" },
    user,
    stripe
  );
  assert.equal(res.switchInterval, true);
  assert.equal(stripe.portal[0].configuration, "bpc_switch2");
  assert.deepEqual(stripe.portal[0].flow_data.subscription_update_confirm.items, [{ id: "si_tech", price: "price_tech_year", quantity: 1 }]);
});
