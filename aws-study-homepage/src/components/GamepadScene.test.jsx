import { StrictMode } from 'react';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import GamepadScene from './GamepadScene';

// jsdom cannot draw, so these tests hand the scene a pretend 2D context and drive the animation frames
// by hand: every requestAnimationFrame callback waits in `frames` until a test runs it.
let frames;
let ctx;
let observers;

// The pretend context also keeps what a test needs to look at: each text drawn with the transform it was drawn
// with (`drawn`), and every shadow blur asked for (`blurs`).
const fakeContext = () => {
  const c = {
    transform: [1, 0, 0, 1, 0, 0],
    drawn: [],
    blurs: [],
    clearRect: vi.fn(), fillRect: vi.fn(), beginPath: vi.fn(), moveTo: vi.fn(), lineTo: vi.fn(), stroke: vi.fn(),
    save: vi.fn(), restore: vi.fn(), translate: vi.fn(), scale: vi.fn(), drawImage: vi.fn(),
    measureText: vi.fn(() => ({ width: 40 })),
    createRadialGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
  };
  c.setTransform = vi.fn((...m) => { c.transform = m; });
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
    expect(screen.getByRole('img', { name: 'Retro game controller' })).toBeInTheDocument();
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
    render(<GamepadScene mode="lively" />);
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
    const wide = render(<GamepadScene mode="lively" />);
    play();
    expect(results(ctx.drawn)).toContain('GDP analysis of 7 developing countries... DONE!');
    expect(new Set(results(ctx.drawn)).size).toBeGreaterThan(3);
    expect(ctx.drawn.some(({ text }) => text === 'Level Unlocked!')).toBe(true); // the short ones stay, in between
    wide.unmount();

    ctx = fakeContext();
    HTMLCanvasElement.prototype.getContext.mockReturnValue(ctx);
    HTMLElement.prototype.getBoundingClientRect.mockReturnValue(box(400, 300));
    frames = [];
    render(<GamepadScene mode="lively" />);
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

  it('draws the messages last, and code behind a message that can be read so faint it never crosses the letters', () => {
    // A wide box, the busiest case: twice the code, fanned out wider, and the long lines
    HTMLElement.prototype.getBoundingClientRect.mockReturnValue(box(1440, 549));
    ctx.measureText.mockImplementation((text) => ({ width: text.length * 18 }));
    const frameTexts = [];
    let current = null;
    ctx.clearRect.mockImplementation(() => { current = []; frameTexts.push(current); });
    ctx.fillText.mockImplementation((text) => { current?.push({ text, font: ctx.font, alpha: ctx.globalAlpha, t: [...ctx.transform] }); });
    render(<GamepadScene />);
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
    ctx.fillText.mockImplementation((text) => { current?.push({ text, font: ctx.font, alpha: ctx.globalAlpha, x: ctx.transform[4], y: ctx.transform[5] }); });
    render(<GamepadScene />);
    for (let t = 0; t < 20000; t += 34) runFrame(t);
    // Follow each line of code (longer than 3 letters, so it is told apart) from one drawing to the next
    let followed = 0;
    let worst = 0;
    for (let i = 1; i < frameTexts.length; i++) {
      const before = frameTexts[i - 1].filter((d) => !d.font.includes('Plex Sans') && d.text.length > 3);
      for (const now of frameTexts[i].filter((d) => !d.font.includes('Plex Sans') && d.text.length > 3)) {
        const same = before.filter((b) => b.text === now.text && Math.hypot(b.x - now.x, b.y - now.y) < 4);
        if (same.length !== 1) continue;
        followed += 1;
        worst = Math.max(worst, Math.abs(same[0].alpha - now.alpha));
      }
    }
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
