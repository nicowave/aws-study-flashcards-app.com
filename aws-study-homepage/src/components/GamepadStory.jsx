import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { LevelUpMark } from './LevelUpLogo';
import { AUTOMATIONS, INVESTIGATIONS, rewardsFor } from '../data/gamepadStories';

// What the game controller's buttons play (GamepadScene.jsx): a short "level up" story in a side panel, so a
// visitor sees in a few seconds what learning here leads to at work. Laid out like an app's side panel: a header
// bar, then the story in labelled parts with room between them (the problem and its progress bar, the fix, the
// result), and on an automation the skill it took at the foot. From 1280 px it is docked to the scene's right edge, as tall
// as the scene; on narrower screens it opens under the scene (GamepadScene.css). The controller's skill buttons:
//   AI         a problem AI takes off someone's hands     Automate  a chore, automated
//   Modernize  an old process, modernized                 Data      a data investigation (SQL)
//   RUN        any of them
// Plain HTML, not canvas: crisp at any size, readable, and a screen reader hears the start and the end of each
// story through a status line. Under reduced motion a story shows its end at once, with no moving bar.
// Every part of a story is in the panel from the press, invisible until its moment (Later), so the panel has its
// full height at once: nothing under it moves while the story plays (no layout shift), and at the side of a wide
// scene it stays still.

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

// Each kind of story (the skill button that plays it): how it plays (TIMELINE), what its panel's chip says, and
// which rewards fit it (REWARDS in data/gamepadStories.js)
export const KINDS = {
  ai: { group: 'automation', chip: 'AI solution', rewards: 'ai' },
  chore: { group: 'automation', chip: 'Automation', rewards: 'automation' },
  modernize: { group: 'automation', chip: 'Modernization', rewards: 'modernize' },
  sql: { group: 'sql', chip: 'Data investigation', rewards: 'sql' },
};
const ANY = Object.keys(KINDS);

const shuffled = (list, random) => {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

// The next story of a kind: each press shows a different one until all have been seen, and a new round never
// starts with the story just shown. A story asked for by name (the attract mode's card the visitor squashed, always
// the page view's first press) is shown and taken out of the round, which starts with it if none is under way: that
// key's next presses show every other story before it comes back.
const makePicker = (random) => {
  const queues = {};
  const last = {};
  return (kind, wanted) => {
    const pool = kind === 'sql' ? INVESTIGATIONS : AUTOMATIONS.filter((s) => s.kind === kind);
    if (!queues[kind]?.length) {
      const round = shuffled(pool, random);
      if (round.length > 1 && round[0] === last[kind]) round.push(round.shift());
      queues[kind] = round;
    }
    if (wanted) {
      queues[kind] = queues[kind].filter((s) => s !== wanted);
      last[kind] = wanted;
      return wanted;
    }
    last[kind] = queues[kind].shift();
    return last[kind];
  };
};

// The story state and its clock. play(kind) starts one (another press restarts; play(kind, item) that very story),
// close() ends it. wins counts the stories that reached their end this visit (the controller's screen turns them
// into XP); one replaced or closed before its end does not count.
export const useGamepadStory = ({ reduced, random = Math.random } = {}) => {
  const [story, setStory] = useState(null);
  const [wins, setWins] = useState(0);
  const timers = useRef([]);
  const pick = useRef(null);
  if (!pick.current) pick.current = makePicker(random);

  const clear = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  };

  const play = useCallback((requested, wanted) => {
    clear();
    const kind = requested === 'any' ? ANY[Math.floor(random() * ANY.length)] : requested;
    const item = pick.current(kind, wanted);
    if (!item) return;
    const { group, rewards } = KINDS[kind];
    const base = { kind, group, item, rewards: shuffled(rewardsFor(rewards), random).slice(0, 3), id: `${kind}-${item.id}-${Date.now()}` };
    if (reduced) {
      setStory({ ...base, step: LAST_STEP });
      setWins((n) => n + 1);
      return;
    }
    setStory({ ...base, step: -1 });
    TIMELINE[group].forEach((s, i) => {
      timers.current.push(window.setTimeout(() => {
        setStory((cur) => (cur && cur.id === base.id ? { ...cur, step: i } : cur));
        if (i === LAST_STEP) setWins((n) => n + 1); // a story replaced or closed before now took this timer with it
      }, s.at));
    });
  }, [reduced, random]);

  const close = useCallback(() => {
    clear();
    setStory(null);
  }, []);

  useEffect(() => clear, []);
  return { story, wins, play, close };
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

const SQL_WORDS = /\b(SELECT|DISTINCT|FROM|WHERE|GROUP BY|ORDER BY|LIMIT|AS|AND|OR|LEFT|RIGHT|INNER|OUTER|JOIN|ON|COUNT|SUM|AVG|MIN|MAX|ROUND|DESC|ASC|HAVING|IN|NOT|NULL|IS|BETWEEN|LIKE|CASE|WHEN|THEN|ELSE|END)\b/g;
export const Query = ({ sql }) => (
  <pre className="gamepad-story-sql">
    <code>
      {sql.split(SQL_WORDS).map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part))}
    </code>
  </pre>
);

// The bar fills by a transform (cheap to animate), and the Level Up mark rides at its tip. The mark's box moves by
// its own width, so the bar clips it: otherwise the moved box would make the panel scroll sideways.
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

