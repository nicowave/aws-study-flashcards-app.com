// Checks for the term files, shared by build.mjs and by `node validate.mjs <file>`
// (one group at a time, so groups can be written in parallel).
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { SOURCES, NOTES } from './sources.mjs';

const LEVELS = [1, 2, 3];
// House style for course text: no em dashes, no semicolons.
const STYLE = /—|;/;
const texts = (t) => [t.en, t.pt, ...(t.def ?? []), ...(t.reg ?? []), t.work, ...(t.ex ?? []), t.ff, typeof t.note === 'string' && !NOTES[t.note] ? t.note : null].filter(Boolean);

/** A term is "to verify" unless its note points to sources read on the day and has no open question. */
export const sourced = (t) => !!(t.note && NOTES[t.note] && NOTES[t.note].sources.length && !NOTES[t.note].verify);

export const termProblems = (terms, group, seen = new Set()) => {
  const problems = [];
  for (const t of terms) {
    const where = `${group}/${t.id}`;
    if (seen.has(t.id)) problems.push(`${where}: duplicate id`);
    seen.add(t.id);
    for (const f of ['en', 'pt', 'work']) if (!t[f]) problems.push(`${where}: missing ${f}`);
    if (!Array.isArray(t.def) || t.def.length !== 2 || !t.def[0] || !t.def[1]) problems.push(`${where}: def must be [en, pt]`);
    if (!Array.isArray(t.reg) || t.reg.length !== 3 || !t.reg[0] || !t.reg[1]) problems.push(`${where}: reg must be [formal, team, slang or null]`);
    if (!Array.isArray(t.ex) || t.ex.length !== 2 || !t.ex[0] || !t.ex[1]) problems.push(`${where}: ex must be [en, pt]`);
    if (!LEVELS.includes(t.lvl)) problems.push(`${where}: lvl must be 1, 2 or 3`);
    if (t.note && NOTES[t.note] === undefined && !t.note.includes(' ')) problems.push(`${where}: unknown note key "${t.note}"`);
    for (const s of texts(t)) if (STYLE.test(s)) problems.push(`${where}: no em dashes or semicolons in "${s}"`);
    const extra = Object.keys(t).filter((k) => !['id', 'en', 'pt', 'def', 'reg', 'work', 'ex', 'ff', 'note', 'lvl'].includes(k));
    if (extra.length) problems.push(`${where}: unknown fields ${extra.join(', ')}`);
  }
  return problems;
};

export const noteProblems = () => {
  const problems = [];
  for (const [k, n] of Object.entries(NOTES)) {
    for (const s of n.sources) if (!SOURCES[s]) problems.push(`note ${k}: unknown source "${s}"`);
    if (STYLE.test(n.text) || STYLE.test(n.verify ?? '')) problems.push(`note ${k}: no em dashes or semicolons`);
  }
  for (const [k, s] of Object.entries(SOURCES)) if (/—/.test(s.title)) problems.push(`source ${k}: no em dash in the title`);
  return problems;
};

// node validate.mjs terms/code.mjs → checks one group file
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href && process.argv[2]) {
  const file = resolve(process.argv[2]);
  const terms = (await import(pathToFileURL(file).href)).default;
  const problems = [...termProblems(terms, file.split('/').pop()), ...noteProblems()];
  if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
  const verify = terms.filter((t) => !sourced(t)).length;
  console.log(`OK: ${terms.length} terms, ${verify} to verify`);
}
