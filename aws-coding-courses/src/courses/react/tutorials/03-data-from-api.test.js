// Tutorial 3's checks, tried the way learners will try them: for each practice
// step, the starter and wrong answers that must not pass (with the feedback they
// should get), right answers in other styles, Strict Mode's double request
// counted right, a second Check on a page that was already used, how long each
// check takes, and that each step's starter is the step before's answer.
import { describe, it, expect } from 'vitest';
import { runWebPage } from '../../../engine/js/webJsdom';
import { tutorialProblems } from '../../validate';
import tutorial, {
  API, DECKS, DECKVIEW_1, DECKVIEW_2, DECKVIEW_3, DECKVIEW_4, DECKVIEW_5, USEDECK, LAMBDA, FINAL, APP, API_JS_VITE,
} from './03-data-from-api';
import { CARDLIST_4 } from './02-flashcard-components';

const step = (id) => tutorial.steps.find((s) => s.id === id);
const swap = (text, from, to) => {
  if (!text.includes(from)) throw new Error(`"${from}" is not in the file`);
  return text.split(from).join(to);
};
const edit = (text, ...pairs) => pairs.reduce((t, [from, to]) => swap(t, from, to), text);

// The step's files: the starters, the step's answer over them, then `changes` ({ path: code })
const filesOf = (s, changes = {}, { starter = false } = {}) => Object.fromEntries(s.files.map((f) => [f.path,
  changes[f.path] ?? (starter ? null : s.solution[f.path]) ?? f.starter]));

// One press of Check, as the page does it: the page and a hidden copy for the probe
const press = async (id, changes, { starter = false } = {}) => {
  const s = step(id);
  const files = filesOf(s, changes, { starter });
  const started = performance.now();
  const r = await runWebPage({ files, storage: s.scenario.storage, web: s.scenario.web, probe: s.probe, react: true });
  const verdict = s.check({ result: r.result, probe: r.probe, probeError: r.probeError, files, diagnostics: r.diagnostics, kind: 'run', sources: files });
  return { verdict, r, ms: performance.now() - started };
};

const expectVerdict = async (id, changes, expected, opts) => {
  const { verdict, r } = await press(id, changes, opts);
  const got = verdict === true ? 'PASS' : String(verdict);
  const detail = `${String(JSON.stringify(r.result)).slice(0, 1500)}\n${String(JSON.stringify(r.probe)).slice(0, 2500)}`;
  if (expected instanceof RegExp) {
    if (verdict === true || !expected.test(got)) throw new Error(`expected feedback like ${expected}, got: ${got}\n${detail}`);
  } else if (got !== expected) {
    throw new Error(`expected ${expected}, got: ${got}\n${detail}`);
  }
};

const cases = (id, list) => {
  describe(`data-from-api / ${id}`, () => {
    for (const [name, expected, changes, opts] of list) {
      it(name, async () => { await expectVerdict(id, typeof changes === 'function' ? changes() : changes, expected, opts); }, 20000);
    }
  });
};

