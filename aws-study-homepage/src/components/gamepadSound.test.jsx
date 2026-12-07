import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import GamepadScene from './GamepadScene';
import { TIMELINE, LAST_STEP } from './GamepadStory';
import { KEY_SOUNDS, MOVE_SOUNDS, STORE_KEY } from './gamepadSound';

// The controller's sound effects (gamepadSound.js). jsdom has no Web Audio: a pretend AudioContext records every
// note started (its wave and its frequencies), so a test can tell which sound played. Only the story's timeouts
// are faked.
let audio;
class FakeAudioContext {
  constructor() {
    this.state = 'running';
    this.currentTime = 0;
    this.destination = {};
    this.closed = false;
    audio.contexts.push(this);
  }
  createGain() {
    return { gain: { value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} };
  }
  createOscillator() {
    const osc = {
      type: '',
      frequency: { values: [], setValueAtTime(v) { this.values.push(v); }, exponentialRampToValueAtTime(v) { this.values.push(v); } },
      connect() {},
      start() { audio.notes.push({ type: osc.type, hz: osc.frequency.values }); },
      stop() {},
    };
    return osc;
  }
  resume() { this.state = 'running'; return Promise.resolve(); }
  close() { this.closed = true; this.state = 'closed'; return Promise.resolve(); }
}

const key = (name) => screen.getByRole('button', { name });
const SQL = /data: investigate a problem with data/i;
const CHORE = /automate a work chore/i;
const MODERNIZE = /modernize an old way of working/i;
const AI = /ai: solve a work problem with ai/i;
const RUN = /run: surprise me/i;
const DPAD = 'D-pad: moves the picture of the controller';
const firstHz = () => audio.notes.map((n) => n.hz[0]);

