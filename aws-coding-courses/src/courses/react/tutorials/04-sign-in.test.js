// Tutorial 4's checks, tried the way learners will try them: for each practice
// step, the starter and wrong answers that must not pass (with the feedback they
// should get), right answers in other styles, a second Check on a page that was
// already used, how long each check takes, that each step's starter is the step
// before's answer, and the pretend Cognito and authorizer themselves.
import { describe, it, expect } from 'vitest';
import { runWebPage } from '../../../engine/js/webJsdom';
import { tutorialProblems } from '../../validate';
import tutorial, {
  SIGNIN_1, SIGNIN_2, AUTH_3, AUTH_5, USEDECK_4, USEDECK_5, APP, FINAL, COGNITO_JS, COGNITO_JS_VITE,
  COGNITO_RESPOND, DECKS_RESPOND, CLIENT_ID, POOL_ID, ISSUER, EMAIL, PASSWORD, SCOPE,
} from './04-sign-in';
import { USEDECK, API } from './03-data-from-api';

const step = (id) => tutorial.steps.find((s) => s.id === id);
const swap = (text, from, to) => {
  if (!text.includes(from)) throw new Error(`"${from}" is not in the file`);
  return text.split(from).join(to);
};
const edit = (text, ...pairs) => pairs.reduce((t, [from, to]) => swap(t, from, to), text);

// The step's files: the starters, the step's answer over them, then `changes` ({ path: code })
const filesOf = (s, changes = {}, { starter = false } = {}) => Object.fromEntries(s.files.map((f) => [f.path,
  changes[f.path] ?? (starter ? null : s.solution[f.path]) ?? f.starter]));

// One press of Check, as the page does it: the page and a hidden copy for the probe
const press = async (id, changes, { starter = false } = {}) => {
  const s = step(id);
  const files = filesOf(s, changes, { starter });
  const started = performance.now();
  const r = await runWebPage({ files, storage: s.scenario.storage, web: s.scenario.web, probe: s.probe, react: true });
  const verdict = s.check({ result: r.result, probe: r.probe, probeError: r.probeError, files, diagnostics: r.diagnostics, kind: 'run', sources: files });
  return { verdict, r, ms: performance.now() - started };
};

const expectVerdict = async (id, changes, expected, opts) => {
  const { verdict, r } = await press(id, changes, opts);
  const got = verdict === true ? 'PASS' : String(verdict);
  const detail = `${String(JSON.stringify(r.result)).slice(0, 1500)}\n${String(JSON.stringify(r.probe)).slice(0, 2500)}`;
  if (expected instanceof RegExp) {
    if (verdict === true || !expected.test(got)) throw new Error(`expected feedback like ${expected}, got: ${got}\n${detail}`);
  } else if (got !== expected) {
    throw new Error(`expected ${expected}, got: ${got}\n${detail}`);
  }
};

const cases = (id, list) => {
  describe(`sign-in / ${id}`, () => {
    for (const [name, expected, changes, opts] of list) {
      it(name, async () => { await expectVerdict(id, typeof changes === 'function' ? changes() : changes, expected, opts); }, 20000);
    }
  });
};

