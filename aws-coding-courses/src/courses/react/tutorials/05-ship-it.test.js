// Tutorial 5's checks, tried the way learners will try them: for each practice
// step, the starter and wrong answers that must not pass (with the feedback they
// should get), right answers in other styles, a second Check on a page or an
// account that was already used, how long each check takes, the downloads (the
// whole app with sign-in, the deploy script on a real folder), and the literal
// text of the Build step's commands.
import { describe, it, expect } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { jsAttempt } from '../../../engine/js/stepAttempt';
import { runWebPage } from '../../../engine/js/webJsdom';
import { tutorialProblems } from '../../validate';
import tutorial, {
  ROUTER, ROUTER_STARTER, APP_1, APP_2, APP_FINAL, HEADERS, DEPLOY, DEPLOY_PROJECT, DEPLOY_STARTER, MAIN_SCRIPT,
  FUNCTION, FINAL, WORKFLOW, BUCKET, DISTRIBUTION, cloudFrontCopy,
} from './05-ship-it';
import { DECKS, urlOf, API_JS, DECKVIEW_5 } from './03-data-from-api';
import { CARDLIST_4 } from './02-flashcard-components';
import { MAIN, HTML } from './01-first-component';
import {
  AUTH_5, USEDECK_5, SIGNIN_2, COGNITO_JS, COGNITO, COGNITO_RESPOND, DECKS_RESPOND, EMAIL, PASSWORD, POOL_ID, CLIENT_ID,
} from './04-sign-in';

const step = (id) => tutorial.steps.find((s) => s.id === id);
const swap = (text, from, to) => {
  if (!text.includes(from)) throw new Error(`"${from}" is not in the file`);
  return text.split(from).join(to);
};
const edit = (text, ...pairs) => pairs.reduce((t, [from, to]) => swap(t, from, to), text);

// One press of Check: `changes` ({ path: code }) over the step's answer
const press = async (id, changes = {}) => {
  const s = step(id);
  const started = performance.now();
  const r = await jsAttempt(s, { ...s.solution, ...changes });
  return { ...r, ms: performance.now() - started };
};

const expectVerdict = async (id, changes, expected) => {
  const { verdict, probe, result } = await press(id, changes);
  const got = verdict === true ? 'PASS' : String(verdict);
  const detail = `${String(JSON.stringify(probe ?? result?.probe)).slice(0, 2500)}\n${String(JSON.stringify(result?.errors ?? result?.error)).slice(0, 800)}`;
  if (expected instanceof RegExp) {
    if (verdict === true || !expected.test(got)) throw new Error(`expected feedback like ${expected}, got: ${got}\n${detail}`);
  } else if (got !== expected) {
    throw new Error(`expected ${expected}, got: ${got}\n${detail}`);
  }
};

const cases = (id, list) => {
  describe(`ship it / ${id}`, () => {
    for (const [name, expected, changes] of list) {
      it(name, async () => { await expectVerdict(id, typeof changes === 'function' ? changes() : changes, expected); }, 20000);
    }
  });
};

