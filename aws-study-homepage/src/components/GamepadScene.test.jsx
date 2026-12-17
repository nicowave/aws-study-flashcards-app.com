import { Profiler, StrictMode } from 'react';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act, fireEvent, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import GamepadScene, { COURSE_CALLS, WIDE_MESSAGES } from './GamepadScene';
import { goToRows } from '../data/goTo';
import { BAND_COLOURS, CARD_LABEL, cardAt } from './problemCards';
import { AUTOMATIONS, INVESTIGATIONS } from '../data/gamepadStories';

// jsdom cannot draw, so these tests hand the scene a pretend 2D context and drive the animation frames
// by hand: every requestAnimationFrame callback waits in `frames` until a test runs it.
let frames;
let ctx;
let observers;

// The pretend context also keeps what a test needs to look at: each text drawn with the transform it was drawn
// with (`drawn`), each rectangle filled with a colour (`rects`), and every shadow blur asked for (`blurs`).
const fakeContext = () => {
  const c = {
    transform: [1, 0, 0, 1, 0, 0],
    drawn: [],
    rects: [],
    blurs: [],
    clearRect: vi.fn(), beginPath: vi.fn(), moveTo: vi.fn(), lineTo: vi.fn(), stroke: vi.fn(),
    save: vi.fn(), restore: vi.fn(), translate: vi.fn(), scale: vi.fn(), drawImage: vi.fn(),
    measureText: vi.fn(() => ({ width: 40 })),
    createRadialGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
  };
  c.setTransform = vi.fn((...m) => { c.transform = m; });
  c.fillRect = vi.fn((x, y, w, h) => { if (typeof c.fillStyle === 'string') c.rects.push({ x, y, w, h, fill: c.fillStyle, alpha: c.globalAlpha }); });
  c.fillText = vi.fn((text) => { c.drawn.push({ text, transform: c.transform, font: c.font, alpha: c.globalAlpha }); });
  Object.defineProperty(c, 'shadowBlur', { get: () => c.blurs.at(-1) ?? 0, set: (v) => { c.blurs.push(v); } });
  return c;
};

class FakeIntersectionObserver {
  constructor(callback, options) { this.callback = callback; this.options = options; this.disconnect = vi.fn(); observers.intersection.push(this); }
  observe() {}
  unobserve() {}
}
class FakeResizeObserver {
  constructor(callback) { this.callback = callback; this.disconnect = vi.fn(); observers.resize.push(this); }
  observe() {}
  unobserve() {}
}

// Every media query the scene makes, so a test can say one of them changed
let queries;
const mediaQueries = (reduced) => vi.spyOn(window, 'matchMedia').mockImplementation((query) => {
  const mq = {
    matches: reduced && query.includes('reduce'), media: query, onchange: null, listeners: [],
    addListener() {}, removeListener() {},
    addEventListener: vi.fn((type, fn) => { mq.listeners.push(fn); }),
    removeEventListener: vi.fn((type, fn) => { mq.listeners = mq.listeners.filter((f) => f !== fn); }),
    dispatchEvent() { return false; },
  };
  queries.push(mq);
  return mq;
});
const box = (width, height) => ({ x: 0, y: 0, top: 0, left: 0, right: width, bottom: height, width, height });
const rect = (left, top, width, height) => ({ x: left, y: top, left, top, width, height, right: left + width, bottom: top + height });
// A real layout, element by element: the box, the controller (its top edge is the card slot's bottom) and the Pause / Mute
// row (6 px under it is the slot's top). The default is a 390 px phone's: a 342 x 256.5 box
const layoutRects = ({ scene = rect(0, 0, 342, 256.5), pad = rect(45, 117.3, 252, 120.6), controls = rect(8, 11, 200, 28) } = {}) => {
  HTMLElement.prototype.getBoundingClientRect.mockImplementation(function where() {
    if (this.classList.contains('gamepad-scene-pad')) return pad;
    if (this.classList.contains('gamepad-scene-controls')) return controls;
    return scene;
  });
};
const runFrame = (t) => act(() => { const cb = frames.pop(); cb?.(t); });
const setHidden = (value) => {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => value });
  act(() => { document.dispatchEvent(new Event('visibilitychange')); });
};

beforeEach(() => {
  frames = [];
  observers = { intersection: [], resize: [] };
  queries = [];
  ctx = fakeContext();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx);
  // A 400 x 300 box: jsdom has no layout, and the scene draws nothing in an empty box
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(box(400, 300));
  vi.stubGlobal('requestAnimationFrame', vi.fn((cb) => { frames.push(cb); return frames.length; }));
  vi.stubGlobal('cancelAnimationFrame', vi.fn((id) => { frames[id - 1] = undefined; }));
  vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver);
  vi.stubGlobal('ResizeObserver', FakeResizeObserver);
  mediaQueries(false);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  delete document.hidden; // back to jsdom's own getter on the prototype
});

