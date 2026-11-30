import React, { useEffect, useId, useRef, useState } from 'react';
import './GamepadScene.css';

// The home page's Level Up band (LevelUpBand.jsx): an original retro gamepad in the Level Up colours whose
// buttons carry code symbols, with code, 0s and 1s, SQL and "level up" messages rising from it into a soft light.
// In a wide box the messages also tell what studying here leads to: work done, problems solved.
//
// Secondary to the headline, and gentle by design:
// - Drawn on a canvas plus a small inline SVG, never an image, so the h1 stays the Largest Contentful Paint.
// - The box has a fixed aspect ratio, so nothing around it moves while it draws or resizes.
// - "calm" (the default): fewer, slower, smaller and dimmer particles, and a softer light, than "lively".
// - WCAG 2.2.2: a visible button that says what it will do, "Pause animation" or "Play animation", with a
//   matching icon (the state is in the words, not only in a colour; the name always equals the text).
// - WCAG 2.3.1: nothing flashes. The light only "breathes" over about 16 s; a key press lights one key for
//   220 ms at most once every 3 s.
// - prefers-reduced-motion: one still picture, no loop, no button (it follows the setting if it changes).
// - Light on the processor: it moves every frame but draws at most 30 times a second; the light and its rays are
//   drawn once per size into a canvas of their own; each text is measured once; no blurred shadows.
// - Stops while it is off screen or the tab is hidden; devicePixelRatio capped at 2 and followed when it changes
//   (a window moved to another screen); every listener, observer and frame is removed on unmount.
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
const WIDE_MESSAGES = RESULTS.flatMap((line, i) => [line, MESSAGES[i % MESSAGES.length]]);
const WIDE_PX = 640; // from this box width, the longer lines join in
const CODE = ['SELECT * FROM skills', 'WHERE level > 1', 'INSERT INTO resume', 'UPDATE career SET level = level + 1', 'JOIN certifications', 'ORDER BY xp DESC', 'COMMIT;', 'GROUP BY domain', 'aws s3 sync', 'git push', 'npm run build', 'if (ready) deploy()', 'chmod +x', '200 OK'];
const COLOURS = ['#fde047', '#67e8f9', '#f472b6', '#a78bfa', '#4ade80', '#f2f5f9'];
const KEYS = ['a', 'b', 'run', 'sql', 'pad'];
const PRESS_MS = 220;
const MSG_HOLD = 0.14; // the share of a message's life it spends still above the pad (about 1.3 s)

// calm: a third fewer bits, messages half as often, everything a little smaller and dimmer.
// light: how bright the white-cyan core of the light is. In calm mode it stays below the headline and the buttons,
// so the eye goes to the words first.
const MODES = {
  calm: { bitEvery: 260, msgEvery: 3200, size: 0.82, dim: 0.6, light: 0.55, msgs: 3, bits: 26 },
  lively: { bitEvery: 150, msgEvery: 1700, size: 1, dim: 1, light: 1, msgs: 6, bits: 46 },
};