describe('ship it', () => {
  it('is well formed, and the last tutorial', () => {
    expect(tutorialProblems(tutorial)).toEqual([]);
    expect(tutorial.free).toBe(false);
    expect(tutorial.number).toBe(5);
  });

  it('starts each step from the step before\'s answer', () => {
    const starter = (id, path) => step(id).files.find((f) => f.path === path).starter;
    expect(starter('router', 'router.jsx')).toBe(ROUTER_STARTER);
    expect(starter('router', 'App.jsx')).toBe(APP_1);
    expect(starter('routes', 'router.jsx')).toBe(ROUTER);
    expect(starter('deploy', 'headers.js')).toBe(HEADERS);
    expect(starter('deploy', 'deploy.js')).toBe(DEPLOY_STARTER);
    for (const id of ['router', 'routes']) expect(step(id).files.map((f) => f.path).slice(-3)).toEqual(['main.jsx', 'index.html', 'style.css']);
    for (const s of tutorial.steps.filter((x) => x.kind === 'try')) expect(Object.keys(s.solution)).toContain(s.files[0].path);
  });

  it('opens the router steps at a deep address', () => {
    expect(step('router').scenario.url).toBe('http://localhost:5173/decks/compute');
    expect(step('routes').scenario.url).toBe('http://localhost:5173/no/such/page');
  });

  it('has no regex lookbehind in the course file (old Safari)', () => {
    const text = readFileSync(new URL('./05-ship-it.js', import.meta.url), 'utf8');
    expect(text).not.toMatch(/\(\?<[=!]/);
  });

  it('checks each answer quickly, and fails each starter', async () => {
    for (const s of tutorial.steps.filter((x) => x.kind === 'try')) {
      const { verdict, ms } = await press(s.id);
      expect(verdict, s.id).toBe(true);
      expect(ms, s.id).toBeLessThan(5000);
      const starters = Object.fromEntries(s.files.map((f) => [f.path, f.starter]));
      expect((await jsAttempt(s, starters)).verdict, `${s.id} starter`).not.toBe(true);
    }
  }, 60000);

  it('passes a second Check on a page or an account that was already used', async () => {
    for (const s of tutorial.steps.filter((x) => x.kind === 'try')) {
      expect((await press(s.id)).verdict, s.id).toBe(true);
      expect((await press(s.id)).verdict, s.id).toBe(true);
    }
  }, 60000);
});

// ---------------------------------------------------------------------------
// The router
// ---------------------------------------------------------------------------

const ROUTER_STATE = `import { useEffect, useState } from 'react';

export function usePath() {
  const [path, setPath] = useState(window.location.pathname);
  useEffect(() => {
    const update = () => setPath(window.location.pathname);
    window.addEventListener('popstate', update);
    return () => window.removeEventListener('popstate', update);
  }, []);
  return path;
}

export function navigate(to) {
  history.pushState({}, '', to);
  // Tell every usePath, as the browser does on Back
  dispatchEvent(new PopStateEvent('popstate', { state: {} }));
}

export const Link = ({ to, children, ...props }) => (
  <a
    href={to}
    {...props}
    onClick={(e) => {
      if (e.button !== 0 || e.metaKey || e.altKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      navigate(to);
    }}
  >
    {children}
  </a>
);
`;

const MODIFIERS = "    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;\n";

cases('router', [
  ['the starter: every link loads the page again', /loaded the whole page again[\s\S]*preventDefault/, { 'router.jsx': ROUTER_STARTER }],
  ['mistake: an anchor without preventDefault (a full reload)', /loaded the whole page again/, {
    'router.jsx': swap(ROUTER, '    event.preventDefault();\n', ''),
  }],
  ['mistake: pushState without telling React', /changed the address to \/, but the page still shows[\s\S]*pushState changes the address and nothing else/, {
    'router.jsx': swap(ROUTER, '  window.dispatchEvent(new Event(NAVIGATED));\n', ''),
  }],
  ['mistake: no popstate handler, so Back breaks', /Back changed the address to \/, but the page still shows[\s\S]*popstate/, {
    'router.jsx': edit(ROUTER, ["  window.addEventListener('popstate', onChange);\n", ''], ["    window.removeEventListener('popstate', onChange);\n", '']),
  }],
  ['mistake: Ctrl+click taken over', /Ctrl\+click[\s\S]*new tab/, { 'router.jsx': swap(ROUTER, MODIFIERS, '') }],
  ['mistake: navigate sets location.href (a full load)', /location\.href[\s\S]*pushState/, {
    'router.jsx': swap(ROUTER, "  window.history.pushState(null, '', to);\n  window.dispatchEvent(new Event(NAVIGATED));\n", '  window.location.href = to;\n'),
  }],
  ['mistake: the path starts at / whatever the address (deep links show the start page)', /opened at \/decks\/compute[\s\S]*window\.location\.pathname/, {
    'router.jsx': ROUTER_STATE.replace('useState(window.location.pathname)', "useState('/')"),
  }],
  ['mistake: a button instead of a link', /real <a> element/, {
    'router.jsx': swap(ROUTER, '  return <a href={to} onClick={handleClick} {...rest}>{children}</a>;', '  return <button type="button" onClick={handleClick} {...rest}>{children}</button>;'),
  }],
  ['mistake: replaceState, so Back has nowhere to go', /^Two clicks should add two entries/, {
    'router.jsx': swap(ROUTER, 'window.history.pushState(', 'window.history.replaceState('),
  }],
  ['mistake: usePath returns the whole address', /rendered again[\s\S]*not the whole address \(window\.location\.href\)/, {
    'router.jsx': swap(ROUTER, '() => window.location.pathname', '() => window.location.href'),
  }],
  ['mistake: pushState(null, \'\', \'/\' + to) (an address the browser refuses)', /SecurityError[\s\S]*pushState only takes an address on the page's own site/, {
    'router.jsx': swap(ROUTER, "  window.history.pushState(null, '', to);", "  window.history.pushState(null, '', '/' + to);"),
  }],
  ['other style: useState and an effect, popstate dispatched by navigate', 'PASS', { 'router.jsx': ROUTER_STATE }],
]);

// ---------------------------------------------------------------------------
// The routes
// ---------------------------------------------------------------------------

