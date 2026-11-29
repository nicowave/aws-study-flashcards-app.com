import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// The server call is the boundary: never reach the API from a test
vi.mock('./awsAuth', () => ({ callFunction: vi.fn(), getTokens: vi.fn(), decodeJwt: vi.fn(), apiFetch: vi.fn() }));
// Pretend the page was opened on a third name, so we can see the hub address go through onThisName.
vi.mock('../config/auth.config', async (importOriginal) => ({
  ...(await importOriginal()),
  onThisName: (url) => url.replace(/aws-study-flashcards-app\.com|levelupstudyhub\.com/, 'page-name.example'),
}));
import { callFunction, getTokens, decodeJwt, apiFetch } from './awsAuth';
import {
  getProTrialStatus, getEntitlements, getPassEnds, getBillingSummary, getBillingAccountStatus, startCheckout, openBillingPortal,
  portalErrorMessage, PRO_TRIAL_DAYS, redeemAccessCode, redeemErrorMessage, passEndWords, CODE_REFUSALS,
} from './billing';
import { PRO_TRIAL_DAYS as TRIAL_FROM_PRICES } from '../data/prices';

describe('startCheckout', () => {
  let assign;
  beforeEach(() => {
    vi.mocked(callFunction).mockReset().mockResolvedValue({ data: { url: 'https://checkout.stripe.com/c/s1' } });
    assign = vi.fn();
    vi.stubGlobal('location', { ...window.location, origin: 'https://levelupstudyhub.com', assign });
  });
  afterEach(() => vi.unstubAllGlobals());

  it.each(['month', 'year'])('sends the plan, the %sly interval and the page origin, then opens the URL', async (interval) => {
    await startCheckout('cloud-practitioner', interval);
    expect(callFunction).toHaveBeenCalledWith('createCheckoutSession', {
      plan: 'cloud-practitioner', interval, returnUrl: 'https://levelupstudyhub.com',
    });
    expect(assign).toHaveBeenCalledWith('https://checkout.stripe.com/c/s1');
  });

  it('Pro by default, yearly', async () => {
    await startCheckout();
    expect(callFunction).toHaveBeenCalledWith('createCheckoutSession', expect.objectContaining({ plan: 'all-access', interval: 'year' }));
  });

  it('opens whatever URL the server sends back (an "already owned" return or the monthly-to-yearly switch page)', async () => {
    vi.mocked(callFunction).mockResolvedValueOnce({ data: { url: 'https://billing.stripe.com/p/session/x', switchInterval: true } });
    await startCheckout('python-for-aws', 'year');
    expect(assign).toHaveBeenCalledWith('https://billing.stripe.com/p/session/x');
  });

  it('refuses an unknown interval before calling the server, and fails when no URL comes back', async () => {
    await expect(startCheckout('cloud-practitioner', 'week')).rejects.toThrow(/interval/);
    expect(callFunction).not.toHaveBeenCalled();
    vi.mocked(callFunction).mockResolvedValueOnce({ data: {} });
    await expect(startCheckout('cloud-practitioner', 'month')).rejects.toThrow(/no checkout url/i);
    expect(assign).not.toHaveBeenCalled();
  });
});

describe('PRO_TRIAL_DAYS', () => {
  it('is the one in prices.js', () => {
    expect(PRO_TRIAL_DAYS).toBe(TRIAL_FROM_PRICES);
  });
});

describe('getProTrialStatus', () => {
  beforeEach(() => vi.mocked(callFunction).mockReset());

  it('asks the proTrialStatus function and returns its true/false answer', async () => {
    vi.mocked(callFunction).mockResolvedValueOnce({ data: { trialAvailable: true } });
    await expect(getProTrialStatus()).resolves.toBe(true);
    expect(callFunction).toHaveBeenCalledWith('proTrialStatus', {});
    vi.mocked(callFunction).mockResolvedValueOnce({ data: { trialAvailable: false } });
    await expect(getProTrialStatus()).resolves.toBe(false);
  });

  it('returns null (unknown) when the server does not know or the call fails, so the card promises nothing', async () => {
    vi.mocked(callFunction).mockResolvedValueOnce({ data: { trialAvailable: null } });
    await expect(getProTrialStatus()).resolves.toBeNull();
    vi.mocked(callFunction).mockResolvedValueOnce({ data: {} });
    await expect(getProTrialStatus()).resolves.toBeNull();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.mocked(callFunction).mockRejectedValueOnce(new Error('offline'));
    await expect(getProTrialStatus()).resolves.toBeNull();
  });
});

