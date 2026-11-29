// JMESPath for the pretend AWS command line's --query option. It follows the
// specification (https://jmespath.org/specification.html) and, where the AWS
// command line differs from it, the AWS command line: ordering operators
// (< <= > >=) also compare two strings, which is how AWS's own examples
// filter on dates, and `text` between backticks that isn't valid JSON is
// taken as a string.

export class QueryError extends Error {}

const SIMPLE = { '.': 'dot', '*': 'star', ',': 'comma', ':': 'colon', '@': 'current', '(': 'lparen', ')': 'rparen', '{': 'lbrace', '}': 'rbrace', ']': 'rbracket' };

function tokenize(src) {
  const tokens = [];
  let i = 0;
  const fail = (message, at = i) => { throw new QueryError(`${message} (column ${at}) in: ${src}`); };
  while (i < src.length) {
    const c = src[i];
    const start = i;
    if (/\s/.test(c)) { i++; continue; }
    if (/[A-Za-z_]/.test(c)) {
      const m = src.slice(i).match(/^[A-Za-z_][A-Za-z0-9_]*/)[0];
      tokens.push({ type: 'unquoted_identifier', value: m, start });
      i += m.length;
    } else if (SIMPLE[c]) {
      tokens.push({ type: SIMPLE[c], value: c, start });
      i++;
    } else if (c === '[') {
      if (src[i + 1] === ']') { tokens.push({ type: 'flatten', value: '[]', start }); i += 2; }
      else if (src[i + 1] === '?') { tokens.push({ type: 'filter', value: '[?', start }); i += 2; }
      else { tokens.push({ type: 'lbracket', value: '[', start }); i++; }
    } else if (c === "'") {
      // Raw string: everything up to the next quote, as written (\' is a quote)
      let text = '';
      i++;
      for (;;) {
        if (i >= src.length) fail("Unclosed ' delimiter", start);
        if (src[i] === '\\' && src[i + 1] === "'") { text += "'"; i += 2; continue; }
        if (src[i] === "'") break;
        text += src[i++];
      }
      i++;
      tokens.push({ type: 'literal', value: text, start });
    } else if (c === '`') {
      let text = '';
      i++;
      for (;;) {
        if (i >= src.length) fail('Unclosed ` delimiter', start);
        if (src[i] === '\\' && src[i + 1] === '`') { text += '`'; i += 2; continue; }
        if (src[i] === '`') break;
        text += src[i++];
      }
      i++;
      let value;
      try { value = JSON.parse(text.trim()); } catch {
        // `running` instead of `"running"`: the AWS command line still accepts it
        try { value = JSON.parse(`"${text.trim()}"`); } catch { fail(`Bad token \`${text}\``, start); }
      }
      tokens.push({ type: 'literal', value, start });
    } else if (c === '"') {
      const end = (() => { for (let j = i + 1; j < src.length; j++) { if (src[j] === '\\') j++; else if (src[j] === '"') return j; } return -1; })();
      if (end === -1) fail('Unclosed " delimiter', start);
      let value;
      try { value = JSON.parse(src.slice(i, end + 1)); } catch { fail(`Bad token ${src.slice(i, end + 1)}`, start); }
      tokens.push({ type: 'quoted_identifier', value, start });
      i = end + 1;
    } else if (c === '-' || /[0-9]/.test(c)) {
      const m = src.slice(i).match(/^-?[0-9]+/);
      if (!m) fail("Unknown token '-'");
      tokens.push({ type: 'number', value: Number(m[0]), start });
      i += m[0].length;
    } else if (c === '|') {
      if (src[i + 1] === '|') { tokens.push({ type: 'or', value: '||', start }); i += 2; } else { tokens.push({ type: 'pipe', value: '|', start }); i++; }
    } else if (c === '&') {
      if (src[i + 1] === '&') { tokens.push({ type: 'and', value: '&&', start }); i += 2; } else { tokens.push({ type: 'expref', value: '&', start }); i++; }
    } else if (c === '<' || c === '>' || c === '!' || c === '=') {
      const two = src[i + 1] === '=';
      if (c === '=' && !two) fail("Unknown token '=' (to compare, write ==)");
      const type = { '<': two ? 'lte' : 'lt', '>': two ? 'gte' : 'gt', '!': two ? 'ne' : 'not', '=': 'eq' }[c];
      tokens.push({ type, value: two ? `${c}=` : c, start });
      i += two ? 2 : 1;
    } else fail(`Unknown token '${c}'`);
  }
  tokens.push({ type: 'eof', value: '', start: src.length });
  return tokens;
}

