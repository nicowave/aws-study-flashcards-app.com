import { describe, it, expect, vi, beforeEach, afterEach, onTestFinished } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { render, renderHook, screen, within, fireEvent, act } from '@testing-library/react';
import GamepadScene, { SKILL_KEYS, XP_PER_STORY, dpadDirection, dpadLean, fromPointer, panelScroll } from './GamepadScene';
import { KINDS, TIMELINE, LAST_STEP, Query, useGamepadStory } from './GamepadStory';
import { AUTOMATIONS, INVESTIGATIONS, REWARDS } from '../data/gamepadStories';

// The game controller's keys play a short level-up story in a panel (GamepadStory.jsx). Only the story's
// timeouts are faked: the scene's canvas draws nothing in jsdom (setup.js), so no frames are involved.
const key = (name) => screen.getByRole('button', { name });
const CHORE = /automate a work chore/i;
const MODERNIZE = /modernize an old way of working/i;
const SQL = /data: investigate a problem with data/i;
const AI = /ai: solve a work problem with ai/i;
const RUN = /run: surprise me/i;
const panel = () => screen.queryByRole('region', { name: 'Level up story' });
const status = () => document.querySelector('.gamepad-scene-status');
const finish = () => act(() => { vi.advanceTimersByTime(TIMELINE.automation[LAST_STEP].at + 100); });
// Every part of a story is in the panel from the press, hidden until its moment: what the visitor sees is what is
// visible (jest-dom follows the inline visibility up the tree)
const stage = (story) => [...story.querySelectorAll('.gamepad-story-stage > p')].filter((p) => p.style.visibility !== 'hidden').map((p) => p.textContent);
const seen = (story, text) => within(story).getByText(text);
// The rewards each kind of story may show, written out rather than asked of the code under test
const FITS = Object.fromEntries(['automation', 'modernize', 'ai', 'sql'].map((set) => [set, [...REWARDS.any, ...REWARDS[set]]]));
// Which reward set each kind of story draws from, written out here so a wrong `rewards` in KINDS fails the test
const SET_OF = { ai: 'ai', chore: 'automation', modernize: 'modernize', sql: 'sql' };
// A small seeded random (mulberry32), so a test that shuffles is the same every run
const seeded = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const reduced = (on) => vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({
  matches: on && query.includes('reduce'), media: query, onchange: null,
  addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent() { return false; },
}));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  reduced(false);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('the game controller keys', () => {
  it('are real buttons that say what they do, with a hint until the first press', () => {
    const { container } = render(<GamepadScene />);
    for (const name of [AI, CHORE, MODERNIZE, SQL, RUN]) expect(key(name).tagName).toBe('BUTTON');
    expect(container.querySelector('.gamepad-hint')).toHaveTextContent('Try a button');
    fireEvent.click(key(RUN));
    expect(container.querySelector('.gamepad-hint')).toBeNull();
  });

  it('{ } automates a work chore: headache, progress, the fix, then the level up with rewards and the skill', () => {
    render(<GamepadScene />);
    fireEvent.click(key(CHORE));
    const story = panel();
    const shown = AUTOMATIONS.find((s) => s.kind === 'chore' && within(story).queryByText(s.headache));
    expect(shown).toBeTruthy();
    expect(status()).toHaveTextContent(`Leveling you up: ${shown.headache}.`);

    expect(seen(story, shown.fix)).not.toBeVisible();
    expect(seen(story, shown.saved)).not.toBeVisible();

    act(() => { vi.advanceTimersByTime(TIMELINE.automation[0].at); });
    expect(stage(story)).toEqual(['Leveling you up…']);
    const bar = within(story).getByRole('progressbar');
    expect(Number(bar.getAttribute('aria-valuenow'))).toBe(35);

    act(() => { vi.advanceTimersByTime(TIMELINE.automation[1].at - TIMELINE.automation[0].at); });
    expect(stage(story)).toEqual(['Blasting through a genius solution…']);
    expect(seen(story, shown.fix)).toBeVisible();
    expect(seen(story, shown.saved)).not.toBeVisible();

    act(() => { vi.advanceTimersByTime(TIMELINE.automation[2].at - TIMELINE.automation[1].at); });
    expect(stage(story)).toEqual(['SOLUTION COMPLETE']);
    expect(Number(bar.getAttribute('aria-valuenow'))).toBe(100);
    expect(status()).toHaveTextContent(`Solution complete: ${shown.fix}. ${shown.saved}. You leveled up!`);

    finish();
    expect(stage(story)).toEqual(['You did it! You leveled up!']);
    expect(seen(story, shown.saved)).toBeVisible();
    expect(seen(story, shown.skill)).toBeVisible();
    expect(story).toHaveTextContent(`Built with skills from ${shown.skill}`);
    const rewards = within(story).getAllByRole('listitem').map((li) => li.textContent);
    expect(rewards).toHaveLength(3);
    for (const r of rewards) expect(FITS.automation).toContain(r);
  });

  it('lays a story out like a side panel: a header bar, labelled parts in order, the skill at the foot', () => {
    render(<GamepadScene />);
    const labels = (story) => [...story.querySelectorAll('.gamepad-story-body > .gamepad-story-part')]
      .map((part) => part.querySelector('.gamepad-story-label')?.textContent ?? null);
    fireEvent.click(key(CHORE));
    let story = panel();
    const head = story.querySelector('.gamepad-story-head');
    expect(head).toHaveTextContent('Level Up');
    expect(within(head).getByRole('button', { name: 'Close the level-up story' })).toBeTruthy();
    expect(labels(story)).toEqual(['Work headache', 'The fix', 'Result']);
    // The bar sits with the headache it solves; the rewards with the result; the skill at the foot, after the body
    const [problem, , result] = story.querySelectorAll('.gamepad-story-part');
    expect(within(problem).getByRole('progressbar')).toBeTruthy();
    expect(result.querySelectorAll('.gamepad-story-rewards > li')).toHaveLength(3); // hidden until the level up
    const foot = story.querySelector('.gamepad-story-body + .gamepad-story-foot');
    expect(foot).toHaveTextContent(/^Built with skills from /);

    fireEvent.click(key(SQL));
    story = panel();
    const shown = INVESTIGATIONS.find((q) => within(story).queryByText(q.question));
    expect(labels(story)).toEqual([shown.topic, null, 'Insight']); // the query part is named by its bar's words
    const query = story.querySelectorAll('.gamepad-story-part')[1];
    expect(within(query).getByRole('progressbar')).toBeTruthy();
    expect(query.querySelector('.gamepad-story-swap')).toBeTruthy();
    expect(story.querySelector('.gamepad-story-foot')).toBeNull(); // no course teaches SQL, so no skill to name
  });

  it('docks the panel to the scene\'s right edge from 1280 px, as tall as the scene, and wipes it in without a slide', () => {
    const css = readFileSync(join(process.cwd(), 'src/components/GamepadScene.css'), 'utf8');
    const wide = css.slice(css.indexOf('@media (min-width: 1280px)'));
    const panelRule = /\.gamepad-story \{([^}]*)\}/.exec(wide)[1];
    for (const rule of ['position: absolute;', 'top: 1px;', 'right: 0;', 'bottom: 1px;', 'animation: gamepad-story-dock']) {
      expect(panelRule).toContain(rule);
    }
    // A box moved past the page's right edge, even for a moment, would make the page scroll sideways
    const dock = /@keyframes gamepad-story-dock \{([\s\S]*?)\n\}/.exec(css)[1];
    expect(dock).toMatch(/clip-path/);
    expect(dock).not.toMatch(/transform|translate/);
    const still = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));
    expect(still).toMatch(/\.gamepad-story,\s*\n\s*\.gamepad-story-later\.is-shown \.gamepad-story-rewards li \{\s*animation: none;/);
  });

  it('</> modernizes an old way of working', () => {
    render(<GamepadScene />);
    fireEvent.click(key(MODERNIZE));
    expect(AUTOMATIONS.some((s) => s.kind === 'modernize' && within(panel()).queryByText(s.headache))).toBe(true);
    expect(panel()).toHaveTextContent('Modernization');
  });

  it('SQL investigates a problem: the question and the query, then a 3-row sample result and what it means', () => {
    render(<GamepadScene />);
    fireEvent.click(key(SQL));
    const story = panel();
    const shown = INVESTIGATIONS.find((q) => within(story).queryByText(q.question));
    expect(shown).toBeTruthy();
    const query = story.querySelector('.gamepad-story-sql');
    expect(query.textContent).toBe(shown.sql);
    expect(query).toBeVisible();
    expect(within(story).queryByRole('table')).toBeNull(); // there, but hidden until the query has run
    expect(within(story).queryByRole('button', { name: 'See the query' })).toBeNull();
    expect(status()).toHaveTextContent(`Running a query: ${shown.question}`);

    act(() => { vi.advanceTimersByTime(TIMELINE.sql[LAST_STEP].at + 100); });
    expect(query).not.toBeVisible(); // the result takes the query's place
    const table = within(story).getByRole('table', { name: 'Result (sample data)' });
    expect(within(table).getAllByRole('columnheader').map((th) => th.textContent)).toEqual(shown.columns);
    expect(within(table).getAllByRole('row')).toHaveLength(4);
    expect(seen(story, shown.insight)).toBeVisible();
    const rewards = within(story).getAllByRole('listitem').map((li) => li.textContent);
    expect(rewards[0]).toBe('+XP: data skills leveled up');
    expect(FITS.sql).toContain(rewards[1]); // never an automation's reward
    expect(status()).toHaveTextContent(`Query complete. ${shown.insight}`);
  });

  it('SQL keeps the query within reach once the result is in', () => {
    render(<GamepadScene />);
    fireEvent.click(key(SQL));
    let story = panel();
    act(() => { vi.advanceTimersByTime(TIMELINE.sql[2].at - 1); });
    expect(within(story).queryByRole('button', { name: 'See the query' })).toBeNull();
    act(() => { vi.advanceTimersByTime(1); }); // the result is in: the button comes with it
    expect(within(story).getByRole('button', { name: 'See the query' })).toBeVisible();
    act(() => { vi.advanceTimersByTime(TIMELINE.sql[LAST_STEP].at); });
    const query = story.querySelector('.gamepad-story-sql');
    const peek = within(story).getByRole('button', { name: 'See the query' });
    expect(peek).toHaveAttribute('aria-controls', story.querySelector('.gamepad-story-swap').id);
    fireEvent.click(peek);
    expect(query).toBeVisible();
    expect(within(story).queryByRole('table')).toBeNull();
    fireEvent.click(within(story).getByRole('button', { name: 'See the result' }));
    expect(query).not.toBeVisible();
    expect(within(story).getByRole('table')).toBeVisible();

    // A new investigation starts again from its own result, whatever the last one showed
    fireEvent.click(within(story).getByRole('button', { name: 'See the query' }));
    fireEvent.click(key(SQL));
    act(() => { vi.advanceTimersByTime(TIMELINE.sql[LAST_STEP].at + 100); });
    story = panel();
    expect(within(story).getByRole('table')).toBeVisible();
    expect(within(story).getByRole('button', { name: 'See the query' })).toBeVisible();
  });

  // jsdom has no layout: the panel and the key get the boxes a 1024 x 600 window would give them, the sticky header
  // ends 72 px down (scroll-padding-top 88 px), and every scrollBy is recorded. The story's first part (its headache or
  // question) ends firstHeight px below the panel's top.
  const layout = ({ docked = false, keyTop = 300, panelTop = 420, panelHeight = 460, firstHeight = 120, view = 600, pad = 88 } = {}) => {
    const scrolled = [];
    vi.stubGlobal('innerHeight', view);
    vi.spyOn(window, 'scrollBy').mockImplementation((options) => { scrolled.push(options); });
    // scrollIntoView moved the page too (jsdom has none): any call counts as a move
    const had = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollIntoView');
    Element.prototype.scrollIntoView = function scrollIntoView(options) { scrolled.push({ intoView: options }); };
    onTestFinished(() => {
      if (had) Object.defineProperty(Element.prototype, 'scrollIntoView', had);
      else delete Element.prototype.scrollIntoView;
    });
    const style = window.getComputedStyle;
    // The real declaration with one value swapped (a copy would lose its methods, which the role queries use)
    const swap = (real, name, value) => new Proxy(real, {
      get: (target, prop) => (prop === name ? value : typeof target[prop] === 'function' ? target[prop].bind(target) : target[prop]),
    });
    vi.spyOn(window, 'getComputedStyle').mockImplementation((el, ...rest) => {
      const real = style(el, ...rest);
      if (el === document.documentElement) return swap(real, 'scrollPaddingTop', `${pad}px`);
      if (el.classList?.contains('gamepad-story')) return swap(real, 'position', docked ? 'absolute' : 'relative');
      return real;
    });
    const rect = Element.prototype.getBoundingClientRect;
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function box() {
      if (this.classList.contains('gamepad-story')) return { top: panelTop, bottom: panelTop + panelHeight, left: 0, right: 640, width: 640, height: panelHeight };
      if (this.classList.contains('gamepad-story-part')) return { top: panelTop + 40, bottom: panelTop + firstHeight, left: 0, right: 640, width: 640, height: firstHeight - 40 };
      // The d-pad stands 30 px higher than the keys, as on a phone
      if (this.classList.contains('gamepad-dpad')) return { top: keyTop - 30, bottom: keyTop + 16, left: 0, right: 46, width: 46, height: 46 };
      if (this.tagName === 'BUTTON' && this.closest('.gamepad-scene-pad')) return { top: keyTop, bottom: keyTop + 40, left: 0, right: 40, width: 40, height: 40 };
      return rect.call(this);
    });
    return scrolled;
  };

  it('brings the panel into view with each press below 1280 px, and leaves the focus on the key', () => {
    const scrolled = layout({ keyTop: 300, panelTop: 420, panelHeight: 240 });
    render(<GamepadScene />);
    expect(scrolled).toHaveLength(0);
    const sql = key(SQL);
    sql.focus();
    fireEvent.click(sql); // a click with detail 0: Enter, Space or a screen reader
    expect(scrolled).toEqual([{ top: 76 }]); // its end, 660, comes to 16 px above the window's bottom
    expect(document.activeElement).toBe(sql);
    fireEvent.click(key(CHORE), { detail: 1 }); // a mouse's click: the panel under the scene needs the scroll all the same
    expect(scrolled).toEqual([{ top: 76 }, { top: 76 }]); // once per press
  });

  it('stops scrolling before the buttons of the controller go under the sticky header (WCAG 2.4.11)', () => {
    // The panel's end is 296 px below the window, but the d-pad, the highest button, is 182 px below the header's
    // line (88 px): the pressed key, 30 px lower, stays in sight with the rest
    const scrolled = layout({ keyTop: 300, panelTop: 420, panelHeight: 460 });
    render(<GamepadScene />);
    const sql = key(SQL);
    sql.focus();
    fireEvent.click(sql);
    expect(scrolled).toEqual([{ top: 182 }]);
    expect(document.activeElement).toBe(sql);
    fireEvent.click(within(panel()).getByRole('button', { name: 'Close the level-up story' }));
    expect(scrolled).toHaveLength(1); // closing does not move the page
  });

  it('leaves the page where it is when the panel is already in view', () => {
    const scrolled = layout({ keyTop: 120, panelTop: 300, panelHeight: 280 }); // ends at 580: 20 px to spare
    render(<GamepadScene />);
    fireEvent.click(key(SQL));
    expect(panel()).toBeInTheDocument();
    expect(scrolled).toHaveLength(0);
  });

  it('never moves the page under a mouse or a finger for the panel docked beside the controller (from 1280 px)', () => {
    const scrolled = layout({ docked: true, keyTop: 300, panelTop: 200, panelHeight: 460 }); // its end 60 px below
    render(<GamepadScene />);
    fireEvent.click(key(SQL), { detail: 1 });
    fireEvent.click(key(CHORE), { detail: 2 });
    expect(panel()).toBeInTheDocument();
    expect(scrolled).toHaveLength(0);
  });

  it("brings the docked panel's end into view for a keyboard's press, with the keys still in sight", () => {
    const scrolled = layout({ docked: true, keyTop: 300, panelTop: 200, panelHeight: 460 });
    render(<GamepadScene />);
    const sql = key(SQL);
    sql.focus();
    fireEvent.click(sql);
    expect(scrolled).toEqual([{ top: 60 }]); // to the window's bottom: its hard shadow is on its left
    expect(document.activeElement).toBe(sql);
  });

  it("scrolls back up to the docked panel's start for a keyboard's press after the browser's focus scroll hid it", () => {
    // 1366 x 657 after Tab: the browser centred the key, and the scene's top, with the docked panel's, is 127 px above
    // the header's line
    const scrolled = layout({ docked: true, view: 657, pad: 88, keyTop: 361, panelTop: -39, panelHeight: 518 });
    render(<GamepadScene />);
    const sql = key(SQL);
    sql.focus();
    fireEvent.click(sql);
    expect(scrolled).toEqual([{ top: -127 }]);
    expect(document.activeElement).toBe(sql);
    fireEvent.click(key(CHORE), { detail: 1 }); // a mouse's press beside the docked panel still never moves the page
    expect(scrolled).toHaveLength(1);
  });

  it('shows the start of the story on a landscape phone, past the keys for a tap, the focused key kept for a keyboard', () => {
    // 844 x 340: the header's line is 134 px down, so the panel's end can't show and the d-pad (the highest button, at
    // 150) allows 16 px, which leaves the story's first part (450) under the window's bottom
    const scrolled = layout({ view: 340, pad: 134, keyTop: 180, panelTop: 330, panelHeight: 470, firstHeight: 120 });
    render(<GamepadScene />);
    fireEvent.click(key(SQL), { detail: 1 });
    expect(scrolled).toEqual([{ top: 126 }]); // the first part ends 16 px above the window's bottom
    const chore = key(CHORE);
    chore.focus();
    fireEvent.click(chore); // a keyboard's press: the key's bottom edge stays below the header (WCAG 2.4.11)
    expect(scrolled).toEqual([{ top: 126 }, { top: 86 }]);
    expect(document.activeElement).toBe(chore);
  });

  it('works out the scroll from the panel, the keys, the window and the header', () => {
    // A 600 px window, the header's line 88 px down; the highest button at 300, the pressed key at 330 to 370
    const at = { panelTop: 420, panelBottom: 880, firstBottom: 540, keyTop: 300, pressedTop: 330, pressedBottom: 370, view: 600, pad: 88 };
    expect(panelScroll(at)).toBe(212); // held back by the highest button
    expect(panelScroll({ ...at, byPointer: true })).toBe(212); // the story's first part is in view by then
    expect(panelScroll({ ...at, panelBottom: 700 })).toBe(116); // the whole panel, 16 px above the window's bottom
    expect(panelScroll({ ...at, panelTop: 300, panelBottom: 500, firstBottom: 420 })).toBe(0); // already in view
    expect(panelScroll({ ...at, keyTop: 60, pressedTop: 90, pressedBottom: 130 })).toBe(0); // the keys at the header
    // Docked beside the controller and taller than the room: its start stops at the header's line
    const docked = { ...at, panelTop: 200, panelBottom: 1000, firstBottom: 320, margin: 0 };
    expect(panelScroll(docked)).toBe(112);
    // A landscape phone: past the keys for the story's first part, but not past the focused key's bottom edge
    const phone = { panelTop: 330, panelBottom: 800, firstBottom: 450, keyTop: 150, pressedTop: 190, pressedBottom: 220, view: 340, pad: 134 };
    expect(panelScroll({ ...phone, byPointer: true })).toBe(126);
    expect(panelScroll(phone)).toBe(86);
    // A keyboard's press while the browser was still scrolling to the focused key: it comes up from under the
    // window's bottom (8 px above it), the panel's start held back no longer (1280 x 450, docked)
    const late = { panelTop: 309, panelBottom: 795, firstBottom: 429, keyTop: 632, pressedTop: 685, pressedBottom: 705, view: 450, pad: 87, margin: 0 };
    expect(panelScroll(late)).toBe(263);
    // Docked with its start above the header's line (after Tab): back down to it, the pressed key kept 8 px above the
    // window's bottom
    const up = { panelTop: -39, panelBottom: 479, firstBottom: 81, keyTop: 361, pressedTop: 361, pressedBottom: 401, view: 657, pad: 88, margin: 0 };
    expect(panelScroll(up)).toBe(-127);
    expect(panelScroll({ ...up, view: 450 })).toBe(-41);
  });

  it('tells a pointer press from a keyboard or an assistive technology', () => {
    expect(fromPointer({ detail: 1 })).toBe(true); // a mouse, a finger or a pen
    expect(fromPointer({ nativeEvent: { detail: 2 } })).toBe(true); // React's event: the browser's inside
    expect(fromPointer({ detail: 0, pointerType: 'mouse' })).toBe(true);
    expect(fromPointer({ detail: 0 })).toBe(false); // Enter, Space or a screen reader
    expect(fromPointer({ detail: 0, pointerType: '' })).toBe(false); // Chrome's click from a key
    expect(fromPointer({ detail: 1, mozInputSource: 0, isTrusted: true })).toBe(false); // JAWS or NVDA in Firefox
    Object.defineProperty(window.navigator, 'userAgent', { value: 'Mozilla/5.0 (Linux; Android 15)', configurable: true });
    onTestFinished(() => { delete window.navigator.userAgent; });
    expect(fromPointer({ type: 'click', detail: 1, pointerType: 'touch', buttons: 1 })).toBe(false); // TalkBack
    expect(fromPointer({ type: 'click', detail: 1, pointerType: 'touch', buttons: 0 })).toBe(true); // a finger
  });

  it('highlights every SQL keyword in every query', () => {
    for (const q of INVESTIGATIONS) {
      const { container, unmount } = render(<Query sql={q.sql} />);
      const plain = [...container.querySelector('code').childNodes].filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => n.textContent).join(' ');
      expect(plain.replace(/'[^']*'/g, ''), q.id).not.toMatch(/\b[A-Z]{2,}\b/);
      unmount();
    }
  });

  it('a press during a story starts the new one from the beginning', () => {
    render(<GamepadScene />);
    fireEvent.click(key(CHORE));
    act(() => { vi.advanceTimersByTime(1000); });
    fireEvent.click(key(MODERNIZE));
    const story = panel();
    // Past the moment the first story's second step was due (1300 ms after the first press)
    act(() => { vi.advanceTimersByTime(TIMELINE.automation[1].at - 1000 + 100); });
    expect(story).toHaveTextContent('Modernization');
    expect(stage(story)).toEqual(['Leveling you up…']);
    act(() => { vi.advanceTimersByTime(TIMELINE.automation[1].at); });
    expect(stage(story)).toEqual(['Blasting through a genius solution…']);
  });

  it('leaves no timer behind when the page goes', () => {
    const { unmount } = render(<GamepadScene />);
    fireEvent.click(key(RUN));
    expect(vi.getTimerCount()).toBeGreaterThan(0);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('shows a different story with each press of the same key, until it has shown them all', () => {
    render(<GamepadScene />);
    const chores = AUTOMATIONS.filter((s) => s.kind === 'chore');
    const ids = new Set();
    for (let i = 0; i < chores.length; i += 1) {
      fireEvent.click(key(CHORE));
      ids.add(chores.find((s) => within(panel()).queryByText(s.headache)).id);
    }
    expect(ids.size).toBe(chores.length);
  });

  it("plays a story asked for by name (the attract mode's squashed card), then every other story of that key before it comes back", () => {
    const pools = [
      ['ai', AUTOMATIONS.filter((s) => s.kind === 'ai')],
      ['chore', AUTOMATIONS.filter((s) => s.kind === 'chore')],
      ['modernize', AUTOMATIONS.filter((s) => s.kind === 'modernize')],
      ['sql', INVESTIGATIONS],
    ];
    const presses = (result, kind, count) => Array.from({ length: count }, () => {
      act(() => { result.current.play(kind); });
      return result.current.story.item;
    });
    for (let seed = 1; seed <= 20; seed += 1) {
      for (const [kind, pool] of pools) {
        const wanted = pool[seed % pool.length];
        const label = `seed ${seed}, ${kind}`;
        // As in the app: the squash is the page view's first press, so no round is under way yet
        const fresh = renderHook(() => useGamepadStory({ reduced: true, random: seeded(seed) })).result;
        act(() => { fresh.current.play(kind, wanted); });
        expect(fresh.current.story.item, label).toBe(wanted);
        expect(fresh.current.story.kind, label).toBe(kind);
        const next = presses(fresh, kind, pool.length - 1);
        expect(new Set(next).size, label).toBe(pool.length - 1);
        expect(next, label).not.toContain(wanted);
        expect(presses(fresh, kind, 1)[0], label).not.toBe(next.at(-1)); // the new round, as always, not the last one again

        // Asked for in a round already under way: it leaves the rest of that round too
        const { result } = renderHook(() => useGamepadStory({ reduced: true, random: seeded(seed) }));
        act(() => { result.current.play(kind); });
        const first = result.current.story.item;
        act(() => { result.current.play(kind, wanted); });
        expect(result.current.story.item, label).toBe(wanted);
        const rest = pool.filter((s) => s !== first && s !== wanted);
        expect(new Set(presses(result, kind, rest.length)), label).toEqual(new Set(rest));
      }
    }
  });

  it('never shows the same story twice in a row, also when a new round starts, and gives rewards that fit it', () => {
    for (let seed = 1; seed <= 20; seed += 1) {
      const { result } = renderHook(() => useGamepadStory({ reduced: true, random: seeded(seed) }));
      for (const kind of ['ai', 'chore', 'modernize', 'sql']) {
        let before = null;
        for (let i = 0; i < 30; i += 1) {
          act(() => { result.current.play(kind); });
          const { item, rewards } = result.current.story;
          expect(item.id, `seed ${seed}, ${kind}, press ${i + 1}`).not.toBe(before);
          before = item.id;
          // and only rewards that fit the kind of story (an investigation saves no evenings)
          for (const r of rewards) expect(FITS[SET_OF[kind]], `${kind}: ${r}`).toContain(r);
        }
      }
    }
  });

  it('closes with its close button or Escape, and gives the focus back to the key that opened it', () => {
    render(<GamepadScene />);
    const sql = key(SQL);
    sql.focus();
    fireEvent.click(sql);
    fireEvent.click(within(panel()).getByRole('button', { name: 'Close the level-up story' }));
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(sql);

    fireEvent.click(key(CHORE));
    fireEvent.keyDown(panel(), { key: 'Escape' });
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(key(CHORE));
  });

  it('shows the end at once, with no moving bar, when the visitor prefers reduced motion', () => {
    vi.restoreAllMocks();
    reduced(true);
    render(<GamepadScene />);
    fireEvent.click(key(CHORE));
    const story = panel();
    expect(stage(story)).toEqual(['You did it! You leveled up!']);
    expect(story.querySelector('.gamepad-story-win')).toBeVisible();
    expect(within(story).getByRole('progressbar').getAttribute('aria-valuenow')).toBe('100');
    expect(story.querySelector('.gamepad-story-fill').style.transitionDuration).toBe('0ms');

    // An investigation shows its result at once, and its query is a press away
    fireEvent.click(key(SQL));
    expect(within(panel()).getByRole('table')).toBeVisible();
    fireEvent.click(within(panel()).getByRole('button', { name: 'See the query' }));
    expect(panel().querySelector('.gamepad-story-sql')).toBeVisible();
  });

  it('puts the pause and mute buttons before the keys, as they are on screen (top left), then the controller from left to right', () => {
    render(<GamepadScene />);
    const buttons = screen.getAllByRole('button').map((b) => b.getAttribute('aria-label') || b.textContent);
    expect(buttons).toEqual([
      'Pause animation', 'Mute sounds', 'D-pad: moves the picture of the controller',
      'Pause: pauses the animation', 'Run: surprise me with a level-up',
      // the skill diamond top to bottom, left to right: AI, Modernize, Automate, Data
      'AI: solve a work problem with AI', 'Modernize an old way of working', 'Automate a work chore', 'Data: investigate a problem with data',
    ]);
  });
});

