// Tutorial 5 (paid, the last one): the flashcard app from Tutorials 2 to 4 goes
// to production. What `vite build` makes; real addresses for each page with a
// tiny router of our own (history.pushState, popstate, a Link that leaves
// modifier clicks to the browser, a page for unknown addresses); why a deep link
// fails on a private S3 bucket behind CloudFront, and a CloudFront Function that
// sends page addresses to index.html; Content-Type and Cache-Control per file;
// a deploy script with the AWS SDK (index.html last, one invalidation); and a
// GitHub Actions pipeline that signs in to AWS with OpenID Connect.
// Bash Tutorial 4 deployed a static site with the AWS command line, and
// TypeScript Tutorial 3 deployed from GitHub Actions with OIDC: the only new
// things here are what a single-page React app needs.
//
// Routing fallback: a CloudFront Function on the default cache behavior's viewer
// requests rewrites addresses without a file extension to /index.html. Custom
// error responses (403/404 -> /index.html, 200) also work, but they belong to the
// whole distribution: every missing file and every 403 or 404 (from an API on the
// same distribution too) becomes the app's page with 200. The read step says so.
//
// React steps run on the practice page's pretend address bar (webPage.js:
// scenario.url, practice.address/back/forward/visit/loads). The router steps
// start at a deep address, so the first render is a deep link. Node steps judge
// the learner's code on a fresh copy of the practice account (freshProbe).
// 05-ship-it.test.js keeps the wrong answers that must fail and the other-style
// answers that must pass, and the literal text of every Build-step command.
//
// Facts, read on 2026-12-02:
// - S3 answers 403 Access Denied, not 404, for a key that doesn't exist when the caller has no
//   s3:ListBucket permission: https://docs.aws.amazon.com/AmazonS3/latest/API/API_GetObject.html
// - OAC: bucket policy for the cloudfront.amazonaws.com principal with AWS:SourceArn, s3:GetObject
//   only; a website endpoint can't use OAC; delete the distribution before the bucket:
//   https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-restricting-access-to-s3.html
// - Console flow (Create distribution, name, Single website or app, Amazon S3, Browse S3, Use
//   recommended origin settings (OAC set up for you), Enable security protections page, Create
//   distribution; "CloudFront updates the S3 bucket policy for you"):
//   https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/GettingStarted.SimpleDistribution.html
// - Custom error responses; errors cached 10 seconds by default (Error Caching Minimum TTL):
//   https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/GeneratingCustomErrorResponses.html
//   https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/custom-error-pages-expiration.html
// - CloudFront Functions: viewer request / viewer response only, associated per cache behavior,
//   published (LIVE) before association; Publish tab, Add association:
//   https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/associate-function.html
//   create-function with Runtime cloudfront-js-2.0 and fileb://:
//   https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/create-function.html
//   event structure (request.uri is the path, querystring separate, headers lowercase; a changed
//   uri "changes the object that the viewer is requesting"; return the request, or a response):
//   https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/functions-event-structure.html
//   AWS's own example appends index.html per folder (not a single-page app's one index.html):
//   https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/example_cloudfront_functions_url_rewrite_single_page_apps_section.html
// - Cache-Control vs TTLs: with a minimum TTL above 0, CloudFront caches even no-cache objects for
//   the minimum TTL; browsers respect the headers:
//   https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/Expiration.html
//   CachingOptimized: minimum TTL 1 second, default 24 hours, maximum 365 days:
//   https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/using-managed-cache-policies.html
// - Invalidations: paths case sensitive, `*` only at the end, quote "/*" in the CLI; when a *Lambda*
//   function on viewer requests changes the URI, AWS recommends invalidating both URIs (the page
//   says nothing about CloudFront Functions or the cache key, so the lesson calls it advice written
//   for Lambda@Edge and rests "/*" on that and on its costing one path):
//   https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/invalidation-specifying-objects.html
//   first 1,000 paths a month free across the account, a `*` path counts as one:
//   https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/PayingForInvalidation.html
//   CallerReference reused: same paths return the earlier invalidation, other paths are refused
//   (InvalidationBatchAlreadyExists): https://docs.aws.amazon.com/cloudfront/latest/APIReference/API_InvalidationBatch.html
// - Pay as you go: always free 1 TB out, 10,000,000 requests, 2,000,000 CloudFront Function
//   invocations a month; Functions $0.10 per million; invalidation paths after 1,000: $0.005 each:
//   https://aws.amazon.com/cloudfront/pricing/pay-as-you-go/
//   Flat-rate plans per distribution, Free at $0/month (1M requests, 100 GB):
//   https://aws.amazon.com/cloudfront/pricing/
// - S3: Cache-Control and Content-Type are system metadata set when you upload; changing them
//   later means copying the object: https://docs.aws.amazon.com/AmazonS3/latest/userguide/UsingMetadata.html
//   New accounts since July 15, 2025 get up to $200 in Free Tier credits: https://aws.amazon.com/s3/pricing/
// - Cognito callback and sign-out URLs are for managed login only, HTTPS except http://localhost;
//   UpdateUserPoolClient resets every setting you leave out to its default:
//   https://docs.aws.amazon.com/cognito-user-identity-pools/latest/APIReference/API_UpdateUserPoolClient.html
// - GitHub OIDC trust policy: aud sts.amazonaws.com, a sub condition IAM requires (not only a
//   wildcard): https://docs.aws.amazon.com/IAM/latest/UserGuide/id_roles_create_for-idp_oidc.html
//   (the subject with numeric ids for repositories since July 15, 2026: TypeScript Tutorial 3)
// - Action versions: actions/checkout@v7, actions/setup-node@v7, aws-actions/configure-aws-credentials@v6,
//   actions/upload-artifact@v7 (v7.0.2), actions/download-artifact@v8 (v8.0.2): their READMEs and releases pages
// - id-token: write "can be added at job level or workflow level", and lets the job request an OIDC
//   token: https://docs.github.com/en/actions/how-tos/secure-your-work/security-harden-deployments/oidc-in-aws
//   (so only the deploy job has it; the build job, which runs third-party code, has contents: read)
// - S3's Content-Type for an object uploaded without one is binary/octet-stream (the get-object example):
//   https://docs.aws.amazon.com/cli/latest/reference/s3api/get-object.html
//   Conditional writes: If-None-Match: * on an existing key answers 412 Precondition Failed:
//   https://docs.aws.amazon.com/AmazonS3/latest/userguide/conditional-writes.html
// - SecurityHeadersPolicy (managed response headers policy; HSTS, nosniff, SAMEORIGIN, Referrer-Policy,
//   X-XSS-Protection; only nosniff overrides the origin's):
//   https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/using-managed-response-headers-policies.html
// - vite preview --port and --strictPort: https://vite.dev/guide/cli (reachable on 2026-12-02)
// - Vite (vite.dev was unreachable from here; read in the source of the vite package the course
//   installs, 5.4.21): build.assetsDir 'assets', `[name]-[hash]` file names, VITE_ variables also
//   taken from the process environment (loadEnv), the vite:preloadError event.
// - React 19 hoists a <title> rendered anywhere into <head>: checked with the vendored React 19.3.1.
import { MAIN, HTML } from './01-first-component';
import { CARDLIST_4 } from './02-flashcard-components';
import { DECKS, urlOf, API_JS, DECKVIEW_5, USEDECK } from './03-data-from-api';
import { CSS as CSS_4 } from './04-sign-in';

const TITLES = Object.fromEntries(DECKS.map((d) => [d.id, d.title]));

// ---------------------------------------------------------------------------
// The router (steps 1 and 2)
// ---------------------------------------------------------------------------

export const ROUTER_STARTER = `// A tiny router: the address is the state of which page to show.
// TODO 1: usePath() returns the path the page is at, and makes the component
//         render again when it changes: after navigate(), and when the person
//         presses Back or Forward (the browser fires popstate on window).
// TODO 2: navigate(to) changes the address without loading a page:
//         window.history.pushState(null, '', to). Then tell usePath.
// TODO 3: Link renders a real <a href={to}> (it can be opened in a new tab, or
//         copied), but a plain click navigates with navigate(to) instead of
//         loading the page: event.preventDefault(). A click with Ctrl, Cmd,
//         Shift or Alt, or another mouse button, stays the browser's.
export function usePath() {
  return window.location.pathname;
}

export function navigate(to) {
}

export function Link({ to, children, ...rest }) {
  return <a href={to} {...rest}>{children}</a>;
}
`;

export const ROUTER = `import { useSyncExternalStore } from 'react';

// A tiny router: the address is the state of which page to show.
// navigate() announces a new address with this event; Back and Forward fire popstate.
const NAVIGATED = 'app:navigated';

function subscribe(onChange) {
  window.addEventListener('popstate', onChange);
  window.addEventListener(NAVIGATED, onChange);
  return () => {
    window.removeEventListener('popstate', onChange);
    window.removeEventListener(NAVIGATED, onChange);
  };
}

// The path the page is at; the component renders again when it changes
export function usePath() {
  return useSyncExternalStore(subscribe, () => window.location.pathname);
}

// A new entry in the browser's history, without loading a page
export function navigate(to) {
  window.history.pushState(null, '', to);
  window.dispatchEvent(new Event(NAVIGATED));
}

// A real link: it opens in a new tab and can be copied. A plain click stays in the app.
export function Link({ to, children, onClick, ...rest }) {
  function handleClick(event) {
    if (onClick) onClick(event);
    // A new tab or window (a modifier key, another button): the browser's job
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate(to);
  }
  return <a href={to} onClick={handleClick} {...rest}>{children}</a>;
}
`;

const DECK_LIST = `const DECKS = [
${DECKS.map((d) => `  { id: '${d.id}', title: '${d.title}' },`).join('\n')}
];`;

const NAV = `      <nav className="decks" aria-label="Decks">
        {DECKS.map((d) => (
          <Link key={d.id} id={\`deck-\${d.id}\`} to={\`/decks/\${d.id}\`} aria-current={path === \`/decks/\${d.id}\` ? 'page' : undefined}>
            {d.title}
          </Link>
        ))}
      </nav>`;

// Step 1: App is given. Its pages are naive: anything but / is taken for a deck.
export const APP_1 = `import { Link, usePath } from './router.jsx';
import { DeckView } from './DeckView.jsx';

// The decks the API has
${DECK_LIST}

export default function App() {
  const path = usePath();
  return (
    <main>
      <h1><Link to="/">AWS flashcards</Link></h1>
${NAV}
      <section className="panel">
        <Page path={path} />
      </section>
    </main>
  );
}

// / is the start page; anything else is taken for a deck (step 2 does better)
function Page({ path }) {
  if (path === '/') return <p className="status" id="home">Pick a deck.</p>;
  return <DeckView deckId={path.split('/').pop()} />;
}
`;

export const APP_2_STARTER = APP_1.replace(`// / is the start page; anything else is taken for a deck (step 2 does better)
function Page({ path }) {`, `// TODO: a page for every address, and a title for each page:
//   /               the start page              title: AWS flashcards
//   /decks/<id>     a deck in DECKS (DeckView)  title: <deck title> · AWS flashcards
//   anything else   a "Page not found" heading and a <Link to="/"> back to the decks
//                                               title: Page not found · AWS flashcards
// (React 19 puts a <title> rendered anywhere into the page's <head>.)
function Page({ path }) {`);

const ROUTES = `// Which page an address shows: { page: 'home' }, { page: 'deck', deck } or { page: 'not-found' }
export function matchRoute(path) {
  if (path === '/') return { page: 'home' };
  const parts = path.split('/');
  if (parts.length === 3 && parts[1] === 'decks') {
    const deck = DECKS.find((d) => d.id === parts[2]);
    if (deck) return { page: 'deck', deck };
  }
  return { page: 'not-found' };
}`;

const PAGES = `function Page({ path }) {
  const route = matchRoute(path);
  if (route.page === 'home') {
    return (
      <>
        <title>{TITLE}</title>
        <p className="status" id="home">Pick a deck.</p>
      </>
    );
  }
  if (route.page === 'deck') {
    return (
      <>
        <title>{\`\${route.deck.title} · \${TITLE}\`}</title>
        <DeckView deckId={route.deck.id} />
      </>
    );
  }
  return <NotFound path={path} />;
}

// An address the app doesn't know. (CloudFront still answers 200: the app decides.)
function NotFound({ path }) {
  return (
    <>
      <title>{\`Page not found · \${TITLE}\`}</title>
      <h2>Page not found</h2>
      <p>There's no page at {path}.</p>
      <p><Link to="/">Back to the decks</Link></p>
    </>
  );
}`;

export const APP_2 = `import { Link, usePath } from './router.jsx';
import { DeckView } from './DeckView.jsx';

const TITLE = 'AWS flashcards';

// The decks the API has
${DECK_LIST}

${ROUTES}

export default function App() {
  const path = usePath();
  return (
    <main>
      <h1><Link to="/">{TITLE}</Link></h1>
${NAV}
      <section className="panel">
        <Page path={path} />
      </section>
    </main>
  );
}

${PAGES}
`;

// The app for the Build step: Tutorial 4's sign-in around step 2's pages
export const APP_FINAL = `import { AuthProvider, RequireAuth, useAuth } from './AuthProvider.jsx';
import { DeckView } from './DeckView.jsx';
import { Link, usePath } from './router.jsx';

const TITLE = 'AWS flashcards';

// The decks the API has
${DECK_LIST}

${ROUTES}

export default function App() {
  return (
    <AuthProvider>
      <main>
        <h1><Link to="/">{TITLE}</Link></h1>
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
  const path = usePath();
  return (
    <>
      <p className="who">
        Signed in as {user.email}.
        <button id="sign-out" type="button" onClick={signOut}>Sign out</button>
      </p>
${NAV}
      <section className="panel">
        <Page path={path} />
      </section>
    </>
  );
}

${PAGES}
`;

export const CSS = `${CSS_4}h1 a { color: inherit; text-decoration: none; }
.decks a { padding: 6px 10px; border: 1px solid #8a8f98; border-radius: 6px; color: inherit; text-decoration: none; }
.decks a[aria-current="page"] { background: #1d2430; color: white; }
`;