describe('getEntitlements', () => {
  beforeEach(() => {
    vi.mocked(getTokens).mockReset().mockResolvedValue({ idToken: 'id-token' });
    vi.mocked(decodeJwt).mockReset();
  });

  it('reads the plan and the comma-separated certs claim from the ID token', async () => {
    vi.mocked(decodeJwt).mockReturnValue({ plan: 'pro', certs: 'developer-associate, bash-for-aws' });
    await expect(getEntitlements()).resolves.toEqual({ plan: 'pro', certs: ['developer-associate', 'bash-for-aws'] });
    expect(decodeJwt).toHaveBeenCalledWith('id-token');
  });

  it('no plan and no purchases: plan null and an empty list', async () => {
    vi.mocked(decodeJwt).mockReturnValue({ sub: 'u1' });
    await expect(getEntitlements()).resolves.toEqual({ plan: null, certs: [] });
  });

  it('null when signed out or the token cannot be read', async () => {
    vi.mocked(getTokens).mockResolvedValueOnce(null);
    await expect(getEntitlements()).resolves.toBeNull();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.mocked(getTokens).mockRejectedValueOnce(new Error('expired'));
    await expect(getEntitlements()).resolves.toBeNull();
  });

  // The pre-token Lambda adds pass / passEnds when Pro comes from a free pass code, not from a purchase
  it('a free pass: also says when it ends, so a page never shows the holder as a paying member', async () => {
    vi.mocked(decodeJwt).mockReturnValue({ plan: 'pro', certs: 'bash-for-aws', pass: 'DEC2026', passEnds: '2027-01-01T08:00:00.000Z' });
    await expect(getEntitlements()).resolves.toEqual({ plan: 'pro', certs: ['bash-for-aws'], passEnds: '2027-01-01T08:00:00.000Z' });
    await expect(getPassEnds()).resolves.toBe('2027-01-01T08:00:00.000Z');
    expect(getTokens).toHaveBeenLastCalledWith(); // read from the token at hand, never a forced refresh
  });

  it('no pass end without the full pair of claims on a Pro token', async () => {
    for (const claims of [
      { plan: 'pro', certs: 'bash-for-aws' }, // paid Pro
      { plan: 'pro', pass: 'DEC2026' }, // no end date
      { plan: 'pro', pass: 'DEC2026', passEnds: 'soon' }, // unreadable end date
      { plan: 'pro', passEnds: '2027-01-01T08:00:00.000Z' }, // no campaign
      { pass: 'DEC2026', passEnds: '2027-01-01T08:00:00.000Z' }, // not Pro
    ]) {
      vi.mocked(decodeJwt).mockReturnValue(claims);
      expect(await getEntitlements()).not.toHaveProperty('passEnds');
      await expect(getPassEnds()).resolves.toBeNull();
    }
  });

  it('getPassEnds is null when signed out or the token cannot be read', async () => {
    vi.mocked(getTokens).mockResolvedValueOnce(null);
    await expect(getPassEnds()).resolves.toBeNull();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.mocked(getTokens).mockRejectedValueOnce(new Error('expired'));
    await expect(getPassEnds()).resolves.toBeNull();
  });
});

describe('getBillingSummary', () => {
  beforeEach(() => {
    vi.mocked(getTokens).mockReset().mockResolvedValue({ idToken: 'id-token' });
    vi.mocked(decodeJwt).mockReset().mockReturnValue({ plan: 'pro', certs: 'cloud-practitioner,bash-for-aws' });
    vi.mocked(apiFetch).mockReset();
  });

  it('adds what the API says is owned one by one and the live subscriptions, with their interval', async () => {
    vi.mocked(apiFetch).mockResolvedValue({
      entitlements: {
        allAccess: true,
        certs: ['cloud-practitioner'],
        active: [
          { plan: 'all-access', status: 'active', interval: 'year', cancelAtPeriodEnd: false, currentPeriodEnd: '2027-11-28T00:00:00.000Z', priceId: 'p1', stripeSubscriptionId: 's1' },
          { plan: 'bash-for-aws', status: 'trialing', interval: 'month' },
          { plan: 'python-for-aws', status: 'canceled', interval: 'month' }, // gone: not listed
          { plan: 'tech-spanish', status: 'active', interval: 'fortnight' },
        ],
      },
    });
    await expect(getBillingSummary()).resolves.toEqual({
      plan: 'pro',
      certs: ['cloud-practitioner', 'bash-for-aws'],
      owned: ['cloud-practitioner'],
      subscriptions: [
        { plan: 'all-access', interval: 'year', status: 'active', cancelAtPeriodEnd: false, currentPeriodEnd: '2027-11-28T00:00:00.000Z' },
        { plan: 'bash-for-aws', interval: 'month', status: 'trialing', cancelAtPeriodEnd: false, currentPeriodEnd: null },
        { plan: 'tech-spanish', interval: null, status: 'active', cancelAtPeriodEnd: false, currentPeriodEnd: null },
      ],
    });
    expect(apiFetch).toHaveBeenCalledWith('/v1/me');
  });

  it('leaves owned and subscriptions unknown (null) when the API leaves them out or fails', async () => {
    vi.mocked(apiFetch).mockResolvedValueOnce({ entitlements: { allAccess: false, certs: ['cloud-practitioner'] } });
    await expect(getBillingSummary()).resolves.toMatchObject({ owned: ['cloud-practitioner'], subscriptions: null });
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.mocked(apiFetch).mockRejectedValueOnce(new Error('offline'));
    await expect(getBillingSummary()).resolves.toMatchObject({ plan: 'pro', owned: null, subscriptions: null });
  });

  it('null when signed out, without asking the API', async () => {
    vi.mocked(getTokens).mockResolvedValueOnce(null);
    await expect(getBillingSummary()).resolves.toBeNull();
    expect(apiFetch).not.toHaveBeenCalled();
  });
});

