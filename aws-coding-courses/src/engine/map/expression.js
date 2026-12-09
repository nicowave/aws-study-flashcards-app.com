// A small subset of QGIS expressions, for "select by expression" in map steps.
// The rules follow the QGIS 3.44 manual (Expressions; Operators), read 2026-12-09:
// - "single quotes return a literal ... Double quotes will give you the value of that
//   text so use them for fields ("myfield"). Fields can also be used without quotes";
// - comparisons with NULL give NULL ("5 = NULL → NULL", "NULL = NULL → NULL"), and
//   IS / IS NOT compare anything, NULL included;
// - LIKE (case-sensitive) and ILIKE (not) with % for any text and _ for one character;
// - IN (list); AND, OR, NOT; + - * / and || (joins text).
// A feature is selected when its expression is TRUE: NULL and FALSE both leave it out.
// Not included: functions, @variables, CASE, arrays and maps; they are refused by name.
// Words are matched in any case (and, AND), as in QGIS.

const KEYWORDS = ['AND', 'OR', 'NOT', 'IS', 'LIKE', 'ILIKE', 'IN', 'NULL', 'TRUE', 'FALSE'];

class ExpressionError extends Error {
  constructor(message, at) { super(message); this.at = at; }
}

const tokenize = (src) => {
  const out = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (/\s/.test(ch)) { i += 1; continue; }
    const at = i;
    if (ch === "'" || ch === '"') {
      let s = '';
      i += 1;
      for (;;) {
        if (i >= src.length) throw new ExpressionError(ch === "'" ? 'A text value in single quotes is not closed.' : 'A field name in double quotes is not closed.', at);
        if (src[i] === ch && src[i + 1] === ch) { s += ch; i += 2; continue; }
        if (src[i] === ch) { i += 1; break; }
        s += src[i]; i += 1;
      }
      out.push({ t: ch === "'" ? 'str' : 'field', v: s, at });
      continue;
    }
    const num = /^\d+(\.\d+)?|^\.\d+/.exec(src.slice(i));
    if (num) { out.push({ t: 'num', v: Number(num[0]), at }); i += num[0].length; continue; }
    const word = /^[A-Za-z_][A-Za-z0-9_]*/.exec(src.slice(i));
    if (word) {
      const up = word[0].toUpperCase();
      i += word[0].length;
      if (src[i] === '(' && !KEYWORDS.includes(up)) throw new ExpressionError(`${word[0]}() is a QGIS function; the practice map only knows fields, values and operators.`, at);
      out.push(KEYWORDS.includes(up) ? { t: 'kw', v: up, at } : { t: 'field', v: word[0], at, bare: true });
      continue;
    }
    if (ch === '@') throw new ExpressionError('@variables are QGIS\'s; the practice map only knows fields, values and operators.', at);
    const op = /^(<>|!=|<=|>=|\|\||[=<>+\-*/(),])/.exec(src.slice(i));
    if (op) { out.push({ t: 'op', v: op[0], at }); i += op[0].length; continue; }
    throw new ExpressionError(`"${ch}" can't be read here.`, at);
  }
  return out;
};

/** Parses an expression into a tree; throws ExpressionError ({ message, at }). */
export const parseExpression = (src) => {
  const tokens = tokenize(String(src));
  if (!tokens.length) throw new ExpressionError('The expression is empty.', 0);
  let p = 0;
  const peek = () => tokens[p];
  const isKw = (v) => peek()?.t === 'kw' && peek().v === v;
  const isOp = (v) => peek()?.t === 'op' && peek().v === v;
  const expect = (v) => {
    if (!isOp(v)) throw new ExpressionError(`Expected "${v}"${peek() ? ` before "${tokenText(peek())}"` : ' at the end'}.`, peek()?.at ?? src.length);
    p += 1;
  };
  const tokenText = (t) => (t.t === 'str' ? `'${t.v}'` : t.t === 'field' ? `"${t.v}"` : String(t.v));

  const primary = () => {
    const t = peek();
    if (!t) throw new ExpressionError('The expression ends too soon.', src.length);
    p += 1;
    if (t.t === 'num') return { k: 'val', v: t.v };
    if (t.t === 'str') return { k: 'val', v: t.v };
    if (t.t === 'field') return { k: 'field', name: t.v, at: t.at };
    if (t.t === 'kw' && t.v === 'NULL') return { k: 'val', v: null };
    if (t.t === 'kw' && (t.v === 'TRUE' || t.v === 'FALSE')) return { k: 'val', v: t.v === 'TRUE' };
    if (t.t === 'op' && t.v === '(') { const e = or(); expect(')'); return e; }
    if (t.t === 'op' && t.v === '-') return { k: 'neg', a: primary() };
    throw new ExpressionError(`"${tokenText(t)}" can't start a value here.`, t.at);
  };
  const term = () => {
    let a = primary();
    while (isOp('*') || isOp('/')) { const op = tokens[p++].v; a = { k: 'math', op, a, b: primary() }; }
    return a;
  };
  const sum = () => {
    let a = term();
    while (isOp('+') || isOp('-') || isOp('||')) { const op = tokens[p++].v; a = { k: 'math', op, a, b: term() }; }
    return a;
  };
  const cmp = () => {
    const a = sum();
    const t = peek();
    if (t?.t === 'op' && ['=', '<>', '!=', '<', '<=', '>', '>='].includes(t.v)) { p += 1; return { k: 'cmp', op: t.v === '!=' ? '<>' : t.v, a, b: sum() }; }
    if (isKw('IS')) {
      p += 1;
      const not = isKw('NOT') ? (p += 1, true) : false;
      return { k: 'is', not, a, b: sum() };
    }
    let not = false;
    if (isKw('NOT') && ['LIKE', 'ILIKE', 'IN'].includes(tokens[p + 1]?.v)) { not = true; p += 1; }
    if (isKw('LIKE') || isKw('ILIKE')) { const ci = tokens[p++].v === 'ILIKE'; return { k: 'like', ci, not, a, b: sum() }; }
    if (isKw('IN')) {
      p += 1;
      expect('(');
      const list = [sum()];
      while (isOp(',')) { p += 1; list.push(sum()); }
      expect(')');
      return { k: 'in', not, a, list };
    }
    return a;
  };
  const notE = () => (isKw('NOT') ? (p += 1, { k: 'not', a: notE() }) : cmp());
  const and = () => { let a = notE(); while (isKw('AND')) { p += 1; a = { k: 'and', a, b: notE() }; } return a; };
  const or = () => { let a = and(); while (isKw('OR')) { p += 1; a = { k: 'or', a, b: and() }; } return a; };

  const tree = or();
  if (p < tokens.length) throw new ExpressionError(`"${tokenText(tokens[p])}" doesn't belong here. Join conditions with AND or OR.`, tokens[p].at);
  return tree;
};