const APP_EFFECT_TITLES = APP_1
  .replace("import { Link, usePath } from './router.jsx';", "import { useEffect } from 'react';\nimport { Link, usePath } from './router.jsx';")
  .replace(/\/\/ \/ is the start page[\s\S]*$/, `const DECK = /^\\/decks\\/([a-z]+)$/;

function Page({ path }) {
  const id = path === '/' ? null : (DECK.exec(path) || [])[1];
  const deck = id ? DECKS.find((d) => d.id === id) : null;
  const title = path === '/' ? 'AWS flashcards' : deck ? deck.title + ' · AWS flashcards' : 'Page not found · AWS flashcards';
  useEffect(() => { document.title = title; }, [title]);
  if (path === '/') return <p className="status" id="home">Pick a deck.</p>;
  if (deck) return <DeckView deckId={deck.id} />;
  return (
    <div>
      <h2>Page not found</h2>
      <Link to="/">Home</Link>
    </div>
  );
}
`);

cases('routes', [
  ['the starter: an unknown address is taken for a deck', /opened at \/no\/such\/page[\s\S]*asked the API for a deck called "page"/, { 'App.jsx': step('routes').files[0].starter }],
  ['mistake: no titles', /title[\s\S]*Page not found · AWS flashcards/, {
    'App.jsx': edit(APP_2, ['        <title>{TITLE}</title>\n', ''], ['        <title>{`${route.deck.title} · ${TITLE}`}</title>\n', ''], ['      <title>{`Page not found · ${TITLE}`}</title>\n', '']),
  }],
  ['mistake: no way back from the not-found page', /link back to the decks/, {
    'App.jsx': swap(APP_2, '      <p><Link to="/">Back to the decks</Link></p>\n', ''),
  }],
  ['mistake: the second part taken as the deck, whatever follows', /\/decks\/storage\/cards/, {
    'App.jsx': swap(APP_2, "  if (parts.length === 3 && parts[1] === 'decks') {", "  if (parts[1] === 'decks') {"),
  }],
  ['mistake: a plain <a> back home (a full load)', /loaded the whole page again/, {
    'App.jsx': swap(APP_2, '      <p><Link to="/">Back to the decks</Link></p>\n', '      <p><a href="/">Back to the decks</a></p>\n'),
  }],
  ['mistake: the not-found page shown, but the API asked anyway', /still asked the API for[\s\S]*render DeckView only for a deck in DECKS/, {
    'App.jsx': swap(APP_2, '  return <NotFound path={path} />;', '  return <><NotFound path={path} /><div hidden><DeckView deckId={path.split(\'/\').pop()} /></div></>;'),
  }],
  ['other style: a regular expression, and document.title in an effect', 'PASS', { 'App.jsx': APP_EFFECT_TITLES }],
]);

// ---------------------------------------------------------------------------
// The CloudFront Function
// ---------------------------------------------------------------------------

cases('spa-function', [
  ['mistake: every request rewritten, files too', /would get index\.html, with 200[\s\S]*MIME type of text\/html/, {
    'spa-rewrite.js': swap(FUNCTION, "  if (!last.includes('.')) {\n    request.uri = '/index.html';\n  }\n", "  request.uri = '/index.html';\n"),
  }],
  ['mistake: AWS\'s example, index.html per folder', /index\.html in every folder[\s\S]*one index\.html/, {
    'spa-rewrite.js': swap(FUNCTION, "    request.uri = '/index.html';", "    request.uri += request.uri.endsWith('/') ? 'index.html' : '/index.html';"),
  }],
  ['mistake: only .js and .css are files', /\/vite\.svg would get index\.html/, {
    'spa-rewrite.js': swap(FUNCTION, "  if (!last.includes('.')) {", "  if (!/\\.(js|css)$/.test(last)) {"),
  }],
  ['mistake: a redirect instead of a rewrite', /answered 302 itself[\s\S]*Change request\.uri/, {
    'spa-rewrite.js': swap(FUNCTION, "    request.uri = '/index.html';", "    return { statusCode: 302, statusDescription: 'Found', headers: { location: { value: '/' } } };"),
  }],
  ['mistake: the whole event returned', /returned the whole event/, {
    'spa-rewrite.js': swap(FUNCTION, '  return request;\n}', '  return event;\n}'),
  }],
  ['mistake: only / rewritten', /\/decks\/storage goes to S3 as \/decks\/storage[\s\S]*403/, {
    'spa-rewrite.js': swap(FUNCTION, "  if (!last.includes('.')) {", "  if (request.uri === '/') {"),
  }],
  ['other style: async, with a regular expression for an extension', 'PASS', {
    'spa-rewrite.js': swap(FUNCTION, "export function handler(event) {\n  const request = event.request;\n  const last = request.uri.split('/').pop();\n  if (!last.includes('.')) {", "export async function handler({ request }) {\n  if (!/\\.[a-z0-9]+$/i.test(request.uri)) {"),
  }],
]);

