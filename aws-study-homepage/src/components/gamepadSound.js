// Sound effects for the home page's game controller (GamepadScene.jsx).
//
// Made by the browser (Web Audio oscillators), not audio files: nothing to download or license, and nothing added
// to the page's load. They play only after the visitor presses something on the controller (a browser lets a page
// start sound only then), never on their own: the scene's own animated key presses stay silent. Quiet by design;
// "Mute sounds" turns them off and is remembered in this browser (STORE_KEY, a per-visitor convenience).
//
//   AI, Automate, Modernize, Data, RUN  a short blip each, in its own notes
//   d-pad               a swoosh the way the controller slides; a hop (Enter, Space, a screen reader's click)
//   a story's end       a level-up arpeggio (an automation) or a two-note chime (an investigation's insight)

export const STORE_KEY = 'hub:gamepadSound';
const VOLUME = 0.14; // the whole set, under every other sound the visitor's computer makes

// Notes in Hz (A4 = 440)
const N = { C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880, B5: 987.77, C6: 1046.5, D6: 1174.66, E6: 1318.51 };

// Each key: [wave, notes, ms per note]. Square waves are loud for their level, so they get a lower peak (PEAK).
export const KEY_SOUNDS = {
  ai: ['triangle', [N.G5, N.C6], 60],
  auto: ['square', [N.D5], 75],
  modern: ['square', [N.G5], 75],
  data: ['triangle', [N.E5, N.A5], 60],
  run: ['square', [N.C5, N.G5], 55],
};
// The d-pad: a short glide, from and to (Hz)
export const MOVE_SOUNDS = { up: [380, 620], down: [620, 380], left: [470, 400], right: [400, 470] };
const PEAK = { square: 0.4, triangle: 0.9 };

export const readSoundOn = () => {
  try {
    return window.localStorage.getItem(STORE_KEY) !== 'off';
  } catch {
    return true; // storage blocked (private window, previews): sound on, as for anyone who never muted
  }
};

export const saveSoundOn = (on) => {
  try {
    if (on) window.localStorage.removeItem(STORE_KEY);
    else window.localStorage.setItem(STORE_KEY, 'off');
  } catch {
    // not remembered: the button still works for this visit
  }
};

// How long a press waits for stopped audio to start again before its sound is dropped (resume() answers within a
// frame or two when the press is allowed to start it)
const RESUME_MS = 200;

// One per scene. Its audio is made at the first press (inside the press, where the browser allows it), and closed
// with the scene. Without Web Audio every call does nothing.
export const createGamepadSound = () => {
  let ctx = null;
  let master = null;

  const audio = () => {
    if (ctx) return ctx;
    const AudioCtx = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!AudioCtx) return null;
    try {
      ctx = new AudioCtx();
    } catch {
      return null;
    }
    master = ctx.createGain();
    master.gain.value = VOLUME;
    master.connect(ctx.destination);
    return ctx;
  };

  // One note (or glide): a 4 ms rise and a smooth fall, so it never clicks
  const tone = (wave, from, to, start, ms) => {
    const end = start + ms / 1000;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(from, start);
    if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, end);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(PEAK[wave], start + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(end + 0.02);
  };
  const notes = (wave, list, ms, gap, delay = 0) => {
    const at = ctx.currentTime + 0.005 + delay;
    list.forEach((f, i) => tone(wave, f, f, at + (i * gap) / 1000, ms));
  };

  // A press's sound plays only on audio that is running. Stopped audio (suspended, or Safari's "interrupted" after a
  // call or Siri) is asked to start again by the press itself; the sound follows if it starts at once, and is dropped
  // if not, so presses made while the audio was stopped never pile up and burst out together later.
  const whenRunning = (play) => {
    if (!audio()) return;
    if (ctx.state === 'running') {
      play();
      return;
    }
    const asked = Date.now();
    const own = ctx;
    Promise.resolve(ctx.resume?.())
      .then(() => {
        if (ctx === own && ctx.state === 'running' && Date.now() - asked < RESUME_MS) play();
      })
      .catch(() => {});
  };

  return {
    key(name) {
      const sound = KEY_SOUNDS[name];
      if (!sound) return;
      const [wave, list, ms] = sound;
      whenRunning(() => notes(wave, list, ms, ms * 0.9));
    },
    move(dir) {
      const glide = MOVE_SOUNDS[dir];
      if (!glide) return;
      whenRunning(() => tone('triangle', glide[0], glide[1], ctx.currentTime + 0.005, 110));
    },
    hop() {
      whenRunning(() => tone('square', N.C5, N.C6, ctx.currentTime + 0.005, 120));
    },
    // A story's end, seconds after the press: only on audio a press already started and that is playing, and not
    // while the tab is hidden. It starts a little late, so it never lands on top of the key's own blip.
    levelUp(group) {
      if (!ctx || ctx.state !== 'running' || (typeof document !== 'undefined' && document.hidden)) return;
      if (group === 'sql') notes('triangle', [N.B5, N.E6], 140, 110, 0.12);
      else notes('square', [N.C5, N.E5, N.G5, N.C6], 90, 80, 0.12);
    },
    // A press that made no sound of its own (a tap's click after the d-pad already moved): lets a phone start audio
    unlock() {
      if (audio() && ctx.state !== 'running') ctx.resume?.()?.catch?.(() => {});
    },
    close() {
      ctx?.close?.()?.catch?.(() => {});
      ctx = null;
      master = null;
    },
  };
};
