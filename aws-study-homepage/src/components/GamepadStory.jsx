import React, { useCallback, useEffect, useRef, useState } from 'react';
import { LevelUpMark } from './LevelUpLogo';
import { AUTOMATIONS, INVESTIGATIONS, REWARDS } from '../data/gamepadStories';

// What the game controller's buttons play (GamepadScene.jsx): a short "level up" story in a panel over the scene,
// so a visitor sees in a few seconds what learning here leads to at work.
//   { }  a chore, automated        </>  an old process, modernized
//   SQL  a data investigation      RUN  any of them
// Plain HTML, not canvas: crisp at any size, readable, and a screen reader hears the start and the end of each
// story through a status line. Under reduced motion a story shows its end at once, with no moving bar.

// Each step: when it starts (ms), what the bar says, where the bar goes, and how long it takes to get there
export const TIMELINE = {
  automation: [
    { at: 60, label: 'Leveling you up…', progress: 0.35, ms: 1100 },
    { at: 1300, label: 'Blasting through a genius solution…', progress: 0.92, ms: 1700 },
    { at: 3200, label: 'SOLUTION COMPLETE', progress: 1, ms: 250 },
    { at: 3900, label: 'You did it! You leveled up!', progress: 1, ms: 0 },
  ],
  sql: [
    { at: 60, label: 'Connecting to the sample data…', progress: 0.3, ms: 900 },
    { at: 1100, label: 'Running your query…', progress: 0.92, ms: 1500 },
    { at: 2800, label: 'Query complete: 3 rows', progress: 1, ms: 250 },
    { at: 3500, label: 'Insight unlocked', progress: 1, ms: 0 },
  ],
};
export const LAST_STEP = 3;

const KINDS = {
  chore: { group: 'automation', chip: 'Automation' },
  modernize: { group: 'automation', chip: 'Modernization' },
  sql: { group: 'sql', chip: 'SQL investigation' },
};

const shuffled = (list, random) => {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

// The next story of a kind: each press shows a different one until all have been seen
const makePicker = (random) => {
  const queues = {};
  return (kind) => {
    const pool = kind === 'sql' ? INVESTIGATIONS : AUTOMATIONS.filter((s) => s.kind === kind);
    if (!queues[kind]?.length) queues[kind] = shuffled(pool, random);
    return queues[kind].shift();
  };
};

// The story state and its clock. play(kind) starts one (another press restarts), close() ends it.
export const useGamepadStory = ({ reduced, random = Math.random } = {}) => {
  const [story, setStory] = useState(null);
  const timers = useRef([]);
  const pick = useRef(null);
  if (!pick.current) pick.current = makePicker(random);

  const clear = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  };

  const play = useCallback((requested) => {
    clear();
    const kind = requested === 'any' ? ['chore', 'modernize', 'sql'][Math.floor(random() * 3)] : requested;
    const item = pick.current(kind);
    if (!item) return;
    const { group } = KINDS[kind];
    const base = { kind, group, item, rewards: shuffled(REWARDS, random).slice(0, 3), id: `${kind}-${item.id}-${Date.now()}` };
    if (reduced) {
      setStory({ ...base, step: LAST_STEP });
      return;
    }
    setStory({ ...base, step: -1 });
    TIMELINE[group].forEach((s, i) => {
      timers.current.push(window.setTimeout(() => setStory((cur) => (cur && cur.id === base.id ? { ...cur, step: i } : cur)), s.at));
    });
  }, [reduced, random]);

  const close = useCallback(() => {
    clear();
    setStory(null);
  }, []);

  useEffect(() => clear, []);
  return { story, play, close };
};

// What a screen reader hears: the start, and the end
export const announcementOf = (story) => {
  if (!story) return '';
  const { group, item, step } = story;
  if (group === 'automation') {
    return step >= 2
      ? `Solution complete: ${item.fix}. ${item.saved}. You leveled up!`
      : `Leveling you up: ${item.headache}.`;
  }
  return step >= 2 ? `Query complete. ${item.insight}` : `Running a query: ${item.question}`;
};