/** Every field name the tree reads, with where it was written. */
export const fieldsOf = (tree, out = []) => {
  if (!tree || typeof tree !== 'object') return out;
  if (tree.k === 'field') out.push(tree);
  for (const key of ['a', 'b']) fieldsOf(tree[key], out);
  (tree.list || []).forEach((x) => fieldsOf(x, out));
  return out;
};

const isNum = (v) => typeof v === 'number' || (typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v)));
const compare = (a, b) => {
  if (typeof a === 'boolean' || typeof b === 'boolean') return Number(a) - Number(b);
  if (isNum(a) && isNum(b)) return Number(a) - Number(b);
  const [x, y] = [String(a), String(b)];
  return x < y ? -1 : x > y ? 1 : 0;
};
const likeRe = (pattern, ci) => {
  let re = '';
  const s = String(pattern);
  for (let i = 0; i < s.length; i += 1) {
    const c = s[i];
    if (c === '\\' && i + 1 < s.length) { re += s[i + 1].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); i += 1; } else if (c === '%') re += '[\\s\\S]*';
    else if (c === '_') re += '[\\s\\S]';
    else re += c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp(`^${re}$`, ci ? 'i' : '');
};

/** The value of a tree for one feature's attributes: true, false, null, a number or text. */
export const evaluate = (tree, props) => {
  const ev = (n) => evaluate(n, props);
  switch (tree.k) {
    case 'val': return tree.v;
    case 'field': return props[tree.name] === undefined ? null : props[tree.name];
    case 'neg': { const a = ev(tree.a); return a === null ? null : -Number(a); }
    case 'math': {
      const a = ev(tree.a);
      const b = ev(tree.b);
      if (a === null || b === null) return null;
      if (tree.op === '||') return `${a}${b}`;
      const [x, y] = [Number(a), Number(b)];
      if (tree.op === '+') return x + y;
      if (tree.op === '-') return x - y;
      if (tree.op === '*') return x * y;
      return y === 0 ? null : x / y;
    }
    case 'cmp': {
      const a = ev(tree.a);
      const b = ev(tree.b);
      if (a === null || b === null) return null;
      const c = compare(a, b);
      return { '=': c === 0, '<>': c !== 0, '<': c < 0, '<=': c <= 0, '>': c > 0, '>=': c >= 0 }[tree.op];
    }
    case 'is': {
      const a = ev(tree.a);
      const b = ev(tree.b);
      const same = a === null || b === null ? a === b : compare(a, b) === 0;
      return tree.not ? !same : same;
    }
    case 'like': {
      const a = ev(tree.a);
      const b = ev(tree.b);
      if (a === null || b === null) return null;
      const m = likeRe(b, tree.ci).test(String(a));
      return tree.not ? !m : m;
    }
    case 'in': {
      const a = ev(tree.a);
      if (a === null) return null;
      const vals = tree.list.map(ev);
      const found = vals.some((v) => v !== null && compare(a, v) === 0);
      if (found) return !tree.not;
      if (vals.includes(null)) return null;
      return tree.not;
    }
    case 'not': { const a = ev(tree.a); return a === null ? null : !truthy(a); }
    case 'and': {
      const a = ev(tree.a);
      const b = ev(tree.b);
      if ((a !== null && !truthy(a)) || (b !== null && !truthy(b))) return false;
      return a === null || b === null ? null : true;
    }
    case 'or': {
      const a = ev(tree.a);
      const b = ev(tree.b);
      if ((a !== null && truthy(a)) || (b !== null && truthy(b))) return true;
      return a === null || b === null ? null : false;
    }
    default: throw new Error(`Unknown node ${tree.k}`);
  }
};

const truthy = (v) => (typeof v === 'string' ? v !== '' && v !== '0' : Boolean(v));

/**
 * Which features an expression selects: { indexes } or { error } (a message, with
 * the position written as "at character N").
 */
export const selectByExpression = (src, features) => {
  let tree;
  try {
    tree = parseExpression(src);
  } catch (e) {
    if (!(e instanceof ExpressionError)) throw e;
    return { error: `${e.message} (at character ${e.at + 1})` };
  }
  const known = new Set(features.flatMap((f) => Object.keys(f?.properties || {})));
  for (const f of fieldsOf(tree)) {
    if (!known.has(f.name)) {
      const hint = f.bare ? '' : ` Text values go in single quotes: '${f.name}'.`;
      return { error: `Column "${f.name}" not found (at character ${f.at + 1}).${hint}` };
    }
  }
  const indexes = [];
  features.forEach((f, i) => { const v = evaluate(tree, f?.properties || {}); if (v !== null && truthy(v)) indexes.push(i); });
  return { indexes };
};
