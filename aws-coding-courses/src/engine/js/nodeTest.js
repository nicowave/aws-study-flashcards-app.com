// node:test and node:assert for the practice runner, behaving like Node.js 24
// (nodejs24.x, the Lambda runtime the lessons deploy to): test / it /
// describe, the four hooks, mock.fn and mock.method, and the assertions most
// tests use. Results print like `node --test` does in a terminal (the "spec"
// reporter). Anything this subset lacks says so by name instead of failing in
// a confusing way.
//
// The messages and the printed shape were copied from Node.js 22.23. Read
// against the Node.js 23 and 24 changelogs on 2026-11-30 (nodejs.org/en/blog/
// release/v24.0.0 and doc/changelogs/CHANGELOG_V23.md / _V24.md): the assert
// message and diff changes of 23.x (Myers diff, partial comparisons) were
// backported to 22.x before 22.23, spec was already the reporter printed here,
// and 24's "subtests are awaited automatically" concerns t.test, which isn't
// included. Two 24.x-only fixes touch what this subset does: #61587 (loose
// deepEqual of arrays holding undefined and null) and #62282 (a suite error
// sets a non-zero exit code). As far as their titles show, this subset already
// behaves the 24 way on both: loose deepEqual treats undefined and null alike
// in arrays too, and a describe that throws fails the run. The messages stay
// as copied from 22.23. Not re-measured on a real Node.js 24: if a message
// turns out to differ, Node.js 24 is right.
//
// Known differences from Node.js 24 (left as they are; each is rare in a lesson):
//  - Language features and globals new in Node.js 24 (URLPattern,
//    RegExp.escape, Error.isError, Float16Array, `using` declarations) work
//    only where the learner's browser has them; Node.js 24 always does.
//  - A promise that rejects unhandled while its test is still running fails
//    that test in Node; here it goes unnoticed. After the test has ended, only
//    a late assert.rejects / assert.doesNotReject is noticed (Node's warning
//    line, exit code 1); a late plain assertion inside .then() is not.
//  - A test that never settles is cancelled by Node when the file ends; here
//    it runs into the practice runner's 10-second limit (give it a timeout).
//  - Loose deepEqual (plain node:assert) doesn't compare boxed primitives
//    (new Number(1)) the way Node does.
//  - A failing after() hook prints one line and counts as one failure; Node
//    reports it on the suite and its exit code rules differ.
//  - Output: no "^" pointer under differing strings, no { generatedMessage, … }
//    block after a stack, assert.ok shows the value instead of the source
//    text, frames show the learner's files only, and browsers round the times.
//  - Not included, and saying so by name: subtests (t.test), only, plan,
//    concurrency, mock.timers / module / getter / setter / property,
//    snapshots, coverage, assert.CallTracker and the newer assertions.
//
// One instance per JavaScript realm (see the end of the file): the modules a
// learner imports are small re-exports of it, and module URLs outlive a run.
import { inspect } from './inspect';

const show = (v) => inspect(v, 1); // strings in quotes

// (mock.timers.enable() explains too: any property of the answer is the answer)
// (a plain function, so `new assert.CallTracker()` explains as well)
const missing = (what, has) => new Proxy(function () { // eslint-disable-line prefer-arrow-callback, func-names
  throw new Error(`The practice runner's ${what} isn't included. It has: ${has}.`);
}, { get: (t, k, receiver) => (typeof k === 'string' && !['then', 'toJSON'].includes(k) ? receiver : undefined) });

// Unknown names answer with a function that explains, instead of "x is not a function"
const explain = (target, label, has) => new Proxy(target, {
  get(t, k, receiver) {
    if (typeof k !== 'string' || k in t || !/^[a-z]/i.test(k) || ['then', 'toJSON', 'inspect', 'constructor', 'prototype', 'name', 'length', 'caller', 'arguments'].includes(k)) return Reflect.get(t, k, receiver);
    return missing(`${label}.${k}()`, has);
  },
});

// ---------------------------------------------------------------------------
// node:assert
// ---------------------------------------------------------------------------

export class AssertionError extends Error {
  constructor({ message, actual, expected, operator, generated = true }) {
    super(message);
    this.name = 'AssertionError';
    this.code = 'ERR_ASSERTION';
    this.actual = actual;
    this.expected = expected;
    this.operator = operator;
    this.generatedMessage = generated;
  }
}

const invalid = (code, message) => Object.assign(new TypeError(message), { code });
const received = (v) => (v === null || v === undefined ? `Received ${v}` : typeof v === 'function' ? `Received function ${v.name}` : typeof v === 'object' ? `Received an instance of ${v.constructor?.name || 'Object'}` : `Received type ${typeof v} (${show(v)})`);

const isObject = (v) => v !== null && typeof v === 'object';
const tagOf = (v) => Object.prototype.toString.call(v);

