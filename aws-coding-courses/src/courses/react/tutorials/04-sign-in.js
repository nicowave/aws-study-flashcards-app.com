// Tutorial 4 (paid): a sign-in form, Amazon Cognito, and decks for signed-in
// people only. Controlled inputs, submitting with preventDefault, validation
// with accessible error messages, one submit at a time; then the session in
// React context (AuthProvider, useAuth, RequireAuth), the access token sent to
// Tutorial 3's API, a 401 answered with the refresh token, and signing out.
// JavaScript Tutorial 4 (the study tracker) is the "before": the same Cognito
// calls and tokens without React, so the only new thing here is React.
//
// Sign-in approach: the app's own form and Cognito's InitiateAuth with
// USER_PASSWORD_AUTH, called with fetch (as in JavaScript Tutorial 4). The
// "Which sign-in" read step says why, and what the docs recommend for a
// production app (managed login with the authorization code grant and PKCE,
// or SRP through Amplify).
//
// The page grows in five practice steps. Each step's starter is the step
// before's answer plus the next TODO, composed from the pieces below: edit a
// piece, not one stage. Files are laid out like Vite's React template
// (index.html loads /src/main.jsx, which renders <App /> in <StrictMode>).
// 04-sign-in.test.js keeps the wrong answers that must fail and the
// other-style answers that must pass.
//
// The pretend Cognito (COGNITO_RESPOND) and the deck API with its JWT
// authorizer (DECKS_RESPOND) work their answers out from each request
// (fakeFetch's `respond`). Their state lives in the page, in
// globalThis.__practiceCognito: the tokens issued, the refresh tokens revoked,
// `skew` (milliseconds the API's clock is ahead of the page's: how the checks
// make a token run out without waiting an hour) and `refreshDead` (every
// refresh token has run out). Tokens are real JWT shapes with made-up
// signatures, and expire an hour after they're issued, by the API's clock.
//
// Facts, read on 2026-12-02:
// - Controlled inputs (value + onChange), onSubmit and e.preventDefault() ("By default, the
//   browser sends the form data to the current URL and refreshes the page"), React 19's action
//   prop ("the preferred API for form submissions"; runs in a Transition, useFormStatus,
//   resets uncontrolled fields): https://react.dev/reference/react-dom/components/form
//   and https://react.dev/reference/react-dom/components/input
// - "Starting in React 19, you can render <SomeContext> as a provider":
//   https://react.dev/reference/react/createContext
// - aria-invalid: for values that don't conform, applied after submission:
//   https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-invalid
// - Implicit submission (Enter) clicks the form's default button only when it isn't disabled:
//   https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#implicit-submission
// - Public client (browser, no secret); authorization code grant with PKCE as the best practice
//   for public clients; "use SRP authentication for username and password authentication in
//   custom-built applications"; callback URLs: HTTPS except http://localhost:
//   https://docs.aws.amazon.com/cognito/latest/developerguide/user-pool-settings-client-apps.html
// - USER_PASSWORD_AUTH sends the password (over TLS), SRP doesn't ("switch flows to the more
//   secure SRP flow"); Amplify computes SRP; choice-based USER_AUTH:
//   https://docs.aws.amazon.com/cognito/latest/developerguide/amazon-cognito-user-pools-authentication-flow-methods.html
//   https://docs.aws.amazon.com/cognito/latest/developerguide/authentication-flows-selection-sdk.html
// - Access token: authorizes API operations; 5 minutes to 1 day; a token from Cognito API
//   sign-in "only contains the scope aws.cognito.signin.user.admin"; client_id, no aud:
//   https://docs.aws.amazon.com/cognito/latest/developerguide/amazon-cognito-user-pools-using-the-access-token.html
// - Refresh tokens: 30 days by default (60 minutes to 10 years); REFRESH_TOKEN_AUTH returns new
//   ID and access tokens; rotation (Essentials or Plus) needs GetTokensFromRefreshToken and is
//   recommended: https://docs.aws.amazon.com/cognito/latest/developerguide/amazon-cognito-user-pools-using-the-refresh-token.html
// - RevokeToken; token revocation on by default for new app clients; "revoked tokens will still
//   be valid if they are verified using any JWT library that verifies the signature and
//   expiration": https://docs.aws.amazon.com/cognito/latest/developerguide/token-revocation.html
// - JWT authorizer: Bearer or bare token, signature, iss, aud or client_id (client_id only when
//   there's no aud), exp, nbf, iat, scope; "no standard mechanism to differentiate JWT access
//   tokens from ... ID tokens", so require scopes; claims in requestContext.authorizer.jwt.claims;
//   create-authorizer / update-route:
//   https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-jwt-authorizer.html
// - 401 {"message":"Unauthorized"} with a www-authenticate header that says why:
//   https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-troubleshooting-jwt.html
//   (no page says which status a missing scope gets: the pretend API answers 403, RFC 6750's
//   insufficient_scope, and the lesson only says "refused")
// - HTTP API CORS: allowHeaders (authorization), update-api:
//   https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-cors.html
// - Feature plans (Lite, Essentials (the default for new pools), Plus; managed login on Essentials
//   and Plus, the classic hosted UI on all):
//   https://docs.aws.amazon.com/cognito/latest/developerguide/cognito-sign-in-feature-plans.html
// - Prices: Essentials and Lite free for 10,000 MAUs a month (doesn't expire with the 12-month
//   Free Tier), Essentials $0.015 per MAU above it, Plus $0.020 with no free tier:
//   https://aws.amazon.com/cognito/pricing/
// - Passkey sign-in: Essentials and Plus only; MFA with authenticator apps and SMS on every plan:
//   the same feature plans page.
// - aws.cognito.signin.user.admin "is permission to read and write user attributes, list
//   authentication factors, configure multi-factor authentication (MFA) preferences, and manage
//   remembered devices"; custom scopes come only through the user pool's public endpoints:
//   https://docs.aws.amazon.com/cognito/latest/developerguide/amazon-cognito-user-pools-using-the-access-token.html
// - AllowAdminCreateUserOnly: "When true, only administrators can create new user profiles. When
//   false, users can register themselves ... with the SignUp operation":
//   https://docs.aws.amazon.com/cli/latest/reference/cognito-idp/create-user-pool.html
// - HTTP API CORS: "API Gateway adds the configured CORS headers to the response from an
//   integration" (nothing said about an authorizer's 401: unverified, see docs/launch-react.md):
//   https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-cors.html
// - XSS: injected code "can do anything that the site's own code can do", including "Make HTTP
//   requests with the user's credentials"; defences: output encoding and sanitization, CSP as a
//   backup: https://developer.mozilla.org/en-US/docs/Web/Security/Attacks/XSS
// - HttpOnly cookies can't be read by JavaScript ("helps mitigate" XSS); the browser sends cookies
//   with requests by itself, SameSite limits cross-site ones:
//   https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Cookies
// - OAuth's state parameter "SHOULD be used for preventing cross-site request forgery as described
//   in Section 10.12" (RFC 6749 section 4.1.1): https://www.rfc-editor.org/rfc/rfc6749
import { MAIN, HTML } from './01-first-component';
import { CARDLIST_4 } from './02-flashcard-components';
import { API, DECKS, urlOf, API_JS, CSS as CSS_3, DECKVIEW_5, USEDECK, API_JS_VITE } from './03-data-from-api';

// ---------------------------------------------------------------------------
// The practice user pool, its one user, and the deck API's authorizer settings
// ---------------------------------------------------------------------------

const REGION = 'us-east-1';
export const POOL_ID = 'us-east-1_Fl4shC4rd';
export const CLIENT_ID = '4f7kq2r9t5v1x8z3b6d0h2j5m7';
export const ISSUER = `https://cognito-idp.${REGION}.amazonaws.com/${POOL_ID}`;
export const COGNITO = `https://cognito-idp.${REGION}.amazonaws.com/`;
export const SCOPE = 'aws.cognito.signin.user.admin';
export const EMAIL = 'ana@example.com';
export const PASSWORD = 'Practice-Passw0rd!';
const USERS = { [EMAIL]: { email: EMAIL, password: PASSWORD, sub: 'f81a2c3e-7b54-4d0a-9c61-3e5d2b8a1f07' } };
const TITLES = Object.fromEntries(DECKS.map((d) => [d.id, d.title]));

// Both pretend services share this state in the page
const STATE = `const c = globalThis.__practiceCognito || (globalThis.__practiceCognito = { serial: 0, issued: [], refresh: {}, revoked: [], skew: 0, refreshDead: false });
const now = () => Math.floor((Date.now() + c.skew) / 1000);`;

// Amazon Cognito's user pools API: InitiateAuth (USER_PASSWORD_AUTH and
// REFRESH_TOKEN_AUTH) and RevokeToken, as AWS JSON 1.1 over one POST address
export const COGNITO_RESPOND = `${STATE}
const USERS = ${JSON.stringify(USERS)};
const b64url = (o) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).split('+').join('-').split('/').join('_').split('=').join('');
const jwt = (kid, claims) => b64url({ kid, alg: 'RS256' }) + '.' + b64url(claims) + '.' + 'cHJhY3RpY2Utc2lnbmF0dXJlLW5vdC1yZWFsbHktc2lnbmVk';
const fail = (type, message) => ({ status: 400, json: { __type: type, message }, ms: 400 });
const body = request.json || {};
const target = String(request.headers['x-amz-target'] || '');
const op = target.split('.').pop();
if (target.indexOf('AWSCognitoIdentityProviderService.') !== 0) return fail('UnknownOperationException', '');
if (body.ClientId !== ${JSON.stringify(CLIENT_ID)}) return fail('ResourceNotFoundException', 'User pool client ' + body.ClientId + ' does not exist.');
const issue = (user, withRefresh) => {
  c.serial += 1;
  const t = now();
  const id = jwt('pRaCtIcEiDkEy1example=', { sub: user.sub, email_verified: true, iss: ${JSON.stringify(ISSUER)}, 'cognito:username': user.sub, aud: ${JSON.stringify(CLIENT_ID)}, token_use: 'id', auth_time: t, exp: t + 3600, iat: t, jti: 'practice-id-' + c.serial, email: user.email });
  const access = jwt('pRaCtIcEaCcEsSkEy2example=', { sub: user.sub, iss: ${JSON.stringify(ISSUER)}, client_id: ${JSON.stringify(CLIENT_ID)}, token_use: 'access', scope: ${JSON.stringify(SCOPE)}, auth_time: t, exp: t + 3600, iat: t, jti: 'practice-access-' + c.serial, username: user.sub });
  const result = { AccessToken: access, ExpiresIn: 3600, IdToken: id, TokenType: 'Bearer' };
  const record = { id, access, refresh: null };
  if (withRefresh) {
    result.RefreshToken = 'eyJjdHkiOiJKV1QiLCJlbmMiOiJBMjU2R0NNIiwiYWxnIjoiUlNBLU9BRVAifQ.practice-refresh-token-' + c.serial;
    c.refresh[result.RefreshToken] = user.email;
    record.refresh = result.RefreshToken;
  }
  c.issued.push(record);
  return { json: { AuthenticationResult: result, ChallengeParameters: {} }, ms: withRefresh ? 1500 : 400 };
};
if (op === 'InitiateAuth') {
  const p = body.AuthParameters || {};
  if (body.AuthFlow === 'USER_PASSWORD_AUTH') {
    if (!p.USERNAME) return fail('InvalidParameterException', 'Missing required parameter USERNAME');
    const user = USERS[String(p.USERNAME).toLowerCase()];
    if (!user || user.password !== p.PASSWORD) return { ...fail('NotAuthorizedException', 'Incorrect username or password.'), ms: 1500 };
    return issue(user, true);
  }
  if (body.AuthFlow === 'REFRESH_TOKEN_AUTH') {
    const token = String(p.REFRESH_TOKEN || '');
    if (c.revoked.indexOf(token) >= 0) return fail('NotAuthorizedException', 'Refresh Token has been revoked');
    if (!c.refresh[token] || c.refreshDead) return fail('NotAuthorizedException', 'Invalid Refresh Token');
    return issue(USERS[c.refresh[token]], false);
  }
  return fail('InvalidParameterException', '(practice user pool) It knows the USER_PASSWORD_AUTH and REFRESH_TOKEN_AUTH flows only.');
}
if (op === 'RevokeToken') {
  if (c.refresh[body.Token]) c.revoked.push(body.Token);
  return { json: {}, ms: 300 };
}
return fail('InvalidParameterException', '(practice user pool) ' + op + ' isn\\'t part of this practice.');`;

// The deck API behind its JWT authorizer: the checks API Gateway makes, in its order.
// The signature isn't checked (the pretend tokens have none): everything else is.
const DECK_DATA = Object.fromEntries(DECKS.map((d) => [d.id, d]));
export const DECKS_RESPOND = `${STATE}
const DECKS = ${JSON.stringify(DECK_DATA)};
const refused = (why) => ({ status: 401, json: { message: 'Unauthorized' }, headers: { 'www-authenticate': 'Bearer scope="" error="invalid_token" error_description="' + why + '"' }, ms: 200 });
const header = String(request.headers.authorization || '');
if (!header) return refused('the request has no token');
const token = header.indexOf('Bearer ') === 0 ? header.slice(7) : header;
const parts = token.split('.');
let claims = null;
try { claims = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(parts[1].split('-').join('+').split('_').join('/')), (ch) => ch.charCodeAt(0)))); } catch (e) { claims = null; }
if (parts.length !== 3 || !claims) return refused('the token is not a valid JWT');
if (claims.iss !== ${JSON.stringify(ISSUER)}) return refused('the token does not have a valid issuer');
if ((claims.aud !== undefined ? claims.aud : claims.client_id) !== ${JSON.stringify(CLIENT_ID)}) return refused('the token does not have a valid audience');
if (!(claims.exp > now())) return refused('the token has expired');
if (String(claims.scope || '').split(' ').indexOf(${JSON.stringify(SCOPE)}) < 0) {
  return { status: 403, json: { message: 'Forbidden' }, headers: { 'www-authenticate': 'Bearer scope="${SCOPE}" error="insufficient_scope" error_description="the token does not have the required scope"' }, ms: 200 };
}
const id = request.url.split('?')[0].split('/decks/')[1];
if (!Object.prototype.hasOwnProperty.call(DECKS, id)) return { status: 404, json: { message: 'No deck called ' + id }, ms: 200 };
return { json: DECKS[id], ms: 300 };`;

