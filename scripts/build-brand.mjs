#!/usr/bin/env node
// Every copy of the Level Up Study Hub mark, written from one drawing.
//
// Why: the mark (the "U" whose right arm climbs to an arrowhead) is copied into three logo files,
// seven favicons, the app icons and the React component every app shows. Drawn by hand in each place,
// the copies drift apart. It is drawn once, as pixel art, in scripts/brand-pixels.mjs, and every copy is
// written from there by this file.
//
//   node scripts/build-brand.mjs                  what is out of date (changes nothing)
//   node scripts/build-brand.mjs --apply          rewrite the SVG files and each app's levelUpArt.js
//   node scripts/build-brand.mjs --apply --icons  also redraw favicon.ico and the PNG icons
//                                                 (needs Playwright's Chromium; cloud sessions have it)
//
// After the icons change, bump ?v= on the icon links in every index.html (icons are cached for a year).
// Share images are a separate script: aws-study-homepage/scripts/build-share-images.mjs (it draws the lockup
// with lockupAt() from here).
// Test: node --test scripts/build-brand.test.mjs
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  BANDS, COLORS, INK, LETTERING, ORDER, SPRITES, bandGroups, fit, iconSvg, lockupBox, lockupSvg, markSvg as bigMarkSvg,
  rectsOf, spriteSvg, tipPath,
} from './brand-pixels.mjs';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const HUB = 'aws-study-homepage';
export const APPS = [
  HUB,
  'aws-cloud-practitioner-game',
  'aws-ai-study-game',
  'aws-saa-study-game',
  'aws-dva-study-game',
  'aws-coding-courses',
  'aws-dev-track',
];

// The lockup files are drawn for 28 px letters, the size the hub's header and footer show them at: there
// every pixel of the mark is one screen pixel (another size would smear it, so the pages show them at 28).
export const LOCKUP_LETTERS = 28;
// The mark on its own, 3 screen pixels per pixel (96 px wide)
export const markSvg = () => bigMarkSvg({ k: 3 });
// The tab icon: the 16 px drawing on its dark square (a 2x screen draws each pixel as 2 x 2)
export const faviconSvg = () => iconSvg(16);

// The lettering only exists as outlines, in the lockup files: from its gradient to the end of the file,
// minus the animated file's <style> (written again below)
const LETTERS_FROM = '<defs><linearGradient id="lu-hr"';
const STYLE = /<style>[\s\S]*?<\/style>/;
const lettersOf = (svg) => {
  const at = svg.indexOf(LETTERS_FROM), end = svg.lastIndexOf('</svg>');
  const letters = at < 0 ? '' : svg.slice(at, end).replace(STYLE, '');
  if (!/<path fill="url\(#lu-hr\)" d="/.test(letters)) throw new Error('No lettering found in the lockup file');
  return letters;
};
export const redrawLockup = (svg) => lockupSvg(LOCKUP_LETTERS, lettersOf(svg));

// The animated lockup (the hub's header) plays the level-up once: the bands light up from the foot to the tip,
// a flash goes over the arrowhead, then a sweep runs across "Study Hub" (kept from the file as it is).
const SWEEP = /\.lu-band\{[^}]*\}@keyframes lu-sweep\{(?:[^{}]*\{[^}]*\})*\}/;
const climb = () => '.lu-k{animation:lu-c0 4s linear 1 both}' + BANDS.map((_, i) => {
  const from = 4 * i, to = from + 6; // percent of the 4 s run
  return `${i ? `.lu-b${i}{animation-name:lu-c${i}}` : ''}@keyframes lu-c${i}{0%${from ? `,${from}%` : ''}{opacity:.22}${to}%,to{opacity:1}}`;
}).join('') + '.lu-tip{animation:lu-f 4s ease-out 1 both}@keyframes lu-f{0%,25%{opacity:0}29%{opacity:.75}42%,to{opacity:0}}';
export const redrawAnimatedLockup = (svg) => {
  const style = STYLE.exec(svg)?.[0] ?? '', sweep = SWEEP.exec(style)?.[0];
  if (!sweep) throw new Error('No sweep animation found in the animated lockup file');
  const css = `<style>${sweep}${climb()}@media (prefers-reduced-motion:reduce){.lu-band,.lu-k,.lu-tip{animation:none}}</style>`;
  return lockupSvg(LOCKUP_LETTERS, lettersOf(svg), {
    markInner: (s) => `${bandGroups(s)}<path class="lu-tip" d="${tipPath(s)}" fill="#ffffff" opacity="0"/>`,
    extra: css,
  });
};

// The lockup at another letter height (the share images): each size gets the drawing and zoom that suit it
export const lockupAt = (heightPx, file = LOCKUP) => lockupSvg(heightPx, lettersOf(readFileSync(join(ROOT, file), 'utf8')));