describe('ship it / the CloudFront Function, as the Build step uploads it', () => {
  it('has no export, and runs as a plain script', () => {
    const copy = FINAL['cloudfront/spa-rewrite.js'];
    expect(copy).toBe(cloudFrontCopy(FUNCTION));
    expect(copy).not.toMatch(/\bexport\b/);
    expect(copy).toMatch(/^function handler\(event\) \{/m);
    // eslint-disable-next-line no-new-func
    const handler = new Function(`${copy}\nreturn handler;`)();
    expect(handler({ request: { uri: '/decks/storage' } }).uri).toBe('/index.html');
    expect(handler({ request: { uri: '/assets/index-BqX3f9aZ.js' } }).uri).toBe('/assets/index-BqX3f9aZ.js');
    // test-function takes the event object itself
    const event = JSON.parse(FINAL['cloudfront/test-event.json']);
    expect(event.request.uri).toBe('/decks/storage');
    expect(event.context.eventType).toBe('viewer-request');
    expect(event.context.distributionId).toBe('EDFDVBD6EXAMPLE');
  });
});

// ---------------------------------------------------------------------------
// Content-Type and Cache-Control
// ---------------------------------------------------------------------------

cases('headers', [
  ['mistake: a year on index.html too', /index\.html would be cached[\s\S]*no-cache/, {
    'headers.js': swap(HEADERS, "    CacheControl: path.startsWith('assets/') ? FOREVER : CHECK_FIRST,", '    CacheControl: FOREVER,'),
  }],
  ['mistake: no-cache on the hashed files', /assets\/index-BqX3f9aZ\.js would be sent with Cache-Control "no-cache"[\s\S]*max-age=31536000/, {
    'headers.js': swap(HEADERS, "    CacheControl: path.startsWith('assets/') ? FOREVER : CHECK_FIRST,", '    CacheControl: CHECK_FIRST,'),
  }],
  ['mistake: JavaScript without its type', /served as application\/octet-stream[\s\S]*module script/, {
    'headers.js': swap(HEADERS, "  js: 'text/javascript; charset=utf-8',\n", ''),
  }],
  ['mistake: no type for SVG (S3\'s own default named)', /assets\/logo-C4e7Hn1P\.svg would be served as application\/octet-stream[\s\S]*binary\/octet-stream when there's none/, {
    'headers.js': swap(HEADERS, "  svg: 'image/svg+xml',\n", ''),
  }],
  ['mistake: lowercase names', /should return \{ ContentType, CacheControl \}[\s\S]*keys: contentType, cacheControl/, {
    'headers.js': edit(HEADERS, ['    ContentType: TYPES', '    contentType: TYPES'], ['    CacheControl: path', '    cacheControl: path']),
  }],
  ['mistake: an array', /should return \{ ContentType, CacheControl \}[\s\S]*an array/, {
    'headers.js': swap(HEADERS, "  return {\n    ContentType: TYPES[extension] || 'application/octet-stream',\n    CacheControl: path.startsWith('assets/') ? FOREVER : CHECK_FIRST,\n  };", "  return [TYPES[extension] || 'application/octet-stream', path.startsWith('assets/') ? FOREVER : CHECK_FIRST];"),
  }],
  ['mistake: only TODO 1 (no Cache-Control at all)', /^index\.html would be sent with no Cache-Control/, {
    'headers.js': swap(HEADERS, "    CacheControl: path.startsWith('assets/') ? FOREVER : CHECK_FIRST,\n", ''),
  }],
  ['mistake: public on index.html', /^index\.html would be sent with Cache-Control "public"/, {
    'headers.js': swap(HEADERS, "path.startsWith('assets/') ? FOREVER : CHECK_FIRST", "path.startsWith('assets/') ? FOREVER : 'public'"),
  }],
  ['mistake: every file as HTML', /served as text\/html/, {
    'headers.js': swap(HEADERS, "    ContentType: TYPES[extension] || 'application/octet-stream',", "    ContentType: 'text/html',"),
  }],
  ['mistake: a long cache for a file from public/', /vite\.svg would be sent with[\s\S]*public\//, {
    'headers.js': swap(HEADERS, "path.startsWith('assets/') ? FOREVER", "/\\.(js|css|svg|woff2)$/.test(path) ? FOREVER"),
  }],
  ['other style: a hash in the name, a switch, no-cache with must-revalidate', 'PASS', {
    'headers.js': `const HASHED = /-[A-Za-z0-9_-]{8}\\.[a-z0-9]+$/;

function typeOf(ext) {
  switch (ext) {
    case 'html': return 'text/html';
    case 'js': return 'application/javascript';
    case 'css': return 'text/css';
    case 'svg': return 'image/svg+xml';
    case 'png': return 'image/png';
    case 'ico': return 'image/vnd.microsoft.icon';
    case 'txt': return 'text/plain';
    case 'woff2': return 'font/woff2';
    case 'webmanifest': return 'application/manifest+json';
    default: return 'application/octet-stream';
  }
}

export const headersFor = (path) => ({
  ContentType: typeOf(path.slice(path.lastIndexOf('.') + 1)),
  CacheControl: HASHED.test(path) ? 'max-age=31536000, immutable' : 'no-cache, must-revalidate',
});
`,
  }],
]);

