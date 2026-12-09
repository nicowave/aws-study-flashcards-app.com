// Tech Basics for Everyone: checks that the shared course tests don't make.
// - Quizzes don't give their answers away by position (Quiz.jsx shows options in order).
// - Tutorial 8's rewrite step passes good tickets written in other words, and fails poor ones.
// - Every tutorial has a "check the AI" step, and the three reasons each get used.
import { describe, it, expect } from 'vitest';
import course from './index';
import { checkRewrite } from '../../engine/steps/rewriteCheck';

describe('Tech Basics quizzes', () => {
  const quizzes = course.tutorials.flatMap((t) => t.steps.filter((s) => s.kind === 'quiz').map((s) => ({ at: `${t.slug}/${s.id}`, qs: s.questions })));

  it('spread the right answer over different positions', () => {
    const lopsided = quizzes.filter(({ qs }) => {
      if (qs.length < 3) return false;
      const counts = qs.reduce((m, q) => ({ ...m, [q.answer]: (m[q.answer] || 0) + 1 }), {});
      return Math.max(...Object.values(counts)) > Math.ceil(qs.length / 2);
    }).map(({ at, qs }) => `${at}: ${qs.map((q) => q.answer).join(' ')}`);
    expect(lopsided).toEqual([]);
  });

  it('across the course, no position holds more than 40% of the answers', () => {
    const answers = quizzes.flatMap(({ qs }) => qs.map((q) => q.answer));
    const share = Math.max(...[0, 1, 2, 3].map((i) => answers.filter((a) => a === i).length)) / answers.length;
    expect(share).toBeLessThanOrEqual(0.4);
  });
});

describe('Tutorial 8: write a ticket that gets solved', () => {
  const step = course.tutorials.find((t) => t.slug === 'troubleshoot-like-it').steps.find((s) => s.id === 'rewrite-ticket');
  const ok = (text) => checkRewrite(text, step).ok;

  it('passes good tickets written in other words', () => {
    expect(ok(step.model)).toBe(true);
    expect(ok('Budgets folder on S: says "Access is denied" since 9 am. It worked fine until this morning and my coworkers can still open it, so it seems to be only my account. I rebooted and it still fails. I need it by 12 PM for the budget report.')).toBe(true);
    expect(ok('Summary: the S drive Budgets folder gives Access denied, only for me. Started this morning; it worked fine on Monday. Everyone else on my team can open it. I logged out and back in and did a reboot. Needed for the noon report.')).toBe(true);
    expect(ok('My laptop isn\'t broken: colleagues can open the Budgets folder on S:, but since 9:00 I get Access denied. It worked yesterday. I restarted. I need it by noon.')).toBe(true);
  });

  it('fails a poor ticket that only sounds complete', () => {
    expect(ok('URGENT. My computer is a total mess since this morning and I\'m stuck on the budget report. Yesterday I complained to my team. I tried nothing. Access denied. Please hurry, fix it as soon as you can.')).toBe(false);
    expect(ok(step.source)).toBe(false);
    expect(ok('Access denied on the Budgets folder on S: since 9:00, worked yesterday, colleagues fine, restarted, fix ASAP for the noon report please, thanks.')).toBe(false);
  });
});

describe('Check the AI (spot) steps', () => {
  const tutorials = course.tutorials.filter((t) => t.number > 0);
  const spots = tutorials.map((t) => ({ slug: t.slug, s: t.steps.find((x) => x.kind === 'spot') }));

  it('every tutorial has one, before its Build it step', () => {
    for (const { slug, s } of spots) expect(s, slug).toBeTruthy();
    for (const t of tutorials) {
      const kinds = t.steps.map((x) => x.kind);
      expect(kinds.indexOf('spot'), t.slug).toBeLessThan(kinds.lastIndexOf('build'));
    }
  });

  it('each step has at least two wrong lines and two right ones to leave alone', () => {
    for (const { slug, s } of spots) {
      const wrong = s.lines.map((l, i) => (l.wrong ? i : -1)).filter((i) => i >= 0);
      expect(wrong.length, slug).toBeGreaterThanOrEqual(2);
      expect(s.lines.length - wrong.length, slug).toBeGreaterThanOrEqual(2);
    }
  });

  it('across the course, every reason is the answer at least twice', () => {
    const used = spots.flatMap(({ s }) => s.lines.filter((l) => l.wrong).map((l) => l.reason));
    for (const r of [0, 1, 2]) expect(used.filter((u) => u === r).length).toBeGreaterThanOrEqual(2);
  });
});