describe('sign-in', () => {
  it('is well formed', () => {
    expect(tutorialProblems(tutorial)).toEqual([]);
    expect(tutorial.free).toBe(false);
    expect(tutorial.number).toBe(4);
  });

  it('starts each practice step from the step before\'s answer', () => {
    const starter = (id, path) => step(id).files.find((f) => f.path === path).starter;
    const withoutTodos = (text) => text.replace(/^ *\/\/ TODO[^\n]*\n( *\/\/ {2,}[^\n]*\n)*/gm, '').replace(/\n{3,}/g, '\n\n');
    expect(withoutTodos(starter('submitting-once', 'SignInForm.jsx'))).toBe(SIGNIN_1);
    // From the protected page on, the form is the last form step's answer
    for (const id of ['auth-provider', 'token-on-requests', 'refresh-and-sign-out']) expect(starter(id, 'SignInForm.jsx')).toBe(SIGNIN_2);
    expect(starter('auth-provider', 'useDeck.js')).toBe(USEDECK);
    expect(starter('token-on-requests', 'AuthProvider.jsx')).toBe(AUTH_3);
    expect(withoutTodos(starter('token-on-requests', 'useDeck.js'))).toBe(USEDECK);
    expect(withoutTodos(starter('refresh-and-sign-out', 'AuthProvider.jsx'))).toBe(AUTH_3);
    expect(withoutTodos(starter('refresh-and-sign-out', 'useDeck.js'))).toBe(USEDECK_4);
    for (const s of tutorial.steps.filter((x) => x.kind === 'try')) {
      expect(s.files.map((f) => f.path).slice(-3)).toEqual(['main.jsx', 'index.html', 'style.css']);
      expect(s.files.find((f) => f.path === 'cognito.js').starter).toBe(COGNITO_JS);
      expect(Object.keys(s.solution)).toContain(s.files[0].path);
    }
  });

  it('has no regex lookbehind in the course file (old Safari)', async () => {
    const { readFileSync } = await import('node:fs');
    const text = readFileSync(new URL('./04-sign-in.js', import.meta.url), 'utf8');
    expect(text).not.toMatch(/\(\?<[=!]/);
  });

  it('checks each answer quickly', async () => {
    for (const s of tutorial.steps.filter((x) => x.kind === 'try')) {
      const { verdict, ms } = await press(s.id, {});
      expect(verdict, s.id).toBe(true);
      expect(ms, s.id).toBeLessThan(5000);
    }
  }, 60000);

  it('passes a second Check on a page that was already used', async () => {
    for (const id of ['sign-in-form', 'submitting-once', 'auth-provider', 'refresh-and-sign-out']) {
      expect((await press(id, {})).verdict, id).toBe(true);
      expect((await press(id, {})).verdict, id).toBe(true);
    }
  }, 60000);

  it('names only the published tutorials in the Build step, and downloads the last answers', () => {
    const build = step('build');
    const files = Object.fromEntries(build.downloads.map((d) => [d.filename, d.content()]));
    expect(files['SignInForm.jsx']).toBe(SIGNIN_2);
    expect(files['AuthProvider.jsx']).toBe(AUTH_5);
    expect(files['useDeck.js']).toBe(USEDECK_5);
    expect(files['App.jsx']).toBe(APP);
    expect(files['cognito.js']).toBe(COGNITO_JS_VITE);
    expect(files['cognito.js']).toContain('import.meta.env.VITE_COGNITO_CLIENT_ID');
    expect(Object.keys(FINAL).every((p) => files[p])).toBe(true);
    // No secret, ever: the app client is public
    expect(build.body).toContain('--no-generate-secret');
    // The learner's shell fills in their own IDs: the practice pool's never leak into the commands
    expect(build.body).toContain('Audience=${CLIENT_ID},Issuer=https://cognito-idp.${REGION}.amazonaws.com/${POOL_ID}');
    expect(build.body).not.toContain(CLIENT_ID);
    expect(build.body).not.toContain(POOL_ID);
    expect(Object.values(files).join('\n')).not.toMatch(/ClientSecret|SECRET_HASH|client_secret/);
  });
});

// The pretend services, asked directly (as the page would)
describe('sign-in: the practice user pool and the deck API\'s authorizer', () => {
  const answer = (code, request) => new Function('request', 's3', code)(request, null); // eslint-disable-line no-new-func
  const cognito = (op, json) => answer(COGNITO_RESPOND, { url: 'https://cognito-idp.us-east-1.amazonaws.com/', method: 'POST', headers: { 'x-amz-target': `AWSCognitoIdentityProviderService.${op}` }, json });
  const decks = (authorization) => answer(DECKS_RESPOND, { url: `${API}/decks/storage`, method: 'GET', headers: authorization ? { authorization } : {} });
  const claims = (token) => JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8'));

  it('signs in, refreshes and revokes like Cognito, and its tokens pass the authorizer', () => {
    delete globalThis.__practiceCognito;
    expect(cognito('InitiateAuth', { AuthFlow: 'USER_PASSWORD_AUTH', ClientId: CLIENT_ID, AuthParameters: { USERNAME: EMAIL, PASSWORD: 'nope' } }).json)
      .toEqual({ __type: 'NotAuthorizedException', message: 'Incorrect username or password.' });
    expect(cognito('InitiateAuth', { AuthFlow: 'USER_PASSWORD_AUTH', ClientId: 'other', AuthParameters: { USERNAME: EMAIL, PASSWORD } }).json.__type).toBe('ResourceNotFoundException');
    const signIn = cognito('InitiateAuth', { AuthFlow: 'USER_PASSWORD_AUTH', ClientId: CLIENT_ID, AuthParameters: { USERNAME: 'Ana@Example.com', PASSWORD } }).json.AuthenticationResult;
    expect(Object.keys(signIn).sort()).toEqual(['AccessToken', 'ExpiresIn', 'IdToken', 'RefreshToken', 'TokenType']);
    expect(claims(signIn.IdToken)).toMatchObject({ token_use: 'id', aud: CLIENT_ID, iss: ISSUER, email: EMAIL });
    expect(claims(signIn.AccessToken)).toMatchObject({ token_use: 'access', client_id: CLIENT_ID, iss: ISSUER, scope: SCOPE });
    expect(claims(signIn.AccessToken).aud).toBeUndefined();
    // The authorizer: access token yes; nothing, the ID token, the refresh token no
    expect(decks(`Bearer ${signIn.AccessToken}`).json.title).toBe('Storage and data');
    expect(decks(signIn.AccessToken).json.title).toBe('Storage and data');
    expect(decks(null)).toMatchObject({ status: 401, json: { message: 'Unauthorized' } });
    expect(decks(`Bearer ${signIn.IdToken}`).status).toBe(403);
    expect(decks(`Bearer ${signIn.RefreshToken}`).status).toBe(401);
    // An hour on, by the API's clock
    globalThis.__practiceCognito.skew = 3601 * 1000;
    expect(decks(`Bearer ${signIn.AccessToken}`).headers['www-authenticate']).toContain('expired');
    const fresh = cognito('InitiateAuth', { AuthFlow: 'REFRESH_TOKEN_AUTH', ClientId: CLIENT_ID, AuthParameters: { REFRESH_TOKEN: signIn.RefreshToken } }).json.AuthenticationResult;
    expect(fresh.RefreshToken).toBeUndefined();
    expect(decks(`Bearer ${fresh.AccessToken}`).json.id).toBe('storage');
    // Revoked: no more refreshes
    expect(cognito('RevokeToken', { ClientId: CLIENT_ID, Token: signIn.RefreshToken }).json).toEqual({});
    expect(cognito('InitiateAuth', { AuthFlow: 'REFRESH_TOKEN_AUTH', ClientId: CLIENT_ID, AuthParameters: { REFRESH_TOKEN: signIn.RefreshToken } }).json)
      .toEqual({ __type: 'NotAuthorizedException', message: 'Refresh Token has been revoked' });
    delete globalThis.__practiceCognito;
  });
});

// ---------------------------------------------------------------------------
// Step 1: the form

const FORM_TAG = '<form className="sign-in" onSubmit={handleSubmit} noValidate>';

cases('sign-in-form', [
  ['the answer passes', 'PASS', {}],
  ['the starter does not', /would reload the page/, {}, { starter: true }],
  ['style: useReducer for the values and errors, labels around the inputs', 'PASS', {
    'SignInForm.jsx': `import { useReducer, useRef } from 'react';

const looksLikeEmail = (v) => /^\\S+@\\S+\\.\\S+$/.test(v);

function reducer(state, action) {
  if (action.type === 'field') return { ...state, [action.name]: action.value };
  if (action.type === 'errors') return { ...state, errors: action.errors };
  return state;
}

export function SignInForm({ onSignIn }) {
  const [state, dispatch] = useReducer(reducer, { email: '', password: '', errors: {} });
  const refs = { email: useRef(null), password: useRef(null) };
  const change = (e) => dispatch({ type: 'field', name: e.target.name, value: e.target.value });

  const submit = (e) => {
    e.preventDefault();
    const errors = {};
    if (!looksLikeEmail(state.email)) errors.email = 'That doesn\\'t look like an email address.';
    if (state.password.length === 0) errors.password = 'The password is missing.';
    dispatch({ type: 'errors', errors });
    const first = ['email', 'password'].find((k) => errors[k]);
    if (first) refs[first].current.focus();
    else onSignIn(state.email, state.password);
  };

  return (
    <form onSubmit={submit} noValidate>
      {['email', 'password'].map((name) => (
        <p key={name}>
          <label>
            {name === 'email' ? 'Email' : 'Password'}
            <input
              ref={refs[name]} id={name} name={name} type={name} value={state[name]} onChange={change}
              aria-invalid={Boolean(state.errors[name])} aria-describedby={state.errors[name] ? name + '-msg' : undefined}
            />
          </label>
          {state.errors[name] && <span id={name + '-msg'}>{state.errors[name]}</span>}
        </p>
      ))}
      <button>Sign in</button>
    </form>
  );
}
`,
  }],
  ['style: React 19\'s action prop, with controlled inputs', 'PASS', {
    'SignInForm.jsx': edit(SIGNIN_1,
      ['  function handleSubmit(event) {\n    // The browser\'s own submit would send the form and reload the page\n    event.preventDefault();\n', '  function handleSubmit() {\n'],
      [FORM_TAG, '<form className="sign-in" action={handleSubmit} noValidate>']),
  }],
  ['mistake: uncontrolled inputs read with FormData', /isn't controlled: it has no value prop/, {
    'SignInForm.jsx': edit(SIGNIN_1,
      ['  const [email, setEmail] = useState(\'\');\n  const [password, setPassword] = useState(\'\');\n', ''],
      ['    event.preventDefault();\n', '    event.preventDefault();\n    const data = new FormData(event.currentTarget);\n    const email = String(data.get(\'email\'));\n    const password = String(data.get(\'password\'));\n'],
      ['          value={email}\n          onChange={(e) => setEmail(e.target.value)}\n', '          name="email"\n'],
      ['          value={password}\n          onChange={(e) => setPassword(e.target.value)}\n', '          name="password"\n']),
  }],
  ['mistake: value without onChange', /has value but no onChange/, {
    'SignInForm.jsx': swap(SIGNIN_1, '          onChange={(e) => setEmail(e.target.value)}\n', '          readOnly={false}\n'),
  }],
  ['mistake: no preventDefault', /would reload the page/, {
    'SignInForm.jsx': swap(SIGNIN_1, '    event.preventDefault();\n', ''),
  }],
  ['mistake: a placeholder and aria-label instead of a label', /has no label[\s\S]*aria-label names it/, {
    'SignInForm.jsx': edit(SIGNIN_1,
      ['        <label htmlFor="email">Email</label>\n', ''],
      ['          id="email"\n', '          id="email"\n          placeholder="Email"\n          aria-label="Email"\n']),
  }],
  ['mistake: errors shown but not marked aria-invalid', /should say it's wrong: aria-invalid/, {
    'SignInForm.jsx': swap(SIGNIN_1, '          aria-invalid={errors.email ? true : undefined}\n', ''),
  }],
  ['mistake: the message not tied to its input', /nothing says why[\s\S]*aria-describedby/, {
    'SignInForm.jsx': swap(SIGNIN_1, "          aria-describedby={errors.password ? 'password-error' : undefined}\n", ''),
  }],
  ['mistake: aria-describedby always set, the message only sometimes', /names an id that isn't on the page/, {
    'SignInForm.jsx': swap(SIGNIN_1, "          aria-describedby={errors.email ? 'email-error' : undefined}\n", '          aria-describedby="email-error"\n'),
  }],
  ['mistake: focus never moves', /focus should move to the first field to fix, the email/, {
    'SignInForm.jsx': edit(SIGNIN_1, ['      emailInput.current.focus();\n', ''], ['      passwordInput.current.focus();\n', '']),
  }],
  ['mistake: focus always goes to the email field', /focus should move to the password/, {
    'SignInForm.jsx': swap(SIGNIN_1, '      passwordInput.current.focus();\n', '      emailInput.current.focus();\n'),
  }],
  ['mistake: onSignIn called whatever the errors', /called onSignIn while a field was empty or wrong/, {
    'SignInForm.jsx': edit(SIGNIN_1, ['      emailInput.current.focus();\n      return;\n', '      emailInput.current.focus();\n'], ['      passwordInput.current.focus();\n      return;\n', '      passwordInput.current.focus();\n']),
  }],
  ['mistake: errors only ever added, never cleared', /its error should go/, {
    'SignInForm.jsx': swap(SIGNIN_1, '    setErrors(found);\n', '    setErrors((old) => ({ ...old, ...found }));\n'),
  }],
  ['style: an @ is enough, as the read step says', 'PASS', {
    'SignInForm.jsx': swap(SIGNIN_1, '  else if (!EMAIL.test(email.trim())) errors.email', '  else if (!email.includes(\'@\')) errors.email'),
  }],
  ['style: the browser\'s own rule for type="email" (validity.typeMismatch)', 'PASS', {
    'SignInForm.jsx': edit(SIGNIN_1,
      ['function validate({ email, password }) {', 'function validate({ email, password }, emailField) {'],
      ['  else if (!EMAIL.test(email.trim())) errors.email', '  else if (emailField.validity.typeMismatch) errors.email'],
      ['    const found = validate({ email, password });', '    const found = validate({ email, password }, emailInput.current);']),
  }],
  ['style: the message elements always on the page, empty when all is well', 'PASS', {
    'SignInForm.jsx': edit(SIGNIN_1,
      ["          aria-describedby={errors.email ? 'email-error' : undefined}\n", '          aria-describedby="email-error"\n'],
      ['        {errors.email && <p id="email-error" className="field-error">{errors.email}</p>}', '        <p id="email-error" className="field-error">{errors.email}</p>']),
  }],
  ['mistake: only an empty email counts as wrong', /"ana\.example\.com" isn't an email address/, {
    'SignInForm.jsx': swap(SIGNIN_1, '  else if (!EMAIL.test(email.trim())) errors.email', '  else if (false) errors.email'),
  }],
]);

