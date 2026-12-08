import { describe, it, expect } from 'vitest';
import { ATTRACT, attractAt, attractEvents, createAttract } from './attract';
import { cardAt } from './problemCards';

// The attract mode's director runs on the scene's own clock: these tests move that clock by hand
const run = (director, ms, { step = 16, held = false } = {}) => {
  const events = [];
  for (let t = 0; t < ms; t += step) events.push(...director.advance(Math.min(step, ms - t), { held }));
  return events;
};

// A seeded stream of frame lengths, as uneven as a real screen's (never more than the scene's 64 ms cap)
const frameLengths = (seed) => () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return 1 + (seed % 64);
};

describe('the attract mode director', () => {
  it('times one cycle: settled by 600, ring 3000, key down 3600 to 3820, poof 3700, payoff 3860 to 7860, next card 8000', () => {
    expect(attractAt(0).cardAlpha).toBe(0);
    expect(attractAt(200).cardAlpha).toBeCloseTo(0.5, 5);
    expect(attractAt(400).cardAlpha).toBe(1);
    expect(attractAt(600)).toMatchObject({ n: 0, cardAlpha: 1, offset: 0, demo: null, squashable: true });
    expect(attractAt(300).offset).toBeGreaterThan(0); // still rising into place
    expect(attractAt(2999).demo).toBe(null);
    expect(attractAt(3000).demo).toBe('ring');
    expect(attractAt(3599).demo).toBe('ring');
    expect(attractAt(3600).demo).toBe('press');
    expect(attractAt(3819).demo).toBe('press');
    expect(attractAt(3820).demo).toBe(null);
    expect(attractAt(3699)).toMatchObject({ cardAlpha: 1, squashable: true });
    expect(attractAt(3700).squashable).toBe(false);
    expect(attractAt(3780).cardAlpha).toBeCloseTo(0.5, 5);
    expect(attractAt(3860).cardAlpha).toBe(0);
    expect(attractAt(7999)).toMatchObject({ n: 0, cardAlpha: 0 });
    expect(attractAt(8000)).toMatchObject({ n: 1, local: 0 });
    expect(attractEvents(0, 8000)).toEqual([
      { type: 'poof', n: 0, at: 3700 },
      { type: 'payoff', n: 0, at: 3860 },
      { type: 'card', n: 1, at: 8000 },
    ]);
    // The payoff's life ends before the next card comes
    expect(ATTRACT.payoffAt + ATTRACT.payoffMs).toBeLessThanOrEqual(ATTRACT.cycle);
  });

  it('never shows two readable texts at once: no card while a payoff is alive', () => {
    for (let clock = 0; clock < 3 * ATTRACT.cycle; clock += 1) {
      const { local, cardAlpha } = attractAt(clock);
      const payoff = local >= ATTRACT.payoffAt && local < ATTRACT.payoffAt + ATTRACT.payoffMs;
      expect(cardAlpha > 0 && payoff, `at ${clock}`).toBe(false);
    }
  });

  it('reports each poof, payoff and card once, however the frames fall', () => {
    for (const seed of [1, 7, 42]) {
      const next = frameLengths(seed);
      const director = createAttract();
      const events = [];
      while (director.clock < 4 * ATTRACT.cycle) events.push(...director.advance(next()));
      const seen = events.filter((e) => e.at <= 4 * ATTRACT.cycle).map((e) => `${e.type} ${e.n}`);
      expect(new Set(seen).size).toBe(seen.length);
      expect(seen).toEqual([
        'poof 0', 'payoff 0', 'card 1', 'poof 1', 'payoff 1', 'card 2', 'poof 2', 'payoff 2', 'card 3', 'poof 3', 'payoff 3', 'card 4',
      ]);
    }
  });

  it('holds before the ring while the visitor points at or focuses the controller, and takes back a ring already up', () => {
    const director = createAttract();
    run(director, 5000, { held: true });
    expect(director.clock).toBe(2999); // the card waits, readable, with no ring
    expect(director.now()).toMatchObject({ n: 0, demo: null, cardAlpha: 1 });
    // Let go: the ring comes with the next frame, the press 600 ms later
    run(director, 16);
    expect(director.now().demo).toBe('ring');
    run(director, 584);
    expect(director.now().demo).toBe('ring');
    run(director, 16);
    expect(director.now().demo).toBe('press');

    // A ring already up is taken back
    const ringing = createAttract({ start: 3200 });
    expect(ringing.now().demo).toBe('ring');
    run(ringing, 100, { held: true });
    expect(ringing.clock).toBe(2999);
    expect(ringing.now().demo).toBe(null);

    // A press already under way carries on
    const pressing = createAttract({ start: 3650 });
    run(pressing, 100, { held: true });
    expect(pressing.clock).toBe(3750);
  });

  it('presses at most once per cycle, for 220 ms, inside the ring', () => {
    const director = createAttract({ start: 0 });
    let downs = 0;
    let downFor = 0;
    let before = null;
    for (let t = 0; t < 5 * ATTRACT.cycle; t += 1) {
      director.advance(1);
      const { demo, local } = director.now();
      if (demo === 'press') {
        downFor += 1;
        if (before !== 'press') {
          downs += 1;
          expect(before).toBe('ring'); // the ring always comes first
          expect(local).toBe(ATTRACT.pressAt);
        }
      }
      before = demo;
    }
    expect(downs).toBe(5);
    expect(downFor).toBe(5 * ATTRACT.pressMs);
  });

  it("a matching key or RUN squashes the readable card; another key, a fading card or a card under half its strength does not; either way it ends", () => {
    const at = (clock, key) => {
      const director = createAttract({ start: clock });
      return { director, result: director.end(key) };
    };
    expect(at(1000, 'ai').result).toMatchObject({ hit: 0, card: cardAt(0) });
    expect(at(1000, 'run').result.hit).toBe(0);
    expect(at(8000 + 1000, 'auto').result.hit).toBe(1); // card 1 is Automate's
    expect(at(1000, 'data').result.hit).toBe(null);
    expect(at(3750, 'ai').result.hit).toBe(null); // already bursting
    expect(at(150, 'ai').result.hit).toBe(null); // still fading in

    // Ended either way: no ring, no press, no more cards, and a second end does nothing
    for (const key of ['ai', 'data', 'pad']) {
      const { director } = at(3100, key);
      expect(director.done).toBe(true);
      expect(director.now().demo).toBe(null);
      const events = run(director, 3 * ATTRACT.cycle);
      expect(events.filter((e) => e.type !== 'payoff' && e.type !== 'bright-off')).toEqual([]);
      expect(director.end('ai')).toEqual({ hit: null, card: null });
    }

    // A squash: the card is gone at once; the visitor's payoff rises at +160 and the bright moment ends at +900
    const { director } = at(1000, 'ai');
    expect(director.now().cardAlpha).toBe(0);
    const events = [];
    for (let t = 1; t <= 1000; t += 1) events.push(...director.advance(1).map((e) => ({ ...e, t })));
    expect(events).toEqual([
      { type: 'payoff', n: 0, by: 'visitor', t: 160 },
      { type: 'bright-off', n: 0, t: 900 },
    ]);
    expect(director.finished).toBe(true);

    // A miss: the card fades from where it was over 160 ms, with nothing more
    const miss = at(1000, 'data').director;
    expect(miss.now().cardAlpha).toBe(1);
    miss.advance(80);
    expect(miss.now().cardAlpha).toBeCloseTo(0.5, 5);
    miss.advance(80);
    expect(miss.now().cardAlpha).toBe(0);

    // A press while the card still rises: it stays at that height (a quarter of its lift below its place here)
    for (const key of ['data', 'auto']) {
      const rising = at(8000 + 300, key).director;
      expect(rising.now().offset, key).toBeCloseTo(0.25, 10);
      rising.advance(100);
      expect(rising.now().offset, key).toBeCloseTo(0.25, 10);
    }
  });

  it("a squash while the scene is stopped still names the card's story, but nothing bursts or rises", () => {
    const director = createAttract({ start: 1000 });
    expect(director.end('ai', { live: false }).hit).toBe(0);
    expect(director.now().cardAlpha).toBe(0);
    expect(run(director, 2000)).toEqual([]);
    expect(director.finished).toBe(true);

    const missed = createAttract({ start: 1000 });
    missed.end('data', { live: false });
    expect(missed.now().cardAlpha).toBe(0); // dropped at once: nothing animates it away
  });
});