describe('data-from-api', () => {
  it('is well formed', () => {
    expect(tutorialProblems(tutorial)).toEqual([]);
    expect(tutorial.free).toBe(false);
  });

  it('starts each practice step from the step before\'s answer', () => {
    const starter = (id, path = 'DeckView.jsx') => step(id).files.find((f) => f.path === path).starter;
    const norm = (text) => text.replace(/\n{3,}/g, '\n\n');
    const withoutTodos = (text) => text.replace(/^ *\/\/ TODO[^\n]*\n( *\/\/ {2,}[^\n]*\n)*/gm, '').replace(/\n{3,}/g, '\n\n');
    expect(withoutTodos(starter('stale-answers'))).toBe(norm(DECKVIEW_1));
    // The teammate's count is added to the step before's answer
    expect(withoutTodos(starter('loading-error-empty')).replace(/ {2}\/\/ A teammate's[\s\S]*?\}, \[deck\]\);\n/, '')
      .replace('      <p className="count">{count} cards</p>\n', '')).toBe(norm(DECKVIEW_2));
    expect(withoutTodos(starter('timeout-and-retry'))).toBe(norm(DECKVIEW_3
      .replace('\n// What went wrong', '\n// No answer after this long is an error too\nconst TIMEOUT_MS = 5000;\n\n// What went wrong')));
    expect(withoutTodos(starter('use-deck'))).toBe(norm(DECKVIEW_4));
    // Every step's page has the same page around DeckView, and Vite's files
    for (const s of tutorial.steps.filter((x) => x.kind === 'try')) {
      expect(s.files.map((f) => f.path).slice(-6)).toEqual(['App.jsx', 'CardList.jsx', 'api.js', 'main.jsx', 'index.html', 'style.css']);
      expect(s.files[0].path).toBe('DeckView.jsx');
      expect(s.files.find((f) => f.path === 'CardList.jsx').starter).toBe(CARDLIST_4);
    }
  });

  it('serves every deck at an HTTP API address, with Tutorial 2\'s cards', () => {
    expect(API).toMatch(/^https:\/\/[a-z0-9]{10}\.execute-api\.us-east-1\.amazonaws\.com$/);
    expect(DECKS.flatMap((d) => d.cards).length).toBe(8);
    expect(step('first-effect').scenario.web[`${API}/decks/storage`].json.cards[0].id).toBe('s3-bucket');
  });

  it('has no regex lookbehind in the course file (old Safari)', async () => {
    const { readFileSync } = await import('node:fs');
    const text = readFileSync(new URL('./03-data-from-api.js', import.meta.url), 'utf8');
    expect(text).not.toMatch(/\(\?<[=!]/);
  });

  it('checks each answer quickly', async () => {
    for (const s of tutorial.steps.filter((x) => x.kind === 'try')) {
      const { verdict, ms } = await press(s.id, {});
      expect(verdict, s.id).toBe(true);
      expect(ms, s.id).toBeLessThan(5000);
    }
  }, 60000);

  it('counts Strict Mode\'s second request: two for the first deck, the first one ignored', async () => {
    const { verdict, r } = await press('first-effect', {});
    expect(verdict).toBe(true);
    expect(r.probe.first.asked).toBe(2);
  }, 20000);

  it('passes a second Check on a page that was already used', async () => {
    for (const id of ['first-effect', 'timeout-and-retry', 'use-deck']) {
      expect((await press(id, {})).verdict, id).toBe(true);
      expect((await press(id, {})).verdict, id).toBe(true);
    }
  }, 60000);
});

// ---------------------------------------------------------------------------

const EFFECT_1 = `  useEffect(() => {
    fetch(\`\${API_URL}/decks/\${deckId}\`)
      .then((response) => response.json())
      .then((data) => setDeck(data));
  }, [deckId]);`;

cases('first-effect', [
  ['the answer passes', 'PASS', {}],
  ['the starter does not', /never asked the API/, {}, { starter: true }],
  ['style: an async function inside the effect', 'PASS', {
    'DeckView.jsx': swap(DECKVIEW_1, EFFECT_1, `  useEffect(() => {
    async function load() {
      const response = await fetch(\`\${API_URL}/decks/\${deckId}\`);
      setDeck(await response.json());
    }
    load();
  }, [deckId]);`),
  }],
  ['style: key={deckId} on DeckView remounts it, with an empty dependency array', 'PASS', {
    'DeckView.jsx': swap(DECKVIEW_1, '}, [deckId]);', '}, []); // eslint-disable-line react-hooks/exhaustive-deps'),
    'App.jsx': swap(APP, '<DeckView deckId={deckId} />', '<DeckView key={deckId} deckId={deckId} />'),
  }],
  ['mistake: fetch in the component body', /fetch is in DeckView's body/, {
    'DeckView.jsx': swap(DECKVIEW_1, EFFECT_1, `  fetch(\`\${API_URL}/decks/\${deckId}\`)
    .then((response) => response.json())
    .then((data) => setDeck(data));`),
  }],
  ['mistake: no dependency array, so it fetches for ever', /no dependency array/, { 'DeckView.jsx': swap(DECKVIEW_1, '  }, [deckId]);', '  });') }],
  ['mistake: the deck itself in the dependency array', /changes on every render/, { 'DeckView.jsx': swap(DECKVIEW_1, '  }, [deckId]);', '  }, [deckId, deck]);') }],
  ['mistake: an empty dependency array', /deckId is missing from its dependency array/, { 'DeckView.jsx': swap(DECKVIEW_1, '  }, [deckId]);', '  }, []);') }],
  ['mistake: an async function passed to useEffect', /An async function always returns a Promise/, {
    'DeckView.jsx': swap(DECKVIEW_1, EFFECT_1, `  useEffect(async () => {
    const response = await fetch(\`\${API_URL}/decks/\${deckId}\`);
    setDeck(await response.json());
  }, [deckId]);`),
  }],
  ['mistake: a ref stops Strict Mode\'s second run', /a ref stops Strict Mode's second run/, {
    'DeckView.jsx': edit(DECKVIEW_1,
      ["import { useEffect, useState } from 'react';", "import { useEffect, useRef, useState } from 'react';"],
      ['  const [deck, setDeck] = useState(null);', '  const [deck, setDeck] = useState(null);\n  const asked = useRef(null);'],
      ['  useEffect(() => {\n    fetch', '  useEffect(() => {\n    if (asked.current === deckId) return;\n    asked.current = deckId;\n    fetch']),
  }],
  ['mistake: the wrong address', /asked for https:\/\/k7x2m9q4re\.execute-api\.us-east-1\.amazonaws\.com\/deck\/storage, not for the deck/, {
    'DeckView.jsx': swap(DECKVIEW_1, '/decks/${deckId}', '/deck/${deckId}'),
  }],
  ['mistake: a concise arrow that returns fetch\'s Promise to React', /an arrow function without braces returns its value/, {
    'DeckView.jsx': swap(DECKVIEW_1, EFFECT_1, `  useEffect(() => fetch(\`\${API_URL}/decks/\${deckId}\`)
    .then((response) => response.json())
    .then(setDeck), [deckId]);`),
  }],
  ['mistake: the fetch in useMemo, while rendering', /belongs in useEffect/, {
    'DeckView.jsx': edit(DECKVIEW_1,
      ["import { useEffect, useState } from 'react';", "import { useMemo, useState } from 'react';"],
      ['  useEffect(() => {', '  useMemo(() => {']),
  }],
  ['mistake: two effects that both load the deck', /more than one effect \(or more than one fetch\)/, {
    'DeckView.jsx': swap(DECKVIEW_1, EFFECT_1, `${EFFECT_1}\n${EFFECT_1}`),
  }],
  ['mistake: the response kept instead of its JSON', /read it with response\.json\(\)/, {
    'DeckView.jsx': swap(DECKVIEW_1, "      .then((response) => response.json())\n      .then((data) => setDeck(data));", '      .then((response) => setDeck(response));'),
  }],
]);

