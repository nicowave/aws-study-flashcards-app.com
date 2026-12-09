// "Answer" step: type a number or a short value for each question; each is
// checked on its own (answerCheck.js). The step is done when every one is right.
import React, { useRef, useState } from 'react';
import Markdown from '../Markdown';
import { useT } from '../i18n';
import { answerFeedback } from './answerCheck';

const Question = ({ q, index, id, onRight }) => {
  const t = useT();
  const [typed, setTyped] = useState('');
  const [verdict, setVerdict] = useState(null);
  const [tries, setTries] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const right = verdict === 'right';

  const check = (e) => {
    e.preventDefault();
    const v = answerFeedback(q, typed);
    setVerdict(v);
    if (v === 'right') onRight(index);
    else setTries(tries + 1);
  };

  return (
    <form className={`answer-q ${right ? 'right' : ''}`} onSubmit={check} noValidate>
      <label htmlFor={id} className="answer-label"><span className="quiz-num">{index + 1}</span><Markdown text={q.q} className="inline" /></label>
      <div className="answer-row">
        <input
          id={id}
          type="text"
          inputMode={typeof q.answer === 'number' ? 'decimal' : 'text'}
          autoComplete="off"
          spellCheck={false}
          value={typed}
          readOnly={right}
          placeholder={q.placeholder || t(typeof q.answer === 'number' ? 'answer.placeholderNumber' : 'answer.placeholderText')}
          aria-describedby={verdict ? `${id}-feedback` : undefined}
          aria-invalid={verdict && !right ? true : undefined}
          onChange={(e) => { setTyped(e.target.value); setVerdict(null); }}
        />
        {q.unit && <span className="answer-unit" aria-hidden="true">{q.unit}</span>}
        <button type="submit" className="btn" disabled={right || !typed.trim()}>{t('answer.check')}</button>
      </div>
      {verdict && (
        <div id={`${id}-feedback`} className={`quiz-explain ${right ? 'right' : 'wrong'}`} role="status">
          {right ? (
            <><strong>{t('quiz.correct')}</strong> <Markdown text={q.explain} className="inline" /></>
          ) : (
            <>
              <strong>{t(verdict === 'notNumber' ? 'answer.notNumber' : 'answer.wrong')}</strong>
              {q.hint && <> <Markdown text={q.hint} className="inline" /></>}
            </>
          )}
        </div>
      )}
      {!right && tries > 0 && !revealed && (
        <button type="button" className="link-btn" onClick={() => setRevealed(true)}>{t('answer.reveal')}</button>
      )}
      {!right && revealed && (
        <div className="quiz-explain answer-revealed">
          <strong>{t('answer.is', typeof q.answer === 'number' ? `${q.answer}${q.unit ? ` ${q.unit}` : ''}` : q.answer)}</strong> <Markdown text={q.explain} className="inline" />
        </div>
      )}
    </form>
  );
};

const Answer = ({ step, storageId, done, onDone }) => {
  // Which questions are answered right (a ref: the step is done once all are, never twice)
  const right = useRef(new Set());
  const onRight = (i) => {
    right.current.add(i);
    if (right.current.size === step.questions.length && !done) onDone();
  };
  return (
    <div className="answer quiz">
      {step.questions.map((q, i) => (
        <Question key={i} q={q} index={i} id={`answer-${storageId}-${i}`} onRight={onRight} />
      ))}
    </div>
  );
};

export default Answer;
