// "Check the AI" step: an AI answer written in advance, line by line. The
// learner marks the wrong lines and says why; spotCheck.js decides.
import React, { useMemo, useState } from 'react';
import Markdown from '../Markdown';
import { useT } from '../i18n';
import { checkSpot, spotSolution } from './spotCheck';

const Spot = ({ step, storageId, done, onDone }) => {
  const t = useT();
  const reasons = step.reasons || [];
  // { [lineIndex]: reasonIndex | null } for each line marked wrong
  const [marks, setMarks] = useState({});
  const [checked, setChecked] = useState(null);
  const [revealed, setRevealed] = useState(false);
  const result = useMemo(() => (checked ? checkSpot(step, checked) : null), [checked, step]);
  const passed = result?.ok;
  const showAnswers = passed || revealed;

  const toggle = (i) => {
    setChecked(null);
    setMarks((now) => {
      const next = { ...now };
      if (i in next) delete next[i];
      else next[i] = null;
      return next;
    });
  };
  const choose = (i, value) => {
    setChecked(null);
    setMarks((now) => ({ ...now, [i]: value === '' ? null : Number(value) }));
  };
  const check = () => {
    setChecked(marks);
    if (checkSpot(step, marks).ok && !done) onDone();
  };
  const reveal = () => {
    setRevealed(true);
    setMarks(spotSolution(step));
    setChecked(null);
  };

  const count = Object.keys(marks).length;

  return (
    <div className="spot">
      {step.task && <div className="spot-task"><Markdown text={step.task} /></div>}
      <p className="spot-how">{t(reasons.length ? 'spot.howReasons' : 'spot.how')}</p>
      <figure className="spot-answer">
        <figcaption className="eyebrow">{step.source || t('spot.source')}</figcaption>
        <ol className="spot-lines">
          {step.lines.map((line, i) => {
            const marked = i in marks;
            const state = showAnswers ? (line.wrong ? 'is-wrong' : 'is-right') : '';
            const selectId = `spot-${storageId}-${i}`;
            return (
              <li key={i} className={`spot-line ${marked ? 'marked' : ''} ${state}`}>
                <div className="spot-row">
                  <Markdown text={line.text} className="inline spot-text" />
                  <button type="button" className="btn ghost spot-mark" aria-pressed={marked} onClick={() => toggle(i)} disabled={showAnswers}>
                    {marked ? t('spot.marked') : t('spot.mark')}
                    <span className="sr-only"> {t('spot.line', i + 1)}</span>
                  </button>
                </div>
                {marked && reasons.length > 0 && (
                  <div className="spot-reason">
                    <label htmlFor={selectId}>{t('spot.why')}</label>
                    <select id={selectId} value={marks[i] ?? ''} onChange={(e) => choose(i, e.target.value)} disabled={showAnswers}>
                      <option value="">{t('spot.chooseReason')}</option>
                      {reasons.map((r, ri) => <option key={ri} value={ri}>{r}</option>)}
                    </select>
                  </div>
                )}
                {showAnswers && line.wrong && (
                  <div className="spot-explain">
                    {reasons.length > 0 && <strong>{reasons[line.reason]}. </strong>}
                    <Markdown text={line.explain} className="inline" />
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </figure>
      <div className="spot-actions">
        <button type="button" className="btn" onClick={check} disabled={showAnswers || !count}>{t('spot.check')}</button>
        {checked && !passed && !revealed && (
          <button type="button" className="btn ghost" onClick={reveal}>{t('spot.reveal')}</button>
        )}
        {revealed && (
          <button type="button" className="btn ghost" onClick={() => { setRevealed(false); setMarks({}); setChecked(null); }}>{t('spot.again')}</button>
        )}
      </div>
      {result && (
        <div className={`spot-feedback ${passed ? 'right' : 'wrong'}`} role="status">
          {passed ? <p>✓ {t('spot.passed')}</p> : (
            <>
              {result.missed > 0 && <p>{t('spot.missed', result.missed)}</p>}
              {result.extra > 0 && <p>{t('spot.extra', result.extra)}</p>}
              {result.noReason > 0 && <p>{t('spot.noReason', result.noReason)}</p>}
              {result.wrongReason > 0 && <p>{t('spot.wrongReason', result.wrongReason)}</p>}
            </>
          )}
        </div>
      )}
      {revealed && !passed && <p className="spot-feedback" role="status">{t('spot.revealed')}</p>}
      {passed && step.success && <div className="spot-success"><Markdown text={step.success} /></div>}
    </div>
  );
};

export default Spot;
