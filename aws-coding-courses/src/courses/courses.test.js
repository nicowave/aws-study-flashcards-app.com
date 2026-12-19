// Every "try" task must be solvable: running its answer passes its check,
// and doing nothing doesn't. Also checks the course data is well formed.
import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { localize } from '../engine/i18n';
import { tutorialProblems, missingTranslations, parityProblems } from './validate';
import { COURSE_SITES } from '../shared/courseSites';
import { onThisName, SITE_SUBDOMAINS, NEW_NAME_SUBDOMAINS } from '../config/auth.config';
import { Shell } from '../engine/shell/shell';
import { nodePython } from '../engine/python/nodePython';
import { jsAttempt, mapAttempt, JS_RUNTIMES, starterOf } from '../engine/js/stepAttempt';
import { courseUsesReact } from '../engine/js/reactRuntimePlugin';
import { courseUsesMap } from '../engine/map/leafletPlugin';
import bash from './bash/index';
import pythonCourse from './python/index';
import javascriptCourse from './javascript/index';
import typescriptCourse from './typescript/index';
import techSpanish from './tech-spanish/index';
import reactCourse from './react/index';
import understandingGis from './understanding-gis/index';
import techBasics from './tech-basics/index';
import dataAnalytics from './data-analytics-basics/index';
import workingWithAi from './working-with-ai/index';
import aiSecurity from './ai-security/index';
import workingWithAiNonprofit from './working-with-ai-nonprofit/index';
import aiSecurityNonprofit from './ai-security-nonprofit/index';
import workingWithAiFinance from './working-with-ai-finance/index';
import aiSecurityFinance from './ai-security-finance/index';
import aiSecurityHealthcare from './ai-security-healthcare/index';
import aiSecurityGovernment from './ai-security-government/index';
import workingWithAiCorporate from './working-with-ai-corporate/index';
import workingWithAiTech from './working-with-ai-tech/index';
import workingWithAiData from './working-with-ai-data/index';
import techPortuguese from './tech-portuguese/index';

const COURSES = [bash, pythonCourse, javascriptCourse, typescriptCourse, techSpanish, reactCourse, understandingGis, techBasics, dataAnalytics, workingWithAi, aiSecurity, workingWithAiNonprofit, aiSecurityNonprofit, workingWithAiFinance, aiSecurityFinance, aiSecurityHealthcare, aiSecurityGovernment, workingWithAiCorporate, workingWithAiTech, workingWithAiData, techPortuguese];
const FOLDERS = new Map([[bash, 'bash'], [pythonCourse, 'python'], [javascriptCourse, 'javascript'], [typescriptCourse, 'typescript'], [techSpanish, 'tech-spanish'], [reactCourse, 'react'], [understandingGis, 'understanding-gis'], [techBasics, 'tech-basics'], [dataAnalytics, 'data-analytics-basics'], [workingWithAi, 'working-with-ai'], [aiSecurity, 'ai-security'], [workingWithAiNonprofit, 'working-with-ai-nonprofit'], [aiSecurityNonprofit, 'ai-security-nonprofit'], [workingWithAiFinance, 'working-with-ai-finance'], [aiSecurityFinance, 'ai-security-finance'], [aiSecurityHealthcare, 'ai-security-healthcare'], [aiSecurityGovernment, 'ai-security-government'], [workingWithAiCorporate, 'working-with-ai-corporate'], [workingWithAiTech, 'working-with-ai-tech'], [workingWithAiData, 'working-with-ai-data'], [techPortuguese, 'tech-portuguese']]);

const runCheck = (step, shell, result) => step.check({ shell, fs: shell.fs, aws: shell.aws, result, history: shell.history });
const freshShell = (step) => new Shell(typeof step.scenario === 'function' ? step.scenario() : step.scenario);

// Python steps: same idea, through the practice Python the site runs
let py;
beforeAll(async () => { py = await nodePython(); }, 60000);

const pyCheck = (step, result, kind, sources) => step.check({
  result, probe: result.probe?.value, probeError: result.probe?.error, files: result.files, aws: result.aws, web: result.web, kind, sources,
});

