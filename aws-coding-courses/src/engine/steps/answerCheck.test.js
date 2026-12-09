// Typed answers: numbers as people write them, a tolerance, accepted text forms.
import { describe, it, expect } from 'vitest';
import { parseNumber, checkAnswer, answerFeedback, answerStepProblems } from './answerCheck';
import { tutorialProblems } from '../../courses/validate';

describe('parseNumber', () => {
  it('reads the ways people type numbers', () => {
    const cases = {
      '42': 42, ' 42 ': 42, '-3': -3, '−3': -3, '+7': 7, '12.5': 12.5, '12,5': 12.5, '.5': 0.5, '0,25': 0.25,
      '1,234': 1234, '1,234,567': 1234567, '1,234.56': 1234.56, '1.234,56': 1234.56, '1.234.567': 1234567,
      '$1,250': 1250, '-$5': -5, '€12,50': 12.5, '12%': 12, '12 %': 12, '1 250': 1250,
    };
    for (const [typed, n] of Object.entries(cases)) expect([typed, parseNumber(typed)]).toEqual([typed, n]);
  });

  it('refuses what is not a number', () => {
    for (const typed of ['', 'abc', '12abc', '1,2,3', '1.2.3', '1,23.4.5', '--3', '.', ',', '1.234,5.6']) expect([typed, parseNumber(typed)]).toEqual([typed, null]);
  });

  it('allows the question\'s unit after the number', () => {
    expect(parseNumber('35 tickets', 'tickets')).toBe(35);
    expect(parseNumber('35 Tickets', 'tickets')).toBe(35);
    expect(parseNumber('35 tickets')).toBe(null);
  });
});

describe('checkAnswer', () => {
  it('checks numbers with a tolerance', () => {
    const q = { answer: 12.5, tolerance: 0.1 };
    expect(checkAnswer(q, '12.5')).toBe(true);
    expect(checkAnswer(q, '12,6')).toBe(true);
    expect(checkAnswer(q, '12.7')).toBe(false);
    expect(checkAnswer({ answer: 0.3 }, '0.3')).toBe(true);
    expect(checkAnswer({ answer: 3 }, '')).toBe(false);
    expect(answerFeedback({ answer: 3 }, 'three')).toBe('notNumber');
    expect(answerFeedback({ answer: 3 }, '4')).toBe('wrong');
  });

  it('checks text against the accepted forms, ignoring case, accents and spaces', () => {
    const q = { answer: 'North', accept: ['North region', 'Región Norte'] };
    expect(checkAnswer(q, ' north ')).toBe(true);
    expect(checkAnswer(q, 'north   REGION')).toBe(true);
    expect(checkAnswer(q, 'region norte')).toBe(true);
    expect(checkAnswer(q, 'South')).toBe(false);
    // what people type around a short answer
    expect(['`order_id`', 'order_id.', '"order_id"', ' Order_ID! '].map((x) => checkAnswer({ answer: 'order_id' }, x))).toEqual([true, true, true, true]);
    expect(['in minutes', 'Minutes.', 'the minutes'].map((x) => checkAnswer({ answer: 'minutes' }, x))).toEqual([true, true, true]);
    expect(checkAnswer({ answer: 'minutes' }, 'hours')).toBe(false);
  });
});

describe('answer step rules', () => {
  const problems = (q) => answerStepProblems({ kind: 'answer', questions: [{ q: 'How many?', explain: 'Count them.', ...q }] }, 'x');
  it('accepts good questions', () => {
    expect(problems({ answer: 35 })).toEqual([]);
    expect(problems({ answer: 12.5, tolerance: 0.05, unit: '%' })).toEqual([]);
    expect(problems({ answer: 'North', accept: ['north region'] })).toEqual([]);
  });
  it('catches broken ones', () => {
    expect(problems({ answer: undefined }).join()).toMatch(/number or text/);
    expect(problems({ answer: 5, tolerance: -1 }).join()).toMatch(/tolerance/);
    expect(problems({ answer: 5, accept: ['five'] }).join()).toMatch(/accept is for text/);
    expect(problems({ answer: 'x', tolerance: 1 }).join()).toMatch(/tolerance is for number/);
    expect(answerStepProblems({ kind: 'answer', questions: [] }, 'x').join()).toMatch(/needs questions/);
  });
  it('is part of the course shape checks', () => {
    const tutorial = { slug: 't', title: 'T', situation: 's', level: 'Beginner', hours: 1, number: 1, steps: [{ kind: 'answer', id: 'a', title: 'A', questions: [{ q: 'q', answer: 'x' }] }] };
    expect(tutorialProblems(tutorial).join()).toMatch(/needs q and explain/);
  });
});