const COGNITO_WEB = { [`POST ${COGNITO}`]: { respond: COGNITO_RESPOND } };
const WEB = {
  // Steps 1 to 3: Tutorial 3's API, open to anyone
  open: { ...COGNITO_WEB, ...Object.fromEntries(DECKS.map((d) => [urlOf(d.id), { json: d, ms: 300 }])) },
  // Steps 4 and 5: the same API behind a JWT authorizer
  guarded: { ...COGNITO_WEB, ...Object.fromEntries(DECKS.map((d) => [`GET ${urlOf(d.id)}`, { respond: DECKS_RESPOND }])) },
};

// ---------------------------------------------------------------------------
// The files
// ---------------------------------------------------------------------------

// cognito.js: the user pools API with fetch. `config` is where the IDs come from.
const cognitoJs = (config) => `// Amazon Cognito's user pools API, called with fetch: the same requests the AWS
// SDK makes for you. Every operation is a POST to one address, named by the
// X-Amz-Target header. Only public operations: no AWS credentials, no secret.
${config}
const REGION = USER_POOL_ID.split('_')[0];
const ENDPOINT = \`https://cognito-idp.\${REGION}.amazonaws.com/\`;

async function call(operation, body) {
  const response = await fetch(ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-amz-json-1.1',
      'X-Amz-Target': \`AWSCognitoIdentityProviderService.\${operation}\`,
    },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) {
    // Cognito names the error in __type, and says it in message
    const error = new Error(data.message || \`Cognito answered \${response.status}.\`);
    error.name = String(data.__type || 'CognitoError').split('#').pop();
    throw error;
  }
  return data;
}

// Sign in with an email address and a password: { idToken, accessToken, refreshToken, expiresIn }
export async function signInWithPassword(email, password) {
  const data = await call('InitiateAuth', {
    AuthFlow: 'USER_PASSWORD_AUTH',
    ClientId: CLIENT_ID,
    AuthParameters: { USERNAME: email, PASSWORD: password },
  });
  // A new password or a second factor would come back as a challenge instead
  if (!data.AuthenticationResult) throw new Error(\`Cognito asks for another step first (\${data.ChallengeName}).\`);
  const r = data.AuthenticationResult;
  return { idToken: r.IdToken, accessToken: r.AccessToken, refreshToken: r.RefreshToken, expiresIn: r.ExpiresIn };
}

// New ID and access tokens for a refresh token: { idToken, accessToken, expiresIn }.
// The refresh token itself stays the same.
export async function refreshTokens(refreshToken) {
  const data = await call('InitiateAuth', {
    AuthFlow: 'REFRESH_TOKEN_AUTH',
    ClientId: CLIENT_ID,
    AuthParameters: { REFRESH_TOKEN: refreshToken },
  });
  const r = data.AuthenticationResult;
  return { idToken: r.IdToken, accessToken: r.AccessToken, expiresIn: r.ExpiresIn };
}

// Sign-out: Cognito no longer accepts this refresh token, or the access tokens made with it
export async function revokeToken(refreshToken) {
  await call('RevokeToken', { ClientId: CLIENT_ID, Token: refreshToken });
}

// What a token says (JavaScript Tutorial 4's readClaims). Fine for showing a name:
// only the API's check of the signature makes a token trustworthy.
export function readClaims(token) {
  const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
  const bytes = Uint8Array.from(atob(base64), (ch) => ch.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}
`;

export const COGNITO_JS = cognitoJs(`
// The practice user pool. Neither ID is a secret: both end up in the page.
const USER_POOL_ID = '${POOL_ID}';
const CLIENT_ID = '${CLIENT_ID}';`);

export const COGNITO_JS_VITE = cognitoJs(`
// Your user pool, from .env.local. Vite writes VITE_ values into the page's
// JavaScript, where anyone can read them: these IDs say which pool and app,
// they don't let anyone in by themselves (who may sign up is a pool setting).
// A client secret would never belong here.
const USER_POOL_ID = import.meta.env.VITE_COGNITO_USER_POOL_ID;
const CLIENT_ID = import.meta.env.VITE_COGNITO_CLIENT_ID;

if (!USER_POOL_ID || !CLIENT_ID) {
  throw new Error('Set VITE_COGNITO_USER_POOL_ID and VITE_COGNITO_CLIENT_ID in .env.local, then restart npm run dev.');
}`);

export const CSS = `${CSS_3}.sign-in { display: grid; gap: 12px; }
.field { display: grid; gap: 4px; }
.field label { font-weight: 600; }
.field input { font: inherit; padding: 6px 8px; border: 1px solid #8a8f98; border-radius: 6px; }
.field input[aria-invalid="true"] { border-color: #9b1c1c; }
.field-error, .form-error { color: #9b1c1c; margin: 0; }
.field-error { font-size: 0.9rem; }
.sign-in button { justify-self: start; }
.sign-in button:disabled { opacity: 0.6; cursor: progress; }
.who { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 0 0 12px; color: #5b6472; }
.notice { background: #fff6dd; border-radius: 8px; padding: 8px 12px; margin: 0 0 12px; }
`;

// Steps 1 and 2: the page is the form, and who signed in
const APP_FORM = `import { useState } from 'react';
import { SignInForm } from './SignInForm.jsx';
import { readClaims, signInWithPassword } from './cognito.js';

export default function App() {
  // Who signed in: their email address, read from the ID token
  const [email, setEmail] = useState(null);

  // What the form calls with its values. Cognito says no by throwing an Error.
  async function signIn(address, password) {
    const tokens = await signInWithPassword(address, password);
    setEmail(readClaims(tokens.idToken).email);
  }

  return (
    <main>
      <h1>AWS flashcards</h1>
      <section className="panel">
        {email ? <p className="who" id="who">Signed in as {email}.</p> : <SignInForm onSignIn={signIn} />}
      </section>
    </main>
  );
}
`;

// Steps 3 to 5: the decks, for signed-in people only
export const APP = `import { useState } from 'react';
import { AuthProvider, RequireAuth, useAuth } from './AuthProvider.jsx';
import { DeckView } from './DeckView.jsx';

// The decks the API has. Picking one changes deckId; DeckView loads it.
const DECKS = [
${DECKS.map((d) => `  { id: '${d.id}', title: '${d.title}' },`).join('\n')}
];

export default function App() {
  return (
    <AuthProvider>
      <main>
        <h1>AWS flashcards</h1>
        <RequireAuth>
          <Flashcards />
        </RequireAuth>
      </main>
    </AuthProvider>
  );
}

// Only ever shown to someone signed in: RequireAuth sees to that
function Flashcards() {
  const { user, signOut } = useAuth();
  const [deckId, setDeckId] = useState('storage');
  return (
    <>
      <p className="who">
        Signed in as {user.email}.
        <button id="sign-out" type="button" onClick={signOut}>Sign out</button>
      </p>
      <nav className="decks" aria-label="Decks">
        {DECKS.map((d) => (
          <button key={d.id} id={\`deck-\${d.id}\`} aria-pressed={d.id === deckId} onClick={() => setDeckId(d.id)}>
            {d.title}
          </button>
        ))}
      </nav>
      <section className="panel">
        <DeckView deckId={deckId} />
      </section>
    </>
  );
}
`;

// Stage 1: a controlled, accessible form -----------------------------------------

export const SIGNIN_1_STARTER = `// The sign-in form. App passes onSignIn(email, password), which does the signing in.
// TODO 1: make both inputs controlled: keep each value in state, and give the
//         input value={...} and onChange={...}.
// TODO 2: give each input a label: <label htmlFor="email">Email</label>.
// TODO 3: on submit, stop the browser's own submit (it reloads the page). Then
//         check the values: an email address that looks like one, and a password.
//         - All good: onSignIn(email, password).
//         - Otherwise show each message in a <p id="email-error"> (or
//           "password-error") under its input, set aria-invalid and
//           aria-describedby on the input, and move focus to the first one
//           to fix.
export function SignInForm({ onSignIn }) {
  return (
    <form className="sign-in">
      <h2>Sign in</h2>
      <input id="email" type="email" autoComplete="username" />
      <input id="password" type="password" autoComplete="current-password" />
      <button type="submit">Sign in</button>
    </form>
  );
}
`;

const VALIDATE = `
// Loose on purpose: something before and after an @, and a dot in the domain.
// Cognito has the last word on what an address is.
const EMAIL =/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/;

// What's wrong with the values, field by field: {} when nothing is
function validate({ email, password }) {
  const errors = {};
  if (!email.trim()) errors.email = 'Enter your email address.';
  else if (!EMAIL.test(email.trim())) errors.email = 'Enter an email address like name@example.com.';
  if (!password) errors.password = 'Enter your password.';
  return errors;
}
`;

// One input with its label and its error, wired together by ids
const field = ({ id, label, type, autoComplete, value, set, ref }) => `      <div className="field">
        <label htmlFor="${id}">${label}</label>
        <input
          id="${id}"
          ref={${ref}}
          type="${type}"
          autoComplete="${autoComplete}"
          value={${value}}
          onChange={(e) => ${set}(e.target.value)}
          aria-invalid={errors.${id} ? true : undefined}
          aria-describedby={errors.${id} ? '${id}-error' : undefined}
        />
        {errors.${id} && <p id="${id}-error" className="field-error">{errors.${id}}</p>}
      </div>`;

const FIELDS = `${field({ id: 'email', label: 'Email', type: 'email', autoComplete: 'username', value: 'email', set: 'setEmail', ref: 'emailInput' })}
${field({ id: 'password', label: 'Password', type: 'password', autoComplete: 'current-password', value: 'password', set: 'setPassword', ref: 'passwordInput' })}`;

const signInForm = ({ imports, state, submit, extra = '', button }) => `import { ${imports} } from 'react';
${VALIDATE}
// The sign-in form. App passes onSignIn(email, password), which does the signing in.
export function SignInForm({ onSignIn }) {
  // Controlled inputs: state holds the values, the inputs show them
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
${state}  const emailInput = useRef(null);
  const passwordInput = useRef(null);

${submit}

  // noValidate: our messages instead of the browser's bubbles
  return (
    <form className="sign-in" onSubmit={handleSubmit} noValidate>
      <h2>Sign in</h2>
${FIELDS}
${extra}      ${button}
    </form>
  );
}
`;

const CHECK_VALUES = `    const found = validate({ email, password });
    setErrors(found);
    // Take the person to the first field to fix
    if (found.email) {
      emailInput.current.focus();
      return;
    }
    if (found.password) {
      passwordInput.current.focus();
      return;
    }`;

export const SIGNIN_1 = signInForm({
  imports: 'useRef, useState',
  state: '',
  submit: `  function handleSubmit(event) {
    // The browser's own submit would send the form and reload the page
    event.preventDefault();
${CHECK_VALUES}
    onSignIn(email.trim(), password);
  }`,
  button: '<button type="submit">Sign in</button>',
});

// Stage 2: one submit at a time, and Cognito's answer --------------------------------

export const SIGNIN_2_STARTER = SIGNIN_1.replace('export function SignInForm', `// TODO 1: while onSignIn is on its way, disable the button and make it say
//         Signing in…, so a second press can't sign in twice.
// TODO 2: onSignIn returns a Promise that rejects when Cognito says no. Catch
//         it and show error.message in <p className="form-error" role="alert">,
//         then let the person try again.
export function SignInForm`);

export const SIGNIN_2 = signInForm({
  imports: 'useRef, useState',
  state: `  // true while onSignIn is on its way; Cognito's answer when it said no
  const [submitting, setSubmitting] = useState(false);
  const [failure, setFailure] = useState(null);
`,
  submit: `  async function handleSubmit(event) {
    // The browser's own submit would send the form and reload the page
    event.preventDefault();
    if (submitting) return;
${CHECK_VALUES}
    setFailure(null);
    setSubmitting(true);
    try {
      await onSignIn(email.trim(), password);
    } catch (error) {
      // "Incorrect username or password.": Cognito never says which one
      setFailure(error.message);
    } finally {
      setSubmitting(false);
    }
  }`,
  extra: '      {failure && <p className="form-error" role="alert">{failure}</p>}\n',
  button: `<button type="submit" disabled={submitting}>
        {submitting ? 'Signing in…' : 'Sign in'}
      </button>`,
});

// Stage 3: the session in context, and a protected page ------------------------------

export const AUTH_3_STARTER = `import { createContext, useContext } from 'react';
import { readClaims, revokeToken, signInWithPassword } from './cognito.js';
import { SignInForm } from './SignInForm.jsx';

// The signed-in session, for every component under <AuthProvider>
const AuthContext = createContext(null);

// TODO 1: keep the session (what signInWithPassword returns) in state: memory,
//         not localStorage. Provide { user, accessToken, signIn, signOut }:
//         - user: readClaims(idToken) while signed in, else null
//         - signIn(email, password): signs in with Cognito and keeps the session
//         - signOut(): revokes the refresh token (revokeToken) and forgets the session
export function AuthProvider({ children }) {
  return <AuthContext value={null}>{children}</AuthContext>;
}

// TODO 2: return the context's value, and throw a clear Error when there is
//         none (a component outside <AuthProvider>).
export function useAuth() {
  return useContext(AuthContext);
}

// TODO 3: only signed-in people see the children. Everyone else gets
//         <SignInForm onSignIn={signIn} />.
export function RequireAuth({ children }) {
  return children;
}
`;

const authProvider = ({ imports, cognito, state, signIn, signOut, extra = '', provide, require }) => `import { ${imports} } from 'react';
import { ${cognito} } from './cognito.js';
import { SignInForm } from './SignInForm.jsx';

// The signed-in session, for every component under <AuthProvider>
const AuthContext = createContext(null);

// Keeps the tokens in memory (React state): gone when the page reloads, and never
// in storage, where they would outlive the tab
export function AuthProvider({ children }) {
  // { idToken, accessToken, refreshToken } while signed in, else null
  const [session, setSession] = useState(null);
${state}
${signIn}

${signOut}
${extra}
  const user = session ? readClaims(session.idToken) : null;
  const value = { ${provide} };
  return <AuthContext value={value}>{children}</AuthContext>;
}

// The session, in any component under <AuthProvider>
export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('useAuth() must be called inside <AuthProvider>.');
  return auth;
}

// Shows its children to a signed-in person only; everyone else gets the sign-in form
export function RequireAuth({ children }) {
${require}
}
`;

