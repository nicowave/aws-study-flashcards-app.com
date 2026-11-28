// Billing service — thin client over the Stripe payment functions (AWS Lambda).
// Enabled via VITE_BILLING_ENABLED=true once Stripe products/prices exist
// (see docs/stripe-setup.md). Entitlements are read from the sign-in token's
// claims, which the server sets from Stripe webhooks — never from
// client-writable state.
import { getTokens, decodeJwt, callFunction, apiFetch } from './awsAuth';
import { onThisName } from '../config/auth.config';
import { INTERVALS, PRO_TRIAL_DAYS } from '../data/prices';

export const BILLING_ENABLED = import.meta.env.VITE_BILLING_ENABLED === 'true';

// Free trial for first-time Pro members; checkout decides who qualifies. Defined with the prices in
// src/data/prices.js; keep it in step with PRO_TRIAL_DAYS in aws-backend/lambda/callables/index.js.
export { PRO_TRIAL_DAYS };

/**
 * Returns the signed-in user's plan from ID token claims ('pro' or null).
 * Pass { forceRefresh: true } right after checkout returns to pick up
 * freshly-set claims.
 */
export const getPlan = async ({ forceRefresh = false } = {}) => {
  try {
    const tokens = await getTokens({ forceRefresh });
    if (!tokens) return null;
    return decodeJwt(tokens.idToken).plan || null;
  } catch (err) {
    console.warn('[billing] Failed to read plan claim:', err.message);
    return null;
  }
};

/**
 * The signed-in user's plan and unlocked products from ID token claims (set by the pre-token Lambda):
 * { plan: 'pro' | null, certs: ['developer-associate', 'bash-for-aws', ...] }, or null when the
 * token can't be read. certs mixes subscriptions and earlier one-time purchases, and for Pro it lists
 * every product; getBillingSummary() tells them apart.
 */
export const getEntitlements = async ({ forceRefresh = false } = {}) => {
  try {
    const tokens = await getTokens({ forceRefresh });
    if (!tokens) return null;
    const claims = decodeJwt(tokens.idToken);
    const certs = typeof claims.certs === 'string' ? claims.certs.split(',').map((c) => c.trim()).filter(Boolean) : [];
    const passEnds = passEndsOf(claims);
    // Only a pass holder gets the extra field, so everyone else's answer is what it always was
    return { plan: claims.plan || null, certs, ...(passEnds ? { passEnds } : {}) };
  } catch (err) {
    console.warn('[billing] Failed to read entitlements:', err.message);
    return null;
  }
};

/**
 * The end of a free pass (ISO string) when Pro on this token comes from one, else null. The
 * pre-token Lambda adds pass / passEnds only when Pro was not paid for or given for good, so a
 * page can say "free pass until ..." instead of showing a pass holder as a paying member.
 */
const passEndsOf = (claims) =>
  claims?.plan === 'pro' && claims.pass && typeof claims.passEnds === 'string' && !Number.isNaN(Date.parse(claims.passEnds))
    ? claims.passEnds
    : null;

/** The signed-in account's free pass end (ISO string), or null: no pass, signed out, or unreadable. */
export const getPassEnds = async () => {
  try {
    const tokens = await getTokens();
    return tokens ? passEndsOf(decodeJwt(tokens.idToken)) : null;
  } catch (err) {
    console.warn('[billing] Failed to read the pass claim:', err.message);
    return null;
  }
};

// Subscription statuses that still give access (same as ACTIVE_STATUSES in the backend)
const LIVE_STATUSES = new Set(['active', 'trialing', 'past_due']);

/**
 * What Settings → Plan & Billing shows: the token's { plan, certs } plus, from GET /v1/me, the
 * products owned one by one (ENTITLEMENTS.certs, without Pro's expansion) and the live
 * subscriptions ({ plan, interval, status, cancelAtPeriodEnd, currentPeriodEnd }).
 * owned / subscriptions are null when the API doesn't say, so the page never guesses which
 * unlock is a subscription and which is a lifetime purchase. A free pass holder also gets passEnds.
 * null when signed out.
 */
export const getBillingSummary = async ({ forceRefresh = false } = {}) => {
  const ent = await getEntitlements({ forceRefresh });
  if (!ent) return null;
  let owned = null;
  let subscriptions = null;
  try {
    const e = (await apiFetch('/v1/me'))?.entitlements;
    if (Array.isArray(e?.certs)) owned = e.certs;
    if (Array.isArray(e?.active)) {
      subscriptions = e.active
        .filter((s) => s && s.plan && LIVE_STATUSES.has(s.status))
        .map(({ plan, interval, status, cancelAtPeriodEnd, currentPeriodEnd }) => ({
          plan,
          interval: INTERVALS.includes(interval) ? interval : null,
          status,
          cancelAtPeriodEnd: !!cancelAtPeriodEnd,
          currentPeriodEnd: currentPeriodEnd || null,
        }));
    }
  } catch (err) {
    console.warn('[billing] Subscription lookup failed:', err.message);
  }
  return { ...ent, owned, subscriptions };
};

/**
 * Starts Stripe Checkout for a plan, billed monthly or yearly ('month' | 'year'), and redirects the
 * browser. Pro (all-access) is yearly only. The server may instead answer with the page that
 * switches an active monthly subscription to yearly, or with "already owned"; either way it is a
 * URL to open.
 */
