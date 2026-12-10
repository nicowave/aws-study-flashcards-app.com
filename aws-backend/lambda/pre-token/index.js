// Cognito pre-token-generation trigger. Runs on every sign-in and token refresh.
//
// 1. Resolves the app user ID ("uid"). Accounts copied from Firebase keep their
//    Firebase uid, so progress and purchases carry over. The copy script writes
//    the links: GOOGLE#<Google account ID> for Google sign-ins (Firebase stored
//    no email for those) and EMAIL#<email> for password accounts. Otherwise the
//    first verified sign-in with an email claims it for its own sub, so a Google
//    sign-in and a password account with the same email share data.
// 2. Adds the entitlement claims the apps read, same names as the old Firebase
//    custom claims: plan ('pro' = all-access) and certs ('cert-a,cert-b').
//    Pro unlocks every product, so for Pro members certs lists all of them;
//    ENTITLEMENTS.certs in DynamoDB keeps meaning "owned one by one".
//    A free access-code pass (a GRANT#<campaign> row, see docs/holiday-pass.md) gives the same
//    Pro claims until its end date, plus pass / passEnds so a page can tell a pass from paid Pro.
const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, GetCommand, PutCommand, QueryCommand } = require('@aws-sdk/lib-dynamodb');

const TABLE_NAME = process.env.TABLE_NAME;
const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));

// Everything Pro unlocks: PRO_COVERS minus "all-access" in ../callables/coverage.js. A copy,
// because this Lambda is uploaded on its own; test/pre-token.test.js keeps the two in step.
const ALL_PRODUCTS = [
  'cloud-practitioner',
  'ai-practitioner',
  'solutions-architect-associate',
  'developer-associate',
  'bash-for-aws',
  'python-for-aws',
  'javascript-for-aws',
  'typescript-for-aws',
  'tech-spanish',
  'react-for-aws',
  'understanding-gis',
  'data-analytics-basics',
  'tech-basics',
];

// Access-code passes: campaign -> the instant after which none of its passes count, whatever a
// row says. A mistyped year on a code row (2028 for 2027) or a hand-edited row must not hand out
// Pro, and a GRANT# row of a campaign not listed here counts for nothing. Same instant as
// PASS_CEILING in ../callables/index.js; test/pre-token.test.js keeps the two in step.
const PASS_CEILINGS = { DEC2026: Date.parse('2027-01-08T08:00:00Z') };
// Tests pin the time here, so date logic can't turn CI red when December starts or ends.
const clock = { now: () => Date.now() };

/**
 * The pass that still runs among an account's GRANT# rows, as { campaign, endsAt (ms) }, or null.
 * A missing or unreadable end date counts as ended. HOLIDAY_PASS=off on this Lambda switches every
 * pass off at once (when setting it by hand, keep TABLE_NAME: the CLI replaces the whole set).
 */
function livePass(grants, now) {
  if (process.env.HOLIDAY_PASS === 'off') return null;
  let best = null;
  for (const grant of grants) {
    const campaign = String(grant.SK).slice('GRANT#'.length);
    const ceiling = Object.hasOwn(PASS_CEILINGS, campaign) ? PASS_CEILINGS[campaign] : 0;
    const end = Date.parse(grant.expiresAt);
    if (!ceiling || !Number.isFinite(end)) continue;
    const endsAt = Math.min(end, ceiling);
    if (endsAt > now && (!best || endsAt > best.endsAt)) best = { campaign, endsAt };
  }
  return best;
}

// Google's permanent account ID, from the federated identity (or the
// "google_<id>" username Cognito gives federated users).
const googleIdOf = (event) => {
  try {
    const identities = JSON.parse(event.request?.userAttributes?.identities || '[]');
    const google = identities.find((i) => i.providerName === 'Google');
    if (google?.userId) return String(google.userId);
  } catch {
    // fall through to the username
  }
  return (event.userName || '').match(/^google_(.+)$/i)?.[1] || null;
};