const SIGN_IN_3 = `  async function signIn(email, password) {
    setSession(await signInWithPassword(email, password));
  }`;

const SIGN_OUT_3 = `  function signOut() {
    // Tell Cognito the refresh token is done with (without waiting), and forget it all
    if (session) revokeToken(session.refreshToken).catch(() => {});
    setSession(null);
  }`;

const REQUIRE_3 = `  const { user, signIn } = useAuth();
  if (!user) return <SignInForm onSignIn={signIn} />;
  return children;`;

export const AUTH_3 = authProvider({
  imports: 'createContext, useContext, useState',
  cognito: 'readClaims, revokeToken, signInWithPassword',
  state: '',
  signIn: SIGN_IN_3,
  signOut: SIGN_OUT_3,
  provide: 'user, accessToken: session ? session.accessToken : null, signIn, signOut',
  require: REQUIRE_3,
});

// Stage 4: the access token on every request ----------------------------------------

const swap = (text, from, to) => {
  if (!text.includes(from)) throw new Error(`04-sign-in: "${from}" is not in the text`);
  return text.split(from).join(to);
};

const DECK_FETCH = 'fetch(`${API_URL}/decks/${deckId}`, { signal: AbortSignal.timeout(TIMEOUT_MS) })';

export const USEDECK_4_STARTER = swap(USEDECK, 'export function useDeck(deckId) {\n', `export function useDeck(deckId) {
  // TODO: the API now wants the signed-in person's access token with every
  //       request. Get it from useAuth() (import it from './AuthProvider.jsx'),
  //       send it as Authorization: Bearer <access token>, and list it in the
  //       effect's dependencies.
`);

export const USEDECK_4 = [
  ["import { API_URL } from './api.js';", "import { API_URL } from './api.js';\nimport { useAuth } from './AuthProvider.jsx';"],
  ['export function useDeck(deckId) {\n', 'export function useDeck(deckId) {\n  // The API wants the signed-in person\'s access token with every request\n  const { accessToken } = useAuth();\n'],
  ['whenever deckId or attempt changes', 'whenever deckId, attempt or the token changes'],
  [DECK_FETCH, `fetch(\`\${API_URL}/decks/\${deckId}\`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { Authorization: \`Bearer \${accessToken}\` },
    })`],
  ['  }, [deckId, attempt]);', '  }, [deckId, attempt, accessToken]);'],
].reduce((t, [from, to]) => swap(t, from, to), USEDECK);

// Stage 5: a 401, the refresh token, and signing out for good -------------------------

export const AUTH_5_STARTER = swap(AUTH_3, '  const user = session ? readClaims(session.idToken) : null;', `  // TODO 1: authFetch(url, options): fetch with Authorization: Bearer <access token>.
  //         On a 401, get new tokens with refreshTokens(refreshToken) (from
  //         cognito.js), keep them, and send the request once more. If the
  //         refresh fails too, sign out and keep the notice
  //         "Your session expired. Sign in again." for RequireAuth to show.
  //         Provide authFetch (and notice) in the value.
  // TODO 2: in RequireAuth, show the notice above the sign-in form.

  const user = session ? readClaims(session.idToken) : null;`);

export const USEDECK_5_STARTER = swap(USEDECK_4, '  const { accessToken } = useAuth();\n', `  const { accessToken } = useAuth();
  // TODO: fetch with authFetch from useAuth() instead, so a 401 is handled in
  //       one place, and list authFetch in the effect's dependencies.
`);

const AUTH_FETCH = `
  // fetch with the access token. A 401 means the token ran out (or was
  // refused): get new tokens with the refresh token and send the request once
  // more. If the refresh fails too, the session is over: sign out and say why.
  // Only for your own API's addresses: the token must never go anywhere else.
  const authFetch = useCallback(async (url, options = {}) => {
    if (!session) throw new Error('Not signed in.');
    const send = (accessToken) => fetch(url, { ...options, headers: { ...options.headers, Authorization: \`Bearer \${accessToken}\` } });
    const response = await send(session.accessToken);
    if (response.status !== 401) return response;
    let fresh;
    try {
      fresh = await refreshTokens(session.refreshToken);
    } catch {
      setSession(null);
      setNotice('Your session expired. Sign in again.');
      throw new Error('Your session expired.');
    }
    const next = { ...session, ...fresh };
    // Unless the person signed out while the refresh was on its way
    setSession((current) => (current === session ? next : current));
    // Once only: a second 401 goes back to the caller as it is
    return send(next.accessToken);
  }, [session]);
`;

export const AUTH_5 = authProvider({
  imports: 'createContext, useCallback, useContext, useState',
  cognito: 'readClaims, refreshTokens, revokeToken, signInWithPassword',
  state: '  // Why the person was signed out, for the sign-in form\n  const [notice, setNotice] = useState(null);\n',
  signIn: `  async function signIn(email, password) {
    setSession(await signInWithPassword(email, password));
    setNotice(null);
  }`,
  signOut: SIGN_OUT_3,
  extra: AUTH_FETCH,
  provide: 'user, signIn, signOut, authFetch, notice',
  require: `  const { user, signIn, notice } = useAuth();
  if (!user) {
    return (
      <>
        {notice && <p className="notice" role="status">{notice}</p>}
        <SignInForm onSignIn={signIn} />
      </>
    );
  }
  return children;`,
});

export const USEDECK_5 = [
  ["import { API_URL } from './api.js';\nimport { useAuth } from './AuthProvider.jsx';", "import { API_URL } from './api.js';\nimport { useAuth } from './AuthProvider.jsx';"],
  ['  // The API wants the signed-in person\'s access token with every request\n  const { accessToken } = useAuth();\n', '  // fetch with the access token, and a 401 handled: see AuthProvider.jsx\n  const { authFetch } = useAuth();\n'],
  ['whenever deckId, attempt or the token changes', 'whenever deckId, attempt or the session changes'],
  [`fetch(\`\${API_URL}/decks/\${deckId}\`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { Authorization: \`Bearer \${accessToken}\` },
    })`, 'authFetch(`${API_URL}/decks/${deckId}`, { signal: AbortSignal.timeout(TIMEOUT_MS) })'],
  ['  }, [deckId, attempt, accessToken]);', '  }, [deckId, attempt, authFetch]);'],
].reduce((t, [from, to]) => swap(t, from, to), USEDECK_4);

// ---------------------------------------------------------------------------
// Steps' files: the learner's file(s) first, then the page around them
// ---------------------------------------------------------------------------

const formFiles = (signIn) => [
  { path: 'SignInForm.jsx', starter: signIn },
  { path: 'App.jsx', starter: APP_FORM },
  { path: 'cognito.js', starter: COGNITO_JS },
  { path: 'main.jsx', starter: MAIN },
  { path: 'index.html', starter: HTML },
  { path: 'style.css', starter: CSS },
];

const deckFiles = ({ auth, useDeck, first = 'AuthProvider.jsx' }) => {
  const files = [
    { path: 'AuthProvider.jsx', starter: auth },
    { path: 'useDeck.js', starter: useDeck },
    { path: 'App.jsx', starter: APP },
    { path: 'SignInForm.jsx', starter: SIGNIN_2 },
    { path: 'DeckView.jsx', starter: DECKVIEW_5 },
    { path: 'CardList.jsx', starter: CARDLIST_4 },
    { path: 'cognito.js', starter: COGNITO_JS },
    { path: 'api.js', starter: API_JS },
    { path: 'main.jsx', starter: MAIN },
    { path: 'index.html', starter: HTML },
    { path: 'style.css', starter: CSS },
  ];
  const at = files.findIndex((f) => f.path === first);
  return [files[at], ...files.filter((_, i) => i !== at)];
};

export const FINAL = {
  'SignInForm.jsx': SIGNIN_2,
  'AuthProvider.jsx': AUTH_5,
  'useDeck.js': USEDECK_5,
  'App.jsx': APP,
  'cognito.js': COGNITO_JS_VITE,
  'style.css': CSS,
};

// ---------------------------------------------------------------------------
// Probes. Each reads the page the same way; `stage` picks what it tries.
// ---------------------------------------------------------------------------

const PRELUDE = `const COGNITO = ${JSON.stringify(COGNITO)};
const API = ${JSON.stringify(API)};
const EMAIL = ${JSON.stringify(EMAIL)};
const PASSWORD = ${JSON.stringify(PASSWORD)};
const TITLES = ${JSON.stringify(TITLES)};
const log = practice.fetchLog;
const pool = () => globalThis.__practiceCognito || { issued: [], revoked: [], refresh: {} };
const bodyOf = (e) => { try { return JSON.parse(e.body); } catch (err) { return null; } };
const cognito = (op) => log.filter((e) => e.url.indexOf(COGNITO) === 0 && String((e.sent || {})['x-amz-target'] || '').split('.').pop() === op).map(bodyOf);
const signIns = () => cognito('InitiateAuth').filter((b) => b && b.AuthFlow === 'USER_PASSWORD_AUTH');
const refreshes = () => cognito('InitiateAuth').filter((b) => b && b.AuthFlow === 'REFRESH_TOKEN_AUTH');
const deckCalls = () => log.filter((e) => e.url.indexOf(API + '/decks/') === 0);
const submitButton = () => document.querySelector('form button:not([type]), form button[type="submit"], form input[type="submit"]');
// Where the page sent focus (a frame that isn't in front may not take it for real)
let focused = null;
const realFocus = HTMLElement.prototype.focus;
HTMLElement.prototype.focus = function focus(...args) { focused = this; return realFocus.apply(this, args); };
const focusedId = () => { const el = focused || document.activeElement; return el && el !== document.body ? el.id || el.tagName.toLowerCase() : null; };
const signInWith = async (email, password) => {
  await practice.type('#email', email);
  await practice.type('#password', password);
  return practice.submit('form');
};
const shows = (id) => () => practice.text('h2') === TITLES[id];
const failed = () => practice.exists('.error');
const pick = (id) => practice.click('#deck-' + id);
const look = () => ({
  title: practice.text('h2'), status: practice.text('.status'), error: practice.text('.error'),
  rows: practice.all('ul.card-list > li').map((li) => li.dataset.id), form: practice.exists('#email'),
  who: practice.text('.who'), notice: practice.all('p').map((p) => p.textContent.trim()).find((t) => /expired/i.test(t)) || null,
});
// Every string React keeps for the page: state, refs, memos and props of what is on screen
const reactStrings = () => {
  const root = document.getElementById('root');
  const key = root && Object.keys(root).find((k) => k.indexOf('__reactContainer$') === 0);
  const host = key ? root[key] : null;
  const top = host && host.stateNode && host.stateNode.current ? host.stateNode.current : host;
  const out = [];
  const seen = new Set();
  const SKIP = { _owner: 1, return: 1, child: 1, sibling: 1, alternate: 1, stateNode: 1, _debugOwner: 1, _store: 1, _debugStack: 1, _debugTask: 1 };
  const collect = (v, depth) => {
    if (v === null || v === undefined || depth > 8) return;
    if (typeof v === 'string') { out.push(v); return; }
    if (typeof v !== 'object' || seen.has(v) || v instanceof Node) return;
    seen.add(v);
    for (const k of Object.keys(v)) { if (!SKIP[k]) { try { collect(v[k], depth + 1); } catch (e) { /* a getter */ } } }
  };
  const stack = top ? [top] : [];
  while (stack.length) {
    const f = stack.pop();
    collect(f.memoizedState, 0);
    collect(f.memoizedProps, 0);
    if (f.child) stack.push(f.child);
    if (f.sibling) stack.push(f.sibling);
  }
  return out;
};
// Where a token can be found outside React: storage, cookies, window
const tokenPlaces = (tokens) => {
  const has = (text) => typeof text === 'string' && tokens.some((t) => t && text.indexOf(t) >= 0);
  const places = [];
  try { for (const k of Object.keys(localStorage)) if (has(localStorage.getItem(k))) places.push('localStorage'); } catch (e) { /* none */ }
  try { for (const k of Object.keys(sessionStorage)) if (has(sessionStorage.getItem(k))) places.push('sessionStorage'); } catch (e) { /* none */ }
  try { if (has(document.cookie)) places.push('a cookie'); } catch (e) { /* none */ }
  for (const k of Object.keys(window)) {
    if (k === '__practiceCognito') continue;
    try {
      const v = window[k];
      if (has(v) || (v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype && has(JSON.stringify(v)))) places.push('window.' + k);
    } catch (e) { /* not readable */ }
  }
  return [...new Set(places)];
};
const tokensOf = () => pool().issued.flatMap((r) => [r.id, r.access, r.refresh]).filter(Boolean);
`;

// Stage 1 and 2: the form ------------------------------------------------------

const FORM_LOOK = `const field = (id) => {
  const el = practice.$('#' + id);
  if (!el) return null;
  const propsKey = Object.keys(el).find((k) => k.indexOf('__reactProps$') === 0);
  const props = propsKey ? el[propsKey] : {};
  const ids = (el.getAttribute('aria-describedby') || '').split(/\\s+/).filter(Boolean);
  return {
    value: el.value,
    labels: el.labels ? [...el.labels].map((l) => l.textContent.trim()) : [],
    ariaLabel: el.getAttribute('aria-label'),
    controlled: props.value !== undefined && props.value !== null,
    onChange: typeof props.onChange === 'function',
    invalid: el.getAttribute('aria-invalid'),
    described: ids.map((i) => { const d = document.getElementById(i); return d ? d.textContent.trim() : null; }),
  };
};
const formLook = () => ({ email: field('email'), password: field('password'), focus: focusedId(), signIns: signIns().length, who: practice.text('#who') });
const tryForm = async (fill) => {
  await fill();
  focused = null;
  const prevented = await practice.submit('form');
  await practice.settle(40, 600);
  return { prevented, ...formLook() };
};`;

export const PROBE_FORM_1 = `${PRELUDE}${FORM_LOOK}
const s = { stage: 1, form: practice.exists('form'), start: formLook() };
if (!s.form || !s.start.email || !s.start.password) return s;
// 1. Nothing typed
s.empty = await tryForm(async () => {});
if (!s.empty.prevented) return s;
// 2. Typed into the email field, not an address (no @), and still no password
s.bad = await tryForm(() => practice.type('#email', 'ana.example.com'));
// 3. A good address, no password: the password is the first thing to fix
s.noPassword = await tryForm(() => practice.type('#email', EMAIL));
// 4. All good
s.good = await tryForm(() => practice.type('#password', PASSWORD));
await practice.until(() => practice.exists('#who'), 1500);
s.done = { who: practice.text('#who'), sent: signIns().map((b) => b.AuthParameters || {}) };
return s;`;

