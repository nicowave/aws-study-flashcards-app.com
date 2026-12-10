import { AUTOMATIONS, INVESTIGATIONS } from '../data/gamepadStories';
import { MARK } from './levelUpArt';

// The problem cards of the home page's game controller (GamepadScene.jsx): a work problem on a small pixel-art plate,
// squashed by the skill key that fixes it, in a burst of the Level Up mark's colours. Plain functions, no React and
// no DOM: the attract mode (attract.js) plays them on the scene's canvas, and the quick game will reuse them.
//
// Each card is a story's own problem in short (`card` in data/gamepadStories.js), so pressing its key opens that very
// story in the side panel. Drawn with fillRect and fillText only: square corners like the mark, a hard violet shadow,
// no blur.

// The skill keys, clockwise round the diamond from the top: the order the cards take their turns
export const CARD_ORDER = ['ai', 'auto', 'data', 'modern'];
// A story's kind (GamepadStory.jsx KINDS) and the skill key that plays it (GamepadScene.jsx SKILL_KEYS)
export const CARD_KEYS = { ai: 'ai', chore: 'auto', modernize: 'modern', sql: 'data' };
const KIND_OF_KEY = Object.fromEntries(Object.entries(CARD_KEYS).map(([kind, key]) => [key, kind]));
export const KEY_NAMES = { ai: 'AI', auto: 'Automate', data: 'Data', modern: 'Modernize' };
// Each key's colour (its --key in GamepadScene.css) and the lighter tone its words take on the dark glass
export const KEY_TONES = {
  ai: { key: '#7c3aed', tone: '#c4b5fd' },
  auto: { key: '#db2777', tone: '#f9a8d4' },
  data: { key: '#06b6d4', tone: '#67e8f9' },
  modern: { key: '#fbbf24', tone: '#fcd34d' },
};
export const CARD_LABEL = 'PROBLEM';
export const VISITOR_PAYOFF = 'You squashed it!';
const VISITOR_TONE = '#4ade80';
export const DEMO_POINTS = 500; // the demo's points, as an arcade's demo scores them: never added to the visitor's XP

const PLATE = '#0a1020';
const SHADOW = MARK.colors.z;
const INK = '#f2f5f9';
export const BAND_COLOURS = MARK.bands.map((ch) => MARK.colors[ch]); // magenta to cyan, the mark's run of colour

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

// The stories a key plays, in file order
export const deckFor = (key) => (key === 'data' ? INVESTIGATIONS : AUTOMATIONS.filter((s) => s.kind === KIND_OF_KEY[key]));

// The nth card of the attract mode: each key in turn, and each key's stories in order
export const cardAt = (n) => {
  const key = CARD_ORDER[n % CARD_ORDER.length];
  const deck = deckFor(key);
  const item = deck[Math.floor(n / CARD_ORDER.length) % deck.length];
  return { n, key, kind: KIND_OF_KEY[key], item, text: item.card };
};

// What rises from a squashed card. The demo's names the key that fixed it (and, in a box wide enough for a second
// line, what that fixed: the story's `saved` or `found`); a visitor's own squash just cheers.
export const payoffOf = (card, { byVisitor = false, wide = false, points = DEMO_POINTS } = {}) => (byVisitor
  ? { text: VISITOR_PAYOFF, sub: null, colour: VISITOR_TONE }
  : {
    text: `Squashed with ${KEY_NAMES[card.key]} · +${points}`,
    sub: wide ? (card.item.saved ?? card.item.found ?? null) : null,
    colour: KEY_TONES[card.key].tone,
  });

// Where a card goes and how big it is, in CSS px. The slot is the room between the Pause / Mute row (top) and the
// controller's top edge (bottom). textW and labelW are the text's and the label's widths per px of font size.
// Two lines (PROBLEM over the problem) where they fit, one line with a colour bar at the left where only one does,
// and null where not even that fits (the scene then plays no attract mode). Edges on whole pixels.
export const cardLayout = ({ w, top, bottom, textW = 0, labelW = 0, centreX = w / 2, maxWidth = w - 16 }) => {
  const slotH = bottom - top;
  let textPx = clamp(Math.round(w / 28), 11, 20);
  const labelPx = Math.max(10, Math.round(0.6 * textPx));
  const padX = Math.round(0.75 * textPx);
  const padY = Math.round(0.4 * textPx);
  const gap = Math.round(0.25 * textPx);
  const twoH = 2 * padY + 1.15 * labelPx + gap + 1.2 * textPx;
  const oneH = 2 * padY + 1.2 * textPx;
  const form = slotH >= twoH + 4 ? 'two' : slotH >= oneH + 4 ? 'one' : null;
  if (!form || !(maxWidth > 0)) return null;
  const bar = form === 'one' ? 3 + Math.round(padX / 2) : 0;
  const room = maxWidth - 2 * padX - bar;
  // A text too wide for the box is set smaller (a backstop: every card fits the narrowest phone at 11 px)
  if (textW * textPx > room) textPx = Math.max(10, room / textW);
  const inner = Math.max(textW * textPx, form === 'two' ? labelW * labelPx : 0);
  const width = Math.round(Math.min(maxWidth, inner + 2 * padX + bar));
  const height = Math.round(form === 'two' ? twoH : oneH);
  const cy = top + slotH / 2;
  const x = Math.round(centreX - width / 2);
  const y = Math.round(cy - height / 2);
  return {
    form, x, y, width, height, cx: x + width / 2, cy: y + height / 2,
    textPx, labelPx, padX, padY, gap, bar,
    lift: Math.max(0, Math.floor(Math.min(12, (slotH - height) / 2))), // how far below its place a card starts
  };
};