// How tightly each token binds to what is on its left. Anything under 10 ends a projection.
const POWER = {
  eof: 0, unquoted_identifier: 0, quoted_identifier: 0, literal: 0, rbracket: 0, rparen: 0, comma: 0, rbrace: 0, number: 0, current: 0, expref: 0, colon: 0,
  pipe: 1, or: 2, and: 3, eq: 5, gt: 5, lt: 5, gte: 5, lte: 5, ne: 5, flatten: 9,
  star: 20, filter: 21, dot: 40, not: 45, lbrace: 50, lbracket: 55, lparen: 60,
};
const PROJECTION_STOP = 10;
const COMPARATORS = ['eq', 'ne', 'gt', 'gte', 'lt', 'lte'];

export function parse(src) {
  const tokens = tokenize(src);
  let pos = 0;
  const cur = () => tokens[pos];
  const ahead = (n) => tokens[Math.min(pos + n, tokens.length - 1)];
  const unexpected = (tok = cur()) => new QueryError(tok.type === 'eof'
    ? `Incomplete expression: ${src}`
    : `Unexpected token: ${tok.value} (column ${tok.start}) in: ${src}`);
  const match = (type) => { if (cur().type !== type) throw unexpected(); pos++; };
  const identity = { type: 'identity' };

  const expression = (power = 0) => {
    const first = cur();
    pos++;
    let left = nud(first);
    while (power < POWER[cur().type]) {
      const tok = cur();
      pos++;
      left = led(tok, left);
    }
    return left;
  };

  const projectionRhs = (power) => {
    const t = cur().type;
    if (POWER[t] < PROJECTION_STOP) return identity;
    if (t === 'lbracket' || t === 'filter') return expression(power);
    if (t === 'dot') { pos++; return dotRhs(power); }
    throw unexpected();
  };

  const dotRhs = (power) => {
    const t = cur().type;
    if (t === 'quoted_identifier' || t === 'unquoted_identifier' || t === 'star') return expression(power);
    if (t === 'lbracket') { pos++; return multiSelectList(); }
    if (t === 'lbrace') { pos++; return multiSelectHash(); }
    throw unexpected();
  };

  const multiSelectList = () => {
    const children = [];
    for (;;) {
      children.push(expression());
      if (cur().type === 'rbracket') break;
      match('comma');
    }
    match('rbracket');
    return { type: 'multi_select_list', children };
  };

  const multiSelectHash = () => {
    const pairs = [];
    for (;;) {
      const key = cur();
      if (key.type !== 'quoted_identifier' && key.type !== 'unquoted_identifier') throw unexpected();
      pos++;
      match('colon');
      pairs.push({ key: key.value, node: expression(0) });
      if (cur().type === 'comma') pos++;
      else if (cur().type === 'rbrace') { pos++; break; }
      else throw unexpected();
    }
    return { type: 'multi_select_hash', pairs };
  };

  // [0], [-1], [1:3], [::2]: we are just after the "["
  const indexExpression = () => {
    if (cur().type === 'colon' || ahead(1).type === 'colon') {
      const parts = [null, null, null];
      let at = 0;
      while (cur().type !== 'rbracket' && at < 3) {
        if (cur().type === 'colon') { at++; pos++; }
        else if (cur().type === 'number') { parts[at] = cur().value; pos++; }
        else throw unexpected();
      }
      match('rbracket');
      return { type: 'slice', parts };
    }
    const node = { type: 'index', value: cur().value };
    pos++;
    match('rbracket');
    return node;
  };

  const projectIfSlice = (left, right) => {
    const node = { type: 'index_expression', children: [left, right] };
    return right.type === 'slice' ? { type: 'projection', left: node, right: projectionRhs(POWER.star) } : node;
  };

  const filterAfter = (left) => {
    const condition = expression(0);
    match('rbracket');
    const right = cur().type === 'flatten' ? identity : projectionRhs(POWER.filter);
    return { type: 'filter_projection', left, right, condition };
  };

  const nud = (tok) => {
    switch (tok.type) {
      case 'literal': return { type: 'literal', value: tok.value };
      case 'unquoted_identifier': return { type: 'field', value: tok.value };
      case 'quoted_identifier':
        if (cur().type === 'lparen') throw new QueryError(`Quoted identifier not allowed for function names (column ${tok.start}) in: ${src}`);
        return { type: 'field', value: tok.value };
      case 'star': return { type: 'value_projection', left: identity, right: cur().type === 'rbracket' ? identity : projectionRhs(POWER.star) };
      case 'filter': return filterAfter(identity);
      case 'lbrace': return multiSelectHash();
      case 'lparen': { const e = expression(); match('rparen'); return e; }
      case 'flatten': return { type: 'projection', left: { type: 'flatten', node: identity }, right: projectionRhs(POWER.flatten) };
      case 'not': return { type: 'not', node: expression(POWER.not) };
      case 'lbracket':
        if (cur().type === 'number' || cur().type === 'colon') return projectIfSlice(identity, indexExpression());
        if (cur().type === 'star' && ahead(1).type === 'rbracket') { pos += 2; return { type: 'projection', left: identity, right: projectionRhs(POWER.star) }; }
        return multiSelectList();
      case 'expref': return { type: 'expref', node: expression(POWER.expref) };
      case 'current': return { type: 'current' };
      default: throw unexpected(tok);
    }
  };

  const led = (tok, left) => {
    switch (tok.type) {
      case 'dot':
        if (cur().type !== 'star') {
          const right = dotRhs(POWER.dot);
          if (left.type === 'subexpression') { left.children.push(right); return left; }
          return { type: 'subexpression', children: [left, right] };
        }
        pos++;
        return { type: 'value_projection', left, right: projectionRhs(POWER.dot) };
      case 'pipe': return { type: 'pipe', left, right: expression(POWER.pipe) };
      case 'or': return { type: 'or', left, right: expression(POWER.or) };
      case 'and': return { type: 'and', left, right: expression(POWER.and) };
      case 'lparen': {
        if (left.type !== 'field') throw unexpected(tok);
        const args = [];
        while (cur().type !== 'rparen') {
          args.push(expression());
          if (cur().type === 'comma') pos++;
          else if (cur().type !== 'rparen') throw unexpected();
        }
        pos++;
        return { type: 'function', name: left.value, args };
      }
      case 'filter': return filterAfter(left);
      case 'flatten': return { type: 'projection', left: { type: 'flatten', node: left }, right: projectionRhs(POWER.flatten) };
      case 'lbracket':
        if (cur().type === 'number' || cur().type === 'colon') {
          const right = indexExpression();
          if (left.type === 'index_expression') { left.children.push(right); return left; }
          return projectIfSlice(left, right);
        }
        match('star');
        match('rbracket');
        return { type: 'projection', left, right: projectionRhs(POWER.star) };
      default:
        if (COMPARATORS.includes(tok.type)) return { type: 'comparator', op: tok.type, left, right: expression(POWER[tok.type]) };
        throw unexpected(tok);
    }
  };

  const ast = expression();
  if (cur().type !== 'eof') throw unexpected();
  return ast;
}

