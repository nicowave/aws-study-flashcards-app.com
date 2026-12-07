import { cardAt } from './problemCards';

// The attract mode's director (GamepadScene.jsx draws what it says): like an arcade cabinet's, the scene plays
// itself until the visitor presses a key. A problem card drifts in, a dashed ring lands on the skill key that fixes
// it, the controller presses that key on its own (silently), and the card goes poof; its payoff rises into the light;
// the next key's card comes. Each skill takes its turn, clockwise from AI (problemCards.js CARD_ORDER).
//
// Pure: no timers, no DOM. Its clock is the scene's animation clock, so it only moves while the scene does (a fifth
// of the box on screen, the tab visible, not paused), at most 64 ms a step, and never catches up after a wait.

export const ATTRACT = {
  firstAt: 600, // the first card starts settled: the scene's first drawing already shows it
  fadeMs: 400, // the card fades in...
  enterMs: 600, // ...as it rises the last few px into place
  ringAt: 3000, // the dashed ring on its key
  pressAt: 3600, // the key goes down...
  pressMs: 220, // ...for this long
  poofAt: 3700, // the card bursts
  cardOutMs: 160, // and is gone this soon after
  payoffAt: 3860, // its payoff rises once the card has gone: one readable text at a time
  payoffMs: 4000,
  cycle: 8000, // the next card
  squashBrightMs: 900, // after a visitor's squash, the scene stays bright this long behind the opening story
  takeoverOutMs: 160, // a card the visitor's press leaves fades this fast
};

const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

// The attract mode at a moment of its clock: which card, how far into its turn (local), how visible it is, how far
// it still has to rise (offset, 1 to 0, of the card's lift), what its key shows (null, 'ring' or 'press'), and
// whether a press now would squash it (it can be read: half faded in, not yet bursting)
export const attractAt = (clock) => {
  const A = ATTRACT;
  const n = Math.floor(clock / A.cycle);
  const local = clock - n * A.cycle;
  let cardAlpha = 0;
  if (local < A.fadeMs) cardAlpha = smooth(local / A.fadeMs);
  else if (local < A.poofAt) cardAlpha = 1;
  else if (local < A.poofAt + A.cardOutMs) cardAlpha = 1 - (local - A.poofAt) / A.cardOutMs;
  const enter = Math.min(1, local / A.enterMs);
  let demo = null;
  if (local >= A.ringAt && local < A.pressAt) demo = 'ring';
  else if (local >= A.pressAt && local < A.pressAt + A.pressMs) demo = 'press';
  return { n, local, cardAlpha, offset: (1 - enter) ** 2, demo, squashable: cardAlpha >= 0.5 && local < A.poofAt };
};

// What happens between two moments of the clock, in order: a card arrives, bursts, and its payoff rises
export const attractEvents = (from, to) => {
  const A = ATTRACT;
  const events = [];
  for (let n = Math.max(0, Math.floor(from / A.cycle)); n * A.cycle <= to; n += 1) {
    for (const [type, at] of [['card', n * A.cycle], ['poof', n * A.cycle + A.poofAt], ['payoff', n * A.cycle + A.payoffAt]]) {
      if (at > from && at <= to) events.push({ type, n, at });
    }
  }
  return events.sort((a, b) => a.at - b.at);
};

// One attract mode, from its first card until the visitor takes over.
// - advance(dt, { held }) moves the clock and returns what happened. While the visitor points at the controller or
//   has the keyboard's focus in it (held), no demo press starts: the clock waits just before the ring, and a ring
//   already up is taken back (the press comes 600 ms after the hold ends). A press already under way carries on.
// - end(key, { live }) ends it for good: a press of the card's own key, or RUN, while the card can be read squashes
//   it (hit: the card's number; the scene bursts it and opens that card's story). Otherwise the card just fades.
//   After a squash in a running scene, advance() still reports the visitor's payoff and the end of the bright moment.
export const createAttract = ({ start = ATTRACT.firstAt } = {}) => {
  const A = ATTRACT;
  let clock = start;
  let ended = null; // { n, hit, live, from (the card's alpha then), since (ms) }

  const advance = (dt, { held = false } = {}) => {
    if (ended) {
      const before = ended.since;
      ended.since += dt;
      if (!ended.hit || !ended.live) return [];
      const events = [];
      if (before < A.takeoverOutMs && ended.since >= A.takeoverOutMs) events.push({ type: 'payoff', n: ended.n, by: 'visitor' });
      if (before < A.squashBrightMs && ended.since >= A.squashBrightMs) events.push({ type: 'bright-off', n: ended.n });
      return events;
    }
    let to = clock + dt;
    if (held) {
      const n = Math.floor(clock / A.cycle);
      const local = clock - n * A.cycle;
      const wait = n * A.cycle + A.ringAt - 1;
      if (local < A.pressAt) {
        if (local >= A.ringAt) clock = wait; // take the ring back
        to = Math.min(to, wait);
      }
    }
    const events = attractEvents(clock, to);
    clock = Math.max(clock, to);
    return events;
  };

  const now = () => {
    const state = attractAt(clock);
    if (!ended) return state;
    // Ended: the card fades from where it was, still part way up if it was rising (the clock stopped there; dropped at
    // once when the scene was not running); no ring, no press
    const fade = ended.live ? Math.max(0, 1 - ended.since / A.takeoverOutMs) : 0;
    return { ...state, n: ended.n, cardAlpha: ended.from * fade, demo: null, squashable: false };
  };

  const end = (key, { live = true } = {}) => {
    if (ended) return { hit: null, card: null };
    const state = attractAt(clock);
    const card = cardAt(state.n);
    const hit = state.squashable && (key === card.key || key === 'run');
    // A squashed card bursts at once: it is gone, not faded
    ended = { n: state.n, hit, live, from: hit ? 0 : state.cardAlpha, since: 0 };
    return { hit: hit ? state.n : null, card };
  };

  return {
    advance,
    now,
    end,
    get clock() { return clock; },
    get done() { return Boolean(ended); },
    // Once ended, nothing more to report: the visitor's payoff has risen and the bright moment is over
    get finished() { return Boolean(ended) && (!ended.hit || !ended.live || ended.since >= A.squashBrightMs); },
  };
};