const MSG_FONT = '"Pixelify Sans", "IBM Plex Sans", sans-serif';
const CODE_FONT = '"IBM Plex Mono", ui-monospace, monospace';
// Text is set at one size and scaled to each part's size, so the font is parsed once, not once per text per frame
const BASE_PX = 32;
const FONTS = { msg: `700 ${BASE_PX}px ${MSG_FONT}`, code: `500 ${BASE_PX}px ${CODE_FONT}`, bit: `500 ${BASE_PX}px ${CODE_FONT}` };
const DRAW_EVERY = 1000 / 30 - 1; // ms: at most 30 drawings a second, whatever the screen's refresh rate
const LIGHT_PAD = 0.05; // the light's own canvas is this much larger on every side, so its "breathing" never shows an edge
const REDUCE = '(prefers-reduced-motion: reduce)';

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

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
export function createScene({ box, canvas, pad, mode = 'calm', still = false, paused = false }) {
  let ctx = null;
  try {
    ctx = canvas?.getContext ? canvas.getContext('2d') : null;
  } catch {
    ctx = null;
  }
  if (!ctx) return { setPaused() {}, destroy() {} };

  const m = MODES[mode] || MODES.calm;
  const rand = seeded(20261130);
  const keys = KEYS.map((name) => box.querySelector(`[data-key="${name}"]`));
  const pressed = new Map(); // key element -> time to let go
  const canLoop = typeof window.requestAnimationFrame === 'function';
  let w = 0;
  let h = 0;
  let dpr = 1;
  let wide = 1; // how much wider than 4:3 the box is (1 to 2): a wide box fans the code out further and gets more of it
  let padTop = 0.6; // where code leaves the pad: just under its top edge, so it rises from behind it
  let padEdge = 0.56; // the pad's top edge: messages start just above it, whole and readable
  let parts = [];
  let last = 0;
  let drawnAt = -1e9;
  let lightLayer = null; // { canvas, ctx } holding the light; false where none can be made (then it is drawn each time)
  let sinceBit = 0;
  let sinceMsg = m.msgEvery * 0.7;
  let nextMsg = 0;
  let onScreen = true;
  let hidden = typeof document !== 'undefined' && document.hidden;
  let frame = 0;
  let alive = true;

  const animating = () => alive && canLoop && !still && !paused && onScreen && !hidden;

  const measure = () => {
    const b = box.getBoundingClientRect();
    w = b.width;
    h = b.height;
    wide = h ? clamp(w / (h * (4 / 3)), 1, 2) : 1;
    const p = pad?.getBoundingClientRect();
    if (p && h) {
      padEdge = (p.top - b.top) / h;
      padTop = (p.top - b.top + p.height * 0.08) / h;
    }
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    paintLightLayer();
  };

  const press = (index) => {
    const key = keys[index % keys.length];
    if (!key) return;
    key.classList.add('is-pressed');
    pressed.set(key, performance.now() + PRESS_MS);
  };
  const letGo = (now) => {
    for (const [key, until] of pressed) {
      if (now === undefined || now >= until) {
        key.classList.remove('is-pressed');
        pressed.delete(key);
      }
    }
  };

  // quiet: no key press (the first frame and the still picture press nothing)
  const spawn = (kind, p = 0, quiet = false) => {
    let text;
    let colour;
    if (kind === 'msg') {
      const pool = w >= WIDE_PX ? WIDE_MESSAGES : MESSAGES;
      text = pool[nextMsg % pool.length];
      colour = COLOURS[nextMsg % COLOURS.length];
      if (!quiet && animating()) press(nextMsg);
      nextMsg += 1;
    } else if (kind === 'code') {
      text = CODE[Math.floor(rand() * CODE.length)];
      colour = '#a3b1c6';
    } else {
      text = (rand() < 0.5 ? '0' : '1') + (rand() < 0.4 ? (rand() < 0.5 ? '0' : '1') : '');
      colour = rand() < 0.5 ? '#38bdf8' : '#8b5cf6';
    }
    parts.push({
      kind, text, colour, p,
      // Messages leave from above the pad; code and bits fan out wider in a wide box
      x0: 0.5 + (rand() * 2 - 1) * (kind === 'msg' ? 0.24 / wide : 0.24 * (1 + (wide - 1) * 0.5)), rise: rand() * 0.04,
      x1: 0.5 + (rand() * 2 - 1) * 0.03, y1: 0.17 + rand() * 0.03,
      sway: (rand() * 2 - 1) * 0.06, phase: rand() * 6.28,
      life: kind === 'msg' ? 9000 : 6500 + rand() * 3500,
    });
  };

  // A full scene at once: the first frame, and the still picture for reduced motion
  const fill = () => {
    parts = [];
    nextMsg = 0;
    const msgs = m.msgs + (wide >= 1.5 ? 1 : 0);
    for (let i = 0; i < msgs; i++) spawn('msg', 0.08 + i * (0.9 / msgs), true);
    for (let j = 0; j < Math.round(m.bits * wide); j++) spawn(rand() < 0.3 ? 'code' : 'bit', rand() * 0.95, true);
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

  // Drawn once per size, into a canvas of its own with a margin, so a frame only copies it
  const paintLightLayer = () => {
    if (lightLayer === null) {
      try {
        const c = document.createElement('canvas');
        const lc = c.getContext('2d');
        lightLayer = lc ? { canvas: c, ctx: lc } : false;
      } catch {
        lightLayer = false;
      }
    }
    if (!lightLayer || !w || !h) return;
    const pw = w * LIGHT_PAD;
    const ph = h * LIGHT_PAD;
    lightLayer.canvas.width = Math.max(1, Math.round((w + 2 * pw) * dpr));
    lightLayer.canvas.height = Math.max(1, Math.round((h + 2 * ph) * dpr));
    lightLayer.ctx.setTransform(dpr, 0, 0, dpr, pw * dpr, ph * dpr);
    paintLight(lightLayer.ctx, -pw, -ph, w + pw, h + ph);
  };

  // The light "breathes": it grows and shrinks by 4% around its centre, which leaves the rays where they are
  const drawLight = (t) => {
    const lx = w / 2;
    const ly = h * 0.17;
    const pw = w * LIGHT_PAD;
    const ph = h * LIGHT_PAD;
    const breathe = still ? 1 : 1 + 0.04 * Math.sin(t / 2600);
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
    const unit = clamp(w / 900, 0.62, 1.25) * m.size;
    const msgUnit = Math.max(unit, 0.6); // in a small box the messages stay readable as they leave the pad
    const maxHalf = w / 2 - 8; // half the widest a text may be: the box less 8 px on each side
    parts.sort((a, b) => b.p - a.p);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // A crisp one-pixel shadow under the messages instead of a glow: sharper lettering, and cheap to draw
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowColor = '#0b1220';
    let font = '';
    for (const q of parts) {
      // A message first holds above the pad, whole and readable, then rises; code rises at once.
      // Quick off the pad, slow into the distance.
      const go = q.kind === 'msg' ? Math.max(0, (q.p - MSG_HOLD) / (1 - MSG_HOLD)) : q.p;
      const e = 1 - (1 - go) ** 2.2;
      const y0 = q.kind === 'msg' ? padEdge - 0.04 : padTop + q.rise;
      const x = (q.x0 + (q.x1 - q.x0) * e + Math.sin(q.phase + q.p * 5) * q.sway * (1 - e)) * w;
      const y = (y0 + (q.y1 - y0) * e) * h;
      const scale = 1 - 0.86 * e;
      const alpha = Math.min(1, q.p * 10) * (1 - q.p) ** 0.7 * m.dim;
      let px = (q.kind === 'msg' ? 27 * msgUnit : (q.kind === 'code' ? 15 : 14) * unit) * scale;
      if (px < 2.5 || alpha < 0.02) continue;
      if (FONTS[q.kind] !== font) {
        font = FONTS[q.kind];
        ctx.font = font;
      }
      // Width per pixel of size, measured once (and again when the real font arrives: onFonts)
      if (q.w1 == null) q.w1 = ctx.measureText(q.text).width / BASE_PX;
      let half = (q.w1 * px) / 2 + 4;
      if (half > maxHalf && q.w1 > 0) {
        // Too wide for a small box (a long message on a narrow phone): drawn smaller, so it is never cut off
        px = ((maxHalf - 4) * 2) / q.w1;
        half = maxHalf;
        if (px < 2.5) continue;
      }
      ctx.globalAlpha = q.kind === 'msg' ? Math.min(1, alpha / m.dim) * (0.55 + 0.45 * m.dim) : alpha * 0.8;
      ctx.fillStyle = q.colour;
      ctx.shadowOffsetY = q.kind === 'msg' ? Math.round(dpr) : 0; // shadow offsets are in device pixels
      const s = px / BASE_PX;
      const cx = Math.max(half, Math.min(w - half, x));
      ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * cx, dpr * y);
      ctx.fillText(q.text, 0, 0);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;
    ctx.shadowOffsetY = 0;
    ctx.shadowColor = 'transparent';
  };

  const step = (t) => {
    frame = 0;
    if (!alive) return;
    const dt = Math.min(64, t - (last || t));
    last = t;
    sinceBit += dt;
    sinceMsg += dt;
    if (sinceBit > m.bitEvery / wide) { sinceBit = 0; spawn(rand() < 0.3 ? 'code' : 'bit'); }
    if (sinceMsg > m.msgEvery) { sinceMsg = 0; spawn('msg'); }
    for (let i = parts.length - 1; i >= 0; i--) {
      parts[i].p += dt / parts[i].life;
      if (parts[i].p >= 1) parts.splice(i, 1);
    }
    letGo(t);
    // Everything moves every frame; a picture is drawn at most 30 times a second (60, 120 Hz screens alike)
    if (t - drawnAt >= DRAW_EVERY) {
      drawnAt = t;
      draw(t);
    }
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
    letGo();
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
      onScreen = entry.isIntersecting;
      sync();
    });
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
    if (!frame) draw(last);
  };
  document.fonts?.load?.(`700 16px ${MSG_FONT}`).then(onFonts, () => {});
  document.fonts?.ready?.then(onFonts, () => {});

  measure();
  fill();
  draw(0);
  sync();

  return {
    setPaused(next) {
      paused = Boolean(next);
      sync();
    },
    destroy() {
      alive = false;
      if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
      letGo();
      resizeObserver?.disconnect();
      if (!resizeObserver) window.removeEventListener('resize', onResize);
      intersectionObserver?.disconnect();
      dprQuery?.removeEventListener?.('change', onDpr);
      document.removeEventListener('visibilitychange', onVisibility);
    },
  };
}