describe('getBillingAccountStatus', () => {
  beforeEach(() => vi.mocked(callFunction).mockReset());

  it('asks the billingStatus function and returns its true/false answer', async () => {
    vi.mocked(callFunction).mockResolvedValueOnce({ data: { hasBillingAccount: false } });
    await expect(getBillingAccountStatus()).resolves.toBe(false);
    expect(callFunction).toHaveBeenCalledWith('billingStatus', {});
    vi.mocked(callFunction).mockResolvedValueOnce({ data: { hasBillingAccount: true } });
    await expect(getBillingAccountStatus()).resolves.toBe(true);
  });

  it('null (unknown, so the Manage button stays) for an odd answer or a failed call, an older backend included', async () => {
    vi.mocked(callFunction).mockResolvedValueOnce({ data: {} });
    await expect(getBillingAccountStatus()).resolves.toBeNull();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.mocked(callFunction).mockRejectedValueOnce(Object.assign(new Error('Unknown function'), { code: 'NOT_FOUND' }));
    await expect(getBillingAccountStatus()).resolves.toBeNull();
    vi.mocked(callFunction).mockRejectedValueOnce(new Error('offline'));
    await expect(getBillingAccountStatus()).resolves.toBeNull();
  });
});

describe('portalErrorMessage', () => {
  const fallback = 'Could not open billing portal. Please try again.';
  // callFunction throws the server's message with its status as `code`
  const refused = (code, message) => Object.assign(new Error(message), { code });

  it("shows the server's own reason when it refused on purpose", () => {
    expect(portalErrorMessage(refused('FAILED_PRECONDITION', 'This account has no billing to manage.'), fallback)).toBe('This account has no billing to manage.');
    expect(portalErrorMessage(refused('UNAUTHENTICATED', 'Invalid or expired sign-in'), fallback)).toBe('Invalid or expired sign-in');
  });

  it('falls back to "try again" when offline or when the server crashed', () => {
    expect(portalErrorMessage(new Error('Failed to fetch'), fallback)).toBe(fallback);
    expect(portalErrorMessage(refused('INTERNAL', 'Internal error'), fallback)).toBe(fallback);
    expect(portalErrorMessage(refused('FAILED_PRECONDITION', ''), fallback)).toBe(fallback);
    expect(portalErrorMessage(undefined, fallback)).toBe(fallback);
  });
});

describe('openBillingPortal', () => {
  beforeEach(() => vi.mocked(callFunction).mockReset());

  it('asks Stripe to send the member back to the hub on the name the page was opened on', async () => {
    vi.mocked(callFunction).mockResolvedValueOnce({ data: {} }); // no portal address, so nothing navigates
    await expect(openBillingPortal()).rejects.toThrow('No portal URL returned');
    expect(callFunction).toHaveBeenCalledTimes(1);
    expect(callFunction).toHaveBeenCalledWith('createPortalSession', { returnUrl: 'https://page-name.example' });
  });
});

