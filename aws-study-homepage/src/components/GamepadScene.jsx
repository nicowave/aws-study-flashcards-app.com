import React, { useEffect, useId, useRef, useState } from 'react';
import { MARK } from './levelUpArt';
import { GamepadStory, LAST_STEP, announcementOf, useGamepadStory } from './GamepadStory';
import { createGamepadSound, readSoundOn, saveSoundOn } from './gamepadSound';
import { ATTRACT, createAttract } from './attract';
import { CARD_LABEL, POOF_MS, cardAt, cardLayout, paintCard, payoffOf, poofSquares, squareAt } from './problemCards';
import { goToRows } from '../data/goTo';
import './GamepadScene.css';

// The home page's Level Up band (LevelUpBand.jsx): an original modern game controller in the Level Up colours,
// with code, 0s and 1s, SQL and "level up" messages rising from it into a soft light. In a wide box the messages
// also tell what studying here leads to: work done, problems solved. Its skill keys are real buttons that play a
// short level-up story in a panel (AI a problem AI solves, Automate a chore, Modernize an old way of working, Data a
// data investigation, RUN any of them: GamepadStory.jsx, stories in data/gamepadStories.js), its mission screen
// says what a key does and counts the XP earned, its PAUSE key pauses the scene, and its d-pad steers it.
//
// Until the visitor's first press it plays itself, like an arcade cabinet's attract mode (attract.js, cards in
// problemCards.js): a work problem appears on a small card above the controller, a dashed ring lands on the skill key
// that fixes it, the key goes down on its own (silently), and the card goes poof in the mark's colours; its payoff
// rises into the light. The glass says DEMO. A mouse over the controller, or the keyboard's focus in it, holds the
// next demo press. The visitor's own press of that key (or RUN) squashes the card and opens that card's story; any
// press or use of the d-pad ends the attract mode for the page view, and the usual messages come back.
//
// Secondary to the headline, and gentle by design:
// - Drawn on a canvas plus a small inline SVG, never an image, so the h1 stays the Largest Contentful Paint.
// - The box has a fixed aspect ratio, so nothing around it moves while it draws or resizes. A story's panel opens
//   docked to a wide box's right edge (from 1280 px) and under the box below that, at its full height from the
//   press (GamepadStory.jsx), so the page moves at most once, at the visitor's own press; under the box, the page
//   scrolls the panel into view.
// - "calm" (the default): fewer, slower, smaller and dimmer particles, and a softer light, than "lively".
// - WCAG 2.2.2: a visible button that says what it will do, "Pause animation" or "Play animation", with a
//   matching icon (the state is in the words, not only in a colour; the name always equals the text).
// - Sound (gamepadSound.js): a blip for each key, a swoosh for the d-pad, a short jingle at a story's end. Sound starts
//   only from a visitor's press; "Mute sounds" beside the pause button turns it off, remembered per browser.
// - WCAG 2.3.1: nothing flashes. The light only "breathes" over about 16 s; a demo press puts one key down for 220 ms
//   once every 8 s, only in the attract mode; a card's burst is a few small squares that only fade.
// - prefers-reduced-motion: one still picture, no loop, no Pause button (Mute stays: sound is not motion); it follows
//   the setting if it changes.
// - Light on the processor: it moves every frame but draws at most 30 times a second, and only the texts: the light
//   and its rays are painted once per size on a canvas of their own under the texts, and its slow "breathing" is a
//   scale set on that canvas with each drawing (the compositor moves it; nothing is repainted). So the light's cost
//   no longer grows with the box; the texts' canvas still does, within a pixel budget (MAX_PIXELS). Each text is
//   measured once; no blurred shadows. Whatever a frame changes on the page (that scale, the float, the demo's ring
//   and press) comes after its last text: a canvas text after a page change makes the browser work out the page's
//   styles there and then, and again before painting.
// - The card is drawn last, then the messages under it, and code (and a burst's squares) passing behind either fades as
//   much as it can be read (a message by its size and how far it has faded in), smoothly by distance, so nothing
//   crosses readable letters (in the still picture too). One readable text at a time while a card is on show.
// - Code never jumbles with code: each new line (and each 0 or 1) takes the clearest of a few paths (lanes), and a line
//   that still crosses one already there fades the same way, the older one staying; a 0 or 1 gives way to any code it
//   crosses. Every line heads for the same light, so in a phone's narrow box they crossed several times a second.
// - Starts only when a fifth of the box is on screen, and stops while less is or the tab is hidden; devicePixelRatio
//   capped at 2 and followed when it changes (a window moved to another screen); every listener, observer and frame
//   is removed on unmount.
// - jsdom (tests) has no canvas: getContext answers null and the scene shows the gamepad only.

const MESSAGES = ['Level Unlocked!', 'Level Up', '+1000 Points', 'Automate redundant process COMPLETE!', 'You just got Promoted!', 'GENIUS Mode Unlocked!', 'Bug squashed!', 'Deploy successful'];
// A wide box has room for longer lines: what studying here is for, the work it levels up. Data analysis and
// modern answers to old problems, for companies and international organizations. Written as game achievements
// ("... DONE!"), never as a named customer's result. Between them, the short messages above, in their order.
const RESULTS = [
  'GDP analysis of 7 developing countries... DONE!',
  'Monthly report: 6 hours to 6 minutes... AUTOMATED!',
  'Paper forms to an online app... SHIPPED!',
  'Supply chain forecast for 40 warehouses... DONE!',
  'Drought risk map for 12 regions... DONE!',
  'Fraud alerts in real time... LIVE!',
  'Census data for 3 million homes... CLEANED!',
  'Legacy database to the cloud... MIGRATED!',
  'Vaccine delivery routes in 5 countries... MAPPED!',
  'Energy use down 18% in 30 buildings... DONE!',
  'Hospital wait times dashboard... LIVE!',
  'Data Analyst to Cloud Engineer... LEVEL UP!',
];
// And the courses behind them: the Courses section's go-to rows (data/goTo.js), each an achievement over the course
// that teaches it ("Python for AWS", or "Data Analytics Basics · coming soon"), in the same words, so a screen reader
// finds them there (the canvas is hidden from it). One after every second result.
export const COURSE_CALLS = goToRows().map((r) => ({
  text: `Team go-to: ${r.task[0].toLowerCase()}${r.task.slice(1)}!`,
  sub: r.live ? r.title : `${r.title} · coming soon`,
}));
export const WIDE_MESSAGES = RESULTS.flatMap((line, i) => [
  line, MESSAGES[i % MESSAGES.length],
  ...(i % 2 && COURSE_CALLS.length ? [COURSE_CALLS[((i - 1) / 2) % COURSE_CALLS.length]] : []),
]);
const WIDE_PX = 640; // from this box width, the longer lines join in
const CODE = ['SELECT * FROM skills', 'WHERE level > 1', 'INSERT INTO resume', 'UPDATE career SET level = level + 1', 'JOIN certifications', 'ORDER BY xp DESC', 'COMMIT;', 'GROUP BY domain', 'aws s3 sync', 'git push', 'npm run build', 'if (ready) deploy()', 'chmod +x', '200 OK'];
const COLOURS = ['#fde047', '#67e8f9', '#f472b6', '#a78bfa', '#4ade80', '#f2f5f9'];
const MSG_HOLD = 0.14; // the share of a message's life it spends still above the pad (about 1.3 s)
const PAYOFF_HOLD = 0.3; // a squashed card's payoff holds still where the card was for about 1.2 s
const LEAVE_MS = 160; // a demo payoff still rising when the visitor takes over fades this fast
const DEMO_KEYS = ['ai', 'modern', 'auto', 'data']; // the only keys the attract mode presses

// calm: a third fewer bits, messages half as often, everything a little smaller and dimmer.
// light: how bright the white-cyan core of the light is. In calm mode it stays below the headline and the buttons,
// so the eye goes to the words first.
const MODES = {
  // float: the controller's idle float, [degrees across, degrees round, cqi up and down]
  calm: { bitEvery: 260, msgEvery: 3200, size: 0.82, dim: 0.6, light: 0.55, msgs: 3, bits: 26, float: [2, 3.5, 0.6] },
  lively: { bitEvery: 150, msgEvery: 1700, size: 1, dim: 1, light: 1, msgs: 6, bits: 46, float: [4.5, 8, 1.4] },
};

// Messages in the site's own sans serif, bold: the pixel lettering of the first version was hard to read
const MSG_FONT = '"IBM Plex Sans", system-ui, sans-serif';
const CODE_FONT = '"IBM Plex Mono", ui-monospace, monospace';
// Text is set at one size and scaled to each part's size, so the font is parsed once, not once per text per frame
const BASE_PX = 32;
const FONTS = { msg: `700 ${BASE_PX}px ${MSG_FONT}`, code: `500 ${BASE_PX}px ${CODE_FONT}`, bit: `500 ${BASE_PX}px ${CODE_FONT}` };
const CARD_FONTS = { text: `700 ${BASE_PX}px ${MSG_FONT}`, label: `600 ${BASE_PX}px ${CODE_FONT}` };
const DRAW_EVERY = 1000 / 30 - 1; // ms: at most 30 drawings a second, whatever the screen's refresh rate
const LIGHT_PAD = 0.05; // the light's own canvas is this much larger on every side, so its "breathing" never shows an edge
const LIGHT_DPR = 1; // the light is a soft gradient: one canvas pixel per CSS pixel is plenty, and a quarter of the memory at 2x
const MAX_PIXELS = 4.4e6; // the most canvas pixels the texts get: a 1920 x 560 band at 2x (the 14 and 16 inch laptops' widths too)
const ON_SCREEN = 0.2; // the share of the box that must be on screen for it to animate
const VEIL_FROM = 0.15; // code behind a message starts to fade once the message is this share of its full size...
const VEIL_FULL = 0.35; // ...and fades all the way from this share (where its letters are about 10 px)
const VEILED = 0.12; // how faint code gets behind a readable message
// Code crossing code fades too (draw): once the first line's letters are this many pixels tall...
const CODE_VEIL_FROM_PX = 3;
const CODE_VEIL_FULL_PX = 5; // ...all the way from this size; smaller, a line is texture, not words
const CODE_FALLOFF = 1.5; // over how many of the first line's letter heights the newcomer fades (gently, never a jump)
// A line hides a newcomer fully once it is this share of its full brightness (it hides less while fainter), so of two
// lines that cross, the fainter is never more than about a quarter of full brightness, even where a third line has
// dimmed the first
const CODE_SEEN = 0.25;
// Lanes (spawn): a new line of code, or a 0 or 1, tries this many paths and takes the one that stays clearest of the
// code already rising, judged where each will be over the next few seconds (ms ahead); this gap (px) is clear enough
const LANE_TRIES = 6;
const LANE_GAP = 6;
const LOOK_AHEAD = [0, 300, 600, 1000, 1500, 2200, 3000, 4000];
// Lanes judge a letter of code as this share of its size wide, the width of a letter in IBM Plex Mono and the usual
// monospace fallbacks (0.55 to 0.6), not measured: so the lane taken never depends on which font has loaded
const MONO_EM = 0.6;
const REDUCE = '(prefers-reduced-motion: reduce)';

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)); // 0 to 1, gently at both ends