// Deep equality as assert.deepStrictEqual (strict) or the old assert.deepEqual (loose) sees it
const deepEqual = (a, b, strict, seen = []) => {
  if (strict ? Object.is(a, b) : (a == b || (a !== a && b !== b))) return true; // eslint-disable-line eqeqeq, no-self-compare
  if (!isObject(a) || !isObject(b)) return false;
  if (tagOf(a) !== tagOf(b)) return false;
  if (strict && Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) return false;
  if (seen.some(([x, y]) => x === a && y === b)) return true;
  seen = [...seen, [a, b]];
  if (a instanceof Date) return a.getTime() === b.getTime();
  if (a instanceof WeakMap || a instanceof WeakSet) return false; // nothing to compare but the reference
  if (typeof URL === 'function' && a instanceof URL && b instanceof URL && a.href !== b.href) return false;
  for (const Boxed of [Number, String, Boolean]) {
    if (a instanceof Boxed !== b instanceof Boxed) return false;
    if (a instanceof Boxed && !(strict ? Object.is(a.valueOf(), b.valueOf()) : a.valueOf() == b.valueOf())) return false; // eslint-disable-line eqeqeq
  }
  if (a instanceof RegExp) return a.source === b.source && a.flags === b.flags && a.lastIndex === b.lastIndex;
  if (a instanceof Error && (a.name !== b.name || a.message !== b.message)) return false;
  if (a instanceof Map) {
    if (a.size !== b.size) return false;
    const rest = [...b];
    for (const [k, v] of a) {
      // the same key first; then (object keys, or loose 1 and '1') a key that is deep-equal
      let i = rest.findIndex(([k2]) => Object.is(k, k2) || k === k2);
      if (i < 0 || !deepEqual(v, rest[i][1], strict, seen)) i = rest.findIndex(([k2, v2]) => (isObject(k) || !strict) && deepEqual(k, k2, strict, seen) && deepEqual(v, v2, strict, seen));
      if (i < 0) return false;
      rest.splice(i, 1);
    }
    return true;
  }
  if (a instanceof Set) {
    if (a.size !== b.size) return false;
    const rest = [...b];
    for (const v of a) {
      const i = rest.findIndex((w) => deepEqual(v, w, strict, seen));
      if (i < 0) return false;
      rest.splice(i, 1);
    }
    return true;
  }
  if (Array.isArray(a) && a.length !== b.length) return false;
  const ka = Object.keys(a);
  const kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  if (strict) { // symbol keys count too
    const own = (o) => Object.getOwnPropertySymbols(o).filter((k) => Object.prototype.propertyIsEnumerable.call(o, k));
    const sa = own(a);
    if (sa.length !== own(b).length || !sa.every((k) => Object.prototype.propertyIsEnumerable.call(b, k) && deepEqual(a[k], b[k], strict, seen))) return false;
  }
  return ka.every((k) => Object.prototype.hasOwnProperty.call(b, k) && deepEqual(a[k], b[k], strict, seen));
};

// A value spread over lines the way assert's messages show it: one property
// per line, keys sorted.
const quoteKey = (k) => (/^[A-Za-z_$][\w$]*$/.test(k) ? k : show(k));
const layout = (v, seen = new Set()) => {
  if (!isObject(v)) return show(v).split('\n');
  if (seen.has(v)) return ['[Circular *1]'];
  if (v instanceof Date || v instanceof RegExp) return [show(v)];
  if (v instanceof Error) return [`[${v.name}: ${v.message}]`];
  seen.add(v);
  const lead = (text, lines) => [`${text}${lines[0]}`, ...lines.slice(1)];
  const block = (open, parts, close) => {
    if (!parts.length) return [`${open}${close}`];
    const out = [open];
    parts.forEach((lines, i) => lines.forEach((line, j) => out.push(`  ${line}${j === lines.length - 1 && i < parts.length - 1 ? ',' : ''}`)));
    out.push(close);
    return out;
  };
  let lines;
  if (Array.isArray(v)) lines = block('[', v.map((x) => layout(x, seen)), ']');
  else if (v instanceof Map) lines = block(`Map(${v.size}) {`, [...v].map(([k, x]) => lead(`${show(k)} => `, layout(x, seen))), '}');
  else if (v instanceof Set) lines = block(`Set(${v.size}) {`, [...v].map((x) => layout(x, seen)), '}');
  else {
    const proto = Object.getPrototypeOf(v);
    const name = v[COMPARISON] ? 'Comparison ' : proto === null ? '[Object: null prototype] ' : proto !== Object.prototype && proto.constructor?.name ? `${proto.constructor.name} ` : '';
    lines = block(`${name}{`, Object.keys(v).sort().map((k) => lead(`${quoteKey(k)}: `, layout(v[k], seen))), '}');
  }
  seen.delete(v);
  return lines;
};
const COMPARISON = Symbol('comparison');

// "+ actual - expected", line by line (a trailing comma doesn't count as a difference)
const diffLines = (actual, expected) => {
  const same = (x, y) => x.replace(/,$/, '') === y.replace(/,$/, '');
  const n = actual.length;
  const m = expected.length;
  const lcs = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) lcs[i][j] = same(actual[i], expected[j]) ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
  const out = [];
  let i = 0;
  let j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && same(actual[i], expected[j])) { out.push(`  ${actual[i].length >= expected[j].length ? actual[i] : expected[j]}`); i++; j++; }
    else if (i < n && (j >= m || lcs[i + 1][j] >= lcs[i][j + 1])) { out.push(`+ ${actual[i]}`); i++; }
    else { out.push(`- ${expected[j]}`); j++; }
  }
  return out;
};