// ---------------------------------------------------------------------------
// Evaluation
// ---------------------------------------------------------------------------
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isFalse = (v) => v === '' || v === null || v === undefined || v === false || (Array.isArray(v) && !v.length) || (isObject(v) && !Object.keys(v).length);
const typeOf = (v) => (v === null || v === undefined ? 'null' : Array.isArray(v) ? 'array' : isObject(v) ? 'object' : typeof v);

const equal = (a, b) => {
  if (typeOf(a) !== typeOf(b)) return false;
  if (Array.isArray(a)) return a.length === b.length && a.every((x, i) => equal(x, b[i]));
  if (isObject(a)) {
    const keys = Object.keys(a);
    return keys.length === Object.keys(b).length && keys.every((k) => k in b && equal(a[k], b[k]));
  }
  return (a ?? null) === (b ?? null);
};

const slice = (list, [start, stop, step]) => {
  const n = list.length;
  const s = step ?? 1;
  if (s === 0) throw new QueryError('slice step cannot be 0');
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const norm = (v, fallback, lo, hi) => (v === null ? fallback : clamp(v < 0 ? v + n : v, lo, hi));
  const out = [];
  if (s > 0) for (let i = norm(start, 0, 0, n); i < norm(stop, n, 0, n); i += s) out.push(list[i]);
  else for (let i = norm(start, n - 1, -1, n - 1); i > norm(stop, -1, -1, n - 1); i += s) out.push(list[i]);
  return out;
};

