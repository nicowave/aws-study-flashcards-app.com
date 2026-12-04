// A pretend AWS account for the JavaScript and TypeScript courses, shaped
// like the AWS SDK for JavaScript v3: the same client and command names,
// `await client.send(new XCommand(input))`, responses with $metadata, and
// errors whose .name is the real exception name. Nothing leaves the browser.
//
// This file must stay self-contained (no imports): the runner loads it as a
// data: URL module, and every '@aws-sdk/*' import is a small re-export of it.

const STATE = { account: '111122223333', region: 'us-east-1', calls: [] };

// ---------------------------------------------------------------------------
// Errors
// ---------------------------------------------------------------------------

let requestCounter = 0;
const requestId = () => {
  requestCounter += 1;
  const hex = (requestCounter * 2654435761 >>> 0).toString(16).padStart(8, '0').toUpperCase();
  return `${hex}-0000-4000-8000-${hex}${hex.slice(0, 4)}`;
};

const metadata = (status = 200) => ({ httpStatusCode: status, requestId: requestId(), attempts: 1, totalRetryDelay: 0 });

export class ServiceException extends Error {
  constructor({ name, message, status = 400, fault = 'client', service }) {
    super(message);
    this.name = name;
    this.$fault = fault;
    this.$service = service;
    this.$metadata = metadata(status);
  }
}

// Modeled errors are their own classes, so `err instanceof NoSuchKey` works
// as well as `err.name === 'NoSuchKey'`.
const modeled = (name) => ({ [name]: class extends ServiceException {} })[name];
export const ConditionalCheckFailedException = modeled('ConditionalCheckFailedException');
export const ResourceNotFoundException = modeled('ResourceNotFoundException');
export const NoSuchKey = modeled('NoSuchKey');
export const NoSuchBucket = modeled('NoSuchBucket');
export const NotFound = modeled('NotFound');
export const MessageRejected = modeled('MessageRejected');
export const NoSuchDistribution = modeled('NoSuchDistribution');
const MODELED = { ConditionalCheckFailedException, ResourceNotFoundException, NoSuchKey, NoSuchBucket, NotFound, MessageRejected, NoSuchDistribution };

const fail = (service, name, message, status = 400, fault = 'client') => {
  const Cls = MODELED[name] || ServiceException;
  throw new Cls({ name, message, status, fault, service });
};

// ---------------------------------------------------------------------------
// Clients and commands
// ---------------------------------------------------------------------------

class Command {
  constructor(input = {}) {
    if (input === null || typeof input !== 'object') throw new TypeError(`${this.constructor.name} expects an input object`);
    this.input = input;
  }
}

const CLIENT_NAMES = {};

let callTick = 0;

class BaseClient {
  constructor(config = {}) {
    this.config = { region: config.region || STATE.region, ...config };
  }

  async send(command) {
    if (!(command instanceof Command)) throw new TypeError('send() needs a command, like new PutCommand({ ... })');
    const service = command.constructor.service;
    if (service === 'dynamodb-doc' && this.constructor.service === 'dynamodb') {
      throw new TypeError(`${command.constructor.name} comes from @aws-sdk/lib-dynamodb, so send it with a DynamoDBDocumentClient: DynamoDBDocumentClient.from(new DynamoDBClient({}))`);
    }
    if (service !== this.constructor.service) {
      throw new TypeError(`${command.constructor.name} is a ${service} command, but it was sent to a ${this.constructor.name}. Send it with a ${CLIENT_NAMES[service]}.`);
    }
    const call = { service, command: command.constructor.name, region: this.config.region, input: summary(command.input) };
    // When the call started and ended, on one counter: a probe can tell calls made one after
    // another from calls in flight together (not enumerable, so snapshots stay as they were)
    Object.defineProperty(call, 'started', { value: ++callTick, writable: true });
    STATE.calls.push(call);
    await new Promise((r) => setTimeout(r, 0)); // a real call is never synchronous
    currentCall = call;
    let out;
    try { out = await command.constructor.run(command.input, this); } finally {
      currentCall = null;
      Object.defineProperty(call, 'ended', { value: ++callTick, writable: true });
    }
    return { $metadata: metadata(command.constructor.status || 200), ...out };
  }

  destroy() {}
}

const summary = (v, depth = 0) => {
  if (depth > 6) return '…';
  if (typeof v === 'string') return v.length > 300 ? `${v.slice(0, 300)}…` : v;
  if (v instanceof Uint8Array) return `<${v.length} bytes>`;
  if (Array.isArray(v)) return v.slice(0, 20).map((x) => summary(x, depth + 1));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).slice(0, 30).map(([k, x]) => [k, summary(x, depth + 1)]));
  return v;
};

const required = (service, command, input, names) => {
  for (const n of names) {
    if (input[n] === undefined || input[n] === null || input[n] === '') {
      if (service === 's3' && ['Bucket', 'Key'].includes(n)) throw new Error(`No value provided for input HTTP label: ${n}.`);
      fail(service, 'ValidationException', `1 validation error detected: Value null at '${n.charAt(0).toLowerCase()}${n.slice(1)}' failed to satisfy constraint: Member must not be null`);
    }
  }
};

const makeClient = (name, service) => {
  const C = { [name]: class extends BaseClient {} }[name];
  C.service = service;
  CLIENT_NAMES[service] = name;
  return C;
};

const makeCommand = (name, service, run, status) => {
  const C = { [name]: class extends Command {} }[name];
  C.service = service;
  C.run = run;
  C.status = status;
  return C;
};

// ---------------------------------------------------------------------------
// Expressions (DynamoDB): conditions, key conditions, updates
// ---------------------------------------------------------------------------

const tokenize = (expr) => {
  const re = /\s*((?:attribute_not_exists|attribute_exists|begins_with|contains|if_not_exists|list_append|size|AND|OR|NOT|BETWEEN|IN|SET|REMOVE|ADD|DELETE)\b|<>|<=|>=|[=<>(),+\-]|[#:]?[A-Za-z_][A-Za-z0-9_]*(?:\.[A-Za-z_][A-Za-z0-9_]*)*)/iy;
  const out = [];
  let pos = 0;
  while (pos < expr.length) {
    if (!expr.slice(pos).trim()) break;
    re.lastIndex = pos;
    const m = re.exec(expr);
    if (!m) fail('dynamodb', 'ValidationException', `Invalid expression: Syntax error; token: "${expr.slice(pos).trim().slice(0, 12)}", near: "${expr.slice(pos, pos + 20).trim()}"`);
    out.push(m[1]);
    pos = re.lastIndex;
  }
  return out;
};

const KEYWORDS = new Set(['AND', 'OR', 'NOT', 'BETWEEN', 'IN']);

const parseCondition = (expr, names = {}, values = {}, what = 'ConditionExpression') => {
  const t = tokenize(expr);
  let i = 0;
  const err = (msg) => fail('dynamodb', 'ValidationException', `Invalid ${what}: ${msg}`);
  const peek = () => t[i];
  const take = (want) => {
    if (want && (t[i] || '').toUpperCase() !== want.toUpperCase()) err(`Syntax error; expected "${want}"`);
    return t[i++];
  };
  const path = (tok) => {
    if (!tok) err('Syntax error; token: "<EOF>"');
    if (tok.startsWith('#')) {
      if (!(tok in names)) err(`An expression attribute name used in the document path is not defined; attribute name: ${tok}`);
      return names[tok];
    }
    if (tok.startsWith(':') || KEYWORDS.has(tok.toUpperCase())) err(`Syntax error; token: "${tok}"`);
    return tok;
  };
  const value = (tok) => {
    if (!tok || !tok.startsWith(':')) err(`Syntax error; token: "${tok}"`);
    if (!(tok in values)) err(`An expression attribute value used in expression is not defined; attribute value: ${tok}`);
    return values[tok];
  };
  const operand = () => (peek()?.startsWith(':') ? ((v) => () => v)(value(take())) : ((p) => (item) => item[p])(path(take())));

  const atom = () => {
    const tok = peek();
    const low = (tok || '').toLowerCase();
    if (['attribute_not_exists', 'attribute_exists'].includes(low)) {
      take(); take('('); const p = path(take()); take(')');
      return low === 'attribute_exists' ? (item) => p in item : (item) => !(p in item);
    }
    if (['begins_with', 'contains'].includes(low)) {
      take(); take('('); const p = path(take()); take(','); const v = value(take()); take(')');
      return low === 'begins_with'
        ? (item) => typeof item[p] === 'string' && item[p].startsWith(v)
        : (item) => (typeof item[p] === 'string' || Array.isArray(item[p])) && item[p].includes(v);
    }
    if (tok === '(') { take(); const inner = or(); take(')'); return inner; }
    const left = operand();
    const op = take();
    if (!op) err('Syntax error; token: "<EOF>"');
    if (op.toUpperCase() === 'BETWEEN') {
      const lo = operand(); take('AND'); const hi = operand();
      return (item) => left(item) !== undefined && left(item) >= lo(item) && left(item) <= hi(item);
    }
    const right = operand();
    const cmp = { '=': (a, b) => a === b, '<>': (a, b) => a !== b, '<': (a, b) => a < b, '<=': (a, b) => a <= b, '>': (a, b) => a > b, '>=': (a, b) => a >= b }[op];
    if (!cmp) err(`Syntax error; token: "${op}"`);
    return (item) => { const a = left(item); const b = right(item); return a !== undefined && b !== undefined && cmp(a, b); };
  };
  const not = () => { if ((peek() || '').toUpperCase() === 'NOT') { take(); const inner = not(); return (item) => !inner(item); } return atom(); };
  const and = () => { let l = not(); while ((peek() || '').toUpperCase() === 'AND') { take(); const a = l; const b = not(); l = (item) => a(item) && b(item); } return l; };
  const or = () => { let l = and(); while ((peek() || '').toUpperCase() === 'OR') { take(); const a = l; const b = and(); l = (item) => a(item) || b(item); } return l; };
  if (!t.length) err('The expression can not be empty;');
  const fn = or();
  if (i !== t.length) err(`Syntax error; token: "${t[i]}"`);
  return fn;
};

const applyUpdate = (item, expr, names = {}, values = {}) => {
  const t = tokenize(expr);
  let i = 0;
  const err = (msg) => fail('dynamodb', 'ValidationException', `Invalid UpdateExpression: ${msg}`);
  const path = (tok) => {
    if (tok?.startsWith('#')) {
      if (!(tok in names)) err(`An expression attribute name used in the document path is not defined; attribute name: ${tok}`);
      return names[tok];
    }
    if (!tok || tok.startsWith(':')) err(`Syntax error; token: "${tok}"`);
    return tok;
  };
  const value = (tok) => {
    if (!(tok in values)) err(`An expression attribute value used in expression is not defined; attribute value: ${tok}`);
    return values[tok];
  };
  const operand = () => {
    const tok = t[i++];
    const low = (tok || '').toLowerCase();
    if (low === 'if_not_exists') {
      i++; const p = path(t[i++]); i++; const fallback = operand(); i++;
      return p in item ? item[p] : fallback;
    }
    if (low === 'list_append') {
      i++; const a = operand(); i++; const b = operand(); i++;
      return [...(a || []), ...(b || [])];
    }
    if (tok?.startsWith(':')) return value(tok);
    const p = path(tok);
    if (!(p in item)) err('The provided expression refers to an attribute that does not exist in the item');
    return item[p];
  };
  const out = { ...item };
  while (i < t.length) {
    const clause = t[i++].toUpperCase();
    if (!['SET', 'REMOVE', 'ADD', 'DELETE'].includes(clause)) err(`Syntax error; token: "${t[i - 1]}"`);
    do {
      if (t[i] === ',') i++;
      if (clause === 'SET') {
        const p = path(t[i++]);
        if (t[i++] !== '=') err('Syntax error; expected "="');
        let v = operand();
        while (t[i] === '+' || t[i] === '-') {
          const op = t[i++];
          const w = operand();
          if (typeof v !== 'number' || typeof w !== 'number') err('Incorrect operand type for operator or function; operator or function: ' + op);
          v = op === '+' ? v + w : v - w;
        }
        out[p] = v;
      } else if (clause === 'REMOVE') {
        delete out[path(t[i++])];
      } else {
        const p = path(t[i++]);
        const v = value(t[i++]);
        if (clause === 'ADD') {
          if (typeof v === 'number') out[p] = (out[p] ?? 0) + v;
          else if (v instanceof Set) out[p] = new Set([...(out[p] || []), ...v]);
          else err('Incorrect operand type for operator or function; operator: ADD');
        } else if (out[p] instanceof Set) {
          out[p] = new Set([...out[p]].filter((x) => !v.has(x)));
        }
      }
    } while (t[i] === ',');
  }
  return out;
};

// ---------------------------------------------------------------------------
// DynamoDB
// ---------------------------------------------------------------------------

const tables = () => (STATE.dynamodb = STATE.dynamodb || {});

const table = (name) => {
  if (!name) fail('dynamodb', 'ValidationException', "1 validation error detected: Value null at 'tableName' failed to satisfy constraint: Member must not be null");
  const t = tables()[name];
  if (!t) fail('dynamodb', 'ResourceNotFoundException', 'Requested resource not found');
  return t;
};

const clone = (v) => {
  if (v instanceof Set) return new Set([...v]);
  if (v instanceof Uint8Array) return new Uint8Array(v);
  if (Array.isArray(v)) return v.map(clone);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clone(x)]));
  return v;
};

