// The Level Up Study Hub mark is drawn once, as pixel art (scripts/brand-pixels.mjs), and copied to every site
// by scripts/build-brand.mjs. These tests fail when the drawing loses its shape, when a copy is out of date,
// when the shared logo and "Back to top" files differ between apps, or when an app stops showing them.
// Run: node --test scripts/build-brand.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { inflateSync } from 'node:zlib';
import {
  ROOT, APPS, HUB, ICONS, ICO_SIZES, LOCKUP, LOCKUP_ANIMATED, LOCKUP_LETTERS, BACK_TO_TOP_ICON, outOfDate, textFiles,
  markSvg, faviconSvg, redrawLockup, redrawAnimatedLockup, artModule, staticBackToTop, lockupAt,
} from './build-brand.mjs';
import { BANDS, COLORS, INK, ORDER, SPRITES, fit, iconLayout, lockupBox, rectsOf } from './brand-pixels.mjs';

const read = (path) => readFileSync(join(ROOT, path), 'utf8');
const bytes = (path) => readFileSync(join(ROOT, path));
const BRAND = `${HUB}/public/brand`;
const size = (svg) => /^<svg[^>]* width="(\d+)" height="(\d+)"/.exec(svg).slice(1).map(Number);
// A lockup file, read back: the outer box, the nested mark and its pixels, and the lettering's own baseline
// and capital height (from the outline of the L: "M126 <baseline>V<cap top>"). Nothing here asks
// brand-pixels.mjs, so a mistake there shows up as a mismatch.
const readLockup = (svg) => {
  const [, W, H] = /^<svg[^>]* viewBox="([^"]+)" width="(\d+)" height="(\d+)"/.exec(svg).slice(1, 4).reduce((a, v, i) => (i ? [...a, Number(v)] : [v.split(' ').map(Number)]), []);
  const view = /^<svg[^>]* viewBox="([^"]+)"/.exec(svg)[1].split(' ').map(Number);
  const m = /<svg x="([^"]+)" y="([^"]+)" width="([^"]+)" height="([^"]+)" viewBox="0 0 (\d+) (\d+)" shape-rendering="crispEdges"[^>]*>([\s\S]*?)<\/svg>/.exec(svg);
  const [x, y, w, h, sw, sh] = m.slice(1, 7).map(Number);
  const fills = Object.fromEntries(Object.entries(COLORS).map(([ch, hex]) => [hex, ch]));
  const rects = [...m[7].matchAll(/<rect x="(\d+)" y="(\d+)" width="(\d+)" height="(\d+)" fill="(#[0-9a-f]{6})"\/>/g)]
    .map((r) => [...r.slice(1, 5).map(Number), fills[r[5]]]);
  const [, baseline, capTop] = /<path fill="url\(#lu-hr\)" d="M126 ([\d.]+)V([\d.]+)/.exec(svg).map(Number);
  return { W, H, view, x, y, w, h, sw, sh, rects, unit: w / sw, pxPerUnit: W / view[2], baseline, capTop, mark: m[7] };
};
// Checks a lockup the way an eye would: the mark starts at the drawing's corner, each of its pixels is a whole
// number of screen pixels, its colour stands on the lettering's baseline, its U is about as tall as the capitals,
// and the arm's shadow is 30 units from the L
const assertLockup = (svg, label) => {
  const L = readLockup(svg);
  assert.deepEqual([L.x, L.y], L.view.slice(0, 2), `${label}: the mark starts at the corner of the drawing`);
  assert.ok(Number.isInteger(L.W) && Number.isInteger(L.H), `${label}: whole-pixel box`);
  const k = L.unit * L.pxPerUnit;
  assert.ok(Math.abs(k - Math.round(k)) < 1e-6 && Math.round(k) >= 1, `${label}: ${k} screen px per pixel`);
  assert.ok(Math.abs(L.unit * L.sh - L.h) < 1e-3, `${label}: square pixels`);
  const colour = L.rects.filter((r) => r[4] !== 'z');
  const foot = Math.max(...colour.map(([, y, , h]) => y + h));
  assert.ok(Math.abs(L.y + foot * L.unit - L.baseline) < 1e-3, `${label}: the colour stands on the baseline`);
  const leftArmTop = Math.min(...colour.filter(([x]) => x === 0).map(([, y]) => y));
  const uPx = (foot - leftArmTop) * Math.round(k), capPx = (L.baseline - L.capTop) * L.pxPerUnit;
  // The U comes in whole steps of the drawings, so "as tall" means within a fifth (at 70 px the closest is 44 for 37)
  assert.ok(Math.abs(uPx - capPx) <= Math.max(1.5, capPx / 5), `${label}: the U (${uPx} px) is about as tall as the capitals (${capPx.toFixed(1)} px)`);
  // The arm's shadow is the tall column right of the arm (the ledge under the arrowhead's wing reaches further)
  const shadowRight = Math.max(...L.rects.filter(([, , w, h, ch]) => ch === 'z' && h > w).map(([x, , w]) => x + w));
  assert.ok(Math.abs(126 - (L.x + shadowRight * L.unit) - 30) < 1e-3, `${label}: 30 units from the arm's shadow to the L`);
  return L;
};

// A PNG, decoded: the 8-bit RGB or RGBA pictures Chromium writes (no interlacing). Returns [r, g, b] at x, y.
const decodePng = (buf) => {
  assert.equal(buf.readUInt32BE(0), 0x89504e47, 'a PNG');
  let at = 8, width, height, type; const data = [];
  while (at < buf.length) {
    const len = buf.readUInt32BE(at), kind = buf.toString('latin1', at + 4, at + 8), body = buf.subarray(at + 8, at + 8 + len);
    if (kind === 'IHDR') { width = body.readUInt32BE(0); height = body.readUInt32BE(4); type = body[9]; assert.equal(body[8], 8); assert.equal(body[12], 0); }
    if (kind === 'IDAT') data.push(body);
    at += 12 + len;
  }
  const bpp = { 2: 3, 6: 4 }[type]; assert.ok(bpp, `PNG colour type ${type}`);
  const raw = inflateSync(Buffer.concat(data)), stride = width * bpp, out = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const f = raw[y * (stride + 1)], src = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? out[y * stride + i - bpp] : 0, b = y ? out[(y - 1) * stride + i] : 0, c = i >= bpp && y ? out[(y - 1) * stride + i - bpp] : 0;
      const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
      const pred = [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][f];
      out[y * stride + i] = (src[i] + pred) & 255;
    }
  }
  return { width, height, at: (x, y) => [...out.subarray(y * stride + x * bpp, y * stride + x * bpp + 3)] };
};
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
// Every pixel of an icon against the drawing: the ink ground, and the chosen drawing at its zoom and place
const assertIcon = (png, size, options, label) => {
  const img = decodePng(png), { sprite, k, x, y } = iconLayout(size, options);
  assert.deepEqual([img.width, img.height], [size, size], label);
  let wrong = 0, first;
  for (let py = 0; py < size; py++) for (let px = 0; px < size; px++) {
    const sx = Math.floor((px - x) / k), sy = Math.floor((py - y) / k);
    const ch = sx >= 0 && sy >= 0 && sx < sprite.w && sy < sprite.h ? sprite.pix[sy][sx] : '.';
    const want = rgb(ch === '.' ? INK : COLORS[ch]), got = img.at(px, py);
    if (got.some((v, i) => Math.abs(v - want[i]) > 2)) { wrong++; first ??= `${px},${py}: ${got} for ${want}`; }
  }
  assert.equal(wrong, 0, `${label}: ${wrong} pixels differ from the drawing (first at ${first}); redraw with --apply --icons`);
  return { sprite, k, x, y };
};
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
  for (const path of [LOCKUP, LOCKUP_ANIMATED]) {
    const L = assertLockup(read(path), path);
    assert.ok(Math.abs(L.pxPerUnit * 84 - LOCKUP_LETTERS) < 1e-6, `${path}: letters ${LOCKUP_LETTERS} px tall`);
    assert.equal(L.unit * L.pxPerUnit, 1, `${path}: one screen pixel per pixel at 28 px`);
    // The lettering is untouched
    assert.match(read(path), /<path fill="url\(#lu-hr\)" d="M126 /, path);
  }
});