const routerFiles = (router, app) => [
  { path: router.first, starter: router.text },
  ...app,
  { path: 'DeckView.jsx', starter: DECKVIEW_5 },
  { path: 'useDeck.js', starter: USEDECK },
  { path: 'CardList.jsx', starter: CARDLIST_4 },
  { path: 'api.js', starter: API_JS },
  { path: 'main.jsx', starter: MAIN },
  { path: 'index.html', starter: HTML },
  { path: 'style.css', starter: CSS },
];

// Tutorial 3's API, open to anyone, and its 404 for a deck it doesn't have
const WEB = {
  ...Object.fromEntries(DECKS.map((d) => [urlOf(d.id), { json: d, ms: 200 }])),
  ...Object.fromEntries(['nope', 'page', 'cards', 'decks'].map((id) => [urlOf(id), { status: 404, json: { message: `No deck called ${id}` }, ms: 200 }])),
};

// ---------------------------------------------------------------------------
// Probes for the router steps
// ---------------------------------------------------------------------------

const PAGE_PRELUDE = `const TITLES = ${JSON.stringify(TITLES)};
const log = practice.fetchLog;
const shows = (id) => () => practice.text('h2') === TITLES[id];
const home = () => practice.exists('#home');
const notFound = () => practice.all('h1, h2').some((h) => /not found/i.test(h.textContent));
const look = () => ({
  address: practice.address(), h2: practice.text('h2'), home: home(), notFound: notFound(),
  error: practice.text('.error p') || practice.text('.error'), title: document.title, entries: practice.entries(),
  loads: practice.loads.map((l) => ({ url: l.url, how: l.how })),
});
const fullLoads = () => practice.loads.filter((l) => l.how !== 'new tab').length;
`;

export const PROBE_ROUTER = `${PAGE_PRELUDE}
const s = {};
await practice.until(() => shows('compute')() || practice.exists('.error'), 1500);
s.start = look();
const a = (sel) => { const el = practice.$(sel); return el ? { tag: el.tagName.toLowerCase(), href: el.getAttribute('href') } : null; };
s.links = { home: a('h1 a') || a('h1'), storage: a('#deck-storage') };
if (!s.links.home || s.links.home.tag !== 'a' || !s.links.storage || s.links.storage.tag !== 'a') return s;
// A plain click on the title: home
await practice.click('h1 a');
await practice.until(home, 800);
s.toHome = look();
if (fullLoads() || s.toHome.address !== '/' || !s.toHome.home) return s;
// A plain click on a deck
await practice.click('#deck-storage');
await practice.until(shows('storage'), 1500);
s.toStorage = look();
if (fullLoads() || s.toStorage.address !== '/decks/storage' || s.toStorage.h2 !== TITLES.storage) return s;
// Back, Back, Forward
await practice.back();
await practice.until(home, 800);
s.back1 = look();
await practice.back();
await practice.until(shows('compute'), 1500);
s.back2 = look();
await practice.forward();
await practice.until(home, 800);
s.forward = look();
// Ctrl+click and Cmd+click: a new tab, as on any website
const before = practice.entries().paths.length;
await practice.click('#deck-networking', { ctrlKey: true });
await practice.click('#deck-networking', { metaKey: true });
s.modified = { look: look(), added: practice.entries().paths.length - before, tabs: practice.loads.filter((l) => l.how === 'new tab').length };
return s;`;

export const PROBE_ROUTES = `${PAGE_PRELUDE}
const s = {};
await practice.settle(60, 700);
s.start = look();
const backLink = () => practice.$('.panel a[href="/"]');
s.backLink = !!backLink();
if (s.backLink) {
  await practice.click('.panel a[href="/"]');
  await practice.until(home, 800);
}
s.home = look();
const visit = async (path, id) => {
  await practice.visit(path);
  if (id) await practice.until(shows(id), 1500);
  else await practice.settle(60, 700);
  return look();
};
s.deck = await visit('/decks/networking', 'networking');
s.nope = await visit('/decks/nope');
s.decks = await visit('/decks');
s.extra = await visit('/decks/storage/cards');
await practice.back();
await practice.until(() => practice.address() === '/decks', 500);
await practice.settle(60, 500);
s.back = look();
s.asked = log.filter((e) => /\\/decks\\/(nope|page|cards|decks)$/.test(e.url)).map((e) => e.url);
return s;`;

// ---------------------------------------------------------------------------
// Checks for the router steps. Feedback is plain text (no Markdown).
// ---------------------------------------------------------------------------

const pageError = (result) => {
  if (!result.loaded) return 'The page didn\'t load. Look at the first error in the console under the preview.';
  if (!result.errors.length) return null;
  const text = result.errors[0].text;
  if (/SecurityError/.test(text) && /pushState/.test(text)) return `The page has an error: ${text.split('\n')[0]} pushState only takes an address on the page's own site: a path such as /decks/storage.`;
  if (/is not a function/.test(text) && /usePath|navigate|Link/.test(text)) return `The page has an error: ${text.split('\n')[0]} router.jsx must export usePath, navigate and Link: App.jsx imports all three.`;
  return `The page has an error: ${text}`;
};
const unread = (probe, probeError) => (probeError || !probe ? `The check couldn't read the page (${probeError || 'no answer'}). Run the page and try again.` : null);

const RELOAD_LINK = 'A plain click on a Link loaded the whole page again: the browser follows an <a href> unless its click event\'s default is prevented. In Link\'s onClick, call event.preventDefault(), then navigate(to). (Leave clicks with a modifier key alone: those open a new tab.)';
const fullLoadFeedback = (look) => {
  const load = look.loads.find((l) => l.how !== 'new tab');
  if (!load) return null;
  if (/^Following the link/.test(load.how)) return RELOAD_LINK;
  return `navigate() changed the address with ${load.how.replace(/^Setting /, '')}, which loads the whole page again from the server: the app starts from scratch. Change the address with window.history.pushState(null, '', to): the address changes, nothing is loaded.`;
};
const showing = (look) => (look.home ? 'the start page' : look.notFound ? 'a "not found" page' : look.h2 ? `"${look.h2}"` : look.error ? `an error ("${look.error}")` : 'nothing yet');

const checkRouter = ({ result, probe, probeError }) => {
  const err = pageError(result) || unread(probe, probeError);
  if (err) return err;
  const s = probe;
  if (s.start.h2 !== TITLES.compute) {
    return `The page opened at /decks/compute, as if someone followed a link to it, but it shows ${showing(s.start)}. usePath() must start from the address the page is at: window.location.pathname.`;
  }
  if (!s.links.home || s.links.home.tag !== 'a' || !s.links.storage || s.links.storage.tag !== 'a') {
    return 'Link must render a real <a> element, with the other props it gets (id, aria-current) passed on to it: return <a href={to} onClick={...} {...rest}>{children}</a>.';
  }
  if (s.links.storage.href !== '/decks/storage' || s.links.home.href !== '/') {
    return `A Link to /decks/storage should be <a href="/decks/storage">, but its href is ${JSON.stringify(s.links.storage.href)}. A real href lets people open the page in a new tab, copy the address, and lets screen readers call it a link.`;
  }
  for (const [look, want, name] of [[s.toHome, '/', 'the start page'], [s.toStorage, '/decks/storage', 'Storage and data']]) {
    if (!look) continue;
    const load = fullLoadFeedback(look);
    if (load) return load;
    if (look.address !== want) {
      return `Clicking the link to ${want} didn't change the address (it is still ${look.address}). navigate(to) should add an entry to the browser's history: window.history.pushState(null, '', to).`;
    }
    const shown = want === '/' ? look.home : look.h2 === TITLES.storage;
    if (!shown && want === '/' && showing(look) !== showing(s.start)) {
      return `Clicking the link changed the address to /, and the page rendered again, but it shows ${showing(look)} instead of the start page. usePath should return the path (/ or /decks/storage): window.location.pathname, not the whole address (window.location.href).`;
    }
    if (!shown) {
      return `Clicking the link changed the address to ${want}, but the page still shows ${showing(look)}. pushState changes the address and nothing else: it doesn't tell React. After pushState, let usePath know (dispatch an event it listens for), so the components that use it render again.`;
    }
  }
  if (s.toStorage.entries.paths.length !== 3) {
    return `Two clicks should add two entries to the history (/decks/compute, /, /decks/storage), but it holds ${s.toStorage.entries.paths.join(', ')}. Push once per click, and use pushState (not replaceState), or Back can't return.`;
  }
  if (s.back1.address === '/' && !s.back1.home) {
    return `Back changed the address to /, but the page still shows ${showing(s.back1)}. The browser fires a popstate event on window when the person goes Back or Forward: usePath must listen for it, and render with the new path.`;
  }
  if (!s.back1.home || s.back2.h2 !== TITLES.compute || !s.forward.home) {
    return `Back, Back and Forward should show the start page, Compute and messaging, then the start page again. They showed ${showing(s.back1)}, ${showing(s.back2)} and ${showing(s.forward)}.`;
  }
  if (s.modified.added || s.modified.look.address !== '/') {
    return 'A Ctrl+click (Cmd+click on a Mac) on a link should open it in a new tab, as on any website, but Link took it over and navigated in this tab. In onClick, return before preventDefault when event.button isn\'t 0 or event.ctrlKey, metaKey, shiftKey or altKey is true.';
  }
  return true;
};

const checkRoutes = ({ result, probe, probeError }) => {
  const err = pageError(result) || unread(probe, probeError);
  if (err) return err;
  const s = probe;
  const NF = (path, look) => {
    if (look.notFound) return null;
    const asked = look.error ? ` It asked the API for a deck called "${path.split('/').pop()}", and shows the error.` : '';
    return `At ${path} the page shows ${showing(look)}.${asked} An address the app doesn't know should get a page with a "Page not found" heading, without asking the API: match the address against the routes (/ and /decks/<an id from DECKS>), and show NotFound for anything else.`;
  };
  const first = NF('/no/such/page', s.start);
  if (first) return `The page opened at /no/such/page, as if someone followed an old link. ${first.replace(/^At \/no\/such\/page the page/, 'It')}`;
  if (!s.backLink) return 'The "not found" page should have a link back to the decks: <Link to="/">Back to the decks</Link>.';
  const load = fullLoadFeedback(s.home);
  if (load) return load;
  if (!s.home.home) return `The link back to the decks should show the start page, but it shows ${showing(s.home)}.`;
  if (s.deck.h2 !== TITLES.networking) return `At /decks/networking the page should show the Networking deck, but it shows ${showing(s.deck)}.`;
  for (const [path, look] of [['/decks/nope', s.nope], ['/decks', s.decks], ['/decks/storage/cards', s.extra], ['/decks (after Back)', s.back]]) {
    const nf = NF(path.split(' ')[0], look);
    if (nf) return nf;
  }
  if (s.asked.length) {
    const names = [...new Set(s.asked.map((u) => u.split('/').pop()))].map((n) => `"${n}"`).join(', ');
    return `The "not found" page shows, but the app still asked the API for ${names}. Decide the route first, and render DeckView only for a deck in DECKS: an unknown address shouldn't reach the API.`;
  }
  const titles = [
    ['/no/such/page', s.start.title, 'Page not found · AWS flashcards'],
    ['/', s.home.title, 'AWS flashcards'],
    ['/decks/networking', s.deck.title, `${TITLES.networking} · AWS flashcards`],
    ['/decks/nope', s.nope.title, 'Page not found · AWS flashcards'],
  ];
  for (const [path, got, want] of titles) {
    if (got !== want) {
      return `At ${path} the page's title (the tab's name, and what a screen reader announces) is "${got}"; it should be "${want}". Render a <title> in each page (React 19 moves it into <head>), with one string: <title>{\`\${deck.title} · AWS flashcards\`}</title>.`;
    }
  }
  return true;
};

// ---------------------------------------------------------------------------
// The build (the node steps' dist/), the account, and probes on fresh copies
// ---------------------------------------------------------------------------

export const BUCKET = 'flashcards-site-111122223333';
export const DISTRIBUTION = 'E2FLASHCARDS7Q';
// A second site in the practice account: the check deploys there too, so deploy() must use what it is given
const OTHER = { bucket: 'flashcards-staging-111122223333', distributionId: 'E9STAGING4KD2' };
const JS = 'assets/index-BqX3f9aZ.js';
const CSS_FILE = 'assets/index-D8sK2LmQ.css';
export const DIST = {
  'index.html': `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/vite.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>AWS flashcards</title>
    <script type="module" crossorigin src="/${JS}"></script>
    <link rel="stylesheet" crossorigin href="/${CSS_FILE}">
  </head>
  <body>
    <div id="root"></div>
  </body>
</html>
`,
  [JS]: 'const e="https://k7x2m9q4re.execute-api.us-east-1.amazonaws.com";/* …the app, React included… */\n',
  [CSS_FILE]: 'body{font-family:system-ui,sans-serif;margin:1.5rem}\n',
  'vite.svg': '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><rect width="32" height="32" fill="#646cff"/></svg>\n',
};
// The next build: new hashes, new names
const DIST_NEXT = Object.fromEntries(Object.entries(DIST).map(([p, text]) => [
  p.replace('BqX3f9aZ', 'Cw7Lp2Rt').replace('D8sK2LmQ', 'Ha4Vn6Yx'),
  text.replace('BqX3f9aZ', 'Cw7Lp2Rt').replace('D8sK2LmQ', 'Ha4Vn6Yx'),
]));
const OLD_ASSET = 'assets/index-A1b2C3d4.js';

const scenario = () => ({
  aws: {
    s3: {
      // What the last deploy left: an index.html and the files it names
      [BUCKET]: {
        'index.html': { body: DIST['index.html'].replace('BqX3f9aZ', 'A1b2C3d4'), contentType: 'text/html; charset=utf-8', cacheControl: 'no-cache' },
        [OLD_ASSET]: { body: 'console.log("the last build");\n', contentType: 'text/javascript; charset=utf-8', cacheControl: 'public, max-age=31536000, immutable' },
      },
      [OTHER.bucket]: {},
    },
    cloudfront: { distributions: [{ id: DISTRIBUTION, domain: 'd111111abcdef8.cloudfront.net' }, { id: OTHER.distributionId, domain: 'd222222abcdef8.cloudfront.net' }] },
  },
});

export const DIST_JS = `// What \`vite build\` wrote in dist/, as the practice account sees it (path -> contents).
// Your project's scripts/main.js reads the real dist/ folder instead.
export const DIST = ${JSON.stringify(DIST, null, 2)};

// The practice account's bucket and CloudFront distribution
export const BUCKET = '${BUCKET}';
export const DISTRIBUTION_ID = '${DISTRIBUTION}';
`;

