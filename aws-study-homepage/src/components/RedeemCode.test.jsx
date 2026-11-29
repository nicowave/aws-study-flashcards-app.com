import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { render, screen, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RedeemCode from './RedeemCode';
import { redeemAccessCode, passEndWords } from '../services/billing';

// The server call is the boundary: never redeem a real code from a test. The wording helpers are
// the real ones, because which words reach the person is what these tests check.
vi.mock('../services/billing', async (importOriginal) => ({
  ...(await importOriginal()),
  redeemAccessCode: vi.fn(),
}));

const END = '2027-01-01T08:00:00.000Z';
const INVALID = 'That code is not valid or is no longer available.';
const go = (path) => window.history.pushState({}, '', path);

let onShowLogin;
let onRedeemed;
const show = (props = {}) => render(
  <RedeemCode isAuthenticated onShowLogin={onShowLogin} onRedeemed={onRedeemed} {...props} />,
);
const toggle = () => screen.getByRole('button', { name: 'Have a code?' });
const field = () => screen.getByLabelText('Code');
const emailBox = () => screen.getByRole('checkbox', { name: 'You may email me about the Study Hub' });
const redeemButton = () => screen.getByRole('button', { name: /^(redeem|checking…)$/i });
const open = async (user) => { await user.click(toggle()); return field(); };

beforeEach(() => {
  onShowLogin = vi.fn();
  onRedeemed = vi.fn();
  vi.mocked(redeemAccessCode).mockReset().mockResolvedValue({ expiresAt: END, alreadyRedeemed: false, plan: 'pro' });
  go('/');
});
afterEach(() => go('/'));

describe('RedeemCode', () => {
  describe('signed out', () => {
    it('shows one button that opens sign-in, and no field', async () => {
      const user = userEvent.setup();
      show({ isAuthenticated: false });
      expect(screen.queryByLabelText('Code')).not.toBeInTheDocument();
      expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Sign in to use a code' }));
      expect(onShowLogin).toHaveBeenCalledTimes(1);
      expect(redeemAccessCode).not.toHaveBeenCalled();
    });
  });

  describe('the "Have a code?" disclosure', () => {
    it('starts closed and says so to assistive technology; opens and closes on click', async () => {
      const user = userEvent.setup();
      show();
      expect(toggle()).toHaveAttribute('aria-expanded', 'false');
      expect(screen.queryByLabelText('Code')).not.toBeInTheDocument();
      await user.click(toggle());
      expect(toggle()).toHaveAttribute('aria-expanded', 'true');
      expect(document.getElementById(toggle().getAttribute('aria-controls'))).toContainElement(field());
      await user.click(toggle());
      expect(toggle()).toHaveAttribute('aria-expanded', 'false');
      expect(screen.queryByLabelText('Code')).not.toBeInTheDocument();
    });

    it('works from the keyboard alone: Enter opens it, Tab reaches every control in order, Enter in the field redeems', async () => {
      const user = userEvent.setup();
      show();
      await user.tab();
      expect(toggle()).toHaveFocus();
      await user.keyboard('{Enter}');
      await user.tab();
      expect(field()).toHaveFocus();
      await user.keyboard('code-1');
      await user.tab();
      expect(redeemButton()).toHaveFocus();
      await user.tab();
      expect(emailBox()).toHaveFocus();
      await user.keyboard(' '); // Space ticks the box
      expect(emailBox()).toBeChecked();
      await user.tab();
      expect(screen.getByRole('link', { name: 'Pass rules' })).toHaveFocus();
      await user.click(field());
      await user.keyboard('{Enter}');
      expect(redeemAccessCode).toHaveBeenCalledWith('code-1', true);
    });
  });

  describe('the form', () => {
    it('labels the field, describes it with the test-pass sentence, and links the rules in both languages', async () => {
      const user = userEvent.setup();
      show();
      const input = await open(user);
      expect(input).toHaveAttribute('type', 'text');
      expect(input).toHaveAttribute('autocomplete', 'off');
      expect(input).toHaveAccessibleDescription(
        /^This is a free test pass\. We look at how pass holders use the Study Hub to improve it\./,
      );
      expect(screen.getByText(/this is a free test pass/i)).toBeVisible();
      expect(screen.getByRole('link', { name: 'Pass rules' })).toHaveAttribute('href', '/holiday-pass.html');
      const spanish = screen.getByRole('link', { name: 'Reglas en español' });
      expect(spanish).toHaveAttribute('href', '/holiday-pass.html#es');
      expect(spanish).toHaveAttribute('lang', 'es');
    });

    it('leaves the email box unticked: emails are opt-in', async () => {
      const user = userEvent.setup();
      show();
      await user.type(await open(user), 'CODE-1');
      expect(emailBox()).not.toBeChecked();
      await user.click(redeemButton());
      expect(redeemAccessCode).toHaveBeenCalledWith('CODE-1', false);
    });

    it('sends a ticked box as a yes', async () => {
      const user = userEvent.setup();
      show();
      await user.type(await open(user), 'CODE-1');
      await user.click(emailBox());
      await user.click(redeemButton());
      expect(redeemAccessCode).toHaveBeenCalledWith('CODE-1', true);
    });

    it('asks for a code instead of calling the server with none', async () => {
      const user = userEvent.setup();
      show();
      const input = await open(user);
      await user.type(input, '   ');
      await user.click(redeemButton());
      expect(screen.getByRole('alert')).toHaveTextContent('Enter your code.');
      expect(input).toHaveFocus();
      expect(redeemAccessCode).not.toHaveBeenCalled();
    });

    it('fills the field from a link with ?code= and opens it, so nobody retypes a code', () => {
      go('/?code=HOLIDAY-FAM-7KQ2');
      show();
      expect(toggle()).toHaveAttribute('aria-expanded', 'true');
      expect(field()).toHaveValue('HOLIDAY-FAM-7KQ2');
      expect(redeemAccessCode).not.toHaveBeenCalled(); // filled in, never redeemed without a click
    });
  });

  describe('while the server checks', () => {
    it('says "Checking…" on a disabled button and does not send a second request', async () => {
      const user = userEvent.setup();
      let finish;
      vi.mocked(redeemAccessCode).mockReturnValue(new Promise((resolve) => { finish = resolve; }));
      show();
      const input = await open(user);
      await user.type(input, 'CODE-1');
      await user.click(redeemButton());
      expect(screen.getByRole('button', { name: 'Checking…' })).toBeDisabled();
      await user.click(input);
      await user.keyboard('{Enter}'); // Enter still submits a form whose button is disabled
      expect(redeemAccessCode).toHaveBeenCalledTimes(1);
      await act(async () => finish({ expiresAt: END, alreadyRedeemed: false, plan: 'pro' }));
      expect(screen.getByRole('status')).toBeInTheDocument();
    });
  });

  describe('refusals', () => {
    beforeEach(() => vi.spyOn(console, 'error').mockImplementation(() => {}));

    it.each([
      INVALID,
      'This account already has full access.',
      'Too many tries. Try again tomorrow.',
    ])('announces "%s" as an alert tied to the field, and lets the person try again', async (line) => {
      const user = userEvent.setup();
      vi.mocked(redeemAccessCode).mockRejectedValueOnce(new Error(line));
      show();
      const input = await open(user);
      await user.type(input, 'NOPE');
      await user.click(redeemButton());
      const alert = await screen.findByRole('alert');
      expect(alert).toHaveTextContent(line);
      // Not colour alone: the field is marked invalid and described by the message, and focus is back on it
      expect(input).toHaveAttribute('aria-invalid', 'true');
      expect(input).toHaveAccessibleDescription(new RegExp(line.replace(/\./g, '\\.')));
      expect(input).toHaveFocus();
      expect(input).toHaveValue('NOPE'); // what they typed is kept, to correct it
      expect(redeemButton()).toBeEnabled();
      expect(onRedeemed).not.toHaveBeenCalled();
    });

    it('clears the error as soon as the code is edited', async () => {
      const user = userEvent.setup();
      vi.mocked(redeemAccessCode).mockRejectedValueOnce(new Error(INVALID));
      show();
      const input = await open(user);
      await user.type(input, 'NOPE');
      await user.click(redeemButton());
      await screen.findByRole('alert');
      await user.type(input, 'X');
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(input).not.toHaveAttribute('aria-invalid');
    });

    it('shows a plain line, never a raw error, when the call itself fails', async () => {
      const user = userEvent.setup();
      vi.mocked(redeemAccessCode).mockRejectedValueOnce(new TypeError('Failed to fetch'));
      show();
      await user.type(await open(user), 'CODE-1');
      await user.click(redeemButton());
      expect(await screen.findByRole('alert')).toHaveTextContent('Could not check the code. Please try again.');
    });
  });

  describe('success', () => {
    const redeem = async () => {
      const user = userEvent.setup();
      show();
      await user.type(await open(user), 'CODE-1');
      await user.click(redeemButton());
      return screen.findByRole('status');
    };

    it('replaces the form with the end date in plain words, moves focus there and tells the card', async () => {
      const done = await redeem();
      expect(done).toHaveTextContent(`Your free pass is on. Pro is unlocked until ${passEndWords(END)}.`);
      expect(done).toHaveTextContent('The pass needs no card and is never charged.');
      // The account may still pay for single products, so the pass never promises this
      expect(done).not.toHaveTextContent(/nothing to cancel/i);
      expect(done).not.toHaveTextContent(/sign out/i);
      expect(done).toHaveFocus(); // the form is gone; focus must not be left on nothing
      expect(screen.queryByLabelText('Code')).not.toBeInTheDocument();
      expect(screen.queryByRole('button')).not.toBeInTheDocument();
      expect(onRedeemed).toHaveBeenCalledWith({ expiresAt: END, alreadyRedeemed: false, plan: 'pro' });
    });

    it('says so when this account already had the pass', async () => {
      vi.mocked(redeemAccessCode).mockResolvedValue({ expiresAt: END, alreadyRedeemed: true, plan: 'pro' });
      expect(await redeem()).toHaveTextContent(/this account already has the free pass\. pro is unlocked until/i);
    });

    it('tells the person to sign in again when the new token did not show Pro', async () => {
      vi.mocked(redeemAccessCode).mockResolvedValue({ expiresAt: END, alreadyRedeemed: false, plan: null });
      expect(await redeem()).toHaveTextContent(/if pro does not show yet, sign out and sign in again/i);
    });

    it('still reads well without an end date', async () => {
      vi.mocked(redeemAccessCode).mockResolvedValue({ expiresAt: null, alreadyRedeemed: false, plan: 'pro' });
      expect(await redeem()).toHaveTextContent('Your free pass is on. Pro is unlocked. The pass needs no card');
    });
  });
});

// The static pages can't be rendered here, so their text is read from the files (as prices.test.js does)
describe('the pass rules page and the legal text', () => {
  const page = (name) => readFileSync(join(process.cwd(), 'public', name), 'utf8').replace(/\s+/g, ' ');
  const rules = page('holiday-pass.html');
  const [english, spanish] = rules.split('<section id="es"');

  it('states every rule in English', () => {
    for (const rule of [
      /it is free/i, /no card/i, /never charged/i, /one per person/i, /ends after 31 December 2026/,
      /a gift, and it is also a test/i, /how pass holders use the Study Hub, to improve it/i,
      /only if you tick the box/i,
      /already pay for one certification or course.*keeps billing as before/i,
    ]) expect(english).toMatch(rule);
  });

  it('states every rule in Spanish, marked as Spanish for screen readers', () => {
    expect(rules).toMatch(/<section id="es" lang="es"/);
    for (const rule of [
      /es gratis/i, /sin tarjeta/i, /nunca se te cobra/i, /uno por persona/i, /termina después del 31 de diciembre de 2026/i,
      /un regalo y también es una prueba/i, /para mejorarlo/i, /solo si marcas la casilla/i,
      /ya pagas por una certificación o un curso.*se sigue cobrando/i,
    ]) expect(spanish).toMatch(rule);
  });

  it('quotes the tick box exactly as the form words it', () => {
    expect(english).toContain('"You may email me about the Study Hub"');
    expect(spanish).toContain('"You may email me about the Study Hub"');
  });

  it('never calls the pass a one-time purchase or a trial that bills, and names no price', () => {
    expect(rules).not.toMatch(/one-time|pay once|yours forever|\$\d/i);
  });

  it('is described in the Terms and the Privacy Policy, which link to it', () => {
    const terms = page('terms.html');
    expect(terms).toMatch(/Free pass codes\./);
    expect(terms).toMatch(/does not renew and you are never charged/i);
    expect(terms).toContain('href="/holiday-pass.html"');
    const privacy = page('privacy.html');
    expect(privacy).toMatch(/the code you used, the date you used it, and whether you ticked/i);
    expect(privacy).toMatch(/only if they ticked the box/i);
    expect(privacy).toContain('href="/holiday-pass.html"');
  });
});