test('the animated lockup lights the bands from the foot to the tip, flashes the arrowhead, then sweeps the lettering', () => {
  const svg = read(LOCKUP_ANIMATED);
  const groups = [...svg.matchAll(/<g class="lu-k lu-b(\d)">((?:<rect [^>]*\/>)+)<\/g>/g)];
  assert.deepEqual(groups.map((m) => Number(m[1])), [0, 1, 2, 3, 4, 5]);
  groups.forEach((m, i) => assert.match(m[0], new RegExp(`fill="${COLORS[BANDS[i]]}"`)));
  // Each band has its own keyframes, starting later the higher it is; .lu-k gives band 0 its run and every
  // other band is pointed at its own keyframes (or all six would light at once)
  assert.match(svg, /\.lu-k\{animation:lu-c0 4s linear 1 both\}/);
  const starts = BANDS.map((_, i) => {
    if (i) assert.ok(svg.includes(`.lu-b${i}{animation-name:lu-c${i}}`), `band ${i} uses its own keyframes`);
    const kf = new RegExp(`@keyframes lu-c${i}\\{0%(?:,(\\d+)%)?\\{opacity:\\.22\\}(\\d+)%,to\\{opacity:1\\}\\}`).exec(svg);
    assert.ok(kf, `keyframes lu-c${i}`);
    return Number(kf[1] || 0);
  });
  starts.forEach((t, i) => { if (i) assert.ok(t > starts[i - 1], 'each band lights after the one below it'); });
  // The flash covers exactly the arrowhead: the pixels of the top band
  const tip = /<path class="lu-tip" d="([^"]+)" fill="#ffffff" opacity="0"\/>/.exec(svg);
  assert.ok(tip, 'the flash');
  const flash = [...tip[1].matchAll(/M(\d+) (\d+)h(\d+)v(\d+)h-\d+z/g)].map((m) => m.slice(1).join(',')).sort();
  const arrowhead = [...groups[5][2].matchAll(/<rect x="(\d+)" y="(\d+)" width="(\d+)" height="(\d+)"/g)].map((m) => m.slice(1).join(',')).sort();
  assert.deepEqual(flash, arrowhead);
  assert.match(svg, /\.lu-tip\{animation:lu-f 4s ease-out 1 both\}/);
  assert.match(svg, /@keyframes lu-sweep/);
  assert.match(svg, /@media \(prefers-reduced-motion:reduce\)\{\.lu-band,\.lu-k,\.lu-tip\{animation:none\}\}/);
  assertLockup(svg, LOCKUP_ANIMATED);
});