// A fixed seed, so the still picture (and the first frame) is the same on every visit
const seeded = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const reducedNow = () => typeof window !== 'undefined' && Boolean(window.matchMedia?.(REDUCE).matches);

// Follows the visitor's motion setting, also when it changes while the page is open
const useReducedMotion = () => {
  const [reduced, setReduced] = useState(reducedNow);
  useEffect(() => {
    const mq = window.matchMedia?.(REDUCE);
    if (!mq?.addEventListener) return undefined;
    const onChange = () => setReduced(Boolean(mq.matches));
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return reduced;
};

// The canvas side, outside React: it runs every frame and touches no state.
// Positions are kept as fractions of the box, so a resize only rescales them.
export function createScene({ box, canvas, light, pad, mode = 'calm', still = false, paused = false, attract = false, onAttract }) {
  let ctx = null;
  try {
    ctx = canvas?.getContext ? canvas.getContext('2d') : null;
  } catch {
    ctx = null;
  }
  if (!ctx) {
    onAttract?.(false);
    return { setPaused() {}, destroy() {}, endAttract() { return null; } };
  }

  const m = MODES[mode] || MODES.calm;
  const rand = seeded(20261130);
  const canLoop = typeof window.requestAnimationFrame === 'function';
  // The attract mode's director (attract.js): only where the scene moves. It is dormant while the box has no room for a
  // card (slotTop..slotBottom, between the Pause / Mute row and the controller's top edge)
  const director = attract && canLoop && !still ? createAttract() : null;
  const controls = box.querySelector('.gamepad-scene-controls');
  let room = false;
  let slotTop = 0;
  let slotBottom = 0;
  let shown = null; // what onAttract was last told
  let hoverHold = false; // a mouse or a pen over the controller...
  let focusHold = false; // ...or the keyboard's focus in it: no demo press starts (attract.js)
  let w = 0;
  let h = 0;
  let dpr = 1;
  let wide = 1; // how much wider than 4:3 the box is (1 to 2): a wide box fans the code out further and gets more of it
  let more = 1; // how much more code a wide box gets: half as much again at most, as each text costs a little to draw
  let padTop = 0.6; // where code leaves the pad: just under its top edge, so it rises from behind it
  let padEdge = 0.56; // the pad's top edge: messages start just above it, whole and readable
  let parts = [];
  let last = 0;
  let drawnAt = -1e9;
  // { canvas, ctx, own } holding the light: `light` (a canvas under this one, own: true) when the page gives one,
  // else a hidden canvas copied in each frame; false where none can be made (then it is drawn each time)
  let lightLayer = null;
  let sinceBit = 0;
  let sinceMsg = m.msgEvery * 0.7;
  let nextMsg = 0;
  let onScreen = true;
  let hidden = typeof document !== 'undefined' && document.hidden;
  let frame = 0;
  let alive = true;
  // The controller floats while the scene moves, on the scene's own clock (it stops where it is when the scene does,
  // and goes on from there), written with each drawing: at most 30 times a second
  const floater = pad?.querySelector?.('.gamepad-float') ?? null;
  let floatT = 0;
  const drawFloat = () => {
    if (!floater) return;
    const [across, round, up] = m.float;
    const s = (floatT / 1000) * 2 * Math.PI;
    floater.style.transform = `translate3d(0, ${(Math.sin(s / 6) * up).toFixed(3)}cqi, 0) `
      + `rotateX(${(Math.sin(s / 9 + 1) * across).toFixed(2)}deg) rotateY(${(Math.sin(s / 7) * round).toFixed(2)}deg)`;
  };

  const animating = () => alive && canLoop && !still && !paused && onScreen && !hidden;

  const measure = () => {
    const b = box.getBoundingClientRect();
    w = b.width;
    h = b.height;
    wide = h ? clamp(w / (h * (4 / 3)), 1, 2) : 1;
    more = 1 + (wide - 1) * 0.5;
    const p = pad?.getBoundingClientRect();
    if (p && h) {
      padEdge = (p.top - b.top) / h;
      padTop = (p.top - b.top + p.height * 0.08) / h;
    }
    // At most 2x, and at most MAX_PIXELS in all: a full-width box on a large sharp screen gets a little less than 2x
    dpr = Math.min(window.devicePixelRatio || 1, 2, w * h ? Math.sqrt(MAX_PIXELS / (w * h)) : 2);
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    paintLightLayer();
    measureSlot();
  };

  // The card's slot: from 6 px under the Pause / Mute row to the controller's top edge (the pad's box starts on the
  // transparent space above its body). No room for even a one-line card (a box under about 248 px wide): today's scene.
  // A scene with no attract mode (reduced motion switched on, or after a press) still says so once: a glass left on
  // DEMO by the scene before it goes back to READY
  const measureSlot = () => {
    if (!director) {
      tell();
      return;
    }
    const b = box.getBoundingClientRect();
    const c = controls?.getBoundingClientRect();
    slotTop = c ? c.bottom - b.top + 6 : 0;
    slotBottom = padEdge * h;
    const before = room;
    room = cardLayout({ w, top: slotTop, bottom: slotBottom }) !== null;
    if (!director.done && before !== room) {
      if (room) {
        parts = parts.filter((q) => q.kind !== 'msg' || q.payoff); // the card is back: the ambient messages make way
      } else {
        applyDemo(null); // the card and its ring go; the director waits, and the messages come back
        sinceMsg = m.msgEvery * 0.7;
      }
    }
    tell();
  };

  // A card is on show: the director runs and the box has room
  const showing = () => Boolean(director && !director.done && room);
  const tell = () => {
    const now = showing();
    if (now !== shown) {
      shown = now;
      onAttract?.(now);
    }
  };

  // The demo ring and press, on the real skill keys (data-demo, GamepadScene.css). Set or removed only where it differs,
  // so it mends itself after anything else touched the key; null takes it off every key
  const demoKeys = new Map();
  const demoKey = (key) => {
    let el = demoKeys.get(key);
    if (!el?.isConnected) {
      el = box.querySelector(`.gamepad-btn--skill[data-key="${key}"]`);
      demoKeys.set(key, el);
    }
    return el;
  };
  const applyDemo = (want) => {
    for (const key of DEMO_KEYS) {
      const el = demoKey(key);
      if (!el) continue;
      const next = want && want.key === key ? want.demo : null;
      if (el.getAttribute('data-demo') !== next) {
        if (next) el.setAttribute('data-demo', next);
        else el.removeAttribute('data-demo');
      }
    }
  };

  // A card's place and size, from the widths of its words (each measured once in its font, again when fonts arrive)
  const widths = new Map();
  const widthOf = (text, font) => {
    const id = `${font}|${text}`;
    let v = widths.get(id);
    if (v == null) {
      ctx.font = font;
      v = ctx.measureText(text).width / BASE_PX;
      widths.set(id, v);
    }
    return v;
  };
  const layoutFor = (card) => (room
    ? cardLayout({ w, top: slotTop, bottom: slotBottom, textW: widthOf(card.text, CARD_FONTS.text), labelW: widthOf(CARD_LABEL, CARD_FONTS.label) })
    : null);

  // Where a card stands now: one still rising into place is lower than its settled place (draw), so a press during its
  // entry bursts it, or leaves its payoff, where it was drawn
  const placedFor = (card) => {
    const layout = layoutFor(card);
    const off = layout ? Math.round(director.now().offset * layout.lift) : 0;
    return off ? { ...layout, y: layout.y + off, cy: layout.cy + off } : layout;
  };

  // The card bursts into pixel squares in the mark's colours (problemCards.js), kept as fractions of the box
  const spawnPoof = (n) => {
    const layout = placedFor(cardAt(n));
    if (!layout) return;
    const count = mode === 'lively' ? 24 : 16;
    parts.push({ kind: 'poof', p: 0, life: POOF_MS, squares: poofSquares(layout, { count, seed: n, w, h }) });
  };

  // What a squashed card leaves: a message that holds where the card was, then rises into the light like the others.
  // Never counted in nextMsg, so the ambient messages come back in their order.
  const spawnPayoff = (card, byVisitor) => {
    const layout = placedFor(card);
    const { text, sub, colour } = payoffOf(card, { byVisitor, wide: w >= WIDE_PX });
    parts.push({
      kind: 'msg', text, sub, colour, p: 0, payoff: true, demo: !byVisitor,
      x0: 0.5, rise: 0, x1: 0.5 + (rand() * 2 - 1) * 0.03, y1: 0.17 + rand() * 0.03, sway: 0, phase: 0,
      y0: layout ? layout.cy / h : null, cardPx: layout?.textPx ?? 0, hold: PAYOFF_HOLD, life: ATTRACT.payoffMs,
    });
  };

  const spawn = (kind, p = 0) => {
    let text;
    let sub = null;
    let colour;
    if (kind === 'msg') {
      const pool = w >= WIDE_PX ? WIDE_MESSAGES : MESSAGES;
      const next = pool[nextMsg % pool.length];
      // A line, or a course call: a line over the course's name (drawn like a payoff's second line)
      // (a string has a sub method of its own, String.prototype.sub: only an object's sub is a second line)
      ({ text, sub = null } = typeof next === 'string' ? { text: next } : next);
      colour = COLOURS[nextMsg % COLOURS.length];
      nextMsg += 1;
    } else if (kind === 'code') {
      text = CODE[Math.floor(rand() * CODE.length)];
      colour = '#a3b1c6';
    } else {
      text = (rand() < 0.5 ? '0' : '1') + (rand() < 0.4 ? (rand() < 0.5 ? '0' : '1') : '');
      colour = rand() < 0.5 ? '#38bdf8' : '#8b5cf6';
    }
    const path = () => ({
      // Messages leave from above the pad; code and bits fan out wider in a wide box
      x0: 0.5 + (rand() * 2 - 1) * (kind === 'msg' ? 0.24 / wide : 0.24 * (1 + (wide - 1) * 0.5)), rise: rand() * 0.04,
      x1: 0.5 + (rand() * 2 - 1) * 0.03, y1: 0.17 + rand() * 0.03,
      sway: (rand() * 2 - 1) * 0.06, phase: rand() * 6.28,
      life: kind === 'msg' ? 9000 : 6500 + rand() * 3500,
    });
    let part = { kind, text, sub, colour, p, ...path() };
    if (kind !== 'msg') {
      // Lanes: of a few paths, the one that keeps clearest of the code already rising, so a new line does not appear
      // on top of one (a newcomer crossing a line still fades in draw, for what no lane avoids). Every path is drawn
      // first, whichever is taken, so the seeded rand gives the same picture on every visit
      const tries = Array.from({ length: LANE_TRIES - 1 }, () => path());
      const unit = unitNow();
      const rising = codeAhead(unit);
      let best = clearance(ahead(part, unit), rising);
      for (const other of tries) {
        if (best >= LANE_GAP) break;
        const next = { ...part, ...other };
        const gap = clearance(ahead(next, unit), rising, best);
        if (gap > best) {
          best = gap;
          part = next;
        }
      }
    }
    parts.push(part);
  };

  // A part's place at p (0 to 1 of its life), in box pixels, before it is kept inside the box. A message first holds
  // above the pad (a payoff where its card was), whole and readable, then rises; code rises at once. Quick off the pad,
  // slow into the distance.
  const pathAt = (q, p) => {
    const hold = q.hold ?? MSG_HOLD;
    const go = q.kind === 'msg' ? Math.max(0, (p - hold) / (1 - hold)) : p;
    const e = 1 - (1 - go) ** 2.2;
    const y0 = q.kind === 'msg' ? (q.y0 ?? padEdge - 0.04) : padTop + q.rise;
    return {
      x: (q.x0 + (q.x1 - q.x0) * e + Math.sin(q.phase + p * 5) * q.sway * (1 - e)) * w,
      y: (y0 + (q.y1 - y0) * e) * h,
      scale: 1 - 0.86 * e,
    };
  };
  const unitNow = () => clamp(w / 900, 0.62, 1.25) * m.size; // the size of code and bits, from the box's width
  // Where a line of code or a 0 or 1 will be at each moment ahead (LOOK_AHEAD, until its life ends) while its letters
  // are large enough to read: its letters' box (no margin), kept inside the box as draw keeps it. Letters only shrink
  // on their way, so the moments after the first too small to read are never worked out: no gap is measured there.
  const ahead = (q, unit) => {
    const w1 = q.text.length * MONO_EM; // its width per pixel of size
    const size = (q.kind === 'code' ? 15 : 14) * unit;
    const boxes = [];
    for (const ms of LOOK_AHEAD) {
      const p = q.p + ms / q.life;
      if (p >= 1) break;
      const at = pathAt(q, p);
      const px = size * at.scale;
      if (px < CODE_VEIL_FROM_PX) break;
      const hw = (w1 * px) / 2;
      boxes.push({ x: clamp(at.x, hw + 4, w - hw - 4), y: at.y, hw, hh: px * 0.45 });
    }
    return boxes;
  };
  // Every line of code already rising that can still be read in the next few seconds: worked out once per new part,
  // whatever paths it tries
  const codeAhead = (unit) => {
    const lines = [];
    for (const q of parts) {
      if (q.kind !== 'code') continue;
      const boxes = ahead(q, unit);
      if (boxes.length) lines.push(boxes);
    }
    return lines;
  };
  // The least gap (px) between a new part's letters (`mine`, from ahead) and any line of code's at the same moments;
  // negative where they would cross. It stops as soon as the gap is down to `floor`, the best path found so far: a
  // path that cannot beat it is not measured to the end (the path taken is the same either way)
  const clearance = (mine, lines, floor = -Infinity) => {
    let gap = Infinity;
    for (const boxes of lines) {
      for (let i = 0; i < Math.min(mine.length, boxes.length); i++) {
        const a = mine[i];
        const b = boxes[i];
        gap = Math.min(gap, Math.max(Math.abs(a.x - b.x) - (a.hw + b.hw), Math.abs(a.y - b.y) - (a.hh + b.hh)));
      }
      if (gap <= floor) return gap;
    }
    return gap;
  };

  // A full scene at once: the first frame, and the still picture for reduced motion. With a card on show, no messages:
  // the card is the one thing to read
  const fill = () => {
    parts = [];
    nextMsg = 0;
    const msgs = showing() ? 0 : m.msgs + (wide >= 1.5 ? 1 : 0);
    for (let i = 0; i < msgs; i++) spawn('msg', 0.08 + i * (0.9 / msgs));
    for (let j = 0; j < Math.round(m.bits * more); j++) spawn(rand() < 0.3 ? 'code' : 'bit', rand() * 0.95);
  };

  // The light and its rays on c, in box units, centred at (w / 2, 0.17 h) and filling x0..x1, y0..y1
  const paintLight = (c, x0, y0, x1, y1) => {
    const lx = w / 2;
    const ly = h * 0.17;
    const g = c.createRadialGradient(lx, ly, 0, lx, ly, h * 0.85);
    g.addColorStop(0, `rgba(255,255,255,${0.95 * m.dim * m.light})`);
    g.addColorStop(0.06, `rgba(165,243,252,${0.75 * m.dim * m.light})`);
    g.addColorStop(0.2, `rgba(56,189,248,${0.3 * m.dim})`);
    g.addColorStop(0.45, `rgba(139,92,246,${0.14 * m.dim})`);
    g.addColorStop(1, 'rgba(7,11,22,0)');
    // In a wide box the light spreads sideways as much as the box does (an ellipse), so the sides are not left dark
    c.save();
    c.translate(lx, ly);
    c.scale(wide, 1);
    c.translate(-lx, -ly);
    c.fillStyle = g;
    c.fillRect(lx + (x0 - lx) / wide, y0, (x1 - x0) / wide, y1 - y0);
    c.restore();
    // Faint rays from the light to the floor (and on past it, under the margin): the depth the code flies into
    c.strokeStyle = `rgba(103,232,249,${0.07 * m.dim})`;
    c.lineWidth = 1;
    const reach = (y1 - ly) / (h - ly);
    for (let i = -6; i <= 6; i++) {
      c.beginPath();
      c.moveTo(lx, ly);
      c.lineTo(lx + i * w * 0.16 * reach, y1);
      c.stroke();
    }
  };

  // Painted once per size, onto a canvas of its own with a margin. The page's light canvas (under the texts, as
  // large as the box plus the margin, made to breathe by CSS) is never touched again until the size changes; without
  // one, a hidden canvas is copied in each frame.
  const paintLightLayer = () => {
    if (lightLayer === null) {
      try {
        const c = light || document.createElement('canvas');
        const lc = c.getContext('2d');
        lightLayer = lc ? { canvas: c, ctx: lc, own: Boolean(light) } : false;
      } catch {
        lightLayer = false;
      }
    }
    if (!lightLayer || !w || !h) return;
    const pw = w * LIGHT_PAD;
    const ph = h * LIGHT_PAD;
    const d = lightLayer.own ? LIGHT_DPR : dpr;
    lightLayer.canvas.width = Math.max(1, Math.round((w + 2 * pw) * d));
    lightLayer.canvas.height = Math.max(1, Math.round((h + 2 * ph) * d));
    lightLayer.ctx.setTransform(d, 0, 0, d, pw * d, ph * d);
    paintLight(lightLayer.ctx, -pw, -ph, w + pw, h + ph);
  };

  // The light "breathes": it grows and shrinks by 4% around its centre, which leaves the rays where they are.
  // Its own canvas is only scaled (CSS sets the centre), with each drawing: at most 30 times a second, and never
  // while the scene is paused, still, off screen or hidden. Written after the drawing's last text (draw), as every
  // style the scene writes in a frame is: a canvas text drawn after a style change makes the browser work out the
  // page's styles there and then, and again before the screen updates (measured: two style passes a drawing, not one)
  let breathing = '';
  const breatheAt = (t) => (still ? 1 : 1 + 0.04 * Math.sin(t / 2600));
  const breathe = (t) => {
    if (!lightLayer?.own) return;
    const b = breatheAt(t);
    const next = b === 1 ? '' : `scale(${b.toFixed(4)})`;
    if (next !== breathing) {
      breathing = next;
      lightLayer.canvas.style.transform = next;
    }
  };
  // Without a light canvas of the page's: drawn under the texts, from the hidden canvas, or painted where none is
  const drawLight = (t) => {
    if (lightLayer?.own) return;
    const lx = w / 2;
    const ly = h * 0.17;
    const pw = w * LIGHT_PAD;
    const ph = h * LIGHT_PAD;
    const breathe = breatheAt(t);
    if (lightLayer) {
      ctx.drawImage(lightLayer.canvas, lx - (lx + pw) * breathe, ly - (ly + ph) * breathe, (w + 2 * pw) * breathe, (h + 2 * ph) * breathe);
      return;
    }
    ctx.save();
    ctx.translate(lx, ly);
    ctx.scale(breathe, breathe);
    ctx.translate(-lx, -ly);
    paintLight(ctx, -pw, -ph, w + pw, h + ph);
    ctx.restore();
  };

  const draw = (t) => {
    if (!w || !h) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    drawLight(t);
    const unit = unitNow();
    const msgUnit = Math.max(unit, 0.6); // in a small box the messages stay readable as they leave the pad
    const maxHalf = w / 2 - 8; // half the widest a text may be: the box less 8 px on each side
    // The attract mode's card, if one is on show (measured before the texts set their fonts)
    let card = null;
    if (director && room) {
      const state = director.now();
      const c = state.cardAlpha > 0 ? cardAt(state.n) : null;
      const layout = c && layoutFor(c);
      if (layout) card = { c, layout, alpha: state.cardAlpha, offsetY: state.offset * layout.lift };
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // A crisp one-pixel shadow under the messages instead of a glow: sharper lettering, and cheap to draw
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowColor = '#0b1220';
    let font = '';
    const setFont = (next) => {
      if (next !== font) {
        font = next;
        ctx.font = font;
      }
    };
    parts.sort((a, b) => b.p - a.p);
    // Where everything goes this frame, before anything is drawn
    const items = [];
    for (const q of parts) {
      if (q.kind === 'poof') continue;
      const { x, y, scale } = pathAt(q, q.p);
      const alpha = Math.min(1, q.p * 10) * (1 - q.p) ** 0.7 * m.dim * (q.fade ?? 1);
      // A payoff is never smaller than the card it came from
      let px = (q.kind === 'msg' ? Math.max(27 * msgUnit, 1.15 * (q.cardPx || 0)) : (q.kind === 'code' ? 15 : 14) * unit) * scale;
      if (px < 2.5 || alpha < 0.02) continue;
      // Width per pixel of size, measured once (and again when the real font arrives: onFonts)
      if (q.w1 == null) {
        setFont(FONTS[q.kind]);
        q.w1 = ctx.measureText(q.text).width / BASE_PX;
        q.sw1 = q.sub ? ctx.measureText(q.sub).width / BASE_PX : 0;
      }
      let half = (q.w1 * px) / 2 + 4;
      if (half > maxHalf && q.w1 > 0) {
        // Too wide for a small box (a long message on a narrow phone): drawn smaller, so it is never cut off
        px = ((maxHalf - 4) * 2) / q.w1;
        half = maxHalf;
        if (px < 2.5) continue;
      }
      // A payoff's second line, in a wide box: what the fix saved or found, smaller, under the first
      const subPx = q.sub ? Math.min(0.6 * px, ((maxHalf - 4) * 2) / (q.sw1 || 1)) : 0;
      const wideHalf = Math.max(half, q.sub ? (q.sw1 * subPx) / 2 + 4 : 0);
      items.push({ q, x: Math.max(wideHalf, Math.min(w - wideHalf, x)), y, px, subPx, half, wideHalf, alpha, scale });
    }
    const msgAlpha = (it) => Math.min(1, it.alpha / m.dim) * (0.55 + 0.45 * m.dim);
    // What code, bits and squares fade behind: each message as much as it can be read, by its size and how far it has
    // faded in (both change a little each frame, so the code behind fades in and out smoothly), and the card as much as
    // it is there
    const occluders = items
      .filter((it) => it.q.kind === 'msg')
      .map((it) => ({
        x: it.x,
        y: it.q.sub ? it.y + 0.36 * it.px : it.y,
        hw: it.wideHalf,
        hh: it.q.sub ? 0.96 * it.px : it.px * 0.6,
        falloff: it.px * 1.2,
        k: clamp(msgAlpha(it) / 0.5, 0, 1) * smooth((it.scale - VEIL_FROM) / (VEIL_FULL - VEIL_FROM)),
      }))
      .filter((o) => o.k > 0);
    if (card) {
      const { layout } = card;
      occluders.push({
        x: layout.cx, y: layout.cy + card.offsetY, hw: layout.width / 2, hh: layout.height / 2,
        falloff: layout.textPx * 1.2, k: clamp(card.alpha / 0.5, 0, 1),
      });
    }
    // Faded by distance from each one's box, across or up and down (no hard edge)
    const fadeBy = (list, x, y, hw, hh) => {
      let f = 1;
      for (const o of list) {
        const across = Math.abs(x - o.x) - (o.hw + hw);
        const updown = Math.abs(y - o.y) - (o.hh + hh);
        const near = clamp(VEILED + Math.max(across, updown) / o.falloff, VEILED, 1);
        f = Math.min(f, 1 - o.k * (1 - near));
      }
      return f;
    };
    const veil = (x, y, hw, hh) => fadeBy(occluders, x, y, hw, hh);
    // A line of code crossing another fades the same way, so two lines never jumble where lanes (spawn) could not keep
    // them apart. The line that was there first stays and the newcomer fades, as much as the first can be read: by the
    // size of its letters and how far it has faded in (not how a message dims it: beside a message both stay faint).
    // Never "the nearer one stays": a line overtaking another is the same size as it at the crossing, so which one
    // stayed would flip from one drawing to the next. Oldest first, by age (p x life: ms on its way, which grows the
    // same for every line, so the order never flips; the first picture's lines too), and a line already faded behind
    // an older one hides less. Boxes are the letters alone: two lines side by side with a little room are not crossing.
    const lines = [];
    const code = items.filter((it) => it.q.kind === 'code').sort((a, b) => b.q.p * b.q.life - a.q.p * a.q.life);
    for (const it of code) {
      const hw = it.half - 4;
      const hh = it.px * 0.45;
      const byCode = fadeBy(lines, it.x, it.y, hw, hh);
      it.shown = it.alpha * 0.8 * Math.min(veil(it.x, it.y, it.half, it.px * 0.5), byCode);
      const k = clamp((it.alpha * byCode) / m.dim / CODE_SEEN, 0, 1) * smooth((it.px - CODE_VEIL_FROM_PX) / (CODE_VEIL_FULL_PX - CODE_VEIL_FROM_PX));
      if (k > 0) lines.push({ x: it.x, y: it.y, hw, hh, falloff: it.px * CODE_FALLOFF, k });
    }
    // A 0 or 1 gives way to any line of code it crosses, in front of it or behind
    for (const it of items) {
      if (it.q.kind !== 'bit') continue;
      it.shown = it.alpha * 0.8 * Math.min(veil(it.x, it.y, it.half, it.px * 0.5), fadeBy(lines, it.x, it.y, it.half - 4, it.px * 0.45));
    }
    // Code and bits first
    ctx.shadowOffsetY = 0;
    for (const it of items) {
      const { q } = it;
      if (q.kind === 'msg') continue;
      setFont(FONTS[q.kind]);
      ctx.globalAlpha = it.shown;
      ctx.fillStyle = q.colour;
      const s = it.px / BASE_PX;
      ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * it.x, dpr * it.y);
      ctx.fillText(q.text, 0, 0);
    }
    // Then a squashed card's squares
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const q of parts) {
      if (q.kind !== 'poof') continue;
      const ms = q.p * q.life;
      for (const sq of q.squares) {
        const at = squareAt(sq, ms, { w, h });
        if (at.alpha <= 0) continue;
        const r = at.side / 2;
        ctx.globalAlpha = at.alpha * veil(at.x + r, at.y + r, r, r);
        ctx.fillStyle = at.colour;
        ctx.fillRect(at.x, at.y, at.side, at.side);
      }
    }
    // Then the messages
    for (const it of items) {
      const { q } = it;
      if (q.kind !== 'msg') continue;
      setFont(FONTS.msg);
      ctx.globalAlpha = msgAlpha(it);
      ctx.fillStyle = q.colour;
      ctx.shadowOffsetY = Math.round(dpr); // shadow offsets are in device pixels
      const s = it.px / BASE_PX;
      ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * it.x, dpr * it.y);
      ctx.fillText(q.text, 0, 0);
      if (q.sub && it.subPx >= 2.5) {
        ctx.fillStyle = '#dbe5f3';
        const ss = it.subPx / BASE_PX;
        ctx.setTransform(dpr * ss, 0, 0, dpr * ss, dpr * it.x, dpr * (it.y + 0.6 * it.px + 0.6 * it.subPx));
        ctx.fillText(q.sub, 0, 0);
      }
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;
    ctx.shadowOffsetY = 0;
    ctx.shadowColor = 'transparent';
    // The card last: nothing is ever drawn over its words
    if (card) paintCard(ctx, card.layout, card.c, { alpha: card.alpha, offsetY: card.offsetY, dpr, fonts: CARD_FONTS, basePx: BASE_PX });
    breathe(t); // a style: after the last text
  };

  const step = (t) => {
    frame = 0;
    if (!alive) return;
    const dt = Math.min(64, t - (last || t));
    last = t;
    floatT += dt;
    sinceBit += dt;
    if (!showing()) sinceMsg += dt; // while a card is on show it is the one thing to read: no messages
    if (sinceBit > m.bitEvery / more) { sinceBit = 0; spawn(rand() < 0.3 ? 'code' : 'bit'); }
    if (sinceMsg > m.msgEvery) { sinceMsg = 0; spawn('msg'); }
    // The attract mode moves on with the scene's own clock (dormant while the box has no room for a card). Its ring,
    // press and bright moment are styles, written after the drawing (as the light's breathing is: breathe)
    let demo;
    let brightOff = false;
    if (director && (room || director.done)) {
      for (const event of director.advance(dt, { held: hoverHold || focusHold })) {
        if (event.type === 'poof') spawnPoof(event.n);
        else if (event.type === 'payoff') spawnPayoff(cardAt(event.n), event.by === 'visitor');
        else if (event.type === 'bright-off') brightOff = true;
      }
      const state = director.now();
      demo = showing() && state.demo ? { key: cardAt(state.n).key, demo: state.demo } : null;
    }
    for (let i = parts.length - 1; i >= 0; i--) {
      const q = parts[i];
      q.p += dt / q.life;
      if (q.fade != null) q.fade -= dt / LEAVE_MS; // a demo payoff leaving as the visitor takes over
      if (q.p >= 1 || q.fade <= 0) parts.splice(i, 1);
    }
    // Everything moves every frame; a picture is drawn at most 30 times a second (60, 120 Hz screens alike)
    if (t - drawnAt >= DRAW_EVERY) {
      drawnAt = t;
      draw(t);
      drawFloat();
    }
    if (brightOff) delete box.dataset.squash;
    if (demo !== undefined) applyDemo(demo);
    if (animating()) frame = window.requestAnimationFrame(step);
  };

  // Start or stop the loop to match what is allowed right now
  const sync = () => {
    if (animating()) {
      if (!frame) {
        last = 0;
        frame = window.requestAnimationFrame(step);
      }
      return;
    }
    if (frame) window.cancelAnimationFrame(frame);
    frame = 0;
    // Stopped (paused, off screen, a hidden tab): no ring and no key down while nothing moves (they come back with the
    // next frame, where they were); a squash's bright moment cut short this way does not come back
    applyDemo(null);
    delete box.dataset.squash;
  };

  // Resizing the canvas clears it, so draw again at once (also while the loop runs: no blank frame)
  const onResize = () => {
    if (!alive) return;
    measure();
    draw(last);
  };
  let resizeObserver = null;
  if (typeof ResizeObserver === 'function') {
    resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(box);
  } else {
    window.addEventListener('resize', onResize);
  }

  // A window moved to a screen of another density keeps its size, so the ResizeObserver says nothing: this query,
  // made for the density of the moment, changes when the density does (and is then made again for the new one)
  let dprQuery = null;
  const onDpr = () => {
    onResize();
    watchDpr();
  };
  const watchDpr = () => {
    dprQuery?.removeEventListener?.('change', onDpr);
    dprQuery = window.matchMedia?.(`(resolution: ${window.devicePixelRatio || 1}dppx)`) || null;
    dprQuery?.addEventListener?.('change', onDpr);
  };
  watchDpr();

  let intersectionObserver = null;
  if (typeof IntersectionObserver === 'function') {
    intersectionObserver = new IntersectionObserver((entries) => {
      const entry = entries[entries.length - 1];
      if (!entry) return;
      // A strip at the bottom of the window is only a still picture; it moves once a fifth of it is in view
      onScreen = entry.isIntersecting && (entry.intersectionRatio ?? 1) >= ON_SCREEN;
      sync();
    }, { threshold: [0, ON_SCREEN] });
    intersectionObserver.observe(box);
  }

  const onVisibility = () => {
    hidden = document.hidden;
    sync();
  };
  document.addEventListener('visibilitychange', onVisibility);

  // The pixel lettering arrives after the first frame: measure the texts again in it, and redraw a still picture
  const onFonts = () => {
    if (!alive) return;
    for (const q of parts) q.w1 = null;
    widths.clear();
    if (!frame) draw(last);
  };
  document.fonts?.load?.(`700 16px ${MSG_FONT}`).then(onFonts, () => {});
  document.fonts?.ready?.then(onFonts, () => {});

  // The attract mode waits (no demo press starts) while a mouse or a pen is over the controller, or the keyboard's focus
  // is in it: the card stays for the visitor to read and press
  const onPointerEnter = (e) => { if (e.pointerType === 'mouse' || e.pointerType === 'pen') hoverHold = true; };
  const onPointerLeave = () => { hoverHold = false; };
  const onFocusIn = (e) => {
    try {
      if (e.target?.matches?.(':focus-visible')) focusHold = true;
    } catch {
      // a browser without :focus-visible: no hold
    }
  };
  const onFocusOut = (e) => { if (!pad?.contains(e.relatedTarget)) focusHold = false; };
  if (director && pad) {
    // A scene made again (reduced motion switched off) with the mouse or the keyboard's focus already there: no
    // pointerenter or focusin comes for it
    try {
      hoverHold = pad.matches(':hover');
    } catch {
      hoverHold = false;
    }
    try {
      const active = document.activeElement;
      focusHold = Boolean(active && pad.contains(active) && active.matches(':focus-visible'));
    } catch {
      focusHold = false;
    }
    pad.addEventListener('pointerenter', onPointerEnter);
    pad.addEventListener('pointerleave', onPointerLeave);
    pad.addEventListener('focusin', onFocusIn);
    pad.addEventListener('focusout', onFocusOut);
  }

  measure();
  fill();
  draw(0);
  sync();

  return {
    setPaused(next) {
      paused = Boolean(next);
      sync();
    },
    // The visitor pressed a key (or used the d-pad): the attract mode ends for this page view. The card's own key, or
    // RUN, while the card can be read squashes it: the scene bursts it (if the scene is running) and the answer names
    // the card's story, for the panel to play. Anything else lets the card go.
    endAttract(key) {
      if (!alive || !director || director.done) return null;
      const live = animating();
      const { hit, card } = director.end(room ? key : null, { live });
      applyDemo(null);
      sinceMsg = 0; // the messages come back a little after the press
      for (const q of parts) if (q.demo) q.fade = 1; // a demo payoff still rising fades fast: no "+500" beside the XP
      if (hit !== null && live) {
        spawnPoof(hit);
        box.dataset.squash = ''; // the texts stay bright for the burst before the panel dims them (GamepadScene.css)
      }
      if (!live) {
        parts = parts.filter((q) => !q.demo);
        draw(last);
      }
      tell();
      return hit !== null ? { kind: card.kind, item: card.item } : null;
    },
    destroy() {
      alive = false;
      if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
      if (floater) floater.style.transform = ''; // a scene made again (reduced motion switched on) starts level
      applyDemo(null);
      delete box.dataset.squash;
      pad?.removeEventListener('pointerenter', onPointerEnter);
      pad?.removeEventListener('pointerleave', onPointerLeave);
      pad?.removeEventListener('focusin', onFocusIn);
      pad?.removeEventListener('focusout', onFocusOut);
      resizeObserver?.disconnect();
      if (!resizeObserver) window.removeEventListener('resize', onResize);
      intersectionObserver?.disconnect();
      dprQuery?.removeEventListener?.('change', onDpr);
      document.removeEventListener('visibilitychange', onVisibility);
    },
  };
}

// The controller: an original modern controller, white and gray, in 2.5D (the owner's pick, 2026-12-10): long grips
// angled down, shoulder bumpers, dotted grips, two thumbsticks, the mission screen on top and the Level Up mark. Not
// any console maker's design: its own outline, key icons and colours, and no console maker's logo, lettering or button
// symbols. Left, the d-pad: four separate arms in a round well, which moves the controller (DPAD_AT below). Right, the
// skill diamond: four round keys that each play a story in the side panel (GamepadStory.jsx), AI on top, Modernize
// left, Automate right, Data below. In the middle the mission screen (MissionScreen), the Level Up mark, and two small
// keys: PAUSE (the scene's own pause, as a controller key) and RUN (any story). A fifth skill, Map (spatial analysis),
// waits for a GIS course to back it.
// Everything is placed in the drawing's own units (VIEW): the keys are HTML buttons over the SVG. Depth is real CSS 3D
// (GamepadScene.css): the outline stacked behind the face gives the body its thickness (SLICES), the keys stand off the
// face, and the whole controller tilts toward the mouse, with the d-pad and with a thumbstick, and floats while the
// scene moves (createScene, at most 30 times a second).
// The three parts that turn toward a mouse and with a thumbstick (GamepadScene.css). The look (--look-x, --look-y) and
// the push (--stick-x, --stick-y) are written on these alone, never on the controller: written there, they passed down
// to all of its parts (about 160), and the browser worked out every one's style again on each mouse move
const TURNING = '.gamepad-tilt, .gamepad-hl, .gamepad-floor-shadow';
const setTurn = (pad, kind, at) => {
  for (const el of pad.querySelectorAll(TURNING)) {
    if (at) {
      el.style.setProperty(`--${kind}-x`, at.x.toFixed(3));
      el.style.setProperty(`--${kind}-y`, at.y.toFixed(3));
    } else {
      el.style.removeProperty(`--${kind}-x`);
      el.style.removeProperty(`--${kind}-y`);
    }
  }
};
const VIEW = { x: 0, y: 16, w: 600, h: 374 }; // the drawing's viewBox: the bumpers' top to the grips' bottom
const pct = (n) => `${+(n * 100).toFixed(4)}%`;
const keyBox = ([cx, cy, w, h]) => ({
  left: pct((cx - w / 2 - VIEW.x) / VIEW.w), top: pct((cy - h / 2 - VIEW.y) / VIEW.h), width: pct(w / VIEW.w), height: pct(h / VIEW.h),
});
// The outline's right half, from the top middle round the right grip to the bottom middle (cubic segments: two
// control points, then the end), mirrored for the left half
const OUTLINE = [
  [372, 48, 428, 40, 470, 44], [505, 46, 532, 56, 546, 74], [568, 100, 578, 160, 584, 220], [590, 290, 592, 340, 566, 368],
  [540, 392, 496, 388, 478, 362], [466, 342, 452, 316, 420, 308], [384, 302, 340, 304, 300, 304],
];
const BODY = (() => {
  let d = 'M300,48';
  const starts = [];
  let at = [300, 48];
  for (const [a, b, c, e, f, g] of OUTLINE) {
    starts.push(at);
    d += `C${a},${b} ${c},${e} ${f},${g}`;
    at = [f, g];
  }
  for (let i = OUTLINE.length - 1; i >= 0; i -= 1) {
    const [a, b, c, e] = OUTLINE[i];
    const [sx, sy] = starts[i];
    d += `C${600 - c},${e} ${600 - a},${b} ${600 - sx},${sy}`;
  }
  return `${d}Z`;
})();
// The body's thickness: the outline 10 times over behind the face, darker as it goes back; the shoulder bumpers are
// in the front six, peeking over the body's top edge
const mixHex = (a, b, t) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t)
  .toString(16).padStart(2, '0')).join('')}`;
const SLICES = Array.from({ length: 10 }, (_, i) => ({
  k: i + 1, side: mixHex('#c9cfd8', '#868f9d', (i + 1) / 10), bumper: i < 6 ? mixHex('#d3d8df', '#959dab', (i + 1) / 10) : null,
})).reverse(); // the back one first
const SKILL = 60; // a skill key's width, a tenth of the controller's: 24 px from a 350 px phone (narrower: a 24 px hit circle, GamepadScene.css)
// The diamond: 60 units across and 54 up and down from its centre (464, 174), so the keys stand 20 units apart and
// their wells never touch (they were 13 apart and the wells met); mirrored by the d-pad (DPAD_AT)
export const SKILL_KEYS = [ // in reading order: top to bottom, left to right (the keyboard's order too)
  { key: 'ai', kind: 'ai', at: [464, 120], name: 'AI', label: 'AI: solve a work problem with AI' },
  { key: 'modern', kind: 'modernize', at: [404, 174], name: 'MODERNIZE', label: 'Modernize an old way of working' },
  { key: 'auto', kind: 'chore', at: [524, 174], name: 'AUTOMATE', label: 'Automate a work chore' },
  { key: 'data', kind: 'sql', at: [464, 228], name: 'DATA', label: 'Data: investigate a problem with data' },
];
// 30 units tall (11 px on the narrowest controller), so RUN's 10 px letters and PAUSE's glyph sit inside them. RUN's
// rounded end stays 44 units from Modernize's centre: clear of its 24 px hit circle on the narrowest phone (34 units
// there), with a visible gap from the key everywhere (it was 3 units)
const PILLS_AT = { pause: [265, 200, 62, 30], run: [335, 200, 62, 30] };
const RUN_ALONE_AT = [300, 200, 62, 30]; // under reduced motion there is no animation to pause: RUN takes the middle
// Wide and tall enough for "MODERNIZE" over the XP line at 10 px on a 212 px controller (the narrowest)
const SCREEN_AT = [300, 94, 192, 72];
const STICKS_AT = [[204, 264], [396, 264]]; // their wells clear of Data's and the d-pad's
const STICK = 44;
const RUN_LABEL = 'Run: surprise me with a level-up';
const MARK_32 = MARK.sprites.s32; // 24 x 27, drawn 1:1 in the drawing's units

// The skill keys' icons, drawn in the key's own ink (currentColor) in a 24 x 24 box
const GEAR = (() => {
  const points = [];
  for (let i = 0; i < 8; i += 1) {
    for (const [r, da] of [[7.6, -15], [10.6, -8], [10.6, 8], [7.6, 15]]) {
      const a = ((i * 45 + da) * Math.PI) / 180;
      points.push(`${(12 + r * Math.cos(a)).toFixed(2)},${(12 + r * Math.sin(a)).toFixed(2)}`);
    }
  }
  return `M${points.join('L')}ZM15.2,12A3.2,3.2 0 1 0 8.8,12A3.2,3.2 0 1 0 15.2,12Z`;
})();
const ICONS = {
  ai: (
    <>
      <path d="M11,4C12.4,10.6 13.4,11.6 20,13C13.4,14.4 12.4,15.4 11,22C9.6,15.4 8.6,14.4 2,13C8.6,11.6 9.6,10.6 11,4Z" />
      <path d="M19,1.5C19.5,3.8 19.9,4.2 22.2,4.7C19.9,5.2 19.5,5.6 19,8C18.5,5.6 18.1,5.2 15.8,4.7C18.1,4.2 18.5,3.8 19,1.5Z" />
    </>
  ),
  auto: <path d={GEAR} fillRule="evenodd" />,
  data: (
    <g fill="none" stroke="currentColor" strokeWidth="2.2">
      <rect x="3" y="4.5" width="18" height="15" rx="2.4" />
      <path d="M3,9.6H21M3,14.6H21M9.6,9.6V19.5" />
    </g>
  ),
  modern: (
    <>
      <path d="M5,12A7,7 0 0 1 16.95,7.05M19,12A7,7 0 0 1 7.05,16.95" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M19.4,9.5L18.7,3.9L13.8,8.8ZM4.6,14.5L5.3,20.1L10.2,15.2Z" />
    </>
  ),
};
// PAUSE's own glyph: two bars, or a triangle while paused (smooth, as the rest of the controller is drawn)
const PillGlyph = ({ play }) => (
  <svg className="gamepad-btn-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
    {play ? <path d="M8,5.5Q8,4 9.3,4.8L19,11.1Q20.2,12 19,12.9L9.3,19.2Q8,20 8,18.5Z" /> : <path d="M6,5.5Q6,4 7.5,4H9.5Q11,4 11,5.5V18.5Q11,20 9.5,20H7.5Q6,20 6,18.5ZM13,5.5Q13,4 14.5,4H16.5Q18,4 18,5.5V18.5Q18,20 16.5,20H14.5Q13,20 13,18.5Z" />}
  </svg>
);
const SkillIcon = ({ name }) => (
  <svg className="gamepad-btn-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">{ICONS[name]}</svg>
);

// The mission screen, in the middle of the controller: what a key does while the pointer or the focus is on it (so
// the round keys need no printed words), the skill of the story playing, LEVEL UP! at its end, and the XP this visit
// has earned (XP_PER_STORY a story). Before the first press it says to try a button, under DEMO while the attract mode
// plays (READY where it does not). HTML over the drawing, so its letters stay readable (never below 10 px) on a phone;
// hidden from screen readers, which hear the keys' names and each story's start and end instead.
export const XP_PER_STORY = 250;
const SCREEN_NAMES = { ...Object.fromEntries(SKILL_KEYS.map((k) => [k.key, k.name])), run: 'SURPRISE' };
const KEY_OF_KIND = Object.fromEntries(SKILL_KEYS.map((k) => [k.kind, k.key]));
const HintArrow = () => (
  <svg className="gamepad-hint-arrow" viewBox="0 0 3 5" shapeRendering="crispEdges" aria-hidden="true" focusable="false">
    <path d="M0 0H1V1H2V2H3V3H2V4H1V5H0Z" fill="currentColor" />
  </svg>
);
const MissionScreen = ({ aim, story, wins, hint, demo }) => {
  const done = story && story.step >= LAST_STEP;
  const [tone, title] = aim ? [aim, SCREEN_NAMES[aim]]
    : story ? (done ? ['win', 'LEVEL UP!'] : [KEY_OF_KIND[story.kind], SCREEN_NAMES[KEY_OF_KIND[story.kind]]])
      : demo ? ['demo', 'DEMO'] : ['idle', 'READY'];
  return (
    // Keyed by their words: new words come in a new line of text, which is no layout shift, where centred words
    // changing length in place would count as one on every hover
    <div className="gamepad-screen" style={keyBox(SCREEN_AT)} aria-hidden="true">
      <span key={title} className={`gamepad-screen-title gamepad-screen--${tone}`}>{title}</span>
      {hint
        ? <span className="gamepad-screen-sub gamepad-hint"><HintArrow />Try a button</span>
        : <span key={wins} className="gamepad-screen-sub">XP {(wins * XP_PER_STORY).toLocaleString('en-US')}</span>}
    </div>
  );
};

// The d-pad: one button over the whole well (at least 40 px across on any phone, 51 px from a 380 px one, so a finger finds it). It steers the
// controller: pressed, the controller slides the way the pressed arm points (a click, a tap or an arrow key) and
// springs back on release; under a mouse it leans that way a little first, and that arm lights up. Under reduced
// motion only the arm lights (GamepadScene.css). Enter or Space, and a screen reader's click, make it hop.
// It only moves a picture, and its name says so: a screen reader user knows nothing else happens.
const DPAD_AT = [136, 174, 116, 116]; // the button: a little wider than the drawn well (r 54), 41 px on a 212 px controller
const ARMS = { up: 0, right: 90, down: 180, left: 270 }; // each arm is the "up" arm turned this far
// In the d-pad's own box (DPAD_AT, its centre at 0,0): a dark cross standing off the face, its arms' ends rounded.
// It reaches 44 of the well's 54: standing off the face, a longer cross seemed to touch the well's rim (the up arm
// most, as the controller leans back). Each arrow sits on its arm's middle (-29.5, between the hub's edge at -15 and
// the end at -44): its base and tip a point either way of it, so it looks centred (a triangle's weight is in its base)
const ARM = 'M-15,-15V-37Q-15,-44 -8,-44H8Q15,-44 15,-37V-15Z';
const ARROW = 'M0,-36L-6,-26H6Z';
const ARROW_KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };

// A held Enter repeats its keydown, and each one clicks the button again (a story and a blip 30 times a second):
// cancelling the repeats leaves one press, as a held arrow already is. Space clicks only when it is let go.
const holdIsOnePress = (e) => {
  if (e.repeat && e.key === 'Enter') e.preventDefault();
};
// The focus came from the keyboard (a click focuses a key too, and the screen should then follow the story)
const keyboardFocus = (el) => {
  try {
    return el.matches(':focus-visible');
  } catch {
    return false;
  }
};
const MOVE_MS = 200; // a quick click still shows the whole slide before the controller springs back

// The arm a point is on: whichever of its distances from the cross's centre, across or up and down, is larger
export const dpadDirection = (x, y, rect) => {
  const dx = x - (rect.left + rect.width / 2);
  const dy = y - (rect.top + rect.height / 2);
  if (!dx && !dy) return null;
  return Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
};

// Where the d-pad sits with the controller at rest: its layout box (offsets leave out the slide, the lean and the 3D
// tilt) placed from the scene's box, which never moves, plus the controller's centring transform. Hover is measured
// from here, so the lean, which moves the d-pad toward the mouse, cannot change the lean it is measured for (it shook
// on and off at the edge of the centre's dead zone). jsdom has no layout: there it is the button's own box.
const restingRect = (button) => {
  const pad = button.closest?.('.gamepad-scene-pad');
  const scene = pad?.offsetParent;
  if (!pad || !scene) return button.getBoundingClientRect();
  // The button sits in the 3D layers (stage, tilt, float: each the pad's full size), offsets counted up to the pad
  let x = 0;
  let y = 0;
  let el = button;
  while (el && el !== pad) {
    x += el.offsetLeft;
    y += el.offsetTop;
    el = el.offsetParent;
  }
  if (el !== pad) return button.getBoundingClientRect();
  const box = scene.getBoundingClientRect();
  const transform = getComputedStyle(pad).transform;
  const centring = typeof DOMMatrixReadOnly === 'function' && transform && transform !== 'none' ? new DOMMatrixReadOnly(transform) : { m41: 0, m42: 0 };
  // scrollLeft / scrollTop: 0 where the box clips (GamepadScene.css), and counted where it can only hide
  return {
    left: box.left + scene.clientLeft - scene.scrollLeft + pad.offsetLeft + centring.m41 + x,
    top: box.top + scene.clientTop - scene.scrollTop + pad.offsetTop + centring.m42 + y,
    width: button.offsetWidth,
    height: button.offsetHeight,
  };
};

// Where a hovering mouse leans the controller: nowhere over the centre, and near a diagonal the lean it already has
export const dpadLean = (x, y, rect, current) => {
  const dx = x - (rect.left + rect.width / 2);
  const dy = y - (rect.top + rect.height / 2);
  const half = rect.width / 2;
  if (Math.hypot(dx, dy) < half * 0.25) return null;
  const next = dpadDirection(x, y, rect);
  if (current && next !== current && Math.abs(Math.abs(dx) - Math.abs(dy)) < half * 0.2) return current;
  return next;
};

const Gamepad = React.forwardRef(({ ids, onPress, onTakeOver, hint, sound, paused, onPause, story, wins, demo }, ref) => {
  const [move, setMove] = useState(null);
  const [lean, setLean] = useState(null);
  const [aim, setAim] = useState(null); // the key under the pointer or with the focus: the screen says what it does
  // Which key the mouse is over and which has the keyboard's focus, kept while the screen follows a story: when the
  // story closes (Escape, with the focus still on the key and the mouse not moved, sends no new event) it names it again
  const hovered = useRef(null);
  const focused = useRef(null);
  useEffect(() => { if (!story) setAim(hovered.current ?? focused.current); }, [story]);
  const since = useRef(0);
  const timer = useRef(0);
  const held = useRef([]); // the arrow keys down, oldest first: the last one steers
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const steer = (dir) => {
    window.clearTimeout(timer.current);
    since.current = performance.now();
    setMove(dir);
  };
  const letGo = () => {
    window.clearTimeout(timer.current);
    const wait = MOVE_MS - (performance.now() - since.current);
    if (wait > 0) timer.current = window.setTimeout(() => setMove(null), wait);
    else setMove(null);
  };
  // The thumbsticks held: one hold per finger (pointer), in the order they went down, so two thumbs on the two sticks
  // never take each other's place. Each cap follows its own finger (data-drag, translate); the controller tilts the way
  // the last one pressed is pushed (--stick-x and --stick-y, -1 to 1, on the parts that turn: setTurn), quicker while
  // held (data-stick), as the d-pad follows the last arrow held. Let go of that one and the one still held steers again,
  // from where it is; let go of every one and the controller settles back and the caps spring home
  const holds = useRef([]);
  const showSticks = (el) => {
    const pad = el.closest('.gamepad-scene-pad');
    if (!pad) return;
    const capAt = new Map(holds.current.map((hold) => [hold.el, hold.at])); // a later hold on the same stick wins
    for (const stick of pad.querySelectorAll('.gamepad-stick')) {
      const at = capAt.get(stick);
      if (at) {
        stick.dataset.drag = '';
        stick.style.translate = `${(at.x * 22).toFixed(1)}% ${(at.y * 22).toFixed(1)}%`;
      } else {
        delete stick.dataset.drag;
        stick.style.translate = '';
      }
    }
    const steering = holds.current[holds.current.length - 1];
    setTurn(pad, 'stick', steering?.at ?? null);
    if (steering) pad.dataset.stick = '';
    else delete pad.dataset.stick;
  };
  // An up or a cancel ends that pointer's hold. So does a lost capture (a mouse release the page never heard: Chromium
  // takes the capture away on the next button-less move, with no up), but only the hold on the stick that lost it,
  // never one the same pointer has since started on the other stick
  const letStickGo = (e) => {
    const lost = e.type === 'lostpointercapture';
    const still = holds.current.filter((hold) => hold.id !== e.pointerId || (lost && hold.el !== e.currentTarget));
    if (still.length === holds.current.length) return; // not a finger on a stick
    holds.current = still;
    showSticks(e.currentTarget);
  };
  const lit = move || lean;
  const url = (name) => `url(#${ids[name]})`;
  return (
  <div ref={ref} className="gamepad-scene-pad" data-move={move || undefined} data-lean={!move && lean ? lean : undefined}>
    {/* The 3D stage (GamepadScene.css): a soft shadow on the floor, then the controller, which tilts (.gamepad-tilt,
        from the mouse, the d-pad and a thumbstick) and floats (.gamepad-float, moved by the scene) */}
    <div className="gamepad-stage">
    <div className="gamepad-floor-shadow" aria-hidden="true" />
    <div className="gamepad-tilt">
    <div className="gamepad-float">
    {SLICES.map(({ k, side, bumper }) => (
      <svg key={k} className="gamepad-slice" style={{ '--k': k }} viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`} aria-hidden="true" focusable="false">
        {bumper && (
          <>
            <rect x="92" y="28" width="124" height="32" rx="16" transform="rotate(-7 154 44)" fill={bumper} />
            <rect x="384" y="28" width="124" height="32" rx="16" transform="rotate(7 446 44)" fill={bumper} />
          </>
        )}
        <path d={BODY} fill={side} />
      </svg>
    ))}
    <svg className="gamepad-body" viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`} role="img" aria-label="Game controller">
      <defs>
        <linearGradient id={ids.run} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#8b5cf6" />
          <stop offset=".5" stopColor="#ec4899" />
          <stop offset="1" stopColor="#22d3ee" />
        </linearGradient>
        <linearGradient id={ids.top} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#fbfcfd" />
          <stop offset="1" stopColor="#dde2e9" />
        </linearGradient>
        {/* The highlight: moves against the tilt (GamepadScene.css), so the light seems to stay where it is */}
        <radialGradient id={ids.hl} gradientUnits="userSpaceOnUse" cx="192" cy="90" r="270">
          <stop offset="0" stopColor="#ffffff" stopOpacity=".85" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={ids.well} cx=".5" cy=".64" r=".62">
          <stop offset="0" stopColor="#e8ecf1" />
          <stop offset="1" stopColor="#c6cdd7" />
        </radialGradient>
        <linearGradient id={ids.glass} x1="0" x2=".3" y1="0" y2="1">
          <stop offset="0" stopColor="#121a2e" />
          <stop offset="1" stopColor="#060a12" />
        </linearGradient>
        <linearGradient id={ids.sheen} x1="0" x2=".6" y1="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity=".13" />
          <stop offset=".38" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <clipPath id={ids.clip}><path d={BODY} /></clipPath>
        <pattern id={ids.dots} width="7" height="7" patternUnits="userSpaceOnUse">
          <circle cx="3.5" cy="3.5" r="1.15" fill="#1e283c" fillOpacity=".13" />
        </pattern>
      </defs>
      {/* The face: light plastic, dotted grips, a moving highlight, a light lip along the edge and a shade inside it */}
      <path d={BODY} fill={url('top')} />
      <g clipPath={url('clip')}>
        <rect x="0" y="280" width="170" height="120" fill={url('dots')} />
        <rect x="430" y="280" width="170" height="120" fill={url('dots')} />
        <rect className="gamepad-hl" x="-200" y="-150" width="1000" height="700" fill={url('hl')} />
        <path d={BODY} fill="none" stroke="#ffffff" strokeOpacity=".75" strokeWidth="4" transform="translate(0 3)" />
        <path d={BODY} fill="none" stroke="#000000" strokeOpacity=".1" strokeWidth="12" transform="translate(0 -6)" />
      </g>
      <path d={BODY} fill="none" stroke="#a6afbb" strokeWidth="1.5" />
      {/* Wells for the d-pad, the skill keys, the thumbsticks and the two small keys */}
      <g fill={url('well')} stroke="#b5bdc8" strokeWidth="1.5">
        <circle cx={DPAD_AT[0]} cy={DPAD_AT[1]} r="54" />
        {SKILL_KEYS.map(({ key, at: [cx, cy] }) => <circle key={key} cx={cx} cy={cy} r={SKILL / 2 + 4} />)}
        {STICKS_AT.map(([cx, cy]) => <circle key={cx} cx={cx} cy={cy} r={STICK / 2 + 8} />)}
      </g>
      {(onPause ? [PILLS_AT.pause, PILLS_AT.run] : [RUN_ALONE_AT]).map(([cx, cy, w, h]) => (
        <rect key={cx} x={cx - w / 2 - 3} y={cy - h / 2 - 3} width={w + 6} height={h + 6} rx={h / 2 + 3} fill={url('well')} />
      ))}
      {/* The mission screen's glass, framed in the brand's run of colours (its words are HTML: MissionScreen) */}
      <rect x={SCREEN_AT[0] - SCREEN_AT[2] / 2 - 4} y={SCREEN_AT[1] - SCREEN_AT[3] / 2 - 4} width={SCREEN_AT[2] + 8} height={SCREEN_AT[3] + 8} rx="17" fill="none" stroke="#b5bdc8" strokeWidth="1.5" />
      {[url('glass'), url('sheen')].map((fill, i) => (
        <rect
          key={fill} x={SCREEN_AT[0] - SCREEN_AT[2] / 2} y={SCREEN_AT[1] - SCREEN_AT[3] / 2} width={SCREEN_AT[2]} height={SCREEN_AT[3]}
          rx="13" fill={fill} stroke={i ? 'none' : url('run')} strokeWidth="2.5"
        />
      ))}
      {/* The Level Up mark and name, printed on the controller as a console prints its maker's */}
      <svg x="242" y="142" width={MARK_32.w} height={MARK_32.h} viewBox={`0 0 ${MARK_32.w} ${MARK_32.h}`} shapeRendering="crispEdges">
        {MARK_32.rects.map(([x, y, w, h, ch]) => <rect key={`${x},${y},${ch}`} x={x} y={y} width={w} height={h} fill={MARK.colors[ch]} />)}
      </svg>
      <text className="gamepad-print" x="273" y="156" fontSize="15" letterSpacing="1.8" fill="#4b5564">LEVEL UP</text>
    </svg>
    {/* The d-pad's cross stands off the face; the arm it goes (pressed) or would go (a hovering mouse) lights up */}
    <svg className="gamepad-dpad-arms" style={keyBox(DPAD_AT)} viewBox="-58 -58 116 116" aria-hidden="true" focusable="false">
      <g transform="translate(0 3.5)" fill="#111418">
        {Object.values(ARMS).map((turn) => <path key={turn} d={ARM} transform={`rotate(${turn})`} />)}
        <rect x="-15" y="-15" width="30" height="30" />
      </g>
      <rect x="-15.5" y="-15.5" width="31" height="31" fill="#353c47" />
      {Object.entries(ARMS).map(([dir, turn]) => (
        <g key={dir} className={`gamepad-arm${lit === dir ? ' is-lit' : ''}`}>
          <g transform={`rotate(${turn})`}>
            <path className="gamepad-arm-cap" d={ARM} fill="#353c47" />
            <path className={`gamepad-arrow${lit === dir ? ' is-lit' : ''}`} data-dir={dir} d={ARROW} fill="#8d97a6" />
          </g>
        </g>
      ))}
      <circle r="4.5" fill="#262b33" />
    </svg>
    <MissionScreen aim={aim} story={story} wins={wins} hint={hint} demo={demo} />
    <button
      type="button"
      className="gamepad-dpad"
      style={keyBox(DPAD_AT)}
      aria-label="D-pad: moves the picture of the controller"
      onPointerDown={(e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        // A mouse goes the way the lit arrow shows (the lean, with its steadiness near a diagonal); a finger, or a
        // mouse over the centre, the way of the arm under it as the controller sits now
        const dir = (e.pointerType === 'mouse' && lean) || dpadDirection(e.clientX, e.clientY, e.currentTarget.getBoundingClientRect());
        if (!dir) return;
        onTakeOver?.(); // any use of the d-pad ends the attract mode
        e.currentTarget.setPointerCapture?.(e.pointerId); // the press keeps its direction while the controller slides
        steer(dir);
        sound?.move(dir);
      }}
      onPointerUp={letGo}
      onPointerCancel={letGo}
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse' || move) return;
        const rect = restingRect(e.currentTarget);
        setLean((current) => dpadLean(e.clientX, e.clientY, rect, current));
      }}
      onPointerLeave={() => setLean(null)}
      onKeyDown={(e) => {
        holdIsOnePress(e);
        const dir = ARROW_KEYS[e.key];
        // With Alt, Ctrl or Cmd an arrow is the browser's or the system's (Back, Forward, ...): leave it to them
        if (!dir || e.altKey || e.ctrlKey || e.metaKey) return;
        e.preventDefault(); // the arrow steers the controller, not the page
        onTakeOver?.();
        if (e.repeat && move === dir) return; // the key repeating while held
        held.current = [...held.current.filter((d) => d !== dir), dir];
        steer(dir);
        sound?.move(dir);
      }}
      onKeyUp={(e) => {
        const dir = ARROW_KEYS[e.key];
        if (!dir) return;
        held.current = held.current.filter((d) => d !== dir);
        const still = held.current[held.current.length - 1];
        // Another arrow still down (rolling from one to the next) keeps steering; the last one up lets go
        if (still) { if (still !== move) steer(still); } else letGo();
      }}
      onBlur={() => {
        held.current = []; // a key let go after the focus has left never reaches this button
        if (move) letGo();
      }}
      onClick={(e) => {
        if (fromPointer(e)) {
          sound?.unlock(); // a finger already steered on pointer down; a phone lets sound start only now
          return;
        }
        onTakeOver?.();
        steer('up');
        sound?.hop();
        letGo();
      }}
    />
    {/* The thumbsticks: drag one and the whole controller tilts with it (a mouse, a pen or a finger; under reduced
        motion only the stick moves). They only move the picture, so they are not keys: the keyboard has the d-pad for
        that, and screen readers hear nothing of them. Silent, and the end of the attract mode, as the d-pad is */}
    {STICKS_AT.map(([cx, cy]) => (
      <span
        key={cx}
        className="gamepad-stick"
        style={keyBox([cx, cy, STICK, STICK])}
        aria-hidden="true"
        onPointerDown={(e) => {
          if (e.pointerType === 'mouse' && e.button !== 0) return;
          const el = e.currentTarget;
          onTakeOver?.();
          el.setPointerCapture?.(e.pointerId);
          const hold = { id: e.pointerId, el, x: e.clientX, y: e.clientY, reach: el.getBoundingClientRect().width * 0.9 || 1, at: { x: 0, y: 0 } };
          holds.current = [...holds.current.filter((h) => h.id !== e.pointerId), hold];
          showSticks(el);
        }}
        onPointerMove={(e) => {
          const hold = holds.current.find((h) => h.id === e.pointerId);
          if (!hold) return;
          let x = (e.clientX - hold.x) / hold.reach;
          let y = (e.clientY - hold.y) / hold.reach;
          const n = Math.hypot(x, y);
          if (n > 1) { x /= n; y /= n; }
          hold.at = { x, y };
          showSticks(hold.el);
        }}
        onPointerUp={letStickGo}
        onPointerCancel={letStickGo}
        onLostPointerCapture={letStickGo}
      />
    ))}
    {/* PAUSE: the scene's own Pause, as a key on the controller (not there under reduced motion: nothing moves) */}
    {onPause && (
      <button
        type="button"
        className="gamepad-btn gamepad-btn--pill gamepad-btn--pause"
        style={keyBox(PILLS_AT.pause)}
        aria-label={paused ? 'Play: plays the animation again' : 'Pause: pauses the animation'}
        title={paused ? 'Play the animation' : 'Pause the animation'}
        onClick={onPause}
        onKeyDown={holdIsOnePress}
      >
        <PillGlyph play={paused} />
      </button>
    )}
    {[{ key: 'run', kind: 'any', label: RUN_LABEL }, ...SKILL_KEYS].map((b) => (
      <button
        key={b.key}
        type="button"
        className={`gamepad-btn gamepad-btn--${b.at ? 'skill' : 'pill'} gamepad-btn--${b.key}`}
        data-key={b.key}
        style={keyBox(b.at ? [...b.at, SKILL, SKILL] : onPause ? PILLS_AT.run : RUN_ALONE_AT)}
        aria-label={b.label}
        title={b.label}
        onClick={(e) => {
          setAim(null); // the screen follows the story now, until the pointer or the focus moves to another key
          onPress(b.kind, e.currentTarget, fromPointer(e));
        }}
        onKeyDown={holdIsOnePress}
        onPointerEnter={(e) => { if (e.pointerType === 'mouse') { hovered.current = b.key; setAim(b.key); } }}
        onPointerLeave={() => {
          if (hovered.current === b.key) hovered.current = null;
          setAim((k) => (k === b.key ? null : k));
        }}
        onFocus={(e) => { if (keyboardFocus(e.currentTarget)) { focused.current = b.key; setAim(b.key); } }}
        onBlur={() => {
          if (focused.current === b.key) focused.current = null;
          setAim((k) => (k === b.key ? null : k));
        }}
      >
        {b.at ? <SkillIcon name={b.key} /> : <span aria-hidden="true">RUN</span>}
      </button>
    ))}
    </div>
    </div>
    </div>
  </div>
  );
});
Gamepad.displayName = 'Gamepad';