const FUNCTIONS = {
  abs: [['number'], (v) => Math.abs(v)],
  avg: [['array-number'], (v) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : null)],
  ceil: [['number'], (v) => Math.ceil(v)],
  contains: [['array|string', 'any'], (subject, search) => (typeof subject === 'string' ? typeof search === 'string' && subject.includes(search) : subject.some((x) => equal(x, search)))],
  ends_with: [['string', 'string'], (s, suffix) => s.endsWith(suffix)],
  floor: [['number'], (v) => Math.floor(v)],
  join: [['string', 'array-string'], (glue, items) => items.join(glue)],
  keys: [['object'], (v) => Object.keys(v)],
  length: [['string|array|object'], (v) => (typeof v === 'string' ? [...v].length : Array.isArray(v) ? v.length : Object.keys(v).length)],
  map: [['expref', 'array'], (fn, items) => items.map((x) => fn(x) ?? null)],
  max: [['array-number|array-string'], (v) => (v.length ? v.reduce((a, b) => (b > a ? b : a)) : null)],
  min: [['array-number|array-string'], (v) => (v.length ? v.reduce((a, b) => (b < a ? b : a)) : null)],
  max_by: [['array', 'expref'], (items, fn) => (items.length ? items.reduce((a, b) => (sortKey(fn, b, 'max_by') > sortKey(fn, a, 'max_by') ? b : a)) : null)],
  min_by: [['array', 'expref'], (items, fn) => (items.length ? items.reduce((a, b) => (sortKey(fn, b, 'min_by') < sortKey(fn, a, 'min_by') ? b : a)) : null)],
  merge: [['object', '...object'], (...objects) => Object.assign({}, ...objects)],
  not_null: [['any', '...any'], (...values) => values.find((v) => v !== null && v !== undefined) ?? null],
  reverse: [['array|string'], (v) => (typeof v === 'string' ? [...v].reverse().join('') : [...v].reverse())],
  sort: [['array-number|array-string'], (v) => [...v].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))],
  sort_by: [['array', 'expref'], (items, fn) => items.map((x, i) => [sortKey(fn, x, 'sort_by'), i, x]).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1])).map((x) => x[2])],
  starts_with: [['string', 'string'], (s, prefix) => s.startsWith(prefix)],
  sum: [['array-number'], (v) => v.reduce((a, b) => a + b, 0)],
  to_array: [['any'], (v) => (Array.isArray(v) ? v : [v])],
  to_string: [['any'], (v) => (typeof v === 'string' ? v : JSON.stringify(v ?? null))],
  to_number: [['any'], (v) => (typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' && !Number.isNaN(Number(v)) ? Number(v) : null)],
  type: [['any'], (v) => typeOf(v)],
  values: [['object'], (v) => Object.values(v)],
};

function sortKey(fn, item, name) {
  const key = fn(item);
  if (typeof key !== 'number' && typeof key !== 'string') throw new QueryError(`In function ${name}(), invalid type for value: ${JSON.stringify(key ?? null)}, expected one of: ['string', 'number'], received: "${typeOf(key)}"`);
  return key;
}

const fits = (value, spec) => spec.split('|').some((want) => {
  if (want === 'any') return true;
  if (want === 'expref') return typeof value === 'function';
  if (want.startsWith('array-')) return Array.isArray(value) && value.every((x) => typeOf(x) === want.slice(6));
  return typeof value !== 'function' && typeOf(value) === want;
});

function callFunction(name, args) {
  const spec = FUNCTIONS[name];
  if (!spec) throw new QueryError(`Unknown function: ${name}()`);
  const [signature, fn] = spec;
  const variadic = signature[signature.length - 1].startsWith('...');
  const least = variadic ? signature.length - 1 : signature.length;
  if (args.length < least || (!variadic && args.length > least)) {
    throw new QueryError(`Expected ${variadic ? 'at least ' : ''}${least} argument${least === 1 ? '' : 's'} for function ${name}(), received ${args.length}`);
  }
  args.forEach((value, i) => {
    const want = (signature[Math.min(i, signature.length - 1)]).replace(/^\.\.\./, '');
    if (!fits(value, want)) {
      const expected = want.split('|').map((w) => `'${w.replace('array-', 'array of ')}'`).join(', ');
      throw new QueryError(`In function ${name}(), invalid type for value: ${typeof value === 'function' ? '&expression' : JSON.stringify(value ?? null)}, expected one of: [${expected}], received: "${typeof value === 'function' ? 'expref' : typeOf(value)}"`);
    }
  });
  return fn(...args);
}

function visit(node, value) {
  switch (node.type) {
    case 'identity':
    case 'current': return value ?? null;
    case 'literal': return node.value;
    case 'field': return isObject(value) && Object.prototype.hasOwnProperty.call(value, node.value) ? value[node.value] ?? null : null;
    case 'subexpression':
    case 'index_expression': return node.children.reduce((v, child) => visit(child, v), value);
    case 'index': {
      if (!Array.isArray(value)) return null;
      return value[node.value < 0 ? value.length + node.value : node.value] ?? null;
    }
    case 'slice': return Array.isArray(value) ? slice(value, node.parts) : null;
    case 'flatten': {
      const base = visit(node.node, value);
      return Array.isArray(base) ? base.flatMap((x) => (Array.isArray(x) ? x : [x])) : null;
    }
    case 'projection':
    case 'value_projection':
    case 'filter_projection': {
      let base = visit(node.left, value);
      if (node.type === 'value_projection') base = isObject(base) ? Object.values(base) : null;
      if (!Array.isArray(base)) return null;
      const out = [];
      for (const item of base) {
        if (node.condition && isFalse(visit(node.condition, item))) continue;
        const v = visit(node.right, item);
        if (v !== null && v !== undefined) out.push(v);
      }
      return out;
    }
    case 'multi_select_list': return value === null || value === undefined ? null : node.children.map((child) => visit(child, value));
    case 'multi_select_hash': return value === null || value === undefined ? null : Object.fromEntries(node.pairs.map((p) => [p.key, visit(p.node, value)]));
    case 'pipe': return visit(node.right, visit(node.left, value));
    case 'or': { const left = visit(node.left, value); return isFalse(left) ? visit(node.right, value) : left; }
    case 'and': { const left = visit(node.left, value); return isFalse(left) ? left : visit(node.right, value); }
    case 'not': return isFalse(visit(node.node, value));
    case 'comparator': {
      const a = visit(node.left, value);
      const b = visit(node.right, value);
      if (node.op === 'eq') return equal(a, b);
      if (node.op === 'ne') return !equal(a, b);
      // The specification orders numbers only. The AWS command line also orders two strings.
      const orders = (v) => typeof v === 'number' || typeof v === 'string';
      if (!orders(a) || !orders(b)) return null;
      if (typeof a !== typeof b) throw new QueryError(`'${{ gt: '>', gte: '>=', lt: '<', lte: '<=' }[node.op]}' can't compare a ${typeOf(a)} with a ${typeOf(b)}: ${JSON.stringify(a)} and ${JSON.stringify(b)}`);
      return { gt: a > b, gte: a >= b, lt: a < b, lte: a <= b }[node.op];
    }
    case 'expref': return (item) => visit(node.node, item);
    case 'function': return callFunction(node.name, node.args.map((arg) => visit(arg, value))) ?? null;
    default: throw new QueryError(`unsupported: ${node.type}`);
  }
}

/** The result of a JMESPath expression on a JSON value. Throws QueryError for a bad expression. */
export function search(expression, data) {
  const result = visit(parse(expression), data);
  return typeof result === 'function' ? null : result ?? null;
}