async function resolveUid(event) {
  const attrs = event.request?.userAttributes || {};
  const sub = attrs.sub;
  const googleId = googleIdOf(event);
  if (googleId) {
    const link = await ddb.send(new GetCommand({ TableName: TABLE_NAME, Key: { PK: `GOOGLE#${googleId}`, SK: 'UID' } }));
    if (link.Item?.uid) return link.Item.uid;
  }

  const email = (attrs.email || '').trim().toLowerCase();
  // Google only signs in people who own the address.
  const verified = attrs.email_verified === 'true' || !!googleId;
  if (!email || !verified) return sub;

  const key = { PK: `EMAIL#${email}`, SK: 'UID' };
  const existing = await ddb.send(new GetCommand({ TableName: TABLE_NAME, Key: key }));
  if (existing.Item?.uid) return existing.Item.uid;

  try {
    await ddb.send(
      new PutCommand({
        TableName: TABLE_NAME,
        Item: { ...key, uid: sub, source: 'cognito', createdAt: new Date().toISOString() },
        ConditionExpression: 'attribute_not_exists(PK)',
      })
    );
    return sub;
  } catch (err) {
    if (err.name !== 'ConditionalCheckFailedException') throw err;
    // Another sign-in claimed the email at the same moment; use its uid.
    const winner = await ddb.send(new GetCommand({ TableName: TABLE_NAME, Key: key, ConsistentRead: true }));
    return winner.Item?.uid || sub;
  }
}

exports.handler = async (event) => {
  const sub = event.request?.userAttributes?.sub;
  let uid = sub;
  const claims = {};

  try {
    uid = await resolveUid(event);
    // One read for both kinds of access. Sort keys between 'ENTITLEMENTS' and 'GRANT#\uffff' are
    // the ENTITLEMENTS row and the GRANT#<campaign> rows only: BILLING and CODETRIES# sort before,
    // PROFILE, PROGRESS# and PURCHASE# after. A new row kind starting with F, or with "ENTITLEMENTS"
    // or "GRANT#", would join this read; the two filters below ignore anything else.
    // Strongly consistent, because the hub asks for a new token right after a code is redeemed and
    // must find the row written a moment before.
    const rows = await ddb.send(
      new QueryCommand({
        TableName: TABLE_NAME,
        KeyConditionExpression: 'PK = :pk AND SK BETWEEN :from AND :to',
        ExpressionAttributeValues: { ':pk': `USER#${uid}`, ':from': 'ENTITLEMENTS', ':to': 'GRANT#\uffff' },
        ConsistentRead: true,
      })
    );
    const items = rows.Items || [];
    const ent = items.find((i) => i.SK === 'ENTITLEMENTS');
    let certs = Array.isArray(ent?.certs) ? ent.certs : [];
    let pro = Boolean(ent?.allAccess);
    if (!pro) {
      // A pass only ever adds access. Its own try: a bad pass row must not cost anyone the
      // claims for what they paid for (certs above).
      try {
        const pass = livePass(items.filter((i) => String(i.SK).startsWith('GRANT#')), clock.now());
        if (pass) {
          pro = true;
          claims.pass = pass.campaign;
          claims.passEnds = new Date(pass.endsAt).toISOString();
        }
      } catch (err) {
        console.error('[pre-token] Pass check failed:', err);
      }
    }
    if (pro) {
      claims.plan = 'pro';
      certs = [...new Set([...certs, ...ALL_PRODUCTS])];
    }
    if (certs.length) claims.certs = certs.join(',');
  } catch (err) {
    // Fail open (no paid claims) rather than blocking sign-in
    console.error('[pre-token] Lookup failed:', err);
  }

  claims.uid = uid;
  event.response = { claimsOverrideDetails: { claimsToAddOrOverride: claims } };
  return event;
};

// For aws-backend/test only
exports._test = { ALL_PRODUCTS, PASS_CEILINGS, clock };