// A speaker, with sound waves while sound is on, crossed out while it is muted (5 x 5 pixels, like Pause / Play)
const SoundGlyph = ({ muted }) => (
  <svg className="gamepad-scene-glyph" viewBox="0 0 7 5" width="14" height="10" shapeRendering="crispEdges" aria-hidden="true" focusable="false">
    <path d="M0 1H1V4H0ZM1 1H2V0H3V5H2V4H1Z" fill="currentColor" />
    {muted
      ? <path d="M4 1H5V2H6V1H7V2H6V3H7V4H6V3H5V4H4V3H5V2H4Z" fill="currentColor" />
      : <path d="M4 2H5V3H4ZM5 1H6V2H5ZM5 3H6V4H5ZM6 0H7V1H6ZM6 4H7V5H6ZM6 1H7V4H6Z" fill="currentColor" opacity=".9" />}
  </svg>
);

const PauseGlyph = () => (
  <svg className="gamepad-scene-glyph" viewBox="0 0 5 5" width="10" height="10" shapeRendering="crispEdges" aria-hidden="true" focusable="false">
    <rect x="0" y="0" width="2" height="5" fill="currentColor" />
    <rect x="3" y="0" width="2" height="5" fill="currentColor" />
  </svg>
);

const PlayGlyph = () => (
  <svg className="gamepad-scene-glyph" viewBox="0 0 5 5" width="10" height="10" shapeRendering="crispEdges" aria-hidden="true" focusable="false">
    <path d="M1 0H2V1H3V2H4V3H3V4H2V5H1Z" fill="currentColor" />
  </svg>
);