describe('the skill diamond, the mission screen and the PAUSE key', () => {
  // jsdom has no PointerEvent: a mouse event that also carries the pointer's type stands in for it
  class PointerEvent extends MouseEvent {
    constructor(type, init = {}) {
      super(type, init);
      this.pointerType = init.pointerType ?? '';
    }
  }
  beforeEach(() => { vi.stubGlobal('PointerEvent', PointerEvent); });
  const title = () => document.querySelector('.gamepad-screen-title').textContent;
  const sub = () => document.querySelector('.gamepad-screen-sub').textContent;

  it('AI plays a problem AI takes off someone\'s hands, and names the AI Practitioner certification at the end', () => {
    render(<GamepadScene />);
    fireEvent.click(key(AI));
    const story = panel();
    expect(within(story).getByText('AI solution')).toBeTruthy();
    const shown = AUTOMATIONS.find((s) => s.kind === 'ai' && within(story).queryByText(s.headache));
    expect(shown).toBeTruthy();
    finish();
    expect(story.querySelector('.gamepad-story-foot')).toHaveTextContent('Built with skills from AWS AI Practitioner');
    const rewards = [...story.querySelectorAll('.gamepad-story-rewards li')].map((li) => li.textContent);
    for (const r of rewards) expect(FITS.ai, r).toContain(r); // no "Genius script!" for an AI fix
    expect(seen(story, shown.fix)).toBeVisible();
  });

  it('Data plays an investigation, and RUN, given time, every kind of story', () => {
    vi.spyOn(Math, 'random').mockImplementation(seeded(7));
    render(<GamepadScene />);
    fireEvent.click(key(SQL));
    expect(within(panel()).getByText('Data investigation')).toBeTruthy();
    // Pressed on the controller (the button's own kind), each story's chip says which kind it is
    const chips = new Set();
    for (let i = 0; i < 40; i += 1) {
      fireEvent.click(key(RUN));
      chips.add(Object.values(KINDS).map((k) => k.chip).find((chip) => within(panel()).queryByText(chip)));
    }
    expect([...chips].sort()).toEqual(Object.values(KINDS).map((k) => k.chip).sort());
  });

  it('counts the XP at once when the visitor prefers reduced motion (the story shows its end at once)', () => {
    reduced(true);
    render(<GamepadScene />);
    fireEvent.click(key(AI));
    expect([title(), sub()]).toEqual(['LEVEL UP!', `XP ${XP_PER_STORY}`]);
    fireEvent.click(key(SQL));
    expect(sub()).toBe(`XP ${2 * XP_PER_STORY}`);
  });

  it('keeps every skill key a round button with its own icon and name, and no two in one place', () => {
    render(<GamepadScene />);
    const places = new Set();
    for (const { key: id, label } of SKILL_KEYS) {
      const button = key(label);
      expect(button).toHaveAttribute('data-key', id);
      expect(button).toHaveAttribute('title', label);
      expect(button.querySelector('svg.gamepad-btn-icon')).toHaveAttribute('aria-hidden', 'true');
      places.add(`${button.style.left},${button.style.top}`);
    }
    expect(places.size).toBe(SKILL_KEYS.length);
  });

  it('screen: says to try a button, names the key under the mouse or the keyboard focus, follows the story and counts XP', () => {
    render(<GamepadScene />);
    expect(document.querySelector('.gamepad-screen')).toHaveAttribute('aria-hidden', 'true'); // the keys' names and the status line say it all
    expect([title(), sub()]).toEqual(['READY', 'Try a button']); // after a drawn arrow
    fireEvent.pointerEnter(key(MODERNIZE), { pointerType: 'mouse' });
    expect(title()).toBe('MODERNIZE');
    fireEvent.pointerLeave(key(MODERNIZE));
    expect(title()).toBe('READY');
    act(() => { key(SQL).focus(); }); // from the keyboard (:focus-visible)
    expect(title()).toBe('DATA');
    act(() => { key(SQL).blur(); });

    fireEvent.click(key(AI));
    expect([title(), sub()]).toEqual(['AI', 'XP 0']); // the hint has done its job
    finish();
    expect([title(), sub()]).toEqual(['LEVEL UP!', `XP ${XP_PER_STORY}`]);

    // A story replaced before its end earns nothing; the one that replaced it does, once
    fireEvent.click(key(SQL));
    expect(title()).toBe('DATA');
    fireEvent.click(key(CHORE));
    expect(title()).toBe('AUTOMATE');
    finish();
    act(() => { vi.advanceTimersByTime(10000); });
    expect(sub()).toBe(`XP ${2 * XP_PER_STORY}`);

    // Closed before its end, from the keyboard: no XP either, and the focus, back on RUN, is the keyboard's
    // (:focus-visible), so the screen names it
    fireEvent.click(key(RUN));
    fireEvent.keyDown(within(panel()).getByRole('button', { name: 'Close the level-up story' }), { key: 'Escape' });
    act(() => { vi.advanceTimersByTime(10000); });
    expect([title(), sub()]).toEqual(['SURPRISE', `XP ${2 * XP_PER_STORY}`]);
    act(() => { key(RUN).blur(); });
    expect(title()).toBe('READY');
  });

  it('screen: closing with the mouse gives the focus back to the key without naming it (no :focus-visible)', () => {
    // jsdom counts every focus as :focus-visible; a browser does not after a click
    const matches = Element.prototype.matches;
    vi.spyOn(Element.prototype, 'matches').mockImplementation(function match(selector) {
      return selector === ':focus-visible' ? false : matches.call(this, selector);
    });
    render(<GamepadScene />);
    fireEvent.click(key(RUN), { detail: 1 });
    fireEvent.click(within(panel()).getByRole('button', { name: 'Close the level-up story' }), { detail: 1 });
    expect(document.activeElement).toBe(key(RUN));
    expect(title()).toBe('READY');
  });

  it('screen: names the key again when its story closes with the keyboard focus or the mouse still on it', () => {
    render(<GamepadScene />);
    act(() => { key(AI).focus(); }); // from the keyboard (:focus-visible)
    fireEvent.click(key(AI)); // Enter: the screen follows the story
    finish();
    expect(title()).toBe('LEVEL UP!');
    fireEvent.keyDown(key(AI), { key: 'Escape' }); // the focus never left the key: no focus event comes
    expect(document.activeElement).toBe(key(AI));
    expect(title()).toBe('AI');
    act(() => { key(AI).blur(); });
    expect(title()).toBe('READY');
  });

  it('screen: names the key under the mouse again when its story closes', () => {
    // jsdom counts every focus as :focus-visible; a browser does not after a click
    const matches = Element.prototype.matches;
    vi.spyOn(Element.prototype, 'matches').mockImplementation(function match(selector) {
      return selector === ':focus-visible' ? false : matches.call(this, selector);
    });
    render(<GamepadScene />);
    fireEvent.pointerEnter(key(SQL), { pointerType: 'mouse' });
    fireEvent.click(key(SQL), { detail: 1 });
    finish();
    fireEvent.keyDown(key(SQL), { key: 'Escape' }); // the mouse has not moved: no pointer event comes
    expect(title()).toBe('DATA');
    fireEvent.pointerLeave(key(SQL));
    expect(title()).toBe('READY');
  });

  it('screen: a click leaves the story on the screen, not the name of the key it clicked', () => {
    render(<GamepadScene />);
    fireEvent.pointerEnter(key(AI), { pointerType: 'mouse' });
    fireEvent.click(key(AI));
    finish();
    expect(title()).toBe('LEVEL UP!');
  });

  it('PAUSE on the controller pauses the scene as the Pause animation button does, and says what it will do next', () => {
    render(<GamepadScene />);
    const pause = screen.getByRole('button', { name: 'Pause: pauses the animation' });
    fireEvent.click(pause);
    expect(screen.getByRole('button', { name: 'Play animation' })).toBeTruthy(); // one state, two buttons
    expect(pause).toHaveAccessibleName('Play: plays the animation again');
    fireEvent.click(screen.getByRole('button', { name: 'Play animation' }));
    expect(pause).toHaveAccessibleName('Pause: pauses the animation');
    expect(pause.dataset.key).toBeUndefined(); // the scene never presses it: it is not a story key
  });

  it('under reduced motion has no PAUSE key (nothing moves), and RUN takes the middle', () => {
    reduced(true);
    render(<GamepadScene />);
    expect(screen.queryByRole('button', { name: /pause/i })).toBeNull();
    const run = key(RUN);
    const middle = parseFloat(run.style.left) + parseFloat(run.style.width) / 2;
    expect(middle).toBeCloseTo(50, 0);
  });
});