const freshProbe = (body) => `const __saved = practice.checkpoint();
try {
  practice.restore();
${body}
} finally { practice.restore(__saved); }`;

// Content-Type and Cache-Control per file ------------------------------------------

export const HEADERS_STARTER = `// Content-Type and Cache-Control for each file \`vite build\` writes to dist/.
// headersFor('assets/index-BqX3f9aZ.js') -> { ContentType: '...', CacheControl: '...' },
// ready to spread into a PutObjectCommand.
//
// TODO 1: ContentType from the file's extension: html, js, css, svg, png, ico,
//         txt, woff2 and webmanifest (application/octet-stream for anything else).
// TODO 2: CacheControl: 'public, max-age=31536000, immutable' for files whose
//         names change with their contents (Vite puts those in assets/), and
//         'no-cache' for everything else (index.html, the files from public/).
export function headersFor(path) {
  return {};
}
`;

export const HEADERS = `// Content-Type and Cache-Control for each file \`vite build\` writes to dist/.
// headersFor('assets/index-BqX3f9aZ.js') -> { ContentType: '...', CacheControl: '...' },
// ready to spread into a PutObjectCommand.
const TYPES = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8',
  svg: 'image/svg+xml',
  png: 'image/png',
  ico: 'image/x-icon',
  txt: 'text/plain; charset=utf-8',
  woff2: 'font/woff2',
  webmanifest: 'application/manifest+json',
};

// Vite names what it builds into assets/ after its contents (index-BqX3f9aZ.js):
// a new build means a new name, so a copy can be kept for a year.
const FOREVER = 'public, max-age=31536000, immutable';
// Everything else keeps its name from one build to the next: check every time.
const CHECK_FIRST = 'no-cache';

export function headersFor(path) {
  const name = path.split('/').pop();
  const extension = name.includes('.') ? name.split('.').pop().toLowerCase() : '';
  return {
    ContentType: TYPES[extension] || 'application/octet-stream',
    CacheControl: path.startsWith('assets/') ? FOREVER : CHECK_FIRST,
  };
}
`;

// [path, media types accepted, long cache?]
const HEADER_CASES = [
  ['index.html', ['text/html'], false],
  [JS, ['text/javascript', 'application/javascript'], true],
  [CSS_FILE, ['text/css'], true],
  ['assets/logo-C4e7Hn1P.svg', ['image/svg+xml'], true],
  ['assets/inter-latin-Bx91kQ2m.woff2', ['font/woff2'], true],
  ['vite.svg', ['image/svg+xml'], false],
  ['favicon.ico', ['image/x-icon', 'image/vnd.microsoft.icon'], false],
  ['robots.txt', ['text/plain'], false],
  ['social-preview.png', ['image/png'], false],
  ['manifest.webmanifest', ['application/manifest+json', 'application/json'], false],
];

export const PROBE_HEADERS = `if (typeof mod.headersFor !== 'function') return { missing: true };
const out = [];
for (const path of ${JSON.stringify(HEADER_CASES.map((c) => c[0]))}) {
  try { const h = mod.headersFor(path); out.push({ path, h: h && typeof h === 'object' ? { ContentType: h.ContentType, CacheControl: h.CacheControl, keys: Object.keys(h), array: Array.isArray(h) } : h }); }
  catch (e) { out.push({ path, error: e.name + ': ' + e.message }); }
}
return { out };`;

const LONG = /max-age=(\d+)/;
const longCache = (v) => {
  const m = LONG.exec(v || '');
  return !!m && Number(m[1]) >= 31536000 && /\bimmutable\b/.test(v) && !/no-cache|no-store|private/.test(v);
};
const alwaysCheck = (v) => {
  const m = LONG.exec(v || '');
  return /no-cache|no-store/.test(v || '') || (!!m && Number(m[1]) === 0);
};
const mediaType = (v) => String(v || '').split(';')[0].trim().toLowerCase();

const typeFeedback = (path, got) => {
  if (/\.js$/.test(path)) {
    return `${path} would be served as ${got || 'nothing'}. Browsers refuse to run a module script that isn't served as JavaScript ("Expected a JavaScript module script but the server responded with a MIME type of ..."), and the app never starts. Use text/javascript.`;
  }
  return `${path} would be served as ${got || 'nothing'}: S3 sends back whatever Content-Type you upload with (binary/octet-stream when there's none), and browsers go by it. Use the type for its extension.`;
};

const checkHeaders = ({ result, probe, probeError }) => {
  if (result && result.error) return `headers.js stopped with ${result.error.type}: ${result.error.message}`;
  if (probeError || !probe) return null;
  if (probe.missing) return 'headers.js must export headersFor(path). "Start over" brings the starter back.';
  for (const { path, h, error } of probe.out) {
    if (error) return `headersFor('${path}') threw ${error}.`;
    if (!h || typeof h !== 'object') return `headersFor('${path}') should return an object, { ContentType, CacheControl }: the names a PutObjectCommand takes.`;
  }
  const at = (p) => probe.out.find((o) => o.path === p).h;
  if (probe.out.every((o) => !o.h.keys.length)) return null; // the starter, untouched
  if (!probe.out.some((o) => o.h.keys.includes('ContentType') || o.h.keys.includes('CacheControl'))) {
    const first = probe.out[0].h;
    const what = first.array ? 'an array' : `an object with ${first.keys.length ? `keys: ${first.keys.join(', ')}` : 'no keys'}`;
    return `headersFor should return { ContentType, CacheControl }, the names PutObjectCommand takes (with capital letters); for index.html it returned ${what}.`;
  }
  for (const [path, types] of HEADER_CASES) {
    const h = at(path);
    if (!types.includes(mediaType(h.ContentType))) return typeFeedback(path, h.ContentType);
  }
  const index = at('index.html').CacheControl;
  if (longCache(index) || (LONG.exec(index || '') && Number(LONG.exec(index)[1]) > 0)) {
    return `index.html would be cached with "${index}". It keeps its name from build to build, so for as long as a browser keeps that copy it would load the old app (and old index.html files name old files). Give index.html no-cache: browsers and CloudFront check for a new one before using a copy.`;
  }
  if (!alwaysCheck(index)) {
    return index === undefined || index === null || index === ''
      ? 'index.html would be sent with no Cache-Control. Without one, browsers guess how long to keep a copy, and may run an old build after a deploy. Give it no-cache: kept, but checked before each use.'
      : `index.html would be sent with Cache-Control "${index}", which doesn't make browsers check for a new one. It is the file that says which build to run: give it no-cache.`;
  }
  for (const [path, , long] of HEADER_CASES) {
    const v = at(path).CacheControl;
    if (long && !longCache(v)) {
      return `${path} would be sent with Cache-Control "${v ?? '(none)'}". Its name changes whenever its contents do, so a copy can never be out of date: give it public, max-age=31536000, immutable, and browsers keep it for a year without asking again.`;
    }
    if (!long && !alwaysCheck(v)) {
      if (v === undefined || v === null || v === '') return `${path} would be sent with no Cache-Control, so browsers guess how long to keep it. It comes from public/ and keeps its name in every build: give it no-cache.`;
      return `${path} would be sent with Cache-Control "${v}". It comes from public/ and keeps its name in every build, so a long cache would keep the old one. Only files in assets/ have a hash in their name: everything else gets no-cache.`;
    }
  }
  return true;
};

// The deploy script ---------------------------------------------------------------

const DEPLOY_HEAD = `import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { CloudFrontClient, CreateInvalidationCommand } from '@aws-sdk/client-cloudfront';
import { headersFor } from './headers.js';`;

const PRACTICE_RUN = `

// Practice only: Run deploys the build in dist.js to the practice account.
// (Your project's scripts/main.js does it with the real dist/ folder.)
const result = await deploy(DIST, { bucket: BUCKET, distributionId: DISTRIBUTION_ID });
console.log(result);
`;

const DEPLOY_BODY = `const s3 = new S3Client({});
const cloudfront = new CloudFrontClient({});

// Upload a build (files: { 'index.html': ..., 'assets/index-BqX3f9aZ.js': ... }),
// then clear CloudFront's copies. Returns { uploaded, invalidationId }.
export async function deploy(files, { bucket, distributionId }) {
  const paths = Object.keys(files);
  // index.html last: until it's there, visitors keep getting the old one,
  // and the old files it names are still in the bucket
  const order = [...paths.filter((p) => p !== 'index.html'), ...paths.filter((p) => p === 'index.html')];
  for (const path of order) {
    await s3.send(new PutObjectCommand({ Bucket: bucket, Key: path, Body: files[path], ...headersFor(path) }));
  }
  // One path that clears everything CloudFront has, whatever address it is under.
  // A new CallerReference each time, or CloudFront hands back the last invalidation.
  const answer = await cloudfront.send(new CreateInvalidationCommand({
    DistributionId: distributionId,
    InvalidationBatch: {
      CallerReference: \`deploy-\${Date.now()}\`,
      Paths: { Quantity: 1, Items: ['/*'] },
    },
  }));
  return { uploaded: order.length, invalidationId: answer.Invalidation.Id };
}`;

export const DEPLOY_STARTER = `${DEPLOY_HEAD}
import { DIST, BUCKET, DISTRIBUTION_ID } from './dist.js';

const s3 = new S3Client({});
const cloudfront = new CloudFrontClient({});

// Upload a build (files: { 'index.html': ..., 'assets/index-BqX3f9aZ.js': ... }),
// then clear CloudFront's copies. Returns { uploaded, invalidationId }.
// TODO 1: upload every file with a PutObjectCommand, with the Content-Type and
//         Cache-Control from headersFor(path). index.html goes up last, after
//         every other upload has finished.
// TODO 2: then one CreateInvalidationCommand on distributionId, for "/*", with
//         a CallerReference that's new every time (\`deploy-\${Date.now()}\`).
// It never deletes anything: a tab opened before the deploy may still ask for old files.
export async function deploy(files, { bucket, distributionId }) {
  return { uploaded: 0, invalidationId: null };
}${PRACTICE_RUN}`;

export const DEPLOY = `${DEPLOY_HEAD}
import { DIST, BUCKET, DISTRIBUTION_ID } from './dist.js';

${DEPLOY_BODY}${PRACTICE_RUN}`;

// For the Build step: the same deploy(), without the practice run
export const DEPLOY_PROJECT = `${DEPLOY_HEAD}

${DEPLOY_BODY}
`;

export const MAIN_SCRIPT = `// node scripts/main.js: upload dist/ (after npm run build) and clear CloudFront's copies.
// BUCKET and DISTRIBUTION_ID come from the environment (the workflow sets them);
// AWS credentials and the Region come from the usual places (AWS_REGION, your profile).
import { readdir, readFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { deploy } from './deploy.js';

const { BUCKET, DISTRIBUTION_ID } = process.env;
if (!BUCKET || !DISTRIBUTION_ID) {
  console.error('Set BUCKET and DISTRIBUTION_ID: BUCKET=my-bucket DISTRIBUTION_ID=E123 node scripts/main.js');
  process.exit(2);
}

// Every file under dist/, by its path in the bucket (assets/index-BqX3f9aZ.js)
const files = {};
for (const entry of await readdir('dist', { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue;
  const full = join(entry.parentPath, entry.name);
  files[relative('dist', full).split(sep).join('/')] = await readFile(full);
}
if (!files['index.html']) {
  console.error('No dist/index.html: run npm run build first.');
  process.exit(1);
}

const { uploaded, invalidationId } = await deploy(files, { bucket: BUCKET, distributionId: DISTRIBUTION_ID });
console.log(\`Uploaded \${uploaded} files to s3://\${BUCKET}; invalidation \${invalidationId} started.\`);
`;

export const PROBE_DEPLOY = freshProbe(`  if (typeof mod.deploy !== 'function') return { missing: true };
  const DIST = ${JSON.stringify(DIST)};
  const NEXT = ${JSON.stringify(DIST_NEXT)};
  const target = { bucket: '${BUCKET}', distributionId: '${DISTRIBUTION}' };
  const callsSince = (n) => practice.state.calls.slice(n).map((c) => ({
    service: c.service, command: c.command, bucket: c.input.Bucket, key: c.input.Key, type: c.input.ContentType, cache: c.input.CacheControl,
    dist: c.input.DistributionId, ref: c.input.InvalidationBatch && c.input.InvalidationBatch.CallerReference,
    paths: c.input.InvalidationBatch && c.input.InvalidationBatch.Paths ? c.input.InvalidationBatch.Paths.Items : null,
    started: c.started, ended: c.ended,
  }));
  const deployOnce = async (files, to = target) => {
    const n = practice.state.calls.length;
    let out = null; let error = null;
    try { out = await mod.deploy(files, to); } catch (e) { error = (e && e.name) + ': ' + (e && e.message); }
    const aws = practice.aws();
    const bucket = aws.s3[to.bucket] || {};
    let shape = null;
    try { shape = out && typeof out === 'object' ? { uploaded: out.uploaded, invalidationId: typeof out.invalidationId === 'string' ? 'string' : String(out.invalidationId) } : String(out); } catch (e) { shape = 'unreadable'; }
    return {
      error, shape, calls: callsSince(n),
      objects: Object.fromEntries(Object.entries(bucket).map(([k, o]) => [k, { type: o.contentType, cache: o.cacheControl, text: o.text }])),
      invalidations: (aws.cloudfront[to.distributionId] || { invalidations: [] }).invalidations.map((i) => ({ id: i.Id, paths: i.InvalidationBatch.Paths.Items })),
    };
  };
  const s = {};
  s.first = await deployOnce(DIST);
  if (s.first.error) return s;
  // The same build again a moment later (a re-run of the workflow)
  await new Promise((r) => setTimeout(r, 5));
  s.again = await deployOnce(DIST);
  await new Promise((r) => setTimeout(r, 5));
  s.next = await deployOnce(NEXT);
  // Another site in the same account: deploy() must use the bucket and distribution it is given
  s.other = await deployOnce(DIST, ${JSON.stringify(OTHER)});
  return s;`);