const keyOf = (t, item, what = 'item') => {
  const out = [];
  for (const name of t.key) {
    const v = item[name];
    if (v === undefined) {
      fail('dynamodb', 'ValidationException', what === 'item'
        ? `One or more parameter values were invalid: Missing the key ${name} in the item`
        : 'The provided key element does not match the schema');
    }
    const want = (t.types || {})[name] || 'S';
    const got = typeof v === 'string' ? 'S' : typeof v === 'number' ? 'N' : 'B';
    if (got !== want) fail('dynamodb', 'ValidationException', `One or more parameter values were invalid: Type mismatch for key ${name} expected: ${want} actual: ${got}`);
    if (v === '') fail('dynamodb', 'ValidationException', `One or more parameter values are not valid. The AttributeValue for a key attribute cannot contain an empty string value. Key: ${name}`);
    out.push(v);
  }
  return JSON.stringify(out);
};

const checkUndefined = (value, client, path = 'Item') => {
  if (client?.translateConfig?.marshallOptions?.removeUndefinedValues) return;
  const walk = (v) => {
    if (v === undefined) throw new Error('Pass options.removeUndefinedValues=true to remove undefined values from map/array/set.');
    if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object' && !(v instanceof Set) && !(v instanceof Uint8Array)) Object.values(v).forEach(walk);
  };
  walk(value);
};

const stripUndefined = (v) => {
  if (Array.isArray(v)) return v.filter((x) => x !== undefined).map(stripUndefined);
  if (v && typeof v === 'object' && !(v instanceof Set) && !(v instanceof Uint8Array)) {
    return Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined).map(([k, x]) => [k, stripUndefined(x)]));
  }
  return v;
};

const docPut = (input, client) => {
  required('dynamodb', 'PutCommand', input, ['TableName', 'Item']);
  checkUndefined(input.Item, client);
  const t = table(input.TableName);
  const item = clone(stripUndefined(input.Item));
  const k = keyOf(t, item);
  const existing = t.items.find((x) => keyOf(t, x) === k);
  if (input.ConditionExpression) {
    const cond = parseCondition(input.ConditionExpression, input.ExpressionAttributeNames, input.ExpressionAttributeValues);
    if (!cond(existing || {})) fail('dynamodb', 'ConditionalCheckFailedException', 'The conditional request failed');
  }
  if (existing) t.items.splice(t.items.indexOf(existing), 1);
  t.items.push(item);
  return input.ReturnValues === 'ALL_OLD' && existing ? { Attributes: clone(existing) } : {};
};

const docGet = (input) => {
  required('dynamodb', 'GetCommand', input, ['TableName', 'Key']);
  const t = table(input.TableName);
  const k = keyOf(t, input.Key, 'key');
  const found = t.items.find((x) => keyOf(t, x) === k);
  return found ? { Item: clone(found) } : {}; // a missing item is no Item key, not an error
};

const docDelete = (input) => {
  required('dynamodb', 'DeleteCommand', input, ['TableName', 'Key']);
  const t = table(input.TableName);
  const k = keyOf(t, input.Key, 'key');
  const existing = t.items.find((x) => keyOf(t, x) === k);
  if (input.ConditionExpression) {
    const cond = parseCondition(input.ConditionExpression, input.ExpressionAttributeNames, input.ExpressionAttributeValues);
    if (!cond(existing || {})) fail('dynamodb', 'ConditionalCheckFailedException', 'The conditional request failed');
  }
  if (existing) t.items.splice(t.items.indexOf(existing), 1);
  return input.ReturnValues === 'ALL_OLD' && existing ? { Attributes: clone(existing) } : {};
};

const docUpdate = (input, client) => {
  required('dynamodb', 'UpdateCommand', input, ['TableName', 'Key', 'UpdateExpression']);
  checkUndefined(input.ExpressionAttributeValues, client);
  const t = table(input.TableName);
  const k = keyOf(t, input.Key, 'key');
  const existing = t.items.find((x) => keyOf(t, x) === k);
  if (input.ConditionExpression) {
    const cond = parseCondition(input.ConditionExpression, input.ExpressionAttributeNames, input.ExpressionAttributeValues);
    if (!cond(existing || {})) fail('dynamodb', 'ConditionalCheckFailedException', 'The conditional request failed');
  }
  const base = existing ? clone(existing) : clone(input.Key);
  const updated = applyUpdate(base, input.UpdateExpression, input.ExpressionAttributeNames, input.ExpressionAttributeValues);
  for (const name of t.key) if (updated[name] !== base[name]) fail('dynamodb', 'ValidationException', `One or more parameter values were invalid: Cannot update attribute ${name}. This attribute is part of the key`);
  if (existing) t.items.splice(t.items.indexOf(existing), 1);
  t.items.push(updated);
  const rv = input.ReturnValues;
  if (rv === 'ALL_NEW') return { Attributes: clone(updated) };
  if (rv === 'ALL_OLD' && existing) return { Attributes: clone(existing) };
  if (rv === 'UPDATED_NEW') return { Attributes: Object.fromEntries(Object.entries(updated).filter(([key, v]) => JSON.stringify(v) !== JSON.stringify(existing?.[key]))) };
  return {};
};

// ---------------------------------------------------------------------------
// DynamoDB reads: Query and Scan, on a table or a global secondary index
//
// What they do, from the DynamoDB API Reference (Query, Scan) and Developer
// Guide (Query.Other, Query.Pagination, Scan, GSI, CapacityUnitCalculations):
// - A page evaluates items in key order until Limit items or 1 MB (the item
//   that crosses 1 MB is still part of the page), THEN applies the filter.
//   ScannedCount counts what was evaluated, Count what is returned.
// - LastEvaluatedKey is the key of the last evaluated item, whenever the page
//   stopped at Limit or 1 MB (even if nothing is left). For an index, it holds
//   the index's key and the table's.
// - Read cost: the evaluated items' sizes added up, rounded up to 4 KB; one
//   unit per 4 KB strongly consistent, half eventually consistent. A filter or
//   a projection doesn't lower it.
// - A global secondary index only holds items that have its key attributes
//   (sparse), only the projected attributes, and only eventually consistent reads.
// The refusal texts follow an emulator's source, not AWS documentation or a real
// call: treat their exact wording as unverified. The rules themselves are from
// the DynamoDB API reference and developer guide.
//
// Every read records what it cost on its call: calls[n].read = { scanned,
// count, bytes, capacity }, so a check can tell a Query from a Scan by price.
// ---------------------------------------------------------------------------

const MAX_PAGE_BYTES = 1024 * 1024;

// Approximate stored size of an item ("DynamoDB item sizes and formats")
const utf8Length = (s) => new TextEncoder().encode(String(s)).length;
const valueSize = (v) => {
  if (typeof v === 'string') return utf8Length(v);
  if (typeof v === 'number') return Math.ceil(String(Math.abs(v)).replace(/[.\-e+]/g, '').replace(/^0+|0+$/g, '').length / 2) + 1;
  if (typeof v === 'boolean' || v === null || v === undefined) return 1;
  if (v instanceof Uint8Array) return v.length;
  if (v instanceof Set) return [...v].reduce((n, x) => n + valueSize(x), 0);
  if (Array.isArray(v)) return 3 + v.reduce((n, x) => n + 1 + valueSize(x), 0);
  if (typeof v === 'object') return 3 + Object.entries(v).reduce((n, [k, x]) => n + 1 + utf8Length(k) + valueSize(x), 0);
  return 0;
};
const itemSize = (item) => Object.entries(item).reduce((n, [k, v]) => n + utf8Length(k) + valueSize(v), 0);

const readUnits = (bytes, consistent) => Math.max(1, Math.ceil(bytes / 4096)) * (consistent ? 1 : 0.5);

const compareKeys = (a, b) => {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return a < b ? -1 : a > b ? 1 : 0;
};

const invalidKey = (msg) => fail('dynamodb', 'ValidationException', `Invalid KeyConditionExpression: ${msg}`);
const NOT_KEY_OPERATORS = ['OR', 'NOT', 'IN', 'CONTAINS', 'ATTRIBUTE_EXISTS', 'ATTRIBUTE_NOT_EXISTS', 'ATTRIBUTE_TYPE', '<>'];