// How far the page scrolls when a story opens, in pixels (pad: the page's scroll-padding-top, the sticky header plus
// 16 px). The largest of three aims:
// - The whole panel (its end 16 px above the window's bottom, room for its hard shadow), as far as the controller's
//   buttons allow: never so far that the highest of them (keyTop) slides under the header, nor the panel's start.
//   Every key a mouse or a finger may want next stays in sight.
// - At least the story's first part (firstBottom: the headache or the question) when that aim stops short of it, as on
//   a landscape phone, where the header takes up to half of the window. A pointer press lets the keys go under the
//   header for it; a keyboard press keeps the focused key's bottom edge in sight below the header (WCAG 2.4.11).
// - The pressed key above the window's bottom (a keyboard press while the browser's own focus scroll is still under
//   way), never with its top under the header.
// A panel taller than the room shows its start, and the rest is a scroll away. The page scrolls up only for a docked
// panel whose start is above the header's line (the browser's own focus scroll, Tab, can leave it there): back down to
// it, as far as keeping the pressed key 8 px above the window's bottom allows. Its start goes under the header only
// for the last aim.
export const panelScroll = ({
  panelTop, panelBottom, firstBottom = panelBottom, keyTop = panelTop, pressedTop = keyTop, pressedBottom = pressedTop,
  view, pad = 0, margin = 16, byPointer = false,
}) => Math.max(
  Math.min(0, Math.max(panelTop - pad, pressedBottom + 8 - view)),
  Math.min(panelBottom + margin - view, keyTop - pad, panelTop - pad),
  Math.min(firstBottom + margin - view, panelTop - pad, byPointer ? Infinity : pressedBottom - pad),
  Math.min(pressedBottom + 8 - view, pressedTop - pad),
);