// ---------------------------------------------------------------------------
// Step 2: submitting once

const CATCH = `    setFailure(null);
    setSubmitting(true);
    try {
      await onSignIn(email.trim(), password);
    } catch (error) {
      // "Incorrect username or password.": Cognito never says which one
      setFailure(error.message);
    } finally {
      setSubmitting(false);
    }`;

cases('submitting-once', [
  ['the answer passes', 'PASS', {}],
  ['the starter does not', /onSignIn rejected, and nothing caught it/, {}, { starter: true }],
  ['style: a ref guard as well, and an aria-live region', 'PASS', {
    'SignInForm.jsx': edit(SIGNIN_2,
      ["import { useRef, useState } from 'react';", "import { useRef, useState } from 'react';\n"],
      ['    if (submitting) return;\n', '    if (busy.current) return;\n'],
      ['    setSubmitting(true);\n    try {', '    setSubmitting(true);\n    busy.current = true;\n    try {'],
      ['      setSubmitting(false);\n    }', '      setSubmitting(false);\n      busy.current = false;\n    }'],
      ['  const emailInput = useRef(null);', '  const busy = useRef(false);\n  const emailInput = useRef(null);'],
      ['      {failure && <p className="form-error" role="alert">{failure}</p>}\n', '      <div className="form-error" aria-live="assertive">{failure}</div>\n']),
  }],
  ['mistake: errors caught but the button never disabled', /A quick second press signed in [23] times/, {
    'SignInForm.jsx': edit(SIGNIN_2, [' disabled={submitting}', ''], ['    if (submitting) return;\n', '']),
  }],
  ['mistake: a guard against the second press, but the button looks the same', /the button should be disabled/, {
    'SignInForm.jsx': swap(SIGNIN_2, ' disabled={submitting}', ' aria-busy={submitting}'),
  }],
  ['style: a disabled fieldset around the fields and the button', 'PASS', {
    'SignInForm.jsx': edit(SIGNIN_2,
      [' disabled={submitting}', ''],
      ['      <h2>Sign in</h2>\n', '      <h2>Sign in</h2>\n      <fieldset disabled={submitting}>\n'],
      ['\n    </form>', '\n      </fieldset>\n    </form>']),
  }],
  ['mistake: disabled, but still saying Sign in', /still says "Sign in"/, {
    'SignInForm.jsx': swap(SIGNIN_2, "{submitting ? 'Signing in…' : 'Sign in'}", 'Sign in'),
  }],
  ['mistake: the message in a plain paragraph', /role="alert"/, {
    'SignInForm.jsx': swap(SIGNIN_2, ' role="alert"', ''),
  }],
  ['mistake: the button stays disabled after Cognito says no', /stays disabled/, {
    'SignInForm.jsx': swap(SIGNIN_2, '    } finally {\n      setSubmitting(false);\n    }', '    }'),
  }],
  ['mistake: both fields emptied after a wrong password', /keep the email address/, {
    'SignInForm.jsx': swap(SIGNIN_2, '      setFailure(error.message);\n', '      setFailure(error.message);\n      setEmail(\'\');\n      setPassword(\'\');\n'),
  }],
  ['mistake: the error caught and dropped', /doesn't show it/, {
    'SignInForm.jsx': swap(SIGNIN_2, '      setFailure(error.message);\n', '      console.warn(error);\n'),
  }],
  ['mistake: onSignIn not awaited, so nothing is caught', /nothing caught it/, {
    'SignInForm.jsx': swap(SIGNIN_2, CATCH, CATCH.replace('await onSignIn', 'onSignIn')),
  }],
]);