const compared = (title, actual, expected) => {
  const a = layout(actual);
  const b = layout(expected);
  if (a.length === 1 && b.length === 1 && !isObject(actual) && !isObject(expected) && a[0].length + b[0].length <= 12) return `${title}\n\n${a[0]} !== ${b[0]}\n`;
  return `${title}\n+ actual - expected\n\n${diffLines(a, b).join('\n')}\n`;
};

const ASSERT_HAS = 'ok, equal, notEqual, strictEqual, notStrictEqual, deepEqual, deepStrictEqual, notDeepEqual, notDeepStrictEqual, throws, rejects, doesNotThrow, doesNotReject, match, doesNotMatch, fail';

// watch(promise): told about every promise an async assertion returns (see lateFailures)
const makeAssert = (strict, watch = () => {}) => {
  const raise = (message, generated, details) => {
    if (message instanceof Error) throw message;
    if (typeof message === 'string') throw new AssertionError({ ...details, message, generated: false });
    throw new AssertionError({ ...details, message: generated() });
  };

  const okCall = (name) => function ok(...args) {
    if (!args.length) raise(undefined, () => `No value argument passed to \`${name}()\``, { actual: undefined, expected: true, operator: '==' });
    const [value, message] = args;
    if (!value) raise(message, () => `The expression evaluated to a falsy value:\n\n  ${name}(${show(value)})\n`, { actual: value, expected: true, operator: '==' });
  };
  const assert = okCall('assert');
  assert.ok = okCall('assert.ok');

  assert.strictEqual = (actual, expected, message) => {
    if (Object.is(actual, expected)) return;
    raise(message, () => (isObject(actual) && isObject(expected) && deepEqual(actual, expected, true)
      ? `Values have same structure but are not reference-equal:\n\n${layout(actual).join('\n')}\n`
      : compared(isObject(actual) && isObject(expected) ? 'Expected "actual" to be reference-equal to "expected":' : 'Expected values to be strictly equal:', actual, expected)), { actual, expected, operator: 'strictEqual' });
  };
  assert.notStrictEqual = (actual, expected, message) => {
    if (!Object.is(actual, expected)) return;
    raise(message, () => (isObject(actual)
      ? `Expected "actual" not to be reference-equal to "expected":\n\n${layout(actual).join('\n')}\n`
      : `Expected "actual" to be strictly unequal to: ${show(expected)}`), { actual, expected, operator: 'notStrictEqual' });
  };
  assert.deepStrictEqual = (actual, expected, message) => {
    if (deepEqual(actual, expected, true)) return;
    raise(message, () => compared('Expected values to be strictly deep-equal:', actual, expected), { actual, expected, operator: 'deepStrictEqual' });
  };
  assert.notDeepStrictEqual = (actual, expected, message) => {
    if (!deepEqual(actual, expected, true)) return;
    raise(message, () => `Expected "actual" not to be strictly deep-equal to:\n\n${layout(expected).join('\n')}\n`, { actual, expected, operator: 'notDeepStrictEqual' });
  };

  if (strict) {
    assert.equal = assert.strictEqual;
    assert.notEqual = assert.notStrictEqual;
    assert.deepEqual = assert.deepStrictEqual;
    assert.notDeepEqual = assert.notDeepStrictEqual;
  } else {
    // The old, loose versions (==): what plain 'node:assert' gives
    assert.equal = (actual, expected, message) => {
      if (actual == expected || (actual !== actual && expected !== expected)) return; // eslint-disable-line eqeqeq, no-self-compare
      raise(message, () => `${show(actual)} == ${show(expected)}`, { actual, expected, operator: '==' });
    };
    assert.notEqual = (actual, expected, message) => {
      if (actual != expected && !(actual !== actual && expected !== expected)) return; // eslint-disable-line eqeqeq, no-self-compare
      raise(message, () => `${show(actual)} != ${show(expected)}`, { actual, expected, operator: '!=' });
    };
    assert.deepEqual = (actual, expected, message) => {
      if (deepEqual(actual, expected, false)) return;
      raise(message, () => `Expected values to be loosely deep-equal:\n\n${layout(actual).join('\n')}\n\nshould loosely deep-equal\n\n${layout(expected).join('\n')}`, { actual, expected, operator: 'deepEqual' });
    };
    assert.notDeepEqual = (actual, expected, message) => {
      if (!deepEqual(actual, expected, false)) return;
      raise(message, () => `Expected "actual" not to be loosely deep-equal to:\n\n${layout(expected).join('\n')}\n`, { actual, expected, operator: 'notDeepEqual' });
    };
  }

  // Does the error that was thrown match what the test expected?
  const checkError = (actual, expected, message, operator) => {
    if (expected === undefined) return;
    if (expected instanceof RegExp) {
      if (expected.test(String(actual))) return;
      raise(message, () => `The input did not match the regular expression ${expected}. Input:\n\n${show(String(actual))}\n`, { actual, expected, operator });
    } else if (typeof expected === 'function') {
      if (expected.prototype !== undefined && actual instanceof expected) return;
      if (Object.prototype.isPrototypeOf.call(Error, expected)) {
        raise(message, () => `The error is expected to be an instance of "${expected.name}". Received "${actual?.constructor?.name ?? typeof actual}"\n\nError message:\n\n${actual?.message ?? String(actual)}`, { actual, expected, operator });
      }
      const verdict = expected.call({}, actual);
      if (verdict !== true) raise(message, () => `The ${expected.name ? `"${expected.name}" ` : ''}validation function is expected to return "true". Received ${show(verdict)}\n\nCaught error:\n\n${actual}`, { actual, expected, operator });
    } else if (isObject(expected)) {
      const keys = Object.keys(expected);
      if (expected instanceof Error) keys.push('name', 'message');
      if (!keys.length) throw invalid('ERR_INVALID_ARG_VALUE', "The argument 'error' may not be an empty object. Received {}");
      const matches = (k) => (expected[k] instanceof RegExp && typeof actual?.[k] === 'string' ? expected[k].test(actual[k]) : isObject(actual) && k in actual && deepEqual(actual[k], expected[k], true));
      if (keys.every(matches)) return;
      const pick = (from) => Object.assign(Object.fromEntries(keys.filter((k) => isObject(from) && k in from).map((k) => [k, from[k]])), { [COMPARISON]: true });
      raise(message, () => compared('Expected values to be strictly deep-equal:', pick(actual), pick(expected)), { actual, expected, operator });
    } else {
      throw invalid('ERR_INVALID_ARG_TYPE', `The "expected" argument must be of type function or an instance of Error, RegExp, or Object. ${received(expected)}`);
    }
  };

  const missingError = (kind, expected, message, operator) => {
    const text = `Missing expected ${kind}${typeof expected === 'function' && expected.name ? ` (${expected.name})` : ''}${typeof message === 'string' ? `: ${message}` : '.'}`;
    throw message instanceof Error ? message : new AssertionError({ message: text, actual: undefined, expected, operator, generated: false });
  };
  const ambiguous = (actual, rest) => {
    if (typeof rest[0] !== 'string') return;
    if (isObject(actual) && actual.message === rest[0]) throw invalid('ERR_AMBIGUOUS_ARGUMENT', `The "error/message" argument is ambiguous. The error message "${actual.message}" is identical to the message.`);
    if (actual === rest[0]) throw invalid('ERR_AMBIGUOUS_ARGUMENT', `The "error/message" argument is ambiguous. The error "${actual}" is identical to the message.`);
  };
  // throws(fn, 'text') means: no expected error, 'text' is the message
  const split = (expected, message) => (typeof expected === 'string' ? [undefined, expected] : [expected, message]);

  assert.throws = (fn, ...rest) => {
    if (typeof fn !== 'function') throw invalid('ERR_INVALID_ARG_TYPE', `The "fn" argument must be of type function. ${received(fn)}`);
    const [expected, message] = split(...rest);
    let threw = false;
    let actual;
    try { fn(); } catch (e) { threw = true; actual = e; }
    if (!threw) missingError('exception', expected, message, 'throws');
    ambiguous(actual, rest);
    checkError(actual, expected, message, 'throws');
  };
  assert.doesNotThrow = (fn, ...rest) => {
    if (typeof fn !== 'function') throw invalid('ERR_INVALID_ARG_TYPE', `The "fn" argument must be of type function. ${received(fn)}`);
    const [, message] = split(...rest);
    try { fn(); } catch (e) {
      throw new AssertionError({ message: `Got unwanted exception${typeof message === 'string' ? `: ${message}` : '.'}\nActual message: "${e?.message}"`, actual: e, expected: rest[0], operator: 'doesNotThrow', generated: false });
    }
  };

  // What a promise (or an async function) ended with: { rejected, value }
  const outcome = async (promiseFn) => {
    let promise = promiseFn;
    if (typeof promiseFn === 'function') {
      promise = promiseFn(); // a function that throws straight away rejects with that error
      if (!promise || typeof promise.then !== 'function') throw invalid('ERR_INVALID_RETURN_VALUE', `Expected instance of Promise to be returned from the "promiseFn" function but got ${promise === undefined ? 'undefined' : `type ${typeof promise} (${show(promise)})`}.`);
    } else if (!promise || typeof promise.then !== 'function') {
      throw invalid('ERR_INVALID_ARG_TYPE', `The "promiseFn" argument must be of type function or an instance of Promise. ${received(promiseFn)}`);
    }
    try { return { rejected: false, value: await promise }; } catch (e) { return { rejected: true, value: e }; }
  };
  assert.rejects = async (promiseFn, ...rest) => {
    const [expected, message] = split(...rest);
    const result = await outcome(promiseFn);
    if (!result.rejected) missingError('rejection', expected, message, 'rejects');
    ambiguous(result.value, rest);
    checkError(result.value, expected, message, 'rejects');
  };
  assert.doesNotReject = async (promiseFn, ...rest) => {
    const [, message] = split(...rest);
    const result = await outcome(promiseFn);
    if (result.rejected) {
      throw new AssertionError({ message: `Got unwanted rejection${typeof message === 'string' ? `: ${message}` : '.'}\nActual message: "${result.value?.message}"`, actual: result.value, expected: rest[0], operator: 'doesNotReject', generated: false });
    }
  };

  const matcher = (operator, want, text) => (string, regexp, message) => {
    if (!(regexp instanceof RegExp)) throw invalid('ERR_INVALID_ARG_TYPE', `The "regexp" argument must be an instance of RegExp. ${received(regexp)}`);
    if (typeof string !== 'string') raise(message, () => `The "string" argument must be of type string. ${received(string)}`, { actual: string, expected: regexp, operator });
    if (regexp.test(string) !== want) raise(message, () => `${text} ${regexp}. Input:\n\n${show(string)}\n`, { actual: string, expected: regexp, operator });
  };
  assert.match = matcher('match', true, 'The input did not match the regular expression');
  assert.doesNotMatch = matcher('doesNotMatch', false, 'The input was expected to not match the regular expression');

  for (const name of ['rejects', 'doesNotReject']) {
    const check = assert[name];
    assert[name] = (...args) => { const promise = check(...args); watch(promise); return promise; };
  }

  assert.fail = (message) => raise(message, () => 'Failed', { operator: 'fail' });
  assert.AssertionError = AssertionError;
  return assert;
};