// A press from a mouse, a finger or a pen, told apart from one from a keyboard or an assistive technology, which
// clicks with no pointer: React Aria's rule (isVirtualClick). Mostly a click's detail (0 from Enter or Space), but
// JAWS and NVDA in Firefox click with a detail of 1 (Firefox marks them mozInputSource 0), and TalkBack's clicks
// carry a pointerType and buttons 1 (a finger's click has buttons 0).
export const fromPointer = (e) => {
  const n = e?.nativeEvent ?? e ?? {};
  if (n.mozInputSource === 0 && n.isTrusted) return false;
  if (n.pointerType && typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent)) {
    return !(n.type === 'click' && n.buttons === 1);
  }
  return n.detail > 0 || Boolean(n.pointerType);
};

// From 1280 px the panel is docked beside the controller (position: absolute in GamepadScene.css), as tall as the scene:
// a press from a pointer never moves the page there, so the next key stays under it (on a short laptop window the
// story's last lines may then be a scroll away, like the scene's own bottom). A press from a keyboard or a screen
// reader has no pointer to lose: it scrolls by the same rule as below 1280 px, so the story's end comes into view with
// the keys still in sight. Smooth under the page's scroll-behavior (instant under reduced motion).
const revealPanel = (panel, key, byPointer) => {
  if (!panel || typeof window.scrollBy !== 'function') return;
  const docked = window.getComputedStyle(panel).position === 'absolute';
  if (docked && byPointer) return;
  const p = panel.getBoundingClientRect();
  const pressed = key?.isConnected ? key.getBoundingClientRect() : null;
  const keys = pressed ? [...(key.closest('.gamepad-scene-pad')?.querySelectorAll('button') ?? [key])] : [];
  const by = panelScroll({
    panelTop: p.top,
    panelBottom: p.bottom,
    firstBottom: panel.querySelector('.gamepad-story-part')?.getBoundingClientRect().bottom ?? p.bottom,
    keyTop: keys.length ? Math.min(...keys.map((b) => b.getBoundingClientRect().top)) : p.top,
    pressedTop: pressed?.top ?? p.top,
    pressedBottom: pressed?.bottom ?? p.top,
    view: window.innerHeight,
    pad: parseFloat(window.getComputedStyle(document.documentElement).scrollPaddingTop) || 0,
    margin: docked ? 0 : 16, // the docked panel's hard shadow is on its left
    byPointer,
  });
  if (by !== 0) window.scrollBy({ top: by });
};