describe('GamepadScene', () => {
  it('shows a gamepad with a short accessible name over a decorative canvas', () => {
    const { container } = render(<GamepadScene />);
    expect(screen.getByRole('img', { name: 'Game controller' })).toBeInTheDocument();
    expect(container.querySelector('canvas.gamepad-scene-texts')).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelector('canvas.gamepad-scene-light')).toHaveAttribute('aria-hidden', 'true');
    // The first frame is drawn at once: the light and some rising text
    expect(ctx.createRadialGradient).toHaveBeenCalled();
    expect(ctx.fillText).toHaveBeenCalled();
  });

  it('keeps a full-width box on a large sharp screen within its pixel budget', () => {
    vi.stubGlobal('devicePixelRatio', 2);
    HTMLElement.prototype.getBoundingClientRect.mockReturnValue(box(2560, 560));
    const { container } = render(<GamepadScene />);
    const canvas = container.querySelector('canvas.gamepad-scene-texts');
    expect(canvas.width * canvas.height).toBeLessThanOrEqual(4.4e6 * 1.01);
    expect(canvas.width).toBeGreaterThan(2560); // still sharper than 1x
  });

  it('gives a band up to 1920 px wide its full 2x, so the lettering stays crisp on the common laptop and desktop widths', () => {
    vi.stubGlobal('devicePixelRatio', 2);
    for (const [width, height] of [[1512, 576], [1728, 560], [1920, 560]]) {
      HTMLElement.prototype.getBoundingClientRect.mockReturnValue(box(width, height));
      const { container, unmount } = render(<GamepadScene />);
      expect(container.querySelector('canvas.gamepad-scene-texts').width).toBe(width * 2);
      unmount();
    }
  });

  it('caps the canvas resolution at twice its size, however dense the screen', () => {
    vi.stubGlobal('devicePixelRatio', 3);
    const { container } = render(<GamepadScene />);
    const canvas = container.querySelector('canvas.gamepad-scene-texts');
    expect(canvas.width).toBe(800);
    expect(canvas.height).toBe(600);
  });

  it('animates until Pause animation is pressed, then says Play animation until it is pressed again', async () => {
    const user = userEvent.setup();
    render(<GamepadScene />);
    expect(requestAnimationFrame).toHaveBeenCalledTimes(1);

    runFrame(16);
    runFrame(32);
    expect(requestAnimationFrame).toHaveBeenCalledTimes(3); // each frame asks for the next

    await user.click(screen.getByRole('button', { name: 'Pause animation' }));
    // The words say what a press will do now, and they are the button's name (WCAG 2.5.3)
    const play = screen.getByRole('button', { name: 'Play animation' });
    expect(play).toHaveTextContent('Play animation');
    expect(play).not.toHaveAttribute('aria-pressed');
    expect(screen.queryByRole('button', { name: 'Pause animation' })).not.toBeInTheDocument();
    expect(cancelAnimationFrame).toHaveBeenCalled();
    expect(frames.filter(Boolean)).toHaveLength(0); // nothing left waiting

    await user.click(play);
    expect(screen.getByRole('button', { name: 'Pause animation' })).toHaveTextContent('Pause animation');
    expect(screen.queryByRole('button', { name: 'Play animation' })).not.toBeInTheDocument();
    expect(frames.filter(Boolean)).toHaveLength(1); // running again
  });

  it('moves every frame but draws at most 30 times a second, measuring each text once and the light not at all', () => {
    render(<GamepadScene />);
    runFrame(1000); // the loop's first frame draws
    const drawn = ctx.clearRect.mock.calls.length;
    const measured = ctx.measureText.mock.calls.length;
    const texts = ctx.fillText.mock.calls.length;
    const lights = ctx.createRadialGradient.mock.calls.length;

    for (let t = 1016.7; t < 1200; t += 16.7) runFrame(t); // 11 frames of a 60 Hz screen
    const draws = ctx.clearRect.mock.calls.length - drawn;
    expect(draws).toBeGreaterThanOrEqual(5);
    expect(draws).toBeLessThanOrEqual(6);
    expect(frames.filter(Boolean)).toHaveLength(1); // still running

    // The texts drawn again are not measured again, and the light is not drawn again: it has a canvas of its own
    expect(ctx.measureText.mock.calls.length - measured).toBeLessThan(ctx.fillText.mock.calls.length - texts);
    expect(ctx.createRadialGradient.mock.calls.length).toBe(lights);
    expect(ctx.drawImage).not.toHaveBeenCalled();
    // Crisp lettering: no blurred glow
    expect(ctx.blurs.every((b) => b === 0)).toBe(true);
  });

  it('draws a text too wide for a narrow box smaller, so none is cut off at the sides', () => {
    // A 200 x 150 box, and texts 40 px wide per letter at the size the scene measures them at.
    // The scene sets text at one size and scales it with the transform: a text's width on screen is
    // its measured width times that scale (transform[0]; the pixel ratio is 1 here).
    HTMLElement.prototype.getBoundingClientRect.mockReturnValue(box(200, 150));
    ctx.measureText.mockImplementation((text) => ({ width: text.length * 40 }));
    render(<GamepadScene mode="lively" attract={false} />);
    expect(ctx.drawn.some(({ text }) => text.startsWith('Automate redundant process'))).toBe(true);
    for (const { text, transform } of ctx.drawn) {
      const half = (text.length * 40 * transform[0]) / 2;
      const x = transform[4];
      expect(x - half).toBeGreaterThanOrEqual(0);
      expect(x + half).toBeLessThanOrEqual(200);
    }
  });

  it('in a wide box also tells what studying leads to, in longer lines; a narrow box keeps to the short messages', () => {
    const results = (drawn) => drawn.map(({ text }) => text).filter((text) => /\.\.\. [A-Z ]+!$/.test(text));
    const play = () => { for (let t = 0; t < 20000; t += 34) runFrame(t); };

    HTMLElement.prototype.getBoundingClientRect.mockReturnValue(box(1200, 460));
    const wide = render(<GamepadScene mode="lively" attract={false} />);
    play();
    expect(results(ctx.drawn)).toContain('GDP analysis of 7 developing countries... DONE!');
    expect(new Set(results(ctx.drawn)).size).toBeGreaterThan(3);
    expect(ctx.drawn.some(({ text }) => text === 'Level Unlocked!')).toBe(true); // the short ones stay, in between
    wide.unmount();

    ctx = fakeContext();
    HTMLCanvasElement.prototype.getContext.mockReturnValue(ctx);
    HTMLElement.prototype.getBoundingClientRect.mockReturnValue(box(400, 300));
    frames = [];
    render(<GamepadScene mode="lively" attract={false} />);
    play();
    expect(ctx.drawn.some(({ text }) => text === 'Level Unlocked!')).toBe(true);
    expect(results(ctx.drawn)).toEqual([]);
  });

  it('paints the light once, on its own canvas under the texts, 10% larger than the box at one pixel per pixel', () => {
    vi.stubGlobal('devicePixelRatio', 2);
    const { container } = render(<GamepadScene />);
    const [light, texts] = container.querySelectorAll('canvas');
    expect(light).toHaveClass('gamepad-scene-light'); // first: under the texts
    expect(texts).toHaveClass('gamepad-scene-texts');
    expect([light.width, light.height]).toEqual([440, 330]); // (400 x 300) x 1.1, at 1x whatever the screen
    expect([texts.width, texts.height]).toEqual([800, 600]);
    const gradients = ctx.createRadialGradient.mock.calls.length;
    runFrame(1000);
    const early = light.style.transform;
    for (let t = 1034; t < 3000; t += 34) runFrame(t);
    expect(ctx.createRadialGradient.mock.calls.length).toBe(gradients);
    // It breathes by a scale set with each drawing (at most 30 a second), 4% either way at most
    expect(early).toMatch(/^scale\(/);
    expect(light.style.transform).not.toBe(early);
    const scale = Number(/scale\(([\d.]+)\)/.exec(light.style.transform)[1]);
    expect(Math.abs(scale - 1)).toBeLessThanOrEqual(0.04);
  });

  it('holds the light still while paused, and at its rest size in the still picture', async () => {
    const user = userEvent.setup();
    const { container } = render(<GamepadScene />);
    const light = container.querySelector('canvas.gamepad-scene-light');
    for (let t = 1000; t < 2000; t += 34) runFrame(t);
    await user.click(screen.getByRole('button', { name: 'Pause animation' }));
    const held = light.style.transform;
    for (let t = 2000; t < 4000; t += 34) runFrame(t); // nothing waits: the loop has stopped
    expect(light.style.transform).toBe(held);

    window.matchMedia.mockRestore();
    mediaQueries(true);
    const still = render(<GamepadScene />);
    expect(still.container.querySelector('canvas.gamepad-scene-light').style.transform).toBe('');
  });

  // Every line of code heads for the same light, so in a phone's narrow box lines crossed several times a second and
  // their letters jumbled. Letter boxes: measured width x scale, 0.45 of the size above and below the middle; texts at
  // least 5 px tall count (smaller, they are texture, not words). A 0 or 1 is one or two letters; every line is longer
  const codeBoxes = (drawn) => drawn.filter((d) => !d.font.includes('Plex Sans')).map((d) => {
    const s = d.t[0];
    const px = s * 32;
    const half = (d.text.length * 18 * s) / 2;
    return { text: d.text, bit: d.text.length <= 2, a: d.alpha, px, x: d.t[4], y: d.t[5], l: d.t[4] - half, r: d.t[4] + half, t: d.t[5] - 0.45 * px, b: d.t[5] + 0.45 * px };
  });
  // Each pair of crossing texts (two 0s and 1s may meet: neither is words)
  const crossings = (drawn) => {
    const texts = codeBoxes(drawn).filter((c) => c.px >= 5);
    const found = [];
    for (let i = 0; i < texts.length; i++) {
      for (let j = i + 1; j < texts.length; j++) {
        const [one, two] = [texts[i], texts[j]];
        if (one.bit && two.bit) continue;
        if (one.r > two.l && one.l < two.r && one.b > two.t && one.t < two.b) found.push([one, two]);
      }
    }
    return found;
  };
  // How far each text's brightness moves from one drawing to the next, following it by its text and place (within
  // 4 px, and only where that finds one text)
  const worstJump = (frameTexts, keep) => {
    let followed = 0;
    let worst = 0;
    for (let i = 1; i < frameTexts.length; i++) {
      const before = codeBoxes(frameTexts[i - 1]).filter(keep);
      for (const now of codeBoxes(frameTexts[i]).filter(keep)) {
        const same = before.filter((b) => b.text === now.text && Math.hypot(b.x - now.x, b.y - now.y) < 4);
        // Past its first drawing (about 0.02): a 0 or 1 just made where another was a moment ago is not that one
        if (same.length !== 1 || Math.min(same[0].a, now.a) < 0.03) continue;
        followed += 1;
        worst = Math.max(worst, Math.abs(same[0].a - now.a));
      }
    }
    return { followed, worst };
  };

  it('draws the messages last, and code behind a message that can be read so faint it never crosses the letters', () => {
    // A wide box, the busiest case: twice the code, fanned out wider, and the long lines
    HTMLElement.prototype.getBoundingClientRect.mockReturnValue(box(1440, 549));
    ctx.measureText.mockImplementation((text) => ({ width: text.length * 18 }));
    const frameTexts = [];
    let current = null;
    ctx.clearRect.mockImplementation(() => { current = []; frameTexts.push(current); });
    ctx.fillText.mockImplementation((text) => { current?.push({ text, font: ctx.font, alpha: ctx.globalAlpha, t: [...ctx.transform] }); });
    render(<GamepadScene attract={false} />);
    for (let t = 0; t < 30000; t += 34) runFrame(t);

    let readableFrames = 0;
    for (const drawn of frameTexts) {
      const isMsg = (d) => d.font.includes('Plex Sans');
      const firstMsg = drawn.findIndex(isMsg);
      if (firstMsg === -1) continue;
      expect(drawn.slice(firstMsg).every(isMsg)).toBe(true); // nothing after the first message but messages
      // Each text's box on screen: its width is measured width x scale; its height about its size
      const boxOf = (d) => { const s = d.t[0]; return { l: d.t[4] - (d.text.length * 18 * s) / 2, r: d.t[4] + (d.text.length * 18 * s) / 2, t: d.t[5] - 16 * s, b: d.t[5] + 16 * s, s }; };
      const readable = drawn.filter((d) => isMsg(d) && d.t[0] * 32 >= 27 * 1.25 * 0.82 * 0.45 && d.alpha >= 0.5).map(boxOf);
      if (readable.length) readableFrames += 1;
      for (const code of drawn.filter((d) => !isMsg(d))) {
        const c = boxOf(code);
        const crosses = readable.some((m) => c.r > m.l && c.l < m.r && c.b > m.t && c.t < m.b);
        if (crosses) expect(code.alpha).toBeLessThanOrEqual(0.12 * 0.8 * 0.6 + 1e-9);
      }
    }
    expect(readableFrames).toBeGreaterThan(100);
  });

  it('fades code behind a message smoothly: no label jumps in brightness from one drawing to the next', () => {
    HTMLElement.prototype.getBoundingClientRect.mockReturnValue(box(1440, 549));
    ctx.measureText.mockImplementation((text) => ({ width: text.length * 18 }));
    const frameTexts = [];
    let current = null;
    ctx.clearRect.mockImplementation(() => { current = []; frameTexts.push(current); });
    ctx.fillText.mockImplementation((text) => { current?.push({ text, font: ctx.font, alpha: ctx.globalAlpha, t: [...ctx.transform] }); });
    render(<GamepadScene attract={false} />);
    for (let t = 0; t < 20000; t += 34) runFrame(t);
    // Each line of code (longer than 3 letters, so it is told apart), from one drawing to the next
    const { followed, worst } = worstJump(frameTexts, (c) => c.text.length > 3);
    expect(followed).toBeGreaterThan(1000);
    expect(worst).toBeLessThan(0.08);
  });

  it('keeps code faint across every message that can be read in the still picture, the mid-size ones too', () => {
    window.matchMedia.mockRestore();
    mediaQueries(true);
    HTMLElement.prototype.getBoundingClientRect.mockReturnValue(box(1440, 549));
    ctx.measureText.mockImplementation((text) => ({ width: text.length * 18 }));
    render(<GamepadScene />);
    const drawn = ctx.drawn.map((d) => ({ ...d, s: d.transform[0] }));
    const boxOf = (d) => ({ l: d.transform[4] - (d.text.length * 18 * d.s) / 2, r: d.transform[4] + (d.text.length * 18 * d.s) / 2, t: d.transform[5] - 16 * d.s, b: d.transform[5] + 16 * d.s });
    const full = 27 * 1.25 * 0.82;
    const messages = drawn.filter((d) => d.font.includes('Plex Sans') && d.s * 32 >= full * 0.35 && d.alpha >= 0.4).map(boxOf);
    expect(messages.length).toBeGreaterThan(1);
    for (const code of drawn.filter((d) => !d.font.includes('Plex Sans'))) {
      const c = boxOf(code);
      if (messages.some((m) => c.r > m.l && c.l < m.r && c.b > m.t && c.t < m.b)) expect(code.alpha).toBeLessThanOrEqual(0.15);
    }
  });

  // Measured over these three minutes on 2026-12-10, before the fix -> now: readable lines a drawing 2.05 -> 2.05 (390),
  // 2.02 -> 2.14 (280), 5.83 -> 6.66 (wide); lines crossing lines at any brightness 850 -> 355, 1,095 -> 589, 1,959 -> 31
  it.each([
    ['a 390 px phone', {}, 1.85, 500],
    ['a 280 px phone', { scene: rect(0, 0, 248, 248), pad: rect(18, 120, 212, 101) }, 1.85, 900],
    ['a wide box', { scene: rect(0, 0, 1408, 560), pad: rect(550, 260, 310, 200) }, 6, 300],
  ])('never jumbles code with code on %s: few lines cross, where they do the fainter is barely there, smoothly, and the code still shows', (_, layout, visible, crossed) => {
    layoutRects(layout);
    ctx.measureText.mockImplementation((text) => ({ width: text.length * 18 }));
    const frameTexts = [];
    let current = null;
    ctx.clearRect.mockImplementation(() => { current = []; frameTexts.push(current); });
    ctx.fillText.mockImplementation((text) => { current?.push({ text, font: ctx.font, alpha: ctx.globalAlpha, t: [...ctx.transform] }); });
    render(<GamepadScene attract={false} />);
    for (let t = 0; t < 180000; t += 34) runFrame(t); // three minutes

    // Where a line, or a 0 or 1, crosses a line, the fainter is at most a quarter of a line's full brightness (the
    // brightest any line was drawn); before, about 1,600 such pairs on a 390 px phone
    const full = Math.max(...frameTexts.flatMap((drawn) => codeBoxes(drawn).filter((c) => !c.bit).map((c) => c.a)));
    const jumbled = frameTexts.flatMap(crossings).filter(([one, two]) => Math.min(one.a, two.a) > full / 4 + 1e-9);
    expect(jumbled.map(([one, two]) => `${one.text} (${one.a.toFixed(3)}) and ${two.text} (${two.a.toFixed(3)})`).slice(0, 3)).toEqual([]);
    // The lanes: lines rarely cross at all (the fade alone would pass the check above)
    expect(frameTexts.flatMap(crossings).filter(([one, two]) => !one.bit && !two.bit).length).toBeLessThan(crossed);
    // Not by hiding the code: as many readable lines on show as before
    const shown = frameTexts.reduce((n, drawn) => n + codeBoxes(drawn).filter((c) => !c.bit && c.a >= 0.15).length, 0);
    expect(shown / frameTexts.length).toBeGreaterThan(visible);
    // And smoothly: no line, and no 0 or 1, jumps in brightness from one drawing to the next
    const lines = worstJump(frameTexts, (c) => !c.bit);
    const bits = worstJump(frameTexts, (c) => c.bit);
    expect(lines.followed).toBeGreaterThan(20000);
    expect(bits.followed).toBeGreaterThan(40000);
    expect(lines.worst).toBeLessThan(0.08);
    expect(bits.worst).toBeLessThan(0.08);
  });

  // The page's fonts load with display=optional, so the first visit can draw the code in a fallback monospace font and
  // the next in IBM Plex Mono: the seeded picture must not change with it (the lanes estimate widths, never measure)
  it('draws the same still picture whichever monospace font has loaded, on a phone or in a wide box', () => {
    window.matchMedia.mockRestore();
    mediaQueries(true);
    const pictureWith = (em) => {
      ctx.measureText.mockImplementation((text) => ({ width: text.length * 32 * (ctx.font.includes('Mono') ? em : 0.6) }));
      ctx.drawn = [];
      const { unmount } = render(<GamepadScene />);
      unmount();
      return ctx.drawn.filter((d) => !d.font.includes('Plex Sans')).map((d) => `${d.text} at ${d.transform[5].toFixed(1)}`);
    };
    for (const layout of [{}, { scene: rect(0, 0, 248, 248), pad: rect(18, 120, 212, 101) }, { scene: rect(0, 0, 1408, 560), pad: rect(550, 260, 310, 200) }]) {
      layoutRects(layout);
      const plex = pictureWith(0.6);
      expect(plex.length).toBeGreaterThan(10);
      expect(pictureWith(0.55)).toEqual(plex); // a Consolas-like fallback
    }
  });

  it('starts only when a fifth of the box is on screen: a strip at the bottom of the window stays still', () => {
    render(<GamepadScene />);
    const [io] = observers.intersection;
    expect(io.options).toEqual({ threshold: [0, 0.2] });
    act(() => io.callback([{ isIntersecting: true, intersectionRatio: 0.05 }]));
    expect(frames.filter(Boolean)).toHaveLength(0);
    act(() => io.callback([{ isIntersecting: true, intersectionRatio: 0.3 }]));
    expect(frames.filter(Boolean)).toHaveLength(1);
  });

  it('clips its box without making it scrollable (overflow: clip, hidden only as the fallback)', () => {
    // The light is drawn 5% larger than the box. A box that only hides overflow can still be scrolled (by
    // scrollIntoView, focus or find in page), which slid the whole scene; jsdom has no layout to show it.
    const css = readFileSync(join(process.cwd(), 'src/components/GamepadScene.css'), 'utf8');
    const box = /\n\.gamepad-scene \{([^}]*)\}/.exec(css)[1];
    expect(box).toMatch(/overflow: hidden;\s*(\/\*[\s\S]*?\*\/\s*)?overflow: clip;/);
  });

  it('shows one still picture under reduced motion: no loop and no pause button', () => {
    window.matchMedia.mockRestore();
    mediaQueries(true);
    const { container } = render(<GamepadScene />);
    expect(screen.queryByRole('button', { name: /animation/i })).not.toBeInTheDocument(); // the keys stay: they are the visitor's own
    expect(requestAnimationFrame).not.toHaveBeenCalled();
    expect(ctx.fillText).toHaveBeenCalled(); // the picture is there all the same
    expect(container.querySelector('.gamepad-scene')).toHaveClass('is-still');
    expect(screen.getByRole('img', { name: /game controller/i })).toBeInTheDocument();
  });

  it('stops while it is off screen or the tab is hidden, and starts again when it is back', () => {
    render(<GamepadScene />);
    const [io] = observers.intersection;
    expect(frames.filter(Boolean)).toHaveLength(1);

    act(() => io.callback([{ isIntersecting: false }]));
    expect(frames.filter(Boolean)).toHaveLength(0);
    act(() => io.callback([{ isIntersecting: true }]));
    expect(frames.filter(Boolean)).toHaveLength(1);

    setHidden(true);
    expect(frames.filter(Boolean)).toHaveLength(0);
    setHidden(false);
    expect(frames.filter(Boolean)).toHaveLength(1);
  });

  it('redraws at the new size when its box changes', () => {
    const { container } = render(<GamepadScene />);
    HTMLElement.prototype.getBoundingClientRect.mockReturnValue(box(200, 150));
    ctx.clearRect.mockClear();
    act(() => observers.resize[0].callback([]));
    expect(container.querySelector('canvas.gamepad-scene-texts').width).toBe(200);
    expect(ctx.clearRect).toHaveBeenCalled();
  });

  it('follows a change of screen density, which leaves its box the same size', () => {
    const { container, unmount } = render(<GamepadScene />);
    const canvas = container.querySelector('canvas.gamepad-scene-texts');
    expect(canvas.width).toBe(400);
    const first = queries.find((q) => q.media === '(resolution: 1dppx)');
    expect(first.listeners).toHaveLength(1);

    // The window moves to a screen twice as dense
    vi.stubGlobal('devicePixelRatio', 2);
    act(() => first.listeners.forEach((fn) => fn()));
    expect(canvas.width).toBe(800);
    expect(first.listeners).toHaveLength(0); // it now listens for a change from the new density
    const second = queries.find((q) => q.media === '(resolution: 2dppx)');
    expect(second.listeners).toHaveLength(1);

    unmount();
    expect(second.listeners).toHaveLength(0);
  });

  it('removes every listener, observer and frame when it unmounts', () => {
    const removed = vi.spyOn(document, 'removeEventListener');
    const { unmount } = render(<GamepadScene />);
    const [io] = observers.intersection;
    const [ro] = observers.resize;
    const pending = frames[0];

    unmount();
    expect(io.disconnect).toHaveBeenCalled();
    expect(ro.disconnect).toHaveBeenCalled();
    expect(removed).toHaveBeenCalledWith('visibilitychange', expect.any(Function));
    expect(cancelAnimationFrame).toHaveBeenCalled();

    // A frame the browser had already queued does nothing and asks for no more
    const asked = requestAnimationFrame.mock.calls.length;
    pending(100);
    expect(requestAnimationFrame).toHaveBeenCalledTimes(asked);
  });

  it('runs one scene under StrictMode, which mounts and unmounts every effect once more in development', () => {
    const added = vi.spyOn(document, 'addEventListener');
    const removed = vi.spyOn(document, 'removeEventListener');
    render(<StrictMode><GamepadScene /></StrictMode>);
    const live = (list) => list.filter((o) => o.disconnect.mock.calls.length === 0);
    const visibility = (spy) => spy.mock.calls.filter(([type]) => type === 'visibilitychange').length;

    expect(live(observers.intersection)).toHaveLength(1);
    expect(live(observers.resize)).toHaveLength(1);
    expect(visibility(added) - visibility(removed)).toBe(1);
    expect(frames.filter(Boolean)).toHaveLength(1);

    runFrame(16);
    runFrame(48);
    runFrame(80);
    expect(frames.filter(Boolean)).toHaveLength(1);

    // The scene StrictMode threw away stays away, even if its observer still calls
    const [gone] = observers.intersection.filter((o) => o.disconnect.mock.calls.length > 0);
    act(() => gone.callback([{ isIntersecting: true }]));
    expect(frames.filter(Boolean)).toHaveLength(1);
  });

  it('still shows the gamepad, with no loop, where the canvas cannot draw', () => {
    HTMLCanvasElement.prototype.getContext.mockReturnValue(null);
    render(<GamepadScene />);
    expect(screen.getByRole('img', { name: /game controller/i })).toBeInTheDocument();
    expect(requestAnimationFrame).not.toHaveBeenCalled();
  });
});