export const PROBE_FORM_2 = `${PRELUDE}${FORM_LOOK}
const s = { stage: 2, form: practice.exists('form'), start: formLook() };
if (!s.form || !s.start.email || !s.start.password) return s;
await practice.type('#email', EMAIL);
await practice.type('#password', 'not-the-password');
s.prevented = await practice.submit('form');
if (!s.prevented) return s;
// While Cognito answers (150 ms here)
const button = () => submitButton();
// :disabled also sees a button in a <fieldset disabled>
const off = () => !!(button() && button().matches(':disabled'));
s.during = { button: !!button(), disabled: off(), text: button() ? button().textContent.trim() || button().value || '' : null };
// A double-click, as an impatient person would: the first click is the submit above
if (button()) button().click();
await practice.wait(20);
if (button()) button().click();
const pageText = () => (document.getElementById('root') || document.body).textContent;
await practice.until(() => /incorrect/i.test(pageText()), 1500);
await practice.settle(40, 800);
const alertText = () => {
  const el = practice.all('[role="alert"], [aria-live]').find((e) => /incorrect/i.test(e.textContent));
  return el ? el.textContent.trim() : null;
};
s.failed = {
  requests: signIns().length, alert: alertText(), shown: /incorrect username or password/i.test(pageText()),
  disabled: off(), email: practice.$('#email') ? practice.$('#email').value : null, who: practice.exists('#who'),
};
// Then the right password
await practice.type('#password', PASSWORD);
s.again = await practice.submit('form');
await practice.until(() => practice.exists('#who'), 2000);
s.done = { who: practice.text('#who'), requests: signIns().length };
return s;`;

// Stage 3 to 5: the decks behind sign-in ------------------------------------------

export const PROBE_AUTH = (stage) => `${PRELUDE}
const s = { stage: ${stage} };
// Signed out: give a page that shows the decks too soon the time to ask for one
await practice.settle(40, 500);
s.before = { form: practice.exists('#email'), list: practice.exists('ul.card-list'), decks: deckCalls().length, buttons: practice.exists('#deck-storage') };
if (!s.before.form) return s;
s.prevented = await signInWith(EMAIL, PASSWORD);
await practice.until(() => shows('storage')() || failed(), 2500);
await practice.wait(60);
s.signedIn = look();
s.signIns = signIns().length;
s.places = tokenPlaces(tokensOf());
s.headers = deckCalls().map((e) => (e.sent || {}).authorization || null);
s.issued = pool().issued.map((r) => ({ id: r.id, access: r.access, refresh: r.refresh }));
// Left alone, the page shouldn't ask again (deck shown or not: a loop can keep it from showing)
const quiet = deckCalls().length;
await practice.wait(250);
s.loop = deckCalls().length - quiet;
if (s.loop > 2 || !shows('storage')()) return s;
${stage === 3 ? `// Sign out
const secrets = tokensOf();
const refreshToken = pool().issued[0] && pool().issued[0].refresh;
if (!practice.exists('#sign-out')) return s;
await practice.click('#sign-out');
await practice.settle(40, 800);
const kept = reactStrings().filter((v) => secrets.some((t) => v.indexOf(t) >= 0));
s.signedOut = {
  look: look(), revoked: cognito('RevokeToken').map((b) => b && b.Token), wanted: refreshToken,
  kept: kept.length, places: tokenPlaces(secrets),
};
// And in again
await signInWith(EMAIL, PASSWORD);
await practice.until(shows('storage'), 2500);
s.again = look();` : ''}${stage === 4 ? `await pick('compute');
await practice.until(() => shows('compute')() || failed(), 1500);
s.compute = look();
s.computeHeaders = deckCalls().filter((e) => e.url.indexOf('/decks/compute') > 0).map((e) => (e.sent || {}).authorization || null);` : ''}${stage === 5 ? `// An hour on, by the API's clock: the access token has run out (the page's clock doesn't know)
pool().skew = 3700 * 1000;
let mark = { log: log.length, refreshes: refreshes().length };
await pick('compute');
await practice.until(() => shows('compute')() || failed() || practice.exists('#email'), 2500);
await practice.wait(200);
const after = (m) => log.slice(m.log).filter((e) => e.url.indexOf(API + '/decks/') === 0).map((e) => ({ auth: (e.sent || {}).authorization || null, result: e.result }));
s.expired = { look: look(), refreshes: refreshes().slice(mark.refreshes), calls: after(mark) };
if (s.expired.refreshes.length > 3 || !shows('compute')()) return s;
// Still within the new tokens' hour: the next deck needs no refresh
mark = { log: log.length, refreshes: refreshes().length };
await pick('networking');
await practice.until(() => shows('networking')() || failed() || practice.exists('#email'), 2000);
await practice.wait(60);
s.next = { look: look(), refreshes: refreshes().length - mark.refreshes, calls: after(mark) };
// Weeks on: the refresh token has run out too
pool().refreshDead = true;
pool().skew += 7200 * 1000;
mark = { log: log.length, refreshes: refreshes().length };
await pick('security');
await practice.until(() => practice.exists('#email') || failed() || shows('security')(), 2500);
await practice.wait(250);
s.dead = { look: look(), refreshes: refreshes().slice(mark.refreshes).length, calls: after(mark) };
if (!s.dead.look.form) return s;
// And in again
pool().refreshDead = false;
await signInWith(EMAIL, PASSWORD);
await practice.until(shows('storage'), 2500);
s.again = look();
// A sign-out of their own choosing: no "expired" notice from before
if (practice.exists('#sign-out')) {
  await practice.click('#sign-out');
  await practice.settle(40, 600);
  s.out = look();
}` : ''}
return s;`;

// ---------------------------------------------------------------------------
// Checks. Feedback is plain text (no Markdown).
// ---------------------------------------------------------------------------

const stripComments = (text) => (text || '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const codeOf = (files, paths) => paths.map((p) => stripComments(files && files[p])).join('\n');

const pageError = (result, files) => {
  if (!result.loaded) return 'The page didn\'t load. Look at the first error in the console under the preview.';
  if (!result.errors.length) return null;
  const text = result.errors[0].text;
  const first = text.split('\n')[0];
  // useDeck asked the context for a name it doesn't provide
  if (/reading '(accessToken|idToken|refreshToken)'/.test(text) && /\{[^}]*\bsession\b[^}]*\}\s*=\s*useAuth\(\)/.test(codeOf(files, ['useDeck.js']))) {
    return `The page has an error: ${first} useDeck takes session from useAuth(), but AuthProvider's value has no session: it provides user, accessToken, signIn and signOut. Take the token itself: const { accessToken } = useAuth();`;
  }
  if (/Incorrect username or password/.test(text)) {
    return `The page has an error: ${first} That is Cognito saying no to a wrong password: onSignIn rejected, and nothing caught it. Await it in try / catch, and show error.message in the form.`;
  }
  if (/destructure|reading '(user|email|accessToken|authFetch|signIn|signOut)'/.test(text) && /null|undefined/.test(text)) {
    return `The page has an error: ${first} A component read the session from useAuth() and got nothing. AuthProvider must provide a value, { user, accessToken, signIn, signOut }, and RequireAuth must show the sign-in form, not its children, while user is null.`;
  }
  if (/authFetch is not a function/.test(text)) return `The page has an error: ${first} useDeck asks useAuth() for authFetch: put authFetch in AuthProvider's value.`;
  if (/must be called inside <AuthProvider>|inside <AuthProvider>/.test(text)) return `The page has an error: ${first} A component called useAuth() outside <AuthProvider>.`;
  return `The page has an error: ${text}`;
};
const unread = (probe, probeError) => (probeError || !probe ? `The check couldn't read the page (${probeError || 'no answer'}). Run the page and try again.` : null);

const RELOAD = 'Submitting the form would reload the page: the browser sends a form to its address unless the submit event\'s default is prevented. Handle onSubmit on the <form>, and call event.preventDefault() first. (A function in the form\'s action prop, React 19\'s way, does this for you.)';
const NEEDS_FIELDS = 'The form needs an input with id="email" and one with id="password", inside the <form>.';

const labelFeedback = (f, id, name) => {
  if (f.labels.length) return null;
  return `The ${name} input has no label, so a screen reader announces only "edit text", and clicking the word doesn't focus the field. Add <label htmlFor="${id}">${name[0].toUpperCase()}${name.slice(1)}</label> (or put the input inside the label).${f.ariaLabel ? ' aria-label names it for screen readers, but nobody else can see it.' : ''}`;
};

const errorFeedback = (f, id, what) => {
  if (f.invalid !== 'true') return `${what}, the ${id} input should say it's wrong: aria-invalid={true} (it is ${f.invalid === null ? 'missing' : `"${f.invalid}"`}).`;
  if (!f.described.length) return `${what}, the ${id} input is marked invalid, but nothing says why. Show the message in an element with an id, and point to it: aria-describedby="${id}-error".`;
  if (f.described.some((d) => d === null)) return `The ${id} input's aria-describedby names an id that isn't on the page. Use the id of the element that shows the message, and render it while the error is there.`;
  if (!f.described.join('').trim()) return `${what}, the ${id} input points to its message with aria-describedby, but the message is empty.`;
  return null;
};

const formStart = ({ result, probe, probeError, files }) => {
  const err = pageError(result, files) || unread(probe, probeError);
  if (err) return err;
  if (!probe.form || !probe.start.email || !probe.start.password) return NEEDS_FIELDS;
  return null;
};

const danglingIds = (...looks) => looks.some((l) => l && [l.email, l.password].some((f) => f && f.described.some((d) => d === null)));

const checkForm1 = (args) => {
  const early = args.probe && args.probe.empty && args.probe.empty.prevented;
  if (early && (args.probe.empty.signIns || (args.probe.bad && args.probe.bad.signIns))) {
    return 'The form called onSignIn while a field was empty or wrong. Check the values first, show what is wrong, and call onSignIn only when there is nothing to fix.';
  }
  const start = formStart(args);
  if (start) return start;
  const s = args.probe;
  if (!s.empty.prevented) return RELOAD;
  const label = labelFeedback(s.start.email, 'email', 'email') || labelFeedback(s.start.password, 'password', 'password');
  if (label) return label;
  for (const [id, f] of [['email', s.start.email], ['password', s.start.password]]) {
    if (!f.controlled || !f.onChange) {
      return `The ${id} input isn't controlled: ${!f.controlled ? 'it has no value prop' : 'it has value but no onChange'}. Keep it in state, const [${id}, set${id[0].toUpperCase()}${id.slice(1)}] = useState(''), and give the input value={${id}} and onChange={(e) => set${id[0].toUpperCase()}${id.slice(1)}(e.target.value)}.`;
    }
  }
  if (s.bad.email.value !== 'ana.example.com') return `Typing into the email field didn't change it (it shows ${JSON.stringify(s.bad.email.value)}). onChange must set the state that value reads.`;
  if (danglingIds(s.start, s.empty, s.bad, s.noPassword, s.good)) {
    return 'An input\'s aria-describedby names an id that isn\'t on the page. Set aria-describedby only while the message is shown, with the id of the element that shows it.';
  }
  if (s.empty.signIns || s.bad.signIns || s.noPassword.signIns) {
    return 'The form called onSignIn while a field was empty or wrong. Check the values first, show what is wrong, and call onSignIn only when there is nothing to fix.';
  }
  const empty = errorFeedback(s.empty.email, 'email', 'After submitting an empty form') || errorFeedback(s.empty.password, 'password', 'After submitting an empty form');
  if (empty) return empty;
  if (s.empty.focus !== 'email') {
    return `After submitting an empty form, focus should move to the first field to fix, the email (it is ${s.empty.focus ? `on ${s.empty.focus}` : 'nowhere'}). Keep a ref to the input, useRef(null) and ref={emailInput}, and call emailInput.current.focus() when its value is wrong.`;
  }
  const bad = errorFeedback(s.bad.email, 'email', '"ana.example.com" isn\'t an email address (it has no @), so');
  if (bad) return bad;
  // An empty message element that stays on the page is no message
  if (s.noPassword.email.invalid === 'true' || s.noPassword.email.described.join('').trim()) {
    return 'Once the email address is right, its error should go: aria-invalid and aria-describedby off, and the message gone. Work the errors out again on every submit.';
  }
  const pw = errorFeedback(s.noPassword.password, 'password', 'With a good address and no password');
  if (pw) return pw;
  if (s.noPassword.focus !== 'password') {
    return `With a good address and no password, focus should move to the password, the first field to fix now (it is ${s.noPassword.focus ? `on ${s.noPassword.focus}` : 'nowhere'}).`;
  }
  if ((s.good.password && s.good.password.invalid === 'true') || (s.good.email && s.good.email.invalid === 'true')) return 'With both fields right, no field should still be marked aria-invalid.';
  if (!s.done.sent.length) return 'With a good address and a password, the form should call onSignIn(email, password).';
  if (s.done.sent.length > 1) return `One submit signed in ${s.done.sent.length} times. Call onSignIn once per submit.`;
  const sent = s.done.sent[0];
  if (sent.USERNAME !== 'ana@example.com' || sent.PASSWORD !== 'Practice-Passw0rd!') {
    return `onSignIn got ${JSON.stringify(sent.USERNAME)} and a password of ${String(sent.PASSWORD || '').length} characters. Pass it the two values the person typed: onSignIn(email, password).`;
  }
  if (!/ana@example\.com/.test(s.done.who || '')) return 'Signed in, but the page doesn\'t say so. Look at the console under the preview.';
  return true;
};

