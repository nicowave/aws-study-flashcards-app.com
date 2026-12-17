// Shape checks for course data, shared by courses.test.js and the Tech Spanish
// module tests. Each returns a list of problems ([] = fine), so a failing test
// names every broken step at once.
import { isBoth, langsOf } from '../engine/i18n';
import { checkRewrite } from '../engine/steps/rewriteCheck';
import { REGISTERS } from '../engine/steps/register';
import { scenarioProblems, scenarioParity } from '../engine/steps/scenarioMachine';
import { spotStepProblems } from '../engine/steps/spotCheck';
import { answerStepProblems } from '../engine/steps/answerCheck';

export const KINDS = ['read', 'try', 'quiz', 'cards', 'build', 'register', 'rewrite', 'scenario'];
// Check the AI (spot) and type a value (answer): the data courses' kinds
KINDS.push('spot', 'answer');
// Practice runtimes (no runtime: the practice shell)
export const RUNTIMES = ['python', 'web', 'react', 'node', 'map'];

const REACT_PAGE_FILE = /\.(jsx|tsx|js|ts|css|html)$/;
const MODULE_FILE = /\.(jsx|tsx|js|ts)$/;

/** Problems in a runtime: 'react' step's files (also used for 'web' steps that hold JSX). */
export const reactStepProblems = (s, where) => {
  const out = [];
  const files = s.files || [];
  const paths = files.map((f) => f.path);
  if (s.runtime === 'web' && paths.some((p) => /\.(jsx|tsx)$/.test(p))) out.push(`${where}: .jsx and .tsx files need runtime: 'react'`);
  if (s.runtime !== 'react') return out;
  if (s.kind === 'try' && !files.length) out.push(`${where}: a React step needs files`);
  if (files.length && !paths.some((p) => /\.(jsx|tsx)$/.test(p))) out.push(`${where}: a React step needs a .jsx or .tsx file`);
  for (const p of paths) if (!REACT_PAGE_FILE.test(p)) out.push(`${where}: ${p}: a React page takes .jsx, .tsx, .js, .ts, .css and .html files`);
  if (new Set(paths).size !== paths.length) out.push(`${where}: two files with the same name`);
  // ./App would find either: one name, one file
  const stems = paths.filter((p) => MODULE_FILE.test(p)).map((p) => p.replace(MODULE_FILE, ''));
  if (new Set(stems).size !== stems.length) out.push(`${where}: two script files differ only in their extension (${paths.join(', ')})`);
  const html = files.find((f) => f.path === 'index.html');
  if (html) {
    const srcs = [...(html.starter || '').matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/gi)].map((m) => m[1].replace(/^\.?\//, '').replace(/^src\//, ''));
    if (!srcs.some((src) => paths.includes(src))) out.push(`${where}: index.html must load the entry file, as Vite's template does: <script type="module" src="/src/main.jsx"></script>`);
  }
  if (s.solution && typeof s.solution === 'object') {
    for (const p of Object.keys(s.solution)) if (!paths.includes(p)) out.push(`${where}: the solution names ${p}, which isn't one of the step's files`);
  }
  return out;
};

/** Problems in a runtime: 'map' step: data files only (GeoJSON layers and a map.json). */
export const mapStepProblems = (s, where) => {
  if (s.runtime !== 'map') return [];
  const out = [];
  const files = s.files || [];
  if (s.kind === 'try' && !files.length) out.push(`${where}: a map step needs files`);
  for (const f of files) if (!/\.(geojson|json|asc)$/.test(f.path)) out.push(`${where}: ${f.path}: a map step takes .geojson, .asc and .json files`);
  if (files.length && !files.some((f) => /\.(geojson|asc)$/.test(f.path))) out.push(`${where}: a map step needs a .geojson or .asc layer`);
  if (s.solution && typeof s.solution === 'object') {
    for (const p of Object.keys(s.solution)) if (!files.some((f) => f.path === p)) out.push(`${where}: the solution names ${p}, which isn't one of the step's files`);
  }
  return out;
};

/** Problems in one tutorial, as a visitor sees it (already localized). */
export const tutorialProblems = (t, lang = 'en') => {
  const out = [];
  const at = (s) => `${t.slug}/${s?.id ?? '?'} (${lang})`;
  if (typeof t.slug !== 'string' || !t.slug) out.push(`tutorial without a slug: ${t.title}`);
  if (!(t.title && t.situation && t.level && t.hours)) out.push(`${t.slug}: needs title, situation, level and hours`);
  if (typeof t.number !== 'number') out.push(`${t.slug}: needs a number`);
  if (!Array.isArray(t.steps) || !t.steps.length) { out.push(`${t.slug}: has no steps`); return out; }
  const ids = new Set();
  for (const s of t.steps) {
    if (!KINDS.includes(s.kind)) out.push(`${at(s)}: unknown kind "${s.kind}"`);
    if (typeof s.id !== 'string' || !s.id) out.push(`${at(s)}: needs a string id`);
    if (ids.has(s.id)) out.push(`${at(s)}: duplicate step id`);
    ids.add(s.id);
    if (typeof s.title !== 'string' || !s.title) out.push(`${at(s)}: needs a title`);
    if (s.runtime !== undefined && !RUNTIMES.includes(s.runtime)) out.push(`${at(s)}: unknown runtime "${s.runtime}" (${RUNTIMES.join(', ')}, or none for the practice shell)`);
    out.push(...reactStepProblems(s, at(s)));
    out.push(...mapStepProblems(s, at(s)));
    out.push(...spotStepProblems(s, at(s)));
    out.push(...answerStepProblems(s, at(s)));
    // Outside facts cite the page they came from and the day it was read (shown under the step)
    for (const src of s.sources || []) {
      if (!(src.title && /^https:\/\//.test(src.url || '') && /^\d{4}-\d{2}-\d{2}$/.test(src.checked || ''))) out.push(`${at(s)}: every source needs a title, an https url and checked: 'YYYY-MM-DD'`);
    }
    if (s.kind === 'read' && !s.body) out.push(`${at(s)}: a read step needs a body`);
    if (s.kind === 'try' && !(s.task && s.check && s.solution && s.scenario)) out.push(`${at(s)}: a try step needs task, check, solution and scenario`);
    if (s.kind === 'quiz') {
      if (!s.questions?.length) out.push(`${at(s)}: a quiz needs questions`);
      (s.questions || []).forEach((q, i) => {
        if (!q.q || !q.explain) out.push(`${at(s)} question ${i + 1}: needs q and explain`);
        if (!Array.isArray(q.options) || q.options[q.answer] === undefined) out.push(`${at(s)} question ${i + 1}: answer isn't one of the options`);
        if ((q.options || []).some((o) => typeof o !== 'string' || !o)) out.push(`${at(s)} question ${i + 1}: every option must be text`);
      });
    }
    if (s.kind === 'cards') {
      if (!s.cards?.length) out.push(`${at(s)}: a deck needs cards`);
      const cardIds = new Set();
      for (const c of s.cards || []) {
        if (!(c.id && c.front && c.back && c.difficulty)) out.push(`${at(s)} card ${c.id}: needs id, front, back and difficulty`);
        if (cardIds.has(c.id)) out.push(`${at(s)} card ${c.id}: duplicate card id`);
        cardIds.add(c.id);
      }
    }
    if (s.kind === 'register') {
      if (!s.items?.length) out.push(`${at(s)}: a register step needs items`);
      for (const item of s.items || []) {
        if (!REGISTERS.includes(item.answer)) out.push(`${at(s)} "${item.text}": answer must be ${REGISTERS.join(', ')}`);
        if (!(item.text && item.explain)) out.push(`${at(s)}: every item needs text and explain`);
      }
    }
    if (s.kind === 'rewrite') {
      if (!['es', 'pt', 'en'].includes(s.target)) out.push(`${at(s)}: target must be 'es', 'pt' or 'en'`);
      if (!(s.task && s.model && s.mustUse?.length)) out.push(`${at(s)}: needs task, model and mustUse`);
      else {
        const model = checkRewrite(s.model, s);
        if (!model.ok) out.push(`${at(s)}: the model answer doesn't pass (${JSON.stringify({ missing: model.missing, avoided: model.avoided, tooShort: model.tooShort })})`);
        if (checkRewrite('', s).ok) out.push(`${at(s)}: an empty answer passes`);
        if (s.source && checkRewrite(s.source, s).ok) out.push(`${at(s)}: copying the original passes`);
      }
    }
    if (s.kind === 'scenario') out.push(...scenarioProblems(s, at(s)));
  }
  return out;
};

/**
 * Every both() has its texts, of the same kind (text, list, function): English
 * and one other language (both(en, es) or bothPt(en, pt)), or exactly the
 * course's languages when they are given.
 */
export const missingTranslations = (value, path = 'course', out = [], languages = null) => {
  if (isBoth(value)) {
    const own = langsOf(value);
    const langs = languages ? [...new Set([...languages, ...own])] : [...new Set(['en', ...own, ...(own.length < 2 ? ['es'] : [])])];
    for (const lang of langs) if (value[lang] === undefined || value[lang] === null || value[lang] === '') out.push(`${path} (${lang})`);
    if (languages) for (const lang of own) if (!languages.includes(lang)) out.push(`${path} (${lang}: not a language of this course)`);
    // Kinds are compared among the texts that are there (a missing one is reported above)
    const [first, ...rest] = langs.filter((l) => value[l] !== undefined && value[l] !== null && value[l] !== '');
    for (const lang of rest) if (typeof value[first] !== typeof value[lang] || Array.isArray(value[first]) !== Array.isArray(value[lang])) out.push(`${path} (${first} and ${lang} differ in kind)`);
    for (const lang of own) missingTranslations(value[lang], `${path}.${lang}`, out, languages);
  } else if (Array.isArray(value)) value.forEach((v, i) => missingTranslations(v, `${path}[${i}]`, out, languages));
  else if (value && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
    for (const [k, v] of Object.entries(value)) missingTranslations(v, `${path}.${k}`, out, languages);
  }
  return out;
};

/** The same steps, answers and cards in both languages (only the words change). */
export const parityProblems = (a, b) => {
  const out = [];
  if (a.slug !== b.slug || a.steps.length !== b.steps.length) return [`${a.slug}: different steps in each language`];
  a.steps.forEach((s, i) => {
    const o = b.steps[i];
    const at = `${a.slug}/${s.id}`;
    if (o.id !== s.id || o.kind !== s.kind) out.push(`${at}: different step in each language`);
    if (s.kind === 'quiz') s.questions.forEach((q, qi) => {
      const oq = o.questions?.[qi];
      if (!oq || oq.answer !== q.answer || oq.options.length !== q.options.length) out.push(`${at} question ${qi + 1}: answer or options differ between languages`);
    });
    if (s.kind === 'quiz' && s.questions.length !== o.questions.length) out.push(`${at}: different number of questions`);
    if (s.kind === 'register' && JSON.stringify(s.items.map((x) => x.answer)) !== JSON.stringify(o.items.map((x) => x.answer))) out.push(`${at}: register answers differ between languages`);
    if (s.kind === 'cards' && JSON.stringify(s.cards.map((c) => c.id)) !== JSON.stringify(o.cards.map((c) => c.id))) out.push(`${at}: different cards in each language`);
    if (s.kind === 'rewrite' && s.target !== o.target) out.push(`${at}: different target language`);
    if (s.kind === 'scenario') out.push(...scenarioParity(s, o, at));
    if (s.kind === 'spot' && JSON.stringify(s.lines.map((l) => [!!l.wrong, l.reason])) !== JSON.stringify((o.lines || []).map((l) => [!!l.wrong, l.reason]))) out.push(`${at}: wrong lines or reasons differ between languages`);
    if (s.kind === 'spot' && (s.reasons || []).length !== (o.reasons || []).length) out.push(`${at}: different number of reasons`);
    if (s.kind === 'answer' && JSON.stringify(s.questions.map((q) => (typeof q.answer === 'number' ? [q.answer, q.tolerance ?? 0] : 'text'))) !== JSON.stringify((o.questions || []).map((q) => (typeof q.answer === 'number' ? [q.answer, q.tolerance ?? 0] : 'text')))) out.push(`${at}: answers differ between languages`);
  });
  return out;
};
