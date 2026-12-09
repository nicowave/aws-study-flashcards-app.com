// "Answer" steps: type a number or a short value. Numbers are checked with a
// tolerance (0 unless the question sets one); short text against a list of
// accepted forms, ignoring case, accents, extra spaces, code ticks, quotes, a final
// full stop and a leading "in" or "the" ("in minutes." matches minutes).
//
// step: { kind: 'answer', title, body?,
//         questions: [{ q, answer: 42 | 'North', tolerance?: 0.5, accept?: ['north region'],
//                       unit?: '%', hint?, explain }] }
//
// Numbers may be typed as people write them: 1,234.5 · 1.234,5 · $1,234 · 12% ·
// 12 % · -3 · −3 · (a unit given by the question is allowed after the number).
import { normalize } from './rewriteCheck';

/** The number in what was typed, or null. Accepts thousands separators, either decimal mark, $ € £ and %. */
export const parseNumber = (typed, unit = '') => {
  let s = String(typed ?? '').trim().replace(/[−‒-—]/g, '-').replace(/[\s  ]+/g, ' ');
  if (unit) {
    const u = unit.trim().toLowerCase();
    if (u && s.toLowerCase().endsWith(u)) s = s.slice(0, s.length - u.length).trim();
  }
  s = s.replace(/^([+-]?)\s*[$€£]\s*/, '$1').replace(/\s*%$/, '').replace(/ /g, '');
  if (!/^[+-]?[\d.,]+$/.test(s) || !/\d/.test(s)) return null;
  const sign = s.startsWith('-') ? -1 : 1;
  s = s.replace(/^[+-]/, '');
  const lastDot = s.lastIndexOf('.');
  const lastComma = s.lastIndexOf(',');
  let digits;
  if (lastDot >= 0 && lastComma >= 0) {
    // Both: the one that comes last is the decimal mark
    const [thousands, decimal] = lastDot > lastComma ? [',', '.'] : ['.', ','];
    const [whole, frac, ...more] = s.split(decimal);
    if (more.length || frac.includes(thousands) || !/^\d{1,3}([.,]\d{3})*$/.test(whole)) return null;
    digits = `${whole.split(thousands).join('')}.${frac}`;
  } else if (lastDot < 0 && lastComma < 0) {
    digits = s;
  } else {
    const mark = lastDot >= 0 ? '.' : ',';
    const parts = s.split(mark);
    if (parts.length > 2) {
      // 1,234,567 or 1.234.567: groups of three, so thousands
      if (!/^\d{1,3}$/.test(parts[0]) || parts.slice(1).some((p) => !/^\d{3}$/.test(p))) return null;
      digits = parts.join('');
    } else if (mark === ',' && /^[1-9]\d{0,2}$/.test(parts[0]) && /^\d{3}$/.test(parts[1])) {
      // 1,234 is a thousand and more (a lone 1.234 is read as a decimal, as English writes it)
      digits = parts.join('');
    } else {
      // 12.5, 12,5, .5, 5.
      digits = `${parts[0] || '0'}.${parts[1] || '0'}`;
    }
  }
  if (!/^\d*\.?\d*$/.test(digits) || digits === '.') return null;
  const n = sign * Number(digits);
  return Number.isFinite(n) ? n : null;
};

// What people type around a short answer: code ticks, quotes, a full stop, "in" (in minutes)
const tidy = (s) => normalize(s).replace(/[`"“”]/g, '').replace(/\s+/g, ' ').trim()
  .replace(/[.!]+$/, '').replace(/^(in|the) /, '').trim();
const sameText = (a, b) => tidy(a) === tidy(b);

/** true when typed is an accepted answer to question q. */
export const checkAnswer = (q, typed) => {
  if (!String(typed ?? '').trim()) return false;
  if (typeof q.answer === 'number') {
    const n = parseNumber(typed, q.unit);
    if (n === null) return false;
    // A hair of floating-point slack, so 0.1 + 0.2 still equals 0.3
    return Math.abs(n - q.answer) <= (q.tolerance ?? 0) + 1e-9;
  }
  return [q.answer, ...(q.accept || [])].some((a) => sameText(a, typed));
};

/** What kind of mistake the typed value is, for the feedback line. */
export const answerFeedback = (q, typed) => {
  if (checkAnswer(q, typed)) return 'right';
  if (typeof q.answer === 'number' && parseNumber(typed, q.unit) === null) return 'notNumber';
  return 'wrong';
};

/** Problems in an answer step's data ([] = fine). */
export const answerStepProblems = (s, where) => {
  if (s.kind !== 'answer') return [];
  const out = [];
  if (!s.questions?.length) out.push(`${where}: an answer step needs questions`);
  (s.questions || []).forEach((q, i) => {
    const at = `${where} question ${i + 1}`;
    if (!q.q || !q.explain) out.push(`${at}: needs q and explain`);
    if (typeof q.answer === 'number') {
      if (!Number.isFinite(q.answer)) out.push(`${at}: answer must be a finite number`);
      if (q.tolerance !== undefined && !(Number.isFinite(q.tolerance) && q.tolerance >= 0)) out.push(`${at}: tolerance must be 0 or more`);
      if (q.accept) out.push(`${at}: accept is for text answers; a number answer uses tolerance`);
      if (!checkAnswer(q, String(q.answer))) out.push(`${at}: the answer doesn't pass its own check`);
    } else if (typeof q.answer === 'string' && q.answer.trim()) {
      if (q.tolerance !== undefined) out.push(`${at}: tolerance is for number answers`);
      if ((q.accept || []).some((a) => typeof a !== 'string' || !a.trim())) out.push(`${at}: every accepted form must be text`);
    } else out.push(`${at}: answer must be a number or text`);
    if (checkAnswer(q, '')) out.push(`${at}: an empty answer passes`);
  });
  return out;
};