const checkForm2 = (args) => {
  const start = formStart(args);
  if (start) return start;
  const s = args.probe;
  if (s.prevented === false) return RELOAD;
  if (!s.during.button) return 'The form needs its submit button: <button type="submit">Sign in</button>.';
  if (s.failed.requests > 1) {
    return `A quick second press signed in ${s.failed.requests} times: each press sent the password to Cognito again. While the first is on its way, disable the button: keep submitting in state, set it to true before you await onSignIn, and give the button disabled={submitting}.`;
  }
  if (!s.during.disabled) {
    return 'While signing in, the button should be disabled (disabled={submitting}), so the person sees it is working and can\'t press it again. Set submitting to true before you await onSignIn.';
  }
  if (!/signing in/i.test(s.during.text || '')) {
    return `While signing in, the button is disabled but still says ${JSON.stringify(s.during.text)}. Make it say Signing in…, so the person knows it is working: {submitting ? 'Signing in…' : 'Sign in'}.`;
  }
  if (!s.failed.shown) {
    return 'Cognito answered "Incorrect username or password." and the form doesn\'t show it. await onSignIn(...) in a try block, and in catch keep error.message in state and show it in the form.';
  }
  if (!s.failed.alert) {
    return 'The form shows Cognito\'s message, but a screen reader won\'t announce it. Put it in an element with role="alert": <p className="form-error" role="alert">{failure}</p>.';
  }
  if (s.failed.disabled) return 'After Cognito said no, the button stays disabled, so the person can\'t try again. Set submitting back to false when onSignIn fails (a finally block does it either way).';
  if (s.failed.email !== 'ana@example.com') return 'After a wrong password, keep the email address the person typed: only the password was wrong (or the address: Cognito doesn\'t say which).';
  if (!s.again) return RELOAD;
  if (!/ana@example\.com/.test(s.done.who || '')) return 'With the right password, signing in should work and the page should say "Signed in as ana@example.com.". Look at the console under the preview.';
  return true;
};

// Steps 3 to 5 ---------------------------------------------------------------------

const authStart = ({ result, probe, probeError, files }) => {
  const err = pageError(result, files) || unread(probe, probeError);
  if (err) return err;
  const s = probe;
  if (s.before.list || s.before.decks || s.before.buttons) {
    return `Before anyone signed in, the page ${s.before.decks ? 'asked the API for a deck' : 'showed the decks'}. RequireAuth must show the sign-in form instead of its children while user is null, so the deck page never appears (or asks for anything) for someone signed out.`;
  }
  if (!s.before.form) return 'Signed out, the page should show the sign-in form: RequireAuth returns <SignInForm onSignIn={signIn} /> while user is null.';
  if (s.prevented === false) return RELOAD;
  if (!s.signIns) return 'Submitting the sign-in form didn\'t sign in with Cognito. Pass RequireAuth\'s form the context\'s signIn, and make signIn call signInWithPassword(email, password).';
  return null;
};

const STORAGE_TIP = (places) => `The tokens are in ${places.join(' and ')}. This tutorial keeps them in memory, in AuthProvider's state: any script that runs on the page can read storage, and a token there outlives the tab. Keep the session in useState only.`;

const checkSignedIn = (s) => {
  if (s.signedIn.form) {
    return 'After signing in, the sign-in form is still there. Keep what signInWithPassword returns in AuthProvider\'s state, and give user from readClaims(session.idToken): RequireAuth shows its children once user is set.';
  }
  if (!/ana@example\.com/.test(s.signedIn.who || '')) {
    return `Signed in, but the page should say "Signed in as ana@example.com." (it says ${JSON.stringify(s.signedIn.who)}). user is what the ID token says: readClaims(session.idToken), whose email is the address.`;
  }
  return null;
};

const LOOP = (n) => `Signed in and left alone, the page asked the API for the deck ${n} more times in a quarter of a second, and kept going. Something in useDeck's effect dependencies is new on every render: a function or an object made while rendering. A function from the context must keep its identity until the session changes: useCallback(async (url, options) => { ... }, [session]).`;

// A module-level variable that signIn fills: React's state is cleared on sign-out,
// but a copy there would live on, and the check can't see it in the page.
const moduleCopy = (files) => {
  const code = codeOf(files, ['AuthProvider.jsx']);
  const names = [...code.matchAll(/^(?:let|var)\s+([A-Za-z_$][\w$]*)/gm)].map((m) => m[1]);
  return names.find((n) => new RegExp(`(^|[^\\w$])${n.split('$').join('\\$')}\\s*=\\s*(?:await\\s+)?(?:signInWithPassword|refreshTokens)\\b`).test(code)) || null;
};

const checkAuth3 = (args) => {
  const start = authStart(args);
  if (start) return start;
  const s = args.probe;
  const signed = checkSignedIn(s);
  if (signed) return signed;
  if (s.places.length) return STORAGE_TIP(s.places);
  if (s.loop > 2) return LOOP(s.loop);
  if (s.signedIn.title !== TITLES.storage) return `Signed in, "${TITLES.storage}" should show. It shows ${JSON.stringify(s.signedIn.error || s.signedIn.status || s.signedIn.title)}.`;
  if (!s.signedOut) return 'Signed in, the page needs its Sign out button (App has it): it calls the context\'s signOut.';
  const out = s.signedOut;
  if (!out.look.form || out.look.rows.length) return 'After Sign out, the decks should go and the sign-in form come back: signOut sets the session to null.';
  if (out.kept) return 'After Sign out the page shows the form, but React still holds the tokens (in state, a ref or a memo). Forget them: setSession(null) in signOut, and keep no copy anywhere else.';
  const copy = moduleCopy(args.files);
  if (copy) return `AuthProvider.jsx keeps the tokens in ${copy}, a variable outside any component: sign-out forgets the session in state, but that copy lives on until the page reloads. Keep the session in AuthProvider's state only.`;
  if (out.places.length) return STORAGE_TIP(out.places);
  if (!out.revoked.length) {
    return 'Sign out forgets the tokens in this tab, but Cognito would still accept the refresh token for weeks. Call revokeToken(session.refreshToken) in signOut (no need to wait for it: .catch(() => {}) so a failure isn\'t an unhandled error).';
  }
  if (!out.revoked.includes(out.wanted)) return 'signOut revoked something else: pass revokeToken the session\'s refreshToken.';
  if (!s.again || s.again.title !== TITLES.storage) return 'After signing out, signing in again should show the decks again.';
  return true;
};

const tokenKind = (header, issued) => {
  if (!header) return 'none';
  const token = header.replace(/^Bearer /, '');
  if (issued.some((r) => r.access === token)) return /^Bearer [^\s]+$/.test(header) ? 'access' : 'access-raw';
  if (issued.some((r) => r.id === token)) return 'id';
  if (issued.some((r) => r.refresh === token)) return 'refresh';
  if (/undefined|null/.test(header)) return 'empty';
  return 'other';
};

const headerFeedback = (kind, header) => ({
  none: 'The API answered 401 Unauthorized: the request had no token. API Gateway\'s JWT authorizer refuses it before your function runs. Send it in a header: headers: { Authorization: `Bearer ${accessToken}` }, with accessToken from useAuth().',
  empty: `The request's Authorization header was ${JSON.stringify(header)}: there was no token in it. Take accessToken from useAuth() inside useDeck, and use it in the header.`,
  id: 'The request carried the ID token, and the API refused it. The route requires the scope aws.cognito.signin.user.admin, and only the access token carries scopes. The ID token says who the person is, for the page; send the access token to APIs.',
  refresh: 'The request carried the refresh token: only Cognito takes that one, to make new tokens. Send the access token.',
  'access-raw': 'The header carries the access token, but write it the standard way: Authorization: Bearer <access token>, with one space. (API Gateway also takes the token alone; other APIs don\'t.)',
  other: `The Authorization header was ${JSON.stringify(String(header).slice(0, 40))}…, which isn't the access token Cognito gave. Send Bearer and the session's accessToken.`,
}[kind]);

const checkToken4 = (args) => {
  const start = authStart(args);
  if (start) return start;
  const s = args.probe;
  const signed = checkSignedIn(s);
  if (signed) return signed;
  const headers = [...s.headers, ...(s.computeHeaders || [])];
  const bad = headers.map((h) => [tokenKind(h, s.issued), h]).find(([k]) => k !== 'access');
  if (bad) return headerFeedback(bad[0], bad[1]);
  if (!headers.length) return 'The page never asked the API for a deck after signing in.';
  if (s.loop > 2) return LOOP(s.loop);
  const deck = codeOf(args.files, ['useDeck.js']);
  const deps = [...deck.matchAll(/\}\s*,\s*\[([^\]]*)\]\s*\)/g)].map((m) => m[1]);
  if (/\{\s*accessToken\s*\}\s*=\s*useAuth\(\)/.test(deck) && deps.length && !deps.some((d) => /\baccessToken\b/.test(d))) {
    return 'useDeck\'s effect uses accessToken, but its dependency list doesn\'t name it, so after a new sign-in or a refresh the effect would keep the old token. List it: [deckId, attempt, accessToken].';
  }
  if (s.signedIn.title !== TITLES.storage) return `Signed in, "${TITLES.storage}" should show. It shows ${JSON.stringify(s.signedIn.error || s.signedIn.status || s.signedIn.title)}.`;
  if (s.compute.title !== TITLES.compute) return `Picking "${TITLES.compute}" should show it, with the token sent again. It shows ${JSON.stringify(s.compute.error || s.compute.status || s.compute.title)}.`;
  if (s.places.length) return STORAGE_TIP(s.places);
  return true;
};

const checkRefresh5 = (args) => {
  const start = authStart(args);
  if (start) return start;
  const s = args.probe;
  const signed = checkSignedIn(s);
  if (signed) return signed;
  const first = s.headers.map((h) => [tokenKind(h, s.issued), h]).find(([k]) => k !== 'access');
  if (first) return headerFeedback(first[0], first[1]);
  if (s.loop > 2) return LOOP(s.loop);
  if (s.signedIn.title !== TITLES.storage) return `Signed in, "${TITLES.storage}" should show. It shows ${JSON.stringify(s.signedIn.error || s.signedIn.status || s.signedIn.title)}.`;
  const e = s.expired;
  const loop = (n) => `After a 401 the page asked Cognito for new tokens ${n} times, and kept going. Refresh once and send the request once more; if that also fails, stop. Retrying with the old session (a function that calls itself with the same tokens) never ends.`;
  if (e.refreshes.length > 3) return loop(e.refreshes.length);
  if (!e.refreshes.length) {
    if (e.look.form) return 'The access token ran out and the page signed the person out at once. The refresh token is there for this: on a 401, call refreshTokens(session.refreshToken), keep the new tokens and send the request once more. Sign out only when the refresh fails too.';
    return 'An hour later the API answered 401 (the access token ran out), and the page shows the error. On a 401, get new tokens with refreshTokens(session.refreshToken), keep them in the session and send the request once more. The page\'s own clock may still think the token is fine: clocks differ, so answer the 401, whatever exp says.';
  }
  if (e.refreshes.some((b) => !b || !b.AuthParameters || !b.AuthParameters.REFRESH_TOKEN)) return 'The refresh request had no refresh token: pass session.refreshToken to refreshTokens.';
  if (e.look.title !== TITLES.compute) {
    if (e.look.form) return 'The refresh worked, but the page signed out anyway. Keep the new tokens with the refresh token: setSession({ ...session, ...fresh }).';
    return `After refreshing, "${TITLES.compute}" should show: send the request again with the new access token (or let the new session run the effect again). The page shows ${JSON.stringify(e.look.error || e.look.status || e.look.title)}.`;
  }
  const n = s.next;
  if (n.refreshes || n.calls.some((c) => c.result === 401)) {
    return 'The refresh worked, but the next deck got a 401 again and needed another refresh: the new tokens weren\'t kept. Keep them in the session, setSession({ ...session, ...fresh }), so every request after the refresh sends the new access token.';
  }
  if (n.look.title !== TITLES.networking) return `After the refresh, picking "${TITLES.networking}" should show it. It shows ${JSON.stringify(n.look.error || n.look.status || n.look.title)}.`;
  const d = s.dead;
  if (d.refreshes > 3) return loop(d.refreshes);
  if (!d.look.form) {
    return `When the refresh token has run out too, Cognito says no to the refresh, and the person must sign in again: set the session to null and show the sign-in form, with a notice. The page shows ${JSON.stringify(d.look.error || d.look.status || d.look.title)}.`;
  }
  if (!d.look.notice) return 'Back at sign-in after the session ran out: say why above the form, "Your session expired. Sign in again.", so the person isn\'t left wondering.';
  if (!s.again || s.again.title !== TITLES.storage) return 'After the session expired, signing in again should show the decks.';
  if (s.out && s.out.notice) return 'After signing in again and then signing out on purpose, the old "session expired" notice is back. Clear the notice when sign-in succeeds.';
  return true;
};

// ---------------------------------------------------------------------------

