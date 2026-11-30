// The Level Up Study Hub mark is drawn once, as pixel art (scripts/brand-pixels.mjs), and copied to every site
// by scripts/build-brand.mjs. These tests fail when the drawing loses its shape, when a copy is out of date,
// when the shared logo and "Back to top" files differ between apps, or when an app stops showing them.
// Run: node --test scripts/build-brand.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  ROOT, APPS, HUB, ICONS, LOCKUP, LOCKUP_ANIMATED, LOCKUP_LETTERS, BACK_TO_TOP_ICON, outOfDate, textFiles, markSvg,
  faviconSvg, redrawLockup, redrawAnimatedLockup, artModule, staticBackToTop, lockupAt,
} from './build-brand.mjs';
import { BANDS, COLORS, ORDER, SPRITES, fit, lockupBox, rectsOf } from './brand-pixels.mjs';

const read = (path) => readFileSync(join(ROOT, path), 'utf8');
const bytes = (path) => readFileSync(join(ROOT, path));
const BRAND = `${HUB}/public/brand`;
const size = (svg) => /^<svg[^>]* width="(\d+)" height="(\d+)"/.exec(svg).slice(1).map(Number);
// The arrowhead's rows, top first: [x, width]
const arrowRows = (s) => s.pix.map((row) => row.replace(/[^c]/g, '.')).filter((row) => row.includes('c'))
  .map((row) => [row.indexOf('c'), row.lastIndexOf('c') + 1 - row.indexOf('c')]);

test('every copy of the mark is up to date (node scripts/build-brand.mjs --apply rewrites them)', () => {
  assert.deepEqual(outOfDate(), []);
});

test('the master drawing: a U whose right arm climbs to an arrowhead half as tall again as one block', () => {
  const s = SPRITES.big;
  const arrow = arrowRows(s);
  assert.equal(arrow.length, 9); // 9 rows of 3 brand units: 27 units tall
  assert.equal(Math.max(...arrow.map(([, w]) => w)), 12); // 12 pixels of 3 units: 36 units wide, as before
  const block = s.pix.filter((row) => row.includes('s')).length; // the top block: the rising arm alone
  assert.equal(arrow.length / block, 1.5);
  // The U: two arms, the left one starting lower, and a floor joining them
  assert.match(s.pix[s.colourRows - 1], /^m{28}/);
  assert.equal(s.pix.findIndex((row) => /^[^.z]/.test(row)), s.colourRows - s.uRows);
});

test('in every drawing the arrow points up: rows centred on the arm, each wider than the one above, barbs on both sides', () => {
  for (const name of ORDER) {
    const s = SPRITES[name], arrow = arrowRows(s);
    const arm = s.pix.find((row) => row.includes('s')), armX = arm.indexOf('s'), armW = arm.lastIndexOf('s') + 1 - armX;
    arrow.forEach(([x, w], i) => {
      assert.equal(x + w / 2, armX + armW / 2, `${name}: arrow row ${i} is centred on the arm`);
      if (i) assert.ok(w >= arrow[i - 1][1], `${name}: arrow row ${i} is no narrower than the one above`);
    });
    const [wideX, wideW] = arrow[arrow.length - 1];
    assert.ok(wideX < armX && wideX + wideW > armX + armW, `${name}: the widest row sticks out on both sides`);
  }
  // At 16 px only the classic 1-3-5 reads as an arrow
  assert.deepEqual(arrowRows(SPRITES.s16).map(([, w]) => w), [1, 3, 5]);
});

test('six flat bands from the foot to the tip, and a hard shadow down and to the right, never beside the arrowhead', () => {
  assert.deepEqual(BANDS, ['m', 'o', 'v', 'b', 's', 'c']);
  for (const name of ORDER) {
    const s = SPRITES[name];
    // Read from the bottom up, the colours only ever climb the band order
    const firstBand = (row) => BANDS.indexOf([...row].find((ch) => BANDS.includes(ch)));
    const order = s.pix.slice(0, s.colourRows).reverse().map(firstBand);
    order.forEach((band, i) => { if (i) assert.ok(band >= order[i - 1], `${name}: bands climb`); });
    assert.equal(order[0], 0);
    assert.equal(order[order.length - 1], BANDS.length - 1);
    // The shadow: never beside the arrowhead, and only where the shape moved down and right would be
    s.pix.slice(0, s.headRows).forEach((row) => assert.ok(!row.includes('z'), `${name}: no shadow beside the arrowhead`));
    s.pix.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch === 'z') assert.ok(s.pix[y - s.shadow]?.[x - s.shadow] && s.pix[y - s.shadow][x - s.shadow] !== '.', `${name}: shadow at ${x},${y} has its shape`);
    }));
    assert.equal(new Set(rectsOf(s).map((r) => COLORS[r[4]])).size, 7);
  }
});