// ---------------------------------------------------------------------------
// The deploy script
// ---------------------------------------------------------------------------

const LOOP = "  for (const path of order) {\n    await s3.send(new PutObjectCommand({ Bucket: bucket, Key: path, Body: files[path], ...headersFor(path) }));\n  }\n";
const ITEMS = "      Paths: { Quantity: 1, Items: ['/*'] },";

cases('deploy', [
  ['mistake: index.html first', /index\.html went up before the other files/, {
    'deploy.js': swap(DEPLOY, '  const order = [...paths.filter((p) => p !== \'index.html\'), ...paths.filter((p) => p === \'index.html\')];', '  const order = [...paths.filter((p) => p === \'index.html\'), ...paths.filter((p) => p !== \'index.html\')];'),
  }],
  ['mistake: everything at once, index.html at the end of the list', /uploaded together with the other files/, {
    'deploy.js': swap(DEPLOY, LOOP, '  await Promise.all(order.map((path) => s3.send(new PutObjectCommand({ Bucket: bucket, Key: path, Body: files[path], ...headersFor(path) }))));\n'),
  }],
  ['mistake: no invalidation', /CloudFront still has copies/, {
    'deploy.js': edit(DEPLOY, ['  const answer = await cloudfront.send(', '  const answer = { Invalidation: { Id: null } } || await cloudfront.send(']),
  }],
  ['mistake: every file invalidated, one by one', /lists every file \(4 paths\)/, {
    'deploy.js': swap(DEPLOY, ITEMS, '      Paths: { Quantity: order.length, Items: order.map((p) => `/${p}`) },'),
  }],
  ['mistake: only /index.html invalidated', /clears \/index\.html[\s\S]*\/decks\/storage/, {
    'deploy.js': swap(DEPLOY, ITEMS, "      Paths: { Quantity: 1, Items: ['/index.html'] },"),
  }],
  ['mistake: the same CallerReference every time', /made no new invalidation[\s\S]*CallerReference \("deploy"\)/, {
    'deploy.js': swap(DEPLOY, '      CallerReference: `deploy-${Date.now()}`,', "      CallerReference: 'deploy',"),
  }],
  ['mistake: no headers on the uploads', /Content-Type \(none\)[\s\S]*headersFor/, {
    'deploy.js': swap(DEPLOY, 'Body: files[path], ...headersFor(path) }', 'Body: files[path] }'),
  }],
  ['mistake: invalidating before the uploads', /went out before index\.html was up/, {
    'deploy.js': (() => {
      const inv = DEPLOY.slice(DEPLOY.indexOf('  // One path that clears everything'), DEPLOY.indexOf('  return { uploaded'));
      return swap(swap(DEPLOY, inv, ''), LOOP, `${inv}${LOOP}`);
    })(),
  }],
  ['mistake: deleting what isn\'t in the new build', /deleted assets\/index-A1b2C3d4\.js/, {
    'deploy.js': edit(DEPLOY,
      ["import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';", "import { S3Client, PutObjectCommand, ListObjectsV2Command, DeleteObjectCommand } from '@aws-sdk/client-s3';"],
      [LOOP, `${LOOP}  const listed = await s3.send(new ListObjectsV2Command({ Bucket: bucket }));
  for (const { Key } of listed.Contents || []) {
    if (!(Key in files)) await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key }));
  }
`]),
  }],
  ['mistake on Run: Quantity says 2, Items has 1', /^deploy\.js stopped with InconsistentQuantities/, {
    'deploy.js': swap(DEPLOY, ITEMS, "      Paths: { Quantity: 2, Items: ['/*'] },"),
  }],
  ['mistake on Run: "*" without its slash', /^deploy\.js stopped with InvalidArgument/, {
    'deploy.js': swap(DEPLOY, ITEMS, "      Paths: { Quantity: 1, Items: ['*'] },"),
  }],
  ['mistake on Run: a distribution ID typed in', /^deploy\.js stopped with NoSuchDistribution/, {
    'deploy.js': swap(DEPLOY, '    DistributionId: distributionId,', "    DistributionId: 'E123',"),
  }],
  ['mistake: returns nothing', /should return \{ uploaded, invalidationId \}[\s\S]*It returned undefined/, {
    'deploy.js': swap(DEPLOY, '  return { uploaded: order.length, invalidationId: answer.Invalidation.Id };', '  console.log(answer.Invalidation.Id);'),
  }],
  ['mistake: the bucket from dist.js, not the parameter', /Given the bucket "flashcards-staging-111122223333"[\s\S]*bucket parameter/, {
    'deploy.js': swap(DEPLOY, 'Bucket: bucket, Key: path', 'Bucket: BUCKET, Key: path'),
  }],
  ['mistake: the distribution from dist.js, not the parameter', /Given the distribution "E9STAGING4KD2"[\s\S]*distributionId parameter/, {
    'deploy.js': swap(DEPLOY, '    DistributionId: distributionId,', '    DistributionId: DISTRIBUTION_ID,'),
  }],
  ['mistake: IfNoneMatch, so a file already there is refused (412)', /PreconditionFailed/, {
    'deploy.js': swap(DEPLOY, '...headersFor(path) }));', "...headersFor(path), IfNoneMatch: '*' }));"),
  }],
  ['other style: the others together, then index.html, then a random reference', 'PASS', {
    'deploy.js': edit(DEPLOY,
      [LOOP, `  const put = (path) => s3.send(new PutObjectCommand({ Bucket: bucket, Key: path, Body: files[path], ...headersFor(path) }));
  await Promise.all(paths.filter((p) => p !== 'index.html').map(put));
  await put('index.html');
`],
      ['      CallerReference: `deploy-${Date.now()}`,', '      CallerReference: crypto.randomUUID(),']),
  }],
]);