const tutorial = {
  slug: 'forms-and-sign-in',
  number: 4,
  title: 'Forms, sign-in and protected pages',
  situation: 'The deck API from Tutorial 3 answers anyone who asks. The team wants decks for signed-in learners only, with Amazon Cognito accounts. You build the sign-in form properly (it is the first thing every learner touches), share the session with every component, put the access token on each request, keep people signed in when a token runs out, and sign them out for good when they ask.',
  level: 'Intermediate',
  hours: 4,
  free: false,
  skills: ['controlled inputs', 'form submission', 'validation', 'accessible errors', 'double submits', 'React context', 'custom hooks', 'protected pages', 'Bearer tokens', 'refresh tokens', 'sign-out'],
  aws: ['Amazon Cognito', 'API Gateway JWT authorizer'],
  overview: 'You\'ll write a sign-in form with controlled inputs, validation that screen readers can follow, and one submit at a time; keep the Cognito session in React context behind an AuthProvider and a useAuth hook; show the decks to signed-in people only; send the access token to Tutorial 3\'s API; answer a 401 with the refresh token; and sign out by revoking it. Then you\'ll put a Cognito user pool in front of your own API.',
  steps: [
    {
      id: 'forms',
      kind: 'read',
      title: 'Forms, the React way',
      minutes: 7,
      body: `Sign-in starts with a form, and a form is where most apps lose people: a page that reloads and forgets what was typed, a message nobody can find, a button that does nothing visible. React gives you what you need to do it well.

### Controlled inputs

In Tutorial 2 state was the truth for what the page shows. A **controlled input** extends that to what the person types: state holds the value, the input shows it, and every keystroke goes through \`onChange\`:

\`\`\`jsx
const [email, setEmail] = useState('');

<input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
\`\`\`

Now your code always has the current value, so it can check it, trim it, or turn a button on and off. Give an input \`value\` without \`onChange\` and it can't be typed in: React puts your \`value\` back after every key.

### Submitting

Handle the **form's** \`onSubmit\`, not the button's click: it also runs when someone presses Enter in a field. And stop the browser's own submit, which sends the form to the page's address and reloads it, state and all:

\`\`\`jsx
function handleSubmit(event) {
  event.preventDefault();
  // check the values, then sign in
}

<form onSubmit={handleSubmit} noValidate>…</form>
\`\`\`

React 19 also takes a function in the form's \`action\` prop, and the React docs call that the preferred way: React prevents the reload itself, runs the function in a Transition and can show a pending state with \`useFormStatus\`. It resets uncontrolled fields afterwards, and you get the values as \`FormData\`. Here you use \`onSubmit\`, because you want to check the values and move focus yourself; both are fine.

### Errors everyone can find

- **A label for every input.** \`<label htmlFor="email">Email</label>\` names the field for screen readers, and clicking the word focuses the field. A placeholder isn't a label: it disappears as soon as someone types.
- **The message next to its field, and tied to it.** Give the message an id and point to it with \`aria-describedby\`, so a screen reader reads it with the field. Mark the field \`aria-invalid={true}\`, after a submit, not before the person has typed.
- **Focus on the first field to fix.** After a failed submit, move focus there with a ref: \`emailInput.current.focus()\`. Keyboard and screen reader users land on the problem instead of hunting for it.
- **\`noValidate\` on the form** turns off the browser's own bubbles, so your messages, written your way, are the ones people see. Keep \`type="email"\` and \`autoComplete\`: they bring the right phone keyboard and password managers.

Check only what's certainly wrong: an empty field, an address without \`@\`. You may be a little stricter (this tutorial's answer also wants a dot after the \`@\`, which \`type="email"\` itself doesn't ask for), but whether the address and password are right is Cognito's job.`,
    },
    {
      id: 'sign-in-form',
      kind: 'try',
      runtime: 'react',
      title: 'An accessible sign-in form',
      minutes: 20,
      body: `The page is the start of the flashcard app: \`App\` shows a sign-in form, and \`cognito.js\` holds the calls to Amazon Cognito (JavaScript Tutorial 4's sign-in call, here named \`signInWithPassword\`, ready to use). \`App\` passes the form \`onSignIn(email, password)\`, which signs in and then shows who did. The practice user pool has one learner: **${EMAIL}**, password **${PASSWORD}**.

Right now the form has no labels, and submitting it would reload the page.`,
      task: `In \`SignInForm.jsx\`:
- Make both inputs **controlled**: state, \`value\` and \`onChange\`. Give each a \`<label htmlFor>\`.
- On submit, prevent the browser's own submit, then check the values: the email must look like an address (at the very least, it has an \`@\`), the password can't be empty.
- When something is wrong, show each message in a \`<p>\` with an id (\`email-error\`, \`password-error\`) under its input, set \`aria-invalid\` and \`aria-describedby\` on the input, move focus to the **first** field to fix, and don't sign in.
- When all is well, call \`onSignIn(email, password)\`.`,
      hint: 'Two `useState(\'\')` and `useState({})` for the errors. In `handleSubmit(event)`: `event.preventDefault();`, work out `errors` (`{ email: \'Enter your email address.\' }` and so on), `setErrors(errors)`, then `if (errors.email) { emailInput.current.focus(); return; }` and the same for the password, then `onSignIn(email, password)`. On each input: `aria-invalid={errors.email ? true : undefined}` and `aria-describedby={errors.email ? \'email-error\' : undefined}`.',
      solution: { 'SignInForm.jsx': SIGNIN_1 },
      files: formFiles(SIGNIN_1_STARTER),
      scenario: { web: WEB.open },
      probe: PROBE_FORM_1,
      check: checkForm1,
      success: 'Controlled inputs, a submit that stays on the page, and errors that sit next to their field, are tied to it for screen readers, and take keyboard users straight there.',
    },
    {
      id: 'submitting',
      kind: 'read',
      title: 'Submitting once, and saying what went wrong',
      minutes: 5,
      body: `Signing in takes a moment: the password travels to Cognito and back. Two things go wrong in that moment.

### A second press

People double-click, and press again when nothing seems to happen. Each press is another sign-in request; on a payment form it would be another payment. Keep a \`submitting\` state, and disable the button while it's true:

\`\`\`jsx
const [submitting, setSubmitting] = useState(false);

<button type="submit" disabled={submitting}>
  {submitting ? 'Signing in…' : 'Sign in'}
</button>
\`\`\`

A disabled button stops clicks, and Enter too: a browser submits a form with Enter by clicking its default button, and only when that button isn't disabled. The new label also tells the person something is happening.

### When Cognito says no

\`onSignIn\` returns a Promise. A wrong password makes it **reject**: \`cognito.js\` throws an Error with Cognito's message. Await it in \`try\`, and keep the message in \`catch\`:

\`\`\`jsx
async function handleSubmit(event) {
  event.preventDefault();
  // ...check the values first
  setFailure(null);
  setSubmitting(true);
  try {
    await onSignIn(email, password);
  } catch (error) {
    setFailure(error.message);
  } finally {
    setSubmitting(false);
  }
}
\`\`\`

\`finally\` turns the button back on either way. (After a successful sign-in the form is replaced by the page, and setting state on it does nothing harmful.)

Show the message where it can be heard: \`<p role="alert">\`. A screen reader announces an alert as soon as it appears, without moving focus.

Cognito's answer to a wrong password is **"Incorrect username or password."**, and it doesn't say which. That's on purpose: telling people "no such user" would let anyone test which addresses have accounts. An app client that prevents user existence errors (the Build step's does) gives the same answer for an unknown address. Keep the email address in the field: the person probably mistyped only the password.

### The form doesn't know Cognito

\`SignInForm\` only calls \`onSignIn\`. It doesn't import \`cognito.js\`: whoever renders it decides what signing in means. That keeps it small, and in the next steps the same form works with the sign-in that \`AuthProvider\` provides.`,
    },
    {
      id: 'submitting-once',
      kind: 'try',
      runtime: 'react',
      title: 'One submit at a time',
      minutes: 15,
      body: `Try a wrong password in the preview: the form looks the same, and the console under the preview shows an error nobody caught. Then try the right one (**${PASSWORD}**) while clicking the button twice quickly. (Cognito takes about 150 milliseconds here.)`,
      task: `In \`SignInForm.jsx\`:
- While \`onSignIn\` is on its way, disable the button and make it say **Signing in…**: a double-click must sign in once.
- When \`onSignIn\` rejects, show \`error.message\` in \`<p className="form-error" role="alert">\`, enable the button again, and keep the email address.`,
      hint: '`const [submitting, setSubmitting] = useState(false);` and `const [failure, setFailure] = useState(null);`. Make `handleSubmit` async: after the checks, `setFailure(null); setSubmitting(true); try { await onSignIn(email, password); } catch (error) { setFailure(error.message); } finally { setSubmitting(false); }`. The button: `disabled={submitting}`.',
      solution: { 'SignInForm.jsx': SIGNIN_2 },
      files: formFiles(SIGNIN_2_STARTER),
      scenario: { web: WEB.open },
      probe: PROBE_FORM_2,
      check: checkForm2,
      success: 'One press, one sign-in, and a clear message when Cognito says no, announced to screen readers. The form is done: from here on it signs in for the whole app.',
    },
    {
      id: 'which-sign-in',
      kind: 'read',
      title: 'Which sign-in for a single-page app',
      minutes: 7,
      body: `JavaScript Tutorial 4 covered what signing in gives you. Briefly: Amazon Cognito checks the password once, and hands back three tokens.

| Token | For | Lasts (default) |
|---|---|---|
| **ID token** | the page: who the person is (\`email\`, \`sub\`) | 1 hour |
| **Access token** | APIs: sent with every request | 1 hour |
| **Refresh token** | Cognito: new ID and access tokens, without the password | 30 days |

A React app runs in the visitor's browser, where anyone can read its code. So its Cognito **app client** is a *public client*, with no client secret: there is nowhere in a browser to hide one. There are three ways to get the tokens:

| Way | How | The Cognito docs say |
|---|---|---|
| **Managed login** | Your app sends the person to a sign-in page Cognito hosts, which sends them back with a code; your app trades the code for tokens (the *authorization code grant*, with *PKCE*). | For public clients, use only the authorization code grant, with PKCE: the most secure grant. Its pages handle MFA, passkeys and Google or Apple sign-in for you. Managed login and passkeys need the Essentials or Plus plan; Lite has the older classic hosted UI. |
| **Your form + SRP** | Your form; a library such as AWS Amplify proves the password with the Secure Remote Password protocol, without sending it. | The best practice for username and password in your own app. SRP's maths is best left to a library. |
| **Your form + \`USER_PASSWORD_AUTH\`** | Your form; one \`fetch\` to Cognito's \`InitiateAuth\` with the email and password, over HTTPS. | Sends the password itself; SRP is the more secure flow. |

This tutorial uses the third, the one you already know from JavaScript Tutorial 4, because every request is a plain \`fetch\` you can read in \`cognito.js\`, and because the React part doesn't change between them. Whichever way the tokens arrive, the rest of this tutorial is the same: keep them in one place, send the access token, answer a 401, sign out.

For an app of your own, start from **managed login**: your app never handles a password, and the Cognito console's *Quick setup guide* for an app client shows example code for your platform. Let that code or a library (Amplify, or an OpenID Connect library such as oidc-client-ts) handle the redirect: besides PKCE, it sends a random \`state\` value and checks it when the person comes back, which is OAuth's protection against a forged redirect (cross-site request forgery). Never hand-roll the redirect without that check. Keep your own form when it must look and feel like the rest of the app, and let Amplify do SRP.

### What about the password?

The form keeps it in state only until \`onSignIn\` has used it. Only Cognito ever checks it, never your API. The tokens it gets back are what the rest of the app uses. Never store the password: not in state after sign-in, and never in storage.`,
    },
    {
      id: 'auth-context',
      kind: 'read',
      title: 'Share the session with context',
      minutes: 7,
      body: `Many components need to know who is signed in: the header shows the email, \`useDeck\` needs the access token, the page decides what to show. Passing the session down as props through every component in between gets old fast. **Context** lets a component provide a value to everything under it, however deep:

\`\`\`jsx
import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  // ...signIn and signOut change session
  const value = { user, accessToken, signIn, signOut };
  return <AuthContext value={value}>{children}</AuthContext>;
}
\`\`\`

React 19 lets you render the context itself as the provider; older code writes \`<AuthContext.Provider value={value}>\`, which still works. When \`session\` changes, every component that reads the context renders again.

### A hook to read it

Wrap \`useContext\` in your own hook, so components ask for what they mean, and a mistake says so:

\`\`\`jsx
export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('useAuth() must be called inside <AuthProvider>.');
  return auth;
}
\`\`\`

### A protected page

\`RequireAuth\` decides what someone who isn't signed in sees: the sign-in form, instead of its children.

\`\`\`jsx
export function RequireAuth({ children }) {
  const { user, signIn } = useAuth();
  if (!user) return <SignInForm onSignIn={signIn} />;
  return children;
}
\`\`\`

Because it returns the form *instead of* its children, the deck page never renders for a signed-out visitor, so it never asks the API for anything either. (With React Router, which this course doesn't use, \`RequireAuth\` would send the person to a \`/sign-in\` page with \`<Navigate>\` instead; the idea is the same.)

This is about what people **see**, not security: anyone can change the code running in their browser. The protection is the API's check of the token, which you add in the Build step.

### Where the tokens live

| Where | After a reload | Who can get at it |
|---|---|---|
| **State (memory)** | gone: sign in again | your page's code, and any script injected into the page while it is open; nothing is left to take afterwards |
| \`sessionStorage\` | still there, in this tab | any script on the page, now or later in that tab |
| \`localStorage\` | still there, in every tab, until removed | any script on the page, now or weeks later |
| An \`HttpOnly\` cookie | still there | no script can read it, but the browser sends it by itself, so a script on the page can still make requests with it, and the server must guard against cross-site requests (\`SameSite\`, CSRF tokens). Needs a server of your own to set it |

If someone gets a script onto your page (cross-site scripting, XSS), it runs as your page's own code: it can make requests as the person, or wrap \`fetch\` and copy the \`Authorization\` header as it goes by, wherever the tokens are kept. What changes is what it can carry away. Storage hands it every token at once, and the refresh token works for weeks; in memory, it has to do its work while the tab is open, and an access token it copies stops working soon after. So memory narrows the risk, it doesn't remove it: the real defence is keeping scripts off your page in the first place (escape what people type, and add a Content Security Policy as a backup).

This tutorial keeps the tokens in **memory**: the price is signing in again after a reload. Remembering the person across reloads means keeping a token somewhere that outlasts the page: storage, with the risk above (check where a library you use keeps them by default), or an \`HttpOnly\` cookie set by a server of your own.`,
    },
    {
      id: 'auth-provider',
      kind: 'try',
      runtime: 'react',
      title: 'AuthProvider, useAuth and a protected page',
      minutes: 25,
      body: `The decks are back: \`App\` wraps everything in \`<AuthProvider>\` and puts the deck page inside \`<RequireAuth>\`. Its \`Flashcards\` component reads \`user\` and \`signOut\` from \`useAuth()\`. Your form from the last step is \`SignInForm.jsx\`, and Tutorial 3's \`DeckView\` and \`useDeck\` load the decks (the API doesn't ask for a token yet). \`AuthProvider.jsx\` is empty, so the page breaks.`,
      task: `In \`AuthProvider.jsx\`:
- \`AuthProvider\` keeps the session from \`signInWithPassword\` in **state**, and provides \`{ user, accessToken, signIn, signOut }\`: \`user\` is \`readClaims(session.idToken)\` (or \`null\`); \`signOut\` calls \`revokeToken\` with the refresh token and forgets the session, leaving no copy of the tokens anywhere (not in a variable outside the component either).
- \`useAuth()\` returns the context's value, and throws a clear error outside \`<AuthProvider>\`.
- \`RequireAuth\` shows its children only to a signed-in person, and \`<SignInForm onSignIn={signIn} />\` to everyone else.`,
      hint: '`const [session, setSession] = useState(null);`, `async function signIn(email, password) { setSession(await signInWithPassword(email, password)); }`, `function signOut() { if (session) revokeToken(session.refreshToken).catch(() => {}); setSession(null); }`, `const user = session ? readClaims(session.idToken) : null;` and `<AuthContext value={{ user, accessToken: session ? session.accessToken : null, signIn, signOut }}>`.',
      solution: { 'AuthProvider.jsx': AUTH_3 },
      files: deckFiles({ auth: AUTH_3_STARTER, useDeck: USEDECK }),
      scenario: { web: WEB.open },
      probe: PROBE_AUTH(3),
      check: checkAuth3,
      success: 'One provider owns the session; every component asks `useAuth()`; signed-out people see the form and nothing else; and signing out leaves no token behind, in the page or at Cognito.',
    },
    {
      id: 'send-token',
      kind: 'read',
      title: 'Send the access token',
      minutes: 6,
      body: `In the Build step the deck API gets a **JWT authorizer**: API Gateway checks the token on every request, before your function runs, and answers **401 Unauthorized** to a request without a good one. The page has to send it:

\`\`\`text
Authorization: Bearer eyJraWQiOi…
\`\`\`

\`\`\`jsx
fetch(\`\${API_URL}/decks/\${deckId}\`, {
  signal: AbortSignal.timeout(TIMEOUT_MS),
  headers: { Authorization: \`Bearer \${accessToken}\` },
});
\`\`\`

### Which token?

The **access token**: authorizing API calls is what it is for. The ID token describes the person, for your page.

API Gateway's JWT authorizer checks the signature, the **issuer** (your user pool), the **audience**, the expiry, and scopes if the route asks for any. Look closely at the audience: it accepts \`aud\` or, when there's no \`aud\`, \`client_id\`. An ID token's \`aud\` and an access token's \`client_id\` are both your app client's ID, so on its own the authorizer would take either. The API Gateway docs say so too: there's no standard way to tell an access token from an ID token, so give routes **authorization scopes**. A token from Cognito's API sign-in carries one scope, \`aws.cognito.signin.user.admin\`; an ID token has no scopes at all. The Build step's route requires that scope, so an ID token is refused.

Know what that scope is, though: it is Cognito's own **self-service** scope. An access token with it may also read and change the person's own attributes in Cognito (their email address included), and manage their MFA settings and remembered devices. So a stolen access token reaches a little further than your deck API. It is the only scope API sign-in gives, which is why this tutorial uses it. With managed login you would define your own scopes on a *resource server* for your API (\`decks/read\`, say), and require those on the route instead.

### In useDeck

\`useDeck\` reads the token from \`useAuth()\`, and lists it in the effect's dependencies, because the effect uses it:

\`\`\`jsx
const { accessToken } = useAuth();

useEffect(() => {
  // ...the fetch, with the header
}, [deckId, attempt, accessToken]);
\`\`\`

When the token changes (the next step refreshes it), the effect runs again with the new one.

### And CORS

A request with an \`Authorization\` header isn't a "simple" request any more, so the browser first asks the API with a **preflight** (\`OPTIONS\`) whether that header is allowed. Tutorial 3's API allowed no headers; the Build step adds \`authorization\` to its CORS settings. Without it, the browser blocks the request before it is sent, and your page sees only a \`TypeError\`.`,
    },
    {
      id: 'token-on-requests',
      kind: 'try',
      runtime: 'react',
      title: 'The token on every request',
      minutes: 10,
      body: 'Now the deck API is behind a JWT authorizer, like yours will be after the Build step. Sign in: the deck answers **401**. `AuthProvider` is your answer from the last step.',
      task: 'In `useDeck.js`, get `accessToken` from `useAuth()`, send it in an `Authorization: Bearer …` header with every request, and list it in the effect\'s dependencies.',
      hint: '`import { useAuth } from \'./AuthProvider.jsx\';`, then at the top of `useDeck`: `const { accessToken } = useAuth();`. In the fetch options: ``headers: { Authorization: `Bearer ${accessToken}` }``. Dependencies: `[deckId, attempt, accessToken]`.',
      solution: { 'useDeck.js': USEDECK_4 },
      files: deckFiles({ auth: AUTH_3, useDeck: USEDECK_4_STARTER, first: 'useDeck.js' }),
      scenario: { web: WEB.guarded },
      probe: PROBE_AUTH(4),
      check: checkToken4,
      success: 'Every request carries the access token, and the API answers. The ID token stays where it belongs: showing the name at the top of the page.',
    },
    {
      id: 'expiry',
      kind: 'read',
      title: 'When the token runs out, and signing out',
      minutes: 7,
      body: `An access token lasts an hour by default (an app client can set anything from 5 minutes to a day). After that the API answers **401**. Sending everyone back to the sign-in form every hour would be rude: that's what the **refresh token** is for.

### Refresh once, then retry once

Put the token handling in one place, a \`fetch\` that knows about the session, provided by \`AuthProvider\`:

\`\`\`jsx
const authFetch = useCallback(async (url, options = {}) => {
  const send = (token) => fetch(url, { ...options, headers: { ...options.headers, Authorization: \`Bearer \${token}\` } });
  const response = await send(session.accessToken);
  if (response.status !== 401) return response;
  let fresh;
  try {
    fresh = await refreshTokens(session.refreshToken);
  } catch {
    setSession(null);
    setNotice('Your session expired. Sign in again.');
    throw new Error('Your session expired.');
  }
  const next = { ...session, ...fresh };
  // unless the person signed out while the refresh was on its way
  setSession((current) => (current === session ? next : current));
  return send(next.accessToken);
}, [session]);
\`\`\`

\`refreshTokens\` is Cognito's \`InitiateAuth\` again, with \`AuthFlow: 'REFRESH_TOKEN_AUTH'\`: new ID and access tokens, and the same refresh token. Rules that keep it sane:

- **Only on 401.** A 403 or a 500 won't get better with a new token.
- **Once.** If the request with the fresh token gets a 401 too, return it: a function that calls itself after every 401 asks Cognito for ever.
- **When the refresh fails, the session is over.** Sign out, and say why above the form.
- **\`useCallback\` with \`[session]\`** gives \`authFetch\` a new identity when the session changes; in \`useDeck\`'s dependencies, that runs the effect again with the new token.
- **Only your own API.** \`authFetch\` puts the access token on every request it sends, so never give it another site's address.
- **Sign-out wins.** If the person signs out while a refresh is on its way, the functional \`setSession\` leaves the session at \`null\` instead of signing them back in.

The retry and the effect running again overlap in \`useDeck\`, and the Network tab shows it: after a 401 you'll see the refresh, the retried request, **and one more** deck request. The refresh changes the session, so \`authFetch\` changes, so the effect cleans up (its \`ignore\` flag drops the retry's answer) and runs again with the new token. The retry still earns its place for callers that don't run again by themselves, such as a Save button's click handler. A bigger app keeps the session in a ref, so \`authFetch\` keeps its identity and the retry's answer is the one used.

Why not just look at \`exp\` before each request? It's a good extra: refresh a minute early and most 401s never happen. But the page's clock and AWS's don't always agree, so answer the 401 anyway. (Two requests that get a 401 at the same moment would both refresh; a bigger app keeps the refresh in progress in a ref and lets both wait for it.)

Cognito can also **rotate** refresh tokens, a new one with every refresh, and the docs recommend it. That needs the Essentials or Plus plan and the \`GetTokensFromRefreshToken\` operation instead of \`REFRESH_TOKEN_AUTH\`. This tutorial keeps it off.

### Signing out

Forget the tokens in the page, and **revoke** the refresh token with Cognito's \`RevokeToken\`: it can't make new tokens any more, and Cognito won't accept the access tokens made from it. One catch, from the Cognito docs: a JWT is checked with its signature and expiry, so API Gateway's authorizer keeps accepting an access token someone copied until it expires. That's one more reason to keep access tokens short.`,
    },
    {
      id: 'refresh-and-sign-out',
      kind: 'try',
      runtime: 'react',
      title: 'A 401, the refresh token, and signing out',
      minutes: 25,
      body: 'The check signs in, then moves the API\'s clock an hour on, so the access token runs out (the page\'s own clock doesn\'t know), and later weeks on, so the refresh token has run out too. In the preview, nothing runs out: an hour is a long time to wait.',
      task: `In \`AuthProvider.jsx\`, add \`authFetch(url, options)\`: fetch with \`Authorization: Bearer <access token>\`; on a **401**, get new tokens with \`refreshTokens(session.refreshToken)\`, keep them, and send the request once more. If the refresh fails, sign out and keep a notice, **Your session expired. Sign in again.**, that \`RequireAuth\` shows above the form (and clear it after the next sign-in). Provide \`authFetch\` and \`notice\`.

In \`useDeck.js\`, load the deck with \`authFetch\` from \`useAuth()\`, and list \`authFetch\` in the effect's dependencies.`,
      hint: 'Copy `authFetch` from the read step into `AuthProvider` (import `useCallback`, and `refreshTokens` from `./cognito.js`), with `const [notice, setNotice] = useState(null);` and `setNotice(null)` in `signIn`. In `RequireAuth`, `{notice && <p className="notice" role="status">{notice}</p>}` above the form. In `useDeck`: `const { authFetch } = useAuth();` and `authFetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) })`, dependencies `[deckId, attempt, authFetch]`.',
      solution: { 'AuthProvider.jsx': AUTH_5, 'useDeck.js': USEDECK_5 },
      files: deckFiles({ auth: AUTH_5_STARTER, useDeck: USEDECK_5_STARTER }),
      scenario: { web: WEB.guarded },
      probe: PROBE_AUTH(5),
      check: checkRefresh5,
      success: 'A token that runs out costs one quiet refresh, never a loop; a session that has run out ends at the sign-in form with a reason. The rest of the app only ever calls `authFetch`.',
    },
    {
      id: 'quiz',
      kind: 'quiz',
      title: 'Check yourself',
      minutes: 6,
      questions: [
        { q: 'An input has `value={email}` but no `onChange`. What happens when someone types?', options: ['It works like a normal input', 'Nothing changes: React keeps showing the value from state', 'React throws an error and the page stops', 'The form submits'], answer: 1, explain: 'A controlled input shows what state says. Without onChange, state never changes, so neither does the field (React also warns in the console).' },
        { q: 'Why call `event.preventDefault()` in a form\'s `onSubmit`?', options: ['To stop the event reaching the button', 'Without it the browser sends the form to the page\'s address and reloads the page, losing its state', 'To turn off validation', 'React requires it for every event'], answer: 1, explain: 'A form\'s default action is a page load. With React 19\'s action prop React prevents it for you.' },
        { q: 'Which makes an error message reach screen reader users at the field it is about?', options: ['Red text', 'A placeholder that says what\'s wrong', 'An id on the message, and aria-describedby with that id on the input, plus aria-invalid', 'An alert() box'], answer: 2, explain: 'aria-describedby makes the message part of the field\'s description, and aria-invalid says the value is wrong. Then move focus to the first field to fix.' },
        { q: 'Someone double-clicks Sign in. What stops two sign-in requests?', options: ['Nothing can', 'A submitting state, and disabled={submitting} on the button while the first request is on its way', 'Calling preventDefault twice', 'A longer timeout'], answer: 1, explain: 'A disabled button can\'t be clicked, and Enter won\'t submit through it either.' },
        { q: 'Which way of signing in do the Cognito docs recommend for a public client such as a single-page app?', options: ['The implicit grant', 'A client secret in the page\'s JavaScript', 'Managed login with the authorization code grant and PKCE', 'Sending the password with every API request'], answer: 2, explain: 'A browser can\'t keep a secret, so the app client has none; the code grant with PKCE is the docs\' best practice. With your own form, SRP is the recommended password flow.' },
        { q: 'An HTTP API\'s JWT authorizer has your app client\'s ID as its audience, and the route has no scopes. Which tokens does it accept?', options: ['Only access tokens', 'Only ID tokens', 'Both: an ID token\'s aud and an access token\'s client_id are both the app client ID', 'Neither: scopes are required'], answer: 2, explain: 'That\'s why the docs recommend authorization scopes on routes: only access tokens carry them.' },
        { q: 'The API answers 401 after an hour. What should the app do?', options: ['Show the error', 'Ask Cognito for new tokens with the refresh token, retry once, and send the person to sign in only if that fails', 'Retry the same request until it works', 'Reload the page'], answer: 1, explain: 'The refresh token exists for this. Retrying with the same token never works, and retrying for ever is a loop.' },
        { q: 'Where does this tutorial keep the tokens, and what does that cost?', options: ['localStorage: nothing', 'In React state (memory): signing in again after a reload', 'In a cookie the page sets: nothing', 'In the URL: nothing'], answer: 1, explain: 'Any script on the page can read localStorage or sessionStorage, and what it finds there keeps working for weeks. Memory keeps the tokens out of storage, at the price of the reload. It doesn\'t stop a script injected into the page from using the session while the tab is open: preventing XSS does that.' },
        { q: 'After sign-out the app revoked the refresh token. A copied access token is sent to your API a minute later. What happens?', options: ['API Gateway refuses it at once', 'API Gateway\'s authorizer still accepts it until it expires: it checks the signature and expiry', 'Cognito deletes it', 'The API answers 500'], answer: 1, explain: 'Revoked tokens can\'t be used with Cognito\'s own API, but a JWT check that looks at the signature and expiry still passes. Keep access tokens short-lived.' },
        { q: 'Which values may go in `VITE_` variables for the React app?', options: ['The app client secret', 'The user pool ID and app client ID', 'An AWS access key', 'The test user\'s password'], answer: 1, explain: 'VITE_ values are written into the JavaScript anyone can download. The IDs only say which pool and app; they don\'t let anyone in by themselves (who may sign up is a pool setting, off in the Build step). Secrets never go there.' },
      ],
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards',
      minutes: 5,
      cards: [
        { id: 'react4-controlled', front: 'A controlled text input', back: '`const [email, setEmail] = useState(\'\');` and `<input value={email} onChange={(e) => setEmail(e.target.value)} />`', tags: ['forms'], difficulty: 'easy' },
        { id: 'react4-submit', front: 'Handle a form\'s submit without a page reload', back: '`<form onSubmit={handleSubmit}>` and `event.preventDefault()` first thing in `handleSubmit`. (Or React 19\'s `<form action={fn}>`.)', tags: ['forms'], difficulty: 'easy' },
        { id: 'react4-a11y', front: 'Tie an error message to its input', back: '`aria-invalid={true}` and `aria-describedby="email-error"` on the input; `<p id="email-error">` holds the message. And a `<label htmlFor="email">`.', tags: ['forms', 'accessibility'], difficulty: 'medium' },
        { id: 'react4-focus', front: 'Send focus to the first field to fix', back: '`const emailInput = useRef(null);`, `ref={emailInput}` on the input, `emailInput.current.focus()` after a failed submit.', tags: ['forms', 'accessibility'], difficulty: 'medium' },
        { id: 'react4-double', front: 'Stop a double submit', back: 'A `submitting` state set before you await, `disabled={submitting}` on the button, set back in `finally`.', tags: ['forms'], difficulty: 'easy' },
        { id: 'react4-context', front: 'Provide a value to every component below', back: '`const AuthContext = createContext(null);` `<AuthContext value={value}>{children}</AuthContext>` (React 19; before: `AuthContext.Provider`), read with `useContext(AuthContext)`.', tags: ['context'], difficulty: 'medium' },
        { id: 'react4-require', front: 'A protected page without a router', back: '`function RequireAuth({ children }) { const { user, signIn } = useAuth(); if (!user) return <SignInForm onSignIn={signIn} />; return children; }`', tags: ['context', 'auth'], difficulty: 'medium' },
        { id: 'react4-public-client', front: 'Why a React app\'s Cognito app client has no secret', back: 'Everything in the browser can be read: it is a public client. The docs recommend the authorization code grant with PKCE for public clients.', tags: ['cognito'], difficulty: 'medium' },
        { id: 'react4-access', front: 'Which token goes to an HTTP API with a JWT authorizer, and how to make sure', back: 'The access token, as `Authorization: Bearer <token>`. Give the route an authorization scope: ID tokens carry none.', tags: ['cognito', 'api gateway'], difficulty: 'hard' },
        { id: 'react4-refresh', front: 'The API answers 401', back: 'Refresh with the refresh token (`REFRESH_TOKEN_AUTH`), retry once with the new access token; if the refresh fails, sign out and say why.', tags: ['auth'], difficulty: 'medium' },
        { id: 'react4-revoke', front: 'What `RevokeToken` does, and doesn\'t', back: 'The refresh token can\'t make tokens any more, and Cognito refuses its access tokens. A JWT check like API Gateway\'s still accepts an unexpired access token.', tags: ['cognito'], difficulty: 'hard' },
        { id: 'react4-storage', front: 'Tokens in memory vs localStorage', back: 'Memory: gone on reload, never in storage, so nothing is left to take later; an injected script can still use the session while the tab is open. localStorage: survives, and any script on the page can read it, now or weeks later.', tags: ['security'], difficulty: 'medium' },
      ],
    },
    {
      id: 'build',
      kind: 'build',
      title: 'Build it: sign-in in front of your API',
      minutes: 60,
      body: `Put a Cognito user pool in front of the deck API you built in Tutorial 3, and sign in to it from your Vite app.

You need the AWS command line set up as in *Start here*, Tutorial 3's API (\`flashcards-deck-api\`), and its project in \`~/aws-study-projects/react/flashcards\`.

**1. Your Region and the API**, in a new terminal. First the Region:

\`\`\`sh
REGION=$(aws configure get region)
echo "$REGION"
\`\`\`

If that prints an empty line, the command line has no default Region, and every \`aws\` command below would fail. Set one for this terminal, the Region of Tutorial 3's API: \`export AWS_DEFAULT_REGION=us-east-1\`, then \`REGION=us-east-1\`. Then the API:

\`\`\`sh
API_ID=$(aws apigatewayv2 get-apis --query "Items[?Name=='flashcards-deck-api'].ApiId" --output text)
API_URL="https://$API_ID.execute-api.$REGION.amazonaws.com"
echo "$API_ID"
\`\`\`

If \`API_ID\` is empty, the API from Tutorial 3 isn't in that Region: check the Region, or build the API first. These variables live in this terminal only.

**2. The user pool.** People sign in with their email address, and only you create accounts:

\`\`\`sh
POOL_ID=$(aws cognito-idp create-user-pool --pool-name flashcards-users \\
  --username-attributes email --auto-verified-attributes email \\
  --admin-create-user-config AllowAdminCreateUserOnly=true \\
  --query UserPool.Id --output text)
echo "$POOL_ID"
\`\`\`

\`AllowAdminCreateUserOnly=true\` turns self-service sign-up off. Left on (the default), anyone could take the app client ID from your page, call Cognito's \`SignUp\` with it, confirm an address they own and get an access token your API accepts. The app has no sign-up form, so it doesn't need that door. If you open it one day, remember that "signed in" then means "has an account", not "allowed".

A new user pool is on the **Essentials** feature plan unless you choose another ([feature plans](https://docs.aws.amazon.com/cognito/latest/developerguide/cognito-sign-in-feature-plans.html), read 2026-12-02).

**3. The app client: public, no secret.**

\`\`\`sh
CLIENT_ID=$(aws cognito-idp create-user-pool-client --user-pool-id "$POOL_ID" \\
  --client-name flashcards-web --no-generate-secret \\
  --explicit-auth-flows ALLOW_USER_PASSWORD_AUTH ALLOW_REFRESH_TOKEN_AUTH \\
  --prevent-user-existence-errors ENABLED --enable-token-revocation \\
  --access-token-validity 5 --id-token-validity 5 \\
  --token-validity-units AccessToken=minutes,IdToken=minutes \\
  --query UserPoolClient.ClientId --output text)
echo "$CLIENT_ID"
\`\`\`

\`--no-generate-secret\` makes it a public client: a browser can't keep a secret. The access and ID tokens last **5 minutes**, the shortest allowed, so you can watch a refresh happen today; for a real app the default is an hour.

In the console a similar pool starts at **Create user pool**: as the application type choose **Single-page application (SPA)**, which makes a public client without a secret, choose **Email** as the sign-in option, and give a **Return URL**, \`http://localhost:5173/\` (Cognito allows \`http\` only for \`localhost\`). That's managed login's callback URL. The commands above set more than that page asks, so afterwards change what this tutorial relies on: on the app client, under **Authentication flows**, also choose \`ALLOW_USER_PASSWORD_AUTH\` (your app signs in with its own form), and set the access and ID token expiration to 5 minutes; in the pool's sign-up settings, turn self-registration off. The client's **Quick setup guide** tab shows example code for your platform, for when you switch to managed login ([app clients](https://docs.aws.amazon.com/cognito/latest/developerguide/user-pool-settings-client-apps.html), read 2026-12-02).

**4. A test user**, with a password of your own (8 characters or more, with upper and lower case, a number and a symbol, and no comma: step 7's shorthand would split there). \`read -rs\` asks for it without showing it, so it stays off your screen and out of your shell's history (it is still on the \`aws\` command's line while that runs). \`SUPPRESS\` skips the welcome email:

\`\`\`sh
printf 'Password for the test user: '
read -rs PW
echo
aws cognito-idp admin-create-user --user-pool-id "$POOL_ID" --username you@example.com \\
  --user-attributes Name=email,Value=you@example.com Name=email_verified,Value=true \\
  --message-action SUPPRESS > /dev/null
aws cognito-idp admin-set-user-password --user-pool-id "$POOL_ID" --username you@example.com \\
  --password "$PW" --permanent
\`\`\`

**5. The JWT authorizer on the deck route.** The issuer is your user pool, the audience your app client, and the route requires the scope that Cognito's API sign-in puts in access tokens, so ID tokens are refused ([JWT authorizers](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-jwt-authorizer.html), read 2026-12-02):

\`\`\`sh
AUTHORIZER_ID=$(aws apigatewayv2 create-authorizer --api-id "$API_ID" --name cognito \\
  --authorizer-type JWT --identity-source '$request.header.Authorization' \\
  --jwt-configuration "Audience=\${CLIENT_ID},Issuer=https://cognito-idp.\${REGION}.amazonaws.com/\${POOL_ID}" \\
  --query AuthorizerId --output text)
ROUTE_ID=$(aws apigatewayv2 get-routes --api-id "$API_ID" \\
  --query "Items[?RouteKey=='GET /decks/{id}'].RouteId" --output text)
aws apigatewayv2 update-route --api-id "$API_ID" --route-id "$ROUTE_ID" \\
  --authorization-type JWT --authorizer-id "$AUTHORIZER_ID" \\
  --authorization-scopes aws.cognito.signin.user.admin > /dev/null
\`\`\`

**6. CORS for the Authorization header.** The page now sends a header the browser asks about first (a preflight), so the API must allow it:

\`\`\`sh
CORS_FILE=$(mktemp)
cat > "$CORS_FILE" <<'EOF'
{ "AllowOrigins": ["http://localhost:5173"], "AllowMethods": ["GET"], "AllowHeaders": ["authorization"], "MaxAge": 300 }
EOF
aws apigatewayv2 update-api --api-id "$API_ID" --cors-configuration "file://$CORS_FILE" > /dev/null
rm "$CORS_FILE"
\`\`\`

The \`$default\` stage deploys changes by itself.

**7. Try it with curl.** No token, then each token:

\`\`\`sh
curl -i "$API_URL/decks/storage"
ACCESS=$(aws cognito-idp initiate-auth --auth-flow USER_PASSWORD_AUTH --client-id "$CLIENT_ID" \\
  --auth-parameters "USERNAME=you@example.com,PASSWORD=$PW" \\
  --query AuthenticationResult.AccessToken --output text)
ID=$(aws cognito-idp initiate-auth --auth-flow USER_PASSWORD_AUTH --client-id "$CLIENT_ID" \\
  --auth-parameters "USERNAME=you@example.com,PASSWORD=$PW" \\
  --query AuthenticationResult.IdToken --output text)
unset PW
curl -s "$API_URL/decks/storage" -H "Authorization: Bearer $ACCESS"
curl -i "$API_URL/decks/storage" -H "Authorization: Bearer $ID"
\`\`\`

Without a token: \`401\` and \`{"message":"Unauthorized"}\`, from API Gateway itself (your function never ran). With the access token: the deck. With the ID token: refused; the \`www-authenticate\` header says why. (\`unset PW\` forgets the password once the tokens are in.)

One more look, at the headers a browser gets for a token that has run out. Wait 5 minutes, so \`$ACCESS\` has expired, then send it the way your page would, with its \`Origin\`:

\`\`\`sh
curl -s -D - -o /dev/null -H 'Origin: http://localhost:5173' -H "Authorization: Bearer $ACCESS" "$API_URL/decks/storage"
\`\`\`

It should be a \`401\` whose \`www-authenticate\` header says the token has expired. Your page can read that 401, and refresh, only if the answer carries \`access-control-allow-origin\`. The API Gateway docs say the configured CORS headers are added "to the response from an integration" and don't say whether an authorizer's refusal gets them, so look. If the header is missing, the page sees a failed request (a \`TypeError\`) instead of the 401 and shows its error with **Try again**, so answering the 401 can't work in a browser: refresh before the token's \`exp\` instead (the read step's "refresh a minute early"), and keep the 401 handling for when the clocks disagree. Note which you got for step 9.

**8. The app's files.** Save the downloads below into \`src\`: \`SignInForm.jsx\`, \`AuthProvider.jsx\` and \`cognito.js\` are new, \`useDeck.js\`, \`App.jsx\` and \`style.css\` replace Tutorial 3's. \`cognito.js\` reads the two IDs from \`.env.local\`:

\`\`\`sh
cd ~/aws-study-projects/react/flashcards
echo "VITE_COGNITO_USER_POOL_ID=$POOL_ID" >> .env.local
echo "VITE_COGNITO_CLIENT_ID=$CLIENT_ID" >> .env.local
cat .env.local
\`\`\`

\`.env.local\` now holds three lines: the API's address, the pool ID and the client ID. None is a secret: they say which pool and which app, and anyone can see them in the page's JavaScript and in the Network tab. That is exactly why the app client has no secret, and why a client secret, an AWS key or a password never goes in a \`VITE_\` variable.

**9. Run it:**

\`\`\`sh
npm run dev
\`\`\`

On \`http://localhost:5173\`: submit the empty form (the errors, and focus on the email field), a wrong password (Cognito's message), then sign in. In the developer tools' **Network** tab, each deck request carries \`authorization: Bearer …\`. Wait 5 minutes and pick another deck: one \`401\`, one request to \`cognito-idp\` (the refresh), the retried deck request, and one more for the same deck, sent when the new session ran the effect again (the read step says why the retry's answer is dropped). **Sign out** sends \`RevokeToken\`. Reload the page: you're signed out, because the tokens lived in memory. Press Ctrl+C to stop.

**Cost:** Cognito charges per **monthly active user** (MAU). The Essentials and Lite plans include 10,000 MAUs a month, and that free tier doesn't end with your account's first 12 months; above it, Essentials costs $0.015 per MAU. The Plus plan has no free tier ([Cognito pricing](https://aws.amazon.com/cognito/pricing/), read 2026-12-02). One learner signing in is one MAU. API Gateway and Lambda cost what they did in Tutorial 3: close to nothing.

**Keep it for Tutorial 5**, which puts the app itself on AWS. **To clean up** when you're done, remove both parts together: the deck route's authorizer trusts this user pool, so with the pool gone and the API kept, the route would refuse every request. First run Tutorial 3's cleanup, which deletes the API (its authorizer and CORS settings with it), the function and its role; then the pool:

\`\`\`sh
POOL_ID=$(aws cognito-idp list-user-pools --max-results 60 --query "UserPools[?Name=='flashcards-users'].Id" --output text)
aws cognito-idp delete-user-pool --user-pool-id "$POOL_ID"
\`\`\``,
      downloads: [
        { label: 'Download SignInForm.jsx', filename: 'SignInForm.jsx', content: () => FINAL['SignInForm.jsx'] },
        { label: 'Download AuthProvider.jsx', filename: 'AuthProvider.jsx', content: () => FINAL['AuthProvider.jsx'] },
        { label: 'Download cognito.js', filename: 'cognito.js', content: () => FINAL['cognito.js'] },
        { label: 'Download useDeck.js', filename: 'useDeck.js', content: () => FINAL['useDeck.js'] },
        { label: 'Download App.jsx', filename: 'App.jsx', content: () => FINAL['App.jsx'] },
        { label: 'Download style.css', filename: 'style.css', content: () => FINAL['style.css'] },
      ],
      checklist: [
        'curl got 401 without a token, the deck with the access token, and a refusal with the ID token',
        'The empty form shows its errors and puts focus on the email field; a wrong password shows Cognito\'s message',
        'Every deck request in the Network tab carries the access token',
        'After 5 minutes, a 401 was followed by one refresh, the retried request and the effect\'s new one, and the deck showed (or I noted that the 401 had no CORS header)',
        'Sign out sent RevokeToken, and a reload signs me out',
        '.env.local holds the API address and the two IDs, nothing secret, and is not in git',
      ],
    },
  ],
};

export default tutorial;