describe('redeemAccessCode (free pass codes)', () => {
  beforeEach(() => {
    vi.mocked(callFunction).mockReset().mockResolvedValue({ data: { ok: true, expiresAt: '2027-01-01T08:00:00.000Z' } });
    vi.mocked(getTokens).mockReset().mockResolvedValue({ idToken: 'fresh-token' });
    vi.mocked(decodeJwt).mockReset().mockReturnValue({ plan: 'pro' });
  });

  it('sends the code trimmed and upper-cased with the email choice, then rebuilds the sign-in token', async () => {
    await expect(redeemAccessCode('  holiday-fam-7kq2 ', true)).resolves.toEqual({
      expiresAt: '2027-01-01T08:00:00.000Z', alreadyRedeemed: false, plan: 'pro',
    });
    expect(callFunction).toHaveBeenCalledWith('redeemAccessCode', { code: 'HOLIDAY-FAM-7KQ2', contactOk: true });
    // The same refresh the return from checkout uses: without it the old token hides Pro for up to an hour
    expect(getTokens).toHaveBeenCalledWith({ forceRefresh: true });
    expect(decodeJwt).toHaveBeenCalledWith('fresh-token');
  });

  it('sends "no emails" unless the box was really ticked', async () => {
    await redeemAccessCode('CODE-1');
    expect(callFunction).toHaveBeenLastCalledWith('redeemAccessCode', { code: 'CODE-1', contactOk: false });
    await redeemAccessCode('CODE-1', 'yes');
    expect(callFunction).toHaveBeenLastCalledWith('redeemAccessCode', { code: 'CODE-1', contactOk: false });
  });

  it('says when this account already holds the pass', async () => {
    vi.mocked(callFunction).mockResolvedValueOnce({ data: { ok: true, expiresAt: '2027-01-01T08:00:00.000Z', alreadyRedeemed: true } });
    await expect(redeemAccessCode('CODE-1')).resolves.toMatchObject({ alreadyRedeemed: true });
  });

  it('still succeeds when the token refresh fails: plan null, so the page can say what to do', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.mocked(getTokens).mockRejectedValueOnce(new Error('offline'));
    await expect(redeemAccessCode('CODE-1')).resolves.toEqual({
      expiresAt: '2027-01-01T08:00:00.000Z', alreadyRedeemed: false, plan: null,
    });
  });

  it('throws on a refusal, or an answer without ok, and does not refresh the token', async () => {
    vi.mocked(callFunction).mockRejectedValueOnce(Object.assign(new Error(CODE_REFUSALS[0]), { code: 'NOT_FOUND' }));
    await expect(redeemAccessCode('NOPE')).rejects.toThrow(CODE_REFUSALS[0]);
    vi.mocked(callFunction).mockResolvedValueOnce({ data: {} });
    await expect(redeemAccessCode('NOPE')).rejects.toThrow();
    expect(getTokens).not.toHaveBeenCalled();
  });
});

describe('redeemErrorMessage', () => {
  it("shows the server's three refusals word for word", () => {
    expect(CODE_REFUSALS).toEqual([
      'That code is not valid or is no longer available.',
      'This account already has full access.',
      'Too many tries. Try again tomorrow.',
    ]);
    for (const line of CODE_REFUSALS) expect(redeemErrorMessage(new Error(line))).toBe(line);
  });

  it('asks an expired sign-in to sign in again', () => {
    expect(redeemErrorMessage(Object.assign(new Error('Sign in first'), { code: 'UNAUTHENTICATED' }))).toMatch(/sign in again/i);
  });

  it('never shows a raw error', () => {
    for (const err of [new Error('Request failed'), new Error('ConditionalCheckFailed: x'), new TypeError('Failed to fetch'), undefined]) {
      expect(redeemErrorMessage(err)).toBe('Could not check the code. Please try again.');
    }
  });
});

describe('passEndWords', () => {
  const END = '2027-01-01T08:00:00Z'; // midnight ending December 31 on the US West Coast

  it('an end at the reader\'s midnight is "the end of" the day before', () => {
    expect(passEndWords(END, { timeZone: 'America/Los_Angeles' })).toBe('the end of December 31, 2026');
  });

  it('elsewhere it gives the date and the time, marked as the reader\'s own', () => {
    expect(passEndWords(END, { timeZone: 'America/Argentina/Buenos_Aires' })).toMatch(/^January 1, 2027 at 5:00\sAM your time$/);
    expect(passEndWords(END, { timeZone: 'America/Mexico_City' })).toMatch(/^January 1, 2027 at 2:00\sAM your time$/);
    expect(passEndWords(END, { timeZone: 'America/New_York' })).toMatch(/^January 1, 2027 at 3:00\sAM your time$/);
  });

  it('is empty for a missing or unreadable date', () => {
    expect(passEndWords(null)).toBe('');
    expect(passEndWords('soon')).toBe('');
  });
});
