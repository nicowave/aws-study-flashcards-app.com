// Payment functions (Stripe checkout, billing portal, webhook) on AWS Lambda.
// Callers sign in with Cognito and send their ID token. Purchases and
// entitlements live in DynamoDB; the pre-token Lambda turns ENTITLEMENTS into
// the plan/certs claims the apps read.
//
// Routes under /callable/{name} keep the request shape of the old Firebase
// callable functions, so the apps' callFunction() stayed the same:
//   request  POST {"data": ...}  (+ "Authorization: Bearer <ID token>")
//   success  200  {"result": ...}
//   failure  4xx/5xx {"error": {"status": "UNAUTHENTICATED", "message": "..."}}
const { SecretsManagerClient, GetSecretValueCommand } = require("@aws-sdk/client-secrets-manager");
const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
  UpdateCommand,
  TransactWriteCommand,
} = require("@aws-sdk/lib-dynamodb");
const { createHash } = require("node:crypto");
const { CognitoJwtVerifier } = require("aws-jwt-verify");
const { PRODUCTS, coverageFor } = require("./coverage");

const TABLE_NAME = process.env.TABLE_NAME;
const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}), {
  marshallOptions: { removeUndefinedValues: true },
});
const cognitoVerifier = CognitoJwtVerifier.create({
  userPoolId: process.env.USER_POOL_ID,
  clientId: process.env.USER_POOL_CLIENT_ID,
  tokenUse: "id",
});

const SITE_URL = "https://levelupstudyhub.com";
const ALLOWED_ORIGINS = [
  "https://aws-study-flashcards-app.com",
  "https://cloud.aws-study-flashcards-app.com",
  "https://ai.aws-study-flashcards-app.com",
  "https://saa.aws-study-flashcards-app.com",
  "https://dva.aws-study-flashcards-app.com",
  "https://architect.aws-study-flashcards-app.com",
  "https://developer.aws-study-flashcards-app.com",
  "https://bash.aws-study-flashcards-app.com",
  "https://python.aws-study-flashcards-app.com",
  "https://js.aws-study-flashcards-app.com",
  "https://typescript.aws-study-flashcards-app.com",
  "https://spanish.aws-study-flashcards-app.com",
  "https://react.aws-study-flashcards-app.com",
  "https://maps.aws-study-flashcards-app.com",
  "https://analytics.aws-study-flashcards-app.com",
  "https://tech.aws-study-flashcards-app.com",
  "https://work.aws-study-flashcards-app.com",
  "https://ai-security.aws-study-flashcards-app.com",
  "https://work-nonprofit.aws-study-flashcards-app.com",
  "https://ai-security-nonprofit.aws-study-flashcards-app.com",
  "https://work-finance.aws-study-flashcards-app.com",
  "https://ai-security-finance.aws-study-flashcards-app.com",
  "https://ai-security-healthcare.aws-study-flashcards-app.com",
  "https://ai-security-government.aws-study-flashcards-app.com",
  "https://work-corporate.aws-study-flashcards-app.com",
  "https://work-tech.aws-study-flashcards-app.com",
  "https://work-data.aws-study-flashcards-app.com",
  "https://portuguese.aws-study-flashcards-app.com",
  // Moving to levelupstudyhub.com: checkout may return buyers to the new
  // names too, while the old names above keep working during the move.
  "https://levelupstudyhub.com",
  "https://cloud.levelupstudyhub.com",
  "https://ai.levelupstudyhub.com",
  "https://architect.levelupstudyhub.com",
  "https://developer.levelupstudyhub.com",
  "https://bash.levelupstudyhub.com",
  "https://python.levelupstudyhub.com",
  "https://js.levelupstudyhub.com",
  "https://typescript.levelupstudyhub.com",
  "https://spanish.levelupstudyhub.com",
  "https://react.levelupstudyhub.com",
  "https://maps.levelupstudyhub.com",
  "https://analytics.levelupstudyhub.com",
  "https://tech.levelupstudyhub.com",
  "https://work.levelupstudyhub.com",
  "https://ai-security.levelupstudyhub.com",
  "https://work-nonprofit.levelupstudyhub.com",
  "https://ai-security-nonprofit.levelupstudyhub.com",
  "https://work-finance.levelupstudyhub.com",
  "https://ai-security-finance.levelupstudyhub.com",
  "https://ai-security-healthcare.levelupstudyhub.com",
  "https://ai-security-government.levelupstudyhub.com",
  "https://work-corporate.levelupstudyhub.com",
  "https://work-tech.levelupstudyhub.com",
  "https://work-data.levelupstudyhub.com",
  "https://portuguese.levelupstudyhub.com",
  "http://localhost:5173",
  "http://localhost:5174",
  "http://localhost:5175",
];

// Where Stripe sends a buyer or member back: the address the page asked for when
// it is one of ours, else the hub on levelupstudyhub.com. Each name has its own
// sign-in, so coming back on the name the visitor opened keeps them signed in.
const returnBaseFor = (requested) => {
  const r = typeof requested === "string" ? requested : "";
  return ALLOWED_ORIGINS.find((o) => r === o || r.startsWith(`${o}/`)) ? r.replace(/\/$/, "") : SITE_URL;
};