// The card, at `alpha`, `offsetY` px below its place. ctx is set up for CSS px (scale dpr). Text is set at one size
// and scaled by the transform, as the scene sets all its text (fonts.label / fonts.text at basePx).
export const paintCard = (ctx, layout, card, { alpha = 1, offsetY = 0, dpr = 1, fonts, basePx }) => {
  if (!layout || alpha <= 0) return;
  const { form, x, width, height, textPx, labelPx, padY, gap, bar } = layout;
  const y = layout.y + Math.round(offsetY);
  const { key, tone } = KEY_TONES[card.key];
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = SHADOW; // a hard shadow, 3 px down and right, as the mark has
  ctx.fillRect(x + 3, y + height, width, 3);
  ctx.fillRect(x + width, y + 3, 3, height);
  ctx.globalAlpha = alpha * 0.94;
  ctx.fillStyle = PLATE;
  ctx.fillRect(x, y, width, height);
  ctx.globalAlpha = alpha * 0.9;
  ctx.fillStyle = key; // a one-pixel edge in the key's colour, square corners
  ctx.fillRect(x, y, width, 1);
  ctx.fillRect(x, y + height - 1, width, 1);
  ctx.fillRect(x, y + 1, 1, height - 2);
  ctx.fillRect(x + width - 1, y + 1, 1, height - 2);
  if (form === 'one') ctx.fillRect(x + 1, y + 1, 3, height - 2); // the colour bar that stands for PROBLEM
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const cx = x + bar / 2 + width / 2;
  const line = (text, font, px, colour, centreY) => {
    ctx.font = font;
    ctx.fillStyle = colour;
    const s = px / basePx;
    ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * cx, dpr * centreY);
    ctx.fillText(text, 0, 0);
  };
  ctx.globalAlpha = alpha;
  if (form === 'two') {
    line(CARD_LABEL, fonts.label, labelPx, tone, y + padY + (1.15 * labelPx) / 2);
    line(card.text, fonts.text, textPx, INK, y + padY + 1.15 * labelPx + gap + (1.2 * textPx) / 2);
  } else {
    line(card.text, fonts.text, textPx, INK, y + height / 2);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.globalAlpha = 1;
};

// A fixed seed per card, so the same card always bursts the same way
const seeded = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export const POOF_MS = 640;

// The poof: `count` pixel squares spaced evenly round the plate's edge, each flying out from the card's centre and
// a little up, coloured by where it starts across the plate (the mark's bands, magenta at the left to cyan at the
// right). Positions are fractions of the box (w x h), so a resize keeps the burst where it was.
export const poofSquares = (layout, { count = 16, seed = 0, w, h }) => {
  const rand = seeded(20261207 + seed);
  const { x, y, width, height } = layout;
  const hw = width / 2;
  const hh = height / 2;
  const cx = x + hw;
  const cy = y + hh;
  const perimeter = 2 * (width + height);
  const side = clamp(Math.round(0.4 * layout.textPx), 4, 8); // 4 px on the narrowest phones, 8 in a wide box
  const squares = [];
  for (let i = 0; i < count; i += 1) {
    // Walk the edge: top, right, bottom, left
    let d = ((i + 0.5) / count) * perimeter;
    let sx;
    let sy;
    if (d < width) { sx = x + d; sy = y; } else if ((d -= width) < height) { sx = x + width; sy = y + d; } else if ((d -= height) < width) { sx = x + width - d; sy = y + height; } else { d -= width; sx = x; sy = y + height - d; }
    sx += (rand() * 2 - 1) * 3;
    sy += (rand() * 2 - 1) * 3;
    const nx = (sx - cx) / hw;
    const ny = (sy - cy) / hh;
    const len = Math.hypot(nx, ny) || 1;
    const reach = (0.6 + rand() * 0.4) * height;
    const band = clamp(Math.floor(((sx - x) / width) * BAND_COLOURS.length), 0, BAND_COLOURS.length - 1);
    squares.push({
      x0: sx / w, y0: sy / h,
      dx: ((nx / len) * reach) / w, dy: ((ny / len) * reach - 0.25 * height) / h,
      side, colour: BAND_COLOURS[band],
    });
  }
  return squares;
};

// A square `ms` into the poof, in CSS px: it eases out to its end and only fades (never brighter), shrinking to 60%
export const squareAt = (sq, ms, { w, h }) => {
  const t = clamp(ms / POOF_MS, 0, 1);
  const e = 1 - (1 - t) ** 2;
  const side = Math.max(1, Math.round(sq.side * (1 - 0.4 * t)));
  return {
    x: Math.round((sq.x0 + sq.dx * e) * w - side / 2),
    y: Math.round((sq.y0 + sq.dy * e) * h - side / 2),
    side,
    alpha: t >= 1 ? 0 : 0.9 * (1 - t) ** 1.5,
    colour: sq.colour,
  };
};
