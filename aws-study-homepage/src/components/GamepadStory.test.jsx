import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, within, fireEvent, act } from '@testing-library/react';
import GamepadScene from './GamepadScene';
import { TIMELINE, LAST_STEP } from './GamepadStory';
import { AUTOMATIONS, INVESTIGATIONS, REWARDS } from '../data/gamepadStories';

// The game controller's keys play a short level-up story in a panel (GamepadStory.jsx). Only the story's
// timeouts are faked: the scene's canvas draws nothing in jsdom (setup.js), so no frames are involved.
const key = (name) => screen.getByRole('button', { name });
const CHORE = /automate a work chore/i;
const MODERNIZE = /modernize an old way of working/i;
const SQL = /sql: investigate a problem with data/i;
const RUN = /run: surprise me/i;
const panel = () => screen.queryByRole('region', { name: 'Level up story' });
const status = () => document.querySelector('.gamepad-scene-status');
const finish = () => act(() => { vi.advanceTimersByTime(TIMELINE.automation[LAST_STEP].at + 100); });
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
});

describe('the game controller keys', () => {
  it('are real buttons that say what they do, with a hint until the first press', () => {
    const { container } = render(<GamepadScene />);
    for (const name of [CHORE, MODERNIZE, SQL, RUN]) expect(key(name).tagName).toBe('BUTTON');
    expect(container.querySelector('.gamepad-hint')).toHaveTextContent('Press a button');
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

    act(() => { vi.advanceTimersByTime(TIMELINE.automation[0].at); });
    expect(story).toHaveTextContent('Leveling you up…');
    const bar = within(story).getByRole('progressbar');
    expect(Number(bar.getAttribute('aria-valuenow'))).toBe(35);

    act(() => { vi.advanceTimersByTime(TIMELINE.automation[1].at - TIMELINE.automation[0].at); });
    expect(story).toHaveTextContent('Blasting through a genius solution…');
    expect(story).toHaveTextContent(shown.fix);

    act(() => { vi.advanceTimersByTime(TIMELINE.automation[2].at - TIMELINE.automation[1].at); });
    expect(story).toHaveTextContent('SOLUTION COMPLETE');
    expect(Number(bar.getAttribute('aria-valuenow'))).toBe(100);
    expect(status()).toHaveTextContent(`Solution complete: ${shown.fix}. ${shown.saved}. You leveled up!`);

    finish();
    expect(story).toHaveTextContent('You did it! You leveled up!');
    expect(story).toHaveTextContent(shown.saved);
    expect(story).toHaveTextContent(`Built with skills from ${shown.skill}`);
    const rewards = within(story).getAllByRole('listitem').map((li) => li.textContent);
    expect(rewards).toHaveLength(3);
    for (const r of rewards) expect(REWARDS).toContain(r);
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
    expect(story.querySelector('.gamepad-story-sql').textContent).toBe(shown.sql);
    expect(status()).toHaveTextContent(`Running a query: ${shown.question}`);

    act(() => { vi.advanceTimersByTime(TIMELINE.sql[LAST_STEP].at + 100); });
    expect(story.querySelector('.gamepad-story-sql')).toBeNull(); // the result takes the query's place
    const table = within(story).getByRole('table', { name: 'Result (sample data)' });
    expect(within(table).getAllByRole('columnheader').map((th) => th.textContent)).toEqual(shown.columns);
    expect(within(table).getAllByRole('row')).toHaveLength(4);
    expect(story).toHaveTextContent(shown.insight);
    expect(status()).toHaveTextContent(`Query complete. ${shown.insight}`);
  });

  it('shows a different story with each press of the same key, until it has shown them all', () => {
    render(<GamepadScene />);
    const chores = AUTOMATIONS.filter((s) => s.kind === 'chore');
    const seen = new Set();
    for (let i = 0; i < chores.length; i += 1) {
      fireEvent.click(key(CHORE));
      seen.add(chores.find((s) => within(panel()).queryByText(s.headache)).id);
    }
    expect(seen.size).toBe(chores.length);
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
    expect(story).toHaveTextContent('You did it! You leveled up!');
    expect(within(story).getByRole('progressbar').getAttribute('aria-valuenow')).toBe('100');
    expect(story.querySelector('.gamepad-story-fill').style.transitionDuration).toBe('0ms');
  });
});