// ---------------------------------------------------------------------------
// Step 3: AuthProvider, useAuth, RequireAuth

const SIGN_OUT = `  function signOut() {
    // Tell Cognito the refresh token is done with (without waiting), and forget it all
    if (session) revokeToken(session.refreshToken).catch(() => {});
    setSession(null);
  }`;

cases('auth-provider', [
  ['the answer passes', 'PASS', {}],
  ['the starter does not', /got nothing/, {}, { starter: true }],
  ['style: AuthContext.Provider, useMemo, and a reducer for the session', 'PASS', {
    'AuthProvider.jsx': edit(AUTH_3,
      ["import { createContext, useContext, useState } from 'react';", "import { createContext, useContext, useMemo, useReducer } from 'react';"],
      ['  const [session, setSession] = useState(null);', "  const [session, dispatch] = useReducer((old, action) => (action.type === 'in' ? action.session : null), null);"],
      ['    setSession(await signInWithPassword(email, password));', "    dispatch({ type: 'in', session: await signInWithPassword(email, password) });"],
      ['    setSession(null);', "    dispatch({ type: 'out' });"],
      ['  const user = session ? readClaims(session.idToken) : null;\n  const value = { user, accessToken: session ? session.accessToken : null, signIn, signOut };\n  return <AuthContext value={value}>{children}</AuthContext>;',
        '  const user = useMemo(() => (session ? readClaims(session.idToken) : null), [session]);\n  const value = { user, accessToken: session?.accessToken ?? null, signIn, signOut };\n  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;']),
  }],
  ['mistake: the session kept in localStorage too', /localStorage[\s\S]*Keep the session in useState only/, {
    'AuthProvider.jsx': swap(AUTH_3, '    setSession(await signInWithPassword(email, password));', "    const tokens = await signInWithPassword(email, password);\n    localStorage.setItem('session', JSON.stringify(tokens));\n    setSession(tokens);"),
  }],
  ['mistake: the token kept on window for other files', /window\.accessToken/, {
    'AuthProvider.jsx': swap(AUTH_3, '    setSession(await signInWithPassword(email, password));', '    const tokens = await signInWithPassword(email, password);\n    window.accessToken = tokens.accessToken;\n    setSession(tokens);'),
  }],
  ['mistake: RequireAuth shows the page under the form while signed out', /Before anyone signed in, the page asked the API for a deck/, {
    'AuthProvider.jsx': swap(AUTH_3, '  if (!user) return <SignInForm onSignIn={signIn} />;\n  return children;', '  return (\n    <>\n      {!user && <SignInForm onSignIn={signIn} />}\n      {children}\n    </>\n  );'),
    'App.jsx': swap(APP, 'Signed in as {user.email}.', 'Signed in as {user?.email}.'),
  }],
  ['mistake: RequireAuth returns its children for everyone', /RequireAuth must show the sign-in form/, {
    'AuthProvider.jsx': swap(AUTH_3, '  if (!user) return <SignInForm onSignIn={signIn} />;\n', ''),
  }],
  ['mistake: user read from the access token', /user is what the ID token says/, {
    'AuthProvider.jsx': swap(AUTH_3, 'readClaims(session.idToken)', 'readClaims(session.accessToken)'),
  }],
  ['mistake: sign-out without revoking the refresh token', /Call revokeToken\(session\.refreshToken\)/, {
    'AuthProvider.jsx': swap(AUTH_3, '    if (session) revokeToken(session.refreshToken).catch(() => {});\n', ''),
  }],
  ['mistake: sign-out that only hides the page', /React still holds the tokens/, {
    'AuthProvider.jsx': edit(AUTH_3,
      ['  const [session, setSession] = useState(null);', '  const [session, setSession] = useState(null);\n  const [signedIn, setSignedIn] = useState(false);'],
      ['    setSession(await signInWithPassword(email, password));', '    setSession(await signInWithPassword(email, password));\n    setSignedIn(true);'],
      [SIGN_OUT, '  function signOut() {\n    revokeToken(session.refreshToken).catch(() => {});\n    setSignedIn(false);\n  }'],
      ['  const user = session ? readClaims', '  const user = signedIn && session ? readClaims']),
  }],
  ['mistake: a ref that keeps the last session after sign-out', /React still holds the tokens/, {
    'AuthProvider.jsx': edit(AUTH_3,
      ["import { createContext, useContext, useState } from 'react';", "import { createContext, useContext, useRef, useState } from 'react';"],
      ['  const [session, setSession] = useState(null);', '  const [session, setSession] = useState(null);\n  const last = useRef(null);'],
      ['    setSession(await signInWithPassword(email, password));', '    const tokens = await signInWithPassword(email, password);\n    last.current = tokens;\n    setSession(tokens);']),
  }],
  ['mistake: a copy of the tokens in a module variable that sign-out never clears', /outside any component/, {
    'AuthProvider.jsx': edit(AUTH_3,
      ['export function AuthProvider', 'let saved = null;\n\nexport function AuthProvider'],
      ['    setSession(await signInWithPassword(email, password));', '    saved = await signInWithPassword(email, password);\n    setSession(saved);']),
  }],
  ['mistake: the wrong token revoked', /revoked something else/, {
    'AuthProvider.jsx': swap(AUTH_3, 'revokeToken(session.refreshToken)', 'revokeToken(session.accessToken)'),
  }],
]);

