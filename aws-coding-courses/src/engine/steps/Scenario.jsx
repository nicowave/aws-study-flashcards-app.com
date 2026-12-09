// A troubleshooting ticket (step kind 'scenario'): read the ticket, pick what
// you'd do next, and follow it to the fix. A wrong turn explains itself and
// leaves you where you were; the moves you made stay on the page above.
// The logic is in scenarioMachine.js; this file only shows it.
import React, { useEffect, useRef, useState } from 'react';
import Markdown from '../Markdown';
import { useT } from '../i18n';
import { choose, isEnd, isSolved, startScenario } from './scenarioMachine';

const Scenario = ({ step, done, onDone }) => {
  const t = useT();
  const [walk, setWalk] = useState(() => startScenario(step));
  const [round, setRound] = useState(0);
  const currentRef = useRef(null);
  const moved = useRef(false);
  const node = step.nodes[walk.at];
  const tried = walk.tried[walk.at] || [];
  const lastWrong = tried.length ? node.choices[tried[tried.length - 1]] : null;

  // After a move (not on the first render), take the focus to what happens next,
  // so a keyboard or screen reader user goes on from there
  useEffect(() => {
    if (moved.current) currentRef.current?.focus();
  }, [walk.at, round]);

  useEffect(() => {
    if (isSolved(node) && !done) onDone();
  }, [node, done, onDone]);

  const pick = (i) => {
    moved.current = true;
    setWalk((w) => choose(step, w, i));
  };
  const again = () => {
    moved.current = true;
    setWalk(startScenario(step));
    setRound((r) => r + 1);
  };

  return (
    <div className="scenario">
      <div className="scenario-ticket">
        <span className="eyebrow">{t('scenario.ticket')}</span>
        <Markdown text={step.ticket} />
      </div>
      <p className="scenario-how">{t('scenario.howItWorks')}</p>

      {walk.path.length > 0 && (
        <ol className="scenario-log">
          {walk.path.map(({ node: id, choice }, i) => {
            const c = step.nodes[id].choices[choice];
            return (
              <li key={`${round}-${i}`}>
                <Markdown text={step.nodes[id].text} />
                <p className="scenario-move"><strong>{t('scenario.you')}</strong> <Markdown text={c.label} className="inline" /></p>
                {c.explain && <Markdown text={c.explain} className="scenario-note" />}
              </li>
            );
          })}
        </ol>
      )}

      <div className={`scenario-now ${isEnd(node) ? (isSolved(node) ? 'solved' : 'retry') : ''}`} ref={currentRef} tabIndex={-1}>
        <Markdown text={node.text} />
        {!isEnd(node) && (
          <fieldset className="scenario-choices">
            <legend>{t('scenario.what')}</legend>
            {node.choices.map((c, i) => {
              const wrong = tried.includes(i);
              return (
                <button type="button" key={i} className={`quiz-option ${wrong ? 'wrong' : ''}`} onClick={() => pick(i)} disabled={wrong}>
                  <Markdown text={c.label} className="inline" />
                </button>
              );
            })}
          </fieldset>
        )}
        <div role="status" className="scenario-status">
          {lastWrong && !isEnd(node) && (
            <p className="quiz-explain wrong"><strong>{t('scenario.notThis')}</strong> <Markdown text={lastWrong.explain} className="inline" /></p>
          )}
          {isSolved(node) && <p className="scenario-result"><strong>✓ {t('scenario.solved', walk.path.length, walk.wrongTurns)}</strong></p>}
          {isEnd(node) && !isSolved(node) && <p className="scenario-result"><strong>{t('scenario.retryEnd')}</strong></p>}
        </div>
        {isEnd(node) && (
          <button type="button" className={`btn ${isSolved(node) ? 'ghost' : ''}`} onClick={again}>
            {isSolved(node) ? t('scenario.again') : t('scenario.retry')}
          </button>
        )}
      </div>
    </div>
  );
};

export default Scenario;