// The controller in 3D (GamepadScene.css): it floats with the scene, turns toward a mouse, and tilts with a thumbstick
describe('the controller in 3D', () => {
  const pointerAt = (el, type, { pointerType = 'mouse', x = 0, y = 0, button = 0, id = 1 } = {}) => {
    const e = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button });
    Object.defineProperty(e, 'pointerType', { value: pointerType });
    Object.defineProperty(e, 'pointerId', { value: id });
    act(() => { el.dispatchEvent(e); });
  };
  const padOf = (container) => container.querySelector('.gamepad-scene-pad');
  // The parts that turn: the look and a stick's push are written on these three alone (setTurn)
  const turning = (container) => [...container.querySelectorAll('.gamepad-tilt, .gamepad-hl, .gamepad-floor-shadow')];
  const turnOf = (container, name) => {
    const values = turning(container).map((el) => el.style.getPropertyValue(name));
    expect(values).toHaveLength(3);
    expect(new Set(values).size).toBe(1); // the same on all three
    return values[0];
  };

  it('floats with the scene, on its own clock, at most 30 times a second, and stops where it is when paused', async () => {
    const user = userEvent.setup();
    const { container } = render(<GamepadScene />);
    const float = container.querySelector('.gamepad-float');
    expect(float.style.transform).toBe(''); // the first, still picture is level
    runFrame(16);
    const first = float.style.transform;
    expect(first).toMatch(/^translate3d\(0, -?[\d.]+cqi, 0\) rotateX\(-?[\d.]+deg\) rotateY\(-?[\d.]+deg\)$/);
    runFrame(20); // 4 ms later: no drawing, so no new float either
    expect(float.style.transform).toBe(first);
    runFrame(60);
    const moved = float.style.transform;
    expect(moved).not.toBe(first);
    await user.click(screen.getByRole('button', { name: 'Pause animation' }));
    runFrame(4000); // nothing waiting: it stays where it was
    expect(float.style.transform).toBe(moved);
  });

  it('stays level under reduced motion and where the canvas cannot draw (no float, no turn toward the mouse)', () => {
    window.matchMedia.mockRestore();
    mediaQueries(true);
    const { container, unmount } = render(<GamepadScene />);
    pointerAt(container.querySelector('.gamepad-scene'), 'pointermove', { x: 400, y: 0 });
    expect(container.querySelector('.gamepad-float').style.transform).toBe('');
    expect(turnOf(container, '--look-x')).toBe('');
    unmount();
    // The CSS keeps it still too: every turn is zeroed (the push written on a part included) and nothing eases
    const css = readFileSync(join(process.cwd(), 'src/components/GamepadScene.css'), 'utf8');
    const reducedCss = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));
    expect(reducedCss).toMatch(
      /\.gamepad-tilt,\s*\.gamepad-hl,\s*\.gamepad-floor-shadow \{\s*--rx: 0;\s*--ry: 0;\s*--stick-x: 0 !important;[^}]*\}/,
    );
    expect(reducedCss).toMatch(/\.gamepad-float \{\s*transform: none !important;\s*\}/);
  });

  it('turns toward a mouse over the scene, from the box\'s centre, and back when it leaves; a finger does not turn it', () => {
    const { container } = render(<GamepadScene />); // every box is 400 x 300 at 0,0 here
    const box = container.querySelector('.gamepad-scene');
    pointerAt(box, 'pointermove', { x: 400, y: 0 });
    expect([turnOf(container, '--look-x'), turnOf(container, '--look-y')]).toEqual(['1.000', '-1.000']);
    pointerAt(box, 'pointermove', { x: 100, y: 225 });
    expect([turnOf(container, '--look-x'), turnOf(container, '--look-y')]).toEqual(['-0.500', '0.500']);
    fireEvent.pointerLeave(box); // React hears a leave as pointerout
    expect(turnOf(container, '--look-x')).toBe('');
    pointerAt(box, 'pointermove', { pointerType: 'touch', x: 400, y: 0 });
    expect(turnOf(container, '--look-x')).toBe('');
  });

  it('tilts with a dragged thumbstick, which is no key: hidden from screen readers, out of the Tab order, no page scroll', () => {
    const { container } = render(<GamepadScene />);
    const pad = padOf(container);
    const sticks = container.querySelectorAll('.gamepad-stick');
    expect(sticks).toHaveLength(2);
    for (const stick of sticks) {
      expect(stick).toHaveAttribute('aria-hidden', 'true');
      expect(stick.tabIndex).toBe(-1);
    }
    const [, right] = sticks;
    pointerAt(right, 'pointerdown', { x: 100, y: 100 });
    expect(pad).toHaveAttribute('data-stick');
    pointerAt(right, 'pointermove', { x: 136, y: 73 }); // 400 px wide here: 90% of it is a full push
    expect([turnOf(container, '--stick-x'), turnOf(container, '--stick-y')]).toEqual(['0.100', '-0.075']);
    pointerAt(right, 'pointermove', { x: 1000, y: 100 }); // past the rim: a full push, no further
    expect(turnOf(container, '--stick-x')).toBe('1.000');
    expect(right.style.translate).toBe('22.0% 0.0%');
    pointerAt(right, 'pointerup');
    expect(pad).not.toHaveAttribute('data-stick');
    expect(turnOf(container, '--stick-x')).toBe('');
    expect(right.style.translate).toBe('');
    pointerAt(right, 'pointerdown', { button: 2 }); // a right click is no push
    expect(pad).not.toHaveAttribute('data-stick');
    const css = readFileSync(join(process.cwd(), 'src/components/GamepadScene.css'), 'utf8');
    expect(/\n\.gamepad-stick \{([^}]*)\}/.exec(css)[1]).toMatch(/touch-action: none;/);
  });

  it('keeps each thumbstick under its own finger when both are held: the last one pressed steers, and none sticks', () => {
    // Two thumbs, one on each stick (a phone held in both hands). Each cap follows its own finger; the controller
    // tilts with the last stick pressed, as the d-pad follows the last arrow held; let go of it and the one still held
    // steers again from where it is; let go of both and both caps go home
    const { container } = render(<GamepadScene />);
    const pad = padOf(container);
    const [left, right] = container.querySelectorAll('.gamepad-stick');
    const touch = { pointerType: 'touch' };
    pointerAt(left, 'pointerdown', { ...touch, id: 1, x: 100, y: 100 });
    pointerAt(left, 'pointermove', { ...touch, id: 1, x: 136, y: 100 }); // 400 px wide here: 90% of it is a full push
    expect(turnOf(container, '--stick-x')).toBe('0.100');
    pointerAt(right, 'pointerdown', { ...touch, id: 2, x: 300, y: 100 });
    expect(turnOf(container, '--stick-x')).toBe('0.000'); // the newer stick steers, from its centre
    expect(left).toHaveAttribute('data-drag');
    expect(left.style.translate).toBe('2.2% 0.0%'); // the older cap stays under its finger
    pointerAt(left, 'pointermove', { ...touch, id: 1, x: 172, y: 100 });
    expect(left.style.translate).toBe('4.4% 0.0%'); // and goes on following it
    expect(turnOf(container, '--stick-x')).toBe('0.000'); // while the newer stick still steers
    pointerAt(right, 'pointermove', { ...touch, id: 2, x: 264, y: 100 });
    expect(turnOf(container, '--stick-x')).toBe('-0.100');
    expect(right.style.translate).toBe('-2.2% 0.0%');
    pointerAt(right, 'pointerup', { ...touch, id: 2 });
    expect(right).not.toHaveAttribute('data-drag');
    expect(right.style.translate).toBe(''); // home
    expect(pad).toHaveAttribute('data-stick'); // the left thumb is still down: it steers again, from where it is
    expect(turnOf(container, '--stick-x')).toBe('0.200');
    pointerAt(left, 'pointermove', { ...touch, id: 1, x: 136, y: 100 });
    expect(turnOf(container, '--stick-x')).toBe('0.100');
    pointerAt(left, 'pointercancel', { ...touch, id: 1 }); // a cancel lets go as an up does
    expect(pad).not.toHaveAttribute('data-stick');
    expect(turnOf(container, '--stick-x')).toBe('');
    for (const stick of [left, right]) {
      expect(stick).not.toHaveAttribute('data-drag');
      expect(stick.style.translate).toBe('');
    }
    // The first one lifted first: the other one is not let go with it
    pointerAt(left, 'pointerdown', { ...touch, id: 3, x: 100, y: 100 });
    pointerAt(right, 'pointerdown', { ...touch, id: 4, x: 300, y: 100 });
    pointerAt(left, 'pointerup', { ...touch, id: 3 });
    expect(left).not.toHaveAttribute('data-drag');
    expect(left.style.translate).toBe('');
    expect(right).toHaveAttribute('data-drag');
    pointerAt(right, 'pointermove', { ...touch, id: 4, x: 336, y: 100 });
    expect(turnOf(container, '--stick-x')).toBe('0.100');
    expect(right.style.translate).toBe('2.2% 0.0%');
    // A move or an up from a pointer that never pressed a stick changes nothing
    pointerAt(right, 'pointermove', { ...touch, id: 9, x: 0, y: 100 });
    pointerAt(right, 'pointerup', { ...touch, id: 9 });
    expect(turnOf(container, '--stick-x')).toBe('0.100');
    expect(right).toHaveAttribute('data-drag');
    pointerAt(right, 'pointerup', { ...touch, id: 4 });
    expect(pad).not.toHaveAttribute('data-stick');
    expect(right.style.translate).toBe('');
    // Two fingers on the same stick: the cap follows the later one, and goes back to the earlier one when it lifts
    pointerAt(right, 'pointerdown', { ...touch, id: 5, x: 300, y: 100 });
    pointerAt(right, 'pointermove', { ...touch, id: 5, x: 336, y: 100 });
    pointerAt(right, 'pointerdown', { ...touch, id: 6, x: 300, y: 100 });
    pointerAt(right, 'pointermove', { ...touch, id: 6, x: 264, y: 100 });
    expect(right.style.translate).toBe('-2.2% 0.0%');
    expect(turnOf(container, '--stick-x')).toBe('-0.100');
    pointerAt(right, 'pointerup', { ...touch, id: 6 });
    expect(right.style.translate).toBe('2.2% 0.0%');
    expect(turnOf(container, '--stick-x')).toBe('0.100');
    expect(pad).toHaveAttribute('data-stick');
    pointerAt(right, 'pointerup', { ...touch, id: 5 });
    expect(pad).not.toHaveAttribute('data-stick');
  });

  it('lets a thumbstick go when it loses its pointer capture without an up (a mouse release the page never heard)', () => {
    // A mouse drags the left stick, and its release lands where the page never hears it: Chromium then takes the
    // stick's capture away on the next button-less move, with no pointerup. The hold ends there, so a later hover over
    // either stick drives nothing and the cap goes home
    const { container } = render(<GamepadScene />);
    const pad = padOf(container);
    const [left, right] = container.querySelectorAll('.gamepad-stick');
    pointerAt(left, 'pointerdown', { x: 100, y: 100 });
    pointerAt(left, 'pointermove', { x: 1000, y: 100 });
    expect(turnOf(container, '--stick-x')).toBe('1.000');
    pointerAt(left, 'lostpointercapture');
    expect(pad).not.toHaveAttribute('data-stick');
    expect(turnOf(container, '--stick-x')).toBe('');
    expect(left).not.toHaveAttribute('data-drag');
    expect(left.style.translate).toBe('');
    pointerAt(right, 'pointermove', { x: 1000, y: 100 }); // the mouse hovering, no button
    expect(pad).not.toHaveAttribute('data-stick');
    expect(left.style.translate).toBe('');
    // A capture lost by the other stick never ends a hold of the same pointer on this one
    pointerAt(right, 'pointerdown', { x: 300, y: 100 });
    pointerAt(left, 'lostpointercapture');
    expect(pad).toHaveAttribute('data-stick');
    expect(right).toHaveAttribute('data-drag');
    pointerAt(right, 'pointerup');
    expect(pad).not.toHaveAttribute('data-stick');
  });

  it('writes the turn on the three parts that turn, never on the controller, and keeps it from passing down', () => {
    // A value written on the controller passed down to all of its parts (about 160), and every mouse move had the
    // browser work out each one's style again; on the parts that turn, and not inherited, a move restyles three
    const { container } = render(<GamepadScene />);
    const pad = padOf(container);
    pointerAt(container.querySelector('.gamepad-scene'), 'pointermove', { x: 400, y: 0 });
    const right = container.querySelectorAll('.gamepad-stick')[1];
    pointerAt(right, 'pointerdown', { x: 100, y: 100 });
    pointerAt(right, 'pointermove', { x: 136, y: 73 });
    const written = [...pad.querySelectorAll('*'), pad].filter((el) => /--(look|stick)-/.test(el.getAttribute('style') || ''));
    expect(written).toEqual(turning(container));
    for (const el of written) expect(el.getAttribute('style')).toMatch(/--look-x: -?[\d.]+;.*--stick-x: 0\.100;/);
    pointerAt(right, 'pointerup');
    const css = readFileSync(join(process.cwd(), 'src/components/GamepadScene.css'), 'utf8');
    // Not inherited: registered, with inherits: false, the four values written and the two turns worked out from them
    for (const name of ['--look-x', '--look-y', '--stick-x', '--stick-y', '--rx', '--ry']) {
      expect(css).toMatch(new RegExp(`@property ${name} \\{ syntax: '<number>'; inherits: false; initial-value: 0; \\}`));
    }
    // Each part works out its own turn; the stage, above all of the controller's parts, does not
    const own = /\n\.gamepad-tilt,\n\.gamepad-hl,\n\.gamepad-floor-shadow \{([^}]*)\}/.exec(css)[1];
    expect(own).toMatch(/--rx: calc\(var\(--look-y, 0\) \* -7 \+ var\(--move-rx, 0\) - var\(--stick-y, 0\) \* 10\);/);
    expect(own).toMatch(/--ry: calc\(var\(--look-x, 0\) \* 11 \+ var\(--move-ry, 0\) \+ var\(--stick-x, 0\) \* 14\);/);
    expect(/\n\.gamepad-stage \{([^}]*)\}/.exec(css)[1]).not.toMatch(/--(rx|ry|look|stick)/);
    // The d-pad and a stick still win over the mouse: important, to beat the look written on the part itself
    const wins = /\n\.gamepad-scene-pad:is\(\[data-move\], \[data-stick\]\) :is\(\.gamepad-tilt, \.gamepad-hl, \.gamepad-floor-shadow\) \{([^}]*)\}/
      .exec(css)[1];
    expect(wins).toMatch(/--look-x: 0 !important;\s*--look-y: 0 !important;/);
  });

  // In 3D the browser hit-tests every plane by its depth: with the float tipped, the tilt's own invisible plane came
  // in front of the keys furthest from the centre and half the taps on AI and Automate did nothing (measured on the
  // live site, 2026-12-10). jsdom has no 3D hit test, so this pins the CSS that keeps presses on the real controls.
  it('only the real controls take presses: the 3D wrappers let them through', () => {
    const css = readFileSync(join(process.cwd(), 'src/components/GamepadScene.css'), 'utf8');
    expect(/\n\.gamepad-stage \{([^}]*)\}/.exec(css)[1]).toMatch(/pointer-events: none;/);
    const controls = /\n\.gamepad-stage \.gamepad-btn,\s*\.gamepad-stage \.gamepad-dpad,\s*\.gamepad-stage \.gamepad-stick \{([^}]*)\}/.exec(css);
    expect(controls, 'the keys, the d-pad and the sticks take presses again').toBeTruthy();
    expect(controls[1]).toMatch(/pointer-events: auto;/);
  });
});