// ---------------------------------------------------------------------------
// Step 4: the token on every request

cases('token-on-requests', [
  ['the answer passes', 'PASS', {}],
  ['the starter does not', /the request had no token/, {}, { starter: true }],
  ['style: a Headers object, lower-case header name, and an async function', 'PASS', {
    'useDeck.js': edit(USEDECK_4, [`fetch(\`\${API_URL}/decks/\${deckId}\`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { Authorization: \`Bearer \${accessToken}\` },
    })`, `fetch(\`\${API_URL}/decks/\${deckId}\`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: new Headers({ authorization: 'Bearer ' + accessToken }),
    })`]),
  }],
  ['mistake: the ID token sent', /carried the ID token/, {
    'AuthProvider.jsx': swap(AUTH_3, 'accessToken: session ? session.accessToken : null,', 'accessToken: session ? session.accessToken : null, idToken: session ? session.idToken : null,'),
    'useDeck.js': edit(USEDECK_4, ['  const { accessToken } = useAuth();', '  const { idToken } = useAuth();'], ['Bearer ${accessToken}', 'Bearer ${idToken}'], ['[deckId, attempt, accessToken]', '[deckId, attempt, idToken]']),
  }],
  ['mistake: the token without Bearer', /the standard way/, {
    'useDeck.js': swap(USEDECK_4, 'headers: { Authorization: `Bearer ${accessToken}` },', 'headers: { Authorization: accessToken },'),
  }],
  ['mistake: a name the context doesn\'t have', /there was no token in it/, {
    'useDeck.js': edit(USEDECK_4, ['  const { accessToken } = useAuth();', '  const { token } = useAuth();'], ['Bearer ${accessToken}', 'Bearer ${token}'], ['[deckId, attempt, accessToken]', '[deckId, attempt, token]']),
  }],
  ['mistake: the token left out of the effect\'s dependencies', /doesn't name it/, {
    'useDeck.js': swap(USEDECK_4, '[deckId, attempt, accessToken]', '[deckId, attempt]'),
  }],
  ['mistake: session asked of useAuth(), which doesn\'t provide it', /has no session/, {
    'useDeck.js': edit(USEDECK_4, ['  const { accessToken } = useAuth();', '  const { session } = useAuth();'], ['Bearer ${accessToken}', 'Bearer ${session.accessToken}'], ['[deckId, attempt, accessToken]', '[deckId, attempt, session]']),
  }],
  ['mistake: an options object made while rendering, in the dependencies', /kept going/, {
    'useDeck.js': edit(USEDECK_4,
      ['  const { accessToken } = useAuth();\n', '  const { accessToken } = useAuth();\n  const options = { headers: { Authorization: `Bearer ${accessToken}` } };\n'],
      ['      headers: { Authorization: `Bearer ${accessToken}` },', '      headers: options.headers,'],
      ['[deckId, attempt, accessToken]', '[deckId, attempt, options]']),
  }],
]);