const expectedHeaders = (path) => {
  const name = path.split('/').pop();
  const ext = name.split('.').pop();
  const TYPES = { html: ['text/html'], js: ['text/javascript', 'application/javascript'], css: ['text/css'], svg: ['image/svg+xml'] };
  return { types: TYPES[ext], long: path.startsWith('assets/') };
};

const invalidationFeedback = (paths, count) => {
  if (!paths || !paths.length) return 'The invalidation has no paths: Paths: { Quantity: 1, Items: [\'/*\'] }.';
  if (paths.includes('/*')) return null;
  if (paths.length >= count - 1) {
    return `The invalidation lists every file (${paths.length} paths). Each path counts towards the 1,000 free a month, the hashed files are new names nobody has cached, and page addresses such as /decks/storage (which the function rewrites to /index.html) aren't on the list. One path, "/*", clears everything CloudFront has, and counts as one.`;
  }
  return `The invalidation clears ${paths.join(', ')}. Page addresses such as /decks/storage reach CloudFront as one address and are rewritten to another, and AWS's advice for an edge function that rewrites the URI (written for Lambda@Edge) is to invalidate both the address asked for and the rewritten one. Rather than list them, invalidate "/*": one path, everything CloudFront has.`;
};

const checkDeploy = ({ result, probe, probeError }) => {
  // Run deploys too (the practice run at the bottom of deploy.js): its error is the one to show
  if (result && result.error) return `deploy.js stopped with ${result.error.type}: ${result.error.message}`;
  if (probeError || !probe) return null;
  if (probe.missing) return 'deploy.js must export deploy(files, { bucket, distributionId }). "Start over" brings the starter back.';
  const { first, again, next } = probe;
  if (first.error) return `deploy(files, { bucket, distributionId }) threw ${first.error}`;
  const puts = first.calls.filter((c) => c.command === 'PutObjectCommand');
  const invs = first.calls.filter((c) => c.command === 'CreateInvalidationCommand');
  if (!puts.length && !invs.length) return null; // the starter
  const paths = Object.keys(DIST);
  if (puts.some((c) => c.bucket !== BUCKET)) return `Upload to the bucket deploy() is given (bucket), not "${puts.find((c) => c.bucket !== BUCKET).bucket}".`;
  for (const p of paths) {
    const n = puts.filter((c) => c.key === p).length;
    if (n === 0) return `${p} wasn't uploaded. Upload every file in files: Object.keys(files) gives their paths, which are also their keys in the bucket.`;
    if (n > 1) return `${p} was uploaded ${n} times in one deploy. Once each is enough.`;
    if (first.objects[p] && first.objects[p].text !== DIST[p]) return `${p} is in the bucket, but not with its contents: Body: files[path].`;
  }
  for (const c of puts) {
    const want = expectedHeaders(c.key);
    if (!want.types.includes(mediaType(c.type))) return `${c.key} was uploaded with Content-Type ${c.type || '(none)'}. Spread headersFor(path) into the PutObjectCommand: { Bucket, Key, Body, ...headersFor(path) }.`;
    if (want.long ? !longCache(c.cache) : !alwaysCheck(c.cache)) return `${c.key} was uploaded with Cache-Control ${c.cache || '(none)'}. Spread headersFor(path) into the PutObjectCommand, so each file gets its own rule.`;
  }
  const index = puts.find((c) => c.key === 'index.html');
  const others = puts.filter((c) => c.key !== 'index.html');
  const lastOther = Math.max(...others.map((c) => c.ended || 0));
  if (index.started < lastOther) {
    const allAtOnce = others.some((c) => c.started < index.started && c.ended > index.started);
    return allAtOnce
      ? 'index.html was uploaded together with the other files, so it can be in the bucket before the files it names. Upload the others first and wait for them all (await Promise.all(...) or a for loop with await), then index.html.'
      : 'index.html went up before the other files. For those moments visitors get a new index.html that names files not in the bucket yet, and see a blank page. Upload everything else first, index.html last.';
  }
  if (!invs.length) return 'The files are up, but CloudFront still has copies of the old index.html and of the pages. After the uploads, send one CreateInvalidationCommand for "/*".';
  if (invs.length > 1) return `One deploy sent ${invs.length} invalidations. Send one, with every path in it ("/*" is one path).`;
  if (invs[0].dist !== DISTRIBUTION) return `Invalidate the distribution deploy() is given (distributionId), not "${invs[0].dist}".`;
  const invFeedback = invalidationFeedback(invs[0].paths, paths.length);
  if (invFeedback) return invFeedback;
  if (invs[0].started < index.ended) return 'The invalidation went out before index.html was up: CloudFront may fetch the old one again and keep it. Invalidate after the last upload.';
  if (first.objects[OLD_ASSET] === undefined) {
    return `The deploy deleted ${OLD_ASSET}, a file of the last build. A tab opened before the deploy still runs the last build, and may still ask for its files. Leave old files where they are: they cost next to nothing.`;
  }
  if (again.error) return `Deploying the same build a second time threw ${again.error}. A deploy should be safe to run again (a re-run of the workflow does exactly that).`;
  if (again.invalidations.length < 2) {
    const ref = invs[0].ref;
    return `Deploying a second time made no new invalidation: CloudFront gave back the first one, because the CallerReference ("${ref}") was the same. Make it new every time: \`deploy-\${Date.now()}\`.`;
  }
  if (next.error) return `Deploying the next build threw ${next.error}.`;
  const nextIndex = next.objects['index.html'];
  if (!nextIndex || nextIndex.text !== DIST_NEXT['index.html']) return 'After deploying the next build, the bucket should hold its index.html.';
  if (!next.objects[JS] || !next.objects[OLD_ASSET]) return 'Deploying the next build deleted the files of the builds before it. Leave them: a tab opened before the deploy may still ask for them.';
  const { other } = probe;
  if (other.error) return `deploy(files, { bucket: '${OTHER.bucket}', distributionId: '${OTHER.distributionId}' }) threw ${other.error}`;
  const otherPuts = other.calls.filter((c) => c.command === 'PutObjectCommand');
  const otherInvs = other.calls.filter((c) => c.command === 'CreateInvalidationCommand');
  if (otherPuts.some((c) => c.bucket !== OTHER.bucket)) {
    return `Given the bucket "${OTHER.bucket}", deploy() still uploaded to "${otherPuts.find((c) => c.bucket !== OTHER.bucket).bucket}". Use the bucket parameter, not the constant from dist.js: the pipeline passes its own.`;
  }
  if (otherInvs.some((c) => c.dist !== OTHER.distributionId)) {
    return `Given the distribution "${OTHER.distributionId}", deploy() still invalidated "${otherInvs.find((c) => c.dist !== OTHER.distributionId).dist}". Use the distributionId parameter, not the constant from dist.js.`;
  }
  const shape = first.shape;
  if (!shape || typeof shape !== 'object' || shape.uploaded !== paths.length || shape.invalidationId !== 'string') {
    const got = shape && typeof shape === 'object' ? `{ uploaded: ${shape.uploaded}, invalidationId: ${shape.invalidationId === 'string' ? 'a string' : shape.invalidationId} }` : shape;
    return `deploy() should return { uploaded, invalidationId }: the number of files uploaded (${paths.length} here) and the invalidation's Id (answer.Invalidation.Id). It returned ${got}. scripts/main.js prints both.`;
  }
  return true;
};

// The CloudFront Function --------------------------------------------------------

const FUNCTION_HEAD = `// CloudFront Function (JavaScript runtime 2.0), on the default cache behavior's
// viewer requests. Addresses of pages (/, /decks/storage) get the app's one
// index.html; files (/assets/index-BqX3f9aZ.js, /vite.svg) go to S3 as asked,
// so a file that isn't there is still an error.`;

export const FUNCTION_STARTER = `${FUNCTION_HEAD}
// TODO: when the last part of request.uri has no dot (no file extension), set
//       request.uri to '/index.html'. Return the request.
// (CloudFront Functions take no \`export\`: the Build step's copy leaves it out.)
export function handler(event) {
  const request = event.request;
  return request;
}
`;

export const FUNCTION = `${FUNCTION_HEAD}
// (CloudFront Functions take no \`export\`: the Build step's copy leaves it out.)
export function handler(event) {
  const request = event.request;
  const last = request.uri.split('/').pop();
  if (!last.includes('.')) {
    request.uri = '/index.html';
  }
  return request;
}
`;