// The attract mode (attract.js, problemCards.js): until the visitor's first press, the scene shows a work problem on a
// card above the controller, rings and presses the key that fixes it, and bursts the card. These tests give the scene
// a real layout (layoutRects: a 390 px phone unless said otherwise) and run its frames 20 ms apart, so the attract
// mode's clock is exactly 600 (where card 0 starts) plus the time run.
describe('the attract mode', () => {
  const MESSAGE_TEXTS = ['Level Unlocked!', 'Level Up', '+1000 Points', 'Automate redundant process COMPLETE!', 'You just got Promoted!', 'GENIUS Mode Unlocked!', 'Bug squashed!', 'Deploy successful'];
  const CARD_TEXTS = new Set([...AUTOMATIONS, ...INVESTIGATIONS].map((s) => s.card));
  const STEP = 20;
  let now;
  // The loop's first frame only starts the clock (its time since the last frame is 0)
  const begin = () => { now = 1000; runFrame(now); };
  const advance = (ms, each) => {
    const end = now + ms;
    while (now < end) {
      now += STEP;
      runFrame(now);
      each?.(now);
    }
  };
  const keyOf = (container, key) => container.querySelector(`[data-key="${key}"]`);
  const glass = (container) => [...container.querySelectorAll('.gamepad-screen > span')].map((s) => s.textContent);
  // Every drawing, in order: its texts and its coloured rectangles (the light's gradient left out)
  const recordDrawings = () => {
    const list = [];
    let current = null;
    ctx.clearRect.mockImplementation(() => { current = []; list.push(current); });
    ctx.fillText.mockImplementation((text) => { current?.push({ op: 'text', text, font: ctx.font, fill: ctx.fillStyle, alpha: ctx.globalAlpha, t: [...ctx.transform] }); });
    ctx.fillRect.mockImplementation((x, y, w, h) => { if (typeof ctx.fillStyle === 'string') current?.push({ op: 'rect', x, y, w, h, fill: ctx.fillStyle, alpha: ctx.globalAlpha }); });
    return list;
  };
  const plateOf = (drawing) => drawing.find((d) => d.op === 'rect' && d.fill === '#0a1020');
  const squaresIn = (drawing) => drawing.filter((d) => d.op === 'rect' && BAND_COLOURS.includes(d.fill));
  const pointer = (el, type, pointerType = 'mouse') => {
    const e = new Event(type);
    Object.defineProperty(e, 'pointerType', { value: pointerType });
    act(() => { el.dispatchEvent(e); });
  };

  beforeEach(() => layoutRects());

  it('opens on a problem card in the first frame, with no rising message, and the glass says DEMO', () => {
    const { container } = render(<GamepadScene />);
    const texts = ctx.drawn.map((d) => d.text);
    expect(texts).toContain(CARD_LABEL);
    expect(texts).toContain('200 invoices retyped by hand');
    expect(texts.filter((t) => MESSAGE_TEXTS.includes(t))).toEqual([]);
    expect(ctx.drawn.at(-1).text).toBe('200 invoices retyped by hand'); // the card is drawn last
    expect(glass(container)).toEqual(['DEMO', 'Try a button']);
    expect(container.querySelector('.gamepad-screen-title')).toHaveClass('gamepad-screen--demo');
  });

  it('rings and presses the card\'s key on its own, silently, then the card goes poof and its payoff rises', () => {
    const AudioContext = vi.fn();
    vi.stubGlobal('AudioContext', AudioContext);
    const drawings = recordDrawings();
    const { container } = render(<GamepadScene />);
    const ai = keyOf(container, 'ai');
    begin();
    const seen = [];
    advance(4400, (t) => seen.push([t - 1000, ai.getAttribute('data-demo')]));
    const first = (state) => seen.find(([, d]) => d === state)?.[0];
    expect(first('ring')).toBe(2400);
    expect(first('press')).toBe(3000);
    expect(seen.filter(([, d]) => d === 'press').length * STEP).toBe(220);
    expect(seen.at(-1)[1]).toBe(null);
    expect(drawings.some((d) => squaresIn(d).length > 0)).toBe(true);
    expect(drawings.flat().some((d) => d.text === 'Squashed with AI · +500')).toBe(true);
    expect(AudioContext).not.toHaveBeenCalled();
    expect(screen.queryByRole('region', { name: 'Level up story' })).not.toBeInTheDocument();
    expect(glass(container)).toEqual(['DEMO', 'Try a button']); // no XP from the demo
  });

  it('demo-presses only the four skill keys, clockwise from the top, once every 8 s', () => {
    const { container } = render(<GamepadScene />);
    begin();
    const presses = [];
    let before = null;
    advance(60000, () => {
      const marked = [...container.querySelectorAll('[data-demo]')];
      expect(marked.length).toBeLessThanOrEqual(1);
      const el = marked[0];
      if (el) expect(el).toHaveClass('gamepad-btn--skill');
      const pressed = el?.getAttribute('data-demo') === 'press' ? el.getAttribute('data-key') : null;
      if (pressed && pressed !== before) presses.push(pressed);
      before = pressed;
      expect(container.querySelector('.is-pressed')).toBe(null);
    });
    expect(presses).toEqual(['ai', 'auto', 'data', 'modern', 'ai', 'auto', 'data', 'modern']);
  });

  it('never draws over a readable card: code and squares behind it are faint, and it is never on screen with a payoff', () => {
    const cases = [
      { scene: rect(0, 0, 1440, 549), pad: rect(504, 302.6, 432, 207), controls: rect(17, 17, 400, 28) },
      {},
    ];
    for (const layout of cases) {
      layoutRects(layout);
      ctx = fakeContext();
      HTMLCanvasElement.prototype.getContext.mockReturnValue(ctx);
      ctx.measureText.mockImplementation((text) => ({ width: text.length * 18 }));
      frames = [];
      const drawings = recordDrawings();
      const { unmount } = render(<GamepadScene />);
      begin();
      advance(60000);
      let checked = 0;
      for (const drawing of drawings) {
        const plate = plateOf(drawing);
        const payoff = drawing.find((d) => d.op === 'text' && /^Squashed with/.test(d.text) && d.alpha >= 0.05);
        if (plate && plate.alpha / 0.94 >= 0.05) expect(payoff).toBeUndefined();
        if (!plate) continue;
        // The card last: after its shadow, only the card's own words
        const from = drawing.findIndex((d) => d.fill === '#3b1d8f');
        for (const d of drawing.slice(from).filter((x) => x.op === 'text')) expect(d.text === CARD_LABEL || CARD_TEXTS.has(d.text)).toBe(true);
        if (plate.alpha < 0.94 * 0.5) continue;
        checked += 1;
        const over = (l, t, r, b) => r > plate.x && l < plate.x + plate.w && b > plate.y && t < plate.y + plate.h;
        for (const code of drawing.slice(0, from).filter((d) => d.op === 'text' && d.font.startsWith('500'))) {
          const s = code.t[0];
          const half = (code.text.length * 18 * s) / 2;
          if (over(code.t[4] - half, code.t[5] - 16 * s, code.t[4] + half, code.t[5] + 16 * s)) expect(code.alpha).toBeLessThanOrEqual(0.12 * 0.8 * 0.6 + 1e-9);
        }
        for (const sq of squaresIn(drawing)) if (over(sq.x, sq.y, sq.x + sq.w, sq.y + sq.h)) expect(sq.alpha).toBeLessThanOrEqual(0.9 * 0.12 + 1e-9);
      }
      expect(checked).toBeGreaterThan(100);
      unmount();
    }
  });

  it('is invisible to assistive technology: no name, role, state or focus changes, nothing announced', () => {
    const { container } = render(<GamepadScene />);
    const wrap = container.querySelector('.gamepad-scene-wrap');
    const observer = new MutationObserver(() => {});
    observer.observe(wrap, { attributes: true, subtree: true, childList: true, characterData: true });
    const focused = document.activeElement;
    begin();
    advance(8000);
    // The light's breathing and the controller's idle float are style changes only, read by no assistive technology
    const changes = observer.takeRecords().filter((r) => !['gamepad-scene-light', 'gamepad-float'].some((c) => r.target.classList?.contains(c)));
    observer.disconnect();
    expect(new Set(changes.map((r) => `${r.type} ${r.attributeName}`))).toEqual(new Set(['attributes data-demo']));
    expect(screen.getByRole('status')).toHaveTextContent('');
    expect(document.activeElement).toBe(focused);
    expect(screen.queryByRole('region', { name: 'Level up story' })).not.toBeInTheDocument();
  });

  // A canvas text drawn after the page has changed makes the browser work out the page's styles there and then, and
  // once more before it paints the frame (measured in Chromium on 2026-12-16: two style passes a drawing, one since).
  // So whatever the scene changes on the page in a frame (the light's breathing, the controller's float, the demo's
  // ring and press, the end of a squash's bright moment) comes after the frame's last text
  it("changes the page only after each frame's last text, so the browser works out its styles once a frame", async () => {
    const user = userEvent.setup();
    const { container } = render(<GamepadScene />);
    const observer = new MutationObserver(() => {});
    observer.observe(container, { attributes: true, subtree: true });
    const early = []; // each text drawn, or set up, after the page changed in the same frame
    const text = (what) => {
      const changes = observer.takeRecords();
      if (changes.length) early.push(`${what} after ${changes.map((r) => r.attributeName).join(', ')}`);
    };
    ctx.fillText.mockImplementation((t) => text(t));
    ctx.measureText.mockImplementation((t) => { text(`measuring ${t}`); return { width: t.length * 18 }; });
    let font = '';
    Object.defineProperty(ctx, 'font', { configurable: true, get: () => font, set: (v) => { text(`the font ${v}`); font = v; } });
    const changed = new Set(); // what the frames changed, after their texts
    const frames = (from, to) => {
      for (let t = from; t <= to; t += 34) { // every frame a drawing (at most 30 a second)
        observer.takeRecords(); // what changed between frames (React's own updates) is not the frame's
        runFrame(t);
        for (const r of observer.takeRecords()) changed.add(r.attributeName);
      }
    };
    frames(1000, 1000 + 8000 + 1000); // card 0, its ring, press and burst; card 1 is on show
    await user.click(keyOf(container, cardAt(1).key)); // squashed: its bright moment ends 900 ms later, in a frame
    frames(10034, 11500);
    observer.disconnect();
    expect(early).toEqual([]);
    expect([...changed]).toEqual(expect.arrayContaining(['style', 'data-demo', 'data-squash']));
  });

  it("a visitor's press of the card's key squashes it and opens that card's story", async () => {
    const user = userEvent.setup();
    const drawings = recordDrawings();
    const { container } = render(<GamepadScene />);
    const scene = container.querySelector('.gamepad-scene');
    begin();
    advance(1000);
    await user.click(keyOf(container, 'ai'));
    const panel = screen.getByRole('region', { name: 'Level up story' });
    expect(within(panel).getByText(cardAt(0).item.headache)).toBeInTheDocument();
    expect(scene).toHaveAttribute('data-squash');
    expect(scene).toHaveClass('has-story');
    const from = drawings.length;
    advance(880);
    expect(scene).toHaveAttribute('data-squash');
    advance(40);
    expect(scene).not.toHaveAttribute('data-squash');
    const after = drawings.slice(from);
    expect(after.some((d) => squaresIn(d).length > 0)).toBe(true);
    expect(after.flat().some((d) => d.text === 'You squashed it!')).toBe(true);
    expect(after.flat().some((d) => /\+500/.test(d.text ?? ''))).toBe(false);
    // No more cards and no more demo presses; the messages come back a little after the press
    const later = drawings.length;
    advance(30000, () => expect(container.querySelector('[data-demo]')).toBe(null));
    expect(drawings.slice(later).flat().some((d) => d.text === CARD_LABEL)).toBe(false);
    expect(drawings.slice(later).flat().some((d) => MESSAGE_TEXTS.includes(d.text))).toBe(true);
  });

  it('brings the messages back about 3.2 s after a press, and never before', async () => {
    const user = userEvent.setup();
    const drawings = recordDrawings();
    const { container } = render(<GamepadScene />);
    begin();
    advance(1000);
    await user.click(keyOf(container, 'ai'));
    const from = drawings.length;
    advance(3100);
    expect(drawings.slice(from).flat().some((d) => MESSAGE_TEXTS.includes(d.text))).toBe(false);
    advance(600);
    expect(drawings.slice(from).flat().some((d) => MESSAGE_TEXTS.includes(d.text))).toBe(true);
  });

  it('RUN squashes whatever card is on show', async () => {
    const user = userEvent.setup();
    const { container } = render(<GamepadScene />);
    begin();
    advance(8000); // card 1: Automate's
    await user.click(screen.getByRole('button', { name: 'Run: surprise me with a level-up' }));
    expect(within(screen.getByRole('region', { name: 'Level up story' })).getByText(cardAt(1).item.headache)).toBeInTheDocument();
    expect(container.querySelector('.gamepad-scene')).toHaveAttribute('data-squash');
  });

  it('another key lets the card go without a burst; the d-pad too, with no story', async () => {
    const user = userEvent.setup();
    let drawings = recordDrawings();
    const first = render(<GamepadScene />);
    begin();
    advance(1000);
    await user.click(keyOf(first.container, 'data'));
    expect(first.container.querySelector('.gamepad-scene')).not.toHaveAttribute('data-squash');
    const from = drawings.length;
    advance(200);
    const after = drawings.slice(from);
    expect(after.some((d) => squaresIn(d).length > 0)).toBe(false);
    expect(plateOf(after.at(-1))).toBeUndefined(); // gone within 160 ms
    expect(screen.getByRole('region', { name: 'Level up story' })).toBeInTheDocument(); // Data's own story, as always
    first.unmount();

    ctx = fakeContext();
    HTMLCanvasElement.prototype.getContext.mockReturnValue(ctx);
    frames = [];
    drawings = recordDrawings();
    const second = render(<GamepadScene />);
    begin();
    advance(1000);
    fireEvent.keyDown(screen.getByRole('button', { name: /^D-pad/ }), { key: 'ArrowUp' });
    expect(glass(second.container)).toEqual(['READY', 'Try a button']);
    advance(10000);
    expect(screen.queryByRole('region', { name: 'Level up story' })).not.toBeInTheDocument();
    expect(drawings.slice(-200).flat().some((d) => d.text === CARD_LABEL)).toBe(false);
  });

  it('Pause freezes the demo and takes the ring off; Play brings it back where it was; Mute changes nothing', async () => {
    const user = userEvent.setup();
    const { container } = render(<GamepadScene />);
    const ai = keyOf(container, 'ai');
    begin();
    advance(2500);
    expect(ai).toHaveAttribute('data-demo', 'ring');
    await user.click(screen.getByRole('button', { name: 'Pause animation' }));
    expect(ai).not.toHaveAttribute('data-demo');
    expect(glass(container)[0]).toBe('DEMO'); // paused, not ended
    await user.click(screen.getByRole('button', { name: 'Play animation' }));
    begin(); // the loop starts again: its first frame only restarts the clock
    advance(STEP);
    expect(ai).toHaveAttribute('data-demo', 'ring');
    await user.click(screen.getByRole('button', { name: 'Mute sounds' }));
    expect(ai).toHaveAttribute('data-demo', 'ring');
    advance(480);
    expect(ai).toHaveAttribute('data-demo', 'press'); // 600 ms of ring in all, the pause not counted
  });

  it('holds the next demo press while a mouse is over the controller, or the keyboard\'s focus is in it', async () => {
    const user = userEvent.setup();
    const { container } = render(<GamepadScene />);
    const pad = container.querySelector('.gamepad-scene-pad');
    const ai = keyOf(container, 'ai');
    begin();
    advance(1000);
    pointer(pad, 'pointerenter');
    advance(6000, () => expect(ai).not.toHaveAttribute('data-demo'));
    pointer(pad, 'pointerleave');
    advance(STEP);
    expect(ai).toHaveAttribute('data-demo', 'ring');
    advance(600);
    expect(ai).toHaveAttribute('data-demo', 'press');

    // A finger has no hover: no hold
    pointer(pad, 'pointerenter', 'touch');
    advance(8000);
    expect(keyOf(container, 'auto').getAttribute('data-demo')).not.toBe(null);

    // Tab into the controller: the card waits until the focus leaves it (a press already under way finishes first)
    advance(4000); // card 1's press is over; card 2 comes, and waits, while the focus is in the controller
    while (!pad.contains(document.activeElement)) await user.tab();
    advance(8000, () => expect(container.querySelector('[data-demo]')).toBe(null));
    while (pad.contains(document.activeElement)) await user.tab({ shift: true });
    advance(STEP);
    expect(keyOf(container, 'data')).toHaveAttribute('data-demo', 'ring');
  });

  it('waits off screen and in a hidden tab, and never catches up', () => {
    const { container } = render(<GamepadScene />);
    const ai = keyOf(container, 'ai');
    const [io] = observers.intersection;
    begin();
    advance(2500);
    expect(ai).toHaveAttribute('data-demo', 'ring');
    act(() => io.callback([{ isIntersecting: false }]));
    expect(ai).not.toHaveAttribute('data-demo');
    act(() => io.callback([{ isIntersecting: true, intersectionRatio: 1 }]));
    now += 60000; // a minute away
    runFrame(now);
    expect(ai).toHaveAttribute('data-demo', 'ring'); // where it was, not a minute on
    setHidden(true);
    expect(ai).not.toHaveAttribute('data-demo');
    setHidden(false);
    now += 60000;
    runFrame(now);
    let presses = 0;
    let before = null;
    advance(8000, () => {
      const d = container.querySelector('[data-demo="press"]');
      if (d && d !== before) presses += 1;
      before = d;
    });
    expect(presses).toBe(1);
  });

  it('drops the card with no burst or press when a resize leaves no room, and the messages come back', () => {
    const drawings = recordDrawings();
    const { container } = render(<GamepadScene />);
    begin();
    advance(1000);
    HTMLElement.prototype.getBoundingClientRect.mockReturnValue(rect(0, 0, 342, 256.5)); // the controls' bottom below the pad's top
    act(() => observers.resize[0].callback([]));
    expect(glass(container)).toEqual(['READY', 'Try a button']);
    const from = drawings.length;
    advance(10000, () => expect(container.querySelector('[data-demo]')).toBe(null));
    const after = drawings.slice(from).flat();
    expect(after.some((d) => d.text === CARD_LABEL || (d.op === 'rect' && BAND_COLOURS.includes(d.fill)))).toBe(false);
    expect(after.some((d) => MESSAGE_TEXTS.includes(d.text))).toBe(true);

    // Room again: the card comes back where it was, and the messages make way
    layoutRects();
    act(() => observers.resize[0].callback([]));
    expect(glass(container)).toEqual(['DEMO', 'Try a button']);
    expect(drawings.at(-1).filter((d) => MESSAGE_TEXTS.includes(d.text))).toEqual([]);
  });

  it('never renders React for a frame or a card', () => {
    const commits = vi.fn();
    render(<Profiler id="scene" onRender={commits}><GamepadScene /></Profiler>);
    const mounted = commits.mock.calls.length;
    begin();
    advance(24000);
    expect(commits.mock.calls.length).toBe(mounted);
  });

  it('plays no attract mode under reduced motion: the still picture is the same as before', () => {
    window.matchMedia.mockRestore();
    mediaQueries(true);
    const { container, unmount } = render(<GamepadScene />);
    const still = ctx.drawn.map(({ text, transform, alpha }) => ({ text, transform, alpha }));
    expect(still.map((d) => d.text)).not.toContain(CARD_LABEL);
    expect(container.querySelector('[data-demo]')).toBe(null);
    expect(glass(container)).toEqual(['READY', 'Try a button']);
    unmount();
    ctx = fakeContext();
    HTMLCanvasElement.prototype.getContext.mockReturnValue(ctx);
    render(<GamepadScene attract={false} />);
    expect(ctx.drawn.map(({ text, transform, alpha }) => ({ text, transform, alpha }))).toEqual(still);
  });

  it('says READY again when reduced motion is switched on while a card shows (or the attract mode is turned off), DEMO once it is off again', () => {
    const { container, rerender } = render(<GamepadScene />);
    const reduce = queries.find((q) => q.media.includes('reduce') && q.listeners.length);
    const setReduce = (on) => {
      reduce.matches = on;
      act(() => { reduce.listeners.forEach((fn) => fn()); });
    };
    begin();
    advance(2500);
    expect(glass(container)).toEqual(['DEMO', 'Try a button']);
    expect(keyOf(container, 'ai')).toHaveAttribute('data-demo', 'ring');
    setReduce(true);
    expect(container.querySelector('.gamepad-scene')).toHaveClass('is-still');
    expect(container.querySelector('[data-demo]')).toBe(null);
    expect(glass(container)).toEqual(['READY', 'Try a button']);
    setReduce(false); // nothing was pressed: the attract mode plays again
    expect(glass(container)).toEqual(['DEMO', 'Try a button']);
    rerender(<GamepadScene attract={false} />);
    expect(glass(container)).toEqual(['READY', 'Try a button']);
  });

  it("holds the demo for the keyboard's focus already in the controller when the scene is made again", async () => {
    window.matchMedia.mockRestore();
    mediaQueries(true);
    const user = userEvent.setup();
    const { container } = render(<GamepadScene />);
    const pad = container.querySelector('.gamepad-scene-pad');
    while (!pad.contains(document.activeElement)) await user.tab();
    const reduce = queries.find((q) => q.media.includes('reduce') && q.listeners.length);
    reduce.matches = false;
    act(() => { reduce.listeners.forEach((fn) => fn()); }); // reduced motion switched off: a scene with an attract mode
    expect(glass(container)).toEqual(['DEMO', 'Try a button']);
    begin();
    advance(6000, () => expect(container.querySelector('[data-demo]')).toBe(null));
    while (pad.contains(document.activeElement)) await user.tab({ shift: true });
    advance(STEP);
    expect(keyOf(container, 'ai')).toHaveAttribute('data-demo', 'ring');
  });

  it('fades or bursts a card pressed while it still rises where it was drawn, not at its settled place', async () => {
    const user = userEvent.setup();
    const centre = (rects) => rects.reduce((sum, r) => sum + r.y + r.h / 2, 0) / rects.length;
    for (const [key, hit] of [['data', false], ['auto', true]]) {
      ctx = fakeContext();
      HTMLCanvasElement.prototype.getContext.mockReturnValue(ctx);
      frames = [];
      const drawings = recordDrawings();
      const { container, unmount } = render(<GamepadScene />);
      begin();
      advance(1400);
      const settled = plateOf(drawings.at(-1)); // card 0 in its place (every card's plate is the same size here)
      advance(6300); // card 1 (Automate's), 300 ms into its turn: still a quarter of its 12 px lift below its place
      const rising = plateOf(drawings.at(-1));
      expect(rising.y - settled.y, key).toBe(3);
      await user.click(keyOf(container, key));
      const from = drawings.length;
      advance(hit ? STEP : 100);
      const after = drawings.slice(from);
      if (hit) {
        const squares = squaresIn(after[0]);
        expect(squares.length).toBe(16);
        // Around the plate as it was drawn: the burst's centre is the drawn plate's, not the settled one's
        const drawn = rising.y + rising.h / 2;
        expect(Math.abs(centre(squares) - drawn)).toBeLessThan(Math.abs(centre(squares) - (settled.y + settled.h / 2)));
        advance(200); // the visitor's payoff, 160 ms after the press, starts there too
        const payoff = drawings.slice(from).flat().find((d) => d.op === 'text' && d.text === 'You squashed it!');
        expect(payoff.t[5]).toBeCloseTo(drawn, 5);
      } else {
        const plates = after.map(plateOf).filter(Boolean);
        expect(plates.length, key).toBeGreaterThan(0);
        for (const plate of plates) expect(plate.y, key).toBe(rising.y);
      }
      unmount();
    }
  });

  it('plays no attract mode where the canvas cannot draw', () => {
    HTMLCanvasElement.prototype.getContext.mockReturnValue(null);
    const { container } = render(<GamepadScene />);
    expect(glass(container)).toEqual(['READY', 'Try a button']);
    expect(container.querySelector('[data-demo]')).toBe(null);
  });

  it('runs one attract mode under StrictMode, and the scene thrown away leaves no ring and no listener', () => {
    const added = vi.spyOn(EventTarget.prototype, 'addEventListener');
    const removed = vi.spyOn(EventTarget.prototype, 'removeEventListener');
    const { container } = render(<StrictMode><GamepadScene /></StrictMode>);
    const pad = container.querySelector('.gamepad-scene-pad');
    const count = (spy, type) => spy.mock.calls.filter(([t], i) => t === type && spy.mock.contexts[i] === pad).length;
    for (const type of ['pointerenter', 'pointerleave', 'focusin', 'focusout']) expect(count(added, type) - count(removed, type), type).toBe(1);
    begin();
    advance(2500);
    expect([...container.querySelectorAll('[data-demo]')].map((el) => el.dataset.key)).toEqual(['ai']);
  });

  it('never starts again after a press, also when the scene is made again', () => {
    const drawings = recordDrawings();
    const { container, rerender } = render(<GamepadScene />);
    begin();
    advance(1000);
    fireEvent.keyDown(screen.getByRole('button', { name: /^D-pad/ }), { key: 'ArrowLeft' });
    rerender(<GamepadScene mode="lively" />);
    expect(glass(container)).toEqual(['READY', 'Try a button']);
    const from = drawings.length;
    begin();
    advance(10000, () => expect(container.querySelector('[data-demo]')).toBe(null));
    expect(drawings.slice(from).flat().some((d) => d.text === CARD_LABEL)).toBe(false);
  });

  it('leaves no ring and no bright moment behind when it unmounts', async () => {
    const user = userEvent.setup();
    const ringing = render(<GamepadScene />);
    const ai = keyOf(ringing.container, 'ai');
    begin();
    advance(2500);
    expect(ai).toHaveAttribute('data-demo', 'ring');
    ringing.unmount();
    expect(ai).not.toHaveAttribute('data-demo');

    frames = [];
    const squashed = render(<GamepadScene />);
    const scene = squashed.container.querySelector('.gamepad-scene');
    begin();
    advance(1000);
    await user.click(keyOf(squashed.container, 'ai'));
    expect(scene).toHaveAttribute('data-squash');
    squashed.unmount();
    expect(scene).not.toHaveAttribute('data-squash');
  });

  it('draws the demo ring dashed and near-white, out of the pointer\'s way, fading in and out, and keeps no old press rule', () => {
    const css = readFileSync(join(process.cwd(), 'src/components/GamepadScene.css'), 'utf8');
    const ring = /\n\.gamepad-btn--skill::before \{([^}]*)\}/.exec(css)[1];
    expect(ring).toMatch(/border: 2px dashed #f2f5f9;/);
    expect(ring).toMatch(/pointer-events: none;/);
    expect(ring).toMatch(/opacity: 0;/);
    expect(ring).toMatch(/transition: opacity 200ms linear;/);
    expect(ring).not.toMatch(/transform|scale|animation/);
    expect(css).toMatch(/\.gamepad-btn--skill\[data-demo\]::before \{\s*opacity: 0\.9;\s*\}/);
    expect(css).toMatch(/\.gamepad-btn:active,\s*\.gamepad-btn--skill\[data-demo='press'\] \{/);
    expect(css).not.toMatch(/is-pressed|\.gamepad-key\b/);
  });
});

// The owner's ask (2026-12-10): a few courses in the animation, saying which job each one makes you the go-to person
// for. The wide box's messages name them, in the Courses section's own words (the canvas is hidden from screen readers)
describe('the courses in the wide box', () => {
  it("names every go-to row's course, live by name and the others as coming soon, never with a price", () => {
    const rows = goToRows();
    expect(COURSE_CALLS).toHaveLength(rows.length);
    COURSE_CALLS.forEach((call, i) => {
      const r = rows[i];
      expect(call.text.toLowerCase()).toBe(`team go-to: ${r.task.toLowerCase()}!`);
      expect(call.sub).toBe(r.live ? r.title : `${r.title} · coming soon`);
      expect(`${call.text} ${call.sub}`).not.toMatch(/\$|price|built with/i);
      expect(call.text.length, call.text).toBeLessThanOrEqual(50); // as long as the longest result line, at most
    });
  });

  it("plays each of them once in a round of the wide box's messages, after every second result line", () => {
    const calls = WIDE_MESSAGES.filter((m) => typeof m === 'object');
    expect(calls).toEqual(COURSE_CALLS);
    WIDE_MESSAGES.forEach((m, i) => {
      if (typeof m === 'object') expect(typeof WIDE_MESSAGES[i - 1], 'a short message before it').toBe('string');
    });
  });

  // A plain line drew "function sub() { [native code] }" under itself once: a string has a .sub method
  it('gives a plain line no second line: the scene never reads .sub off a string', () => {
    const src = readFileSync(join(process.cwd(), 'src/components/GamepadScene.jsx'), 'utf8');
    expect(src).toMatch(/typeof next === 'string' \? \{ text: next \} : next/);
    expect(src).not.toMatch(/next\.sub/);
  });
});
