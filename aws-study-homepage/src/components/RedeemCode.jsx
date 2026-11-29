import React, { useEffect, useId, useRef, useState } from 'react';
import { redeemAccessCode, redeemErrorMessage, passEndWords } from '../services/billing';

// "Have a code?" on the Pro card: a free pass code (the December 2026 test pass) gives Pro until a
// fixed date with no card. The server decides everything; this is the form and its messages.
// Signed out there is no account to put the pass on, so the only control opens sign-in.

// A link the owner sends (/?code=HOLIDAY-...) fills the field, so nobody has to retype a code
const codeFromAddress = () => {
  try { return (new URLSearchParams(window.location.search).get('code') || '').trim().slice(0, 64); } catch { return ''; }
};

const RedeemCode = ({ isAuthenticated, onShowLogin, onRedeemed }) => {
  const [code, setCode] = useState(codeFromAddress);
  const [open, setOpen] = useState(() => code !== ''); // arrived with a code: show the field at once
  const [contactOk, setContactOk] = useState(false); // emails are opt-in: never ticked for the person
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [pass, setPass] = useState(null); // { expiresAt, alreadyRedeemed, plan } once redeemed
  const id = useId();
  const inputRef = useRef(null);
  const doneRef = useRef(null);

  // The form leaves the page on success; without this, keyboard focus would be left on nothing
  useEffect(() => { if (pass) doneRef.current?.focus(); }, [pass]);

  if (pass) {
    const until = passEndWords(pass.expiresAt);
    return (
      <div className="redeem">
        <p className="redeem-done" role="status" tabIndex={-1} ref={doneRef}>
          <strong>{pass.alreadyRedeemed ? 'This account already has the free pass.' : 'Your free pass is on.'}</strong>{' '}
          {/* About the pass only: the account may still pay for single products, and the card says so */}
          Pro is unlocked{until ? ` until ${until}` : ''}. The pass needs no card and is never charged.
          {/* The new sign-in token did not come back with Pro: say how to get it, not "it worked" */}
          {pass.plan !== 'pro' && ' If Pro does not show yet, sign out and sign in again.'}
        </p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="redeem">
        <button type="button" className="redeem-toggle" onClick={onShowLogin}>Sign in to use a code</button>
      </div>
    );
  }

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return; // a second Enter while the first is on its way
    if (!code.trim()) {
      setError('Enter your code.');
      inputRef.current?.focus();
      return;
    }
    setError('');
    setBusy(true);
    try {
      const result = await redeemAccessCode(code, contactOk);
      setPass(result);
      onRedeemed?.(result);
    } catch (err) {
      console.error('[Plans] Code not redeemed:', err);
      setError(redeemErrorMessage(err));
      setBusy(false);
      inputRef.current?.focus(); // back to the field, where the fix is
    }
  };

  return (
    <div className="redeem">
      <button
        type="button"
        className="redeem-toggle"
        aria-expanded={open}
        aria-controls={`${id}-panel`}
        onClick={() => setOpen((o) => !o)}
      >
        Have a code?
      </button>
      {open && (
        <form id={`${id}-panel`} className="redeem-form" onSubmit={submit} noValidate>
          <label htmlFor={`${id}-code`} className="redeem-label">Code</label>
          <div className="redeem-row">
            <input
              id={`${id}-code`}
              ref={inputRef}
              className="redeem-input mono"
              type="text"
              value={code}
              onChange={(e) => { setCode(e.target.value); setError(''); }}
              maxLength={64}
              autoComplete="off"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              aria-invalid={error ? true : undefined}
              aria-describedby={`${id}-about${error ? ` ${id}-error` : ''}`}
            />
            <button type="submit" className="btn btn-card-secondary redeem-submit" disabled={busy}>
              {busy ? 'Checking…' : 'Redeem'}
            </button>
          </div>
          {error && <p id={`${id}-error`} className="redeem-error" role="alert">{error}</p>}
          <label className="redeem-check">
            <input type="checkbox" checked={contactOk} onChange={(e) => setContactOk(e.target.checked)} />
            <span>You may email me about the Study Hub</span>
          </label>
          <p id={`${id}-about`} className="redeem-about">
            This is a free test pass. We look at how pass holders use the Study Hub to improve it.{' '}
            <a href="/holiday-pass.html">Pass rules</a>
            {' · '}
            <a href="/holiday-pass.html#es" lang="es" hrefLang="es">Reglas en español</a>
          </p>
        </form>
      )}
    </div>
  );
};

export default RedeemCode;