// ---------------------------------------------------------------------------
// mock.fn and mock.method
// ---------------------------------------------------------------------------

const MOCK_HAS = 'mock.fn(), mock.method(), mock.reset() and mock.restoreAll()';
const CONTEXT_HAS = 'calls, callCount(), mockImplementation(), mockImplementationOnce(), resetCalls() and restore()';

const outOfRange = (message) => Object.assign(new RangeError(message), { code: 'ERR_OUT_OF_RANGE' });

const makeTracker = () => {
  let mocks = [];

  const create = (original, implementation, options, putBack) => {
    const times = options?.times ?? Infinity;
    if (!(times === Infinity || (Number.isInteger(times) && times > 0))) throw outOfRange(`The value of "options.times" is out of range. It must be an integer greater than zero. Received ${show(times)}`);
    const state = { implementation, calls: [], once: new Map(), restored: false };
    const pick = () => {
      const n = state.calls.length;
      if (state.once.has(n)) { const fn = state.once.get(n); state.once.delete(n); return fn; }
      return state.restored || n >= times ? original : state.implementation;
    };
    function mocked(...args) {
      const fn = pick();
      const call = { arguments: args, error: undefined, result: undefined, stack: new Error(), target: new.target, this: this };
      state.calls.push(call);
      try {
        call.result = new.target ? Reflect.construct(fn, args, new.target) : fn.apply(this, args);
        return call.result;
      } catch (e) {
        call.error = e;
        throw e;
      }
    }
    Object.defineProperty(mocked, 'name', { value: original.name, configurable: true });
    Object.defineProperty(mocked, 'length', { value: original.length, configurable: true });
    mocked.mock = explain({
      get calls() { return state.calls.slice(); },
      callCount: () => state.calls.length,
      mockImplementation(fn) {
        if (typeof fn !== 'function') throw invalid('ERR_INVALID_ARG_TYPE', `The "implementation" argument must be of type function. ${received(fn)}`);
        state.implementation = fn;
      },
      mockImplementationOnce(fn, onCall = state.calls.length) {
        if (typeof fn !== 'function') throw invalid('ERR_INVALID_ARG_TYPE', `The "implementation" argument must be of type function. ${received(fn)}`);
        if (!Number.isInteger(onCall) || onCall < state.calls.length) throw outOfRange(`The value of "onCall" is out of range. It must be >= ${state.calls.length}. Received ${show(onCall)}`);
        state.once.set(onCall, fn);
      },
      resetCalls() { state.calls = []; },
      restore() { state.restored = true; state.once.clear(); putBack?.(); },
    }, 'a mock\'s .mock', CONTEXT_HAS);
    mocks.push(mocked);
    return mocked;
  };

  const tracker = {
    fn(original = function () {}, implementation = original, options = undefined) {
      if (isObject(original)) return create(function () {}, function () {}, original);
      if (isObject(implementation)) return create(original, original, implementation);
      if (typeof original !== 'function') throw invalid('ERR_INVALID_ARG_TYPE', `The "original" argument must be of type function. ${received(original)}`);
      if (typeof implementation !== 'function') throw invalid('ERR_INVALID_ARG_TYPE', `The "implementation" argument must be of type function. ${received(implementation)}`);
      return create(original, implementation, options);
    },
    method(object, methodName, implementation, options) {
      if (!isObject(object) && typeof object !== 'function') throw invalid('ERR_INVALID_ARG_TYPE', `The "object" argument must be of type object. ${received(object)}`);
      if (isObject(implementation)) { options = implementation; implementation = undefined; }
      if (options?.getter || options?.setter) missing('mock.method() with getter or setter', MOCK_HAS)();
      let owner = object;
      let descriptor;
      while (owner && !(descriptor = Object.getOwnPropertyDescriptor(owner, methodName))) owner = Object.getPrototypeOf(owner);
      const original = descriptor?.value;
      if (typeof original !== 'function') throw invalid('ERR_INVALID_ARG_VALUE', `The argument 'methodName' must be a method. Received ${show(original)}`);
      if (implementation !== undefined && typeof implementation !== 'function') throw invalid('ERR_INVALID_ARG_TYPE', `The "implementation" argument must be of type function. ${received(implementation)}`);
      const own = Object.getOwnPropertyDescriptor(object, methodName);
      const mocked = create(original, implementation ?? original, options, () => {
        if (own) Object.defineProperty(object, methodName, own);
        else delete object[methodName];
      });
      Object.defineProperty(object, methodName, { value: mocked, writable: true, configurable: true, enumerable: descriptor.enumerable });
      return mocked;
    },
    restoreAll() { for (const m of mocks) m.mock.restore(); },
    reset() { tracker.restoreAll(); mocks = []; },
  };
  return explain(tracker, 'mock', MOCK_HAS);
};