const EFFECT_2 = DECKVIEW_2.slice(DECKVIEW_2.indexOf('  useEffect('), DECKVIEW_2.indexOf('  }, [deckId]);') + '  }, [deckId]);'.length);

cases('stale-answers', [
  ['the answer passes', 'PASS', {}],
  ['the starter does not', /Its answer arrived later and replaced the deck you picked/, {}, { starter: true }],
  ['style: an AbortController, the AbortError caught', 'PASS', {
    'DeckView.jsx': swap(DECKVIEW_2, EFFECT_2, `  useEffect(() => {
    const controller = new AbortController();
    fetch(\`\${API_URL}/decks/\${deckId}\`, { signal: controller.signal })
      .then((response) => response.json())
      .then((data) => setDeck(data))
      .catch((error) => {
        if (error.name !== 'AbortError') throw error;
      });
    return () => controller.abort();
  }, [deckId]);`),
  }],
  ['style: an async function and an ignore flag named active', 'PASS', {
    'DeckView.jsx': swap(DECKVIEW_2, EFFECT_2, `  useEffect(() => {
    let active = true;
    async function load() {
      const response = await fetch(\`\${API_URL}/decks/\${deckId}\`);
      const data = await response.json();
      if (active) setDeck(data);
    }
    load();
    return () => { active = false; };
  }, [deckId]);`),
  }],
  ['mistake: an AbortController without catching the AbortError', /nothing caught it/, {
    'DeckView.jsx': swap(DECKVIEW_2, EFFECT_2, `  useEffect(() => {
    const controller = new AbortController();
    fetch(\`\${API_URL}/decks/\${deckId}\`, { signal: controller.signal })
      .then((response) => response.json())
      .then((data) => setDeck(data));
    return () => controller.abort();
  }, [deckId]);`),
  }],
  ['mistake: a cleanup that is never returned', /replaced the deck you picked/, {
    'DeckView.jsx': swap(DECKVIEW_2, '    return () => {\n      ignore = true;\n    };\n', '    () => {\n      ignore = true;\n    };\n'),
  }],
  ['mistake: the flag checked, but set back in the cleanup of nothing (one flag for every run)', /replaced the deck you picked/, {
    'DeckView.jsx': edit(DECKVIEW_2,
      ['export function DeckView', 'let ignore = false;\n\nexport function DeckView'],
      ['    let ignore = false;\n    fetch', '    ignore = false;\n    fetch']),
  }],
]);

