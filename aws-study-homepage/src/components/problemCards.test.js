import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it, expect, vi } from 'vitest';
import { AUTOMATIONS, INVESTIGATIONS } from '../data/gamepadStories';
import { SKILL_KEYS } from './GamepadScene';
import {
  BAND_COLOURS, CARD_KEYS, CARD_LABEL, CARD_ORDER, KEY_NAMES, KEY_TONES, POOF_MS, VISITOR_PAYOFF,
  cardAt, cardLayout, deckFor, paintCard, payoffOf, poofSquares, squareAt,
} from './problemCards';

const STORIES = [...AUTOMATIONS, ...INVESTIGATIONS];
const MONO = 0.6; // IBM Plex Sans and Mono are about 0.6 em a character at most: the real fonts are measured in the browser

describe('the problem cards', () => {
  it('maps every story kind to its skill key as the controller does, and deals every story', () => {
    for (const { key, kind, name } of SKILL_KEYS) {
      expect(CARD_KEYS[kind]).toBe(key);
      expect(KEY_NAMES[key].toUpperCase()).toBe(name);
    }
    expect([...CARD_ORDER].sort()).toEqual(SKILL_KEYS.map((k) => k.key).sort());
    // Clockwise round the diamond from the top: AI, Automate (right), Data (below), Modernize (left)
    expect(CARD_ORDER).toEqual(['ai', 'auto', 'data', 'modern']);
    expect(CARD_ORDER.flatMap(deckFor).length).toBe(STORIES.length);
    expect(cardAt(0)).toMatchObject({ key: 'ai', kind: 'ai', text: '200 invoices retyped by hand' });
    // No card comes back before every key has shown 6
    const first = Array.from({ length: 24 }, (_, n) => cardAt(n).item.id);
    expect(new Set(first).size).toBe(24);
  });

  it("keeps each card's colours equal to its key's and to the screen's tone for that key (GamepadScene.css)", () => {
    const css = readFileSync(join(process.cwd(), 'src/components/GamepadScene.css'), 'utf8');
    for (const [key, { key: colour, tone }] of Object.entries(KEY_TONES)) {
      expect(new RegExp(`\\.gamepad-btn--${key} \\{ --key: ${colour};`).test(css), key).toBe(true);
      expect(new RegExp(`\\.gamepad-screen--${key} \\{ color: ${tone}; \\}`).test(css), key).toBe(true);
    }
  });

  it('lays out a card for each box: two lines where they fit, one line on the narrowest phones, none without room', () => {
    const cases = [
      // box width, slot top and bottom, then the form, text and label px and height expected
      [248, 43, 70.7, 'one', 11, 10, 21],
      [268, 43, 84.6, 'two', 11, 10, 36],
      [342, 45, 117.3, 'two', 12, 10, 39],
      [440, 45, 150.9, 'two', 16, 10, 47],
      [592, 45, 184.6, 'two', 20, 12, 59],
      [1440, 51, 302.6, 'two', 20, 12, 59],
    ];
    for (const [w, top, bottom, form, textPx, labelPx, height] of cases) {
      const layout = cardLayout({ w, top, bottom, textW: 0.6 * 20, labelW: 0.6 * 7 });
      expect(layout, `${w}`).toMatchObject({ form, textPx, labelPx, height });
      expect(Math.abs(layout.cy - (top + bottom) / 2), `${w}`).toBeLessThanOrEqual(0.5);
      expect(layout.lift).toBe(Math.max(0, Math.floor(Math.min(12, (bottom - top - height) / 2))));
      // Rising into place from `lift` px lower, it never leaves the slot
      expect(layout.y, `${w}`).toBeGreaterThanOrEqual(top - 0.5);
      expect(layout.y + height + layout.lift, `${w}`).toBeLessThanOrEqual(bottom + 0.5);
      for (const n of [layout.x, layout.y, layout.width, layout.height]) expect(Number.isInteger(n)).toBe(true);
    }
    expect(cardLayout({ w: 248, top: 43, bottom: 63.7, textW: 12, labelW: 4.2 })).toBe(null); // a 20.7 px slot
  });

  it('fits every card on the narrowest phone at 11 px, 8 px from the sides', () => {
    for (const s of STORIES) {
      const layout = cardLayout({ w: 248, top: 43, bottom: 70.7, textW: MONO * s.card.length, labelW: MONO * CARD_LABEL.length });
      expect(layout.textPx, s.id).toBe(11);
      expect(layout.x, s.id).toBeGreaterThanOrEqual(8);
      expect(layout.x + layout.width, s.id).toBeLessThanOrEqual(240);
    }
    // A text too long for the box is set smaller, never below 10 px and never wider than the box allows
    const long = cardLayout({ w: 248, top: 43, bottom: 70.7, textW: 30 });
    expect(long.textPx).toBeGreaterThanOrEqual(10);
    expect(long.width).toBeLessThanOrEqual(232);
  });

  it("bursts into whole-pixel squares in the mark's six colours that only fade, the same way every time", () => {
    const layout = cardLayout({ w: 440, top: 45, bottom: 150.9, textW: 12, labelW: 4.2 });
    const size = { w: 440, h: 330 };
    for (const count of [12, 16, 24]) expect(poofSquares(layout, { count, seed: 3, ...size })).toHaveLength(count);
    const squares = poofSquares(layout, { count: 16, seed: 3, ...size });
    expect(new Set(squares.map((q) => q.colour))).toEqual(new Set(BAND_COLOURS));
    expect(BAND_COLOURS).toEqual(['#ec4899', '#c84fd8', '#8b5cf6', '#3b82f6', '#38bdf8', '#22d3ee']);
    for (const sq of squares) {
      let before = Infinity;
      for (let ms = 0; ms <= POOF_MS; ms += 16) {
        const at = squareAt(sq, ms, size);
        expect(at.alpha).toBeLessThanOrEqual(0.9);
        expect(at.alpha).toBeLessThanOrEqual(before);
        before = at.alpha;
        for (const n of [at.x, at.y, at.side]) expect(Number.isInteger(n)).toBe(true);
        expect(at.side).toBeGreaterThanOrEqual(1);
        expect(at.side).toBeLessThanOrEqual(8);
      }
      expect(squareAt(sq, POOF_MS, size).alpha).toBe(0);
    }
    expect(poofSquares(layout, { count: 16, seed: 3, ...size })).toEqual(squares);
    expect(poofSquares(layout, { count: 16, seed: 4, ...size })).not.toEqual(squares);
  });

  it('paints with fillRect and fillText only: square corners, a hard violet shadow, no blur', () => {
    const paint = (form) => {
      const calls = [];
      // A context with only what the card may use: anything else (roundRect, arc, a Path2D, a blur) would throw
      const ctx = {
        setTransform: vi.fn(),
        fillRect: (...r) => calls.push({ op: 'rect', r, fill: ctx.fillStyle, alpha: ctx.globalAlpha }),
        fillText: (text) => calls.push({ op: 'text', text, fill: ctx.fillStyle, font: ctx.font }),
      };
      const bottom = form === 'two' ? 117.3 : 70.7;
      const w = form === 'two' ? 342 : 248;
      const layout = cardLayout({ w, top: 45, bottom, textW: 12, labelW: 4.2 });
      expect(layout.form).toBe(form);
      paintCard(ctx, layout, cardAt(1), { alpha: 1, fonts: { text: 'T', label: 'L' }, basePx: 32 });
      expect(ctx.shadowBlur).toBeUndefined();
      return { calls, layout };
    };
    const two = paint('two');
    const { x, y, width, height } = two.layout;
    const shadow = two.calls.filter((c) => c.fill === '#3b1d8f').map((c) => c.r);
    expect(shadow).toEqual([[x + 3, y + height, width, 3], [x + width, y + 3, 3, height]]);
    expect(two.calls.find((c) => c.text === CARD_LABEL)).toMatchObject({ fill: KEY_TONES.auto.tone, font: 'L' });
    expect(two.calls.find((c) => c.text === cardAt(1).text)).toMatchObject({ fill: '#f2f5f9', font: 'T' });
    expect(two.calls.at(-1).op).toBe('text');

    const one = paint('one');
    expect(one.calls.some((c) => c.text === CARD_LABEL)).toBe(false); // the colour bar stands for PROBLEM
    const bar = one.calls.find((c) => c.op === 'rect' && c.r[2] === 3 && c.r[0] === one.layout.x + 1);
    expect(bar.fill).toBe(KEY_TONES.auto.key);
  });

  it("keeps payoffs short: 30 characters, and a wide box's second line 42", () => {
    for (let n = 0; n < STORIES.length * 2; n += 1) {
      const card = cardAt(n);
      const demo = payoffOf(card, { wide: true });
      expect(demo.text.length, demo.text).toBeLessThanOrEqual(30);
      expect(demo.text).toMatch(new RegExp(`^Squashed with ${KEY_NAMES[card.key]} · \\+500$`));
      expect(demo.sub, card.item.id).toBeTruthy();
      expect(demo.sub.length, demo.sub).toBeLessThanOrEqual(42);
      expect(payoffOf(card).sub).toBe(null); // a narrow box: one line
      expect(payoffOf(card, { byVisitor: true, wide: true })).toEqual({ text: VISITOR_PAYOFF, sub: null, colour: '#4ade80' });
    }
  });
});