// ---------------------------------------------------------------------------
// node:test
// ---------------------------------------------------------------------------

const TEST_HAS = 'name, fullName, mock, assert, skip(), todo() and diagnostic()';
const ms = (n) => `${Number(n.toFixed(6))}ms`;

class TimeoutSignal {
  constructor(limit) { this.limit = limit; }
}
// A failure the runner itself reports, printed as Node prints its own: 'text', no stack
class Plain {
  constructor(message) { this.message = message; }
}

export const createNodeTest = () => {
  const mock = makeTracker();
  let root;
  let current; // the suite that describe() is filling in
  let running = false;
  let waits = []; // promises from async describe() callbacks
  let active = null; // the test whose function is running: { entry, ended }
  let late = []; // async assertions that failed after their test had ended
  // An assert.rejects() nobody awaited: it fails when its test already has its mark
  const watch = (promise) => {
    const owner = active;
    if (owner) promise.catch((error) => { if (owner.ended && late === owner.late) late.push({ entry: owner.entry, error }); });
  };
  let locate = () => ({ frames: [] });

  const begin = () => {
    root = { type: 'suite', name: '', children: [], hooks: { before: [], after: [], beforeEach: [], afterEach: [] }, parent: null };
    current = root;
    waits = [];
    running = false;
    active = null;
    late = [];
  };
  begin();

  // (name, options, fn) with any of the three left out
  const read = (args) => {
    let [name, options, fn] = args;
    if (typeof name === 'function') { fn = name; options = undefined; name = undefined; }
    else if (isObject(name)) { fn = options; options = name; name = undefined; }
    if (typeof options === 'function') { fn = options; options = undefined; }
    return { name: typeof name === 'string' ? name : fn?.name || '<anonymous>', options: options || {}, fn };
  };

  const where = () => {
    const { frames } = locate(new Error());
    return frames[0] || null;
  };

  const addTest = (args, extra = {}) => {
    if (running) throw new Error('The practice runner doesn\'t run a test created inside another test. Put test() at the top of the file, or group tests with describe().');
    const { name, options, fn } = read(args);
    for (const k of ['only', 'concurrency', 'plan', 'signal']) if (options[k] !== undefined && options[k] !== false) missing(`"${k}" option of test()`, 'skip, todo and timeout')();
    const entry = { type: 'test', name, fn, skip: options.skip, todo: options.todo, timeout: options.timeout, at: where(), parent: current, ...extra };
    current.children.push(entry);
    return Promise.resolve();
  };

  const addSuite = (args, extra = {}) => {
    if (running) throw new Error('The practice runner doesn\'t run a describe() created inside a test. Put it at the top of the file.');
    const { name, options, fn } = read(args);
    const suite = { type: 'suite', name, children: [], hooks: { before: [], after: [], beforeEach: [], afterEach: [] }, skip: options.skip, todo: options.todo, at: where(), parent: current, ...extra };
    current.children.push(suite);
    const outer = current;
    current = suite;
    try {
      const out = fn?.();
      if (out && typeof out.then === 'function') waits.push(out);
    } catch (e) {
      suite.broken = { error: e }; // as in Node: this suite fails, the rest of the file still runs
    } finally {
      current = outer;
    }
    return Promise.resolve();
  };

  const variants = (add) => {
    const fn = (...args) => add(args);
    fn.skip = (...args) => add(args, { skip: true });
    fn.todo = (...args) => add(args, { todo: true });
    fn.only = missing('test.only() and describe.only()', 'test.skip() and test.todo()');
    return fn;
  };
  const test = variants(addTest);
  const describe = variants(addSuite);
  const hook = (kind) => (fn) => {
    if (typeof fn !== 'function') throw invalid('ERR_INVALID_ARG_TYPE', `The "fn" argument must be of type function. ${received(fn)}`);
    current.hooks[kind].push(fn);
  };

  // A test or hook function: sync, async, or callback style (t, done)
  const call = (fn, context, timeout) => {
    const work = new Promise((resolve, reject) => {
      try {
        if (fn.length >= 2) {
          let called = false;
          const out = fn(context, (err) => {
            if (called) return reject(new Plain('callback invoked multiple times'));
            called = true;
            return err ? reject(err) : queueMicrotask(resolve); // (a second done() right after the first still counts)
          });
          if (out && typeof out.then === 'function') reject(new Plain('passed a callback but also returned a Promise'));
        } else resolve(fn(context));
      } catch (e) { reject(e); }
    });
    if (timeout === undefined || timeout === Infinity) return work;
    let timer;
    return Promise.race([work, new Promise((_, reject) => { timer = setTimeout(() => reject(new TimeoutSignal(timeout)), timeout); })]).finally(() => clearTimeout(timer));
  };

  const pathOf = (entry) => {
    const names = [];
    for (let s = entry.parent; s && s.parent; s = s.parent) names.unshift(s.name);
    return names;
  };
  const chain = (suite) => (suite ? [...chain(suite.parent), suite] : []);

  const describeError = (e) => {
    if (e instanceof TimeoutSignal) return { name: 'Error', message: `test timed out after ${e.limit}ms`, text: `'test timed out after ${e.limit}ms'`, line: null, file: null };
    if (e instanceof Plain) return { name: 'Error', message: e.message, text: `'${e.message}'`, line: null, file: null };
    if (!(e instanceof Error)) return { name: typeof e, message: String(e), text: show(e), line: null, file: null };
    const { frames, line, file } = locate(e);
    const head = `${e.name}${typeof e.code === 'string' && /^ERR_[A-Z_]+$/.test(e.code) ? ` [${e.code}]` : ''}: ${e.message}`;
    return { name: e.name, message: e.message, code: e.code, text: `${head}${frames.length ? `\n${frames.slice(0, 6).map((f) => `    at ${f.fn ? `${f.fn} (${f.file}:${f.line}:${f.column})` : `${f.file}:${f.line}:${f.column}`}`).join('\n')}` : ''}`, line, file };
  };

  /**
   * Runs what the file registered, in order, and prints like `node --test`.
   * Returns { tests: [{ name, suite, ok, skipped, todo, error, ms }], counts }.
   */
  const run = async ({ write = () => {} } = {}) => {
    const started = performance.now();
    await Promise.allSettled(waits);
    running = true;
    const tests = [];
    const failures = [];
    const counts = { tests: 0, suites: 0, pass: 0, fail: 0, cancelled: 0, skipped: 0, todo: 0 };
    let brokenSuites = 0; // describe() callbacks that threw
    const mineLate = late;

    const runTest = async (entry, depth, inherited) => {
      const pad = '  '.repeat(depth);
      const record = { name: entry.name, suite: pathOf(entry).join(' > '), ok: true, skipped: false, todo: false, error: null, ms: 0 };
      tests.push(record);
      counts.tests += 1;
      let skip = entry.skip || inherited.skip;
      let todo = entry.todo || inherited.todo;
      let failed = 'error' in inherited && inherited.error !== undefined;
      let failure = inherited.error;
      const fail = (e) => { if (!failed) { failed = true; failure = e; } };
      const t0 = performance.now();
      if (!skip && !failed && entry.fn) {
        const own = makeTracker();
        const context = explain({
          name: entry.name,
          fullName: [...pathOf(entry), entry.name].join(' > '),
          mock: own,
          assert: contextAssert, // (node:assert's functions, as in Node 22.2+; equal() compares with ==)
          skip(message) { skip = message || true; },
          todo(message) { todo = message || true; },
          diagnostic(message) { write(`${pad}ℹ ${message}\n`); },
        }, 't', TEST_HAS);
        const suites = chain(entry.parent);
        const mine = { entry, ended: false, late };
        active = mine;
        try {
          for (const s of suites) for (const fn of s.hooks.beforeEach) await call(fn, context);
          await call(entry.fn, context, entry.timeout);
        } catch (e) {
          fail(e);
        }
        try {
          for (const s of [...suites].reverse()) for (const fn of s.hooks.afterEach) await call(fn, context);
        } catch (e) {
          fail(e);
        }
        mine.ended = true;
        active = null;
        own.reset();
      }
      record.ms = performance.now() - t0;
      record.skipped = !!skip;
      record.todo = !!todo;
      const note = (v, word) => ` # ${typeof v === 'string' ? v : word}`;
      if (skip) {
        counts.skipped += 1;
        write(`${pad}﹣ ${entry.name} (${ms(record.ms)})${note(skip, 'SKIP')}\n`);
        return true;
      }
      if (failed) {
        record.ok = false;
        record.error = describeError(failure);
        if (todo) counts.todo += 1;
        else if (failure instanceof TimeoutSignal) counts.cancelled += 1;
        else counts.fail += 1;
        failures.push({ entry, record, todo });
        write(`${pad}✖ ${entry.name} (${ms(record.ms)})${todo ? note(todo, 'TODO') : ''}\n`);
        return !!todo;
      }
      if (todo) counts.todo += 1;
      else counts.pass += 1;
      write(`${pad}✔ ${entry.name} (${ms(record.ms)})${todo ? note(todo, 'TODO') : ''}\n`);
      return true;
    };

    const runSuite = async (suite, depth, inherited) => {
      const isRoot = !suite.parent;
      const pad = '  '.repeat(depth);
      const state = { skip: suite.skip || inherited.skip, todo: suite.todo || inherited.todo, error: inherited.error };
      const t0 = performance.now();
      if (suite.broken) {
        counts.suites += 1;
        const record = { ms: performance.now() - t0, error: describeError(suite.broken.error) };
        failures.push({ entry: suite, record, todo: false });
        brokenSuites += 1;
        write(`${pad}✖ ${suite.name} (${ms(record.ms)})\n`);
        return false;
      }
      if (!isRoot) { counts.suites += 1; write(`${pad}▶ ${suite.name}\n`); }
      const hasTests = (s) => s.children.some((c) => c.type === 'test' || hasTests(c));
      if (!state.skip && !state.error && hasTests(suite)) {
        try { for (const fn of suite.hooks.before) await call(fn, { name: suite.name }); } catch (e) { state.error = e; }
      }
      let ok = true;
      for (const child of suite.children) {
        const passed = child.type === 'suite' ? await runSuite(child, isRoot ? depth : depth + 1, state) : await runTest(child, isRoot ? depth : depth + 1, state);
        ok = ok && passed;
      }
      if (!state.skip && hasTests(suite)) {
        try { for (const fn of suite.hooks.after) await call(fn, { name: suite.name }); } catch (e) {
          if (ok) { ok = false; write(`${pad}✖ after hook of ${suite.name || 'the file'}: ${describeError(e).text.split('\n')[0]}\n`); counts.fail += 1; }
        }
      }
      if (!isRoot) write(`${pad}${ok ? '✔' : '✖'} ${suite.name} (${ms(performance.now() - t0)})\n`);
      return ok;
    };

    try {
      await runSuite(root, 0, {});
    } finally {
      running = false;
    }
    // Give an un-awaited assert.rejects() the chance to fail before the report closes
    await new Promise((r) => setTimeout(r, 0));
    const warnings = mineLate.map(({ entry, error }) => {
      const e = describeError(error);
      return `Error: Test "${entry.name}"${entry.at ? ` at ${entry.at.file}:${entry.at.line}:${entry.at.column}` : ''} generated asynchronous activity after the test ended. This activity created the error "${e.text.split('\n    at ')[0]}" and would have caused the test to fail, but instead triggered an unhandledRejection event.`;
    });
    for (const w of warnings) write(`ℹ ${w}\n`);
    const duration = performance.now() - started;
    for (const [k, v] of Object.entries(counts)) write(`ℹ ${k} ${v}\n`);
    write(`ℹ duration_ms ${Number(duration.toFixed(6))}\n`);
    if (failures.length) {
      write('\n✖ failing tests:\n');
      for (const { entry, record, todo } of failures) {
        write(`\n${entry.at ? `test at ${entry.at.file}:${entry.at.line}:${entry.at.column}\n` : ''}✖ ${entry.name} (${ms(record.ms)})${todo ? ` # ${typeof todo === 'string' ? todo : 'TODO'}` : ''}\n`);
        write(`${record.error.text.split('\n').map((l) => `  ${l}`).join('\n')}\n`);
      }
    }
    for (const t of tests) if (t.error) t.error = { name: t.error.name, message: t.error.message, line: t.error.line, file: t.error.file };
    return { tests, counts, warnings, ok: counts.fail === 0 && counts.cancelled === 0 && !brokenSuites && !warnings.length };
  };

  const strict = makeAssert(true, watch);
  const loose = makeAssert(false, watch);
  const assertStrict = explain(strict, 'assert', ASSERT_HAS);
  strict.strict = assertStrict;
  loose.strict = assertStrict;
  // t.assert in a test: node:assert's top-level functions (not snapshot() or fileSnapshot())
  const contextAssert = explain(Object.fromEntries(ASSERT_HAS.split(', ').map((k) => [k, loose[k]])), 't.assert', ASSERT_HAS);

  return {
    // What the learner's imports resolve to
    test: Object.assign(test, { test, it: test, describe, suite: describe, before: hook('before'), after: hook('after'), beforeEach: hook('beforeEach'), afterEach: hook('afterEach'), mock }), // (test.describe, test.mock … work too)
    assertStrict,
    assert: explain(loose, 'assert', ASSERT_HAS),
    // For the runner
    begin,
    pending: () => root.children.length > 0,
    run,
    /** After a run: put back every method a mock replaced, so the next run starts clean. */
    end() { mock.reset(); begin(); },
    setLocator(fn) { locate = fn; },
  };
};

// The modules a learner imports keep the functions they first saw, so every
// runner in this realm must share them.
export const nodeTest = globalThis.__practiceNodeTest || (globalThis.__practiceNodeTest = createNodeTest());