// Every product is a subscription, monthly or yearly; Pro (all-access) is yearly only.
// Env names: STRIPE_PRICE_<X>_MONTHLY / _YEARLY per product, STRIPE_PRICE_ALL_ACCESS_YEARLY for Pro.
const PRODUCT_ENV = {
  "cloud-practitioner": "CLOUD_PRACTITIONER",
  "ai-practitioner": "AI_PRACTITIONER",
  "solutions-architect-associate": "SOLUTIONS_ARCHITECT",
  "developer-associate": "DEVELOPER_ASSOCIATE",
  "bash-for-aws": "BASH_COURSE",
  "python-for-aws": "PYTHON_COURSE",
  "javascript-for-aws": "JAVASCRIPT_COURSE",
  "typescript-for-aws": "TYPESCRIPT_COURSE",
  "tech-spanish": "TECH_SPANISH_COURSE",
  "react-for-aws": "REACT_COURSE",
  "understanding-gis": "UNDERSTANDING_GIS_COURSE",
  "data-analytics-basics": "DATA_ANALYTICS_BASICS_COURSE",
  "tech-basics": "TECH_BASICS_COURSE",
};
const envPrice = (name) => process.env[name] || "";
const INTERVALS = ["month", "year"];
// What checkout sells: plan -> { month?, year? } price IDs. An empty price switches that choice off.
const PRICES = {
  ...Object.fromEntries(
    PRODUCTS.map((plan) => [
      plan,
      { month: envPrice(`STRIPE_PRICE_${PRODUCT_ENV[plan]}_MONTHLY`), year: envPrice(`STRIPE_PRICE_${PRODUCT_ENV[plan]}_YEARLY`) },
    ])
  ),
  "all-access": { year: envPrice("STRIPE_PRICE_ALL_ACCESS_YEARLY") },
};
// Recognised, never sold: the old $39/yr Pro, the old one-time product prices and the Developer
// Path bundle. Subscriptions and sessions that still use them must keep counting.
const LEGACY_PRICES = {
  "all-access": envPrice("STRIPE_PRICE_ALL_ACCESS"),
  "developer-path": envPrice("STRIPE_PRICE_DEVELOPER_PATH"),
  ...Object.fromEntries(PRODUCTS.map((plan) => [plan, envPrice(`STRIPE_PRICE_${PRODUCT_ENV[plan]}`)])),
};
// One-time bundles, no longer sold. Their owners keep everything listed here for good.
const BUNDLES = {
  "developer-path": ["bash-for-aws", "python-for-aws", "javascript-for-aws", "typescript-for-aws", "developer-associate"],
};

// Sales: during the window, checkout applies the coupon automatically (no
// code to type). The coupons also stop working on their own at redeem_by,
// and each one only applies to its own Stripe products. On a subscription a
// coupon lasts as its `duration` says (once / repeating / forever).
const PROMOTIONS = [
  {
    name: "halloween-2026", // Oct 31 00:00 to Nov 6 23:59, US Eastern
    start: Date.parse("2026-10-31T04:00:00Z"),
    end: Date.parse("2026-11-07T05:00:00Z"),
    coupons: { "all-access": "HALLOWEEN10", default: "HALLOWEEN31" },
  },
];
const promotionFor = (plan, now = Date.now()) => {
  const promo = PROMOTIONS.find((p) => now >= p.start && now < p.end);
  return promo ? { name: promo.name, coupon: promo.coupons[plan] || promo.coupons.default } : null;
};

// Sales tax through Stripe Tax, on every checkout. Stripe works the tax out from the buyer's
// address and the product's tax code, and charges it only where the account is registered to
// collect. The subscription Checkout makes keeps automatic tax on, so every renewal is taxed
// the same way, from the address saved on the customer. Whether $11 means "$11 plus tax" or
// "$11 including tax" is the default tax behavior in Stripe's Tax settings: our prices carry
// none on purpose, so that one setting decides for all of them.
const CHECKOUT_TAX = {
  automatic_tax: { enabled: true },
  // "auto": Checkout asks for as much of the address as the tax needs and no more. Maryland and
  // DC each have one rate, so a ZIP code places a buyer; "required" would make every buyer type a
  // full street address for nothing. Revisit if the account registers where local rates differ.
  billing_address_collection: "auto",
  // Checkout creates customers with an email only. Save the address it collects (renewals are
  // taxed from it, and Stripe refuses automatic tax for a customer without one) and the name.
  customer_update: { address: "auto", name: "auto" },
  // A business buyer can add its legal name and tax ID, printed on its invoices
  tax_id_collection: { enabled: true },
};
// Errors where Stripe looked at the request and refused it, as opposed to an outage or timeout
const REFUSED = ["StripeInvalidRequestError", "StripePermissionError"];

/**
 * Creates the Checkout Session with sales tax on. A Stripe Tax setup problem (Tax not active, no
 * default tax behavior for our prices, a key without a permission) must never block a sale, so if
 * Stripe refuses the taxed session and the same session without tax works, the buyer checks out
 * without tax. The subscription is tagged salesTax=off (findable in the Dashboard) and the log
 * says SALES TAX OFF. Any other failure, or one the untaxed session repeats, is thrown as it was.
 */
async function createTaxedCheckout(stripe, params, uid) {
  try {
    return await stripe.checkout.sessions.create({ ...params, ...CHECKOUT_TAX });
  } catch (err) {
    if (!REFUSED.includes(err?.type)) throw err;
    let session;
    try {
      session = await stripe.checkout.sessions.create({
        ...params,
        subscription_data: { ...params.subscription_data, metadata: { ...params.subscription_data?.metadata, salesTax: "off" } },
      });
    } catch {
      throw err;
    }
    console.error(`[billing] SALES TAX OFF for a checkout (uid=${uid}): Stripe refused automatic tax:`, err.message);
    return session;
  }
}
/** The plan a Stripe price belongs to (current or legacy), or null. */
const planForPrice = (priceId) => {
  if (!priceId) return null;
  for (const [plan, byInterval] of Object.entries(PRICES)) {
    if (Object.values(byInterval).includes(priceId)) return plan;
  }
  const legacy = Object.entries(LEGACY_PRICES).find(([, p]) => p && p === priceId);
  return legacy ? legacy[0] : null;
};
/** "month" | "year" | null for a subscription: from Stripe's price, else our metadata, else our table. */
const intervalOf = (sub) => {
  const price = sub.items?.data?.[0]?.price;
  const fromTable = Object.values(PRICES)
    .flatMap((byInterval) => Object.entries(byInterval))
    .find(([, p]) => p && p === price?.id)?.[0];
  return price?.recurring?.interval || sub.metadata?.interval || fromTable || null;
};
const ACTIVE_STATUSES = ["active", "trialing", "past_due"];

// Pro starts with a free trial for anyone who hasn't had Pro before. Checkout
// still takes a card; the first yearly charge runs when the trial ends unless
// they cancel first. Products get no trial: their free modules are the trial.
// Keep in step with PRO_TRIAL_DAYS in every app's prices file.
const PRO_TRIAL_DAYS = 14;

// Shown in Checkout when someone buys Pro while paying for single products
const OVERLAP_NOTICE =
  "Pro includes every certification and course. Your other subscriptions keep billing until you cancel them in Manage billing.";

// ---------------------------------------------------------------------------
// Secrets: one Secrets Manager entry holding the Stripe key and the Stripe
// webhook signing secret. Loaded once per cold start.
// ---------------------------------------------------------------------------
let secretsPromise = null;
const loadSecrets = () => {
  if (!secretsPromise) {
    const client = new SecretsManagerClient({});
    secretsPromise = client
      .send(new GetSecretValueCommand({ SecretId: process.env.SECRET_ID }))
      .then((r) => JSON.parse(r.SecretString))
      .catch((err) => {
        secretsPromise = null; // retry on the next invocation
        throw err;
      });
  }
  return secretsPromise;
};