// ---------------------------------------------------------------------------
// Step 5: a 401, the refresh token, and signing out

const AUTH_FETCH_BODY = `    const next = { ...session, ...fresh };
    // Unless the person signed out while the refresh was on its way
    setSession((current) => (current === session ? next : current));
    // Once only: a second 401 goes back to the caller as it is
    return send(next.accessToken);`;

cases('refresh-and-sign-out', [
  ['the answer passes', 'PASS', {}],
  ['the starter does not', /An hour later the API answered 401/, {}, { starter: true }],
  ['style: refresh a minute early as well, and one refresh shared by every request', 'PASS', {
    'AuthProvider.jsx': edit(AUTH_5,
      ["import { createContext, useCallback, useContext, useState } from 'react';", "import { createContext, useCallback, useContext, useRef, useState } from 'react';"],
      ['  const [notice, setNotice] = useState(null);\n', '  const [notice, setNotice] = useState(null);\n  const refreshing = useRef(null);\n'],
      [`    const response = await send(session.accessToken);
    if (response.status !== 401) return response;
    let fresh;
    try {
      fresh = await refreshTokens(session.refreshToken);
    } catch {`, `    const renew = () => {
      if (!refreshing.current) refreshing.current = refreshTokens(session.refreshToken).finally(() => { refreshing.current = null; });
      return refreshing.current;
    };
    const soon = readClaims(session.accessToken).exp * 1000 - Date.now() < 60000;
    const response = soon ? null : await send(session.accessToken);
    if (response && response.status !== 401) return response;
    let fresh;
    try {
      fresh = await renew();
    } catch {`]),
  }],
  ['style: no useCallback, the effect keyed on the access token instead', 'PASS', {
    'AuthProvider.jsx': edit(AUTH_5,
      ['  const authFetch = useCallback(async (url, options = {}) => {', '  async function authFetch(url, options = {}) {'],
      ['  }, [session]);\n', '  }\n'],
      ["import { createContext, useCallback, useContext, useState } from 'react';", "import { createContext, useContext, useState } from 'react';"],
      ['  const value = { user, signIn, signOut, authFetch, notice };', '  const value = { user, accessToken: session ? session.accessToken : null, signIn, signOut, authFetch, notice };']),
    'useDeck.js': edit(USEDECK_5,
      ['  const { authFetch } = useAuth();', '  const { authFetch, accessToken } = useAuth();'],
      ['  }, [deckId, attempt, authFetch]);', '  }, [deckId, attempt, accessToken]); // eslint-disable-line react-hooks/exhaustive-deps']),
  }],
  ['style: authFetch without useCallback (AuthProvider renders only when the session changes)', 'PASS', {
    'AuthProvider.jsx': edit(AUTH_5,
      ['  const authFetch = useCallback(async (url, options = {}) => {', '  async function authFetch(url, options = {}) {'],
      ['  }, [session]);\n', '  }\n']),
  }],
  ['mistake: retrying through authFetch again, with the old session: a loop', /kept going[\s\S]*Refresh once/, {
    'AuthProvider.jsx': swap(AUTH_5, AUTH_FETCH_BODY, '    setSession({ ...session, ...fresh });\n    return authFetch(url, options);'),
  }],
  ['mistake: authFetch new on every render, and provider state set on every call: a loop that never shows a deck', /in a quarter of a second, and kept going/, {
    'AuthProvider.jsx': edit(AUTH_5,
      ['  const authFetch = useCallback(async (url, options = {}) => {\n', '  async function authFetch(url, options = {}) {\n    setCalls((n) => n + 1);\n'],
      ['  }, [session]);\n', '  }\n'],
      ['  const [notice, setNotice] = useState(null);\n', '  const [notice, setNotice] = useState(null);\n  const [calls, setCalls] = useState(0);\n']),
  }],
  ['mistake: signed out on the first 401, without trying the refresh token', /signed the person out at once/, {
    'AuthProvider.jsx': swap(AUTH_5, '    let fresh;\n    try {\n      fresh = await refreshTokens(session.refreshToken);\n    } catch {', '    let fresh;\n    try {\n      throw new Error(\'expired\');\n    } catch {'),
  }],
  ['mistake: a failed refresh shown as an error instead of signing out', /must sign in again/, {
    'AuthProvider.jsx': swap(AUTH_5, "      setSession(null);\n      setNotice('Your session expired. Sign in again.');\n", ''),
  }],
  ['mistake: signed out after a failed refresh, without saying why', /say why above the form/, {
    'AuthProvider.jsx': swap(AUTH_5, "      setNotice('Your session expired. Sign in again.');\n", ''),
  }],
  ['mistake: the new tokens used once and thrown away', /the new tokens weren't kept/, {
    'AuthProvider.jsx': swap(AUTH_5, AUTH_FETCH_BODY, '    return send(fresh.accessToken);'),
  }],
  ['mistake: the notice never cleared', /notice is back/, {
    'AuthProvider.jsx': swap(AUTH_5, '    setSession(await signInWithPassword(email, password));\n    setNotice(null);', '    setSession(await signInWithPassword(email, password));'),
  }],
  ['mistake: refreshed with the access token', /had no refresh token|should show|signed out anyway|must sign in again/, {
    'AuthProvider.jsx': swap(AUTH_5, 'refreshTokens(session.refreshToken)', 'refreshTokens(session.accessToken)'),
  }],
]);
