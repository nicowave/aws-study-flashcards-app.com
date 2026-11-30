// The Level Up Study Hub mark is drawn once (scripts/build-brand.mjs) and copied to every site.
// These tests fail when a copy is out of date, when the shared logo and "Back to top" files differ
// between apps, or when an app stops showing them. Run: node --test scripts/build-brand.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  ROOT, APPS, HUB, ICONS, outOfDate, textFiles, markSvg, faviconSvg, redrawLockup, artModule, staticBackToTop,
} from './build-brand.mjs';

const read = (path) => readFileSync(join(ROOT, path), 'utf8');
const bytes = (path) => readFileSync(join(ROOT, path));
const TRIANGLE = /<path class="lu-k lu-k2" d="M66 24L78 6L90 24Z" fill="#67e8f9"\/>/;
const BRAND = `${HUB}/public/brand`;

test('every copy of the mark is up to date (node scripts/build-brand.mjs --apply rewrites them)', () => {
  assert.deepEqual(outOfDate(), []);
});

test('the top of the rising arm is a triangle, and the rest of the mark is as it was', () => {
  const svg = markSvg();
  assert.match(svg, TRIANGLE);
  // The L-shaped base with its purple, pink, blue run
  assert.match(svg, /<path fill="url\(#lu-run\)" d="M6 24H30V72H66V60H90V90H6Z"\/>/);
  assert.match(svg, /#8b5cf6.*#ec4899.*#3b82f6/);
  // The two lower steps are still flat blocks on the 6-unit grid
  assert.match(svg, /<rect class="lu-k lu-k0" x="66" y="42" width="24" height="18" fill="#3b82f6"\/>/);
  assert.match(svg, /<rect class="lu-k lu-k1" x="66" y="24" width="24" height="18" fill="#38bdf8"\/>/);
  assert.doesNotMatch(svg, /<rect class="lu-k lu-k2"/);
  assert.match(svg, /viewBox="0 0 96 96"/);
});

test('the triangle stays inside the cell the flat block had', () => {
  const [, ...numbers] = /d="M(\d+) (\d+)L(\d+) (\d+)L(\d+) (\d+)Z" fill="#67e8f9"/.exec(markSvg());
  const [x1, y1, tipX, tipY, x2, y2] = numbers.map(Number);
  assert.deepEqual([x1, y1, x2, y2], [66, 24, 90, 24]); // its foot is the old block's foot
  assert.deepEqual([tipX, tipY], [78, 6]); // its tip is at the old block's top edge, in the middle
});

test('the three logo files carry the new mark, and the animated one flashes the same triangle', () => {
  const mark = read(`${BRAND}/level-up-study-hub-mark-reverse.svg`);
  const lockup = read(`${BRAND}/level-up-study-hub-horizontal-reverse.svg`);
  const animated = read(`${BRAND}/level-up-study-hub-horizontal-reverse-animated.svg`);
  for (const svg of [mark, lockup, animated]) {
    assert.match(svg, TRIANGLE);
    assert.doesNotMatch(svg, /<rect class="lu-k lu-k2"/);
  }
  assert.match(animated, /<path class="lu-g2" d="M66 24L78 6L90 24Z" fill="#ffffff" opacity="0"\/>/);
  // The lettering and the animation are untouched
  assert.match(lockup, /fill="url\(#lu-hr\)"/);
  assert.match(animated, /@keyframes lu-sweep/);
  assert.match(animated, /prefers-reduced-motion:reduce/);
});

test('redrawing a lockup replaces the old flat block and changes nothing the second time', () => {
  const old = '<svg><defs/><path fill="url(#lu-run)" d="M6 24H30V72H66V60H90V90H6Z"/><rect class="lu-k lu-k0" x="66" y="42" width="24" height="18" fill="#3b82f6"/><rect class="lu-k lu-k1" x="66" y="24" width="24" height="18" fill="#38bdf8"/><rect class="lu-k lu-k2" x="66" y="6" width="24" height="18" fill="#67e8f9"/><rect class="lu-g2" x="66" y="6" width="24" height="18" fill="#ffffff" opacity="0"/><path fill="#f2f5f9" d="M1 1"/></svg>';
  const once = redrawLockup(old);
  assert.match(once, TRIANGLE);
  assert.doesNotMatch(once, /<rect class="lu-(k lu-k2|g2)"/);
  assert.match(once, /<path fill="#f2f5f9" d="M1 1"\/>/);
  assert.equal(redrawLockup(once), once);
  assert.throws(() => redrawLockup('<svg/>'), /No mark found/);
});

test('every app has the same favicon, with the mark on its ink ground', () => {
  for (const app of APPS) {
    assert.equal(read(`${app}/public/favicon.svg`), faviconSvg(), app);
  }
  assert.match(faviconSvg(), /<rect width="96" height="96" fill="#0b1220"\/>/);
  assert.match(faviconSvg(), TRIANGLE);
});

test('every app has the icon files, the same bytes as the hub (redraw with --apply --icons)', () => {
  for (const app of APPS) {
    assert.ok(bytes(`${app}/public/favicon.ico`).equals(bytes(`${HUB}/public/favicon.ico`)), `${app}/public/favicon.ico`);
  }
  for (const icon of ICONS) {
    for (const app of icon.apps) {
      const path = `${app}/public/${icon.file}`;
      assert.ok(bytes(path).equals(bytes(`${HUB}/public/${icon.file}`)), path);
      // A PNG says its size in bytes 16 to 23
      const png = bytes(path);
      assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [icon.size, icon.size], path);
    }
  }
  // favicon.ico holds 16, 32 and 48 pixel pictures
  const ico = bytes(`${HUB}/public/favicon.ico`);
  assert.equal(ico.readUInt16LE(4), 3);
  assert.deepEqual([0, 1, 2].map((i) => ico.readUInt8(6 + 16 * i)), [16, 32, 48]);
});