// A part of the story that is there from the press, kept invisible (and out of the accessibility tree and the tab
// order: visibility hidden) until its moment, when it fades in
const Later = ({ as: Tag = 'div', shown, className = '', children, ...rest }) => (
  <Tag className={`${className} gamepad-story-later${shown ? ' is-shown' : ''}`} style={shown ? undefined : { visibility: 'hidden' }} {...rest}>
    {children}
  </Tag>
);

// What the bar says: every step's words in one place (the tallest sets the height), only the current one shown
const Stage = ({ steps, step, children }) => (
  <div className="gamepad-story-stagerow">
    <div className="gamepad-story-stage">
      {steps.map((s, i) => (
        <p
          key={s.label}
          className={`${i >= 2 ? 'is-done' : ''}${i === LAST_STEP ? ' is-win' : ''}`}
          style={i === Math.max(0, step) ? undefined : { visibility: 'hidden' }}
        >
          {s.label}
        </p>
      ))}
    </div>
    {children}
  </div>
);

export const GamepadStory = React.forwardRef(({ story, onClose }, ref) => {
  const swapId = useId();
  // SQL: once the result is in, the visitor can look at the query again (it gives way to the result after 2.8 s,
  // and a visitor who prefers reduced motion, or uses a screen reader, would otherwise never meet it)
  const [peek, setPeek] = useState(false);
  if (!story) return null;
  const { kind, group, item, rewards, step } = story;
  const steps = TIMELINE[group];
  const now = steps[Math.max(0, step)];
  const value = step < 0 ? 0 : now.progress;
  const done = step >= 2;
  const leveled = step >= LAST_STEP;
  const progress = <Progress value={value} ms={step < 0 ? 0 : now.ms} label={group === 'sql' ? 'Query progress' : 'Level-up progress'} />;
  return (
    <section ref={ref} className={`gamepad-story gamepad-story--${group}${leveled ? ' is-leveled' : ''}`} aria-label="Level up story">
      <header className="gamepad-story-head">
        <LevelUpMark size={16} />
        <span className="gamepad-story-brand">Level Up</span>
        <span className="gamepad-story-chip">{KINDS[kind].chip}</span>
        <button type="button" className="gamepad-story-close" onClick={onClose} aria-label="Close the level-up story">×</button>
      </header>
      {group === 'automation' ? (
        <>
          <div className="gamepad-story-body">
            <div className="gamepad-story-part">
              <p className="gamepad-story-label">Work headache</p>
              <p className={`gamepad-story-headache${done ? ' is-solved' : ''}`}>{item.headache}</p>
              <div className="gamepad-story-run">
                <Stage steps={steps} step={step} />
                {progress}
              </div>
            </div>
            <Later className="gamepad-story-part" shown={step >= 1}>
              <p className="gamepad-story-label">The fix</p>
              <p className="gamepad-story-fix">{item.fix}</p>
            </Later>
            <Later className="gamepad-story-part gamepad-story-win" shown={leveled}>
              <p className="gamepad-story-label">Result</p>
              <p className="gamepad-story-saved">{item.saved}</p>
              <ul className="gamepad-story-rewards">
                {rewards.map((r, i) => <li key={r} style={{ animationDelay: `${i * 220}ms` }}>{r}</li>)}
              </ul>
            </Later>
          </div>
          <Later className="gamepad-story-foot" shown={leveled}>
            <p className="gamepad-story-skill">Built with skills from <strong>{item.skill}</strong></p>
          </Later>
        </>
      ) : (
        <div className="gamepad-story-body">
          <div className="gamepad-story-part">
            <p className="gamepad-story-label">{item.topic}</p>
            <p className="gamepad-story-question">{item.question}</p>
          </div>
          <div className="gamepad-story-part">
            <Stage steps={steps} step={step}>
              <Later as="button" type="button" className="gamepad-story-peek" shown={done} aria-controls={swapId} onClick={() => setPeek((p) => !p)}>
                {peek ? 'See the result' : 'See the query'}
              </Later>
            </Stage>
            {progress}
            {/* The query, then the result in its place: one cell, as tall as the taller of the two */}
            <div className="gamepad-story-swap" id={swapId}>
              <Later shown={!done || peek}><Query sql={item.sql} /></Later>
              <Later shown={done && !peek}>
                <table className="gamepad-story-table">
                  <caption>Result (sample data)</caption>
                  <thead>
                    <tr>{item.columns.map((c) => <th key={c} scope="col">{c}</th>)}</tr>
                  </thead>
                  <tbody>
                    {item.rows.map((row) => <tr key={row.join('|')}>{row.map((cell, i) => <td key={i}>{cell}</td>)}</tr>)}
                  </tbody>
                </table>
              </Later>
            </div>
          </div>
          <Later className="gamepad-story-part gamepad-story-win" shown={leveled}>
            <p className="gamepad-story-label">Insight</p>
            <p className="gamepad-story-insight">{item.insight}</p>
            <ul className="gamepad-story-rewards">
              <li>+XP: data skills leveled up</li>
              <li style={{ animationDelay: '220ms' }}>{rewards[0]}</li>
            </ul>
          </Later>
        </div>
      )}
    </section>
  );
});
GamepadStory.displayName = 'GamepadStory';