const pyAttempt = async (step, code) => {
  await py.reset(typeof step.scenario === 'function' ? step.scenario() : step.scenario);
  if (!step.files) {
    const result = await py.cell({ source: code, probe: step.probe });
    return { result, verdict: pyCheck(step, result, 'cell', {}) };
  }
  const [file, ...others] = step.files;
  const sources = { [file.path]: code, ...Object.fromEntries(others.map((f) => [f.path, f.starter ?? ''])) };
  // A file with a command line runs it, as the page's Run button does
  const result = await py.run({ path: file.path, command: file.command, files: sources, probe: step.probe, invoke: file.invoke });
  return { result, verdict: pyCheck(step, result, 'run', sources) };
};

// JavaScript, TypeScript and React steps: the same harness the engine's own
// tests use (src/engine/js/stepAttempt.js)

for (const course of COURSES) {
  describe(course.title, () => {
    // vite.config.js ships the React runtime when the course folder's text says runtime: 'react';
    // a step written another way (a constant, a shared tutorial) would build without it
    it('ships the React runtime exactly when it has React steps', () => {
      const hasReactSteps = course.tutorials.some((t) => t.steps.some((s) => s.runtime === 'react'));
      expect(courseUsesReact(fileURLToPath(new URL(`./${FOLDERS.get(course)}/`, import.meta.url)))).toBe(hasReactSteps);
    });

    // The same for Leaflet: it ships when the folder's text says runtime: 'map'
    it('ships the map library exactly when it has map steps', () => {
      const hasMapSteps = course.tutorials.some((t) => t.steps.some((s) => s.runtime === 'map'));
      expect(courseUsesMap(fileURLToPath(new URL(`./${FOLDERS.get(course)}/`, import.meta.url)))).toBe(hasMapSteps);
    });

    // A bilingual course is checked once per language, as each visitor sees it
    for (const lang of course.languages || ['en']) {
      const view = course.languages ? localize(course, lang) : course;
      it(`has well-formed tutorials${course.languages ? ` (${lang})` : ''}`, () => {
        const slugs = view.tutorials.map((t) => t.slug);
        expect(new Set(slugs).size).toBe(slugs.length);
        expect(view.tutorials.flatMap((t) => tutorialProblems(t, lang))).toEqual([]);
        // At least one free tutorial so people can try before buying (a course still being
        // written may have only its Start here so far: Tech Portuguese, docs/launch-tech-portuguese.md)
        if (view.tutorials.some((t) => t.number > 0)) expect(view.tutorials.some((t) => t.free && t.number > 0)).toBe(true);
      });
    }

    if (course.languages) {
      it('has every text in both languages', () => {
        expect(missingTranslations(course, 'course', [], course.languages)).toEqual([]);
      });

      it('has the same steps, answers and cards in both languages', () => {
        const [a, b] = course.languages.map((lang) => localize(course, lang));
        expect(a.tutorials.flatMap((t, i) => parityProblems(t, b.tutorials[i]))).toEqual([]);
      });
    }

    for (const t of course.tutorials) {
      // Map steps: the answer's data passes the check, the starter's doesn't
      for (const step of t.steps.filter((s) => s.kind === 'try' && s.runtime === 'map')) {
        it(`${t.slug} / ${step.id}: the answer passes and the starter doesn't`, () => {
          const { args, verdict } = mapAttempt(step, step.solution);
          if (verdict !== true) console.log(step.id, { verdict, errors: args.errors, problems: args.problems });
          expect(verdict).toBe(true);
          expect(mapAttempt(step, starterOf(step)).verdict).not.toBe(true);
        });
      }

      for (const step of t.steps.filter((s) => s.kind === 'try' && JS_RUNTIMES.includes(s.runtime))) {
        it(`${t.slug} / ${step.id}: the answer passes and doing nothing doesn't`, async () => {
          if (!step.files) {
            const idle = await jsAttempt(step, 'undefined');
            expect(idle.verdict).not.toBe(true);
          }
          const { result, diagnostics, verdict } = await jsAttempt(step, step.solution);
          if (verdict !== true) console.log(step.id, { verdict, diagnostics, result: JSON.stringify(result).slice(0, 3000) });
          expect(verdict).toBe(true);
        });

        if (step.files) {
          it(`${t.slug} / ${step.id}: the unfinished starter doesn't pass yet`, async () => {
            const { verdict } = await jsAttempt(step, Object.fromEntries(step.files.map((f) => [f.path, f.starter ?? ''])));
            expect(verdict).not.toBe(true);
          });
        }
      }

      for (const step of t.steps.filter((s) => s.kind === 'try' && s.runtime === 'python')) {
        it(`${t.slug} / ${step.id}: the answer passes and doing nothing doesn't`, async () => {
          const idle = await pyAttempt({ ...step, files: undefined }, 'None');
          expect(idle.verdict).not.toBe(true);
          const { result, verdict } = await pyAttempt(step, step.solution);
          if (verdict !== true) console.log(step.id, { verdict, stdout: result.stdout.slice(0, 3000), stderr: result.stderr.slice(0, 3000), probe: result.probe });
          expect(verdict).toBe(true);
        });

        if (step.files) {
          it(`${t.slug} / ${step.id}: the unfinished starter doesn't pass yet`, async () => {
            const { result, verdict } = await pyAttempt(step, step.files[0].starter);
            expect(result.error?.type).not.toBe('SyntaxError');
            expect(result.error?.type).not.toBe('IndentationError');
            expect(verdict).not.toBe(true);
          });
        }
      }

      for (const step of t.steps.filter((s) => s.kind === 'try' && !s.runtime)) {
        it(`${t.slug} / ${step.id}: the answer passes and doing nothing doesn't`, () => {
          const idle = freshShell(step);
          const idleResult = idle.run('ls');
          expect(runCheck(step, idle, idleResult)).not.toBe(true);

          const shell = freshShell(step);
          let result;
          if (step.files) {
            const [file] = step.files;
            shell.fs.write(file.path, step.solution);
            if (file.executable) shell.fs.node(file.path).mode = 0o755;
            result = shell.run(file.runCommand || `bash ${file.path}`);
          } else {
            result = shell.run(step.solution);
          }
          const verdict = runCheck(step, shell, result);
          if (verdict !== true) console.log(step.id, { verdict, stdout: result.stdout.slice(0, 2000), stderr: result.stderr });
          expect(verdict).toBe(true);
        });

        if (step.files) {
          it(`${t.slug} / ${step.id}: the unfinished starter doesn't pass yet`, () => {
            const shell = freshShell(step);
            const [file] = step.files;
            shell.fs.write(file.path, file.starter);
            if (file.executable) shell.fs.node(file.path).mode = 0o755;
            const result = shell.run(file.runCommand || `bash ${file.path}`);
            expect(result.stderr).not.toMatch(/syntax error|internal error/);
            expect(runCheck(step, shell, result)).not.toBe(true);
          });
        }
      }
    }
  });
}