// What the Build step uploads: the same function, as CloudFront Functions take it
export const cloudFrontCopy = (code) => code.replace(/^\/\/ \(CloudFront Functions take no `export`[^\n]*\n/m, '').replace(/^export function handler/m, 'function handler');

const eventFor = (uri, querystring = {}) => ({
  version: '1.0',
  context: { distributionDomainName: 'd111111abcdef8.cloudfront.net', distributionId: DISTRIBUTION, eventType: 'viewer-request', requestId: 'EXAMPLE-request-id==' },
  viewer: { ip: '198.51.100.11' },
  request: { method: 'GET', uri, querystring, headers: { host: { value: 'd111111abcdef8.cloudfront.net' }, accept: { value: 'text/html' } }, cookies: {} },
});

export const FUNCTION_TESTS = `import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handler } from './spa-rewrite.js';

const request = (uri) => ({
  version: '1.0',
  context: { eventType: 'viewer-request' },
  viewer: { ip: '198.51.100.11' },
  request: { method: 'GET', uri, querystring: {}, headers: {}, cookies: {} },
});

test('a page address gets index.html', () => {
  assert.equal(handler(request('/decks/storage')).uri, '/index.html');
});

test('the start page gets index.html', () => {
  assert.equal(handler(request('/')).uri, '/index.html');
});

test('a file goes to S3 as asked', () => {
  assert.equal(handler(request('/assets/index-BqX3f9aZ.js')).uri, '/assets/index-BqX3f9aZ.js');
});
`;

// [uri, expected uri]
const FUNCTION_CASES = [
  ['/', '/index.html'],
  ['/decks/storage', '/index.html'],
  ['/decks/compute', '/index.html'],
  ['/no/such/page', '/index.html'],
  ['/index.html', '/index.html'],
  [`/${JS}`, `/${JS}`],
  [`/${CSS_FILE}`, `/${CSS_FILE}`],
  ['/vite.svg', '/vite.svg'],
  ['/robots.txt', '/robots.txt'],
  ['/favicon.ico', '/favicon.ico'],
  ['/assets/index-Zz9Yy8Xx.js', '/assets/index-Zz9Yy8Xx.js'],
];

const FUNCTION_EVENTS = FUNCTION_CASES.map(([uri]) => eventFor(uri, uri === '/decks/storage' ? { tab: { value: 'cards' } } : {}));

export const PROBE_FUNCTION = `if (typeof mod.handler !== 'function') return { missing: true };
const out = [];
for (const event of ${JSON.stringify(FUNCTION_EVENTS)}) {
  const uri = event.request.uri;
  try {
    let r = mod.handler(event);
    if (r && typeof r.then === 'function') r = await r;
    out.push({ uri, isEvent: r === event, isRequest: r === event.request, uri2: r && r.uri, status: r && r.statusCode, keys: r && typeof r === 'object' ? Object.keys(r) : null, query: r && r.querystring });
  } catch (e) { out.push({ uri, error: e.name + ': ' + e.message }); }
}
return { out };`;

const checkFunction = ({ result, probe, probeError }) => {
  if (result && result.error) return `spa-rewrite.js stopped with ${result.error.type}: ${result.error.message}`;
  if (probeError || !probe) return null;
  if (probe.missing) return 'Run spa-rewrite.js (its own Run button): the check reads its handler. It must export function handler(event).';
  const at = (uri) => probe.out.find((o) => o.uri === uri);
  for (const o of probe.out) {
    if (o.error) return `handler threw ${o.error} for ${o.uri}.`;
    if (o.isEvent) return 'The function returned the whole event. A viewer request function returns the request (event.request), changed or not, or a response of its own.';
    if (o.status) {
      return `For ${o.uri} the function answered ${o.status} itself. A redirect would send the person to another address (and a deep link to /decks/storage would land on /). Change request.uri instead, and return the request: CloudFront then fetches index.html, and the address in the browser stays /decks/storage.`;
    }
    if (!o.keys || !o.keys.includes('uri')) return `For ${o.uri} the function returned ${o.keys ? `an object without a uri (${o.keys.join(', ')})` : 'nothing'}. Return the request: return request;`;
  }
  if (probe.out.every((o) => o.uri2 === o.uri)) return null; // the starter
  const deep = at('/decks/storage').uri2;
  if (deep === '/decks/storage/index.html') {
    return 'That\'s AWS\'s example for sites with an index.html in every folder: /decks/storage becomes /decks/storage/index.html, which isn\'t in the bucket. Vite builds one index.html, at the top, for every page: rewrite page addresses to /index.html.';
  }
  for (const [uri, want] of FUNCTION_CASES) {
    const got = at(uri).uri2;
    if (got === want) continue;
    if (want === '/index.html') {
      return `${uri} goes to S3 as ${got}. The bucket has no such key, and S3 answers 403 (CloudFront may not list the bucket, so S3 doesn't say "not found"). Every address without a file extension is a page of the app: rewrite it to /index.html.`;
    }
    if (got === '/index.html') {
      return `${uri} would get index.html, with 200. For a file that should be JavaScript, CSS or an icon, the browser gets an HTML page instead (a script then fails with "Expected a JavaScript module script but the server responded with a MIME type of text/html"), and a missing file is never an error you can see. Rewrite only addresses whose last part has no dot.`;
    }
    return `${uri} should go to S3 as it is, but the function changed it to ${got}.`;
  }
  const q = at('/decks/storage');
  if (!q.query || !q.query.tab || q.query.tab.value !== 'cards') return 'Leave request.querystring as it is: the app may read it.';
  return true;
};

// ---------------------------------------------------------------------------
// Downloads for the Build step
// ---------------------------------------------------------------------------

export const WORKFLOW = `name: Deploy the site

on:
  push:
    branches: [main]

# Every job: read the repository, nothing else
permissions:
  contents: read

# One deploy at a time; a newer push waits for the one running
concurrency:
  group: deploy-site
  cancel-in-progress: false

jobs:
  # Installs packages, runs tests, builds: third-party code runs here, so this job can't sign in to AWS
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 24
          cache: npm
      - run: npm ci
      - run: npm test --if-present
      # VITE_ values are written into the JavaScript, for anyone to read: variables, not secrets
      - run: npm run build
        env:
          VITE_API_URL: \${{ vars.VITE_API_URL }}
          VITE_COGNITO_USER_POOL_ID: \${{ vars.VITE_COGNITO_USER_POOL_ID }}
          VITE_COGNITO_CLIENT_ID: \${{ vars.VITE_COGNITO_CLIENT_ID }}
      - uses: actions/upload-artifact@v7
        with:
          name: dist
          path: dist/
          retention-days: 1

  # Signs in to AWS and uploads what the build job made; runs no install scripts, tests or build
  deploy:
    needs: build
    runs-on: ubuntu-latest
    permissions:
      contents: read
      id-token: write
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 24
          cache: npm
      - run: npm ci --ignore-scripts
      - uses: actions/download-artifact@v8
        with:
          name: dist
          path: dist
      - uses: aws-actions/configure-aws-credentials@v6
        with:
          role-to-assume: \${{ vars.DEPLOY_ROLE_ARN }}
          aws-region: \${{ vars.AWS_REGION }}
      - run: node scripts/main.js
        env:
          BUCKET: \${{ vars.SITE_BUCKET }}
          DISTRIBUTION_ID: \${{ vars.DISTRIBUTION_ID }}
`;

// test-function takes the event object itself. AWS's documentation placeholders, never the practice account's IDs.
const BUILD_EVENT = eventFor('/decks/storage');
BUILD_EVENT.context = { ...BUILD_EVENT.context, distributionId: 'EDFDVBD6EXAMPLE' };
export const FUNCTION_EVENT = `${JSON.stringify(BUILD_EVENT, null, 2)}\n`;

export const FINAL = {
  'router.jsx': ROUTER,
  'App.jsx': APP_FINAL,
  'style.css': CSS,
  'scripts/headers.js': HEADERS,
  'scripts/deploy.js': DEPLOY_PROJECT,
  'scripts/main.js': MAIN_SCRIPT,
  'cloudfront/spa-rewrite.js': cloudFrontCopy(FUNCTION),
  'cloudfront/test-event.json': FUNCTION_EVENT,
  '.github/workflows/deploy.yml': WORKFLOW,
};

// ---------------------------------------------------------------------------
// The tutorial
// ---------------------------------------------------------------------------

const tutorial = {
  slug: 'ship-it',
  number: 5,
  title: 'Ship it to AWS',
  situation: 'The flashcard app works on your laptop: decks from your API, sign-in with Cognito. Now it needs an address everyone can open, links to each deck that work when someone shares them, updates that reach people right away, and a deploy that runs by itself on every push, with no AWS keys anywhere.',
  level: 'Intermediate',
  hours: 4,
  free: false,
  skills: ['vite build', 'client-side routing', 'history.pushState', 'popstate', 'deep links', 'Cache-Control', 'Content-Type', 'deploy scripts', 'CI/CD'],
  aws: ['Amazon S3', 'Amazon CloudFront', 'CloudFront Functions', 'origin access control', 'GitHub Actions with OIDC'],
  overview: 'You\'ll see what `vite build` makes; give each page a real address with a small router of your own (pushState, popstate, a Link that leaves new tabs to the browser, a page for unknown addresses); write the CloudFront Function that makes those addresses work on a private S3 bucket; choose Content-Type and Cache-Control for each file; and write a deploy script with the AWS SDK. Then you host the app on S3 and CloudFront and let GitHub Actions deploy it on every push, signed in with OpenID Connect.',
  steps: [
    {
      id: 'what-build-makes',
      kind: 'read',
      title: 'What `vite build` makes',
      minutes: 6,
      body: `\`npm run dev\` serves your files one by one, and compiles each as the browser asks for it. That's for your laptop. For everyone else, \`npm run build\` makes a finished copy in \`dist/\`:

\`\`\`text
dist/
├── index.html
├── vite.svg
└── assets/
    ├── index-BqX3f9aZ.js
    └── index-D8sK2LmQ.css
\`\`\`

- **\`index.html\`**: the one page of a single-page app. It names the other files: \`<script type="module" src="/assets/index-BqX3f9aZ.js">\`.
- **\`assets/\`**: your components, React and the CSS, bundled and minified. The part after the dash is a **hash** of the contents: change one line, build again, and the file gets a new name. That's what lets these files be cached for a year (later step).
- **The files from \`public/\`** (\`vite.svg\`, a \`favicon.ico\`, \`robots.txt\`): copied as they are, with the same names every time.

That's all a static host needs: no Node.js on a server, just files.

### The path the files are at

Vite writes addresses like \`/assets/...\`, from the top of the site. That suits a site of its own, such as \`https://d111111abcdef8.cloudfront.net\`. For an app under a folder (\`https://example.com/flashcards/\`), set \`base: '/flashcards/'\` in \`vite.config.js\`. This tutorial's app has the whole site.

### Values baked in at build time

Tutorial 3 put \`VITE_API_URL\` in \`.env.local\`. When Vite builds, it replaces \`import.meta.env.VITE_API_URL\` with the text itself, so the address is now **inside** \`assets/index-....js\`, and so are the user pool ID and the app client ID. Three things follow:

1. **Anyone can read them**: open the site, open the developer tools, search the JavaScript. Fine for an API address and Cognito IDs (Tutorial 4 said why); never for a password, an AWS key or a client secret.
2. **Changing one means building again.** The values aren't read when the page runs: there's nothing to change on the server.
3. **The machine that builds needs them.** On your laptop that's \`.env.local\`. The pipeline later in this tutorial has no \`.env.local\` (it is never in git): it passes them as environment variables, which Vite reads too when their names start with \`VITE_\`.

Your project gets a router in the next steps, and the Build step builds it and looks at the result before it goes anywhere.`,
    },
    {
      id: 'routing',
      kind: 'read',
      title: 'A page for every address',
      minutes: 8,
      body: `So far the app's decks were buttons: the address never changed. That breaks three things people expect from a website: **sharing a link** to a deck, **Back** returning to where you were, and **opening a deck in a new tab**. Each page needs its own address: \`/\` for the start, \`/decks/storage\` for a deck.

A single-page app doesn't load a page for each address. It changes the address itself, and shows the page that goes with it. Two browser features do it:

| You want | You call | What happens |
|---|---|---|
| a new address, without loading anything | \`window.history.pushState(null, '', '/decks/storage')\` | The address bar changes and a new entry joins the history. **No event fires**: your app must update itself. |
| to know about Back and Forward | \`window.addEventListener('popstate', ...)\` | The browser moves through the entries and fires \`popstate\`. The page isn't loaded again either. |

\`pushState\` only takes addresses on the page's own site; another site's address throws a \`SecurityError\`.

### usePath: the address as state

\`\`\`jsx
import { useSyncExternalStore } from 'react';

function subscribe(onChange) {
  window.addEventListener('popstate', onChange);
  window.addEventListener('app:navigated', onChange);
  return () => {
    window.removeEventListener('popstate', onChange);
    window.removeEventListener('app:navigated', onChange);
  };
}

export function usePath() {
  return useSyncExternalStore(subscribe, () => window.location.pathname);
}
\`\`\`

\`useSyncExternalStore\` is React's hook for reading something that lives outside React (here, the address): it reads it now, subscribes to changes, and renders again when the value differs. Because \`pushState\` fires nothing, \`navigate\` announces the change itself with its own event:

\`\`\`jsx
export function navigate(to) {
  window.history.pushState(null, '', to);
  window.dispatchEvent(new Event('app:navigated'));
}
\`\`\`

\`useState\` plus a \`useEffect\` that adds the same listeners works too.

### Link: a real link that stays in the app

\`\`\`jsx
export function Link({ to, children, onClick, ...rest }) {
  function handleClick(event) {
    if (onClick) onClick(event);
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate(to);
  }
  return <a href={to} onClick={handleClick} {...rest}>{children}</a>;
}
\`\`\`

- **A real \`<a href>\`**, not a button or a \`<span onClick>\`: screen readers call it a link, people can copy the address and open it in a new tab.
- **\`preventDefault()\`** on a plain click, or the browser follows the link: it asks the server for the page and your app starts again from nothing (state, fetched decks, the sign-in all gone).
- **Hands off a modified click.** Ctrl+click, Cmd+click, Shift+click or the middle button mean "new tab" or "new window": that's the browser's job.

### In the practice page

A practice page runs in a frame whose real address you can't change, so it has its own pretend address bar, shown above the preview with **← →** buttons. Your code uses \`window.history\` and \`window.location\` as usual; those buttons are the browser's Back and Forward, and a link your page doesn't handle is noted in the console as a full page load. One difference: the console under the preview runs in the frame itself, where \`location.pathname\` is the frame's own address (\`srcdoc\`). Read the address bar, or \`console.log\` what \`usePath()\` returns from your component.

Libraries do all this for bigger apps: **React Router** is the best known, with nested routes, URL parameters and data loading. Writing the small version once shows you what they do for you.`,
    },
    {
      id: 'router',
      kind: 'try',
      runtime: 'react',
      title: 'usePath, navigate and Link',
      minutes: 20,
      body: 'The decks are links now: `App.jsx` uses `Link` and `usePath` from `router.jsx`, and shows the start page at `/` and a deck at `/decks/<id>`. The page opens at **/decks/compute**, as if someone had followed a shared link. Right now `router.jsx` only reads the address once, and every link loads the whole page again (the console says so). The API is Tutorial 3\'s, open to anyone.',
      task: `In \`router.jsx\`:
- \`usePath()\` returns \`window.location.pathname\`, and renders the component again when the address changes: after \`navigate()\`, and on the browser's \`popstate\` (Back and Forward).
- \`navigate(to)\` changes the address with \`window.history.pushState(null, '', to)\`, and lets \`usePath\` know.
- \`Link\` renders \`<a href={to}>\` with the other props passed on; a plain click calls \`event.preventDefault()\` and \`navigate(to)\`, a click with Ctrl, Cmd, Shift or Alt (or another button) stays the browser's.`,
      hint: 'Copy the read step\'s `subscribe`, `usePath`, `navigate` and `Link` (with `import { useSyncExternalStore } from \'react\';`). Or: in `usePath`, `const [path, setPath] = useState(window.location.pathname);` and an effect that adds `popstate` and `app:navigated` listeners calling `setPath(window.location.pathname)`, and removes them in its cleanup.',
      solution: { 'router.jsx': ROUTER },
      files: routerFiles({ first: 'router.jsx', text: ROUTER_STARTER }, [{ path: 'App.jsx', starter: APP_1 }]),
      scenario: { web: WEB, url: 'http://localhost:5173/decks/compute' },
      probe: PROBE_ROUTER,
      check: checkRouter,
      success: 'Every deck has its own address: a link that opens it, Back that returns, a new tab when asked for. And the first page shown is whatever address the page opened at, which is exactly what a shared link needs.',
    },
    {
      id: 'routes',
      kind: 'try',
      runtime: 'react',
      title: 'Routes, a page for unknown addresses, and titles',
      minutes: 15,
      body: 'Your router from the last step is in `router.jsx`. The page opens at **/no/such/page**, an address someone might have saved before a deck was renamed: `App` takes it for a deck called "page", asks the API for it, and shows an error. In production every address that isn\'t a file reaches the app (the next steps arrange that), so the app decides what is a page.',
      task: `In \`App.jsx\`, replace \`Page\` with routes:
- \`/\`: the start page, as now.
- \`/decks/<id>\` where \`<id>\` is a deck in \`DECKS\`: \`<DeckView deckId={id} />\`.
- Anything else (\`/decks/nope\`, \`/decks\`, \`/decks/storage/cards\`, \`/no/such/page\`): a "not found" page, with an \`<h2>\` that says **Page not found** and a \`<Link to="/">\` back to the decks, without asking the API.
- Each page renders its \`<title>\`: **AWS flashcards** on the start page, **Storage and data · AWS flashcards** on a deck (its title), **Page not found · AWS flashcards** otherwise.`,
      hint: 'A `matchRoute(path)` function: `if (path === \'/\') return { page: \'home\' };`, then `const parts = path.split(\'/\');` and for `parts.length === 3 && parts[1] === \'decks\'` look the id up with `DECKS.find(...)`; otherwise `{ page: \'not-found\' }`. A title is one string: ``<title>{`${deck.title} · AWS flashcards`}</title>``.',
      solution: { 'App.jsx': APP_2 },
      files: routerFiles({ first: 'App.jsx', text: APP_2_STARTER }, [{ path: 'router.jsx', starter: ROUTER }]),
      scenario: { web: WEB, url: 'http://localhost:5173/no/such/page' },
      probe: PROBE_ROUTES,
      check: checkRoutes,
      success: 'Every address gets a page, unknown ones included, and each page names itself in the tab and the history. The app is ready for a host that sends it every address.',
    },
    {
      id: 'deep-links',
      kind: 'read',
      title: 'Deep links on S3 and CloudFront',
      minutes: 9,
      body: `The app will live in a **private S3 bucket**, read only by a **CloudFront distribution** through *origin access control* (OAC), as in Bash Tutorial 4: the bucket policy lets CloudFront's service principal \`s3:GetObject\` for that one distribution, and nobody else reads anything.

Now someone opens a link to \`https://d111111abcdef8.cloudfront.net/decks/storage\`. CloudFront asks the bucket for the key \`decks/storage\`. There isn't one: the bucket has \`index.html\` and \`assets/...\`. And S3 doesn't even say "not found": a caller without \`s3:ListBucket\` permission gets **403 Access Denied** for a missing key, so it can't learn which keys exist. CloudFront passes that on. Your app never runs.

The app can show \`/decks/storage\` perfectly well, if the browser gets \`index.html\`. Two ways to arrange it:

| | Custom error responses | A CloudFront Function |
|---|---|---|
| How | On the distribution: when the origin answers **403** or **404**, send \`/index.html\` with status **200** instead. | A few lines of JavaScript on the cache behavior's **viewer requests**: if the address has no file extension, change it to \`/index.html\` before CloudFront looks it up. |
| Applies to | The **whole distribution**: every cache behavior, every origin. | The cache behaviors you associate it with. |
| A missing file (\`/assets/index-old.js\`) | Gets \`index.html\` with **200**. The browser then refuses it as a script ("Expected a JavaScript module script but the server responded with a MIME type of text/html"), and nothing in the logs says 404. | Still a **403** from S3: a real error you can see. |
| An API on the same distribution | Its 403s and 404s become your \`index.html\` too, with 200. | Untouched, on its own cache behavior. |
| Caching | The error is cached for its *Error Caching Minimum TTL* (10 seconds by default). | Nothing special. |
| Cost | Nothing extra. | $0.10 per million invocations; pay-as-you-go includes 2,000,000 a month free. It runs for every request on that behavior, files included. |

This tutorial uses the **CloudFront Function**: it does exactly the one thing a single-page app needs (page addresses get \`index.html\`) and leaves every other answer honest. Custom error responses are the older, common answer, and a fine one for a site that only ever has the app on its distribution: just know what they hide.

### The function

\`\`\`js
function handler(event) {
  const request = event.request;
  const last = request.uri.split('/').pop();
  if (!last.includes('.')) {
    request.uri = '/index.html';
  }
  return request;
}
\`\`\`

\`request.uri\` is the path only (the query string is in \`request.querystring\`). Changing it changes which object CloudFront fetches from the bucket; the address in the browser stays \`/decks/storage\`. \`/\` has no file name either, so it gets \`index.html\` too. The rule's one catch: a page address with a dot in its last part (\`/decks/v1.2\`) would be taken for a file. Keep dots out of your routes.

CloudFront Functions are plain scripts, not modules: the function must be called \`handler\`, and has no \`export\`. To test it with \`node --test\`, the practice file exports it, and the Build step's copy doesn't.

AWS's own example of a function like this adds \`index.html\` to every folder (\`/decks/storage\` becomes \`/decks/storage/index.html\`): that's for sites with an \`index.html\` in each folder. A Vite app has one, at the top.

### A 404 that answers 200

\`/no/such/page\` now gets \`index.html\` and **200**, and your app shows "Page not found". People see the right thing; a search engine sees a page that says 200. A static host can't know which addresses your app knows. If that matters (it rarely does for a signed-in app), render \`<meta name="robots" content="noindex">\` in the not-found page.`,
    },
    {
      id: 'spa-function',
      kind: 'try',
      runtime: 'node',
      title: 'The CloudFront Function',
      minutes: 10,
      body: 'Write the rewrite in `spa-rewrite.js`. `spa-rewrite.test.js` holds a few tests with `node:test`: run them with its button while you work. The check sends the function a viewer request for each of a dozen addresses, as CloudFront would.',
      task: 'In `spa-rewrite.js`, `handler(event)` sets `event.request.uri` to `/index.html` when the last part of the URI has no dot, leaves every other request as it is (files, the query string), and returns the request.',
      hint: '`const last = request.uri.split(\'/\').pop(); if (!last.includes(\'.\')) request.uri = \'/index.html\'; return request;`',
      solution: { 'spa-rewrite.js': FUNCTION },
      files: [
        { path: 'spa-rewrite.js', starter: FUNCTION_STARTER, runLabel: 'Run spa-rewrite.js' },
        { path: 'spa-rewrite.test.js', starter: FUNCTION_TESTS, runLabel: 'Run the tests', command: 'node --test' },
      ],
      scenario: {},
      probe: PROBE_FUNCTION,
      check: checkFunction,
      success: 'Page addresses get the app, files get themselves, and a missing file is still an error. The Build step puts this on your distribution.',
    },
    {
      id: 'caching',
      kind: 'read',
      title: 'Cache rules, file by file',
      minutes: 8,
      body: `Bash Tutorial 4 set two cache rules with \`aws s3 sync\`. A React app needs the same two, for its own reasons, and here you set them per file in a script, with the right **Content-Type** too.

### Two kinds of file

| File | Its name | Cache-Control | Why |
|---|---|---|---|
| \`assets/index-BqX3f9aZ.js\`, the CSS, images Vite processed | changes with its contents | \`public, max-age=31536000, immutable\` | A copy can never be stale: new contents get a new name. Browsers keep it a year and, with \`immutable\`, don't even ask on a reload. |
| \`index.html\`, everything from \`public/\` | the same every build | \`no-cache\` | The browser may keep a copy, but must ask first whether it changed (a quick \`304 Not Modified\` when it didn't). |

\`no-cache\` doesn't mean "don't store": it means "check before using". \`index.html\` is tiny, and it's the file that says which build to run, so checking every time is what makes a deploy reach people at once.

Get them the wrong way round and it shows. A year on \`index.html\` and people run last month's app until their browser drops it. No long cache on the assets and every visit downloads the whole app again.

### CloudFront follows the same headers, mostly

The cache policy the console recommends for S3 origins, **CachingOptimized**, keeps a file for its \`max-age\`, up to a year. Its *minimum* TTL is 1 second, and the CloudFront docs say that with a minimum above 0, CloudFront keeps even a \`no-cache\` file for that minimum. So a new \`index.html\` is fetched within a second or so ([cache expiration](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/Expiration.html), read 2026-12-02). With these headers, the **invalidation** after a deploy is a safety net, not what makes the deploy show up: it clears copies cached under other headers (an older upload's \`index.html\`, say). One path, \`/*\`, clears everything. The first 1,000 paths a month are free across your account, and a path ending in \`*\` counts as one, however many files it clears.

### Content-Type

S3 sends back exactly the \`Content-Type\` you upload with. \`aws s3 sync\` guesses it from the extension; with the SDK you set it yourself, and a file sent without one comes back as \`binary/octet-stream\`, S3's default ([get-object example](https://docs.aws.amazon.com/cli/latest/reference/s3api/get-object.html), read 2026-12-02). Browsers go by the header, not the name: a module script that isn't served as JavaScript is **refused**, and the app never starts.

Both headers are set **when you upload**: changing them later means copying the object. So the deploy script decides them, from the path:

\`\`\`js
headersFor('assets/index-BqX3f9aZ.js');
// { ContentType: 'text/javascript; charset=utf-8', CacheControl: 'public, max-age=31536000, immutable' }
\`\`\`

and spreads them into each upload: \`new PutObjectCommand({ Bucket, Key, Body, ...headersFor(Key) })\`.`,
    },
    {
      id: 'headers',
      kind: 'try',
      runtime: 'node',
      title: 'Content-Type and Cache-Control per file',
      minutes: 10,
      body: 'The check asks `headersFor` about the files a Vite build makes: the page, hashed files in `assets/` (JavaScript, CSS, an image, a font), and files from `public/` (an icon, `robots.txt`, a picture, a web manifest).',
      task: `In \`headers.js\`, \`headersFor(path)\` returns \`{ ContentType, CacheControl }\`:
- **ContentType** from the extension: \`text/html; charset=utf-8\`, \`text/javascript; charset=utf-8\`, \`text/css; charset=utf-8\`, \`image/svg+xml\`, \`image/png\`, \`image/x-icon\`, \`text/plain; charset=utf-8\`, \`font/woff2\`, \`application/manifest+json\`; \`application/octet-stream\` for anything else.
- **CacheControl**: \`public, max-age=31536000, immutable\` for files in \`assets/\`, \`no-cache\` for everything else.`,
      hint: 'A `TYPES` object from extension to type; the extension is `path.split(\'.\').pop().toLowerCase()`. Then `CacheControl: path.startsWith(\'assets/\') ? \'public, max-age=31536000, immutable\' : \'no-cache\'`.',
      solution: { 'headers.js': HEADERS },
      files: [{ path: 'headers.js', starter: HEADERS_STARTER, runLabel: 'Run headers.js' }],
      scenario: {},
      probe: PROBE_HEADERS,
      check: checkHeaders,
      success: 'Hashed files cached for a year, everything else checked first, and every file served as what it is.',
    },
    {
      id: 'deploy-script',
      kind: 'read',
      title: 'A deploy script that can run twice',
      minutes: 7,
      body: `Bash Tutorial 4's \`deploy.sh\` did it with \`aws s3 sync\`. Here the same job is a small Node.js script with the AWS SDK, so the rules live in code you can test, and the pipeline runs it.

### Order matters: index.html last

A deploy isn't instant: dozens of files go up one by one. If the new \`index.html\` lands first, anyone loading the page in those seconds gets a page naming \`assets/index-Cw7Lp2Rt.js\`, which isn't there yet: a blank page. Upload everything else, **wait for all of it**, then \`index.html\`. Until that last upload, visitors get the old \`index.html\`, which names the old files, which are still there.

\`\`\`js
const order = [...paths.filter((p) => p !== 'index.html'), 'index.html'];
for (const path of order) {
  await s3.send(new PutObjectCommand({ Bucket: bucket, Key: path, Body: files[path], ...headersFor(path) }));
}
\`\`\`

Uploading the other files all at once with \`await Promise.all(...)\` is faster and fine, as long as \`index.html\` waits for it. Putting \`index.html\` at the end of the \`Promise.all\` list isn't: they'd all be in flight together.

### Don't delete the old files

Bash Tutorial 4 used \`sync --delete\`. For an app, think twice: someone who opened the page an hour ago still runs the old build, and a big app loads some of its files later (Vite splits code that is imported with \`import()\` into chunks). Delete them and that tab breaks (Vite then fires a \`vite:preloadError\` event you can answer by reloading). Old files of a few kilobytes cost close to nothing: leave them, and clear out very old ones now and then.

### Then one invalidation

\`\`\`js
await cloudfront.send(new CreateInvalidationCommand({
  DistributionId: distributionId,
  InvalidationBatch: { CallerReference: \`deploy-\${Date.now()}\`, Paths: { Quantity: 1, Items: ['/*'] } },
}));
\`\`\`

- **After** the uploads: invalidate first, and a request in between can put the old \`index.html\` back in the cache.
- **\`/*\`**, not a list of files: the hashed files are new names nobody has cached, and page addresses such as \`/decks/storage\` aren't files at all. AWS's invalidation guide, writing about Lambda@Edge functions that change the URI, recommends invalidating both the address asked for and the rewritten one ([what to know when invalidating](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/invalidation-specifying-objects.html), read 2026-12-02). \`/*\` covers every address, rewritten or not, and costs one path.
- **\`CallerReference\` new every time.** It is how CloudFront spots a request sent twice by mistake: send the same one again with the same paths, and CloudFront **doesn't** make a new invalidation; it hands back the old one. A script with a fixed \`CallerReference\` invalidates once, ever, and then quietly does nothing.

### Run twice, same result

A pipeline re-runs a job when someone presses *Re-run*, or two pushes land close together. Uploads that overwrite the same keys with the same contents, no deletes, and a fresh invalidation each time make a deploy safe to run again.`,
    },
    {
      id: 'deploy',
      kind: 'try',
      runtime: 'node',
      title: 'The deploy script',
      minutes: 20,
      body: `\`dist.js\` holds a build, as \`vite build\` wrote it. The practice account has the bucket **${BUCKET}** (with the last build's \`index.html\` and one of its files) and the distribution **${DISTRIBUTION}**. \`headers.js\` is your answer from the last step. **Run** deploys \`dist.js\` with your \`deploy()\`.

The check runs \`deploy()\` on a fresh copy of the account three times: the build, the same build again, then a next build with new file names.`,
      task: `In \`deploy.js\`, \`deploy(files, { bucket, distributionId })\`:
- uploads every file with a \`PutObjectCommand\` (\`Key\` is its path, \`Body\` its contents) and the headers from \`headersFor(path)\`, **\`index.html\` last**, after every other upload has finished;
- then sends one \`CreateInvalidationCommand\` to \`distributionId\` for \`/*\`, with a \`CallerReference\` that's new every time;
- deletes nothing, and works when it runs again;
- returns \`{ uploaded, invalidationId }\`.`,
      hint: 'The read step\'s `order` and `for ... of` loop with `await`, then its `CreateInvalidationCommand`. Return `{ uploaded: order.length, invalidationId: answer.Invalidation.Id }`.',
      solution: { 'deploy.js': DEPLOY },
      files: [
        { path: 'deploy.js', starter: DEPLOY_STARTER, runLabel: 'Run deploy.js', command: 'node deploy.js' },
        { path: 'headers.js', starter: HEADERS },
        { path: 'dist.js', starter: DIST_JS },
      ],
      scenario,
      probe: PROBE_DEPLOY,
      check: checkDeploy,
      success: 'Files first, `index.html` last, one invalidation for everything, nothing deleted: a deploy nobody notices, and one you can run as often as you like.',
    },
    {
      id: 'pipeline',
      kind: 'read',
      title: 'Deploy on every push',
      minutes: 9,
      body: `TypeScript Tutorial 3 deployed a CDK stack from GitHub Actions, signed in with **OpenID Connect** (OIDC): no AWS keys stored anywhere. Here the same idea deploys the site. The workflow, \`.github/workflows/deploy.yml\`:

\`\`\`yaml
on:
  push:
    branches: [main]

permissions:
  contents: read

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 24
          cache: npm
      - run: npm ci
      - run: npm test --if-present
      - run: npm run build
        env:
          VITE_API_URL: \${{ vars.VITE_API_URL }}
          VITE_COGNITO_USER_POOL_ID: \${{ vars.VITE_COGNITO_USER_POOL_ID }}
          VITE_COGNITO_CLIENT_ID: \${{ vars.VITE_COGNITO_CLIENT_ID }}
      - uses: actions/upload-artifact@v7
        with:
          name: dist
          path: dist/

  deploy:
    needs: build
    runs-on: ubuntu-latest
    permissions:
      contents: read
      id-token: write
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 24
          cache: npm
      - run: npm ci --ignore-scripts
      - uses: actions/download-artifact@v8
        with:
          name: dist
          path: dist
      - uses: aws-actions/configure-aws-credentials@v6
        with:
          role-to-assume: \${{ vars.DEPLOY_ROLE_ARN }}
          aws-region: \${{ vars.AWS_REGION }}
      - run: node scripts/main.js
        env:
          BUCKET: \${{ vars.SITE_BUCKET }}
          DISTRIBUTION_ID: \${{ vars.DISTRIBUTION_ID }}
\`\`\`

\`scripts/main.js\` reads \`dist/\` from disk and calls your \`deploy()\`. Tests run before the build, so a failing test stops the deploy.

### Two jobs: the one that can sign in runs no one else's code

\`id-token: write\` lets a job ask GitHub for an OIDC token, and **any step** of that job can ask, not only the AWS sign-in step: a package's install script during \`npm ci\`, a test, a build plugin. With that token, the code could take on your deploy role (its ARN is a repository variable) and upload whatever it likes to your bucket. So the workflow keeps them apart:

- **build** has only \`contents: read\` (set for the whole workflow). It installs, tests and builds, and hands \`dist/\` to the next job as an artifact.
- **deploy** is the only job with \`id-token: write\` (a job's own \`permissions\` replace the workflow's, so it names \`contents: read\` again for the checkout). It installs with \`--ignore-scripts\`, so no package's install script runs, downloads \`dist/\`, signs in, and runs \`scripts/main.js\`, which loads only the two SDK packages.

What this doesn't do: a malicious package in the build job can still change what the build makes, and that gets deployed. The lockfile, \`npm ci\` and reading what a dependency update brings are the defence there. What the split guarantees is that no package ever holds a way into your AWS account ([GitHub's OIDC with AWS](https://docs.github.com/en/actions/how-tos/secure-your-work/security-harden-deployments/oidc-in-aws), read 2026-12-02: the permission "can be added at job level or workflow level").

### Variables, not secrets, for the VITE_ values

GitHub has **secrets** (encrypted, hidden in logs) and **variables** (plain text you can read back). The \`VITE_\` values go out to every visitor inside the JavaScript, so keeping them secret in GitHub would protect nothing, and only make a wrong value harder to spot in the log. A value that truly is a secret can't be fixed by storing it as a secret: it must never reach the browser at all. The role ARN, the bucket name and the distribution ID aren't secrets either: knowing them gets nobody in.

### A role that can do one thing

The workflow's role gets temporary credentials through OIDC, as in TypeScript Tutorial 3. Two policies make it safe:

**Who may use it** (the trust policy): tokens from GitHub's provider, for \`sts.amazonaws.com\`, whose \`sub\` is your repository's \`main\` branch, exactly. IAM refuses a GitHub trust policy without a \`sub\` condition (or with only a wildcard there), and the docs warn that a loose one lets workflows in repositories outside your control use your role.

**What it may do** (its permissions):

\`\`\`json
{ "Effect": "Allow", "Action": "s3:PutObject", "Resource": "arn:aws:s3:::flashcards-site-111122223333/*" },
{ "Effect": "Allow", "Action": "cloudfront:CreateInvalidation", "Resource": "arn:aws:cloudfront::111122223333:distribution/E2FLASHCARDS7Q" }
\`\`\`

Upload into one bucket, clear one distribution: nothing else. No \`s3:DeleteObject\` (the script deletes nothing), no reading other buckets, no changing the distribution.

### Pin the actions

\`@v7\`, \`@v8\` and \`@v6\` are major versions (the ones the actions' READMEs show on 2026-12-02): you get fixes, and not a change that breaks the workflow. For more control, pin a full commit SHA; GitHub then never runs code you haven't seen.`,
    },
    {
      id: 'quiz',
      kind: 'quiz',
      title: 'Check yourself',
      minutes: 6,
      questions: [
        { q: 'Why can `assets/index-BqX3f9aZ.js` be cached for a year, but not `index.html`?', options: ['JavaScript files are smaller', 'Its name changes whenever its contents change; index.html keeps its name and says which build to run', 'CloudFront can\'t cache HTML', 'Browsers ignore Cache-Control on HTML'], answer: 1, explain: 'A new build means new asset names, so an old copy is never used by mistake. index.html gets no-cache: kept, but checked before each use.' },
        { q: '`VITE_API_URL` is in `.env.local`. Where does its value end up after `npm run build`?', options: ['Inside the built JavaScript in dist/assets, readable by anyone', 'On a server, read at runtime', 'Nowhere: .env files are for development only', 'In an encrypted file next to index.html'], answer: 0, explain: 'Vite replaces import.meta.env.VITE_... with the text at build time. Never put a secret in a VITE_ variable.' },
        { q: 'Someone opens a shared link to `/decks/storage`. The bucket is private, behind CloudFront with OAC, and nothing else is set up. What do they get?', options: ['The app, showing the Storage deck', '404 Not Found from React', '403 Access Denied: S3 has no such key, and says 403 because CloudFront may not list the bucket', 'A redirect to /'], answer: 2, explain: 'Without s3:ListBucket, S3 answers 403 for a missing key. A CloudFront Function (or custom error responses) has to send index.html for page addresses.' },
        { q: 'What do custom error responses mapping 403 and 404 to /index.html with 200 also do?', options: ['Nothing else', 'Make the site faster', 'Delete missing files', 'Apply to the whole distribution: a missing script or an API\'s 404 on the same distribution also becomes index.html with 200'], answer: 3, explain: 'That\'s why this tutorial rewrites page addresses in a CloudFront Function on the default cache behavior instead.' },
        { q: '`history.pushState(null, \'\', \'/decks/storage\')` runs. What happens?', options: ['The address changes and an entry is added; no event fires, so your app must update itself', 'The browser loads /decks/storage from the server', 'A popstate event fires', 'Nothing until the user reloads'], answer: 0, explain: 'popstate fires on Back and Forward, not on pushState. navigate() announces the change itself.' },
        { q: 'Why does `Link` return early when `event.ctrlKey` or `event.metaKey` is true?', options: ['To save memory', 'Because React doesn\'t support modifier keys', 'Those clicks mean "open in a new tab": that\'s the browser\'s job, so Link must not prevent it', 'To stop double clicks'], answer: 2, explain: 'A real <a href> plus hands off modified clicks gives people the links they expect.' },
        { q: 'A deploy script uploads `index.html` first, then the assets. What can a visitor see during the deploy?', options: ['Nothing different', 'The old page with new styles', 'A 404 for index.html', 'A blank page: the new index.html names files that aren\'t uploaded yet'], answer: 3, explain: 'Upload everything else first, wait for it, then index.html.' },
        { q: 'A deploy script always sends `CallerReference: \'deploy\'`. What happens on the second deploy?', options: ['A second invalidation', 'CloudFront returns the first invalidation and makes no new one', 'An error every time', 'CloudFront invalidates twice as much'], answer: 1, explain: 'Same CallerReference and same paths: CloudFront treats it as a request sent twice. Use a new value each time, such as a timestamp.' },
        { q: 'Which belongs in GitHub as a *variable* rather than a secret?', options: ['An AWS secret access key', 'A Stripe secret key', 'VITE_API_URL', 'A database password'], answer: 2, explain: 'VITE_ values end up in the public JavaScript anyway. Real secrets never go into a front-end build, and with OIDC there\'s no AWS key to store.' },
        { q: 'What should the deploy role\'s trust policy check, besides `aud`?', options: ['token.actions.githubusercontent.com:sub equals your repository\'s main branch', 'Nothing', 'That the request comes from us-east-1', 'The GitHub user\'s email'], answer: 0, explain: 'Without an exact sub, workflows in other repositories could use your role. IAM refuses a GitHub trust policy with no sub condition.' },
      ],
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards',
      minutes: 5,
      cards: [
        { id: 'react5-dist', front: 'What `vite build` writes to dist/', back: '`index.html`, hashed files in `assets/` (`index-BqX3f9aZ.js`), and the files from `public/` as they are.', tags: ['vite'], difficulty: 'easy' },
        { id: 'react5-env', front: 'When are `VITE_` values read, and who can see them?', back: 'At build time: they are written into the JavaScript. Anyone who opens the site can read them.', tags: ['vite', 'security'], difficulty: 'medium' },
        { id: 'react5-push', front: 'Change the address without loading a page', back: '`window.history.pushState(null, \'\', \'/decks/storage\')`: no event fires, so tell your app yourself.', tags: ['routing'], difficulty: 'medium' },
        { id: 'react5-pop', front: 'Know when the person presses Back or Forward', back: '`window.addEventListener(\'popstate\', ...)`, then read `window.location.pathname`.', tags: ['routing'], difficulty: 'medium' },
        { id: 'react5-link', front: 'A Link that stays in the app', back: '`<a href={to}>`; on a plain click `event.preventDefault()` and `navigate(to)`; with Ctrl, Cmd, Shift, Alt or another button, do nothing.', tags: ['routing', 'accessibility'], difficulty: 'medium' },
        { id: 'react5-403', front: 'A private bucket behind CloudFront, address `/decks/storage`', back: '403 from S3 (no such key, and no s3:ListBucket). Send page addresses to `/index.html`.', tags: ['s3', 'cloudfront'], difficulty: 'hard' },
        { id: 'react5-function', front: 'The SPA rewrite in a CloudFront Function', back: 'Viewer request, default cache behavior: if the last part of `request.uri` has no dot, `request.uri = \'/index.html\'`; return the request.', tags: ['cloudfront'], difficulty: 'hard' },
        { id: 'react5-errors', front: 'The catch with custom error responses for an SPA', back: 'They apply to the whole distribution: missing files and API errors also become index.html with 200 (cached 10 s by default).', tags: ['cloudfront'], difficulty: 'hard' },
        { id: 'react5-cache', front: 'Cache-Control for a Vite build', back: '`assets/*`: `public, max-age=31536000, immutable`. `index.html` and `public/` files: `no-cache`.', tags: ['caching'], difficulty: 'medium' },
        { id: 'react5-order', front: 'Deploy order for a single-page app', back: 'Every other file, wait, then `index.html`, then one invalidation for `/*`. Delete nothing.', tags: ['deploy'], difficulty: 'medium' },
        { id: 'react5-caller', front: 'CloudFront `CallerReference` sent again with the same paths', back: 'No new invalidation: CloudFront returns the earlier one. Make it new every time.', tags: ['cloudfront'], difficulty: 'hard' },
        { id: 'react5-role', front: 'Least privilege for a site deploy role', back: '`s3:PutObject` on `arn:aws:s3:::BUCKET/*` and `cloudfront:CreateInvalidation` on the one distribution; trust only your repo\'s main branch (`sub`).', tags: ['iam', 'ci/cd'], difficulty: 'hard' },
      ],
    },
    {
      id: 'build',
      kind: 'build',
      title: 'Build it: the app on AWS, deployed on every push',
      minutes: 120,
      body: `Put the flashcard app on S3 and CloudFront, make its deep links work, point Cognito and the API at its new address, and let GitHub Actions deploy it.

You need the AWS command line set up as in *Start here*, Tutorials 3 and 4's API and user pool, their Vite project in \`~/aws-study-projects/react/flashcards\`, a GitHub account, and \`jq\` (TypeScript Tutorial 3 says how to install it).

**1. Your account's details**, in a new terminal. First the Region:

\`\`\`sh
cd ~/aws-study-projects/react/flashcards
REGION=$(aws configure get region)
echo "$REGION"
\`\`\`

If that prints an empty line, the command line has no default Region, and every \`aws\` command below (and the deploy script in step 6) would fail. Set one for this terminal, the Region of Tutorial 3's API: \`export AWS_DEFAULT_REGION=us-east-1\`, then \`REGION=us-east-1\`. Then the rest:

\`\`\`sh
ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
BUCKET="flashcards-site-\${ACCOUNT}"
API_ID=$(aws apigatewayv2 get-apis --query "Items[?Name=='flashcards-deck-api'].ApiId" --output text)
API_URL="https://$API_ID.execute-api.$REGION.amazonaws.com"
echo "$ACCOUNT $BUCKET $API_ID"
\`\`\`

If \`API_ID\` is empty, the API isn't in that Region. These variables live in this terminal only: in a new one, run this step again.

**2. The app's files.** Save the downloads below into the project, at the paths their names give: \`router.jsx\`, \`App.jsx\` and \`style.css\` in \`src\` (\`App.jsx\` and \`style.css\` replace Tutorial 4's), and \`scripts/\`, \`cloudfront/\` and \`.github/workflows/\` at the top of the project. Then the two SDK packages the deploy script uses, and a look at the build:

\`\`\`sh
npm install --save-dev @aws-sdk/client-s3 @aws-sdk/client-cloudfront
npm run build
ls -R dist
grep -o 'execute-api[^"]*' dist/assets/*.js
\`\`\`

The last line finds your API's address inside the built JavaScript: baked in, as the first read step said. Now look at the real build, with \`npm run dev\` stopped (Ctrl+C), on the address your API allows (Tutorials 3 and 4 set its CORS to \`http://localhost:5173\`; \`vite preview\` would otherwise use 4173, and every deck request would fail):

\`\`\`sh
npx vite preview --port 5173 --strictPort
\`\`\`

Open \`http://localhost:5173\`, sign in and click around: decks have addresses, Back works, \`/no/such/page\` says so. Open a deck and reload: it works here, because the preview server answers every address with \`index.html\` ([Vite's command line](https://vite.dev/guide/cli), read 2026-12-02). A bucket won't, until the function in step 5. Stop the preview with Ctrl+C.

**3. The bucket**, private. New buckets block public access already; the second command says so explicitly, and the third shows it:

\`\`\`sh
aws s3 mb "s3://$BUCKET" --region "$REGION"
aws s3api put-public-access-block --bucket "$BUCKET" \\
  --public-access-block-configuration BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=true,RestrictPublicBuckets=true
aws s3api get-public-access-block --bucket "$BUCKET"
\`\`\`

**4. The distribution**, in the CloudFront console: **Create distribution** → a name (\`flashcards-site\`) → **Single website or app** → **Next** → origin type **Amazon S3** → **Browse S3** and choose your bucket → keep **Use recommended origin settings** → **Next** → on the **Enable security protections** page, choose not to enable them (they are AWS WAF, billed separately) → **Next** → **Create distribution**. If a page offers pricing plans, choose **Pay as you go** (the cost note below says why the Free plan also fits). With the recommended settings CloudFront sets up origin access control and writes the bucket policy for you: only this distribution can read the bucket ([CloudFront docs](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/GettingStarted.SimpleDistribution.html), read 2026-12-02). You don't need a *default root object*: the function in step 5 sends \`/\` to \`index.html\`.

Back in the terminal, find its ID and address:

\`\`\`sh
DIST_ID=$(aws cloudfront list-distributions \\
  --query "DistributionList.Items[?starts_with(Origins.Items[0].DomainName, '\${BUCKET}.')].Id" --output text)
echo "$DIST_ID"
\`\`\`

That must print exactly one ID. Two IDs on the line mean the console made two distributions for the bucket (a retried **Create distribution**, say): delete the extra one in the console (**Disable**, wait, **Delete**), then run the lines again. Then the address, and the bucket policy CloudFront wrote:

\`\`\`sh
SITE="https://$(aws cloudfront get-distribution --id "$DIST_ID" --query Distribution.DomainName --output text)"
echo "$SITE"
aws s3api get-bucket-policy --bucket "$BUCKET" --query Policy --output text | jq .
\`\`\`

The policy should have a statement with \`Principal\` \`{ "Service": "cloudfront.amazonaws.com" }\`, \`Action\` \`s3:GetObject\` on \`arn:aws:s3:::<your bucket>/*\`, and a \`Condition\` whose \`AWS:SourceArn\` is this distribution's ARN (it ends in \`distribution/<the ID above>\`). That condition is what keeps every other distribution, and everyone else, out ([restricting access to an S3 origin](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-restricting-access-to-s3.html), read 2026-12-02).

Optional hardening: on the distribution's **Behaviors** tab, edit **Default (*)** and choose the managed response headers policy **SecurityHeadersPolicy**. CloudFront then adds \`Strict-Transport-Security\`, \`X-Content-Type-Options: nosniff\`, \`X-Frame-Options: SAMEORIGIN\`, \`Referrer-Policy\` and \`X-XSS-Protection\` to every answer ([managed response headers policies](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/using-managed-response-headers-policies.html), read 2026-12-02). A Content-Security-Policy is worth having too, but only one you have tested against the app.

**5. The CloudFront Function.** \`cloudfront/spa-rewrite.js\` is your answer from the practice step, without \`export\`. Create it, try it on a request for \`/decks/storage\` (\`cloudfront/test-event.json\`), and publish it:

\`\`\`sh
aws cloudfront create-function --name flashcards-spa-rewrite \\
  --function-config '{"Comment":"Page addresses get index.html","Runtime":"cloudfront-js-2.0"}' \\
  --function-code fileb://cloudfront/spa-rewrite.js > /dev/null
ETAG=$(aws cloudfront describe-function --name flashcards-spa-rewrite --query ETag --output text)
aws cloudfront test-function --name flashcards-spa-rewrite --if-match "$ETAG" \\
  --event-object fileb://cloudfront/test-event.json \\
  --query TestResult.FunctionOutput --output text
aws cloudfront publish-function --name flashcards-spa-rewrite --if-match "$ETAG" > /dev/null
\`\`\`

The test's output should show \`"uri":"/index.html"\`. Then attach it, in the console: **Functions** → **flashcards-spa-rewrite** → the **Publish** tab → **Add association** → your distribution, event type **Viewer Request**, cache behavior **Default (*)** → **Add association**. The distribution takes a few minutes to deploy the change ([associating functions](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/associate-function.html), read 2026-12-02).

**6. The first deploy**, from your laptop, with your own credentials:

\`\`\`sh
npm run build
AWS_REGION="$REGION" BUCKET="$BUCKET" DISTRIBUTION_ID="$DIST_ID" node scripts/main.js
\`\`\`

(The SDK reads the Region from \`AWS_REGION\` or your profile, not from the shell's \`REGION\`: hence the first word.)

**7. Look at what CloudFront serves**, once the distribution says *Deployed*:

\`\`\`sh
curl -sI "$SITE/" | grep -iE '^(HTTP|content-type|cache-control)'
curl -sI "$SITE/decks/storage" | grep -iE '^(HTTP|content-type)'
ASSET=$(cd dist && ls assets/*.js | head -1)
curl -sI "$SITE/$ASSET" | grep -iE '^(HTTP|content-type|cache-control|x-cache)'
curl -sI "$SITE/assets/index-nothere1.js" | grep -i '^HTTP'
\`\`\`

\`/\` and \`/decks/storage\` both answer \`200\` with \`text/html\` and \`no-cache\`: the function sent them to \`index.html\`. The asset has its year-long cache (run it twice: the second \`x-cache\` says \`Hit from cloudfront\`). The made-up file answers \`403\`: a missing file is still an error. Open \`$SITE/decks/storage\` in your browser: the sign-in form. That's expected, the tokens live in memory. Signing in works (the form talks to Cognito, which answers any page), but the deck doesn't load: the browser blocks the API's answer (CORS) until step 8.

**8. The API and Cognito, for the new address.** The page's origin is now \`$SITE\`, and the API only lets \`http://localhost:5173\` read its answers. Add the new origin to Tutorial 4's CORS settings:

\`\`\`sh
CORS_FILE=$(mktemp)
cat > "$CORS_FILE" <<EOF
{ "AllowOrigins": ["http://localhost:5173", "$SITE"], "AllowMethods": ["GET"], "AllowHeaders": ["authorization"], "MaxAge": 300 }
EOF
aws apigatewayv2 update-api --api-id "$API_ID" --cors-configuration "file://$CORS_FILE" > /dev/null
rm "$CORS_FILE"
curl -s -D - -o /dev/null -H "Origin: $SITE" "$API_URL/decks/storage" 2>/dev/null | grep -i access-control || true
\`\`\`

\`http://localhost:5173\` stays on the list so \`npm run dev\` keeps working against this API. Once you stop developing against it, run the same commands with only \`"$SITE"\` in \`AllowOrigins\`.

(Without a token the deck route answers 401, and whether that answer carries the CORS headers is what Tutorial 4's step 7 looked at: the last line may show nothing. The real test is signing in on the site.) Sign in on \`$SITE\`, pick decks, use Back, reload on a deck.

**Cognito:** your app signs in with its own form and \`InitiateAuth\`, which doesn't use the app client's **callback** and **sign-out URLs**: those are for managed login, which sends people back to them. If you created the client in the console with \`http://localhost:5173/\` as its return URL, or move to managed login later, add \`$SITE/\` there too, in the console (the app client's managed login pages settings; Cognito takes \`http\` only for \`localhost\`). Don't do it with \`aws cognito-idp update-user-pool-client\` unless you pass every setting again: the API docs warn that it resets each one you leave out to its default, your auth flows and token lifetimes included.

**9. On GitHub.** Create an empty repository called \`flashcards\` (no README), then push the project. Vite's \`.gitignore\` already leaves out \`node_modules\`, \`dist\` and \`*.local\`: check that \`.env.local\` isn't listed by \`git status\` before you commit.

\`\`\`sh
git init
git add -A
git status --short
git commit -m "Flashcards app, ready to deploy"
git branch -M main
git remote add origin https://github.com/YOUR-NAME/flashcards.git
git push -u origin main
\`\`\`

If the push is refused with "refusing to allow a Personal Access Token to create or update workflow \`.github/workflows/deploy.yml\` without \`workflow\` scope", your saved GitHub token can't add workflow files: sign in again with \`gh auth login\` (GitHub's command line), or use a token that has the \`workflow\` scope, and push again.

The workflow runs on this push: the build job passes, and the deploy job fails at the AWS sign-in: no role yet. That's next.

**10. The deploy role.** GitHub's identity provider, once per account (if it says it already exists, from TypeScript Tutorial 3, that's fine):

\`\`\`sh
aws iam create-open-id-connect-provider \\
  --url https://token.actions.githubusercontent.com \\
  --client-id-list sts.amazonaws.com
\`\`\`

The role, trusted by your repository's \`main\` branch only (the subject lookup is TypeScript Tutorial 3's), allowed to upload to your bucket and invalidate your distribution, nothing else. Put your GitHub name in \`REPO\`:

\`\`\`sh
REPO=YOUR-NAME/flashcards
SUB=$(curl -s https://api.github.com/repos/$REPO | jq -r '"repo:\\(.owner.login)@\\(.owner.id)/\\(.name)@\\(.id):ref:refs/heads/main"')
echo "$SUB"
cat > trust.json <<EOF
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": { "Federated": "arn:aws:iam::\${ACCOUNT}:oidc-provider/token.actions.githubusercontent.com" },
    "Action": "sts:AssumeRoleWithWebIdentity",
    "Condition": {
      "StringEquals": {
        "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
        "token.actions.githubusercontent.com:sub": "$SUB"
      }
    }
  }]
}
EOF
cat > deploy-site.json <<EOF
{
  "Version": "2012-10-17",
  "Statement": [
    { "Effect": "Allow", "Action": "s3:PutObject", "Resource": "arn:aws:s3:::\${BUCKET}/*" },
    { "Effect": "Allow", "Action": "cloudfront:CreateInvalidation", "Resource": "arn:aws:cloudfront::\${ACCOUNT}:distribution/\${DIST_ID}" }
  ]
}
EOF
aws iam create-role --role-name github-deploy-flashcards-site --assume-role-policy-document file://trust.json > /dev/null
aws iam put-role-policy --role-name github-deploy-flashcards-site --policy-name deploy-site --policy-document file://deploy-site.json
ROLE_ARN="arn:aws:iam::\${ACCOUNT}:role/github-deploy-flashcards-site"
rm trust.json deploy-site.json
\`\`\`

\`echo "$SUB"\` should print something like \`repo:you@12345678/flashcards@987654321:ref:refs/heads/main\`; \`repo:null@null…\` means the name is wrong, or the repository is private (TypeScript Tutorial 3 shows the \`gh api\` way for that).

**11. The repository's variables.** In GitHub: the repository's **Settings** → **Secrets and variables** → **Actions** → the **Variables** tab → **New repository variable**, once for each line printed here:

\`\`\`sh
echo "AWS_REGION=$REGION"
echo "SITE_BUCKET=$BUCKET"
echo "DISTRIBUTION_ID=$DIST_ID"
echo "DEPLOY_ROLE_ARN=$ROLE_ARN"
grep '^VITE_' .env.local
\`\`\`

(With GitHub's command line signed in, \`gh variable set NAME --body "value"\` does the same.) All seven are variables, not secrets: the read step says why.

**12. Deploy by pushing.** Change something you'll see, such as the start page's "Pick a deck." text, then:

\`\`\`sh
git commit -am "Say hello"
git push
\`\`\`

The repository's **Actions** tab shows the run: the **build** job (install, test, build), then the **deploy** job (sign in to AWS, upload, invalidate). Then reload \`$SITE\`: the new text, with no invalidation to wait for on your side. Press **Re-run all jobs** on the run: it succeeds again, with a second invalidation.

**Cost:** S3 storage for a few hundred kilobytes is a fraction of a cent a month (accounts made since July 15, 2025 get up to $200 in Free Tier credits that cover it). CloudFront pay-as-you-go includes, every month and for good, 1 TB of data out, 10,000,000 requests and 2,000,000 CloudFront Function invocations; after that, functions cost $0.10 per million. The first 1,000 invalidation paths a month are free across your account (\`/*\` is one), then $0.005 a path ([CloudFront pay-as-you-go pricing](https://aws.amazon.com/cloudfront/pricing/pay-as-you-go/), read 2026-12-02). CloudFront also sells flat-rate plans per distribution; the Free plan, $0 a month, includes 1 million requests and 100 GB ([CloudFront pricing](https://aws.amazon.com/cloudfront/pricing/), read 2026-12-02), enough for this app too. GitHub Actions is free for public repositories and includes free minutes for private ones. Cognito, the API and Lambda cost what Tutorials 3 and 4 said: close to nothing.

**To clean up** Tutorials 3 to 5, in this order (each thing refers to the one after it):

1. **GitHub:** delete the repository (or disable the workflow in its Actions tab), or the next push fails.
2. **The deploy role:**

\`\`\`sh
aws iam delete-role-policy --role-name github-deploy-flashcards-site --policy-name deploy-site
aws iam delete-role --role-name github-deploy-flashcards-site
\`\`\`

   Keep GitHub's identity provider if another role uses it (TypeScript Tutorial 3's cleanup removes it).
3. **CloudFront:** in the console, on the function's **Publish** tab remove the association; then select the distribution, **Disable** it, wait until it says *Deployed* again, and **Delete** it. The docs ask for the distribution to go before its bucket. Then the function:

\`\`\`sh
ETAG=$(aws cloudfront describe-function --name flashcards-spa-rewrite --query ETag --output text)
aws cloudfront delete-function --name flashcards-spa-rewrite --if-match "$ETAG"
\`\`\`

4. **The bucket**, with every file in it:

\`\`\`sh
aws s3 rb "s3://$BUCKET" --force
\`\`\`

5. **Tutorial 4's user pool and Tutorial 3's API, function and role**: Tutorial 4's cleanup, which runs Tutorial 3's first.

What stays: your project folder and its git history (no keys in either), and GitHub's identity provider if you kept it. Nothing else costs anything.`,
      downloads: [
        { label: 'Download src/router.jsx', filename: 'router.jsx', content: () => FINAL['router.jsx'] },
        { label: 'Download src/App.jsx', filename: 'App.jsx', content: () => FINAL['App.jsx'] },
        { label: 'Download src/style.css', filename: 'style.css', content: () => FINAL['style.css'] },
        { label: 'Download scripts/headers.js', filename: 'headers.js', content: () => FINAL['scripts/headers.js'] },
        { label: 'Download scripts/deploy.js', filename: 'deploy.js', content: () => FINAL['scripts/deploy.js'] },
        { label: 'Download scripts/main.js', filename: 'main.js', content: () => FINAL['scripts/main.js'] },
        { label: 'Download cloudfront/spa-rewrite.js', filename: 'spa-rewrite.js', content: () => FINAL['cloudfront/spa-rewrite.js'] },
        { label: 'Download cloudfront/test-event.json', filename: 'test-event.json', content: () => FINAL['cloudfront/test-event.json'] },
        { label: 'Download .github/workflows/deploy.yml', filename: 'deploy.yml', content: () => FINAL['.github/workflows/deploy.yml'] },
      ],
      checklist: [
        'The bucket is private (Block Public Access on), and only the distribution reads it',
        'The bucket policy lets cloudfront.amazonaws.com s3:GetObject only with AWS:SourceArn equal to my distribution',
        '`/` and `/decks/storage` answer 200 with index.html; a made-up file answers 403',
        'index.html has no-cache, the hashed files a year with immutable',
        'Signing in and decks work on the CloudFront address; decks have addresses; Back and reload work',
        'A push to main deployed through GitHub Actions, signed in with OIDC in a deploy job that runs no build or tests, with a role that can only upload to my bucket and invalidate my distribution',
        'The VITE_ values are repository variables, and .env.local is not in git',
        'I know the cleanup order for Tutorials 3 to 5',
      ],
    },
  ],
};

export default tutorial;