// Tutorial 3's stage 3 in the "three flags" style, with a status in state
const FLAGS = (catchBody = '        if (!ignore) { setError(messageFor(error)); setLoading(false); }') => DECKVIEW_3
  .replace(/ {2}\/\/ The last answer[^\n]*\n {2}const \[result, setResult\] = useState\(null\);/, `  const [deck, setDeck] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);`)
  .replace('    let ignore = false;\n', '    let ignore = false;\n    setLoading(true);\n    setError(null);\n')
  .replace('        if (!ignore) setResult({ deckId, deck });', '        if (!ignore) { setDeck(deck); setLoading(false); }')
  .replace('        if (!ignore) setResult({ deckId, error: messageFor(error) });', catchBody)
  .replace(/ {2}\/\/ No answer yet[^\n]*\n {2}if \(!result[^\n]*\n/, '  if (loading) return <p className="status">Loading…</p>;\n')
  .replace('  if (result.error) return <p className="error" role="alert">Couldn\'t load this deck. {result.error}</p>;\n  const { deck } = result;\n', '  if (error) return <p className="error" role="alert">Couldn\'t load this deck. {error}</p>;\n');

const REDUCER = DECKVIEW_3
  .replace("import { useEffect, useState } from 'react';", `import { useEffect, useReducer } from 'react';

function reducer(state, action) {
  switch (action.type) {
    case 'start': return { status: 'loading', deck: null, error: null };
    case 'done': return { status: 'done', deck: action.deck, error: null };
    case 'failed': return { status: 'failed', deck: null, error: action.error };
    default: throw new Error(action.type);
  }
}`)
  .replace(/ {2}\/\/ The last answer[^\n]*\n {2}const \[result, setResult\] = useState\(null\);/, "  const [state, dispatch] = useReducer(reducer, { status: 'loading', deck: null, error: null });")
  .replace('    let ignore = false;\n', "    let ignore = false;\n    dispatch({ type: 'start' });\n")
  .replace('        if (!ignore) setResult({ deckId, deck });', "        if (!ignore) dispatch({ type: 'done', deck });")
  .replace('        if (!ignore) setResult({ deckId, error: messageFor(error) });', "        if (!ignore) dispatch({ type: 'failed', error: messageFor(error) });")
  .replace(/ {2}\/\/ No answer yet[^\n]*\n {2}if \(!result[^\n]*\n/, "  if (state.status === 'loading') return <p className=\"status\">Loading…</p>;\n")
  .replace('  if (result.error) return <p className="error" role="alert">Couldn\'t load this deck. {result.error}</p>;\n  const { deck } = result;\n', '  if (state.error) return <p className="error" role="alert">Couldn\'t load this deck. {state.error}</p>;\n  const { deck } = state;\n');

cases('loading-error-empty', [
  ['the answer passes', 'PASS', {}],
  ['the starter does not', /check response\.ok and throw before reading the JSON/, {}, { starter: true }],
  ['style: three pieces of state, set at the start of the effect', 'PASS', { 'DeckView.jsx': FLAGS() }],
  ['style: useReducer for the status', 'PASS', { 'DeckView.jsx': REDUCER }],
  ['mistake: an AbortController whose AbortError is shown as an error', /for a request your cleanup aborted/, {
    'DeckView.jsx': edit(DECKVIEW_3,
      ['    let ignore = false;\n    fetch(`${API_URL}/decks/${deckId}`)', '    const controller = new AbortController();\n    fetch(`${API_URL}/decks/${deckId}`, { signal: controller.signal })'],
      ['        if (!ignore) setResult({ deckId, deck });', '        setResult({ deckId, deck });'],
      ['        if (!ignore) setResult({ deckId, error: messageFor(error) });', '        setResult({ deckId, error: messageFor(error) });'],
      ['    return () => {\n      ignore = true;\n    };', '    return () => controller.abort();']),
  }],
  ['mistake: three flags, an AbortController, and every rejection shown', /for a request your cleanup aborted/, {
    'DeckView.jsx': edit(FLAGS('        { setError(messageFor(error)); setLoading(false); }'),
      ['    let ignore = false;\n', '    const controller = new AbortController();\n'],
      ['    fetch(`${API_URL}/decks/${deckId}`)', '    fetch(`${API_URL}/decks/${deckId}`, { signal: controller.signal })'],
      ['        if (!ignore) { setDeck(deck); setLoading(false); }', '        setDeck(deck); setLoading(false);'],
      ['    return () => {\n      ignore = true;\n    };', '    return () => controller.abort();']),
  }],
  ['mistake: the count copied by an effect', /count is state that an effect copies/, {
    'DeckView.jsx': edit(DECKVIEW_3,
      ['  const [result, setResult] = useState(null);\n', `  const [result, setResult] = useState(null);
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (result && result.deck) setCount(result.deck.cards.length);
  }, [result]);
`],
      ['{deck.cards.length} cards', '{count} cards']),
  }],
  ['mistake: the count copied by an effect, from null', /count is state that an effect copies/, {
    'DeckView.jsx': edit(DECKVIEW_3,
      ['  const [result, setResult] = useState(null);\n', `  const [result, setResult] = useState(null);
  const [count, setCount] = useState(null);
  useEffect(() => {
    if (result?.deck) setCount(result.deck.cards.length);
  }, [result]);
`],
      ['{deck.cards.length} cards', '{count} cards']),
  }],
  ['mistake: response.ok ignored, so the 503 body is read as a deck', /check response\.ok and throw before reading the JSON/, {
    'DeckView.jsx': swap(DECKVIEW_3, '        if (!response.ok) throw new Error(`The API answered ${response.status}.`);\n', ''),
  }],
  ['mistake: loading set to false only on success', /still says Loading…\. An error must end the loading too/, {
    'DeckView.jsx': FLAGS('        if (!ignore) setError(messageFor(error));'),
  }],
  ['mistake: the old deck stays on screen while the next one loads', /stayed on screen until the new deck arrived/, {
    'DeckView.jsx': edit(DECKVIEW_3, ['  if (!result || result.deckId !== deckId) return', '  if (!result) return']),
  }],
  ['mistake: the error without the status number', /put response\.status in the message/, {
    'DeckView.jsx': swap(DECKVIEW_3, 'throw new Error(`The API answered ${response.status}.`)', "throw new Error('The API answered with an error.')"),
  }],
  ['mistake: no catch, so an answer that isn\'t JSON leaves Loading…', /not JSON/, {
    'DeckView.jsx': swap(DECKVIEW_3, `      .catch((error) => {
        if (!ignore) setResult({ deckId, error: messageFor(error) });
      });`, `      .then(undefined, (error) => {
        if (!ignore && error.message.startsWith('The API')) setResult({ deckId, error: messageFor(error) });
      });`),
  }],
  ['mistake: an empty deck shows an empty list', /has no cards yet/, {
    'DeckView.jsx': swap(DECKVIEW_3, '  if (deck.cards.length === 0) return <p className="status">This deck has no cards yet.</p>;\n', ''),
  }],
  ['mistake: an error never cleared when the next deck loads', /the old error is still on screen/, {
    'DeckView.jsx': FLAGS().replace('    setError(null);\n', ''),
  }],
]);

const RETRY_FN = `  function retry() {
    setResult(null);
    setAttempt((n) => n + 1);
  }`;

cases('timeout-and-retry', [
  ['the answer passes', 'PASS', {}],
  ['the starter does not', /Under the error, add a Try again button/, {}, { starter: true }],
  ['style: an AbortController and AbortSignal.any', 'PASS', {
    'DeckView.jsx': edit(DECKVIEW_4,
      ['    let ignore = false;\n    fetch(`${API_URL}/decks/${deckId}`, { signal: AbortSignal.timeout(TIMEOUT_MS) })',
        '    const controller = new AbortController();\n    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(TIMEOUT_MS)]);\n    fetch(`${API_URL}/decks/${deckId}`, { signal })'],
      ['        if (!ignore) setResult({ deckId, deck });', '        setResult({ deckId, deck });'],
      ['        if (!ignore) setResult({ deckId, error: messageFor(error) });', '        if (!controller.signal.aborted) setResult({ deckId, error: messageFor(error) });'],
      ['    return () => {\n      ignore = true;\n    };', '    return () => controller.abort();']),
  }],
  ['style: try / catch in an async function, with the timeout from setTimeout and abort()', 'PASS', {
    'DeckView.jsx': swap(DECKVIEW_4, DECKVIEW_4.slice(DECKVIEW_4.indexOf('  useEffect('), DECKVIEW_4.indexOf('  }, [deckId, attempt]);')), `  useEffect(() => {
    let ignore = false;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(new DOMException('The API took too long', 'TimeoutError')), TIMEOUT_MS);
    async function load() {
      try {
        const response = await fetch(\`\${API_URL}/decks/\${deckId}\`, { signal: controller.signal });
        if (!response.ok) throw new Error(\`The API answered \${response.status}.\`);
        const deck = await response.json();
        if (!ignore) setResult({ deckId, deck });
      } catch (error) {
        if (!ignore) setResult({ deckId, error: messageFor(error) });
      } finally {
        clearTimeout(timer);
      }
    }
    load();
    return () => {
      ignore = true;
      controller.abort();
    };
`),
  }],
  ['mistake: AbortSignal.any, and every rejection shown (the cleanup\'s abort too)', /for a request your cleanup aborted/, {
    'DeckView.jsx': edit(DECKVIEW_4,
      ['    let ignore = false;\n    fetch(`${API_URL}/decks/${deckId}`, { signal: AbortSignal.timeout(TIMEOUT_MS) })',
        '    const controller = new AbortController();\n    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(TIMEOUT_MS)]);\n    fetch(`${API_URL}/decks/${deckId}`, { signal })'],
      ['        if (!ignore) setResult({ deckId, deck });', '        setResult({ deckId, deck });'],
      ['        if (!ignore) setResult({ deckId, error: messageFor(error) });', '        setResult({ deckId, error: messageFor(error) });'],
      ['    return () => {\n      ignore = true;\n    };', '    return () => controller.abort();']),
  }],
  ['mistake: no time limit', /waits for ever/, {
    'DeckView.jsx': swap(DECKVIEW_4, ', { signal: AbortSignal.timeout(TIMEOUT_MS) }', ''),
  }],
  ['mistake: Try again without the attempt in the dependency array', /Try again didn't ask the API again/, {
    'DeckView.jsx': swap(DECKVIEW_4, '  }, [deckId, attempt]);', '  }, [deckId]);'),
  }],
  ['mistake: Try again keeps the old error on screen while it asks', /still shows the old error/, {
    'DeckView.jsx': swap(DECKVIEW_4, RETRY_FN, '  function retry() {\n    setAttempt((n) => n + 1);\n  }'),
  }],
  ['mistake: Try again that only adds one to attempt (the error stays while it asks)', /still shows the old error/, {
    'DeckView.jsx': edit(DECKVIEW_4,
      ['  const [result, setResult] = useState(null);', '  const [result, setResult] = useState(null);\n  const [error, setError] = useState(null);'],
      ['        if (!ignore) setResult({ deckId, error: messageFor(error) });', '        if (!ignore) { setError(messageFor(error)); setResult({ deckId }); }'],
      ['  function retry() {\n    setResult(null);', '  function retry() {\n    setResult({ deckId });'],
      ['  if (result.error) {', '  if (error) {'],
      ['{result.error}</p>', '{error}</p>']),
  }],
  ['mistake: the error kept apart and never cleared, so it outlives a good second try', /The second try got the deck, but the page still shows the error/, {
    'DeckView.jsx': edit(DECKVIEW_4,
      ['  const [result, setResult] = useState(null);', '  const [result, setResult] = useState(null);\n  const [error, setError] = useState(null);'],
      ['        if (!ignore) setResult({ deckId, error: messageFor(error) });', '        if (!ignore) { setError(messageFor(error)); setResult({ deckId, deck: null }); }'],
      ['  if (result.error) {', '  if (error) {'],
      ['{result.error}</p>', '{error}</p>']),
  }],
]);

cases('use-deck', [
  ['the answer passes', 'PASS', {}],
  ['the starter does not', /export a function called useDeck/, {}, { starter: true }],
  ['style: useDeck as an arrow function returning the result as it is', 'PASS', {
    'useDeck.js': edit(USEDECK,
      ['export function useDeck(deckId) {', 'export const useDeck = (deckId) => {'],
      [/ {2}\/\/ The answer counts only[\s\S]*$/.exec(USEDECK)[0], `  const current = result?.deckId === deckId ? result : null;
  return { loading: !current, deck: current?.deck, error: current?.error, retry };
};
`]),
  }],
  ['style: export default function useDeck, and props.deckId', 'PASS', {
    'useDeck.js': swap(USEDECK, 'export function useDeck(', 'export default function useDeck('),
    'DeckView.jsx': edit(DECKVIEW_5,
      ["import { useDeck } from './useDeck.js';", "import useDeck from './useDeck.js';"],
      ['export function DeckView({ deckId }) {\n  const { deck, error, loading, retry } = useDeck(deckId);', 'export function DeckView(props) {\n  const { deck, error, loading, retry } = useDeck(props.deckId);']),
  }],
  ['style: a plain function, exported at the end with export { useDeck }', 'PASS', {
    'useDeck.js': `${swap(USEDECK, 'export function useDeck(', 'function useDeck(')}\nexport { useDeck };\n`,
  }],
  ['mistake: the hook written but DeckView still fetches', /DeckView still loads the deck itself/, {
    'DeckView.jsx': swap(DECKVIEW_4, "import { CardList } from './CardList.jsx';", "import { CardList } from './CardList.jsx';\nimport { useDeck } from './useDeck.js';\n\nexport const unused = (deckId) => useDeck(deckId);"),
  }],
  ['mistake: the hook named loadDeck', /export a function called useDeck/, {
    'useDeck.js': swap(USEDECK, 'export function useDeck(', 'export function loadDeck('),
    'DeckView.jsx': edit(DECKVIEW_5, ["import { useDeck } from './useDeck.js';", "import { loadDeck } from './useDeck.js';"], ['useDeck(deckId)', 'loadDeck(deckId)']),
  }],
  ['mistake: the hook forgets which deck its answer is for', /stayed on screen|should say Loading/, {
    'useDeck.js': swap(USEDECK, 'const current = result && result.deckId === deckId ? result : null;', 'const current = result;'),
  }],
]);

describe('data-from-api: the Build step', () => {
  it('downloads the last step\'s answer, with api.js reading VITE_API_URL', () => {
    const build = step('build');
    const files = Object.fromEntries(build.downloads.map((d) => [d.filename, d.content()]));
    expect(files['DeckView.jsx']).toBe(DECKVIEW_5);
    expect(files['useDeck.js']).toBe(USEDECK);
    expect(files['api.js']).toBe(API_JS_VITE);
    expect(files['api.js']).toContain('import.meta.env.VITE_API_URL');
    expect(Object.keys(FINAL).every((p) => files[p])).toBe(true);
  });

  it('has a Lambda function that answers every deck, and 404 for others', async () => {
    const { mkdtempSync, writeFileSync } = await import('node:fs');
    const { tmpdir } = await import('node:os');
    const { join } = await import('node:path');
    const dir = mkdtempSync(join(tmpdir(), 'deck-api-'));
    writeFileSync(join(dir, 'index.mjs'), LAMBDA);
    const { handler } = await import(/* @vite-ignore */ join(dir, 'index.mjs'));
    for (const d of DECKS) {
      const answer = await handler({ pathParameters: { id: d.id } });
      expect(answer.statusCode).toBe(200);
      expect(JSON.parse(answer.body)).toEqual({ id: d.id, title: d.title, cards: d.cards });
    }
    expect((await handler({ pathParameters: { id: 'nope' } })).statusCode).toBe(404);
    expect((await handler({ pathParameters: { id: 'toString' } })).statusCode).toBe(404);
  });
});