export const startCheckout = async (plan = 'all-access', interval = 'year') => {
  if (!INTERVALS.includes(interval)) throw new Error(`Unknown billing interval: ${interval}`);
  // Come back to the name the buyer paid on; the server accepts only listed Study Hub addresses.
  const { data } = await callFunction('createCheckoutSession', { plan, interval, returnUrl: window.location.origin });
  if (data?.url) {
    window.location.assign(data.url);
  } else {
    throw new Error('No checkout URL returned');
  }
};

/**
 * Whether checkout would give this signed-in person the free Pro trial: true, false, or null when
 * unknown. The server uses the same rule as checkout (nobody behind this account or email has had
 * Pro), so the Pro card never promises a trial the person won't get.
 */
export const getProTrialStatus = async () => {
  try {
    const { data } = await callFunction('proTrialStatus', {});
    return typeof data?.trialAvailable === 'boolean' ? data.trialAvailable : null;
  } catch (err) {
    console.warn('[billing] Trial status lookup failed:', err.message);
    return null;
  }
};

/**
 * Whether the billing portal can open for this account: true, false, or null when unknown. False
 * means no Stripe customer (Pro given by hand, never bought), so there is nothing to manage and
 * the page shows a plain line instead of a button that can only fail. Unknown keeps the button.
 */
export const getBillingAccountStatus = async () => {
  try {
    const { data } = await callFunction('billingStatus', {});
    return typeof data?.hasBillingAccount === 'boolean' ? data.hasBillingAccount : null;
  } catch (err) {
    // Includes a backend that predates billingStatus (NOT_FOUND): keep the button, as before
    console.warn('[billing] Billing status lookup failed:', err.message);
    return null;
  }
};

/**
 * What to show when the portal will not open: the server's own reason when it refused on purpose
 * (no billing to manage, an expired sign-in), else the fallback (offline, or a crash on our side).
 */
export const portalErrorMessage = (err, fallback) =>
  err?.code && err.code !== 'INTERNAL' && err.message ? err.message : fallback;

/** Opens the Stripe customer portal (manage / cancel / invoices). */
export const openBillingPortal = async () => {
  // Come back to the hub on the name the member opened (on the old name that is the old hub, as
  // before). The server accepts only listed Study Hub addresses and otherwise uses its own default.
  const { data } = await callFunction('createPortalSession', { returnUrl: onThisName('https://levelupstudyhub.com') });
  if (data?.url) {
    window.location.assign(data.url);
  } else {
    throw new Error('No portal URL returned');
  }
};

// --- Free pass codes (the December 2026 test pass) ---------------------------------------------
// The server's refusals, word for word (redeemAccessCode in aws-backend/lambda/callables). Only
// these reach the page; anything else gets our own plain line, never a raw error.
export const CODE_REFUSALS = [
  'That code is not valid or is no longer available.',
  'This account already has full access.',
  'Too many tries. Try again tomorrow.',
];

/** The line to show when a code is refused or the call fails. */
export const redeemErrorMessage = (err) => {
  if (CODE_REFUSALS.includes(err?.message)) return err.message;
  // The sign-in ran out while the page was open: say what to do, not "try again"
  if (err?.code === 'UNAUTHENTICATED') return 'Your sign-in has expired. Sign in again, then enter your code.';
  return 'Could not check the code. Please try again.';
};

/**
 * A pass's end in plain words, in the reader's own time zone. An end that falls exactly on their
 * midnight reads "the end of December 31, 2026" (not "January 1 at 12:00 AM", which people read as
 * a whole extra day); any other time reads "January 1, 2027 at 5:00 AM your time". '' when the
 * date can't be read. timeZone is for tests; the browser's zone otherwise.
 */
export const passEndWords = (iso, { timeZone } = {}) => {
  const end = new Date(iso);
  if (!iso || Number.isNaN(end.getTime())) return '';
  const day = (d) => new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: 'long', day: 'numeric' }).format(d);
  const clock = new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', minute: '2-digit', hourCycle: 'h23' }).formatToParts(end);
  const part = (type) => Number(clock.find((p) => p.type === type)?.value);
  if (part('hour') === 0 && part('minute') === 0) return `the end of ${day(new Date(end.getTime() - 1))}`;
  const time = new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', minute: '2-digit' }).format(end);
  return `${day(end)} at ${time} your time`;
};

/**
 * Redeems a free pass code for the signed-in account: { expiresAt, alreadyRedeemed, plan }.
 * The server compares codes upper-cased and trimmed; we send it that way too. Afterwards the
 * sign-in token is rebuilt (the same refresh the return from checkout uses), because the old token
 * says "no Pro" for up to an hour; plan is what the new token says ('pro' once the pass is in it,
 * null when the refresh failed). Throws on a refusal: show redeemErrorMessage(err).
 */
export const redeemAccessCode = async (code, contactOk = false) => {
  const { data } = await callFunction('redeemAccessCode', {
    code: String(code ?? '').trim().toUpperCase(),
    contactOk: contactOk === true, // only a ticked box is a yes
  });
  if (!data?.ok) throw new Error('No answer from the server');
  const plan = await getPlan({ forceRefresh: true });
  return { expiresAt: data.expiresAt || null, alreadyRedeemed: data.alreadyRedeemed === true, plan };
};
