// Check-the-AI steps: the marks pass only when they are exactly the wrong lines
// (set equality) with the right reasons, and the data rules catch broken steps.
import { describe, it, expect } from 'vitest';
import { checkSpot, spotSolution, spotStepProblems, wrongLines } from './spotCheck';
import { tutorialProblems, parityProblems } from '../../courses/validate';
import { both, localize } from '../i18n';

const STEP = {
  kind: 'spot', id: 'check-ai', title: 'Check the AI',
  reasons: ['Made up a number', 'Changed what is measured'],
  lines: [
    { text: 'Sales were 1,200 in March.' },
    { text: 'That is 40% more than any month ever.', wrong: true, reason: 0, explain: 'The table has no earlier years.' },
    { text: 'So the question is how many customers we have.', wrong: true, reason: 1, explain: 'The request was about sales, not customers.' },
    { text: 'April was lower than March.' },
  ],
};

describe('checkSpot', () => {
  it('passes the wrong lines with their reasons, and nothing else', () => {
    expect(wrongLines(STEP)).toEqual([1, 2]);
    expect(checkSpot(STEP, spotSolution(STEP))).toEqual({ ok: true, missed: 0, extra: 0, wrongReason: 0, noReason: 0 });
    expect(checkSpot(STEP, {}).ok).toBe(false);
    expect(checkSpot(STEP, {}).missed).toBe(2);
  });

  it('counts each kind of mistake without naming the line', () => {
    expect(checkSpot(STEP, { 0: null, 1: 0, 2: 1 })).toMatchObject({ ok: false, extra: 1, missed: 0 });
    expect(checkSpot(STEP, { 1: 1, 2: 1 })).toMatchObject({ ok: false, wrongReason: 1 });
    expect(checkSpot(STEP, { 1: null, 2: 1 })).toMatchObject({ ok: false, noReason: 1 });
    // Marking everything is never a way through
    expect(checkSpot(STEP, { 0: null, 1: 0, 2: 1, 3: null }).ok).toBe(false);
  });

  it('checks the lines only when the step lists no reasons', () => {
    const plain = { ...STEP, reasons: undefined, lines: STEP.lines.map(({ reason, ...l }) => l) };
    expect(checkSpot(plain, { 1: null, 2: null }).ok).toBe(true);
    expect(spotStepProblems(plain, 'x')).toEqual([]);
  });
});

describe('spot step rules', () => {
  const problems = (patch) => spotStepProblems({ ...STEP, ...patch }, 'x');
  it('accepts a good step', () => expect(problems({})).toEqual([]));
  it('refuses steps that cannot be failed or passed', () => {
    expect(problems({ lines: STEP.lines.map((l) => ({ ...l, wrong: undefined, reason: undefined })) }).join()).toMatch(/no line is marked wrong/);
    expect(problems({ lines: STEP.lines.map((l) => ({ ...l, wrong: true, reason: 0, explain: 'e' })) }).join()).toMatch(/every line is wrong/);
  });
  it('wants an explanation and a valid reason on each wrong line', () => {
    expect(problems({ lines: [STEP.lines[0], { text: 'x', wrong: true, reason: 5 }] }).join()).toMatch(/needs explain.*reason isn't one of the reasons/);
    expect(problems({ reasons: ['Only one'] }).join()).toMatch(/one reason is no choice/);
  });
  it('is part of the course shape checks, in both languages', () => {
    const tutorial = { slug: 't', title: 'T', situation: 's', level: 'Beginner', hours: 1, number: 1, steps: [STEP] };
    expect(tutorialProblems(tutorial)).toEqual([]);
    expect(tutorialProblems({ ...tutorial, steps: [{ ...STEP, lines: [] }] }).join()).toMatch(/at least two lines/);
    const bilingual = { ...tutorial, steps: [{ ...STEP, lines: [...STEP.lines.slice(0, 3), { text: both('April was lower.', 'Abril fue más bajo.') }] }] };
    expect(parityProblems(localize(bilingual, 'en'), localize(bilingual, 'es'))).toEqual([]);
    const moved = { ...STEP, lines: [STEP.lines[1], STEP.lines[0], STEP.lines[2], STEP.lines[3]] };
    expect(parityProblems(tutorial, { ...tutorial, steps: [moved] }).join()).toMatch(/wrong lines or reasons differ/);
  });
});