describe('course footers', () => {
  it('list every other course site, with the URL in its meta.json', () => {
    expect(COURSE_SITES.map((s) => s.id).sort()).toEqual(COURSES.map((c) => c.id).sort());
    for (const c of COURSES) {
      expect(COURSE_SITES.find((s) => s.id === c.id).url).toBe(c.url);
      expect(c.siblings.map((s) => s.id)).toEqual(COURSE_SITES.filter((s) => s.id !== c.id && !s.edition).map((s) => s.id));
    }
  });

  it('leave sector editions out of every footer, an edition\'s own included, and name each edition\'s core course', () => {
    const editions = COURSE_SITES.filter((s) => s.edition);
    expect(editions.map((s) => [s.id, s.edition])).toEqual([['working-with-ai-nonprofit', 'working-with-ai'], ['ai-security-nonprofit', 'ai-security'],
      ['working-with-ai-finance', 'working-with-ai'], ['ai-security-finance', 'ai-security'],
      ['ai-security-healthcare', 'ai-security'], ['ai-security-government', 'ai-security'],
      ['working-with-ai-corporate', 'working-with-ai'], ['working-with-ai-tech', 'working-with-ai'],
      ['working-with-ai-data', 'working-with-ai']]);
    for (const e of editions) {
      expect(COURSE_SITES.some((s) => s.id === e.edition && !s.edition)).toBe(true);
      for (const c of COURSES) expect([c.id, c.siblings.some((s) => s.id === e.id)]).toEqual([c.id, false]);
    }
    // An edition's footer still lists the core courses, its own core included
    for (const id of ['working-with-ai-nonprofit', 'ai-security-nonprofit', 'working-with-ai-finance', 'ai-security-finance', 'ai-security-healthcare', 'ai-security-government', 'working-with-ai-corporate', 'working-with-ai-tech', 'working-with-ai-data']) {
      const edition = COURSES.find((c) => c.id === id);
      expect([id, edition.siblings.map((s) => s.id)]).toEqual([id, expect.arrayContaining(['working-with-ai', 'ai-security'])]);
    }
  });

  const liveSites = COURSE_SITES.filter((s) => s.live);
  const spanish = COURSE_SITES.find((s) => s.id === 'tech-spanish');
  const react = COURSE_SITES.find((s) => s.id === 'react-for-aws');
  // Sites on both names follow the page; every other course lives on levelupstudyhub.com only (owner, 2026-12-12).
  const bothNames = (s) => SITE_SUBDOMAINS.includes(new URL(s.url).hostname.split('.')[0]);

  it('are written with the public name', () => {
    expect(liveSites.map((s) => s.id)).toEqual(['bash-for-aws', 'python-for-aws', 'javascript-for-aws', 'typescript-for-aws', 'react-for-aws']);
    expect(liveSites.map((s) => s.url)).toEqual([
      'https://bash.levelupstudyhub.com',
      'https://python.levelupstudyhub.com',
      'https://js.levelupstudyhub.com',
      'https://typescript.levelupstudyhub.com',
      'https://react.levelupstudyhub.com',
    ]);
    for (const s of COURSE_SITES) expect([s.id, new URL(s.url).hostname.endsWith('.levelupstudyhub.com')]).toEqual([s.id, true]);
    expect(spanish.url).toBe('https://spanish.levelupstudyhub.com');
    expect(react.url).toBe('https://react.levelupstudyhub.com');
  });

  it('keep a visitor on the name they opened, for a site on both names', () => {
    for (const s of COURSE_SITES.filter(bothNames)) {
      const sub = new URL(s.url).hostname.split('.')[0];
      expect(onThisName(s.url, 'bash.aws-study-flashcards-app.com')).toBe(`https://${sub}.aws-study-flashcards-app.com`);
      expect(onThisName(s.url, 'bash.levelupstudyhub.com')).toBe(s.url);
    }
  });

  it('send every other course, React and Tech Spanish included, to its levelupstudyhub.com address on both names', () => {
    const newNameOnly = COURSE_SITES.filter((s) => !bothNames(s));
    expect(newNameOnly.map((s) => new URL(s.url).hostname.split('.')[0]).sort()).toEqual([...NEW_NAME_SUBDOMAINS].sort());
    for (const s of newNameOnly) {
      expect(onThisName(s.url, 'bash.aws-study-flashcards-app.com')).toBe(s.url);
      expect(onThisName(s.url, 'bash.levelupstudyhub.com')).toBe(s.url);
      expect(onThisName(s.url.replace('levelupstudyhub.com', 'aws-study-flashcards-app.com'), 'bash.aws-study-flashcards-app.com')).toBe(s.url);
    }
  });

  it('link to React for AWS, live since its launch (docs/launch-react.md), and keep Tech Spanish coming soon until its site exists', () => {
    expect(react.live).toBe(true);
    expect(spanish.live).toBe(false);
  });
});

describe('Tech Spanish glossary', () => {
  it('uses the current glossary (run node build.mjs in content/tech-spanish after editing it)', () => {
    const source = readFileSync(new URL('../../../content/tech-spanish/glossary.json', import.meta.url), 'utf8');
    const copy = readFileSync(new URL('./tech-spanish/glossary.json', import.meta.url), 'utf8');
    expect(copy).toBe(source);
  });
});

describe('Tech Portuguese glossary', () => {
  it('uses the current glossary (run node build.mjs in content/tech-portuguese after editing it)', () => {
    const source = readFileSync(new URL('../../../content/tech-portuguese/glossary.json', import.meta.url), 'utf8');
    const copy = readFileSync(new URL('./tech-portuguese/glossary.json', import.meta.url), 'utf8');
    expect(copy).toBe(source);
  });
});