// "pk = :v [AND sk op :w]" -> [{ name, op, values }]
const parseKeyCondition = (expr, names = {}, values = {}) => {
  const t = tokenize(expr);
  if (!t.length) invalidKey('The expression can not be empty;');
  if (t.some((x) => NOT_KEY_OPERATORS.includes(x.toUpperCase()))) invalidKey('Invalid operator used in KeyConditionExpression');
  let i = 0;
  const name = (tok) => {
    if (!tok) invalidKey('Syntax error; token: "<EOF>"');
    if (tok.startsWith('#')) {
      if (!(tok in names)) invalidKey(`An expression attribute name used in the document path is not defined; attribute name: ${tok}`);
      return names[tok];
    }
    if (tok.startsWith(':') || ['(', ')', ','].includes(tok)) invalidKey(`Syntax error; token: "${tok}"`);
    if (tok.includes('.')) invalidKey('KeyConditionExpressions cannot have conditions on nested attributes');
    return tok;
  };
  const value = (tok) => {
    if (!tok) invalidKey('Syntax error; token: "<EOF>"');
    if (!tok.startsWith(':')) {
      if (/^[#A-Za-z_]/.test(tok) && !['(', ')', ','].includes(tok)) invalidKey('Invalid condition in KeyConditionExpression: Multiple attribute names used in one condition');
      invalidKey(`Syntax error; token: "${tok}"`);
    }
    if (!(tok in values)) invalidKey(`An expression attribute value used in expression is not defined; attribute value: ${tok}`);
    return values[tok];
  };
  const clause = () => {
    if (t[i] === '(') { i += 1; const c = clause(); if (t[i++] !== ')') invalidKey('Syntax error; expected ")"'); return c; }
    if ((t[i] || '').toLowerCase() === 'begins_with') {
      i += 1;
      if (t[i++] !== '(') invalidKey('Syntax error; expected "("');
      const n = name(t[i++]);
      if (t[i++] !== ',') invalidKey('Syntax error; expected ","');
      const v = value(t[i++]);
      if (t[i++] !== ')') invalidKey('Syntax error; expected ")"');
      return { name: n, op: 'begins_with', values: [v] };
    }
    if ((t[i] || '').toLowerCase() === 'size' || (t[i + 1] === '(' && /^[A-Za-z_]/.test(t[i] || ''))) invalidKey('KeyConditionExpressions cannot contain nested operations');
    const n = name(t[i++]);
    const op = (t[i++] || '').toUpperCase();
    if (op === 'BETWEEN') {
      const lo = value(t[i++]);
      if ((t[i++] || '').toUpperCase() !== 'AND') invalidKey('Syntax error; expected "AND"');
      const hi = value(t[i++]);
      return { name: n, op, values: [lo, hi] };
    }
    if (!['=', '<', '<=', '>', '>='].includes(op)) invalidKey(op ? `Syntax error; token: "${op}"` : 'Syntax error; token: "<EOF>"');
    return { name: n, op, values: [value(t[i++])] };
  };
  const out = [clause()];
  while (i < t.length) {
    if ((t[i] || '').toUpperCase() !== 'AND') invalidKey(`Syntax error; token: "${t[i]}"`);
    i += 1;
    out.push(clause());
  }
  return out;
};

// Binds the clauses to a key schema [partition, sort?]: { pk, pkValue, sort }
const bindKeyCondition = (clauses, schema) => {
  const v = (msg) => fail('dynamodb', 'ValidationException', msg);
  const seen = new Set();
  for (const c of clauses) {
    if (seen.has(c.name)) invalidKey('KeyConditionExpressions must only contain one condition per key');
    seen.add(c.name);
  }
  if (clauses.length > schema.length) v(`The number of query conditions (${clauses.length}) exceeds the number of key attributes defined in the schema (${schema.length})`);
  const [pk, sk] = schema;
  if (clauses.some((c) => !schema.includes(c.name))) {
    const missed = [pk, sk].find((k) => k && !clauses.some((c) => c.name === k));
    v(missed ? `Query condition missed key schema element: ${missed}` : 'Query key condition not supported');
  }
  const onPk = clauses.find((c) => c.name === pk);
  if (!onPk) v(`Query condition missed key schema element: ${pk}`);
  if (onPk.op !== '=') v('Query key condition not supported');
  const onSk = clauses.find((c) => c.name === sk);
  return { pk, pkValue: onPk.values[0], sk, sort: onSk || null };
};

const matchesSort = (sort, x) => {
  if (!sort) return true;
  if (x === undefined) return false;
  const [a, b] = sort.values;
  switch (sort.op) {
    case '=': return compareKeys(x, a) === 0;
    case '<': return compareKeys(x, a) < 0;
    case '<=': return compareKeys(x, a) <= 0;
    case '>': return compareKeys(x, a) > 0;
    case '>=': return compareKeys(x, a) >= 0;
    case 'BETWEEN': return compareKeys(x, a) >= 0 && compareKeys(x, b) <= 0;
    case 'begins_with': return typeof x === 'string' && x.startsWith(a);
    default: return false;
  }
};

// The table, or one of its global secondary indexes, as a read sees it
const readSource = (t, input) => {
  if (!input.IndexName) return { schema: t.key, keyNames: t.key, project: (item) => item, has: () => true, all: true };
  const idx = (t.indexes || {})[input.IndexName];
  if (!idx) fail('dynamodb', 'ValidationException', `The table does not have the specified index: ${input.IndexName}`);
  if (input.ConsistentRead === true) fail('dynamodb', 'ValidationException', 'Consistent reads are not supported on global secondary indexes');
  const keyNames = [...new Set([...idx.key, ...t.key])];
  const projection = idx.projection || 'ALL';
  const kept = projection === 'ALL' ? null : new Set([...keyNames, ...(Array.isArray(projection) ? projection : [])]);
  return {
    schema: idx.key,
    keyNames,
    name: input.IndexName,
    all: !kept,
    projects: (attr) => !kept || kept.has(attr),
    project: (item) => (kept ? Object.fromEntries(Object.entries(item).filter(([k]) => kept.has(k))) : item),
    has: (item) => idx.key.every((k) => item[k] !== undefined), // sparse: no key attributes, not in the index
  };
};

// ProjectionExpression "a, #b, c" -> ['a', 'b', 'c'] (top-level attributes)
const projectionNames = (expr, names = {}) => String(expr).split(',').map((p) => p.trim()).filter(Boolean).map((p) => {
  const top = p.split(/[.[]/)[0];
  if (top.startsWith('#')) {
    if (!(top in names)) fail('dynamodb', 'ValidationException', `Invalid ProjectionExpression: An expression attribute name used in the document path is not defined; attribute name: ${top}`);
    return names[top];
  }
  return top;
});

const pickKey = (item, keyNames) => Object.fromEntries(keyNames.map((k) => [k, item[k]]));

// What a read call cost, attached to its entry in STATE.calls
let currentCall = null;

const readPage = (command, input, { query }) => {
  required('dynamodb', command, input, query ? ['TableName', 'KeyConditionExpression'] : ['TableName']);
  const t = table(input.TableName);
  const src = readSource(t, input);
  const names = input.ExpressionAttributeNames;
  const values = input.ExpressionAttributeValues;

  let key = null;
  let rows = t.items.filter(src.has);
  if (query) {
    key = bindKeyCondition(parseKeyCondition(input.KeyConditionExpression, names, values), src.schema);
    rows = rows.filter((item) => compareKeys(item[key.pk], key.pkValue) === 0 && typeof item[key.pk] === typeof key.pkValue && matchesSort(key.sort, item[key.sk]));
    // Sort key order; on an index, the table's key breaks ties
    const order = [src.schema[1], ...t.key].filter(Boolean);
    rows.sort((a, b) => {
      for (const k of order) { const c = compareKeys(a[k], b[k]); if (c) return c; }
      return 0;
    });
    if (input.ScanIndexForward === false) rows.reverse();
  }

  const filter = input.FilterExpression ? parseCondition(input.FilterExpression, names, values, 'FilterExpression') : null;
  if (filter && query) {
    const used = tokenize(input.FilterExpression).map((x) => (x.startsWith('#') ? names?.[x] : x));
    const keyAttr = src.schema.find((k) => used.includes(k));
    if (keyAttr) fail('dynamodb', 'ValidationException', `Filter Expression can only contain non-primary key attributes: Primary key attribute: ${keyAttr}`);
  }

  let wanted = null;
  if (input.ProjectionExpression !== undefined) {
    wanted = projectionNames(input.ProjectionExpression, names);
    if (!src.all) {
      const missing = [...new Set(wanted.filter((a) => !src.projects(a)))].sort();
      if (missing.length) fail('dynamodb', 'ValidationException', `One or more parameter values were invalid: Global secondary index ${src.name} does not project [${missing.join(', ')}]`);
    }
  }
  if (input.Select === 'ALL_ATTRIBUTES' && !src.all) {
    fail('dynamodb', 'ValidationException', `One or more parameter values were invalid: Select type ALL_ATTRIBUTES is not supported for global secondary index ${src.name} because its projection type is not ALL`);
  }

  if (input.ExclusiveStartKey) {
    const start = input.ExclusiveStartKey;
    const names2 = Object.keys(start);
    if (names2.length !== src.keyNames.length || !src.keyNames.every((k) => ['string', 'number'].includes(typeof start[k]))) {
      fail('dynamodb', 'ValidationException', 'The provided starting key is invalid');
    }
    if (key) {
      if (start[key.pk] !== key.pkValue) fail('dynamodb', 'ValidationException', 'The provided starting key is outside query boundaries based on provided conditions');
      if (!matchesSort(key.sort, start[key.sk])) fail('dynamodb', 'ValidationException', 'The provided starting key does not match the range key predicate');
    }
    const at = rows.findIndex((item) => src.keyNames.every((k) => item[k] === start[k]));
    rows = at >= 0 ? rows.slice(at + 1) : rows.filter((item) => {
      // the start item is gone: resume after where it would be
      if (!query) return true;
      const k = src.schema[1] || t.key[1];
      const c = compareKeys(item[k], start[k]);
      return input.ScanIndexForward === false ? c < 0 : c > 0;
    });
  }

  const limit = input.Limit;
  if (limit !== undefined && !(Number.isInteger(limit) && limit >= 1)) {
    fail('dynamodb', 'ValidationException', `1 validation error detected: Value '${limit}' at 'limit' failed to satisfy constraint: Member must have value greater than or equal to 1`);
  }
  const page = [];
  let bytes = 0;
  for (const item of rows) {
    if (limit !== undefined && page.length >= limit) break;
    if (page.length && bytes > MAX_PAGE_BYTES) break;
    page.push(item);
    bytes += itemSize(src.project(item));
  }
  const stopped = page.length < rows.length || bytes > MAX_PAGE_BYTES || (limit !== undefined && page.length === limit);
  const matched = page.filter((x) => !filter || filter(x));
  const shown = matched.map((item) => {
    const p = src.project(item);
    return clone(wanted ? Object.fromEntries(wanted.filter((a) => a in p).map((a) => [a, p[a]])) : p);
  });

  const consistent = input.ConsistentRead === true;
  const capacity = readUnits(bytes, consistent);
  if (currentCall) currentCall.read = { scanned: page.length, count: matched.length, bytes, capacity };

  const out = input.Select === 'COUNT' ? { Count: matched.length, ScannedCount: page.length } : { Items: shown, Count: matched.length, ScannedCount: page.length };
  if (stopped && page.length) out.LastEvaluatedKey = clone(pickKey(page[page.length - 1], src.keyNames));
  if (input.ReturnConsumedCapacity === 'TOTAL') out.ConsumedCapacity = { TableName: input.TableName, CapacityUnits: capacity };
  return out;
};

const docQuery = (input) => readPage('QueryCommand', input, { query: true });
const docScan = (input) => readPage('ScanCommand', input, { query: false });

// Low-level attribute values ({ S: 'x' }, { N: '1' }) for DynamoDBClient
export const marshall = (obj, options = {}) => {
  const one = (v) => {
    if (v === null) return { NULL: true };
    if (typeof v === 'string') return { S: v };
    if (typeof v === 'number') return { N: String(v) };
    if (typeof v === 'boolean') return { BOOL: v };
    if (v instanceof Uint8Array) return { B: v };
    if (v instanceof Set) {
      const xs = [...v];
      return typeof xs[0] === 'number' ? { NS: xs.map(String) } : { SS: xs };
    }
    if (Array.isArray(v)) return { L: v.map(one) };
    if (typeof v === 'object') return { M: marshall(v, options) };
    if (v === undefined) throw new Error('Pass options.removeUndefinedValues=true to remove undefined values from map/array/set.');
    throw new Error(`Unsupported type passed: ${v}`);
  };
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => !(v === undefined && options.removeUndefinedValues)).map(([k, v]) => [k, one(v)]));
};

export const unmarshall = (obj) => {
  const one = (av) => {
    if ('S' in av) return av.S;
    if ('N' in av) return Number(av.N);
    if ('BOOL' in av) return av.BOOL;
    if ('NULL' in av) return null;
    if ('B' in av) return av.B;
    if ('SS' in av) return new Set(av.SS);
    if ('NS' in av) return new Set(av.NS.map(Number));
    if ('L' in av) return av.L.map(one);
    if ('M' in av) return unmarshall(av.M);
    throw new Error(`Unsupported attribute value: ${JSON.stringify(av)}`);
  };
  return Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, one(v)]));
};

const lowValues = (input) => (input.ExpressionAttributeValues ? unmarshall(input.ExpressionAttributeValues) : undefined);
const checkLowItem = (item) => {
  for (const [k, v] of Object.entries(item || {})) {
    if (!v || typeof v !== 'object' || Array.isArray(v)) {
      fail('dynamodb', 'SerializationException', `Start of structure or map found where not expected (attribute "${k}" must look like { S: "text" } or { N: "1" }; the document client takes plain values)`);
    }
  }
};

