// The Level Up Study Hub mark as pixel art: the owner's choice of 2026-11-30.
//
// A U whose right arm climbs in three equal blocks to a wide, stepped arrowhead (half as tall again as one
// block), coloured in six flat bands, magenta at the foot to a strong cyan at the tip, with a hard violet
// shadow one step down and right. Pixel art scaled by an odd factor smears, so the mark is drawn three times,
// each a grid of whole pixels, and every use picks a drawing and a whole-number zoom:
//   big - the master, 3 brand units per pixel, from 48 px up (icons, the large mark)
//   s32 - hand-hinted for 32 px icons and the 28 px header lockup
//   s16 - hand-hinted for 16 px (the browser tab): the classic 1-3-5 arrow
// This file only draws; scripts/build-brand.mjs writes the drawings into every app.
// Test: node --test scripts/build-brand.test.mjs

export const COLORS = { c: '#22d3ee', s: '#38bdf8', b: '#3b82f6', v: '#8b5cf6', o: '#c84fd8', m: '#ec4899', z: '#3b1d8f' };
export const INK = '#0b1220'; // the ground behind the mark on icons
// Bands from the foot up: the order the "level up" animations light them in
export const BANDS = ['m', 'o', 'v', 'b', 's', 'c'];

// arm/gap/over are widths (over: how far the arrowhead sticks out each side of the arm); block/stub/floor are
// heights. The left arm starts level with the top of the middle block.
const BODY = {
  big: { arm: 8, gap: 12, over: 2, block: 6, stub: 4, floor: 6, shadow: 2 },
  s32: { arm: 6, gap: 9, over: 2, block: 4, stub: 3, floor: 4, shadow: 1 },
  s16: { arm: 3, gap: 4, over: 1, block: 2, stub: 2, floor: 2, shadow: 1 },
};
// The arrowhead, top row first, as [width, rows]. In the master it is 12 x 9 pixels (36 x 27 brand units):
// as wide as before and half as tall again, a fine staircase that steps out every 1.5 rows. At 32 px the
// widest row is 2 pixels tall like the master's, so the barbs hold; at 16 px only 1-3-5 reads as an arrow.
const HEAD = {
  big: [[2, 1], [4, 2], [6, 1], [8, 2], [10, 1], [12, 2]],
  s32: [[2, 1], [4, 1], [6, 2], [8, 1], [10, 2]],
  s16: [[1, 1], [3, 1], [5, 1]],
};

// A grid is an array of strings, one character per pixel: a colour letter (see COLORS) or '.' for empty.
const draw = (body, head) => {
  const { arm, gap, over, block, stub, floor, shadow: s } = body;
  const width = 2 * arm + gap + over;
  const rL = arm + gap, rR = rL + arm, twice = rL + rR; // the rising arm is [rL, rR); twice its centre
  const line = (spans, ch) => { const r = Array(width).fill('.'); for (const [a, b] of spans) for (let x = a; x < b; x++) r[x] = ch; return r.join(''); };
  // The arrowhead is the cyan band; under it every band is one block tall (sky, blue, violet, orchid) and
  // magenta takes the rest, at the foot.
  const headRows = head.reduce((t, [, n]) => t + n, 0);
  const band = (j) => (j < 0 ? 'c' : 'sbvo'[Math.floor(j / block)] || 'm');
  const rows = [];
  const add = (n, spans) => { for (let i = 0; i < n; i++) rows.push(line(spans, band(rows.length - headRows))); };
  for (const [w, n] of head) for (let i = 0; i < n; i++) rows.push(line([[(twice - w) / 2, (twice + w) / 2]], 'c'));
  add(block, [[rL, rR]]);                     // the top block: the rising arm alone
  add(2 * block + stub, [[0, arm], [rL, rR]]); // both arms
  add(floor, [[0, rR]]);                      // the floor of the U
  // The shadow: the shape moved s down and right, only where it shows. Nothing beside the arrowhead (its
  // staircase would leave a dotted line down one side) and nothing under the left wing (a lone speck).
  const H = rows.length;
  const at = (x, y) => (y >= 0 && y < H && x >= 0 && x < width ? rows[y][x] : '.');
  const pix = [];
  for (let y = 0; y < H + s; y++) {
    let l = '';
    for (let x = 0; x < width + s; x++) {
      const ch = at(x, y);
      l += ch === '.' && at(x - s, y - s) !== '.' && y >= headRows && !(x < rL && y - s < headRows) ? 'z' : ch;
    }
    pix.push(l);
  }
  return {
    pix,                      // the whole drawing, shadow included ('z')
    w: width + s, h: H + s,   // its size in pixels
    shadow: s,
    uRows: 2 * block + stub + floor, // the U's height: what lines up with the lettering's capitals
    colourRows: H,                   // the coloured part, shadow excluded: its foot stands on the baseline
    armRight: rR, over,
    headRows,
  };
};
export const SPRITES = { big: draw(BODY.big, HEAD.big), s32: draw(BODY.s32, HEAD.s32), s16: draw(BODY.s16, HEAD.s16) };
export const ORDER = ['big', 's32', 's16']; // finest first