// An original drawing: pixel steps, flat colour bands and a hard violet shadow
const Gamepad = React.forwardRef(({ gradientId }, ref) => (
  <svg
    ref={ref}
    className="gamepad-scene-pad"
    viewBox="0 0 320 150"
    role="img"
    aria-label="Retro game controller"
  >
    <defs>
      <linearGradient id={gradientId} x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stopColor="#8b5cf6" />
        <stop offset=".5" stopColor="#ec4899" />
        <stop offset="1" stopColor="#22d3ee" />
      </linearGradient>
    </defs>
    <g shapeRendering="crispEdges">
      <path d="M22 14H310V22H318V134H310V142H22V134H14V22H22Z" fill="#3b1d8f" />
      <path d="M16 8H304V16H312V126H304V134H16V126H8V16H16Z" fill="#1c2444" />
      <rect x="16" y="8" width="288" height="8" fill={`url(#${gradientId})`} />
      <path d="M28 28H292V34H298V114H292V120H28V114H22V34H28Z" fill="#0e1528" />
      <g className="gamepad-key" data-key="pad">
        <rect x="60" y="46" width="24" height="64" fill="#33456f" />
        <rect x="40" y="66" width="64" height="24" fill="#33456f" />
        <rect x="60" y="46" width="24" height="4" fill="#4b6096" />
        <rect x="40" y="66" width="20" height="4" fill="#4b6096" />
        <rect x="84" y="66" width="20" height="4" fill="#4b6096" />
        <rect x="66" y="72" width="12" height="12" fill="#1c2444" />
      </g>
      <g className="gamepad-key" data-key="sql">
        <rect x="126" y="86" width="30" height="14" fill="#a78bfa" />
        <rect x="126" y="96" width="30" height="4" fill="#6d4fd6" />
      </g>
      <g className="gamepad-key" data-key="run">
        <rect x="164" y="86" width="30" height="14" fill="#4ade80" />
        <rect x="164" y="96" width="30" height="4" fill="#1f9d57" />
      </g>
      <g className="gamepad-key" data-key="b">
        <path d="M226 68H250V74H256V98H250V104H226V98H220V74H226Z" fill="#f472b6" />
        <path d="M220 94H256V98H250V104H226V98H220Z" fill="#be3b84" />
      </g>
      <g className="gamepad-key" data-key="a">
        <path d="M266 44H290V50H296V74H290V80H266V74H260V50H266Z" fill="#67e8f9" />
        <path d="M260 70H296V74H290V80H266V74H260Z" fill="#1aa5bd" />
      </g>
    </g>
    <text x="160" y="52" fontSize="15" fill={`url(#${gradientId})`} letterSpacing="1">LEVEL UP</text>
    <text x="72" y="57" fontSize="10" fill="#dbe5f3">++</text>
    <text x="72" y="100" fontSize="10" fill="#dbe5f3">--</text>
    <text x="50" y="79" fontSize="11" fill="#dbe5f3">&lt;</text>
    <text x="94" y="79" fontSize="11" fill="#dbe5f3">&gt;</text>
    <text x="141" y="92" fontSize="9" fill="#0b1220">SQL</text>
    <text x="179" y="92" fontSize="9" fill="#0b1220">RUN</text>
    <text x="238" y="84" fontSize="14" fill="#0b1220">{'{ }'}</text>
    <text x="278" y="60" fontSize="13" fill="#0b1220">&lt;/&gt;</text>
  </svg>
));
Gamepad.displayName = 'Gamepad';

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

const GamepadScene = ({ mode = 'calm', className = '' }) => {
  const reduced = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const gradientId = `gamepad-run-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const boxRef = useRef(null);
  const canvasRef = useRef(null);
  const padRef = useRef(null);
  const sceneRef = useRef(null);
  const pausedRef = useRef(paused);

  useEffect(() => {
    const scene = createScene({
      box: boxRef.current, canvas: canvasRef.current, pad: padRef.current, mode, still: reduced, paused: pausedRef.current,
    });
    sceneRef.current = scene;
    return () => {
      scene.destroy();
      sceneRef.current = null;
    };
  }, [mode, reduced]);

  useEffect(() => {
    pausedRef.current = paused;
    sceneRef.current?.setPaused(paused);
  }, [paused]);

  return (
    <div ref={boxRef} className={`gamepad-scene${reduced ? ' is-still' : ''}${className ? ` ${className}` : ''}`}>
      <canvas ref={canvasRef} aria-hidden="true" />
      <Gamepad ref={padRef} gradientId={gradientId} />
      {/* Says what a press will do, in words and icon, like the headline rotator's Pause / Play beside it.
          No aria-pressed: with a label that changes, "Play animation, pressed" would contradict itself. */}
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
    </div>
  );
};

export default GamepadScene;