export const DynamoDBClient = makeClient('DynamoDBClient', 'dynamodb');
export const PutItemCommand = makeCommand('PutItemCommand', 'dynamodb', (input) => {
  checkLowItem(input.Item);
  const out = docPut({ ...input, Item: input.Item && unmarshall(input.Item), ExpressionAttributeValues: lowValues(input) });
  return out.Attributes ? { Attributes: marshall(out.Attributes) } : {};
});
export const GetItemCommand = makeCommand('GetItemCommand', 'dynamodb', (input) => {
  checkLowItem(input.Key);
  const out = docGet({ ...input, Key: input.Key && unmarshall(input.Key) });
  return out.Item ? { Item: marshall(out.Item) } : {};
});
export const DeleteItemCommand = makeCommand('DeleteItemCommand', 'dynamodb', (input) => {
  docDelete({ ...input, Key: input.Key && unmarshall(input.Key), ExpressionAttributeValues: lowValues(input) });
  return {};
});
const lowRead = (run) => (input) => {
  const out = run({ ...input, ExpressionAttributeValues: lowValues(input), ...(input.ExclusiveStartKey ? { ExclusiveStartKey: unmarshall(input.ExclusiveStartKey) } : {}) });
  return {
    ...out,
    ...(out.Items ? { Items: out.Items.map((x) => marshall(x)) } : {}),
    ...(out.LastEvaluatedKey ? { LastEvaluatedKey: marshall(out.LastEvaluatedKey) } : {}),
  };
};
export const LowQueryCommand = makeCommand('QueryCommand', 'dynamodb', lowRead(docQuery));
export const LowScanCommand = makeCommand('ScanCommand', 'dynamodb', lowRead(docScan));
export const DescribeTableCommand = makeCommand('DescribeTableCommand', 'dynamodb', (input) => {
  required('dynamodb', 'DescribeTableCommand', input, ['TableName']);
  const t = table(input.TableName);
  return {
    Table: {
      TableName: input.TableName, TableStatus: 'ACTIVE', ItemCount: t.items.length,
      KeySchema: t.key.map((name, n) => ({ AttributeName: name, KeyType: n === 0 ? 'HASH' : 'RANGE' })),
      BillingModeSummary: { BillingMode: 'PAY_PER_REQUEST' },
      ...(Object.keys(t.indexes || {}).length ? {
        GlobalSecondaryIndexes: Object.entries(t.indexes).map(([IndexName, idx]) => ({
          IndexName,
          KeySchema: idx.key.map((name, n) => ({ AttributeName: name, KeyType: n === 0 ? 'HASH' : 'RANGE' })),
          Projection: Array.isArray(idx.projection) ? { ProjectionType: 'INCLUDE', NonKeyAttributes: [...idx.projection] } : { ProjectionType: idx.projection || 'ALL' },
          IndexStatus: 'ACTIVE',
          ItemCount: t.items.filter((item) => idx.key.every((k) => item[k] !== undefined)).length,
        })),
      } : {}),
    },
  };
});
export const ListTablesCommand = makeCommand('ListTablesCommand', 'dynamodb', () => ({ TableNames: Object.keys(tables()).sort() }));

// lib-dynamodb: the document client takes plain JavaScript values
export class DynamoDBDocumentClient extends DynamoDBClient {
  static from(client, translateConfig = {}) {
    if (!(client instanceof DynamoDBClient)) throw new TypeError('DynamoDBDocumentClient.from() needs a DynamoDBClient: DynamoDBDocumentClient.from(new DynamoDBClient({}))');
    const doc = new DynamoDBDocumentClient(client.config);
    doc.translateConfig = translateConfig;
    return doc;
  }

  async send(command) {
    if (command instanceof Command && command.constructor.service === 'dynamodb-doc') {
      const call = { service: 'dynamodb', command: command.constructor.name, region: this.config.region, input: summary(command.input) };
      STATE.calls.push(call);
      await new Promise((r) => setTimeout(r, 0));
      currentCall = call;
      try {
        return { $metadata: metadata(), ...command.constructor.run(command.input, this) };
      } finally {
        currentCall = null;
      }
    }
    return super.send(command);
  }
}
DynamoDBDocumentClient.service = 'dynamodb';

export const PutCommand = makeCommand('PutCommand', 'dynamodb-doc', docPut);
export const GetCommand = makeCommand('GetCommand', 'dynamodb-doc', docGet);
export const QueryCommand = makeCommand('QueryCommand', 'dynamodb-doc', docQuery);
export const ScanCommand = makeCommand('ScanCommand', 'dynamodb-doc', docScan);
export const UpdateCommand = makeCommand('UpdateCommand', 'dynamodb-doc', docUpdate);
export const DeleteCommand = makeCommand('DeleteCommand', 'dynamodb-doc', docDelete);
CLIENT_NAMES['dynamodb-doc'] = 'DynamoDBDocumentClient';

// paginateQuery / paginateScan, as @smithy/core's createPaginator makes them: the
// token goes in ExclusiveStartKey, Limit comes from the input or else pageSize,
// and the pages stop when one has no LastEvaluatedKey. In the real SDK the document
// client is not a DynamoDBClient (both extend smithy's Client), so client-dynamodb's
// paginators refuse it; here it extends DynamoDBClient, hence the extra test.
const dynamoPaginator = (Client, Cmd, clientName) => async function* paginate(config, input, ...rest) {
  let token = config?.startingToken ?? input?.ExclusiveStartKey;
  let hasNext = true;
  while (hasNext) {
    input.ExclusiveStartKey = token;
    input.Limit = input.Limit ?? config.pageSize;
    if (!(config?.client instanceof Client) || (Client === DynamoDBClient && config.client instanceof DynamoDBDocumentClient)) throw new Error(`Invalid client, expected instance of ${clientName}`);
    const page = await config.client.send(new Cmd(input), ...rest);
    yield page;
    const prev = token;
    token = page?.LastEvaluatedKey;
    hasNext = !!(token && (!config.stopOnSameToken || token !== prev));
  }
  return undefined;
};
export const paginateQuery = dynamoPaginator(DynamoDBDocumentClient, QueryCommand, 'DynamoDBDocumentClient');
export const paginateScan = dynamoPaginator(DynamoDBDocumentClient, ScanCommand, 'DynamoDBDocumentClient');
export const paginateLowQuery = dynamoPaginator(DynamoDBClient, LowQueryCommand, 'DynamoDBClient');
export const paginateLowScan = dynamoPaginator(DynamoDBClient, LowScanCommand, 'DynamoDBClient');

// ---------------------------------------------------------------------------
// S3
// ---------------------------------------------------------------------------

const buckets = () => (STATE.s3 = STATE.s3 || {});
const bucket = (name) => {
  // A bucket that exists in someone else's account: S3 says AccessDenied, not NoSuchBucket
  if ((STATE.s3Denied || []).includes(name)) fail('s3', 'AccessDenied', 'Access Denied', 403);
  const b = buckets()[name];
  if (!b) fail('s3', 'NoSuchBucket', 'The specified bucket does not exist', 404);
  return b;
};

const encoder = new TextEncoder();
const toBytes = (body) => {
  if (body === undefined || body === null) return new Uint8Array();
  if (typeof body === 'string') return encoder.encode(body);
  if (body instanceof Uint8Array) return body;
  if (body instanceof ArrayBuffer) return new Uint8Array(body);
  throw new TypeError('Body must be a string or a Uint8Array in the practice account');
};

const etag = (bytes) => {
  let h = 2166136261;
  for (const b of bytes) h = Math.imul(h ^ b, 16777619);
  return `"${(h >>> 0).toString(16).padStart(8, '0')}${bytes.length.toString(16).padStart(8, '0')}"`;
};

// cacheControl: the Cache-Control S3 sends with the object (CloudFront and browsers follow it); undefined when none was set
const object = (data, contentType = 'application/octet-stream', meta = {}, modified = new Date(), cacheControl = undefined) => ({ data, type: contentType, meta: { ...meta }, modified, etag: etag(data), cacheControl });
const cacheOf = (o) => (o.cacheControl !== undefined ? { CacheControl: o.cacheControl } : {});

const body = (bytes) => ({
  transformToString: async (encoding = 'utf-8') => new TextDecoder(encoding).decode(bytes),
  transformToByteArray: async () => new Uint8Array(bytes),
  async *[Symbol.asyncIterator]() { yield new Uint8Array(bytes); },
});

const pageOf = (items, token, limit) => {
  const start = token ? parseInt(token, 36) : 0;
  const chunk = items.slice(start, start + limit);
  const next = start + limit < items.length ? (start + limit).toString(36) : undefined;
  return [chunk, next];
};

