#!/usr/bin/env node
// One drawing of the Level Up Study Hub mark for every site.
//
// Why: the mark (the "U" whose right arm climbs to an arrowhead) is copied into three logo files,
// seven favicons, the app icons and the React component every app shows. Drawn by hand in each place,
// the copies drift apart. Here it is drawn once, and every copy is written from this file.
//
//   node scripts/build-brand.mjs                  what is out of date (changes nothing)
//   node scripts/build-brand.mjs --apply          rewrite the SVG files and each app's levelUpArt.js
//   node scripts/build-brand.mjs --apply --icons  also redraw favicon.ico and the PNG icons
//                                                 (needs Playwright's Chromium; cloud sessions have it)
//
// After the icons change, bump ?v= on the icon links in every index.html (icons are cached for a year).
// Share images are a separate script: aws-study-homepage/scripts/build-share-images.mjs.
// Test: node --test scripts/build-brand.test.mjs
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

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

// ---------- the drawing: a 96 x 96 grid, 6 units of margin, every corner on a multiple of 6 ----------
const INK = '#0b1220'; // the ground behind the mark on icons
const RUN = { id: 'lu-run', x1: 6, y1: 90, x2: 90, y2: 24, stops: [[0, '#8b5cf6'], [0.6, '#ec4899'], [1, '#3b82f6']] };
const BASE = 'M6 24H30V72H66V60H90V90H6Z'; // the L-shaped base of the U
// The right arm climbs in three steps. The top one is the arrowhead: a triangle in the same 24 x 18 cell
// the flat block had, so the outline of the mark and its margins stay as they were.
const STEPS = [
  { name: 'k0', fill: '#3b82f6', rect: [66, 42, 24, 18] },
  { name: 'k1', fill: '#38bdf8', rect: [66, 24, 24, 18] },
  { name: 'k2', fill: '#67e8f9', d: 'M66 24L78 6L90 24Z' },
];
const ARROWHEAD = STEPS[2].d;

const stop = ([offset, color]) => `<stop offset="${String(offset).replace(/^0\./, '.')}" stop-color="${color}"/>`;
const runGradient = `<linearGradient id="${RUN.id}" gradientUnits="userSpaceOnUse" x1="${RUN.x1}" y1="${RUN.y1}" x2="${RUN.x2}" y2="${RUN.y2}">${RUN.stops.map(stop).join('')}</linearGradient>`;
const stepSvg = (s) => (s.rect
  ? `<rect class="lu-k lu-${s.name}" x="${s.rect[0]}" y="${s.rect[1]}" width="${s.rect[2]}" height="${s.rect[3]}" fill="${s.fill}"/>`
  : `<path class="lu-k lu-${s.name}" d="${s.d}" fill="${s.fill}"/>`);
// The mark's shapes, without the gradient definition
export const markBody = `<path fill="url(#${RUN.id})" d="${BASE}"/>${STEPS.map(stepSvg).join('')}`;
// The white flash over the arrowhead in the animated logo
const flash = `<path class="lu-g2" d="${ARROWHEAD}" fill="#ffffff" opacity="0"/>`;
const rectPath = ([x, y, w, h]) => `M${x} ${y}H${x + w}V${y + h}H${x}Z`;

export const markSvg = () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="96" height="96" role="img" aria-label="Level Up Study Hub"><title>Level Up Study Hub</title><defs>${runGradient}</defs>${markBody}</svg>\n`;
export const faviconSvg = () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" fill="${INK}"/><defs>${runGradient}</defs>${markBody}</svg>\n`;