let stripeClient = null;
const init = async () => {
  const secrets = await loadSecrets();
  if (!stripeClient) stripeClient = require("stripe")(secrets.stripeApiKey);
  return { stripe: stripeClient, webhookSecret: secrets.stripeWebhookSecret };
};

// ---------------------------------------------------------------------------
// Callable protocol helpers
// ---------------------------------------------------------------------------
class CallableError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
const HTTP_FOR_STATUS = {
  INVALID_ARGUMENT: 400,
  FAILED_PRECONDITION: 400,
  UNAUTHENTICATED: 401,
  PERMISSION_DENIED: 403,
  NOT_FOUND: 404,
  RESOURCE_EXHAUSTED: 429,
  INTERNAL: 500,
};
const json = (statusCode, body) => ({
  statusCode,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

const rawBody = (event) =>
  event.isBase64Encoded ? Buffer.from(event.body || "", "base64") : Buffer.from(event.body || "", "utf8");

// Does this sign-in token prove the person owns its email? Cognito says so itself
// (email_verified), and Google only signs in people who own the address: the same rule the
// pre-token Lambda uses to link accounts. An address changed through Cognito's API is unverified
// until its owner confirms it, so a made-up one never passes.
const emailIsVerified = (payload) => {
  if (payload.email_verified === true || payload.email_verified === "true") return true;
  const identities = Array.isArray(payload.identities) ? payload.identities : [];
  return identities.some((i) => i?.providerName === "Google") || /^google_/i.test(String(payload["cognito:username"] || ""));
};

/** Verified { uid, email, emailVerified } from the Authorization header, or null. */
const authFromHeader = async (event) => {
  const header = event.headers?.authorization || event.headers?.Authorization || "";
  const match = header.match(/^Bearer (.+)$/);
  if (!match) return null;
  try {
    const payload = await cognitoVerifier.verify(match[1]);
    return { uid: payload.uid || payload.sub, email: payload.email || null, emailVerified: emailIsVerified(payload) };
  } catch {
    throw new CallableError("UNAUTHENTICATED", "Invalid or expired sign-in");
  }
};

// ---------------------------------------------------------------------------
// Billing records. DynamoDB (PK = USER#<uid>): BILLING { stripeCustomerId },
// PURCHASE#<plan>, ENTITLEMENTS; STRIPE#<customerId>/UID maps back to the uid.
// ---------------------------------------------------------------------------
const getItem = async (PK, SK) => (await ddb.send(new GetCommand({ TableName: TABLE_NAME, Key: { PK, SK } }))).Item;

async function getCustomerId(uid) {
  const billing = await getItem(`USER#${uid}`, "BILLING");
  return billing?.stripeCustomerId || null;
}

async function saveCustomerId(uid, customerId) {
  const now = new Date().toISOString();
  await ddb.send(
    new PutCommand({ TableName: TABLE_NAME, Item: { PK: `USER#${uid}`, SK: "BILLING", stripeCustomerId: customerId, updatedAt: now } })
  );
  await ddb.send(new PutCommand({ TableName: TABLE_NAME, Item: { PK: `STRIPE#${customerId}`, SK: "UID", uid } }));
}

async function recordPurchase(uid, plan, session) {
  await ddb.send(
    new PutCommand({
      TableName: TABLE_NAME,
      Item: {
        PK: `USER#${uid}`,
        SK: `PURCHASE#${plan}`,
        plan,
        sessionId: session.id,
        amountTotal: session.amount_total ?? null,
        purchasedAt: new Date().toISOString(),
      },
    })
  );
}

async function purchasedPlans(uid) {
  const plans = new Set();
  const result = await ddb.send(
    new QueryCommand({
      TableName: TABLE_NAME,
      KeyConditionExpression: "PK = :pk AND begins_with(SK, :sk)",
      ExpressionAttributeValues: { ":pk": `USER#${uid}`, ":sk": "PURCHASE#" },
    })
  );
  for (const item of result.Items || []) plans.add(item.plan);
  return plans;
}

// ---------------------------------------------------------------------------
// Entitlements: Stripe subscriptions (any plan, monthly or yearly) + recorded
// one-time purchases (kept for good) -> DynamoDB ENTITLEMENTS (read by the
// pre-token Lambda). certs means "owned one by one"; Pro sets allAccess and
// the pre-token Lambda expands it to every product.
// ---------------------------------------------------------------------------
const subscriptionPeriodEnd = (sub) => {
  // From API version 2025-08-27.basil the period lives on the items, not the subscription
  const end = sub.items?.data?.[0]?.current_period_end ?? sub.current_period_end;
  return end ? new Date(end * 1000).toISOString() : null;
};

async function syncCustomerEntitlements(stripe, uid, customerId) {
  const subs = customerId
    ? await stripe.subscriptions.list({ customer: customerId, status: "all", limit: 100 })
    : { data: [] };

  let allAccess = false;
  const certs = new Set();
  const active = [];

  for (const plan of await purchasedPlans(uid)) {
    if (plan === "all-access") allAccess = true;
    else if (BUNDLES[plan]) BUNDLES[plan].forEach((c) => certs.add(c));
    else certs.add(plan);
  }

  for (const sub of subs.data) {
    if (!ACTIVE_STATUSES.includes(sub.status)) continue;
    const priceId = sub.items?.data?.[0]?.price?.id || null;
    // The price decides: the billing portal can change a subscription's price, never its metadata
    const plan = planForPrice(priceId) || sub.metadata?.plan;
    if (!plan) continue;
    if (plan === "all-access") allAccess = true;
    else if (BUNDLES[plan]) BUNDLES[plan].forEach((c) => certs.add(c));
    else certs.add(plan);
    active.push({
      plan,
      status: sub.status,
      interval: intervalOf(sub),
      priceId,
      stripeSubscriptionId: sub.id,
      cancelAtPeriodEnd: sub.cancel_at_period_end || false,
      currentPeriodEnd: subscriptionPeriodEnd(sub),
    });
  }

  await ddb.send(
    new PutCommand({
      TableName: TABLE_NAME,
      Item: {
        PK: `USER#${uid}`,
        SK: "ENTITLEMENTS",
        allAccess,
        certs: [...certs],
        active,
        updatedAt: new Date().toISOString(),
      },
    })
  );
  console.log(`[billing] Synced uid=${uid} allAccess=${allAccess} certs=${[...certs].join(",") || "none"}`);
}

async function uidForSubscription(subscription) {
  if (subscription.metadata?.firebaseUID) return subscription.metadata.firebaseUID;
  const mapped = await getItem(`STRIPE#${subscription.customer}`, "UID");
  return mapped?.uid || null;
}

/** False when Stripe has no such customer (or it was deleted). */
async function customerExists(stripe, customerId) {
  try {
    const customer = await stripe.customers.retrieve(customerId);
    return !customer.deleted;
  } catch (err) {
    if (err.code === "resource_missing") return false;
    throw err;
  }
}

/**
 * One read of what checkout needs to know about the buyer, so every decision below rests on the
 * same answer (two separate reads could disagree when one of them fails):
 *   purchased       one-time plans recorded for this account (kept for good)
 *   own             this account's own subscriptions as { id, itemId, priceId, status, plan, interval }
 *                   (entitlements come from these; id/itemId let checkout offer a monthly -> yearly switch)
 *   hadPro          anyone behind this email has had Pro before, trial or paid: no second free trial,
 *                   even after deleting the account and signing up again
 *   elsewhere       plans with an active subscription on another customer with the same email, which
 *                   happens when one person has two sign-ins (say Google, and email with a password)
 *   activeElsewhere Pro is among them
 */
async function buyerHistory(stripe, uid, customerId, email) {
  const purchased = await purchasedPlans(uid);
  // An account that never reached checkout has no customer of its own yet (proTrialStatus)
  const customerIds = new Set(customerId ? [customerId] : []);
  if (email) {
    const sameEmail = await stripe.customers.list({ email, limit: 10 });
    sameEmail.data.forEach((c) => customerIds.add(c.id));
  }
  const own = [];
  const elsewhere = new Set();
  let hadPro = purchased.has("all-access");
  for (const customer of customerIds) {
    const subs = await stripe.subscriptions.list({ customer, status: "all", limit: 100 });
    for (const sub of subs.data) {
      const item = sub.items?.data?.[0];
      const plan = planForPrice(item?.price?.id) || sub.metadata?.plan;
      if (customer === customerId) {
        own.push({ id: sub.id, itemId: item?.id || null, priceId: item?.price?.id || null, status: sub.status, plan, interval: intervalOf(sub) });
      } else if (plan && ACTIVE_STATUSES.includes(sub.status)) {
        elsewhere.add(plan);
      }
      if (plan === "all-access") hadPro = true;
    }
  }
  return { purchased, own, hadPro, elsewhere, activeElsewhere: elsewhere.has("all-access") };
}

// The default portal ("Manage billing") has plan switching off: its product list would let a
// subscriber move to any other product. scripts/stripe-subscription-setup.mjs makes interval-switch
// configurations, tagged with this purpose, that the monthly -> yearly confirm link uses. Stripe
// allows at most 10 products per configuration, so there is one per group of 10 products, each
// tagged metadata.plans (a comma-separated list): the link uses the one that lists the plan.
const SWITCH_PORTAL_PURPOSE = "interval-switch";
let switchConfigPromise = null;
/** The active interval-switch configurations (cached per container), or [] when the lookup fails. */
function switchConfigurations(stripe) {
  if (!switchConfigPromise) {
    switchConfigPromise = (async () => {
      const { data } = await stripe.billingPortal.configurations.list({ active: true, limit: 100 });
      return data.filter((c) => !c.is_default && c.metadata?.purpose === SWITCH_PORTAL_PURPOSE);
    })().catch((err) => {
      console.error("[billing] Could not look up the interval-switch portal configurations:", err.message);
      switchConfigPromise = null; // try again on the next call
      return [];
    });
  }
  return switchConfigPromise;
}

/**
 * The interval-switch configuration for a plan, or null (then the flow uses the default portal).
 * A configuration from before groups existed has no metadata.plans: it served every plan, so it is
 * used when no configuration names the plan.
 */
async function switchConfigurationId(stripe, plan) {
  const configs = await switchConfigurations(stripe);
  const named = configs.find((c) => (c.metadata?.plans || "").split(",").includes(plan));
  if (named) return named.id;
  const untagged = configs.find((c) => !c.metadata?.plans);
  if (untagged) return untagged.id;
  if (configs.length) console.error(`[billing] No interval-switch portal configuration lists ${plan}: run scripts/stripe-subscription-setup.mjs --apply`);
  return null;
}

/** Portal page that confirms moving an active monthly subscription to the plan's yearly price. */
async function intervalSwitchUrl(stripe, customerId, subscription, yearlyPrice, returnBase, plan) {
  const params = { customer: customerId, return_url: returnBase };
  try {
    const configuration = await switchConfigurationId(stripe, plan);
    const session = await stripe.billingPortal.sessions.create({
      ...params,
      ...(configuration && { configuration }),
      flow_data: {
        type: "subscription_update_confirm",
        subscription_update_confirm: {
          subscription: subscription.id,
          items: [{ id: subscription.itemId, price: yearlyPrice, quantity: 1 }],
        },
        // Every site refreshes its token on ?checkout=success
        after_completion: { type: "redirect", redirect: { return_url: `${returnBase}/?checkout=success` } },
      },
    });
    return session.url;
  } catch (err) {
    // Say the switch configuration is missing: the plain portal still lets them manage or cancel it
    console.error(`[billing] Interval switch link failed for ${subscription.id}:`, err.message);
    return (await stripe.billingPortal.sessions.create(params)).url;
  }
}

// ---------------------------------------------------------------------------
// createCheckoutSession — { plan, interval: "month" | "year", returnUrl } ->
//   { url }                         Stripe Checkout
//   { url, alreadyOwned: true }     back to the site (?checkout=success&owned=1)
//   { url, switchInterval: true }   billing portal: confirm moving monthly to yearly
// ---------------------------------------------------------------------------
async function createCheckoutSession(data, user, stripe) {
  if (!user) throw new CallableError("UNAUTHENTICATED", "Sign in to upgrade");
  const plan = data?.plan || "all-access";
  if (!PRICES[plan] && !BUNDLES[plan]) throw new CallableError("FAILED_PRECONDITION", `Plan not available: ${plan}`);
  // Pro is yearly only, so pages that send no interval for Pro still work
  const interval = plan === "all-access" ? data?.interval ?? "year" : data?.interval;

  // "firebaseUID" is the app user ID; the name predates the move to AWS.
  const uid = user.uid;

  // A free access-code pass already unlocks everything, and it lives in our table only: Stripe and
  // coverageFor below cannot see it. A page with an hour-old token can still show "Start Free Trial"
  // to someone who just redeemed, so send them back as already owned before anything touches Stripe:
  // a pass holder must never be walked into a card form.
  let pass = null;
  try {
    pass = await livePass(uid);
  } catch (err) {
    // A failed lookup must never block a sale
    console.error(`[billing] Pass lookup failed for uid=${uid}:`, err.message);
  }
  if (pass) {
    console.log(`[billing] uid=${uid} holds the ${PASS_CAMPAIGN} pass until ${pass.expiresAt}; no checkout`);
    return { url: `${returnBaseFor(data?.returnUrl)}/?checkout=success&owned=1`, alreadyOwned: true };
  }

  let customerId = await getCustomerId(uid);
  if (customerId && !(await customerExists(stripe, customerId))) {
    // Saved while Stripe was in test mode (or deleted since): the live key
    // can't see it, so checkout would fail with "No such customer".
    console.warn(`[billing] Replacing missing Stripe customer ${customerId} for uid=${uid}`);
    customerId = null;
  }

  const returnBase = returnBaseFor(data?.returnUrl);

  let history = null;
  try {
    history = await buyerHistory(stripe, uid, customerId, user.email);
  } catch (err) {
    // A failed lookup must never block a sale: check out, without the trial. It could sell a
    // subscription the buyer already has; they can cancel the extra one in Manage billing.
    console.error(`[billing] Buyer history lookup failed for uid=${uid}:`, err.message);
  }

  // Never sell what the account already has. A page's sign-in token can be an hour old, so it can
  // still offer "Start Free Trial" or a paywall to someone who just got access. This runs before the
  // interval and "still sold?" checks, so owners on old pages (no interval, or a bundle) get owned=1.
  if (history) {
    const covered = coverageFor({
      plan,
      purchased: history.purchased,
      subscriptions: history.own,
      bundles: BUNDLES,
      activeStatuses: ACTIVE_STATUSES,
    });
    const current = covered?.subscription;
    if (current && current.interval === "month" && interval === "year" && current.itemId) {
      // Monthly, asking for yearly: a second checkout would bill them twice. The portal confirms the
      // change (with proration) on the subscription they have; customer.subscription.updated re-syncs.
      const yearly = PRICES[plan]?.year;
      if (!yearly) throw new CallableError("FAILED_PRECONDITION", `Plan not available: ${plan} (yearly)`);
      console.log(`[billing] uid=${uid} switching ${plan} from monthly to yearly in the portal`);
      return { url: await intervalSwitchUrl(stripe, customerId, current, yearly, returnBase, plan), switchInterval: true };
    }
    if (covered) {
      try {
        // Write ENTITLEMENTS now, so the token the site asks for next carries access even if the
        // webhook hasn't run yet
        await syncCustomerEntitlements(stripe, uid, customerId);
      } catch (err) {
        console.error(`[billing] Entitlement sync failed for uid=${uid}:`, err.message);
      }
      console.log(`[billing] uid=${uid} already has ${plan} (${covered.by}); no checkout`);
      // Back to the site as if checkout had finished: every site refreshes its token on
      // ?checkout=success, so access shows up. owned=1 tells it apart from a real sale.
      return { url: `${returnBase}/?checkout=success&owned=1`, alreadyOwned: true };
    }
    const proElsewhere = history.elsewhere.has("all-access");
    if (proElsewhere || history.elsewhere.has(plan)) {
      // It runs on this person's other sign-in. Selling here would charge them a second time.
      console.log(`[billing] uid=${uid} has ${proElsewhere ? "Pro" : plan} on another sign-in with the same email; no checkout`);
      throw new CallableError(
        "FAILED_PRECONDITION",
        `${proElsewhere ? "Pro is" : "This subscription is"} already on for this email under your other sign-in. Sign out, then sign in the other way, for example with Google.`
      );
    }
  }

  if (BUNDLES[plan]) throw new CallableError("FAILED_PRECONDITION", "The Developer Path bundle is no longer sold");
  if (plan === "all-access" && interval !== "year") throw new CallableError("INVALID_ARGUMENT", "Pro is yearly only");
  if (!INTERVALS.includes(interval)) throw new CallableError("INVALID_ARGUMENT", "Choose monthly or yearly");
  const priceId = PRICES[plan][interval];
  if (!priceId) throw new CallableError("FAILED_PRECONDITION", `Plan not available: ${plan} (${interval})`);

  // Pro includes every product, but their own subscriptions keep billing until cancelled in Manage
  // billing. Nothing cancels them for the buyer (a cancelled Pro trial would take the products with
  // it), so Checkout and the page they return to both tell them.
  const overlap =
    plan === "all-access" && Boolean(history?.own.some((s) => s.plan !== "all-access" && ACTIVE_STATUSES.includes(s.status)));
  if (overlap) console.log(`[billing] uid=${uid} is buying Pro while subscribed to single products`);

  if (!customerId) {
    const customer = await stripe.customers.create({
      email: user.email || undefined,
      metadata: { firebaseUID: uid },
    });
    customerId = customer.id;
    await saveCustomerId(uid, customerId);
  }

  // Always a subscription (derived from the plan, not a Stripe price lookup, so the restricted
  // API key needs no Prices read permission). Only Pro gets the free trial.
  const trial = plan === "all-access" && history !== null && !history.hadPro;
  const metadata = { firebaseUID: uid, plan, interval };
  const params = {
    mode: "subscription",
    customer: customerId,
    line_items: [{ price: priceId, quantity: 1 }],
    // Card up front, even when a coupon or the trial makes today $0
    payment_method_collection: "always",
    subscription_data: {
      metadata,
      ...(trial && {
        trial_period_days: PRO_TRIAL_DAYS,
        trial_settings: { end_behavior: { missing_payment_method: "cancel" } },
      }),
    },
    metadata,
    allow_promotion_codes: true,
    success_url: `${returnBase}/?checkout=success${overlap ? "&overlap=1" : ""}`,
    cancel_url: `${returnBase}/?checkout=cancelled`,
    ...(overlap && { custom_text: { submit: { message: OVERLAP_NOTICE } } }),
  };
  // Stripe allows a discount or promotion codes, not both
  const promo = promotionFor(plan);
  if (promo) {
    try {
      const { allow_promotion_codes: _codes, ...withoutCodes } = params;
      const session = await createTaxedCheckout(
        stripe,
        { ...withoutCodes, discounts: [{ coupon: promo.coupon }], metadata: { ...params.metadata, promotion: promo.name } },
        uid
      );
      return { url: session.url };
    } catch (err) {
      // An expired or mistyped coupon must never block a sale: charge full price
      console.error(`[billing] ${promo.coupon} not applied for ${plan}:`, err.message);
    }
  }
  const session = await createTaxedCheckout(stripe, params, uid);
  return { url: session.url };
}

// ---------------------------------------------------------------------------
// proTrialStatus — () -> { trialAvailable: true | false | null }
// What the Pro card may promise a signed-in person: the free trial only if checkout would give it,
// by the same rule (buyerHistory: nobody behind this account or email has had Pro). null when the
// lookup fails; checkout gives no trial then either, so the card shouldn't promise one.
// ---------------------------------------------------------------------------
async function proTrialStatus(data, user, stripe) {
  if (!user) throw new CallableError("UNAUTHENTICATED", "Sign in first");
  try {
    const customerId = await getCustomerId(user.uid);
    const history = await buyerHistory(stripe, user.uid, customerId, user.email);
    return { trialAvailable: !history.hadPro };
  } catch (err) {
    console.error(`[billing] Trial status lookup failed for uid=${user.uid}:`, err.message);
    return { trialAvailable: null };
  }
}

// ---------------------------------------------------------------------------
// billingStatus — () -> { hasBillingAccount: true | false }
// Whether the billing portal can open for this account: it needs a Stripe customer, which checkout
// creates. Pro given by hand (ENTITLEMENTS written without checkout) has none, so the sites show a
// plain line instead of a "Manage" button that can only fail. Reads the table only, no Stripe call.
// ---------------------------------------------------------------------------
async function billingStatus(data, user) {
  if (!user) throw new CallableError("UNAUTHENTICATED", "Sign in first");
  return { hasBillingAccount: Boolean(await getCustomerId(user.uid)) };
}

// ---------------------------------------------------------------------------
// Access-code passes (December 2026): a code typed on the hub gives free Pro until a fixed date.
// Table only: no Stripe customer, subscription or invoice is ever made, so nothing can bill, and
// the Stripe sync above (which rewrites ENTITLEMENTS only) can never erase or extend a pass.
// The owner makes codes with scripts/access-codes.mjs. Rows:
//   CODE#<CODE> / META              { campaign, label, max, used, redeemFrom, redeemUntil, expiresAt, active }
//   CODE#<CODE> / REDEEM#<uid>      { email, label, code, contactOk, redeemedAt }   (the owner's report)
//   USER#<uid>  / GRANT#<campaign>  { code, label, expiresAt, redeemedAt }          (read by the pre-token Lambda)
//   CAMPAIGN#<campaign> / LOCK#<sha256 of the email>   one pass per person, kept after account deletion
//   USER#<uid>  / CODETRIES#<day>   { count }   wrong tries today
// See docs/holiday-pass.md.
// ---------------------------------------------------------------------------
const PASS_CAMPAIGN = "DEC2026";
// No pass counts after this instant, whatever a row says: a mistyped year on a code row (2028 for
// 2027) must not hand out Pro. A copy lives in the pre-token Lambda (uploaded on its own);
// test/pre-token.test.js keeps the two in step.
const PASS_CEILING = Date.parse("2027-01-08T08:00:00Z");
const MAX_WRONG_TRIES = 10; // per account per UTC day
// The hub matches on these exact strings: change them there too.
const REDEEM_MESSAGES = {
  invalid: "That code is not valid or is no longer available.",
  hasAccess: "This account already has full access.",
  tooMany: "Too many tries. Try again tomorrow.",
};
// Second, instant stop beside the owner script: ACCESS_PASSES=off on this Lambda refuses new
// redemptions and lifts the checkout guard (set the same on the pre-token Lambda to end the access).
const passesOff = () => process.env.ACCESS_PASSES === "off";

/** When a pass row really ends, in ms: its own date capped by the ceiling. 0 for a missing or unreadable date. */
const passEndsAt = (row) => {
  const end = Date.parse(row?.expiresAt);
  return Number.isFinite(end) ? Math.min(end, PASS_CEILING) : 0;
};

/** This account's pass while it still runs, as { expiresAt, code, label }, else null. */
async function livePass(uid, now = Date.now()) {
  if (passesOff()) return null;
  const grant = (
    await ddb.send(
      // Strongly consistent: checkout can be asked a moment after the redeem wrote the row
      new GetCommand({ TableName: TABLE_NAME, Key: { PK: `USER#${uid}`, SK: `GRANT#${PASS_CAMPAIGN}` }, ConsistentRead: true })
    )
  ).Item;
  const end = passEndsAt(grant);
  return end > now ? { expiresAt: new Date(end).toISOString(), code: grant.code, label: grant.label } : null;
}

// The one-per-person lock is keyed on a hash of the email, not the email: it has to outlive a
// deleted account (or delete, sign up again and redeem again would take a second seat), and nothing
// personal may outlive one.
const emailLockKey = (email) => ({
  PK: `CAMPAIGN#${PASS_CAMPAIGN}`,
  SK: `LOCK#${createHash("sha256").update(String(email).trim().toLowerCase()).digest("hex")}`,
});

const triesKey = (uid, now) => ({ PK: `USER#${uid}`, SK: `CODETRIES#${new Date(now).toISOString().slice(0, 10)}` });

/**
 * Counts one wrong try, then refuses with the one message every bad code gets (unknown, switched
 * off, not started, ended, full): a guess learns nothing from the answer. The real reason goes to
 * the log only.
 */
async function refuseCode(uid, now, reason) {
  console.warn(`[redeem] uid=${uid} refused: ${reason}`);
  try {
    await ddb.send(
      new UpdateCommand({
        TableName: TABLE_NAME,
        Key: triesKey(uid, now),
        UpdateExpression: "ADD #count :one",
        ExpressionAttributeNames: { "#count": "count" },
        ExpressionAttributeValues: { ":one": 1 },
      })
    );
  } catch (err) {
    console.error(`[redeem] Could not count a wrong try for uid=${uid}:`, err.message);
  }
  throw new CallableError("FAILED_PRECONDITION", REDEEM_MESSAGES.invalid);
}

// ---------------------------------------------------------------------------
// redeemAccessCode — { code, contactOk } -> { ok: true, expiresAt, alreadyRedeemed?: true }
// ---------------------------------------------------------------------------
async function redeemAccessCode(data, user, _stripe, now = Date.now()) {
  if (!user) throw new CallableError("UNAUTHENTICATED", "Sign in first");
  const uid = user.uid;

  // Already holding this month's pass: the same answer again, and no second seat. Asked first so a
  // double click, or the same code typed on a second device, never counts as a wrong try.
  const held = await livePass(uid, now);
  if (held) return { ok: true, expiresAt: held.expiresAt, alreadyRedeemed: true };

  // A paying member or a free-year holder would only waste a seat. Table read only, no Stripe call.
  const ent = await getItem(`USER#${uid}`, "ENTITLEMENTS");
  const owned = new Set(Array.isArray(ent?.certs) ? ent.certs : []);
  if (ent?.allAccess || PRODUCTS.every((p) => owned.has(p))) throw new CallableError("FAILED_PRECONDITION", REDEEM_MESSAGES.hasAccess);

  // Codes carry a random tail, but nothing else stops one account from guessing all day
  const tries = (await ddb.send(new GetCommand({ TableName: TABLE_NAME, Key: triesKey(uid, now), ConsistentRead: true }))).Item;
  if ((tries?.count || 0) >= MAX_WRONG_TRIES) throw new CallableError("RESOURCE_EXHAUSTED", REDEEM_MESSAGES.tooMany);

  // One per person rests on the email: the lock is its hash. A signed-in person can change their
  // own email attribute to any made-up string, and each one would open a new lock (and put an
  // address nobody proved they own in the owner's report). So only a proven address redeems.
  // Same message as a bad code; not counted as a wrong try, because no code was guessed.
  const email = user.emailVerified === true ? String(user.email || "").trim().toLowerCase() : "";
  if (!email) {
    console.warn(`[redeem] uid=${uid} refused: ${user.email ? "the email is not verified" : "no email on the sign-in"}`);
    throw new CallableError("FAILED_PRECONDITION", REDEEM_MESSAGES.invalid);
  }

  if (passesOff()) return refuseCode(uid, now, "passes are switched off (ACCESS_PASSES=off)");
  // Compared upper-cased and trimmed, so "holiday-fam-7kq2 " typed on a phone still works
  const code = typeof data?.code === "string" ? data.code.trim().toUpperCase() : "";
  if (!/^[A-Z0-9][A-Z0-9-]{3,39}$/.test(code)) return refuseCode(uid, now, "not shaped like a code");

  const meta = await getItem(`CODE#${code}`, "META");
  // The end date and the group label come from the code row only, never from the request
  const end = passEndsAt(meta);
  const from = Date.parse(meta?.redeemFrom);
  const until = Date.parse(meta?.redeemUntil);
  const why = !meta
    ? "unknown code"
    : meta.campaign !== PASS_CAMPAIGN
      ? `code of another campaign (${meta.campaign})`
      : meta.active !== true
        ? "code is switched off"
        : !(now >= from)
          ? "not started (or no readable redeemFrom)"
          : !(now < until)
            ? "redeeming has ended (or no readable redeemUntil)"
            : !(end > now)
              ? "access has ended (or no readable expiresAt)"
              : !(Number(meta.used) < Number(meta.max))
                ? "code is full"
                : null;
  if (why) return refuseCode(uid, now, `${code}: ${why}`);

  const redeemedAt = new Date(now).toISOString();
  const expiresAt = new Date(end).toISOString();
  const label = meta.label || "";
  const notThere = "attribute_not_exists(PK)";
  // One all-or-nothing write, so the seat count, the one-per-account rule and the one-per-person
  // lock can never disagree, and two people clicking at once cannot both take the last seat.
  // The order matters below: a refusal is read by position.
  const transaction = new TransactWriteCommand({
    TransactItems: [
      {
        Put: {
          TableName: TABLE_NAME,
          Item: { PK: `USER#${uid}`, SK: `GRANT#${PASS_CAMPAIGN}`, code, label, expiresAt, redeemedAt },
          ConditionExpression: notThere,
        },
      },
      {
        Update: {
          TableName: TABLE_NAME,
          Key: { PK: `CODE#${code}`, SK: "META" },
          UpdateExpression: "SET #used = #used + :one",
          // Checked again inside the write: the read above can be a moment old
          ConditionExpression: "#active = :yes AND #used < #max",
          ExpressionAttributeNames: { "#used": "used", "#max": "max", "#active": "active" },
          ExpressionAttributeValues: { ":one": 1, ":yes": true },
        },
      },
      {
        Put: {
          TableName: TABLE_NAME,
          // The verified email is copied here from the sign-in token: a PROFILE row only exists after the
          // first visit to a game or course, and the owner's report must not depend on one
          Item: { PK: `CODE#${code}`, SK: `REDEEM#${uid}`, email, label, code, contactOk: data?.contactOk === true, redeemedAt },
          ConditionExpression: notThere,
        },
      },
      {
        Put: {
          TableName: TABLE_NAME,
          Item: { ...emailLockKey(email), redeemedAt },
          ConditionExpression: notThere,
        },
      },
    ],
  });

  for (let attempt = 1; ; attempt += 1) {
    try {
      await ddb.send(transaction);
      break;
    } catch (err) {
      if (err.name !== "TransactionCanceledException") throw err;
      const failed = (err.CancellationReasons || []).map((r) => r?.Code === "ConditionalCheckFailed");
      if (failed[0] || failed[2]) {
        // The account got its pass a moment ago (a double click, two tabs): nothing was written
        // this time, so the seat was counted once. Answer as the first click did.
        const again = await livePass(uid, now);
        if (again) return { ok: true, expiresAt: again.expiresAt, alreadyRedeemed: true };
        return refuseCode(uid, now, `${code}: this account's pass for ${PASS_CAMPAIGN} is over`);
      }
      if (failed[3]) return refuseCode(uid, now, `${code}: this email already used its ${PASS_CAMPAIGN} pass on an account since deleted`);
      if (failed[1]) return refuseCode(uid, now, `${code}: the last seat went, or the code was switched off, a moment ago`);
      // No condition failed: two redeems of one code collided (TransactionConflict). Nothing was written; go again.
      if (attempt >= 3) throw err;
    }
  }
  console.log(`[redeem] uid=${uid} redeemed ${code} (${label}); Pro until ${expiresAt}`);
  return { ok: true, expiresAt };
}

// ---------------------------------------------------------------------------
// createPortalSession — ({ returnUrl? }) -> { url }
// ---------------------------------------------------------------------------
// Shown to the member as is, so it says what is true in plain words, not "try again"
const NO_BILLING_MESSAGE = "This account has no billing to manage: nothing on it was bought through Stripe, so there are no payments, invoices or card on file.";

async function createPortalSession(data, user, stripe) {
  if (!user) throw new CallableError("UNAUTHENTICATED", "Sign in first");
  const customerId = await getCustomerId(user.uid);
  if (!customerId) throw new CallableError("FAILED_PRECONDITION", NO_BILLING_MESSAGE);
  try {
    const session = await stripe.billingPortal.sessions.create({ customer: customerId, return_url: returnBaseFor(data?.returnUrl) });
    return { url: session.url };
  } catch (err) {
    // A customer saved while Stripe was in test mode, or deleted since: the live key can't see it,
    // so there is no billing here either (checkout replaces such a customer on the next purchase)
    if (err.code === "resource_missing" && err.param === "customer") {
      console.warn(`[billing] Portal: Stripe has no customer ${customerId} for uid=${user.uid}`);
      throw new CallableError("FAILED_PRECONDITION", NO_BILLING_MESSAGE);
    }
    throw err;
  }
}

// ---------------------------------------------------------------------------
// stripeWebhook — signature-verified Stripe events -> entitlement sync.
// Events: checkout.session.completed, customer.subscription.created/.updated/.deleted
// (created covers subscriptions made outside Checkout: grant scripts, the Dashboard)
// ---------------------------------------------------------------------------
async function handleStripeEvent(stripe, stripeEvent) {
  switch (stripeEvent.type) {
    case "checkout.session.completed": {
      const session = stripeEvent.data.object;
      if (session.mode === "subscription" && session.customer) {
        const uid =
          session.metadata?.firebaseUID || (await uidForSubscription({ metadata: {}, customer: session.customer }));
        if (uid) await syncCustomerEntitlements(stripe, uid, session.customer);
        else console.error("[billing] No UID for checkout session", session.id);
      } else if (
        session.mode === "payment" &&
        // A 100%-off promotion code completes with "no_payment_required"
        ["paid", "no_payment_required"].includes(session.payment_status)
      ) {
        // Legacy one-time purchase (nothing new is sold this way, but a session opened before
        // the switch to subscriptions can still complete): record it for good, keyed by plan so
        // webhook retries stay idempotent, then resync claims.
        const uid = session.metadata?.firebaseUID;
        const plan = session.metadata?.plan;
        if (uid && plan) {
          await recordPurchase(uid, plan, session);
          await syncCustomerEntitlements(stripe, uid, session.customer);
        } else {
          console.error("[billing] Paid session missing uid/plan metadata", session.id);
        }
      }
      break;
    }
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      const subscription = stripeEvent.data.object;
      const uid = await uidForSubscription(subscription);
      if (uid) await syncCustomerEntitlements(stripe, uid, subscription.customer);
      else console.error("[billing] No UID for subscription", subscription.id);
      break;
    }
    default:
      break;
  }
}

async function stripeWebhook(event) {
  const { stripe, webhookSecret } = await init();
  let stripeEvent;
  try {
    stripeEvent = stripe.webhooks.constructEvent(
      rawBody(event),
      event.headers?.["stripe-signature"] || event.headers?.["Stripe-Signature"],
      webhookSecret
    );
  } catch (err) {
    console.error("[billing] Webhook signature verification failed:", err.message);
    return { statusCode: 400, body: "Invalid signature" };
  }

  try {
    await handleStripeEvent(stripe, stripeEvent);
    return { statusCode: 200, body: "ok" };
  } catch (err) {
    console.error("[billing] Webhook handler error:", err);
    return { statusCode: 500, body: "Handler error" }; // 500 so Stripe retries
  }
}

// ---------------------------------------------------------------------------
// Router (API Gateway HTTP API, payload format 2.0)
// ---------------------------------------------------------------------------
const CALLABLES = { createCheckoutSession, createPortalSession, proTrialStatus, billingStatus, redeemAccessCode };

// For aws-backend/test only: lets the tests run checkout and the webhook against a fake Stripe and table.
exports._test = {
  createCheckoutSession,
  createPortalSession,
  proTrialStatus,
  billingStatus,
  redeemAccessCode,
  livePass,
  emailLockKey,
  PASS_CAMPAIGN,
  PASS_CEILING,
  MAX_WRONG_TRIES,
  REDEEM_MESSAGES,
  handleStripeEvent,
  syncCustomerEntitlements,
  planForPrice,
  PRICES,
  PRODUCT_ENV,
  PROMOTIONS,
  CHECKOUT_TAX,
  resetSwitchConfiguration: () => {
    switchConfigPromise = null;
  },
};

exports.handler = async (event) => {
  const path = event.rawPath || "";
  if (path === "/stripe/webhook") return stripeWebhook(event);

  const name = event.pathParameters?.name;
  const fn = CALLABLES[name];
  if (!fn) return json(404, { error: { status: "NOT_FOUND", message: "Unknown function" } });

  let user = null;
  try {
    const { stripe } = await init();
    let payload;
    try {
      payload = JSON.parse(rawBody(event).toString("utf8") || "{}");
    } catch {
      throw new CallableError("INVALID_ARGUMENT", "Request body must be JSON");
    }
    user = await authFromHeader(event);
    const result = await fn(payload.data, user, stripe);
    return json(200, { result });
  } catch (err) {
    if (err instanceof CallableError) {
      // An expected refusal, not a crash, but still one line in CloudWatch: without it a member's
      // failed click leaves no trace (2026-11-28, the portal for Pro given by hand)
      console.warn(`[${name}] ${err.status} uid=${user?.uid || "none"}: ${err.message}`);
      return json(HTTP_FOR_STATUS[err.status] || 500, { error: { status: err.status, message: err.message } });
    }
    console.error(`[${name}] error:`, err);
    return json(500, { error: { status: "INTERNAL", message: "Internal error" } });
  }
};