export const S3Client = makeClient('S3Client', 's3');
export const ListBucketsCommand = makeCommand('ListBucketsCommand', 's3', () => ({
  Buckets: Object.keys(buckets()).sort().map((Name) => ({ Name, CreationDate: new Date('2026-01-05T09:00:00Z') })),
  Owner: { ID: 'a1b2c3d4e5f6example' },
}));
export const ListObjectsV2Command = makeCommand('ListObjectsV2Command', 's3', (input) => {
  required('s3', 'ListObjectsV2Command', input, ['Bucket']);
  const objects = bucket(input.Bucket);
  const prefix = input.Prefix || '';
  let keys = Object.keys(objects).filter((k) => k.startsWith(prefix) && (!input.StartAfter || k > input.StartAfter)).sort();
  const prefixes = [];
  if (input.Delimiter) {
    keys = keys.filter((k) => {
      const rest = k.slice(prefix.length);
      const at = rest.indexOf(input.Delimiter);
      if (at < 0) return true;
      const p = prefix + rest.slice(0, at + input.Delimiter.length);
      if (!prefixes.includes(p)) prefixes.push(p);
      return false;
    });
  }
  const [chunk, next] = pageOf(keys, input.ContinuationToken, Math.min(input.MaxKeys || 1000, 1000));
  const out = { IsTruncated: !!next, Name: input.Bucket, Prefix: prefix, MaxKeys: input.MaxKeys || 1000, KeyCount: chunk.length };
  if (chunk.length) {
    out.Contents = chunk.map((Key) => ({ Key, LastModified: objects[Key].modified, ETag: objects[Key].etag, Size: objects[Key].data.length, StorageClass: 'STANDARD' }));
  }
  if (prefixes.length) out.CommonPrefixes = prefixes.map((Prefix) => ({ Prefix }));
  if (input.ContinuationToken) out.ContinuationToken = input.ContinuationToken;
  if (next) out.NextContinuationToken = next;
  return out;
});
export const GetObjectCommand = makeCommand('GetObjectCommand', 's3', (input) => {
  required('s3', 'GetObjectCommand', input, ['Bucket', 'Key']);
  const o = bucket(input.Bucket)[input.Key];
  if (!o) fail('s3', 'NoSuchKey', 'The specified key does not exist.', 404);
  return { Body: body(o.data), ContentLength: o.data.length, ContentType: o.type, ...cacheOf(o), ETag: o.etag, LastModified: o.modified, Metadata: { ...o.meta } };
});
export const HeadObjectCommand = makeCommand('HeadObjectCommand', 's3', (input) => {
  required('s3', 'HeadObjectCommand', input, ['Bucket', 'Key']);
  const o = bucket(input.Bucket)[input.Key];
  if (!o) fail('s3', 'NotFound', 'UnknownError', 404); // HEAD has no body, so the SDK only knows "NotFound"
  return { ContentLength: o.data.length, ContentType: o.type, ...cacheOf(o), ETag: o.etag, LastModified: o.modified, Metadata: { ...o.meta } };
});
export const PutObjectCommand = makeCommand('PutObjectCommand', 's3', (input) => {
  required('s3', 'PutObjectCommand', input, ['Bucket', 'Key']);
  // S3 stores binary/octet-stream when no Content-Type is sent (the CLI reference's get-object example shows it)
  const o = object(toBytes(input.Body), input.ContentType || 'binary/octet-stream', input.Metadata, new Date(), input.CacheControl);
  const objects = bucket(input.Bucket);
  // A conditional write (IfNoneMatch: '*') refuses a key that is already there with 412 (S3 User
  // Guide, conditional writes, read 2026-12-02); the message is the S3 error code list's wording
  if (input.IfNoneMatch === '*' && input.Key in objects) fail('s3', 'PreconditionFailed', 'At least one of the preconditions that you specified did not hold.', 412);
  objects[input.Key] = o;
  return { ETag: o.etag };
});
export const DeleteObjectCommand = makeCommand('DeleteObjectCommand', 's3', (input) => {
  required('s3', 'DeleteObjectCommand', input, ['Bucket', 'Key']);
  delete bucket(input.Bucket)[input.Key];
  return {};
}, 204);
export const CopyObjectCommand = makeCommand('CopyObjectCommand', 's3', (input) => {
  required('s3', 'CopyObjectCommand', input, ['Bucket', 'Key', 'CopySource']);
  const [srcBucket, ...rest] = decodeURIComponent(String(input.CopySource).replace(/^\//, '')).split('/');
  const src = bucket(srcBucket)[rest.join('/')];
  if (!src) fail('s3', 'NoSuchKey', 'The specified key does not exist.', 404);
  const replace = input.MetadataDirective === 'REPLACE';
  const o = object(src.data, input.ContentType || src.type, replace ? input.Metadata : src.meta, new Date(), replace ? input.CacheControl : src.cacheControl);
  bucket(input.Bucket)[input.Key] = o;
  return { CopyObjectResult: { ETag: o.etag, LastModified: o.modified } };
});

const paginator = (Client, Cmd, tokenIn, tokenOut, limitKey) => async function* paginate(config, input = {}) {
  if (!(config?.client instanceof Client)) throw new TypeError(`The first argument must be { client: a ${Client.name} }`);
  let token = config.startingToken;
  do {
    const page = await config.client.send(new Cmd({ ...input, ...(config.pageSize ? { [limitKey]: config.pageSize } : {}), ...(token ? { [tokenIn]: token } : {}) }));
    yield page;
    token = page[tokenOut];
  } while (token);
};

export const paginateListObjectsV2 = paginator(S3Client, ListObjectsV2Command, 'ContinuationToken', 'NextContinuationToken', 'MaxKeys');

// Presigned URLs (@aws-sdk/s3-request-presigner). Signing is local arithmetic,
// as in the real SDK: no call to AWS, so nothing is added to STATE.calls. The
// runner hands in the presigner (presign.js) that the pretend fetch also uses
// to check a request against its URL.
let presigner = null;
export const usePresigner = (p) => { presigner = p; };

const PRESIGN_METHODS = { PutObjectCommand: 'PUT', GetObjectCommand: 'GET', HeadObjectCommand: 'HEAD', DeleteObjectCommand: 'DELETE' };

export const getSignedUrl = async (client, command, options = {}) => {
  if (!(client instanceof BaseClient) || client.constructor.service !== 's3') {
    throw new TypeError('getSignedUrl(client, command, options) needs an S3Client first: getSignedUrl(new S3Client({}), new PutObjectCommand({ ... }), { expiresIn: 300 })');
  }
  if (!(command instanceof Command) || command.constructor.service !== 's3') {
    throw new TypeError('getSignedUrl(client, command, options) needs an S3 command second, like new PutObjectCommand({ Bucket, Key })');
  }
  const name = command.constructor.name;
  const method = PRESIGN_METHODS[name];
  if (!method) throw new Error(`The practice account can presign PutObjectCommand, GetObjectCommand, HeadObjectCommand and DeleteObjectCommand, not ${name}`);
  const input = command.input;
  for (const n of ['Bucket', 'Key']) {
    if (input[n] === undefined || input[n] === null || input[n] === '') throw new Error(`No value provided for input HTTP label: ${n}.`);
  }
  const { expiresIn = 900, signableHeaders } = options || {};
  if (signableHeaders !== undefined && typeof signableHeaders?.has !== 'function') throw new TypeError('signableHeaders.has is not a function');
  if (Number(expiresIn) > presigner.WEEK) throw new Error('Signature version 4 presigned URLs must have an expiration date less than one week in the future');

  // The headers the request would carry. Content-Length is signed whenever it
  // is set; Content-Type only when signableHeaders asks for it (the real
  // presigner leaves it out of the signature otherwise).
  const headers = {};
  const signed = [];
  if (method === 'PUT' && input.ContentLength !== undefined) { headers['content-length'] = String(input.ContentLength); signed.push('content-length'); }
  if (method === 'PUT' && input.ContentType !== undefined) {
    headers['content-type'] = String(input.ContentType);
    if (signableHeaders?.has('content-type')) signed.push('content-type');
  }
  // What the SDK moves from headers into the address: metadata, and (since
  // 3.729.0) its default checksum settings unless the client says WHEN_REQUIRED
  const query = {};
  if (method === 'PUT') {
    for (const [k, v] of Object.entries(input.Metadata || {})) query[`x-amz-meta-${k.toLowerCase()}`] = String(v);
    if (client.config.requestChecksumCalculation !== 'WHEN_REQUIRED') Object.assign(query, { 'x-amz-checksum-crc32': 'AAAAAA==', 'x-amz-sdk-checksum-algorithm': 'CRC32' });
  }
  if (method === 'GET' && client.config.responseChecksumValidation !== 'WHEN_REQUIRED') query['x-amz-checksum-mode'] = 'ENABLED';

  const url = presigner.sign({ method, bucket: input.Bucket, key: input.Key, region: client.config.region, headers, signed, query, expiresIn, operation: method === 'HEAD' ? undefined : name.replace(/Command$/, '') }); // the SDK adds no x-id for HeadObject
  (STATE.presigned = STATE.presigned || []).push({ command: name, bucket: input.Bucket, key: input.Key, expiresIn: Number(expiresIn), signedHeaders: ['host', ...signed].sort(), url });
  return url;
};

// The buckets, as the pretend fetch sees them when a request arrives at a presigned URL
export const presignedStore = {
  has: (name) => !(STATE.s3Denied || []).includes(name) && !!buckets()[name],
  denied: (name) => (STATE.s3Denied || []).includes(name), // exists, in someone else's account
  put: (name, key, { size = 0, type, text, bytes, meta } = {}) => {
    const data = bytes instanceof Uint8Array ? bytes : typeof text === 'string' ? encoder.encode(text) : new Uint8Array(size);
    const o = object(data, type || 'binary/octet-stream', meta);
    if (!(bytes instanceof Uint8Array) && typeof text !== 'string') o.sized = true; // a file's bytes aren't kept, only how many
    buckets()[name][key] = o;
    return { etag: o.etag };
  },
  get: (name, key) => {
    const o = buckets()[name]?.[key];
    return o ? { size: o.data.length, type: o.type, text: o.sized ? '' : new TextDecoder().decode(o.data), modified: o.modified.toISOString(), etag: o.etag, meta: { ...o.meta } } : null;
  },
  remove: (name, key) => { delete buckets()[name]?.[key]; },
  list: (name, prefix = '') => Object.keys(buckets()[name] || {}).filter((k) => k.startsWith(prefix)).sort()
    .map((k) => { const o = buckets()[name][k]; return { key: k, size: o.data.length, type: o.type, modified: o.modified.toISOString() }; }),
};

// ---------------------------------------------------------------------------
// SES (v2)
// ---------------------------------------------------------------------------

// In the sandbox, mail goes only to verified identities and to the mailbox simulator
// (success@, bounce@, ooto@, complaint@, suppressionlist@simulator.amazonses.com, with +labels),
// which "you can use even if your account is in the Amazon SES sandbox" (SES Developer Guide,
// "Sending test emails in Amazon SES with the simulator", read 2026-11-30). It is never a sender.
const SIMULATOR = /^(success|bounce|ooto|complaint|suppressionlist)(\+[^@]*)?@simulator\.amazonses\.com$/i;
const recipientOk = (address) => SIMULATOR.test(address) || emailIdentityOk(address);

const emailIdentityOk = (address) => {
  const ses = STATE.ses || {};
  const verified = ses.verified || [];
  const domain = String(address).split('@')[1];
  return verified.includes(address) || verified.includes(domain);
};

const bareAddress = (a) => (String(a).match(/<([^>]+)>/)?.[1] || String(a)).trim();

export const SESv2Client = makeClient('SESv2Client', 'sesv2');
export const SendEmailCommand = makeCommand('SendEmailCommand', 'sesv2', (input) => {
  if (!input.Content) fail('sesv2', 'BadRequestException', 'Content is required');
  if (!input.FromEmailAddress) fail('sesv2', 'BadRequestException', 'Missing FromEmailAddress');
  const to = input.Destination?.ToAddresses || [];
  if (!to.length) fail('sesv2', 'BadRequestException', 'Missing final destination');
  const simple = input.Content.Simple;
  if (simple && !simple.Subject?.Data) fail('sesv2', 'BadRequestException', 'Missing required parameter Subject.Data');
  if (simple && !simple.Body?.Text?.Data && !simple.Body?.Html?.Data) fail('sesv2', 'BadRequestException', 'Missing required parameter Body');
  const from = bareAddress(input.FromEmailAddress);
  const sandbox = (STATE.ses || {}).sandbox !== false;
  const unverified = [from].filter((a) => !emailIdentityOk(a)).concat(sandbox ? to.map(bareAddress).filter((a) => !recipientOk(a)) : []);
  if (unverified.length) {
    fail('sesv2', 'MessageRejected', `Email address is not verified. The following identities failed the check in region ${STATE.region.toUpperCase()}: ${unverified.join(', ')}`);
  }
  const MessageId = `0100019a${requestId().toLowerCase().replace(/-/g, '')}-000000`;
  (STATE.ses = STATE.ses || {}).sent = [...(STATE.ses.sent || []), {
    id: MessageId, from: input.FromEmailAddress, to, replyTo: input.ReplyToAddresses || [],
    subject: simple?.Subject?.Data ?? null, text: simple?.Body?.Text?.Data ?? null, html: simple?.Body?.Html?.Data ?? null,
  }];
  return { MessageId };
});

// ---------------------------------------------------------------------------
// STS, CloudFront, EC2
// ---------------------------------------------------------------------------

export const STSClient = makeClient('STSClient', 'sts');
export const GetCallerIdentityCommand = makeCommand('GetCallerIdentityCommand', 'sts', () => ({
  UserId: 'AIDAEXAMPLEUSERID1234', Account: STATE.account, Arn: `arn:aws:iam::${STATE.account}:user/${STATE.user || 'learner'}`,
}));

export const CloudFrontClient = makeClient('CloudFrontClient', 'cloudfront');
const distribution = (id) => {
  const d = (STATE.cloudfront?.distributions || []).find((x) => x.id === id);
  if (!d) fail('cloudfront', 'NoSuchDistribution', 'The specified distribution does not exist.', 404);
  return d;
};
export const CreateInvalidationCommand = makeCommand('CreateInvalidationCommand', 'cloudfront', (input) => {
  required('cloudfront', 'CreateInvalidationCommand', input, ['DistributionId', 'InvalidationBatch']);
  const d = distribution(input.DistributionId);
  const batch = input.InvalidationBatch;
  const items = batch.Paths?.Items || [];
  if (!batch.CallerReference) fail('cloudfront', 'InvalidArgument', 'CallerReference is required');
  if (batch.Paths?.Quantity !== items.length) fail('cloudfront', 'InconsistentQuantities', 'The value of Quantity and the size of Items don\'t match.');
  if (items.some((p) => !String(p).startsWith('/'))) fail('cloudfront', 'InvalidArgument', 'Your request contains one or more invalid invalidation paths.');
  // A CallerReference already used: the same paths give back that invalidation (no new one is
  // made), other paths are refused (API Reference, InvalidationBatch)
  const earlier = (d.invalidations || []).find((x) => x.InvalidationBatch.CallerReference === batch.CallerReference);
  if (earlier) {
    if (JSON.stringify(earlier.InvalidationBatch.Paths.Items) === JSON.stringify(items)) {
      return { Location: `https://cloudfront.amazonaws.com/2020-05-31/distribution/${d.id}/invalidation/${earlier.Id}`, Invalidation: earlier };
    }
    fail('cloudfront', 'InvalidationBatchAlreadyExists', `An invalidation batch with the CallerReference ${batch.CallerReference} already exists, with other paths.`, 409);
  }
  const Id = `I${requestId().replace(/-/g, '').slice(0, 13)}`;
  const inv = { Id, Status: 'InProgress', CreateTime: new Date(), InvalidationBatch: { Paths: { Quantity: items.length, Items: [...items] }, CallerReference: batch.CallerReference } };
  d.invalidations = [...(d.invalidations || []), inv];
  return { Location: `https://cloudfront.amazonaws.com/2020-05-31/distribution/${d.id}/invalidation/${Id}`, Invalidation: inv };
}, 201);
export const GetInvalidationCommand = makeCommand('GetInvalidationCommand', 'cloudfront', (input) => {
  const inv = (distribution(input.DistributionId).invalidations || []).find((x) => x.Id === input.Id);
  if (!inv) fail('cloudfront', 'NoSuchInvalidation', 'The specified invalidation does not exist.', 404);
  inv.Status = 'Completed';
  return { Invalidation: inv };
});
export const ListDistributionsCommand = makeCommand('ListDistributionsCommand', 'cloudfront', () => {
  const items = (STATE.cloudfront?.distributions || []).map((d) => ({
    Id: d.id, DomainName: d.domain || `d${d.id.toLowerCase().slice(0, 12)}.cloudfront.net`, Status: 'Deployed', Enabled: true,
    Aliases: { Quantity: (d.aliases || []).length, Items: d.aliases || [] }, Comment: d.comment || '',
  }));
  return { DistributionList: { Items: items, Quantity: items.length, IsTruncated: false, MaxItems: 100 } };
});

export const EC2Client = makeClient('EC2Client', 'ec2');
const STATE_CODES = { pending: 0, running: 16, 'shutting-down': 32, terminated: 48, stopping: 64, stopped: 80 };
const instanceView = (i, region) => {
  const v = {
    InstanceId: i.id, InstanceType: i.type || 't3.micro', ImageId: i.image || 'ami-0abcdef1234567890',
    LaunchTime: new Date(i.launched || '2026-01-05T09:00:00Z'), State: { Code: STATE_CODES[i.state || 'running'], Name: i.state || 'running' },
    Placement: { AvailabilityZone: i.az || `${region}a`, Tenancy: 'default' }, PrivateIpAddress: i.privateIp || '10.0.1.10',
    StateTransitionReason: i.stoppedAt ? `User initiated (${new Date(i.stoppedAt).toISOString().replace('T', ' ').slice(0, 19)} GMT)` : '',
  };
  if (i.publicIp && (i.state || 'running') === 'running') v.PublicIpAddress = i.publicIp;
  if (i.tags && Object.keys(i.tags).length) v.Tags = Object.entries(i.tags).map(([Key, Value]) => ({ Key, Value })); // untagged: no Tags key
  return v;
};
export const DescribeInstancesCommand = makeCommand('DescribeInstancesCommand', 'ec2', (input, client) => {
  const region = client.config.region;
  const all = STATE.ec2?.[region]?.instances || [];
  const match = (i) => (input.Filters || []).every((f) => {
    const values = f.Values || [];
    const actual = f.Name === 'instance-state-name' ? i.state || 'running'
      : f.Name === 'instance-type' ? i.type || 't3.micro'
        : f.Name.startsWith('tag:') ? i.tags?.[f.Name.slice(4)]
          : f.Name === 'instance-id' ? i.id
            : fail('ec2', 'InvalidParameterValue', `The filter '${f.Name}' is invalid`);
    return values.some((v) => actual !== undefined && new RegExp(`^${String(v).replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.')}$`).test(actual));
  });
  for (const id of input.InstanceIds || []) if (!all.some((i) => i.id === id)) fail('ec2', 'InvalidInstanceID.NotFound', `The instance ID '${id}' does not exist`);
  const found = all.filter((i) => (!input.InstanceIds || input.InstanceIds.includes(i.id)) && match(i));
  const [chunk, next] = pageOf(found, input.NextToken, input.MaxResults || found.length || 1);
  const out = { Reservations: chunk.map((i) => ({ ReservationId: `r-0${i.id.slice(3, 19)}`, OwnerId: STATE.account, Groups: [], Instances: [instanceView(i, region)] })) };
  if (next) out.NextToken = next;
  return out;
});
export const paginateDescribeInstances = paginator(EC2Client, DescribeInstancesCommand, 'NextToken', 'NextToken', 'MaxResults');

// ---------------------------------------------------------------------------
// Amazon SQS: standard queues, as in the Python course's practice_aws.py.
// The visibility timeout, receive counts and the move to a dead-letter queue
// run on a practice clock (the real clock plus STATE.sqsClock seconds), so a
// message can be seen to come back without anyone waiting 30 seconds.
//
// Scenario (aws.sqs, every key but the name optional):
//   { 'study-events': { visibilityTimeout: 30, maxMessageSize: 1048576, region,
//       redrive: { dlq: 'study-events-dlq', maxReceiveCount: 5 },
//       messages: ['a body', { body, receives }],
//       sendFaults: [{ match: 'text in the body', times: 1, code, message, senderFault }] } }
// sendFaults make entries of SendMessageBatch fail one by one, reported in Failed.
//
// On purpose: a receive returns the oldest visible messages first, every time,
// and nothing is delivered twice by itself; FIFO queues, message attributes and
// delays are refused with a "(practice account)" error. Limits and defaults are
// the API Reference's (CreateQueue, SendMessageBatch, ReceiveMessage, read
// 2026-11-30): bodies of 1 byte to 1 MiB (older material says 256 KiB), at
// most 10 entries per batch and 1 MiB in all.
// ---------------------------------------------------------------------------

const md5hex = (text) => {
  const bytes = encoder.encode(text);
  const words = new Uint32Array((((bytes.length + 8) >> 6) + 1) * 16);
  bytes.forEach((b, i) => { words[i >> 2] |= b << ((i % 4) * 8); });
  words[bytes.length >> 2] |= 0x80 << ((bytes.length % 4) * 8);
  words[words.length - 2] = bytes.length * 8;
  const S = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
  const K = Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) >>> 0);
  let [a0, b0, c0, d0] = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476];
  for (let chunk = 0; chunk < words.length; chunk += 16) {
    let [a, b, c, d] = [a0, b0, c0, d0];
    for (let i = 0; i < 64; i++) {
      let f;
      let g;
      if (i < 16) { f = (b & c) | (~b & d); g = i; } else if (i < 32) { f = (d & b) | (~d & c); g = (5 * i + 1) % 16; } else if (i < 48) { f = b ^ c ^ d; g = (3 * i + 5) % 16; } else { f = c ^ (b | ~d); g = (7 * i) % 16; }
      const sum = (a + f + K[i] + words[chunk + g]) >>> 0;
      const shift = S[(i >> 4) * 4 + (i % 4)];
      [a, d, c] = [d, c, b];
      b = (b + ((sum << shift) | (sum >>> (32 - shift)))) >>> 0;
    }
    [a0, b0, c0, d0] = [(a0 + a) >>> 0, (b0 + b) >>> 0, (c0 + c) >>> 0, (d0 + d) >>> 0];
  }
  return [a0, b0, c0, d0].map((n) => [0, 8, 16, 24].map((s) => ((n >>> s) & 0xff).toString(16).padStart(2, '0')).join('')).join('');
};