describe('the d-pad', () => {
  const DPAD = 'D-pad: moves the picture of the controller';
  const pad = () => document.querySelector('.gamepad-scene-pad');
  const lit = () => [...document.querySelectorAll('.gamepad-arm.is-lit .gamepad-arrow')].map((a) => a.dataset.dir);
  const BOX = { left: 0, top: 0, width: 100, height: 100 };

  it('knows which arm a point is on, and leans steadily near a diagonal', () => {
    expect(dpadDirection(10, 50, BOX)).toBe('left');
    expect(dpadDirection(90, 52, BOX)).toBe('right');
    expect(dpadDirection(48, 8, BOX)).toBe('up');
    expect(dpadDirection(50, 95, BOX)).toBe('down');
    expect(dpadDirection(50, 50, BOX)).toBeNull();
    expect(dpadLean(52, 48, BOX, null)).toBeNull(); // over the centre: no lean
    expect(dpadLean(10, 50, BOX, null)).toBe('left');
    expect(dpadLean(14, 12, BOX, 'left')).toBe('left'); // on the diagonal it keeps the lean it has
    expect(dpadLean(14, 12, BOX, 'up')).toBe('up');
  });

  it('is one button that the arrow keys steer: the controller slides while the key is down, then springs back', () => {
    render(<GamepadScene />);
    const dpad = key(DPAD);
    // Its name is all a screen reader says: no tooltip read out again, no shortcuts its screen reader keeps for itself
    expect(dpad).not.toHaveAttribute('title');
    expect(dpad).not.toHaveAttribute('aria-keyshortcuts');
    dpad.focus();
    expect(fireEvent.keyDown(dpad, { key: 'ArrowLeft' })).toBe(false); // the page does not scroll
    expect(pad()).toHaveAttribute('data-move', 'left');
    expect(lit()).toEqual(['left']);
    fireEvent.keyDown(dpad, { key: 'ArrowLeft', repeat: true });
    fireEvent.keyUp(dpad, { key: 'ArrowLeft' });
    act(() => { vi.advanceTimersByTime(250); });
    expect(pad()).not.toHaveAttribute('data-move');
    expect(lit()).toEqual([]);
    fireEvent.keyDown(dpad, { key: 'ArrowDown' });
    expect(pad()).toHaveAttribute('data-move', 'down');
    expect(document.activeElement).toBe(dpad);
  });

  it('slides the way the pressed arm points under a mouse or a finger, and leans toward a hovered arm', () => {
    // jsdom has no PointerEvent: a mouse event that also carries the pointer's type stands in for it
    class PointerEvent extends MouseEvent {
      constructor(type, init = {}) {
        super(type, init);
        this.pointerType = init.pointerType ?? '';
        this.pointerId = init.pointerId ?? 1;
      }
    }
    vi.stubGlobal('PointerEvent', PointerEvent);
    render(<GamepadScene />);
    const dpad = key(DPAD);
    vi.spyOn(dpad, 'getBoundingClientRect').mockReturnValue({ ...BOX, right: 100, bottom: 100, x: 0, y: 0 });
    fireEvent.pointerMove(dpad, { pointerType: 'mouse', clientX: 90, clientY: 50 });
    expect(pad()).toHaveAttribute('data-lean', 'right');
    expect(lit()).toEqual(['right']);
    fireEvent.pointerMove(dpad, { pointerType: 'mouse', clientX: 50, clientY: 6 }); // a browser moves before it presses
    expect(pad()).toHaveAttribute('data-lean', 'up');
    fireEvent.pointerDown(dpad, { pointerType: 'mouse', button: 0, clientX: 50, clientY: 6 });
    expect(pad()).toHaveAttribute('data-move', 'up');
    expect(pad()).not.toHaveAttribute('data-lean'); // the press wins over the lean
    fireEvent.pointerUp(dpad, { pointerType: 'mouse' });
    act(() => { vi.advanceTimersByTime(250); });
    expect(pad()).not.toHaveAttribute('data-move');
    fireEvent.pointerLeave(dpad, { pointerType: 'mouse' });
    expect(pad()).not.toHaveAttribute('data-lean');

    fireEvent.pointerDown(dpad, { pointerType: 'mouse', button: 2, clientX: 10, clientY: 50 }); // a right click
    expect(pad()).not.toHaveAttribute('data-move');

    fireEvent.pointerDown(dpad, { pointerType: 'touch', clientX: 50, clientY: 96 });
    expect(pad()).toHaveAttribute('data-move', 'down');
    fireEvent.pointerCancel(dpad, { pointerType: 'touch' }); // the finger went on to scroll the page
    act(() => { vi.advanceTimersByTime(250); });
    expect(pad()).not.toHaveAttribute('data-move');
  });

  it('follows the arrow held last when the keys roll from one to the next, and a new press during the spring-back', () => {
    render(<GamepadScene />);
    const dpad = key(DPAD);
    fireEvent.keyDown(dpad, { key: 'ArrowLeft' });
    fireEvent.keyDown(dpad, { key: 'ArrowUp' });
    expect(pad()).toHaveAttribute('data-move', 'up');
    fireEvent.keyUp(dpad, { key: 'ArrowLeft' }); // up is still down
    act(() => { vi.advanceTimersByTime(250); });
    expect(pad()).toHaveAttribute('data-move', 'up');
    fireEvent.keyDown(dpad, { key: 'ArrowRight' });
    fireEvent.keyUp(dpad, { key: 'ArrowRight' }); // a tap on another arrow while up is held
    act(() => { vi.advanceTimersByTime(250); });
    expect(pad()).toHaveAttribute('data-move', 'up');
    fireEvent.keyUp(dpad, { key: 'ArrowUp' });
    act(() => { vi.advanceTimersByTime(250); });
    expect(pad()).not.toHaveAttribute('data-move');

    // Tap, then press and hold the same arrow before the controller has sprung back: it stays out
    fireEvent.keyDown(dpad, { key: 'ArrowLeft' });
    fireEvent.keyUp(dpad, { key: 'ArrowLeft' });
    act(() => { vi.advanceTimersByTime(60); });
    fireEvent.keyDown(dpad, { key: 'ArrowLeft' });
    act(() => { vi.advanceTimersByTime(250); });
    expect(pad()).toHaveAttribute('data-move', 'left');
  });

  // jsdom has no layout: give the d-pad, the controller and the scene the boxes a browser would, at rest, and make
  // the d-pad's on-screen box follow the lean (5 px toward it), as the CSS translate does
  const layOut = () => {
    const dpad = key(DPAD);
    const padEl = pad();
    const scene = document.querySelector('.gamepad-scene');
    const set = (el, props) => Object.entries(props).forEach(([k, v]) => Object.defineProperty(el, k, { configurable: true, get: () => v }));
    set(dpad, { offsetParent: padEl, offsetLeft: 20, offsetTop: 30, offsetWidth: 100, offsetHeight: 100 });
    set(padEl, { offsetParent: scene, offsetLeft: 200, offsetTop: 100 });
    set(scene, { clientLeft: 0, clientTop: 0, scrollLeft: 0, scrollTop: 0 });
    vi.spyOn(scene, 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 800, height: 400, right: 800, bottom: 400, x: 0, y: 0 });
    const SHIFT = { left: [-5, 0], right: [5, 0], up: [0, -5], down: [0, 5] };
    vi.spyOn(dpad, 'getBoundingClientRect').mockImplementation(() => {
      const [dx, dy] = SHIFT[padEl.dataset.lean] || [0, 0];
      return { left: 220 + dx, top: 130 + dy, width: 100, height: 100, right: 320 + dx, bottom: 230 + dy, x: 220 + dx, y: 130 + dy };
    });
    return dpad; // at rest its centre is (270, 180)
  };
  const mouse = (dpad, type, x, y, extra = {}) => fireEvent[type](dpad, { pointerType: 'mouse', button: 0, clientX: x, clientY: y, ...extra });

  it('leans steadily: measured from where the d-pad rests, its own lean never switches it off', () => {
    vi.stubGlobal('PointerEvent', class extends MouseEvent {
      constructor(type, init = {}) { super(type, init); this.pointerType = init.pointerType ?? ''; this.pointerId = 1; }
    });
    render(<GamepadScene />);
    const dpad = layOut();
    // 13-14 px right of the centre: just outside the 12.5 px dead zone at rest, inside it once the lean has moved
    // the d-pad 5 px toward the mouse. A small wiggle must keep the lean.
    for (const x of [283, 284, 283, 284, 283]) {
      mouse(dpad, 'pointerMove', x, 180);
      expect(pad()).toHaveAttribute('data-lean', 'right');
    }
  });

  it('a mouse press goes the way the lit arrow shows', () => {
    vi.stubGlobal('PointerEvent', class extends MouseEvent {
      constructor(type, init = {}) { super(type, init); this.pointerType = init.pointerType ?? ''; this.pointerId = 1; }
    });
    render(<GamepadScene />);
    const dpad = layOut();
    mouse(dpad, 'pointerMove', 240, 180); // on the left arm
    mouse(dpad, 'pointerMove', 258, 166); // near the diagonal: left stays lit
    expect(pad()).toHaveAttribute('data-lean', 'left');
    mouse(dpad, 'pointerDown', 258, 166); // from the leaned box this point is on the up arm
    expect(pad()).toHaveAttribute('data-move', 'left');
  });

  it('leaves the arrows with Alt, Ctrl or Cmd to the browser, and never stays out once the focus has gone', () => {
    render(<GamepadScene />);
    const dpad = key(DPAD);
    for (const mod of ['altKey', 'ctrlKey', 'metaKey']) {
      expect(fireEvent.keyDown(dpad, { key: 'ArrowLeft', [mod]: true })).toBe(true); // Back, Forward... still work
      expect(pad()).not.toHaveAttribute('data-move');
    }
    fireEvent.keyDown(dpad, { key: 'ArrowLeft' });
    fireEvent.blur(dpad); // Tab away with the key still down: its key-up goes elsewhere
    act(() => { vi.advanceTimersByTime(250); });
    expect(pad()).not.toHaveAttribute('data-move');
    // Back on the d-pad, a tap on up: the left arrow let go elsewhere must not steer again
    dpad.focus();
    fireEvent.keyDown(dpad, { key: 'ArrowUp' });
    fireEvent.keyUp(dpad, { key: 'ArrowUp' });
    act(() => { vi.advanceTimersByTime(250); });
    expect(pad()).not.toHaveAttribute('data-move');
  });

  it('hops when it is clicked without a pointer (Enter, Space or a screen reader)', () => {
    render(<GamepadScene />);
    fireEvent.click(key(DPAD)); // detail 0, as a keyboard or a screen reader sends it
    expect(pad()).toHaveAttribute('data-move', 'up');
    act(() => { vi.advanceTimersByTime(250); });
    expect(pad()).not.toHaveAttribute('data-move');
    fireEvent.click(key(DPAD), { detail: 1 }); // a mouse click: pointer down already steered
    expect(pad()).not.toHaveAttribute('data-move');
  });

  it('leaves no timer behind when the page goes', () => {
    const { unmount } = render(<GamepadScene />);
    const dpad = key(DPAD);
    fireEvent.keyDown(dpad, { key: 'ArrowRight' });
    fireEvent.keyUp(dpad, { key: 'ArrowRight' });
    expect(vi.getTimerCount()).toBeGreaterThan(0);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