// What the React component (LevelUpLogo.jsx, the same file in every app) draws from. The component picks a
// drawing the way brand-pixels.mjs does; SIZES lists what this script picks, so LevelUpLogo.test.jsx can hold
// the two to the same answers.
const MARK_SIZES = [16, 26, 28, 32, 48, 56];
const LOCKUP_SIZES = [18, 20, 22, 24, 26, 28, 40];
const wordmarkOf = (lockup) => {
  const levelUp = /<path fill="url\(#lu-hr\)" d="([^"]+)"\/>/.exec(lockup);
  const studyHub = /<path fill="#f2f5f9" d="([^"]+)"\/>/.exec(lockup);
  const hr = /<linearGradient id="lu-hr"[^>]*x1="([\d.]+)"[^>]*x2="([\d.]+)"/.exec(lockup);
  if (!levelUp || !studyHub || !hr) throw new Error('No wordmark found in the lockup file');
  return { levelUp: levelUp[1], studyHub: studyHub[1], x1: Number(hr[1]), x2: Number(hr[2]) };
};
// JSON, with each innermost list (a rectangle, a size) on one line
const json = (value) => JSON.stringify(value, null, 2).replace(/\[\s+([^[\]{}]*?)\s+\]/g, (_, inner) => `[${inner.split(/,\s+/).join(', ')}]`);
export const artModule = (lockup) => {
  const word = wordmarkOf(lockup);
  const sprite = (name) => {
    const s = SPRITES[name];
    return { w: s.w, h: s.h, shadow: s.shadow, uRows: s.uRows, colourRows: s.colourRows, armRight: s.armRight, rects: rectsOf(s) };
  };
  const mark = { ink: INK, colors: COLORS, bands: BANDS, order: ORDER, sprites: Object.fromEntries(ORDER.map((n) => [n, sprite(n)])) };
  const wordmark = {
    // Lockup units: the lettering is 84 units tall (6 to 90), its capitals stand on the baseline
    lettering: LETTERING,
    gradient: { x1: word.x1, x2: word.x2, stops: [[0, '#8b5cf6'], [1, '#ec4899']] },
    levelUp: word.levelUp,
    studyHub: word.studyHub,
    ink: '#f2f5f9',
  };
  const sizes = {
    mark: MARK_SIZES.map((px) => { const f = fit(px); return [px, f.name, f.k]; }),
    lockup: LOCKUP_SIZES.map((h) => { const b = lockupBox(h); return [h, b.name, b.k, b.width, b.height]; }),
  };
  return `// Generated by scripts/build-brand.mjs. Do not edit: change the script, then run
//   node scripts/build-brand.mjs --apply
// The Level Up Study Hub logo as data, the same file in every app. The mark is pixel art, drawn three times
// (big, s32, s16): rects are [x, y, width, height, colour letter] in the drawing's own pixels, 'z' the shadow.
export const MARK = ${json(mark)};

export const WORDMARK = ${json(wordmark)};

// What scripts/brand-pixels.mjs picks: mark [box px, drawing, zoom], lockup [letter px, drawing, zoom, width, height]
export const SIZES = ${json(sizes)};
`;
};

// "Back to top" for the hub's plain HTML pages (Terms, Privacy, the holiday pass), which have no React.
// The React apps use src/components/BackToTop.jsx; this is the same button (its style sheet is read from
// that component's BackToTop.css) with the plain essentials: show after scrolling, go up, mind reduced motion.
export const BACK_TO_TOP_ICON = 28; // the box LevelUpMark gets in BackToTop.jsx
export const staticBackToTop = (css) => {
  // The style sheet shows the button as a grid, which would beat the hidden attribute: say it again, louder
  const style = `${css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').trim()} .back-to-top[hidden] { display: none; }`;
  const icon = spriteSvg(fit(BACK_TO_TOP_ICON), ' aria-hidden="true" focusable="false"');
  return `// Generated by scripts/build-brand.mjs. Do not edit: change the script, then run
//   node scripts/build-brand.mjs --apply
// "Back to top" for the plain HTML pages. Add to a page with:
//   <script src="/brand/back-to-top.js" defer></script>
(function () {
  var SHOW_AFTER = 400;
  var label = /^es/i.test(document.documentElement.lang || '') ? 'Volver arriba' : 'Back to top';
  var style = document.createElement('style');
  style.textContent = ${JSON.stringify(style)};
  document.head.appendChild(style);
  var button = document.createElement('button');
  button.type = 'button';
  button.className = 'back-to-top';
  button.title = label;
  button.setAttribute('aria-label', label);
  button.innerHTML = ${JSON.stringify(icon)};
  button.hidden = true;
  button.addEventListener('click', function () {
    var lessMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var first = document.querySelector('a[href], button:not(.back-to-top)');
    try { if (first) first.focus({ preventScroll: true }); } catch (e) { /* focus stays */ }
    try { window.scrollTo({ top: 0, left: 0, behavior: lessMotion ? 'instant' : 'smooth' }); } catch (e) { window.scrollTo(0, 0); }
  });
  document.body.appendChild(button);
  var look = function () { button.hidden = !(window.scrollY > SHOW_AFTER); };
  window.addEventListener('scroll', look, { passive: true });
  look();
})();
`;
};