export class SQSServiceException extends ServiceException {}
const sqsModeled = (name) => ({ [name]: class extends SQSServiceException {} })[name];
export const QueueDoesNotExist = sqsModeled('QueueDoesNotExist');
export const TooManyEntriesInBatchRequest = sqsModeled('TooManyEntriesInBatchRequest');
export const EmptyBatchRequest = sqsModeled('EmptyBatchRequest');
export const BatchEntryIdsNotDistinct = sqsModeled('BatchEntryIdsNotDistinct');
export const InvalidBatchEntryId = sqsModeled('InvalidBatchEntryId');
export const BatchRequestTooLong = sqsModeled('BatchRequestTooLong');
export const ReceiptHandleIsInvalid = sqsModeled('ReceiptHandleIsInvalid');
export const InvalidMessageContents = sqsModeled('InvalidMessageContents');
export const InvalidAttributeName = sqsModeled('InvalidAttributeName');
const SQS_MODELED = {
  QueueDoesNotExist, TooManyEntriesInBatchRequest, EmptyBatchRequest, BatchEntryIdsNotDistinct, InvalidBatchEntryId,
  BatchRequestTooLong, ReceiptHandleIsInvalid, InvalidMessageContents, InvalidAttributeName,
};
// Texts are the API Reference's descriptions of each error (the service's own wording was not checked)
const SQS_TEXT = {
  QueueDoesNotExist: 'The specified queue does not exist.',
  TooManyEntriesInBatchRequest: 'The batch request contains more entries than permissible.',
  EmptyBatchRequest: 'The batch request doesn\'t contain any entries.',
  BatchEntryIdsNotDistinct: 'Two or more batch entries in the request have the same Id.',
  InvalidBatchEntryId: 'The Id of a batch entry in a batch request doesn\'t abide by the specification.',
  BatchRequestTooLong: 'The length of all the messages put together is more than the limit.',
  ReceiptHandleIsInvalid: 'The specified receipt handle isn\'t valid.',
  InvalidMessageContents: 'The message contains characters outside the allowed set.',
  InvalidAttributeName: 'The specified attribute doesn\'t exist.',
};
const sqsFail = (name, message) => {
  const Cls = SQS_MODELED[name] || SQSServiceException;
  throw new Cls({ name, message: message || SQS_TEXT[name] || name, status: 400, fault: 'client', service: 'sqs' });
};
// MissingParameter: the API Reference's Common Errors ("A required parameter for the specified action is not supplied.")
const sqsRequired = (input, names) => {
  for (const n of names) if (input[n] === undefined || input[n] === null) fail('sqs', 'MissingParameter', `A required parameter for the specified action is not supplied: ${n}.`);
};
// A practice limit, not the service's: says so, so nobody takes it for AWS's answer
const sqsPractice = (message) => { throw new Error(`(practice account) ${message}`); };

const SQS_DEFAULTS = { VisibilityTimeout: '30', MaximumMessageSize: '1048576', MessageRetentionPeriod: '345600', DelaySeconds: '0', ReceiveMessageWaitTimeSeconds: '0' };
const SQS_MESSAGE_ATTRIBUTES = ['All', 'SenderId', 'SentTimestamp', 'ApproximateReceiveCount', 'ApproximateFirstReceiveTimestamp', 'SequenceNumber',
  'MessageDeduplicationId', 'MessageGroupId', 'AWSTraceHeader', 'DeadLetterQueueSourceArn'];
const SQS_QUEUE_ATTRIBUTES = ['All', 'Policy', 'VisibilityTimeout', 'MaximumMessageSize', 'MessageRetentionPeriod', 'ApproximateNumberOfMessages',
  'ApproximateNumberOfMessagesNotVisible', 'CreatedTimestamp', 'LastModifiedTimestamp', 'QueueArn', 'ApproximateNumberOfMessagesDelayed',
  'DelaySeconds', 'ReceiveMessageWaitTimeSeconds', 'RedrivePolicy', 'FifoQueue', 'ContentBasedDeduplication', 'KmsMasterKeyId',
  'KmsDataKeyReusePeriodSeconds', 'DeduplicationScope', 'FifoThroughputLimit', 'RedriveAllowPolicy', 'SqsManagedSseEnabled'];