const GamepadScene = ({ mode = 'calm', className = '', attract = true }) => {
  const reduced = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const [touched, setTouched] = useState(false);
  const [demo, setDemo] = useState(false); // the attract mode is showing a card (told by the scene, only on a change)
  const takenOverRef = useRef(false); // the visitor has pressed something: no attract mode again in this page view
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const ids = Object.fromEntries(['run', 'top', 'hl', 'well', 'glass', 'sheen', 'clip', 'dots'].map((n) => [n, `gamepad-${n}-${uid}`]));
  const boxRef = useRef(null);
  const canvasRef = useRef(null);
  const lightRef = useRef(null);
  const padRef = useRef(null);
  const sceneRef = useRef(null);
  const pausedRef = useRef(paused);
  const pressedRef = useRef(null); // the key that started the story: focus goes back to it when the story closes
  const panelRef = useRef(null);
  const pointerRef = useRef(false); // the press came from a mouse or a finger (revealPanel)
  const { story, wins, play, close } = useGamepadStory({ reduced });
  const [soundOn, setSoundOn] = useState(readSoundOn);
  const soundRef = useRef(null);
  if (!soundRef.current) soundRef.current = createGamepadSound();
  const sound = soundOn ? soundRef.current : null;
  useEffect(() => () => soundRef.current?.close(), []);

  // A story's end gets its jingle once (a story replaced before its end never gets one)
  const cheered = useRef(null);
  useEffect(() => {
    if (story && story.step >= LAST_STEP && cheered.current !== story.id) {
      cheered.current = story.id;
      sound?.levelUp(story.group);
    }
  }, [story, sound]);

  // Below 1280 px the panel opens under the scene, often under the fold (at 1024 x 768 only its top edge showed): with
  // each press, the page scrolls to show it, as far as the controller's keys allow (revealPanel; from 1280 px only for
  // a keyboard's press). Focus stays on the key. A panel already in view does not move the page.
  useEffect(() => {
    if (story?.id) revealPanel(panelRef.current, pressedRef.current, pointerRef.current);
  }, [story?.id]);

  useEffect(() => {
    const scene = createScene({
      box: boxRef.current, canvas: canvasRef.current, light: lightRef.current, pad: padRef.current, mode, still: reduced, paused: pausedRef.current,
      attract: attract && !takenOverRef.current, onAttract: setDemo,
    });
    sceneRef.current = scene;
    return () => {
      scene.destroy();
      sceneRef.current = null;
    };
  }, [mode, reduced, attract]);

  useEffect(() => {
    pausedRef.current = paused;
    sceneRef.current?.setPaused(paused);
  }, [paused]);

  // The visitor's first press ends the attract mode for good. The answer is the card the press squashed, if it did
  const takeOver = (key) => {
    if (takenOverRef.current) return null;
    takenOverRef.current = true;
    setDemo(false);
    return sceneRef.current?.endAttract(key) ?? null;
  };

  const press = (kind, key, byPointer = false) => {
    pressedRef.current = key;
    pointerRef.current = byPointer;
    setTouched(true);
    sound?.key(key?.dataset?.key);
    const squashed = takeOver(key?.dataset?.key);
    // A squashed card opens its own story; any other press plays as always
    if (squashed) play(squashed.kind, squashed.item);
    else play(kind);
  };
  const closeStory = () => {
    close();
    pressedRef.current?.focus?.();
  };

  // The controller turns a little toward a mouse over the scene (--look-x and --look-y, -1 to 1 from the box's centre,
  // on the parts that turn: setTurn; browsers send pointer moves once a frame at most, and CSS eases the turn). Not
  // for a finger (a tap is not a look), not under reduced motion
  const look = (at) => {
    if (padRef.current) setTurn(padRef.current, 'look', at);
  };
  useEffect(() => { if (reduced) look(null); }, [reduced]);

  // The panel is outside the scene's box: below 1280 px it opens under the box, and the box keeps its shape (the
  // controller stays under the visitor's pointer, nothing in the box is cut off). From 1280 px it is docked to the
  // box's right edge, as tall as the box (GamepadScene.css). Escape closes it from anywhere in the wrapper.
  return (
    <div className="gamepad-scene-wrap" onKeyDown={(e) => { if (e.key === 'Escape' && story) closeStory(); }}>
      <div
        ref={boxRef}
        className={`gamepad-scene${reduced ? ' is-still' : ''}${story ? ' has-story' : ''}${className ? ` ${className}` : ''}`}
        onPointerMove={(e) => {
          if (reduced || e.pointerType !== 'mouse') return;
          const r = e.currentTarget.getBoundingClientRect();
          if (!r.width || !r.height) return;
          look({ x: clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1), y: clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1) });
        }}
        onPointerLeave={() => look(null)}
      >
        <canvas ref={lightRef} className="gamepad-scene-light" aria-hidden="true" />
        <canvas ref={canvasRef} className="gamepad-scene-texts" aria-hidden="true" />
        {/* Says what a press will do, in words and icon, like the headline rotator's Pause / Play beside it.
            No aria-pressed: with a label that changes, "Play animation, pressed" would contradict itself.
            First in the box, as it is on screen (top left), so the keyboard reaches it before the keys. */}
        <div className="gamepad-scene-controls">
          {!reduced && (
            <button
              type="button"
              className={`gamepad-scene-toggle${paused ? ' is-paused' : ''}`}
              onClick={() => setPaused((p) => !p)}
            >
              {paused ? <PlayGlyph /> : <PauseGlyph />}
              {paused ? 'Play animation' : 'Pause animation'}
            </button>
          )}
          {/* Sound is not motion: this one stays under reduced motion too */}
          <button
            type="button"
            className={`gamepad-scene-toggle${soundOn ? '' : ' is-muted'}`}
            onClick={() => setSoundOn((on) => { saveSoundOn(!on); return !on; })}
          >
            <SoundGlyph muted={!soundOn} />
            {soundOn ? 'Mute sounds' : 'Unmute sounds'}
          </button>
        </div>
        <Gamepad
          ref={padRef} ids={ids} onPress={press} onTakeOver={() => takeOver('pad')} hint={!touched} sound={sound} story={story}
          wins={wins} demo={demo} paused={paused} onPause={reduced ? null : () => setPaused((p) => !p)}
        />
      </div>
      <GamepadStory key={story?.id} ref={panelRef} story={story} onClose={closeStory} />
      {/* The start and the end of each story, for screen readers (the panel itself is not read out as it changes) */}
      <p className="gamepad-scene-status" role="status">{announcementOf(story)}</p>
    </div>
  );
};

export default GamepadScene;