beforeEach(() => {
  audio = { contexts: [], notes: [] };
  vi.stubGlobal('AudioContext', FakeAudioContext);
  window.localStorage.clear();
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe('the game controller sounds', () => {
  it('stay silent until a key is pressed; then each key has its own notes', () => {
    render(<GamepadScene />);
    expect(audio.contexts).toHaveLength(0); // nothing is made, let alone played, before a press
    fireEvent.click(key(SQL));
    expect(audio.contexts).toHaveLength(1);
    expect(firstHz()).toEqual(KEY_SOUNDS.data[1]);
    audio.notes = [];
    fireEvent.click(key(CHORE));
    expect(firstHz()).toEqual(KEY_SOUNDS.auto[1]);
    expect(audio.contexts).toHaveLength(1); // one audio for the whole scene
    // Every key has notes of its own
    const played = [];
    for (const [name, id] of [[AI, 'ai'], [MODERNIZE, 'modern'], [CHORE, 'auto'], [SQL, 'data'], [RUN, 'run']]) {
      audio.notes = [];
      fireEvent.click(key(name));
      expect(firstHz(), id).toEqual(KEY_SOUNDS[id][1]);
      played.push(KEY_SOUNDS[id].join(' '));
    }
    expect(new Set(played).size).toBe(played.length);
    expect(Object.keys(KEY_SOUNDS).sort()).toEqual(['ai', 'auto', 'data', 'modern', 'run']);
  });

  it('the d-pad swooshes the way it slides, once per press, not while a held key repeats; Enter makes it hop', () => {
    render(<GamepadScene />);
    const dpad = key(DPAD);
    fireEvent.keyDown(dpad, { key: 'ArrowLeft' });
    expect(audio.notes.map((n) => n.hz)).toEqual([MOVE_SOUNDS.left]);
    fireEvent.keyDown(dpad, { key: 'ArrowLeft', repeat: true });
    expect(audio.notes).toHaveLength(1);
    fireEvent.keyDown(dpad, { key: 'ArrowUp' });
    expect(audio.notes.map((n) => n.hz)).toEqual([MOVE_SOUNDS.left, MOVE_SOUNDS.up]);
    fireEvent.keyDown(dpad, { key: 'ArrowRight', altKey: true }); // the browser's shortcut: no slide, no sound
    expect(audio.notes).toHaveLength(2);
    fireEvent.click(dpad); // Enter, Space or a screen reader
    expect(audio.notes).toHaveLength(3);
    expect(audio.notes[2].hz[0]).toBeLessThan(audio.notes[2].hz[1]); // a hop goes up
  });

  it('play a level-up jingle when a story ends, once, and none for a story replaced before its end', () => {
    render(<GamepadScene />);
    fireEvent.click(key(CHORE));
    const afterPress = audio.notes.length;
    act(() => { vi.advanceTimersByTime(TIMELINE.automation[LAST_STEP].at - 100); });
    expect(audio.notes).toHaveLength(afterPress); // not before the end
    act(() => { vi.advanceTimersByTime(200); });
    const jingle = audio.notes.slice(afterPress);
    expect(jingle).toHaveLength(4);
    expect(jingle.map((n) => n.hz[0])).toEqual([...jingle.map((n) => n.hz[0])].sort((a, b) => a - b)); // rising
    act(() => { vi.advanceTimersByTime(5000); });
    expect(audio.notes).toHaveLength(afterPress + 4); // once
    fireEvent.click(key('Mute sounds'));
    fireEvent.click(key('Unmute sounds'));
    expect(audio.notes).toHaveLength(afterPress + 4); // unmuting does not play the last story's jingle again

    // A press in the middle of a story: the first one's end never comes, so neither does its jingle
    fireEvent.click(key(CHORE));
    act(() => { vi.advanceTimersByTime(1000); });
    fireEvent.click(key(MODERNIZE));
    const beforeEnd = audio.notes.length;
    act(() => { vi.advanceTimersByTime(TIMELINE.automation[LAST_STEP].at - 1000 + 100); });
    expect(audio.notes).toHaveLength(beforeEnd);
    act(() => { vi.advanceTimersByTime(1000); });
    expect(audio.notes).toHaveLength(beforeEnd + 4); // the new story's end
  });

  it('an investigation ends with its own chime', () => {
    render(<GamepadScene />);
    fireEvent.click(key(SQL));
    const afterPress = audio.notes.length;
    act(() => { vi.advanceTimersByTime(TIMELINE.sql[LAST_STEP].at + 100); });
    const chime = audio.notes.slice(afterPress);
    expect(chime).toHaveLength(2);
    expect(chime.every((n) => n.type === 'triangle')).toBe(true);
  });

  it('mute with one button, and the browser remembers it', () => {
    const first = render(<GamepadScene />);
    fireEvent.click(key('Mute sounds'));
    expect(key('Unmute sounds')).toBeInTheDocument();
    expect(window.localStorage.getItem(STORE_KEY)).toBe('off');
    fireEvent.click(key(SQL));
    fireEvent.keyDown(key(DPAD), { key: 'ArrowLeft' });
    act(() => { vi.advanceTimersByTime(TIMELINE.sql[LAST_STEP].at + 100); });
    expect(audio.notes).toHaveLength(0);
    first.unmount();

    render(<GamepadScene />); // the next visit
    fireEvent.click(key(SQL));
    expect(audio.notes).toHaveLength(0);
    fireEvent.click(key('Unmute sounds'));
    expect(window.localStorage.getItem(STORE_KEY)).toBeNull();
    fireEvent.click(key(SQL));
    expect(audio.notes.length).toBeGreaterThan(0);
  });

  it('never make audio outside a press: a story pressed while muted ends silently even if sound comes back meanwhile', () => {
    render(<GamepadScene />);
    fireEvent.click(key('Mute sounds'));
    fireEvent.click(key(CHORE));
    fireEvent.click(key('Unmute sounds'));
    act(() => { vi.advanceTimersByTime(TIMELINE.automation[LAST_STEP].at + 100); });
    expect(audio.contexts).toHaveLength(0); // a browser would refuse audio started by a timer, and say so
    fireEvent.click(key(CHORE)); // the next press makes it, and plays
    expect(audio.notes.length).toBeGreaterThan(0);
  });

  it('start stopped audio again with a press (Safari\'s "interrupted" after a call or Siri), then play', async () => {
    class Interrupted extends FakeAudioContext {
      constructor() { super(); this.state = 'interrupted'; this.resumes = 0; }
      resume() { this.resumes += 1; this.state = 'running'; return Promise.resolve(); }
    }
    vi.stubGlobal('AudioContext', Interrupted);
    render(<GamepadScene />);
    await act(async () => { fireEvent.click(key(SQL)); });
    expect(audio.contexts[0].resumes).toBe(1);
    expect(firstHz()).toEqual(KEY_SOUNDS.data[1]);
  });

  it.each(['interrupted', 'suspended'])('never pile up presses while the audio is %s and cannot start, so nothing bursts out later', async (stopped) => {
    let release;
    class Stuck extends FakeAudioContext {
      constructor() { super(); this.state = stopped; }
      resume() { return new Promise((done) => { release = () => { this.state = 'running'; done(); }; }); }
    }
    vi.stubGlobal('AudioContext', Stuck);
    vi.spyOn(Date, 'now').mockReturnValue(1000);
    render(<GamepadScene />);
    for (let i = 0; i < 6; i += 1) {
      await act(async () => { fireEvent.click(key(SQL)); });
      await act(async () => { fireEvent.keyDown(key(DPAD), { key: i % 2 ? 'ArrowLeft' : 'ArrowRight' }); });
    }
    expect(audio.notes).toHaveLength(0);
    Date.now.mockReturnValue(5000); // the audio comes back on its own, much later
    await act(async () => { release(); });
    expect(audio.notes).toHaveLength(0);
  });

  it('a held Enter on a key or the d-pad is one press, not a click 30 times a second', () => {
    render(<GamepadScene />);
    for (const button of [key(SQL), key(CHORE), key(DPAD)]) {
      expect(fireEvent.keyDown(button, { key: 'Enter' })).toBe(true); // the first press clicks as usual
      expect(fireEvent.keyDown(button, { key: 'Enter', repeat: true })).toBe(false); // its repeats do not
    }
  });

  it('a finger on the d-pad presses it and never starts a page scroll, which played the swoosh (touch-action)', () => {
    const css = readFileSync(join(process.cwd(), 'src/components/GamepadScene.css'), 'utf8');
    const dpad = /\n\.gamepad-dpad \{([^}]*)\}/.exec(css)[1];
    expect(dpad).toMatch(/touch-action: none;/);
  });

  it('keep the mute button under reduced motion (sound is not motion), where the pause button goes', () => {
    vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({
      matches: query.includes('reduce'), media: query, onchange: null,
      addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent() { return false; },
    }));
    render(<GamepadScene />);
    expect(screen.queryByRole('button', { name: /animation/i })).toBeNull();
    expect(key('Mute sounds')).toBeInTheDocument();
  });

  it('close their audio when the page goes', () => {
    const { unmount } = render(<GamepadScene />);
    fireEvent.click(key(SQL));
    unmount();
    expect(audio.contexts[0].closed).toBe(true);
  });

  it('stay quiet, and everything still works, where the browser has no Web Audio or no storage', () => {
    vi.stubGlobal('AudioContext', undefined);
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked'); });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked'); });
    render(<GamepadScene />);
    fireEvent.click(key(SQL));
    expect(screen.getByRole('region', { name: 'Level up story' })).toBeInTheDocument();
    fireEvent.keyDown(key(DPAD), { key: 'ArrowUp' });
    fireEvent.click(key('Mute sounds'));
    expect(key('Unmute sounds')).toBeInTheDocument();
  });
});