test('the mark file and the favicon are pixel art on whole pixels', () => {
  const mark = read(`${BRAND}/level-up-study-hub-mark-reverse.svg`);
  assert.equal(mark, markSvg());
  assert.match(mark, /shape-rendering="crispEdges"/);
  assert.deepEqual(size(mark), [SPRITES.big.w * 3, SPRITES.big.h * 3]);
  // The tab icon: the 16 px drawing, one pixel per pixel, on its dark square
  const favicon = faviconSvg();
  assert.match(favicon, /^<svg[^>]* viewBox="0 0 16 16" width="16" height="16" shape-rendering="crispEdges"><rect width="16" height="16" fill="#0b1220"\/>/);
  assert.match(favicon, new RegExp(`width="${SPRITES.s16.w}" height="${SPRITES.s16.h}" viewBox="0 0 ${SPRITES.s16.w} ${SPRITES.s16.h}"`));
  for (const app of APPS) assert.equal(read(`${app}/public/favicon.svg`), favicon, app);
});

test('the lockups: drawn for 28 px letters, the mark on the baseline, one of its pixels to a screen pixel', () => {
  const box = lockupBox(LOCKUP_LETTERS);
  for (const path of [LOCKUP, LOCKUP_ANIMATED]) {
    const svg = read(path);
    assert.deepEqual(size(svg), [box.width, box.height], path);
    assert.match(svg, new RegExp(`viewBox="${box.viewBox}"`), path);
    const [, w, vb] = /<svg x="[^"]+" y="[^"]+" width="([\d.]+)" height="[\d.]+" viewBox="0 0 (\d+) \d+" shape-rendering="crispEdges"/.exec(svg);
    const pxPerUnit = box.width / Number(box.viewBox.split(' ')[2]);
    assert.ok(Math.abs((Number(w) / Number(vb)) * pxPerUnit - box.k) < 1e-3, `${path}: whole pixels`);
    // The lettering is untouched
    assert.match(svg, /<path fill="url\(#lu-hr\)" d="M126 /, path);
  }
  assert.equal(box.name, 's32');
  assert.equal(box.k, 1);
});

test('the animated lockup lights the bands from the foot to the tip, flashes the arrowhead, then sweeps the lettering', () => {
  const svg = read(LOCKUP_ANIMATED);
  const groups = [...svg.matchAll(/<g class="lu-k lu-b(\d)">(<rect [^>]*\/>)+<\/g>/g)];
  assert.deepEqual(groups.map((m) => Number(m[1])), [0, 1, 2, 3, 4, 5]);
  groups.forEach((m, i) => assert.match(m[0], new RegExp(`fill="${COLORS[BANDS[i]]}"`)));
  assert.match(svg, /<path class="lu-tip" d="M[^"]+" fill="#ffffff" opacity="0"\/>/);
  assert.match(svg, /@keyframes lu-sweep/);
  assert.match(svg, /@keyframes lu-c5\{0%,20%\{opacity:\.22\}26%,to\{opacity:1\}\}/);
  assert.match(svg, /@media \(prefers-reduced-motion:reduce\)\{\.lu-band,\.lu-k,\.lu-tip\{animation:none\}\}/);
});

test('redrawing a lockup changes nothing the second time, and refuses a file without lettering', () => {
  const lockup = read(LOCKUP), animated = read(LOCKUP_ANIMATED);
  assert.equal(redrawLockup(lockup), lockup);
  assert.equal(redrawAnimatedLockup(animated), animated);
  assert.throws(() => redrawLockup('<svg/>'), /No lettering found/);
});

test('the share images get a lockup drawn for their own size, never a scaled copy', () => {
  for (const h of [42, 70]) {
    const svg = lockupAt(h), box = lockupBox(h);
    assert.deepEqual(size(svg), [box.width, box.height]);
    assert.equal(box.name, 'big'); // the master drawing, on whole pixels (x1 at 42, x2 at 70)
  }
  assert.match(read(`${HUB}/scripts/build-share-images.mjs`), /import \{ lockupAt \} from '..\/..\/scripts\/build-brand.mjs';/);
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
  // favicon.ico holds 16, 32 and 48 pixel pictures, each its own drawing
  const ico = bytes(`${HUB}/public/favicon.ico`);
  assert.equal(ico.readUInt16LE(4), 3);
  assert.deepEqual([0, 1, 2].map((i) => ico.readUInt8(6 + 16 * i)), [16, 32, 48]);
  assert.deepEqual([16, 32, 48].map((px) => fit(px, { fill: 0.88 }).name), ['s16', 's32', 'big']);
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
  for (const v of read(`${HUB}/public/site.webmanifest`).matchAll(/\.png\?v=(\d+)"/g)) versions.add(v[1]);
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

test('the React drawing is the same drawing, pixel for pixel, and knows what the script picks at each size', async () => {
  const art = artModule(read(LOCKUP));
  assert.equal(read(`${HUB}/src/components/levelUpArt.js`), art);
  const { MARK, SIZES } = await import(`data:text/javascript,${encodeURIComponent(art)}`);
  for (const name of ORDER) {
    const s = MARK.sprites[name], grid = Array.from({ length: s.h }, () => Array(s.w).fill('.'));
    for (const [x, y, w, h, ch] of s.rects) for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) grid[j][i] = ch;
    assert.deepEqual(grid.map((row) => row.join('')), SPRITES[name].pix, name);
  }
  for (const [px, name, k] of SIZES.mark) assert.deepEqual([name, k], [fit(px).name, fit(px).k]);
  for (const [h, name, k, w, boxH] of SIZES.lockup) {
    const b = lockupBox(h);
    assert.deepEqual([name, k, w, boxH], [b.name, b.k, b.width, b.height]);
  }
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
  // ... shown at the files' own size, so every pixel of the mark lands on a screen pixel
  const [w, h] = size(read(LOCKUP));
  const imgs = [...hub.matchAll(/<img src="\/brand\/level-up-study-hub-horizontal-reverse(?:-animated)?\.svg\?v=\d+" alt="" className="logo-lockup" width="(\d+)" height="(\d+)" \/>/g)];
  assert.equal(imgs.length, 2);
  for (const m of imgs) assert.deepEqual([Number(m[1]), Number(m[2])], [w, h]);
  assert.match(read(`${HUB}/src/styles/homepage.css`), new RegExp(`\\.logo-lockup \\{[^}]*height: ${h}px;`));
});

test("the hub's plain HTML pages get the logo link and the button too", () => {
  const script = read(`${BRAND}/back-to-top.js`);
  assert.equal(script, staticBackToTop(read(`${HUB}/src/components/BackToTop.css`)));
  // The same icon as the apps' button: the drawing LevelUpMark picks for its box, on whole pixels
  const icon = fit(BACK_TO_TOP_ICON);
  assert.match(script, new RegExp(`viewBox=\\\\"0 0 ${icon.sprite.w} ${icon.sprite.h}\\\\" width=\\\\"${icon.sprite.w * icon.k}\\\\"`));
  assert.match(read(`${HUB}/src/components/BackToTop.jsx`), new RegExp(`<LevelUpMark size=\\{${BACK_TO_TOP_ICON}\\} />`));
  assert.match(script, /\.back-to-top\[hidden\] \{ display: none; \}/); // or the style sheet's display would show it at the top
  assert.match(script, /prefers-reduced-motion: reduce/);
  const [w, h] = size(read(LOCKUP));
  for (const page of ['terms.html', 'privacy.html', 'holiday-pass.html']) {
    const html = read(`${HUB}/public/${page}`);
    assert.match(html, /<script src="\/brand\/back-to-top\.js\?v=\d+" defer><\/script>/, page);
    assert.match(html, new RegExp(`<a class="home-link" href="/" aria-label="Level Up Study Hub home"><img src="/brand/level-up-study-hub-horizontal-reverse\\.svg\\?v=\\d+" alt="" width="${w}" height="${h}" />`), page);
  }
});

test('the script owns only brand files', () => {
  const owned = Object.keys(textFiles());
  assert.ok(owned.every((path) => /\/public\/(brand\/|favicon\.svg$)|\/src\/components\/levelUpArt\.js$/.test(path)), owned.join('\n'));
});