const BRAND_DIR = `${HUB}/public/brand`;
export const LOCKUP = `${BRAND_DIR}/level-up-study-hub-horizontal-reverse.svg`;
export const LOCKUP_ANIMATED = `${BRAND_DIR}/level-up-study-hub-horizontal-reverse-animated.svg`;
export const ART_FILE = 'src/components/levelUpArt.js';
const BACK_TO_TOP_CSS = `${HUB}/src/components/BackToTop.css`;

// Every text file this script owns: { path: content }
export const textFiles = (read = (path) => readFileSync(join(ROOT, path), 'utf8')) => {
  const lockup = redrawLockup(read(LOCKUP));
  const files = {
    [`${BRAND_DIR}/level-up-study-hub-mark-reverse.svg`]: markSvg(),
    [LOCKUP]: lockup,
    [LOCKUP_ANIMATED]: redrawAnimatedLockup(read(LOCKUP_ANIMATED)),
    [`${BRAND_DIR}/back-to-top.js`]: staticBackToTop(read(BACK_TO_TOP_CSS)),
  };
  for (const app of APPS) {
    files[`${app}/public/favicon.svg`] = faviconSvg();
    files[`${app}/${ART_FILE}`] = artModule(lockup);
  }
  return files;
};

export const outOfDate = () => Object.entries(textFiles())
  .filter(([path, content]) => !existsSync(join(ROOT, path)) || readFileSync(join(ROOT, path), 'utf8') !== content)
  .map(([path]) => path);

// ---------- icons: the mark on its ink ground, on whole pixels ----------
// fill: how much of the square the mark may take (the home-screen icons keep a wide margin, as before; the
// maskable one keeps the whole drawing inside the circle Android never crops)
export const ICONS = [
  { file: 'apple-touch-icon.png', size: 180, fill: 0.65, apps: APPS },
  { file: 'icon-192.png', size: 192, fill: 0.62, apps: [HUB] },
  { file: 'icon-512.png', size: 512, fill: 0.62, apps: [HUB] },
  { file: 'icon-maskable-512.png', size: 512, maskable: true, apps: [HUB] },
];
export const ICO_SIZES = [16, 32, 48]; // favicon.ico: each size its own drawing
const iconFor = ({ size, fill, maskable }) => iconSvg(size, { fill, maskable });

// An .ico file is a small table of contents followed by one PNG per size
const ico = (pngs) => {
  const head = Buffer.alloc(6 + 16 * pngs.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(pngs.length, 4);
  let offset = head.length;
  pngs.forEach(({ size, png }, i) => {
    const at = 6 + 16 * i;
    head.writeUInt8(size, at);
    head.writeUInt8(size, at + 1);
    head.writeUInt16LE(1, at + 4);
    head.writeUInt16LE(32, at + 6);
    head.writeUInt32LE(png.length, at + 8);
    head.writeUInt32LE(offset, at + 12);
    offset += png.length;
  });
  return Buffer.concat([head, ...pngs.map((p) => p.png)]);
};

const drawIcons = async () => {
  let chromium;
  try {
    ({ chromium } = createRequire(import.meta.url)('playwright'));
  } catch {
    throw new Error('--icons needs Playwright (npm i -g playwright, or run it in a cloud session).');
  }
  const browser = await chromium.launch();
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  const shoot = async (icon) => {
    await page.setViewportSize({ width: icon.size, height: icon.size });
    await page.setContent(`<body style="margin:0">${iconFor(icon)}</body>`);
    return page.screenshot({ type: 'png', clip: { x: 0, y: 0, width: icon.size, height: icon.size } });
  };
  const written = [];
  const put = (path, bytes) => {
    mkdirSync(dirname(join(ROOT, path)), { recursive: true });
    writeFileSync(join(ROOT, path), bytes);
    written.push(path);
  };
  for (const icon of ICONS) {
    const png = await shoot(icon);
    for (const app of icon.apps) put(`${app}/public/${icon.file}`, png);
  }
  const pngs = [];
  for (const size of ICO_SIZES) pngs.push({ size, png: await shoot({ size }) });
  for (const app of APPS) put(`${app}/public/favicon.ico`, ico(pngs));
  await browser.close();
  return written;
};

const main = async () => {
  const args = new Set(process.argv.slice(2));
  const stale = outOfDate();
  if (!args.has('--apply')) {
    console.log(stale.length ? `Out of date (run with --apply):\n  ${stale.join('\n  ')}` : 'Every copy of the mark is up to date.');
    if (args.has('--icons')) console.log('Icons are only drawn with --apply --icons.');
    process.exitCode = stale.length ? 1 : 0;
    return;
  }
  const files = textFiles();
  for (const path of stale) {
    mkdirSync(dirname(join(ROOT, path)), { recursive: true });
    writeFileSync(join(ROOT, path), files[path]);
    console.log(`wrote ${path}`);
  }
  if (!stale.length) console.log('SVG files and levelUpArt.js: already up to date.');
  if (args.has('--icons')) {
    for (const path of await drawIcons()) console.log(`drew  ${path}`);
    console.log('Now bump ?v= on the icon links in every index.html and in site.webmanifest.');
  }
};

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((error) => { console.error(error.message); process.exitCode = 1; });
}