const SQS_BAD_CHARACTERS = /[^\t\n\r -퟿-�\u{10000}-\u{10FFFF}]/u;
const SQS_ENTRY_ID = /^[A-Za-z0-9_-]{1,80}$/;
const SQS_FIFO = 'has standard queues only. FIFO queues (MessageGroupId, MessageDeduplicationId, a name ending in .fifo) are for the real Amazon SQS.';

const sqsNow = () => Date.now() / 1000 + (STATE.sqsClock || 0);
const queues = () => STATE.sqs || (STATE.sqs = {});
export const sqsUrl = (name, region = STATE.region) => `https://sqs.${region}.amazonaws.com/${STATE.account}/${name}`;
const sqsArn = (name, region = STATE.region) => `arn:aws:sqs:${region}:${STATE.account}:${name}`;
const sqsByArn = (arn) => Object.values(queues()).find((q) => sqsArn(q.name, q.region) === arn) || null;
const sqsRedrive = (q) => {
  if (!q.attrs.RedrivePolicy) return [null, null];
  const p = JSON.parse(q.attrs.RedrivePolicy);
  return [sqsByArn(p.deadLetterTargetArn), Number(p.maxReceiveCount ?? 10)];
};

// The queue a QueueUrl names: the whole URL, of a queue in the client's Region
const queueOf = (client, url) => {
  const name = String(url).replace(/\/+$/, '').split('/').pop();
  const q = queues()[name];
  if (!q || q.region !== client.config.region || String(url).replace(/\/+$/, '') !== sqsUrl(name, q.region)) sqsFail('QueueDoesNotExist');
  return q;
};

const sqsBody = (q, body) => {
  if (typeof body !== 'string') {
    sqsPractice(`MessageBody must be text, and this one is ${body === null ? 'null' : Array.isArray(body) ? 'a list' : `${/^[aeiou]/.test(typeof body) ? 'an' : 'a'} ${typeof body}`}. Turn the value into JSON first: MessageBody: JSON.stringify(event).`);
  }
  if (SQS_BAD_CHARACTERS.test(body)) sqsFail('InvalidMessageContents');
  const size = encoder.encode(body).length;
  if (size < 1) fail('sqs', 'InvalidParameterValue', 'The minimum message size is 1 byte (1 character).');
  if (size > Number(q.attrs.MaximumMessageSize)) fail('sqs', 'InvalidParameterValue', `One or more parameters are invalid. Reason: Message must be shorter than ${q.attrs.MaximumMessageSize} bytes.`);
  return size;
};

const refuseExtras = (what, input) => {
  if (input.MessageGroupId !== undefined || input.MessageDeduplicationId !== undefined) sqsPractice(`The practice account ${SQS_FIFO}`);
  if (input.MessageAttributes || input.MessageSystemAttributes) sqsPractice(`The practice queue carries message bodies only: ${what} without MessageAttributes. Put what the consumer needs in the body, as JSON.`);
  if (input.DelaySeconds) sqsPractice(`The practice queue doesn't delay messages: ${what} without DelaySeconds.`);
};

const sqsPut = (q, body, { receives = 0, source = null } = {}) => {
  const now = sqsNow();
  const m = { id: globalThis.crypto.randomUUID(), body, sent: now, visibleAt: now, receives, firstReceived: receives ? now : null, handle: null, source };
  q.messages.push(m);
  q.stats.sent += 1;
  return m;
};

const sqsBatch = (entries) => {
  if (!Array.isArray(entries) || !entries.length) sqsFail('EmptyBatchRequest');
  if (entries.length > 10) sqsFail('TooManyEntriesInBatchRequest', `Maximum number of entries per request are 10. You have sent ${entries.length}.`);
  const ids = entries.map((e) => e?.Id);
  if (ids.some((i) => typeof i !== 'string' || !SQS_ENTRY_ID.test(i))) sqsFail('InvalidBatchEntryId', 'A batch entry id can only contain alphanumeric characters, hyphens and underscores. It can be at most 80 letters long.');
  if (new Set(ids).size !== ids.length) sqsFail('BatchEntryIdsNotDistinct', `Id ${ids.find((i, n) => ids.indexOf(i) !== n)} repeated.`);
};

const sendFault = (q, body) => {
  for (const f of q.sendFaults) {
    if (!body.includes(f.match || '') || (f.seen || 0) >= (f.times ?? 1)) continue;
    f.seen = (f.seen || 0) + 1;
    return f;
  }
  return null;
};

// Receive up to `limit` visible messages, oldest first. A message received
// maxReceiveCount times already goes to the dead-letter queue instead.
const sqsTake = (q, limit, visibility) => {
  const now = sqsNow();
  const [dlq, maxReceives] = sqsRedrive(q);
  const out = [];
  const moved = [];
  for (const m of [...q.messages]) {
    if (m.visibleAt > now) continue;
    if (dlq && m.receives >= maxReceives) {
      q.messages.splice(q.messages.indexOf(m), 1);
      Object.assign(m, { visibleAt: now, handle: null, source: m.source || sqsArn(q.name, q.region) });
      dlq.messages.push(m);
      q.stats.deadLettered += 1;
      moved.push(m);
    } else if (out.length < limit) {
      Object.assign(m, { receives: m.receives + 1, firstReceived: m.firstReceived ?? now, visibleAt: now + visibility });
      m.handle = `AQEB${globalThis.crypto.randomUUID().replace(/-/g, '')}${globalThis.crypto.randomUUID().replace(/-/g, '')}`;
      q.handles[m.handle] = m.id;
      out.push(m);
    }
  }
  q.stats.received += out.length;
  if (!out.length) q.stats.emptyReceives += 1;
  return [out, moved];
};

const sqsView = (m, wanted) => {
  const view = { MessageId: m.id, ReceiptHandle: m.handle, MD5OfBody: md5hex(m.body), Body: m.body };
  if (wanted.length) {
    const known = {
      SenderId: 'AIDAEXAMPLEUSERID1234', SentTimestamp: String(Math.floor(m.sent * 1000)), ApproximateReceiveCount: String(m.receives),
      ApproximateFirstReceiveTimestamp: String(Math.floor((m.firstReceived ?? m.sent) * 1000)),
      ...(m.source ? { DeadLetterQueueSourceArn: m.source } : {}),
    };
    view.Attributes = wanted.includes('All') ? known : Object.fromEntries(Object.entries(known).filter(([k]) => wanted.includes(k)));
  }
  return view;
};

const sqsDelete = (q, handle) => {
  if (!(handle in q.handles)) {
    const elsewhere = Object.values(queues()).some((o) => handle in o.handles);
    sqsFail('ReceiptHandleIsInvalid', elsewhere ? `The receipt handle "${handle}" is not valid for this queue.` : `The input receipt handle "${handle}" is not a valid receipt handle.`);
  }
  const m = q.messages.find((x) => x.handle === handle);
  if (m) { // (a handle from an earlier receive of a message received again since: succeeds, changes nothing)
    q.messages.splice(q.messages.indexOf(m), 1);
    q.stats.deleted += 1;
  }
};

export const SQSClient = makeClient('SQSClient', 'sqs');
export const GetQueueUrlCommand = makeCommand('GetQueueUrlCommand', 'sqs', (input, client) => {
  sqsRequired(input, ['QueueName']);
  const q = queues()[input.QueueName];
  if (!q || q.region !== client.config.region) sqsFail('QueueDoesNotExist');
  return { QueueUrl: sqsUrl(q.name, q.region) };
});
export const SendMessageCommand = makeCommand('SendMessageCommand', 'sqs', (input, client) => {
  sqsRequired(input, ['QueueUrl', 'MessageBody']);
  const q = queueOf(client, input.QueueUrl);
  refuseExtras('send the message', input);
  sqsBody(q, input.MessageBody);
  const m = sqsPut(q, input.MessageBody);
  return { MD5OfMessageBody: md5hex(m.body), MessageId: m.id };
});
export const SendMessageBatchCommand = makeCommand('SendMessageBatchCommand', 'sqs', (input, client) => {
  sqsRequired(input, ['QueueUrl', 'Entries']);
  const q = queueOf(client, input.QueueUrl);
  sqsBatch(input.Entries);
  for (const e of input.Entries) refuseExtras('send each entry', e);
  const total = input.Entries.reduce((sum, e) => sum + sqsBody(q, e.MessageBody), 0);
  if (total > 1048576) sqsFail('BatchRequestTooLong', `Batch requests cannot be longer than 1048576 bytes. You have sent ${total} bytes.`);
  const Successful = [];
  const Failed = [];
  for (const e of input.Entries) {
    const f = sendFault(q, e.MessageBody);
    if (f) { // this entry only: the call still succeeds, which is why callers must read Failed
      Failed.push({ Id: e.Id, SenderFault: !!f.senderFault, Code: f.code || 'InternalError', Message: f.message || 'The entry could not be sent.' });
      continue;
    }
    const m = sqsPut(q, e.MessageBody);
    Successful.push({ Id: e.Id, MessageId: m.id, MD5OfMessageBody: md5hex(m.body) });
  }
  return { Successful, Failed };
});
export const ReceiveMessageCommand = makeCommand('ReceiveMessageCommand', 'sqs', (input, client) => {
  sqsRequired(input, ['QueueUrl']);
  const q = queueOf(client, input.QueueUrl);
  if (input.ReceiveRequestAttemptId !== undefined) sqsPractice(`The practice account ${SQS_FIFO}`);
  const wanted = [...(input.AttributeNames || []), ...(input.MessageSystemAttributeNames || [])];
  if (wanted.some((n) => !SQS_MESSAGE_ATTRIBUTES.includes(n) && !SQS_QUEUE_ATTRIBUTES.includes(n))) sqsFail('InvalidAttributeName');
  const limit = input.MaxNumberOfMessages ?? 1;
  if (!(limit >= 1 && limit <= 10)) fail('sqs', 'InvalidParameterValue', `Value ${limit} for parameter MaxNumberOfMessages is invalid. Reason: Must be between 1 and 10, if provided.`);
  const wait = input.WaitTimeSeconds ?? Number(q.attrs.ReceiveMessageWaitTimeSeconds);
  if (!(wait >= 0 && wait <= 20)) fail('sqs', 'InvalidParameterValue', `Value ${wait} for parameter WaitTimeSeconds is invalid. Reason: Must be >= 0 and <= 20, if provided.`);
  const visibility = input.VisibilityTimeout ?? Number(q.attrs.VisibilityTimeout);
  if (!(visibility >= 0 && visibility <= 43200)) fail('sqs', 'InvalidParameterValue', `Value ${visibility} for parameter VisibilityTimeout is invalid. Reason: Must be >= 0 and <= 43200, if provided.`);
  const [messages] = sqsTake(q, limit, visibility);
  return messages.length ? { Messages: messages.map((m) => sqsView(m, wanted)) } : {}; // nothing to receive: no Messages key at all
});
export const DeleteMessageCommand = makeCommand('DeleteMessageCommand', 'sqs', (input, client) => {
  sqsRequired(input, ['QueueUrl', 'ReceiptHandle']);
  sqsDelete(queueOf(client, input.QueueUrl), input.ReceiptHandle);
  return {};
});
export const DeleteMessageBatchCommand = makeCommand('DeleteMessageBatchCommand', 'sqs', (input, client) => {
  sqsRequired(input, ['QueueUrl', 'Entries']);
  const q = queueOf(client, input.QueueUrl);
  sqsBatch(input.Entries);
  const Successful = [];
  const Failed = [];
  for (const e of input.Entries) {
    try {
      sqsDelete(q, e.ReceiptHandle);
      Successful.push({ Id: e.Id });
    } catch (err) { // one bad handle fails its own entry, not the call
      Failed.push({ Id: e.Id, SenderFault: true, Code: err.name, Message: err.message });
    }
  }
  return { Successful, Failed };
});
export const GetQueueAttributesCommand = makeCommand('GetQueueAttributesCommand', 'sqs', (input, client) => {
  sqsRequired(input, ['QueueUrl']);
  const q = queueOf(client, input.QueueUrl);
  const names = input.AttributeNames || [];
  if (names.some((n) => !SQS_QUEUE_ATTRIBUTES.includes(n))) sqsFail('InvalidAttributeName');
  if (!names.length) return {};
  const now = sqsNow();
  const visible = q.messages.filter((m) => m.visibleAt <= now).length;
  const all = {
    QueueArn: sqsArn(q.name, q.region), ApproximateNumberOfMessages: String(visible), ApproximateNumberOfMessagesNotVisible: String(q.messages.length - visible),
    ApproximateNumberOfMessagesDelayed: '0', CreatedTimestamp: String(Math.floor(q.created)), LastModifiedTimestamp: String(Math.floor(q.created)),
    ...q.attrs, SqsManagedSseEnabled: 'true',
  };
  return { Attributes: names.includes('All') ? all : Object.fromEntries(names.filter((n) => n in all).map((n) => [n, all[n]])) };
});