test('every page links the icons with the same ?v= (icons are cached for a year, so a change needs a new one)', () => {
  const versions = new Set();
  const pages = [...APPS.map((app) => `${app}/index.html`), `${HUB}/gis/index.html`];
  for (const page of pages) {
    const html = read(page);
    const found = [...html.matchAll(/href="\/(?:favicon\.ico|favicon\.svg|apple-touch-icon\.png)\?v=(\d+)"/g)].map((m) => m[1]);
    assert.equal(found.length, 3, `${page} links favicon.ico, favicon.svg and apple-touch-icon.png`);
    for (const v of found) versions.add(v);
  }
  assert.equal(versions.size, 1, `one version everywhere, found ${[...versions].join(', ')}`);
});

// One file per app, byte for byte: change one, copy to all.
const SHARED = ['levelUpArt.js', 'LevelUpLogo.jsx', 'LevelUpLogo.css', 'LevelUpLogo.test.jsx', 'BackToTop.jsx', 'BackToTop.css', 'BackToTop.test.jsx'];
test('the shared logo and "Back to top" files are the same in every app', () => {
  for (const file of SHARED) {
    const first = read(`${APPS[0]}/src/components/${file}`);
    for (const app of APPS.slice(1)) {
      assert.ok(existsSync(join(ROOT, `${app}/src/components/${file}`)), `${app} has no src/components/${file}`);
      assert.equal(read(`${app}/src/components/${file}`), first, `${app}/src/components/${file} differs from ${APPS[0]}'s`);
    }
  }
});

test('the React drawing is the same drawing: base, three steps, the triangle on top', () => {
  const art = artModule(read(`${BRAND}/level-up-study-hub-horizontal-reverse.svg`));
  assert.equal(read(`${HUB}/src/components/levelUpArt.js`), art);
  assert.match(art, /"base": "M6 24H30V72H66V60H90V90H6Z"/);
  assert.match(art, /"d": "M66 42H90V60H66Z"[\s\S]*"d": "M66 24H90V42H66Z"[\s\S]*"d": "M66 24L78 6L90 24Z"/);
  assert.match(art, /"levelUp": "M126 /);
});

test('every app shows the logo link and the "Back to top" button', () => {
  const entry = (app) => read(`${app}/src/App.jsx`);
  for (const app of APPS) {
    assert.match(entry(app), /<BackToTop\b/, `${app}/src/App.jsx renders <BackToTop>`);
  }
  // The hub's header and footer are its own lockup files, wrapped in links to its front door
  for (const app of APPS.filter((a) => a !== HUB)) {
    assert.match(entry(app), /<LevelUpLogo\b/, `${app}/src/App.jsx renders <LevelUpLogo>`);
  }
  const hub = entry(HUB);
  assert.match(hub, /<a className="logo" href=\{BASE\}[^>]*aria-label="Level Up Study Hub home"/);
  assert.match(hub, /<a className="footer-brand" href=\{BASE\}[^>]*aria-label="Level Up Study Hub home"/);
});

test("the hub's plain HTML pages get the logo link and the button too", () => {
  const script = read(`${BRAND}/back-to-top.js`);
  assert.equal(script, staticBackToTop(read(`${HUB}/src/components/BackToTop.css`)));
  assert.match(script, /M66 24L78 6L90 24Z/);
  assert.match(script, /\.back-to-top\[hidden\] \{ display: none; \}/); // or the style sheet's display would show it at the top
  assert.match(script, /prefers-reduced-motion: reduce/);
  for (const page of ['terms.html', 'privacy.html', 'holiday-pass.html']) {
    const html = read(`${HUB}/public/${page}`);
    assert.match(html, /<script src="\/brand\/back-to-top\.js\?v=\d+" defer><\/script>/, page);
    assert.match(html, /<a class="home-link" href="\/" aria-label="Level Up Study Hub home"><img src="\/brand\/level-up-study-hub-horizontal-reverse\.svg\?v=\d+" alt=""/, page);
  }
});

test('the script owns only brand files', () => {
  const owned = Object.keys(textFiles());
  assert.ok(owned.every((path) => /\/public\/(brand\/|favicon\.svg$)|\/src\/components\/levelUpArt\.js$/.test(path)), owned.join('\n'));
});
