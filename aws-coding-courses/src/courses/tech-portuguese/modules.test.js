// Tech Portuguese modules, one test each: a broken module fails only its own test,
// so modules can be written in parallel. Run one with:
//   npx vitest run src/courses/tech-portuguese/modules.test.js -t start-here
import { describe, it, expect } from 'vitest';
import { localize } from '../../engine/i18n';
import { tutorialProblems, missingTranslations, parityProblems } from '../validate';
import course, { PLANNED_MODULES } from './index';
import { TERMS } from './glossary';

const loaders = import.meta.glob('./tutorials/*.js');
const LANGS = ['pt', 'en'];

// House style: no em dashes and no semicolons in course text. Code inside
// backticks is not text, so it is left out.
const styleProblems = (value, where) => {
  const text = JSON.stringify(value, (k, v) => (typeof v === 'function' ? v(2, 'x') : v)).replace(/`[^`]*`/g, '');
  return [/—/.test(text) && `${where}: an em dash`, /;/.test(text) && `${where}: a semicolon`].filter(Boolean);
};

describe('Tech Portuguese modules', () => {
  for (const [path, load] of Object.entries(loaders)) {
    const name = path.replace('./tutorials/', '').replace(/^\d+-/, '').replace('.js', '');
    it(`${name}: loads, has both languages, and every step is well formed`, async () => {
      const t = (await load()).default;
      const [pt, en] = LANGS.map((lang) => localize(t, lang));
      expect(missingTranslations(t, name, [], LANGS)).toEqual([]);
      expect([...tutorialProblems(pt, 'pt'), ...tutorialProblems(en, 'en')]).toEqual([]);
      expect(parityProblems(pt, en)).toEqual([]);
      expect([...styleProblems(pt, `${name} (pt)`), ...styleProblems(en, `${name} (en)`)]).toEqual([]);
    });

    it(`${name}: every outside fact cites a source read within the last year`, async () => {
      const t = localize((await load()).default, 'en');
      const old = t.steps.flatMap((s) => s.sources || [])
        .filter((s) => (Date.now() - Date.parse(s.checked)) / 86400000 > 365).map((s) => s.url);
      expect(old).toEqual([]);
      // Every read step and quiz says where its facts come from
      expect(t.steps.filter((s) => ['read', 'quiz'].includes(s.kind) && !s.sources?.length).map((s) => s.id)).toEqual([]);
    });
  }

  it('the course page has both languages and keeps the house style', () => {
    const { tutorials, ...page } = course;
    expect(missingTranslations(page, 'course', [], LANGS)).toEqual([]);
    for (const lang of LANGS) expect(styleProblems(localize(page, lang), `course (${lang})`)).toEqual([]);
  });

  it('flashcards only use glossary terms, in both directions', async () => {
    const ids = new Set(TERMS.map((x) => x.id));
    for (const load of Object.values(loaders)) {
      const t = localize((await load()).default, 'en');
      for (const s of t.steps) if (s.kind === 'cards') {
        for (const c of s.cards) expect(ids.has(c.id.replace(/-(en-pt|pt-en)$/, ''))).toBe(true);
      }
    }
  });

  // Turns on when the last module is published: every term must then be practised somewhere.
  it.skipIf(course.tutorials.length < PLANNED_MODULES + 1)('practices every glossary term in some flashcard deck', async () => {
    const practiced = new Set();
    for (const load of Object.values(loaders)) {
      const t = localize((await load()).default, 'en');
      for (const s of t.steps) if (s.kind === 'cards') for (const c of s.cards) practiced.add(c.id.replace(/-(en-pt|pt-en)$/, ''));
    }
    expect(TERMS.map((x) => x.id).filter((id) => !practiced.has(id))).toEqual([]);
  });
});