// --- Lambda's event source mapping for a queue -----------------------------
// For the runner's invoke option and the checks: what Lambda does between the
// queue and the function. sqsBegin() receives a batch and builds the event,
// sqsFinish() deletes what succeeded. With ReportBatchItemFailures, only the
// messages the handler lists in batchItemFailures stay on the queue. The rules
// for a response are the Lambda Developer Guide's ("Handling errors for an SQS
// event source in Lambda", read 2026-11-30).

export const sqsEvent = (queue, messages) => {
  const q = queues()[queue];
  const region = q?.region || STATE.region;
  return {
    Records: messages.map((m) => ({
      messageId: m.id, receiptHandle: m.handle || `AQEB${m.id.replace(/-/g, '')}`, body: m.body,
      attributes: {
        ApproximateReceiveCount: String(m.receives || 1), SentTimestamp: String(Math.floor((m.sent ?? sqsNow()) * 1000)), SenderId: 'AIDAEXAMPLEUSERID1234',
        ApproximateFirstReceiveTimestamp: String(Math.floor((m.firstReceived ?? m.sent ?? sqsNow()) * 1000)),
      },
      messageAttributes: {}, md5OfBody: md5hex(m.body), eventSource: 'aws:sqs', eventSourceARN: sqsArn(queue, region), awsRegion: region,
    })),
  };
};

/** A sample event from bodies, as Lambda would send it (no queue needed): for tests and the console. */
export const sampleSqsEvent = (bodies, queue = 'practice-queue') => sqsEvent(queue, bodies.map((body) => {
  const now = sqsNow();
  return { id: globalThis.crypto.randomUUID(), body: typeof body === 'string' ? body : JSON.stringify(body), sent: now, firstReceived: now, receives: 1 };
}));

export const sqsBegin = (queue, batchSize = 10) => {
  const q = queues()[queue];
  if (!q) throw new Error(`(practice account) There is no queue named ${queue}.`);
  let waited = 0;
  const deadLettered = [];
  let messages = [];
  for (let i = 0; i < 50; i += 1) {
    const [got, moved] = sqsTake(q, batchSize, Number(q.attrs.VisibilityTimeout));
    deadLettered.push(...moved.map((m) => m.id));
    messages = got;
    if (messages.length || !q.messages.length) break;
    // Every message left is in flight: the practice clock runs on until the first one is visible again
    const pause = Math.min(...q.messages.map((m) => m.visibleAt)) - sqsNow() + 0.5;
    waited += Math.max(0, pause);
    STATE.sqsClock = (STATE.sqsClock || 0) + Math.max(0, pause);
  }
  return { queue, event: messages.length ? sqsEvent(queue, messages) : null, messages, waited: Math.round(waited), deadLettered };
};

export const sqsFinish = (batch, response, error, reportBatchItemFailures = false) => {
  const q = queues()[batch.queue];
  const ids = batch.messages.map((m) => m.id);
  let failed = [];
  let outcome = 'success';
  let why = null;
  if (error) {
    failed = ids; outcome = 'failure'; why = 'the function threw an error';
  } else if (reportBatchItemFailures && response !== null && response !== undefined) {
    const items = response && typeof response === 'object' && !Array.isArray(response) ? response.batchItemFailures : false;
    if (items === false || !(items === null || items === undefined || Array.isArray(items))) {
      failed = ids; outcome = 'invalid'; why = 'the response is not an object with a "batchItemFailures" list';
    } else {
      for (const item of items || []) {
        const id = item && typeof item === 'object' ? item.itemIdentifier : undefined;
        if (typeof id !== 'string' || !id || !ids.includes(id)) {
          failed = ids; outcome = 'invalid';
          why = !item || typeof item !== 'object' || !('itemIdentifier' in item) ? 'an entry of batchItemFailures has no "itemIdentifier" key'
            : 'an itemIdentifier is empty or is not the messageId of a record in this batch';
          break;
        }
        failed.push(id);
      }
      if (outcome !== 'invalid') outcome = failed.length ? 'partial' : 'success';
    }
  }
  const deleted = ids.filter((i) => !failed.includes(i));
  for (const m of batch.messages) {
    if (deleted.includes(m.id) && q.messages.includes(m)) {
      q.messages.splice(q.messages.indexOf(m), 1);
      q.stats.deleted += 1;
    }
  }
  return { outcome, deleted, returned: ids.filter((i) => failed.includes(i)), why };
};

const sqsSeed = (spec = {}) => {
  const out = {};
  const region = STATE.region;
  for (const [name, s] of Object.entries(spec)) {
    const q = s || {};
    out[name] = {
      name, region: q.region || region, created: Date.now() / 1000, handles: {}, messages: [], sendFaults: (q.sendFaults || []).map((f) => ({ ...f })),
      attrs: {
        ...SQS_DEFAULTS,
        ...(q.visibilityTimeout !== undefined ? { VisibilityTimeout: String(q.visibilityTimeout) } : {}),
        ...(q.maxMessageSize !== undefined ? { MaximumMessageSize: String(q.maxMessageSize) } : {}),
        ...(q.retention !== undefined ? { MessageRetentionPeriod: String(q.retention) } : {}),
      },
      stats: { sent: 0, received: 0, deleted: 0, deadLettered: 0, emptyReceives: 0 },
    };
  }
  STATE.sqs = out;
  for (const [name, s] of Object.entries(spec)) {
    const q = out[name];
    if (s?.redrive) {
      const dlq = out[s.redrive.dlq];
      if (!dlq) throw new Error(`scenario.aws.sqs.${name}: the dead-letter queue ${s.redrive.dlq} isn't in the scenario`);
      q.attrs.RedrivePolicy = JSON.stringify({ deadLetterTargetArn: sqsArn(dlq.name, dlq.region), maxReceiveCount: s.redrive.maxReceiveCount ?? 10 });
    }
    for (const m of s?.messages || []) {
      const spec2 = typeof m === 'string' ? { body: m } : m;
      sqsPut(q, typeof spec2.body === 'string' ? spec2.body : JSON.stringify(spec2.body), { receives: spec2.receives || 0 });
    }
    q.stats.sent = 0; // the scenario's messages were there before; "sent" counts the learner's
  }
};

const sqsSnapshot = () => {
  const now = sqsNow();
  return Object.fromEntries(Object.values(queues()).map((q) => {
    const [dlq, maxReceives] = sqsRedrive(q);
    const visible = q.messages.filter((m) => m.visibleAt <= now).length;
    return [q.name, {
      url: sqsUrl(q.name, q.region), arn: sqsArn(q.name, q.region), attributes: { ...q.attrs },
      messages: q.messages.slice(-300).map((m) => ({ id: m.id, body: m.body.slice(0, 4000), receives: m.receives, visible: m.visibleAt <= now })),
      visible, inflight: q.messages.length - visible, dlq: dlq ? dlq.name : null, maxReceiveCount: maxReceives, ...q.stats,
    }];
  }));
};

// ---------------------------------------------------------------------------
// Scenario in, snapshot out
// ---------------------------------------------------------------------------

export const reset = (scenario = {}) => {
  const s = JSON.parse(JSON.stringify(scenario || {}));
  for (const k of Object.keys(STATE)) delete STATE[k];
  Object.assign(STATE, { account: s.account || '111122223333', region: s.region || 'us-east-1', user: s.user || 'learner', calls: [] });
  STATE.dynamodb = Object.fromEntries(Object.entries(s.dynamodb || {}).map(([name, t]) => [name, { key: t.key, types: t.types || {}, indexes: t.indexes || {}, items: t.items || [] }]));
  STATE.s3 = Object.fromEntries(Object.entries(s.s3 || {}).map(([b, objects]) => [b, Object.fromEntries(Object.entries(objects).map(([k, v]) => {
    const o = typeof v === 'string' ? { body: v } : v;
    // { size } makes an object of that many bytes without spelling out its contents
    const data = o.size !== undefined ? new Uint8Array(o.size) : encoder.encode(o.body || '');
    const made = object(data, o.contentType || 'text/plain', o.metadata, o.modified ? new Date(o.modified) : new Date(), o.cacheControl);
    if (o.size !== undefined) made.sized = true;
    return [k, made];
  }))]));
  STATE.s3Denied = s.s3Denied || [];
  STATE.ses = { sandbox: s.ses?.sandbox !== false, verified: s.ses?.verified || [], sent: [] };
  STATE.cloudfront = { distributions: (s.cloudfront?.distributions || []).map((d) => (typeof d === 'string' ? { id: d } : { ...d })) };
  STATE.ec2 = s.ec2 || {};
  STATE.sqsClock = 0;
  sqsSeed(s.sqs || {});
};

const plain = (v) => {
  if (v instanceof Set) return [...v];
  if (v instanceof Date) return v.toISOString();
  if (v instanceof Uint8Array) return new TextDecoder().decode(v);
  if (Array.isArray(v)) return v.map(plain);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, plain(x)]));
  return v;
};

export const snapshot = () => ({
  account: STATE.account,
  dynamodb: Object.fromEntries(Object.entries(STATE.dynamodb || {}).map(([name, t]) => [name, plain(t.items)])),
  s3: Object.fromEntries(Object.entries(STATE.s3 || {}).map(([b, objects]) => [b, Object.fromEntries(Object.entries(objects).map(([k, o]) => [k, {
    size: o.data.length, contentType: o.type, ...(o.cacheControl !== undefined ? { cacheControl: o.cacheControl } : {}), metadata: { ...o.meta }, ...(o.data.length <= 20000 && !o.sized ? { text: new TextDecoder().decode(o.data) } : {}),
  }]))])),
  ses: { sent: plain(STATE.ses?.sent || []) },
  cloudfront: Object.fromEntries((STATE.cloudfront?.distributions || []).map((d) => [d.id, { invalidations: plain(d.invalidations || []) }])),
  presigned: plain(STATE.presigned || []),
  sqs: sqsSnapshot(),
  calls: plain(STATE.calls.slice(-400)),
  callCount: STATE.calls.length,
});

export const state = STATE;

// The whole account, to judge a run on a fresh copy and put the learner's back
// afterwards (the calls log stays as it is).
export const checkpoint = () => structuredClone(Object.fromEntries(Object.entries(STATE).filter(([k]) => k !== 'calls')));
export const restore = (saved) => {
  const { calls } = STATE;
  for (const k of Object.keys(STATE)) delete STATE[k];
  Object.assign(STATE, structuredClone(saved), { calls });
};