describe('ship it / the deploy script, as the Build step downloads it', () => {
  it('is the practice answer without the practice run', () => {
    expect(FINAL['scripts/deploy.js']).toBe(DEPLOY_PROJECT);
    expect(DEPLOY_PROJECT).not.toContain('dist.js');
    expect(DEPLOY_PROJECT).not.toContain(BUCKET);
    expect(DEPLOY).toContain(DEPLOY_PROJECT.trim().split('\n').slice(4).join('\n'));
    expect(FINAL['scripts/headers.js']).toBe(HEADERS);
  });

  it('main.js reads every file under dist/ and hands it to deploy()', () => {
    const dir = mkdtempSync(join(tmpdir(), 'ship-it-'));
    try {
      mkdirSync(join(dir, 'scripts'));
      mkdirSync(join(dir, 'dist', 'assets'), { recursive: true });
      writeFileSync(join(dir, 'package.json'), '{ "type": "module" }');
      writeFileSync(join(dir, 'scripts', 'main.js'), MAIN_SCRIPT);
      // A stand-in deploy(): what it was given, and no AWS
      writeFileSync(join(dir, 'scripts', 'deploy.js'), `export async function deploy(files, target) {
  console.log(JSON.stringify({ paths: Object.keys(files).sort(), sizes: Object.values(files).map((b) => b.length), target }));
  return { uploaded: Object.keys(files).length, invalidationId: 'I123' };
}
`);
      writeFileSync(join(dir, 'dist', 'index.html'), '<p>hi</p>');
      writeFileSync(join(dir, 'dist', 'vite.svg'), '<svg/>');
      writeFileSync(join(dir, 'dist', 'assets', 'index-BqX3f9aZ.js'), 'x');
      const run = (env) => execFileSync(process.execPath, ['scripts/main.js'], { cwd: dir, env: { PATH: process.env.PATH, ...env }, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
      const out = run({ BUCKET: 'b', DISTRIBUTION_ID: 'E1' }).trim().split('\n');
      expect(JSON.parse(out[0])).toEqual({ paths: ['assets/index-BqX3f9aZ.js', 'index.html', 'vite.svg'], sizes: [9, 6, 1], target: { bucket: 'b', distributionId: 'E1' } });
      expect(out[1]).toBe('Uploaded 3 files to s3://b; invalidation I123 started.');
      expect(() => run({ BUCKET: 'b' })).toThrow();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

// ---------------------------------------------------------------------------
// The whole app, as the Build step downloads it: sign-in and routes together
// ---------------------------------------------------------------------------

describe('ship it / the downloaded app', () => {
  it('opens a deep link, signs in, and shows that deck; links and Back work', async () => {
    const files = {
      'App.jsx': FINAL['App.jsx'],
      'router.jsx': FINAL['router.jsx'],
      'AuthProvider.jsx': AUTH_5,
      'useDeck.js': USEDECK_5,
      'SignInForm.jsx': SIGNIN_2,
      'DeckView.jsx': DECKVIEW_5,
      'CardList.jsx': CARDLIST_4,
      'cognito.js': COGNITO_JS,
      'api.js': API_JS,
      'main.jsx': MAIN,
      'index.html': HTML,
      'style.css': FINAL['style.css'],
    };
    const web = { [`POST ${COGNITO}`]: { respond: COGNITO_RESPOND }, ...Object.fromEntries(DECKS.map((d) => [`GET ${urlOf(d.id)}`, { respond: DECKS_RESPOND }])) };
    const probe = `const s = {};
await practice.settle(40, 400);
s.form = practice.exists('#email');
await practice.type('#email', ${JSON.stringify(EMAIL)});
await practice.type('#password', ${JSON.stringify(PASSWORD)});
await practice.submit('form');
await practice.until(() => practice.text('h2') === 'Compute and messaging', 3000);
s.deep = [practice.address(), practice.text('h2'), document.title];
await practice.click('#deck-storage');
await practice.until(() => practice.text('h2') === 'Storage and data', 2000);
s.link = [practice.address(), practice.text('h2')];
await practice.back();
await practice.until(() => practice.text('h2') === 'Compute and messaging', 2000);
s.back = [practice.address(), practice.text('h2'), practice.loads.length];
return s;`;
    const r = await runWebPage({ files, web, probe, react: true, url: 'https://d111111abcdef8.cloudfront.net/decks/compute' });
    expect(r.result.errors).toEqual([]);
    expect(r.probe).toEqual({
      form: true,
      deep: ['/decks/compute', 'Compute and messaging', 'Compute and messaging · AWS flashcards'],
      link: ['/decks/storage', 'Storage and data'],
      back: ['/decks/compute', 'Compute and messaging', 0],
    });
  }, 20000);

  it('downloads the last answers, and the app files the Build step names', () => {
    const build = step('build');
    const files = Object.fromEntries(build.downloads.map((d) => [d.label.replace(/^Download /, ''), d.content()]));
    expect(files['src/router.jsx']).toBe(ROUTER);
    expect(files['src/App.jsx']).toBe(APP_FINAL);
    expect(APP_FINAL).toContain(APP_2.slice(APP_2.indexOf('// Which page an address shows'), APP_2.indexOf('export default function App')));
    expect(files['.github/workflows/deploy.yml']).toBe(WORKFLOW);
    expect(Object.keys(files).sort()).toEqual(Object.keys(FINAL).map((p) => (['router.jsx', 'App.jsx', 'style.css'].includes(p) ? `src/${p}` : p)).sort());
  });
});

// ---------------------------------------------------------------------------
// The Build step and the pipeline: what the learner's shell and GitHub will see
// ---------------------------------------------------------------------------

describe('ship it / the Build step\'s commands', () => {
  const build = step('build');
  const shellBoxes = [...build.body.matchAll(/```sh\n([\s\S]*?)```/g)].map((m) => m[1]);

  it('leaves ${NAME} for the learner\'s shell, never the course\'s own values', () => {
    for (const line of [
      'BUCKET="flashcards-site-${ACCOUNT}"',
      'API_URL="https://$API_ID.execute-api.$REGION.amazonaws.com"',
      '  --query "DistributionList.Items[?starts_with(Origins.Items[0].DomainName, \'${BUCKET}.\')].Id" --output text)',
      '    "Principal": { "Federated": "arn:aws:iam::${ACCOUNT}:oidc-provider/token.actions.githubusercontent.com" },',
      '    { "Effect": "Allow", "Action": "s3:PutObject", "Resource": "arn:aws:s3:::${BUCKET}/*" },',
      '    { "Effect": "Allow", "Action": "cloudfront:CreateInvalidation", "Resource": "arn:aws:cloudfront::${ACCOUNT}:distribution/${DIST_ID}" }',
      'ROLE_ARN="arn:aws:iam::${ACCOUNT}:role/github-deploy-flashcards-site"',
      'SUB=$(curl -s https://api.github.com/repos/$REPO | jq -r \'"repo:\\(.owner.login)@\\(.owner.id)/\\(.name)@\\(.id):ref:refs/heads/main"\')',
      '{ "AllowOrigins": ["http://localhost:5173", "$SITE"], "AllowMethods": ["GET"], "AllowHeaders": ["authorization"], "MaxAge": 300 }',
      'AWS_REGION="$REGION" BUCKET="$BUCKET" DISTRIBUTION_ID="$DIST_ID" node scripts/main.js',
      'REGION=$(aws configure get region)',
      'echo "$ACCOUNT $BUCKET $API_ID"',
      'aws s3api get-bucket-policy --bucket "$BUCKET" --query Policy --output text | jq .',
      'npx vite preview --port 5173 --strictPort',
      '  --function-code fileb://cloudfront/spa-rewrite.js > /dev/null',
    ]) {
      expect(shellBoxes.some((box) => box.split('\n').includes(line)), line).toBe(true);
    }
    // The Region is asked for before any other aws command, in its own box
    const regionBox = shellBoxes.findIndex((box) => box.includes('REGION=$(aws configure get region)'));
    expect(shellBoxes[regionBox].match(/\baws /g)).toHaveLength(1);
    expect(shellBoxes.findIndex((box) => box.includes('aws apigatewayv2 get-apis'))).toBeGreaterThan(regionBox);
    expect(build.body).toContain('`export AWS_DEFAULT_REGION=us-east-1`, then `REGION=us-east-1`');
    // The practice account's names never reach a real command, or a download
    for (const leak of [BUCKET, DISTRIBUTION, POOL_ID, CLIENT_ID, '111122223333', 'flashcards-staging', 'E9STAGING4KD2']) {
      expect(build.body).not.toContain(leak);
      for (const d of build.downloads) expect(d.content(), `${d.filename}: ${leak}`).not.toContain(leak);
    }
  });

  it('is zsh-safe: braces before a colon, no comment after a command', () => {
    for (const box of shellBoxes) {
      expect(box).not.toMatch(/\$[A-Za-z_]\w*:/);
      for (const line of box.split('\n')) expect(line, line).not.toMatch(/^[^#'"]*\S\s+#\s/);
    }
  });

  it('keeps GitHub\'s ${{ }} expressions in the workflow, in the download and in the lesson', () => {
    for (const name of ['VITE_API_URL', 'VITE_COGNITO_USER_POOL_ID', 'VITE_COGNITO_CLIENT_ID', 'DEPLOY_ROLE_ARN', 'AWS_REGION', 'SITE_BUCKET', 'DISTRIBUTION_ID']) {
      expect(WORKFLOW).toContain(`\${{ vars.${name} }}`);
      expect(step('pipeline').body).toContain(`\${{ vars.${name} }}`);
    }
    expect(WORKFLOW).not.toMatch(/secrets\.|AWS_ACCESS_KEY_ID|aws-access-key-id/);
    // Two jobs: build (third-party code, no way to sign in) and deploy (the only one with id-token: write)
    const build = WORKFLOW.slice(WORKFLOW.indexOf('  build:\n'), WORKFLOW.indexOf('  deploy:\n'));
    const deploy = WORKFLOW.slice(WORKFLOW.indexOf('  deploy:\n'));
    const top = WORKFLOW.slice(0, WORKFLOW.indexOf('jobs:\n'));
    expect(top).toContain('permissions:\n  contents: read\n');
    expect(top).not.toContain('id-token');
    expect(build).not.toMatch(/id-token|permissions:|configure-aws-credentials|scripts\/main\.js/);
    expect(build).toContain('      - run: npm ci\n');
    expect(build).toContain('      - run: npm test --if-present\n');
    expect(build).toContain('      - run: npm run build\n');
    expect(build).toContain('      - uses: actions/upload-artifact@v7\n');
    expect(deploy).toContain('    needs: build\n');
    expect(deploy).toContain('    permissions:\n      contents: read\n      id-token: write\n');
    expect(deploy).toContain('      - run: npm ci --ignore-scripts\n');
    expect(deploy).toContain('      - uses: actions/download-artifact@v8\n');
    expect(deploy).not.toMatch(/npm test|npm run build|- run: npm ci\n/);
    expect(deploy.indexOf('download-artifact')).toBeLessThan(deploy.indexOf('configure-aws-credentials'));
    for (const job of [build, deploy]) {
      expect(job).toContain('      - uses: actions/checkout@v7');
      expect(job).toContain('      - uses: actions/setup-node@v7');
      expect(job).toContain('          node-version: 24');
    }
    expect(deploy).toContain('      - uses: aws-actions/configure-aws-credentials@v6');
    // The lesson's copy has the same layout
    const lesson = step('pipeline').body;
    for (const line of ['  build:', '  deploy:', '    needs: build', '      id-token: write', '      - run: npm ci --ignore-scripts', '      - uses: actions/upload-artifact@v7', '      - uses: actions/download-artifact@v8']) {
      expect(lesson.split('\n'), line).toContain(line);
    }
    expect(lesson.indexOf('id-token: write')).toBeGreaterThan(lesson.indexOf('  deploy:'));
  });

  it('gives the deploy role only what the script uses, and trusts one branch of one repository', () => {
    const body = build.body;
    const policy = body.slice(body.indexOf('cat > deploy-site.json <<EOF'), body.indexOf('EOF\naws iam create-role'));
    expect(policy.match(/"Action": "[^"]+"/g)).toEqual(['"Action": "s3:PutObject"', '"Action": "cloudfront:CreateInvalidation"']);
    expect(body).toContain('"token.actions.githubusercontent.com:sub": "$SUB"');
    expect(body).toContain('"token.actions.githubusercontent.com:aud": "sts.amazonaws.com"');
    expect(body).not.toMatch(/StringLike/);
  });
});