test('redrawing a lockup changes nothing the second time, and refuses a file without lettering', () => {
  const lockup = read(LOCKUP), animated = read(LOCKUP_ANIMATED);
  assert.equal(redrawLockup(lockup), lockup);
  assert.equal(redrawAnimatedLockup(animated), animated);
  assert.throws(() => redrawLockup('<svg/>'), /No lettering found/);
});

test('the share images get a lockup drawn for their own size, never a scaled copy', () => {
  // build-share-images.mjs draws the brand line with lockupAt(), at 42 px (each site) and 70 px (the hub)
  const script = read(`${HUB}/scripts/build-share-images.mjs`);
  assert.match(script, /^import \{ lockupAt \} from '\.\.\/\.\.\/scripts\/build-brand\.mjs';$/m);
  assert.match(script, /^const lockup = \(h\) => lockupAt\(h\);$/m);
  assert.deepEqual([...script.matchAll(/\$\{lockup\((\d+)\)\}/g)].map((m) => Number(m[1])).sort(), [42, 70]);
  assert.doesNotMatch(script, /level-up-study-hub-horizontal-reverse\.svg/); // no copy of the 28 px file, scaled
  for (const h of [42, 70]) {
    const L = assertLockup(lockupAt(h), `lockupAt(${h})`);
    assert.ok(Math.abs(L.pxPerUnit * 84 - h) < 1e-6, `lockupAt(${h}): letters ${h} px tall`);
  }
});

test('every icon is the drawing, pixel for pixel, the same bytes in every app (redraw with --apply --icons)', () => {
  for (const app of APPS) {
    assert.ok(bytes(`${app}/public/favicon.ico`).equals(bytes(`${HUB}/public/favicon.ico`)), `${app}/public/favicon.ico`);
  }
  for (const icon of ICONS) {
    for (const app of icon.apps) {
      const path = `${app}/public/${icon.file}`;
      assert.ok(bytes(path).equals(bytes(`${HUB}/public/${icon.file}`)), path);
    }
    const path = `${HUB}/public/${icon.file}`;
    const { sprite, k, x, y } = assertIcon(bytes(path), icon.size, { fill: icon.fill, maskable: icon.maskable }, path);
    // Centred, inside its margin; the maskable one inside the circle Android never crops (40% of the side)
    assert.ok(Math.abs(icon.size - 2 * x - sprite.w * k) <= 1 && Math.abs(icon.size - 2 * y - sprite.h * k) <= 1, `${path}: centred`);
    if (icon.maskable) {
      const far = Math.max(...sprite.pix.flatMap((row, sy) => [...row].map((ch, sx) => (ch === '.' ? 0
        : Math.max(...[[0, 0], [1, 0], [0, 1], [1, 1]].map(([dx, dy]) => Math.hypot(x + (sx + dx) * k - icon.size / 2, y + (sy + dy) * k - icon.size / 2)))))));
      assert.ok(far <= 0.4 * icon.size, `${path}: ${far.toFixed(1)} px from the centre`);
    } else assert.ok(sprite.h * k <= icon.fill * icon.size, `${path}: inside its margin`);
  }
  // favicon.ico: a table of contents, then one PNG per size, each its own drawing
  const ico = bytes(`${HUB}/public/favicon.ico`);
  assert.equal(ico.readUInt16LE(4), ICO_SIZES.length);
  ICO_SIZES.forEach((size, i) => {
    const at = 6 + 16 * i;
    assert.equal(ico.readUInt8(at), size);
    const png = ico.subarray(ico.readUInt32LE(at + 12), ico.readUInt32LE(at + 12) + ico.readUInt32LE(at + 8));
    assertIcon(png, size, {}, `favicon.ico ${size} px`);
  });
  assert.deepEqual(ICO_SIZES.map((px) => iconLayout(px).sprite), [SPRITES.s16, SPRITES.s32, SPRITES.big]);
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