// Rectangles for a drawing, in its own pixels: runs per row, merged downward while identical.
// [x, y, w, h, colour letter]
export const rectsOf = (sprite) => {
  const out = []; let open = new Map();
  sprite.pix.forEach((row, y) => {
    const next = new Map();
    for (let x = 0; x < row.length;) {
      const ch = row[x];
      if (ch === '.') { x++; continue; }
      let e = x; while (e < row.length && row[e] === ch) e++;
      const key = `${x},${e},${ch}`, r = open.get(key);
      if (r) { r[3]++; next.set(key, r); } else { const nr = [x, y, e - x, 1, ch]; out.push(nr); next.set(key, nr); }
      x = e;
    }
    open = next;
  });
  return out;
};
const svgRects = (sprite) => rectsOf(sprite).map(([x, y, w, h, ch]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${COLORS[ch]}"/>`).join('');
// The same, with each colour band in its own group, so an animation can light them one by one (lu-b0 at the
// foot to lu-b5 at the tip) and flash the arrowhead (lu-tip). The shadow is not animated.
export const bandGroups = (sprite) => {
  const all = rectsOf(sprite), rect = ([x, y, w, h, ch]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${COLORS[ch]}"/>`;
  return all.filter((r) => r[4] === 'z').map(rect).join('')
    + BANDS.map((ch, i) => `<g class="lu-k lu-b${i}">${all.filter((r) => r[4] === ch).map(rect).join('')}</g>`).join('');
};
export const tipPath = (sprite) => rectsOf(sprite).filter((r) => r[4] === 'c').map(([x, y, w, h]) => `M${x} ${y}h${w}v${h}h${-w}z`).join('');

// The drawing and whole-number zoom for a box of `px` (`fill`: the share of the box the mark may take). Each
// drawing gets the largest zoom that fits, and among those within 12% of the biggest, the one with the least zoom
// (the finest drawing, the most detail) wins.
export const fit = (px, { fill = 1 } = {}) => {
  const fits = [];
  for (const name of ORDER) {
    const s = SPRITES[name], k = Math.floor((px * fill) / Math.max(s.w, s.h));
    if (k >= 1) fits.push({ name, sprite: s, k, size: Math.max(s.w, s.h) * k });
  }
  if (!fits.length) return { name: 's16', sprite: SPRITES.s16, k: 1 };
  const max = Math.max(...fits.map((f) => f.size));
  return fits.filter((f) => f.size >= 0.88 * max).sort((a, b) => a.k - b.k || b.size - a.size)[0];
};

// The large mark on its own: the master at k pixels per pixel
export const markSvg = ({ k = 4, title = 'Level Up Study Hub' } = {}) => {
  const s = SPRITES.big;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s.w} ${s.h}" width="${s.w * k}" height="${s.h * k}" shape-rendering="crispEdges" role="img" aria-label="${title}"><title>${title}</title>${svgRects(s)}</svg>\n`;
};

// The drawing alone, k screen pixels per pixel: for the "Back to top" icon of the plain pages
export const spriteSvg = ({ sprite, k }, attrs = '') => `<svg viewBox="0 0 ${sprite.w} ${sprite.h}" width="${sprite.w * k}" height="${sprite.h * k}" shape-rendering="crispEdges"${attrs}>${svgRects(sprite)}</svg>`;

// An icon: a dark square of px, the mark centred on whole pixels and `fill` of the square tall at most.
// { maskable: true } keeps the whole drawing inside the centre circle (40% radius) that Android never crops.
export const iconLayout = (px, { fill = 0.88, maskable = false } = {}) => {
  const big = SPRITES.big;
  const { sprite, k } = maskable ? { sprite: big, k: Math.max(1, Math.floor((0.8 * px) / Math.hypot(big.w, big.h))) } : fit(px, { fill });
  return { sprite, k, x: Math.round((px - sprite.w * k) / 2), y: Math.round((px - sprite.h * k) / 2) };
};
export const iconSvg = (px, options) => {
  const { sprite: s, k, x, y } = iconLayout(px, options);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${px} ${px}" width="${px}" height="${px}" shape-rendering="crispEdges"><rect width="${px}" height="${px}" fill="${INK}"/>`
    + `<svg x="${x}" y="${y}" width="${s.w * k}" height="${s.h * k}" viewBox="0 0 ${s.w} ${s.h}">${svgRects(s)}</svg></svg>\n`;
};

// ---------- the lockup: the mark + the lettering ----------
// Lockup units are the lettering's own (an 84-unit-tall drawing; 28 px tall letters = 84 units). The mark stands
// on the lettering's baseline, its U as tall as the capitals (in whole pixels), the arrow rising above the
// letters, with ARM_GAP units of clear space from the mark's shadow to the L.
const r4 = (x) => +x.toFixed(4);
export const LETTERING = { baseline: 70.11, capTop: 25.81, lLeft: 126, right: 810, top: 6, bottom: 90, armGap: 30 };
// The drawing and zoom whose U is closest to the capitals' height at a given letter height. A zoomed (chunkier)
// drawing must be clearly closer to win, and so must a coarser drawing: within half a pixel, the finer one stays.
export const lockupMark = (heightPx) => {
  const p = heightPx / 84, cap = (LETTERING.baseline - LETTERING.capTop) * p;
  let best = null;
  for (const name of ORDER) for (let k = 1; k <= 8; k++) {
    const s = SPRITES[name], d = Math.abs(s.uRows * k - cap) + 1.5 * (k - 1);
    if (!best || d < best.d - 0.5) best = { name, sprite: s, k, d };
  }
  return best;
};
// Where everything goes in a lockup for `heightPx`-tall letters, in lockup units: the mark's corner and the
// size of one of its pixels (u), and the whole drawing's box, cut to whole screen pixels so the mark stays crisp
export const lockupBox = (heightPx) => {
  const L = LETTERING, p = heightPx / 84;
  const { name, sprite: s, k } = lockupMark(heightPx), u = k / p;
  const top = L.baseline - s.colourRows * u;                 // the foot of the colour on the baseline
  const left = L.lLeft - L.armGap - (s.armRight + s.shadow) * u;
  const width = Math.ceil((L.right - left) * p), height = Math.ceil((L.bottom - top) * p);
  return { name, sprite: s, k, u, p, top, left, width, height, viewBox: [left, top, width / p, height / p].map(r4).join(' ') };
};
// The whole lockup as one SVG, drawn for `heightPx`-tall letters. `letters` is the lettering markup (the
// gradient defs and the two outline paths, in lockup units). `markInner` lets the animated file pass its own
// band groups; `extra` is appended last (the animation's styles).
export const lockupSvg = (heightPx, letters, { markInner, extra = '', title = 'Level Up Study Hub' } = {}) => {
  const b = lockupBox(heightPx), s = b.sprite;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${b.viewBox}" width="${b.width}" height="${b.height}" role="img" aria-label="${title}"><title>${title}</title>`
    + `<svg x="${r4(b.left)}" y="${r4(b.top)}" width="${r4(s.w * b.u)}" height="${r4(s.h * b.u)}" viewBox="0 0 ${s.w} ${s.h}" shape-rendering="crispEdges" overflow="visible">${markInner ? markInner(s) : svgRects(s)}</svg>`
    + letters + extra + '</svg>\n';
};