// The two lockups (mark + wordmark) keep their lettering, which only exists as outlines in these files;
// only the mark inside them is redrawn.
const MARK_IN_FILE = /<path fill="url\(#lu-run\)"[^>]*\/>(?:<(?:rect|path) class="lu-k [^>]*\/>)+/;
const FLASH_IN_FILE = /<(?:rect|path) class="lu-g2"[^>]*\/>/;
export const redrawLockup = (svg) => {
  if (!MARK_IN_FILE.test(svg)) throw new Error('No mark found in the lockup file');
  return svg.replace(MARK_IN_FILE, markBody).replace(FLASH_IN_FILE, flash);
};

// What the React component (LevelUpLogo.jsx, the same file in every app) draws from
const wordmarkOf = (lockup) => {
  const levelUp = /<path fill="url\(#lu-hr\)" d="([^"]+)"\/>/.exec(lockup);
  const studyHub = /<path fill="#f2f5f9" d="([^"]+)"\/>/.exec(lockup);
  const hr = /<linearGradient id="lu-hr"[^>]*x1="([\d.]+)"[^>]*x2="([\d.]+)"/.exec(lockup);
  if (!levelUp || !studyHub || !hr) throw new Error('No wordmark found in the lockup file');
  return { levelUp: levelUp[1], studyHub: studyHub[1], x1: Number(hr[1]), x2: Number(hr[2]) };
};
export const artModule = (lockup) => {
  const word = wordmarkOf(lockup);
  const mark = {
    ink: INK,
    gradient: { x1: RUN.x1, y1: RUN.y1, x2: RUN.x2, y2: RUN.y2, stops: RUN.stops },
    base: BASE,
    steps: STEPS.map((s) => ({ fill: s.fill, d: s.d || rectPath(s.rect) })),
  };
  const wordmark = {
    // Lettering box inside the lockup's 804 x 84 drawing (which starts at 6,6)
    viewBox: '126 6 684 84',
    gradient: { x1: word.x1, x2: word.x2, stops: [[0, '#8b5cf6'], [1, '#ec4899']] },
    levelUp: word.levelUp,
    studyHub: word.studyHub,
    ink: '#f2f5f9',
  };
  return `// Generated by scripts/build-brand.mjs. Do not edit: change the script, then run
//   node scripts/build-brand.mjs --apply
// The Level Up Study Hub logo as data, the same file in every app.
export const MARK = ${JSON.stringify(mark, null, 2)};

export const WORDMARK = ${JSON.stringify(wordmark, null, 2)};
`;
};

// "Back to top" for the hub's plain HTML pages (Terms, Privacy, the holiday pass), which have no React.
// The React apps use src/components/BackToTop.jsx; this is the same button (its style sheet is read from
// that component's BackToTop.css) with the plain essentials: show after scrolling, go up, mind reduced motion.
export const staticBackToTop = (css) => {
  // The style sheet shows the button as a grid, which would beat the hidden attribute: say it again, louder
  const style = `${css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').trim()} .back-to-top[hidden] { display: none; }`;
  const g = RUN;
  const icon = `<svg viewBox="6 6 84 84" width="26" height="26" aria-hidden="true" focusable="false"><defs><linearGradient id="lu-btt" gradientUnits="userSpaceOnUse" x1="${g.x1}" y1="${g.y1}" x2="${g.x2}" y2="${g.y2}">${g.stops.map(stop).join('')}</linearGradient></defs><path fill="url(#lu-btt)" d="${BASE}"/>${STEPS.map((s) => `<path fill="${s.fill}" d="${s.d || rectPath(s.rect)}"/>`).join('')}</svg>`;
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
const LOCKUP = `${BRAND_DIR}/level-up-study-hub-horizontal-reverse.svg`;
const LOCKUP_ANIMATED = `${BRAND_DIR}/level-up-study-hub-horizontal-reverse-animated.svg`;
export const ART_FILE = 'src/components/levelUpArt.js';
const BACK_TO_TOP_CSS = `${HUB}/src/components/BackToTop.css`;

// Every text file this script owns: { path: content }
export const textFiles = (read = (path) => readFileSync(join(ROOT, path), 'utf8')) => {
  const lockup = redrawLockup(read(LOCKUP));
  const files = {
    [`${BRAND_DIR}/level-up-study-hub-mark-reverse.svg`]: markSvg(),
    [LOCKUP]: lockup,
    [LOCKUP_ANIMATED]: redrawLockup(read(LOCKUP_ANIMATED)),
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

// ---------- icons: the mark on its ink ground, at the sizes and margins the sites already use ----------
// scale = pixels per grid unit; at = where the grid's corner lands. (The mark sits a little above centre.)
export const ICONS = [
  { file: 'apple-touch-icon.png', size: 180, scale: 7 / 6, at: [34, 27], apps: APPS },
  { file: 'icon-192.png', size: 192, scale: 4 / 3, at: [32, 24], apps: [HUB] },
  { file: 'icon-512.png', size: 512, scale: 3.5, at: [88, 67], apps: [HUB] },
  { file: 'icon-maskable-512.png', size: 512, scale: 19 / 6, at: [104, 85], apps: [HUB] },
];
const ICO_SIZES = [16, 32, 48]; // favicon.ico: the mark fills the square
const iconSvg = ({ size, scale, at }) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}"><rect width="${size}" height="${size}" fill="${INK}"/><g transform="translate(${at[0]} ${at[1]}) scale(${scale})"><defs>${runGradient}</defs>${markBody}</g></svg>`;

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
    await page.setContent(`<body style="margin:0">${iconSvg(icon)}</body>`);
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
  for (const size of ICO_SIZES) pngs.push({ size, png: await shoot({ size, scale: size / 96, at: [0, 0] }) });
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