const SQL_WORDS = /\b(SELECT|FROM|WHERE|GROUP BY|ORDER BY|LIMIT|AS|AND|OR|JOIN|ON|COUNT|SUM|AVG|MIN|MAX|ROUND|DESC|ASC|HAVING|IN|NOT|NULL|IS|BETWEEN|LIKE|CASE|WHEN|THEN|ELSE|END)\b/g;
const Query = ({ sql }) => (
  <pre className="gamepad-story-sql">
    <code>
      {sql.split(SQL_WORDS).map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part))}
    </code>
  </pre>
);

// The bar fills by a transform (cheap to animate), and the Level Up mark rides at its tip
const Progress = ({ value, ms, label }) => (
  <div className="gamepad-story-progress" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value * 100)}>
    <div className="gamepad-story-track">
      <div className="gamepad-story-fill" style={{ transform: `scaleX(${value})`, transitionDuration: `${ms}ms` }} />
    </div>
    <div className="gamepad-story-runner" style={{ transform: `translateX(${value * 100}%)`, transitionDuration: `${ms}ms` }}>
      <LevelUpMark size={16} />
    </div>
  </div>
);

export const GamepadStory = ({ story, onClose }) => {
  if (!story) return null;
  const { kind, group, item, rewards, step } = story;
  const steps = TIMELINE[group];
  const now = steps[Math.max(0, step)];
  const value = step < 0 ? 0 : now.progress;
  const done = step >= 2;
  const leveled = step >= LAST_STEP;
  return (
    <section className={`gamepad-story gamepad-story--${group}${leveled ? ' is-leveled' : ''}`} aria-label="Level up story">
      <header className="gamepad-story-head">
        <LevelUpMark size={16} />
        <span className="gamepad-story-brand">Level Up</span>
        <span className="gamepad-story-chip">{KINDS[kind].chip}</span>
        <button type="button" className="gamepad-story-close" onClick={onClose} aria-label="Close the level-up story">×</button>
      </header>
      {group === 'automation' ? (
        <>
          <p className="gamepad-story-label">Work headache</p>
          <p className={`gamepad-story-headache${done ? ' is-solved' : ''}`}>{item.headache}</p>
          <p className={`gamepad-story-stage${done ? ' is-done' : ''}`}>{step < 0 ? steps[0].label : now.label}</p>
          <Progress value={value} ms={step < 0 ? 0 : now.ms} label="Level-up progress" />
          {step >= 1 && <p className="gamepad-story-fix">{item.fix}</p>}
          {leveled && (
            <div className="gamepad-story-win">
              <p className="gamepad-story-saved">{item.saved}</p>
              <ul className="gamepad-story-rewards">
                {rewards.map((r, i) => <li key={r} style={{ animationDelay: `${i * 220}ms` }}>{r}</li>)}
              </ul>
              <p className="gamepad-story-skill">Built with skills from <strong>{item.skill}</strong></p>
            </div>
          )}
        </>
      ) : (
        <>
          <p className="gamepad-story-label">{item.topic}</p>
          <p className="gamepad-story-question">{item.question}</p>
          {!done && <Query sql={item.sql} />}
          <p className={`gamepad-story-stage${done ? ' is-done' : ''}`}>{step < 0 ? steps[0].label : now.label}</p>
          <Progress value={value} ms={step < 0 ? 0 : now.ms} label="Query progress" />
          {done && (
            <table className="gamepad-story-table">
              <caption>Result (sample data)</caption>
              <thead>
                <tr>{item.columns.map((c) => <th key={c} scope="col">{c}</th>)}</tr>
              </thead>
              <tbody>
                {item.rows.map((row) => <tr key={row.join('|')}>{row.map((cell, i) => <td key={i}>{cell}</td>)}</tr>)}
              </tbody>
            </table>
          )}
          {leveled && (
            <div className="gamepad-story-win">
              <p className="gamepad-story-insight">{item.insight}</p>
              <ul className="gamepad-story-rewards">
                <li>+XP: data skills leveled up</li>
                <li style={{ animationDelay: '220ms' }}>{rewards[0]}</li>
              </ul>
            </div>
          )}
        </>
      )}
    </section>
  );
};
