// Tutorial 3 (paid): the flashcard decks come from an HTTP API instead of a
// file. Effects with a dependency array, Strict Mode's second run and the
// cleanup that makes it harmless, stale answers when the deck changes quickly,
// honest loading / error / empty states, a timeout and a Try again button, and
// last a custom hook, useDeck. JavaScript Tutorial 2 (the status dashboard)
// is the "before": the same fetch lessons, without React.
//
// The page grows in five practice steps. Each step's starter is the step
// before's answer plus the next TODO, composed from the pieces below: edit a
// piece, not one stage. The API is pretend (scenario.web) and has the address
// shape of an API Gateway HTTP API's default endpoint. Files are laid out like
// Vite's React template (index.html loads /src/main.jsx, which renders <App />
// in <StrictMode>, so every effect runs twice when the page opens: the checks
// count requests with that in mind). 03-data-from-api.test.js keeps the wrong
// answers that must fail and the other-style answers that must pass.
//
// The checks' copy of the page makes AbortSignal.timeout ten times shorter, and
// (from stage 4) setTimeout delays of 5 seconds or more too, so a 5-second
// timeout is tested in half a second (the pretend API's delays are a tenth of
// their ms too).
//
// Facts, read on 2026-12-01:
// - Strict Mode's setup → cleanup → setup, the ignore flag, two requests in development,
//   don't use refs to stop the second run, the downsides of fetching in effects and the
//   alternatives (frameworks, TanStack Query, useSWR, React Router):
//   https://react.dev/learn/synchronizing-with-effects
// - Dependencies compared with Object.is; no array: re-runs after every commit; Strict Mode
//   runs setup and cleanup one extra time: https://react.dev/reference/react/useEffect
// - "Setting loading state synchronously" in an effect is flagged:
//   https://react.dev/reference/eslint-plugin-react-hooks/lints/set-state-in-effect
// - Hook names start with use and a capital letter (a convention for readers, enforced by
//   React's linter, not by React itself); hooks share logic, not state:
//   https://react.dev/learn/reusing-logic-with-custom-hooks
// - React 19.3's warning for useEffect(async () => ...) and "Maximum update depth exceeded":
//   the development build in vendor/react-runtime/
// - fetch rejects only when the request fails (a bad URL, a network error; CORS refusals too),
//   not on 404 or 504 (check ok / status):
//   https://developer.mozilla.org/en-US/docs/Web/API/Window/fetch
// - AbortSignal.any (Baseline, across browsers since March 2024), its reason:
//   https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/any_static
// - VITE_ prefix, values bundled at build time and no secrets in them, .env.local ignored
//   by git, restart after changes, import.meta.env.DEV/PROD: https://vite.dev/guide/env-and-mode
// - HTTP API CORS: preflights answered by API Gateway, backend CORS headers ignored once
//   CORS is configured, the update-api example:
//   https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-cors.html
// - HTTP API $1.00 per million requests (first 300 million), metered in 512 KB; free tier
//   1 million HTTP API calls a month for up to 12 months; since July 15, 2025 new accounts
//   get up to $200 in Free Tier credits (the page states both, side by side):
//   https://aws.amazon.com/api-gateway/pricing/
// - Lambda free tier: one million requests and 400,000 GB-seconds a month:
//   https://aws.amazon.com/lambda/pricing/
import { MAIN, HTML } from './01-first-component';
import { DECK, CSS as CSS_2, CARDLIST_4 } from './02-flashcard-components';

// The pretend API: the address shape of an HTTP API's default endpoint
export const API = 'https://k7x2m9q4re.execute-api.us-east-1.amazonaws.com';

const card = (id) => DECK.find((c) => c.id === id);
// Tutorial 2's eight cards, in decks. 'mine' is a deck with no cards yet.
export const DECKS = [
  { id: 'storage', title: 'Storage and data', cards: ['s3-bucket', 'dynamodb-key'] },
  { id: 'compute', title: 'Compute and messaging', cards: ['lambda-what', 'sqs-dlq'] },
  { id: 'security', title: 'Security', cards: ['iam-least', 'cognito-pool'] },
  { id: 'networking', title: 'Networking', cards: ['cloudfront-cache', 'region-az'] },
  { id: 'mine', title: 'Your own cards', cards: [] },
].map((d) => ({ ...d, cards: d.cards.map(card) }));
const deckOf = (id) => DECKS.find((d) => d.id === id);
const TITLES = Object.fromEntries(DECKS.map((d) => [d.id, d.title]));
const IDS = Object.fromEntries(DECKS.map((d) => [d.id, d.cards.map((c) => c.id)]));
export const urlOf = (id) => `${API}/decks/${id}`;

// What the API answers for a deck: { id, title, cards }
const ok = (id, ms = 300) => ({ json: deckOf(id), ms });
const NOT_JSON = '<!doctype html>\n<html><head><title>Flashcards</title></head><body><div id="root"></div></body></html>\n';

// The pretend internet of each practice step
const WEB = {
  // 1. Every deck answers quickly
  first: Object.fromEntries(DECKS.map((d) => [urlOf(d.id), ok(d.id)])),
  // 2. Storage and data is slow (800 ms here), the others quick
  race: { ...Object.fromEntries(DECKS.map((d) => [urlOf(d.id), ok(d.id)])), [urlOf('storage')]: ok('storage', 8000) },
  // 3. Answers take a moment; Security is down, Networking answers a web page
  states: {
    [urlOf('storage')]: ok('storage', 1000),
    [urlOf('compute')]: ok('compute', 1000),
    [urlOf('security')]: { status: 503, json: { message: 'Service Unavailable' }, ms: 300 },
    [urlOf('networking')]: { status: 200, body: NOT_JSON, ms: 300 },
    [urlOf('mine')]: ok('mine'),
  },
  // 4 and 5. Security fails once, Networking doesn't answer the first time
  retry: {
    [urlOf('storage')]: ok('storage', 1000),
    [urlOf('compute')]: ok('compute', 1000),
    [urlOf('security')]: { sequence: [{ status: 503, json: { message: 'Service Unavailable' }, ms: 300 }, ok('security', 1500)] },
    [urlOf('networking')]: { sequence: [{ hang: true }, ok('networking')] },
    [urlOf('mine')]: ok('mine'),
  },
};

// ---------------------------------------------------------------------------
// The files
// ---------------------------------------------------------------------------

export const API_JS = `// The deck API: an Amazon API Gateway HTTP API. GET {API_URL}/decks/{id}
// answers { id, title, cards: [...] }, the same cards as Tutorial 2's deck.js.
export const API_URL = '${API}';
`;

export const APP = `import { useState } from 'react';
import { DeckView } from './DeckView.jsx';

// The decks the API has. Picking one changes deckId; DeckView loads it.
const DECKS = [
${DECKS.map((d) => `  { id: '${d.id}', title: '${d.title}' },`).join('\n')}
];

export default function App() {
  const [deckId, setDeckId] = useState('storage');
  return (
    <main>
      <h1>AWS flashcards</h1>
      <nav className="decks" aria-label="Decks">
        {DECKS.map((d) => (
          <button key={d.id} id={\`deck-\${d.id}\`} aria-pressed={d.id === deckId} onClick={() => setDeckId(d.id)}>
            {d.title}
          </button>
        ))}
      </nav>
      <section className="panel">
        <DeckView deckId={deckId} />
      </section>
    </main>
  );
}
`;

export const CSS = `${CSS_2}.decks { display: flex; flex-wrap: wrap; gap: 8px; margin: 0 0 16px; }
.decks button[aria-pressed="true"] { background: #1d2430; color: white; }
.status { color: #5b6472; margin: 0; }
.error { color: #9b1c1c; }
.error p { margin: 0 0 10px; }
.count { color: #5b6472; font-size: 0.85rem; margin: 0; }
`;

const HEAD = `import { useEffect, useState } from 'react';
import { API_URL } from './api.js';
import { CardList } from './CardList.jsx';
`;

const SHOW_DECK = `  return (
    <>
      <h2>{deck.title}</h2>
      <CardList cards={deck.cards} />
    </>
  );`;

const deckView = ({ head = HEAD, before = '', state = '  const [deck, setDeck] = useState(null);', effect, after = '', render }) => `${head}${before}
// One deck, loaded from the API
export function DeckView({ deckId }) {
${state}
${effect}
${after}
${render}
}
`;

// Stage 1: a first effect ---------------------------------------------------

const RENDER_1 = `  if (!deck) return <p className="status">Loading…</p>;
${SHOW_DECK}`;

export const DECKVIEW_1_STARTER = deckView({
  effect: `
  // TODO: load the deck in an effect, and again whenever deckId changes:
  //       fetch \`\${API_URL}/decks/\${deckId}\`, read the JSON, keep it with setDeck.
`,
  render: RENDER_1,
});

const EFFECT_1 = `
  // After the page shows DeckView, and again whenever deckId changes
  useEffect(() => {
    fetch(\`\${API_URL}/decks/\${deckId}\`)
      .then((response) => response.json())
      .then((data) => setDeck(data));
  }, [deckId]);
`;
export const DECKVIEW_1 = deckView({ effect: EFFECT_1, render: RENDER_1 });

// Stage 2: clean up, so an old answer can't replace the new deck ----------------

const RACE_TODO = `  // TODO: the answer for a deck you already left can arrive after the one you
  //       picked, and replace it. Return a cleanup function that makes the
  //       old request's answer be ignored.
`;
export const DECKVIEW_2_STARTER = deckView({ effect: EFFECT_1.replace('\n  // After', `\n${RACE_TODO}  // After`), render: RENDER_1 });

const EFFECT_2 = `
  // After the page shows DeckView, and again whenever deckId changes
  useEffect(() => {
    let ignore = false;
    fetch(\`\${API_URL}/decks/\${deckId}\`)
      .then((response) => response.json())
      .then((data) => {
        if (!ignore) setDeck(data);
      });
    // Runs before the effect runs for another deck, and when DeckView goes away:
    // from then on, this request's answer is for a deck nobody is looking at
    return () => {
      ignore = true;
    };
  }, [deckId]);
`;
export const DECKVIEW_2 = deckView({ effect: EFFECT_2, render: RENDER_1 });

// Stage 3: loading, error and empty states ----------------------------------------

export const DECKVIEW_3_STARTER = deckView({
  state: `  const [deck, setDeck] = useState(null);
  // A teammate's card count: state, copied from the deck by an effect
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (deck) setCount(deck.cards.length);
  }, [deck]);

  // TODO 1: while a deck is on its way (after picking another one too), show
  //         Loading…, not the deck before.
  // TODO 2: an error status (response.ok is false) or an answer that isn't JSON:
  //         show <p className="error"> with what went wrong, and the status
  //         number for an error status.
  // TODO 3: a deck without cards: <p className="status">This deck has no cards yet.</p>
  // TODO 4: count only repeats deck.cards.length. Compute it instead.`,
  effect: EFFECT_2,
  render: `  if (!deck) return <p className="status">Loading…</p>;
  return (
    <>
      <h2>{deck.title}</h2>
      <p className="count">{count} cards</p>
      <CardList cards={deck.cards} />
    </>
  );`,
});

const MESSAGE_3 = `
// What went wrong, in a sentence for the page
function messageFor(error) {
  if (error instanceof SyntaxError) return 'The answer wasn\\'t JSON.';
  return error.message;
}
`;

const effect3 = ({ options = '', deps = '[deckId]' } = {}) => `
  // After the page shows DeckView, and again whenever ${deps === '[deckId]' ? 'deckId changes' : 'deckId or attempt changes'}
  useEffect(() => {
    let ignore = false;
    fetch(\`\${API_URL}/decks/\${deckId}\`${options})
      .then((response) => {
        // fetch only rejects when no answer came: an error status is an answer
        if (!response.ok) throw new Error(\`The API answered \${response.status}.\`);
        return response.json();
      })
      .then((deck) => {
        if (!ignore) setResult({ deckId, deck });
      })
      .catch((error) => {
        if (!ignore) setResult({ deckId, error: messageFor(error) });
      });
    return () => {
      ignore = true;
    };
  }, ${deps});
`;

const STATE_3 = `  // The last answer, and the deck it answers: { deckId, deck } or { deckId, error }
  const [result, setResult] = useState(null);`;

const render3 = (error) => `  // No answer yet, or only one for the deck before: this deck is on its way
  if (!result || result.deckId !== deckId) return <p className="status">Loading…</p>;
${error}
  const { deck } = result;
  if (deck.cards.length === 0) return <p className="status">This deck has no cards yet.</p>;
  return (
    <>
      <h2>{deck.title}</h2>
      <p className="count">{deck.cards.length} cards</p>
      <CardList cards={deck.cards} />
    </>
  );`;

const ERROR_3 = '  if (result.error) return <p className="error" role="alert">Couldn\'t load this deck. {result.error}</p>;';

export const DECKVIEW_3 = deckView({ before: MESSAGE_3, state: STATE_3, effect: effect3(), render: render3(ERROR_3) });

// Stage 4: a timeout and Try again --------------------------------------------------

const TIMEOUT = `
// No answer after this long is an error too
const TIMEOUT_MS = 5000;
`;

export const DECKVIEW_4_STARTER = deckView({
  before: `${TIMEOUT}${MESSAGE_3}`,
  state: `${STATE_3}

  // TODO 1: give up after TIMEOUT_MS: fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) }).
  //         When it fires, fetch rejects with an error named TimeoutError: say the
  //         API took too long.
  // TODO 2: under the error, a Try again button (id="retry") that asks again. Keep an
  //         attempt number in state and list it in the effect's dependencies; the
  //         button's handler forgets the error and adds one.`,
  effect: effect3(),
  render: render3(ERROR_3),
});

const MESSAGE_4 = `
// What went wrong, in a sentence for the page
function messageFor(error) {
  if (error.name === 'TimeoutError') return 'The API took too long to answer.';
  if (error instanceof SyntaxError) return 'The answer wasn\\'t JSON.';
  return error.message;
}
`;

const STATE_4 = `${STATE_3}
  // Try again asks for the same deck once more: a new attempt runs the effect again
  const [attempt, setAttempt] = useState(0);`;

const EFFECT_4 = effect3({ options: ', { signal: AbortSignal.timeout(TIMEOUT_MS) }', deps: '[deckId, attempt]' });

const RETRY = `
  // A click is an event, so its work is done here, not in an effect:
  // forget the error (the page shows Loading… again) and ask once more
  function retry() {
    setResult(null);
    setAttempt((n) => n + 1);
  }
`;

const ERROR_4 = `  if (result.error) {
    return (
      <div className="error" role="alert">
        <p>Couldn't load this deck. {result.error}</p>
        <button id="retry" onClick={retry}>Try again</button>
      </div>
    );
  }`;

export const DECKVIEW_4 = deckView({ before: `${TIMEOUT}${MESSAGE_4}`, state: STATE_4, effect: EFFECT_4, after: RETRY, render: render3(ERROR_4) });

// Stage 5: a custom hook ------------------------------------------------------------

export const DECKVIEW_5_STARTER = DECKVIEW_4.replace('// One deck, loaded from the API\n', `// One deck, loaded from the API
// TODO: move the loading (the state, the effect, messageFor and retry) into
//       useDeck(deckId) in useDeck.js, and use it here:
//       const { deck, error, loading, retry } = useDeck(deckId);
`);

export const USEDECK_STARTER = `// TODO: export function useDeck(deckId) { ... }
// It keeps the answer and the attempt in state, loads the deck in an effect, and
// returns { deck, error, loading, retry }: the deck (or null), the error message
// (or null), true while deckId's deck is on its way, and the Try again function.
`;

export const USEDECK = `import { useEffect, useState } from 'react';
import { API_URL } from './api.js';
${TIMEOUT}${MESSAGE_4}
// The deck called deckId, from the API: { deck, error, loading, retry }.
// Each component that calls it gets its own state.
export function useDeck(deckId) {
${STATE_4}
${EFFECT_4.replace('DeckView', 'the component')}${RETRY}
  // The answer counts only if it's for this deck
  const current = result && result.deckId === deckId ? result : null;
  return {
    deck: current ? current.deck ?? null : null,
    error: current ? current.error ?? null : null,
    loading: !current,
    retry,
  };
}
`;

export const DECKVIEW_5 = `import { CardList } from './CardList.jsx';
import { useDeck } from './useDeck.js';

// One deck, loaded from the API by useDeck
export function DeckView({ deckId }) {
  const { deck, error, loading, retry } = useDeck(deckId);

  if (loading) return <p className="status">Loading…</p>;
  if (error) {
    return (
      <div className="error" role="alert">
        <p>Couldn't load this deck. {error}</p>
        <button id="retry" onClick={retry}>Try again</button>
      </div>
    );
  }
  if (deck.cards.length === 0) return <p className="status">This deck has no cards yet.</p>;
  return (
    <>
      <h2>{deck.title}</h2>
      <p className="count">{deck.cards.length} cards</p>
      <CardList cards={deck.cards} />
    </>
  );
}
`;

// ---------------------------------------------------------------------------
// Steps' files: DeckView.jsx first (the file the learner works in), then the
// page around it, the API's address and Vite's three files
// ---------------------------------------------------------------------------

const pageFiles = (deckView, extra = []) => [
  { path: 'DeckView.jsx', starter: deckView },
  ...extra,
  { path: 'App.jsx', starter: APP },
  { path: 'CardList.jsx', starter: CARDLIST_4 },
  { path: 'api.js', starter: API_JS },
  { path: 'main.jsx', starter: MAIN },
  { path: 'index.html', starter: HTML },
  { path: 'style.css', starter: CSS },
];

// The Vite project's api.js: the address comes from .env.local
export const API_JS_VITE = `// The deck API's address, from .env.local (VITE_API_URL=https://...).
// Vite puts VITE_ variables into the page's JavaScript, where anyone can read
// them: an address is fine, a secret never is.
export const API_URL = import.meta.env.VITE_API_URL;

if (!API_URL) {
  throw new Error('VITE_API_URL is not set: put it in .env.local, then restart npm run dev.');
}
`;

// The Lambda function behind GET /decks/{id}, for the Build step
const jsValue = (v) => (Array.isArray(v) ? `[${v.map(jsValue).join(', ')}]` : `'${String(v).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`);
export const LAMBDA = `// GET /decks/{id}: one deck of flashcards, as JSON. Behind an API Gateway HTTP API
// (payload format 2.0), which adds the CORS headers itself.
const DECKS = {
${DECKS.map((d) => `  ${d.id}: {
    id: '${d.id}',
    title: '${d.title}',
    cards: [${d.cards.length ? `\n${d.cards.map((c) => `      { ${Object.entries(c).map(([k, v]) => `${k}: ${jsValue(v)}`).join(', ')} },`).join('\n')}\n    ` : ''}],
  },`).join('\n')}
};

const json = (statusCode, data) => ({
  statusCode,
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(data),
});

export const handler = async (event) => {
  const id = event.pathParameters?.id;
  const deck = Object.hasOwn(DECKS, id) ? DECKS[id] : null;
  if (!deck) return json(404, { message: \`No deck called \${id}\` });
  return json(200, deck);
};
`;

export const FINAL = {
  'DeckView.jsx': DECKVIEW_5,
  'useDeck.js': USEDECK,
  'App.jsx': APP,
  'api.js': API_JS_VITE,
  'style.css': CSS,
};

// ---------------------------------------------------------------------------
// Checks. Feedback is plain text (no Markdown).
// ---------------------------------------------------------------------------

const stripComments = (text) => (text || '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
// The learner's own code: DeckView.jsx and useDeck.js
const codeOf = (files) => ['DeckView.jsx', 'useDeck.js'].map((p) => stripComments(files && files[p])).join('\n');

// React's warning for useEffect(async () => ...)
const ASYNC_EFFECT = /must not return anything besides a function/;
const asyncEffect = (result) => (result.console || []).some((l) => ASYNC_EFFECT.test(l.text));
const ASYNC_EFFECT_TIP = 'React warned in the console: an effect must not return anything besides a cleanup function. An async function always returns a Promise, so useEffect(async () => ...) gives React a Promise instead. Write the async function inside the effect and call it: useEffect(() => { async function load() { ... } load(); }, [deckId]).';
const RETURNED_PROMISE_TIP = 'React warned in the console: an effect must not return anything besides a cleanup function. Your effect returns the Promise from fetch: an arrow function without braces returns its value. Put braces around the body: useEffect(() => { fetch(...).then(...); }, [deckId]).';
const asyncEffectTip = (code) => (/\buseEffect\s*\(\s*async\b/.test(code) ? ASYNC_EFFECT_TIP : RETURNED_PROMISE_TIP);

// A request the effect's own cleanup aborted, shown as an error (Strict Mode aborts the first one on every open)
const ABORTED = /abort/i;
const abortedShown = (text) => `When the page opened it showed an error ("${text}") for a request your cleanup aborted. Strict Mode runs the effect, cleans it up and runs it again on purpose, so the first request is aborted every time the page opens. In .catch, do nothing when controller.signal.aborted is true (or error.name is 'AbortError'), and show only real failures.`;

const pageError = (result, stage) => {
  if (!result.loaded) return 'The page didn\'t load. Look at the first error in the console under the preview.';
  if (!result.errors.length) return null;
  const text = result.errors[0].text;
  const first = text.split('\n')[0];
  if (/AbortError|operation was aborted|signal is aborted/i.test(text)) {
    return `The page has an error: ${first} A request your cleanup aborted rejects with an AbortError, and nothing caught it. Catch it, and do nothing for a request you aborted yourself: .catch((error) => { if (error.name !== 'AbortError') ... }), or check controller.signal.aborted.`;
  }
  if (/reading '(length|map|title|cards)'/.test(text) && stage < 3) {
    return `The page has an error: ${first} DeckView kept something that isn't a deck. The API's answer is JSON text, { id, title, cards }: read it with response.json() and keep what that gives.`;
  }
  if (/reading '(length|map|title|cards)'/.test(text)) {
    return `The page has an error: ${first} The page treated an answer as a deck when it wasn't one. An error status (503) is still an answer, so fetch doesn't reject: check response.ok and throw before reading the JSON, and show the error instead of the deck.`;
  }
  if (/Failed to fetch/.test(text)) {
    return `The page has an error: ${first} A request got no answer, and nothing caught it. Check the address: ${urlOf('storage')} for the first deck.`;
  }
  if (/Maximum update depth exceeded/.test(text)) {
    return `The page has an error: ${first} An effect sets state on every render: give it a dependency array, [deckId].`;
  }
  return `The page has an error: ${text}`;
};
const unread = (probe, probeError) => (probeError || !probe ? `The check couldn't read the page (${probeError || 'no answer'}). Run the page and try again.` : null);

const EFFECT_CALL = /\buseEffect\s*\(/;
const effectCalls = (code) => (code.match(/\buse(Layout)?Effect\s*\(/g) || []).length;
const fetchCalls = (code) => (code.match(/\bfetch\s*\(/g) || []).length;
const HAS_DEPS = /\}\s*,\s*\[[^\]]*\]\s*\)/;
const loopFeedback = (n, code) => {
  const lead = `The page asked the API ${n} more times in a quarter of a second, and it keeps asking.`;
  if (!EFFECT_CALL.test(code)) {
    return `${lead} fetch is in DeckView's body, so it runs on every render, and its answer (setDeck) renders DeckView again: a loop. Put it in an effect, useEffect(() => { ... }, [deckId]), which runs after rendering and only when deckId changed.`;
  }
  if (!HAS_DEPS.test(code)) {
    return `${lead} The effect has no dependency array, so it runs after every render, and every answer renders again: a loop. Give it one: useEffect(() => { ... }, [deckId]).`;
  }
  return `${lead} Something in the effect's dependency array changes on every render, like an object, an array or a function made while rendering, or the deck the effect itself sets. List only what the request needs: [deckId].`;
};

const sameRows = (rows, id) => (rows || []).join() === IDS[id].join();

// The checks' copy of the page reads it the same way at every stage. `stage` picks
// what it tries: 1 a deck and a switch, 2 a switch while a slow answer is on its
// way, 3 loading, error and empty states, 4 and 5 a timeout and Try again.
const probeFor = (stage) => `const API = ${JSON.stringify(API)};
const TITLES = ${JSON.stringify(TITLES)};
const log = practice.fetchLog;
const asked = (id) => log.filter((e) => e.url.replace(/[?#].*$/, '') === API + '/decks/' + id).length;
const look = () => ({
  title: practice.text('h2'),
  status: practice.text('.status'),
  error: practice.text('.error'),
  rows: practice.all('ul.card-list > li').map((li) => li.dataset.id),
  count: practice.text('.count'),
  retry: practice.exists('#retry'),
});
const shows = (id) => () => practice.text('h2') === TITLES[id];
const failed = () => practice.exists('.error');
const pick = (id) => practice.click('#deck-' + id);
// Ten times shorter time limits on this copy of the page: 5 s takes half a second
const realTimeout = AbortSignal.timeout;
AbortSignal.timeout = (ms) => realTimeout.call(AbortSignal, Math.max(1, Math.round(ms / 10)));
${stage >= 4 ? `// A time limit made with setTimeout and abort() too (5 s or more; the probe's own waits are shorter)
const realSetTimeout = window.setTimeout;
window.setTimeout = (fn, ms, ...args) => realSetTimeout(fn, ms >= 5000 ? Math.round(ms / 10) : ms, ...args);
` : ''}const s = { stage: ${stage} };
${stage === 2 ? `// Pick Compute and messaging while Storage and data is still on its way
s.early = !shows('storage')();
await pick('compute');
s.switched = !!(await practice.until(shows('compute'), 1500));
await practice.wait(900);
s.afterRace = look();
s.asked = { storage: asked('storage'), compute: asked('compute') };
await practice.settle();
return s;` : `// Every error the page shows while it opens: one that flashes by is seen too
const opening = [];
const noteError = () => {
  const e = practice.text('.error');
  if (e && !opening.includes(e)) opening.push(e);
};
noteError();
const watcher = new MutationObserver(noteError);
watcher.observe(document.body, { subtree: true, childList: true, characterData: true });
s.loaded = !!(await practice.until(shows('storage'), 2500));
watcher.disconnect();
noteError();
s.opening = opening;
s.first = { look: look(), asked: asked('storage') };
s.urls = [...new Set(log.map((e) => e.url))].slice(0, 5);
const before = log.length;
await practice.wait(250);
s.loop = log.length - before;
if (!s.loaded || s.loop > 2) return s;
${stage === 1 ? `await pick('compute');
s.switched = !!(await practice.until(shows('compute'), 1500));
s.compute = { look: look(), asked: asked('compute') };` : ''}${stage === 3 ? `await pick('compute');
s.switching = look();
s.switched = !!(await practice.until(shows('compute'), 1500));
s.compute = look();
await pick('security');
await practice.until(() => failed() || shows('security')(), 1500);
await practice.wait(150);
s.security = look();
await pick('networking');
await practice.until(() => failed() || shows('networking')(), 1500);
await practice.wait(150);
s.networking = look();
await pick('mine');
await practice.until(() => /no cards/i.test(practice.text('.status') || ''), 1500);
s.mine = look();
await pick('storage');
await practice.until(shows('storage'), 1500);
s.back = look();` : ''}${stage >= 4 ? `await pick('security');
await practice.until(failed, 1500);
s.security = look();
if (s.security.retry) {
  await practice.click('#retry');
  s.retrying = { look: look(), asked: asked('security') };
  await practice.until(shows('security'), 1500);
  await practice.wait(100);
  s.retried = look();
}
await pick('networking');
s.waiting = look();
await practice.until(failed, 2500);
s.timeout = look();
if (s.timeout.retry) {
  await practice.click('#retry');
  await practice.until(shows('networking'), 1500);
  s.timeoutRetried = look();
}
await pick('compute');
await practice.until(shows('compute'), 1500);
s.compute = look();` : ''}
s.end = log.length;
return s;`}`;

// The checks every stage shares: the page runs, loads the first deck once (twice in
// Strict Mode), and doesn't ask again on its own
const checkStart = ({ result, probe, probeError, files }, stage) => {
  const code = codeOf(files);
  // React's own warning first: the error it leads to (destroy is not a function) says less
  if (result.loaded && asyncEffect(result)) return asyncEffectTip(code);
  // Another address than the deck's: say so before the error it leads to
  if (probe && probe.first && !probe.first.asked && probe.urls.length && probe.urls.every((u) => !u.startsWith(`${API}/decks/`))) {
    return `The page asked for ${probe.urls[0]}, not for the deck. The address is API_URL, then /decks/ and the deck's id: ${urlOf('storage')} for the first deck.`;
  }
  const err = pageError(result, stage) || unread(probe, probeError);
  if (err) return err;
  const s = probe;
  if (s.stage === 2) return null;
  if (s.loop > 2) return loopFeedback(s.loop, code);
  const aborted = [...(s.opening || []), s.first.look.error || ''].find((e) => ABORTED.test(e));
  if (aborted) return abortedShown(aborted);
  if (!s.loaded) {
    if (!s.first.asked) return 'The page never asked the API for the deck. Call fetch in an effect: useEffect(() => { fetch(`${API_URL}/decks/${deckId}`) ... }, [deckId]).';
    const where = s.first.look.status || s.first.look.error;
    return `The API answered, but the deck's title, "${TITLES.storage}", never showed in the <h2>${where ? ` (the page shows "${where}")` : ''}. Read the answer with response.json() and keep it with setDeck(data): it is { id, title, cards }.`;
  }
  if (s.first.asked > 2) {
    const lead = `When the page opened it asked for the first deck ${s.first.asked} times. In development, Strict Mode runs every effect twice when a component appears, so 2 is expected.`;
    if (fetchCalls(code) > 1 || effectCalls(code) > 1) return `${lead} More means more than one effect (or more than one fetch) asks for the same deck: keep one effect with one fetch per deckId.`;
    return `${lead} More means the effect runs again after it set the deck: list only deckId in its dependency array.`;
  }
  if (s.first.asked === 1 && /\buseRef\b/.test(code)) {
    return 'The page asked for the first deck only once: a ref stops Strict Mode\'s second run. The React docs advise against that: it hides the extra request in development but not the bug it is there to show. Let the effect run twice, and make it harmless with a cleanup function.';
  }
  return null;
};

const checkFirst = (args) => {
  const start = checkStart(args, 1);
  if (start) return start;
  const s = args.probe;
  if (!s.switched) {
    if (!s.compute.asked) return `Picking "${TITLES.compute}" didn't ask the API for it. The effect ran only when DeckView first appeared: deckId is missing from its dependency array. List it: [deckId].`;
    return `The page asked for "${TITLES.compute}", but its title never showed. Keep the new answer with setDeck(data).`;
  }
  if (!sameRows(s.compute.look.rows, 'compute')) return `After picking "${TITLES.compute}" the list should show its ${IDS.compute.length} cards. Pass deck.cards to <CardList cards={...} />.`;
  if (!/\buse(Layout)?Effect\s*\(/.test(codeOf(args.files))) {
    return 'The page works, but the fetch isn\'t in an effect. Rendering, and hooks such as useMemo that run while rendering, must only work out what to show: asking the API is a side effect, so it belongs in useEffect(() => { ... }, [deckId]).';
  }
  // One request per switch; two when DeckView is mounted again (key={deckId}), as Strict Mode runs a new component's effects twice
  if (s.compute.asked > 2) {
    return `Picking "${TITLES.compute}" asked the API for it ${s.compute.asked} times. More than one effect (or more than one fetch) asks for the same deck: keep one effect with one fetch per deckId.`;
  }
  return true;
};

const checkRace = (args) => {
  const start = checkStart(args, 2);
  if (start) return start;
  const s = args.probe;
  if (!s.early) return 'The check couldn\'t pick another deck while the first was still loading. Run the page and press Check again.';
  if (!s.switched) return `Picking "${TITLES.compute}" should show it. Keep deckId in the effect's dependency array.`;
  if (s.afterRace.title === TITLES.storage) {
    return `You picked "${TITLES.compute}" while "${TITLES.storage}" was still on its way. Its answer arrived later and replaced the deck you picked: the page shows "${TITLES.storage}" now. Return a cleanup function from the effect that makes the old answer be ignored: let ignore = false; ... if (!ignore) setDeck(data); ... return () => { ignore = true; };. An AbortController that aborts the request works too.`;
  }
  if (s.afterRace.title !== TITLES.compute || !sameRows(s.afterRace.rows, 'compute')) {
    return `After the slow answer came in, the page should still show "${TITLES.compute}" and its cards. It shows ${JSON.stringify(s.afterRace.title || s.afterRace.status)}.`;
  }
  return true;
};

// State that only repeats the deck's length: its set function is handed a .length
const NUMBER_STATE = /const\s*\[\s*(\w+)\s*,\s*(\w+)\s*\]\s*=\s*useState\(/g;
const mirroredCount = (code) => {
  for (const [, name, setter] of code.matchAll(NUMBER_STATE)) {
    if (new RegExp(`\\b${setter}\\([^;]*\\.length\\b`).test(code)) return name;
  }
  return null;
};

const LOADING = /loading/i;
const isLoading = (look) => LOADING.test(look.status || '') && !look.error && !look.rows.length;

const checkSecurityError = (look) => {
  if (look.error) {
    if (!/503/.test(look.error)) return `The Security deck's API answered 503. The error should say so: put response.status in the message, like "The API answered 503." It says "${look.error}".`;
    return null;
  }
  if (LOADING.test(look.status || '')) {
    return 'The Security deck\'s API answered 503 a moment ago, and the page still says Loading…. An error must end the loading too: keep the error when it comes (in .catch, or a catch block), not only the deck when it comes. fetch doesn\'t reject on an error status, so check response.ok and throw.';
  }
  return 'The Security deck\'s API answers 503 Service Unavailable. The page should show <p className="error"> with the status number. fetch doesn\'t reject on an error status: check response.ok and throw an Error that says response.status, then show it.';
};

const staleError = (error) => `After an error, the next deck loaded fine, but the old error is still on screen ("${error}"): a new answer must replace it. Keep one answer per deck, the deck or the error, rather than two pieces of state that can both be set.`;

const checkStates = (args) => {
  const start = checkStart(args, 3);
  if (start) return start;
  const s = args.probe;
  const code = codeOf(args.files);
  const mirrored = mirroredCount(code);
  if (mirrored) {
    return `${mirrored} is state that an effect copies from the deck. It is one render behind (the page shows the old count first) and it is code to keep in step. Compute it while rendering instead: deck.cards.length.`;
  }
  if (s.switching.title === TITLES.storage || sameRows(s.switching.rows, 'storage')) {
    return `After picking "${TITLES.compute}", "${TITLES.storage}" stayed on screen until the new deck arrived. While deckId's deck is on its way, show Loading…. One way: keep which deck an answer is for, { deckId, deck }, and show Loading… while it isn't deckId.`;
  }
  if (!isLoading(s.switching)) return `While "${TITLES.compute}" is on its way the page should say Loading… in <p className="status">. It shows ${JSON.stringify(s.switching.status || s.switching.error || s.switching.title)}.`;
  if (!s.switched || !sameRows(s.compute.rows, 'compute')) return `After Loading…, "${TITLES.compute}" and its cards should show.`;
  if (s.compute.count !== `${IDS.compute.length} cards`) return `The count should say "${IDS.compute.length} cards" for "${TITLES.compute}". It says ${JSON.stringify(s.compute.count)}: show deck.cards.length in <p className="count">.`;
  const security = checkSecurityError(s.security);
  if (security) return security;
  if (!s.networking.error) {
    if (LOADING.test(s.networking.status || '')) return 'The Networking deck\'s server answers 200 with a web page, not JSON, and the page still says Loading…. response.json() rejects with a SyntaxError: catch it, and show the error.';
    return 'The Networking deck\'s server answers 200 with a web page, not JSON. response.json() rejects with a SyntaxError: catch it and show <p className="error">.';
  }
  if (s.mine.error && s.mine.error === s.networking.error) return staleError(s.mine.error);
  if (!/no cards/i.test(s.mine.status || '')) {
    return `"${TITLES.mine}" has no cards yet. The page should say so in <p className="status">This deck has no cards yet.</p>, not show an empty list. It shows ${JSON.stringify(s.mine.status || s.mine.error || s.mine.title || 'nothing')}.`;
  }
  if (s.back.error || s.back.title !== TITLES.storage) {
    if (s.back.error) return staleError(s.back.error);
    return `After an error, picking "${TITLES.storage}" (which loads fine) should show it. It shows ${JSON.stringify(s.back.status || s.back.title)}.`;
  }
  return true;
};

const checkRetry = (args) => {
  const start = checkStart(args, 4);
  if (start) return start;
  const s = args.probe;
  const security = checkSecurityError(s.security);
  if (security) return security;
  if (!s.security.retry) return 'Under the error, add a Try again button with id="retry".';
  if (s.retrying.asked < 2) {
    return 'Try again didn\'t ask the API again. Keep an attempt number in state, add one in the button\'s handler (setAttempt((n) => n + 1)), and list it in the effect\'s dependencies: [deckId, attempt].';
  }
  if (s.retrying.look.error) {
    return 'While Try again asks the API, the page still shows the old error. Forget it in the button\'s handler, where the click happens (setResult(null) before setAttempt), so the page says Loading… again.';
  }
  if (s.retried.title !== TITLES.security) {
    if (s.retried.error) return `The second try got the deck, but the page still shows the error ("${s.retried.error}"). A new answer must replace the error.`;
    return `After Try again the API answered with the deck: "${TITLES.security}" should show. It shows ${JSON.stringify(s.retried.status)}.`;
  }
  if (!isLoading(s.waiting)) return 'While the Networking deck is on its way the page should say Loading….';
  if (!s.timeout.error) {
    return 'The Networking deck\'s API doesn\'t answer, and the page waits for ever. Give fetch a time limit, fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) }), and show the error when it fires: fetch rejects with an error named TimeoutError.';
  }
  if (!s.timeout.retry) return 'After a timeout, Try again should be there too: it is under every error.';
  if (!s.timeoutRetried || s.timeoutRetried.title !== TITLES.networking) return `The second try for Networking answers at once: after Try again, "${TITLES.networking}" should show.`;
  if (s.compute.title !== TITLES.compute || !sameRows(s.compute.rows, 'compute')) return `Picking "${TITLES.compute}" after all that should show it and its cards.`;
  return true;
};

// useDeck.js defines useDeck and exports it, in any of the usual ways
const exportsUseDeck = (hook) => {
  const defined = /\bfunction\s+useDeck\b|\b(const|let|var)\s+useDeck\s*=/.test(hook);
  return /\bexport\s+(default\s+)?(async\s+)?function\s+useDeck\b/.test(hook)
    || /\bexport\s+(const|let|var)\s+useDeck\s*=/.test(hook)
    || (defined && (/\bexport\s+default\s+useDeck\b/.test(hook) || /\bexport\s*\{[^}]*\buseDeck\b[^}]*\}/.test(hook)));
};

const checkHook = (args) => {
  const { files } = args;
  const hook = stripComments(files['useDeck.js']);
  const view = stripComments(files['DeckView.jsx']);
  if (!exportsUseDeck(hook)) return 'In useDeck.js, export a function called useDeck: export function useDeck(deckId) { ... }.';
  if (!/\buseDeck\s*\(/.test(view)) return 'DeckView should call the hook: const { deck, error, loading, retry } = useDeck(deckId);.';
  if (/\buseEffect\s*\(|\bfetch\s*\(/.test(view)) return 'DeckView still loads the deck itself. Move the effect, its state and retry into useDeck, so DeckView only shows what the hook returns.';
  return checkRetry(args);
};

// ---------------------------------------------------------------------------

const tutorial = {
  slug: 'data-from-api',
  number: 3,
  title: 'Data from an API',
  situation: 'The flashcards live in a file inside the app, so every new card means a new release. The team moved the decks behind an HTTP API on AWS. Your page now has to ask for them: show something useful while they load, say clearly when the API fails or is slow, and never show the wrong deck when someone clicks quickly.',
  level: 'Intermediate',
  hours: 3,
  free: false,
  skills: ['useEffect', 'dependency arrays', 'effect cleanup', 'Strict Mode', 'race conditions', 'loading and error states', 'timeouts', 'custom hooks', 'Vite environment variables', 'CORS'],
  aws: ['API Gateway', 'Lambda'],
  overview: 'You\'ll load decks of flashcards from an HTTP API with an effect, make the effect safe when Strict Mode runs it twice and when answers arrive out of order, show honest loading, error and empty states with a timeout and a Try again button, and move it all into a custom hook. Then you\'ll put the deck API on your own AWS account, with CORS for your Vite app.',
  steps: [
    {
      id: 'why-effects',
      kind: 'read',
      title: 'Why an effect',
      minutes: 6,
      body: `JavaScript Tutorial 2's status dashboard fetched data and then called its own render functions (\`renderServices\`, \`renderAws\`) to update the page. In React you don't call render: a component **returns** what the page should look like, and React calls it whenever it needs to, maybe many times. So where does \`fetch\` go?

### Not in the component's body

\`\`\`jsx
function DeckView({ deckId }) {
  const [deck, setDeck] = useState(null);
  fetch(\`\${API_URL}/decks/\${deckId}\`)      // wrong: runs on every render
    .then((response) => response.json())
    .then((data) => setDeck(data));           // ...which renders again
  // ...
}
\`\`\`

Rendering must only work out what to show. Here each render asks the API, each answer sets state, and setting state renders again: the page asks for ever.

### In an effect

An **effect** is code React runs *after* it has put a render on the screen, to keep the component in step with something outside React: a server, a timer, the browser. Asking an API for the deck this component shows is exactly that:

\`\`\`jsx
import { useEffect, useState } from 'react';

useEffect(() => {
  fetch(\`\${API_URL}/decks/\${deckId}\`)
    .then((response) => response.json())
    .then((data) => setDeck(data));
}, [deckId]);
\`\`\`

The second argument, the **dependency array**, says when to run it again:

| You write | The effect runs |
|---|---|
| \`useEffect(fn)\` | after every render: with a fetch that sets state, a loop |
| \`useEffect(fn, [])\` | once, when the component appears |
| \`useEffect(fn, [deckId])\` | when it appears, and again whenever \`deckId\` changed |

React compares each dependency with its value at the last render (\`Object.is\`). List every prop and state the effect reads: forget \`deckId\` and picking another deck asks for nothing.

### async inside, not outside

\`useEffect(async () => { ... })\` looks natural, but an async function returns a Promise, and the only thing an effect may return is a cleanup function (next read step). React prints a warning. Put the async function inside and call it:

\`\`\`jsx
useEffect(() => {
  async function load() {
    const response = await fetch(\`\${API_URL}/decks/\${deckId}\`);
    setDeck(await response.json());
  }
  load();
}, [deckId]);
\`\`\`

\`.then\` or \`await\`: both are fine.`,
    },
    {
      id: 'first-effect',
      kind: 'try',
      runtime: 'react',
      title: 'Load the deck in an effect',
      minutes: 15,
      body: 'The page has five deck buttons. `App` keeps which one is picked, `deckId`, and passes it to `DeckView`, which only ever says **Loading…**. The API answers `GET /decks/{id}` with `{ id, title, cards }`, and `CardList` is Tutorial 2\'s.',
      task: `In \`DeckView.jsx\`, load the deck in an effect: fetch \`\${API_URL}/decks/\${deckId}\`, read the JSON and keep it with \`setDeck\`. Picking another deck loads that one. Then add \`console.log('asking for', deckId);\` at the top of the effect, run the page and look at the console under the preview: count how many times it asks when the page opens. (Remove the line afterwards if you like.)`,
      hint: '`` useEffect(() => { fetch(`${API_URL}/decks/${deckId}`).then((response) => response.json()).then((data) => setDeck(data)); }, [deckId]); ``',
      solution: { 'DeckView.jsx': DECKVIEW_1 },
      files: pageFiles(DECKVIEW_1_STARTER),
      scenario: { web: WEB.first },
      probe: probeFor(1),
      check: checkFirst,
      success: 'The page renders first, then the effect asks for the deck, and the answer renders it. Picking another deck changes `deckId`, so the effect runs again. When the page opened it asked twice: the next read step says why.',
    },
    {
      id: 'cleanup',
      kind: 'read',
      title: 'Twice in development, and answers that arrive late',
      minutes: 6,
      body: `In the last step the console said "asking for storage" twice when the page opened: two requests for the first deck. That's Strict Mode (\`main.jsx\` wraps \`App\` in it). In development it mounts each component, removes it and mounts it again: the effect runs, is **cleaned up**, and runs again. The React docs put the right question this way: not "how do I run it once" but "how do I make it work after remounting". In production it runs once.

Don't stop the second run with a \`useRef\` flag: the docs advise against it, because it hides the request without fixing the bug it was meant to show you.

### The bug: a late answer

The deck API is quick for some decks and slow for others. Click **Storage and data**, then at once **Compute and messaging**:

\`\`\`text
deckId "storage" → request A starts (slow)
deckId "compute" → request B starts (quick)
B answers → setDeck(compute)   the page shows Compute
A answers → setDeck(storage)   the page shows Storage. Wrong deck!
\`\`\`

Nothing says A's answer is out of date. That's a **race condition**, and it happens on real networks, where answers don't arrive in order.

### The cleanup function

An effect can **return a function**. React calls it before the effect runs again for new dependencies, and when the component goes away. It undoes what the effect started. For a request, it says "this answer no longer matters":

\`\`\`jsx
useEffect(() => {
  let ignore = false;
  fetch(\`\${API_URL}/decks/\${deckId}\`)
    .then((response) => response.json())
    .then((data) => {
      if (!ignore) setDeck(data);
    });
  return () => {
    ignore = true;
  };
}, [deckId]);
\`\`\`

Each run has its own \`ignore\`. Picking Compute cleans up the Storage run, so its answer is thrown away whenever it comes. This is also what makes Strict Mode's extra run harmless: its answer is ignored too. The React docs say two requests in development are nothing to worry about.

### Or abort the request

An **AbortController** cancels the request itself:

\`\`\`jsx
useEffect(() => {
  const controller = new AbortController();
  fetch(\`\${API_URL}/decks/\${deckId}\`, { signal: controller.signal })
    .then((response) => response.json())
    .then((data) => setDeck(data))
    .catch((error) => {
      if (error.name !== 'AbortError') throw error;
    });
  return () => controller.abort();
}, [deckId]);
\`\`\`

An aborted fetch **rejects** with an \`AbortError\`: catch it, or the console fills with errors, one for every deck you left. And never show it as an error on the page: Strict Mode aborts the first request every time the page opens.`,
    },
    {
      id: 'stale-answers',
      kind: 'try',
      runtime: 'react',
      title: 'Never show the wrong deck',
      minutes: 10,
      body: 'Here the **Storage and data** deck takes almost a second to answer, and the others are quick. Pick **Compute and messaging** while Storage is still loading, and watch what happens when Storage\'s answer comes in.',
      task: 'Return a cleanup function from the effect, so an answer for a deck you already left never replaces the deck you picked. An ignore flag or an AbortController: either works.',
      hint: '`let ignore = false;` at the top of the effect, `if (!ignore) setDeck(data);` when the answer comes, and `return () => { ignore = true; };` at the end.',
      solution: { 'DeckView.jsx': DECKVIEW_2 },
      files: pageFiles(DECKVIEW_2_STARTER),
      scenario: { web: WEB.race },
      probe: probeFor(2),
      check: checkRace,
      success: 'Each run of the effect cleans up after itself, so only the answer for the deck on screen counts. The same cleanup makes Strict Mode\'s double run harmless.',
    },
    {
      id: 'honest-states',
      kind: 'read',
      title: 'Loading, errors and empty decks',
      minutes: 7,
      body: `A page that loads data has more states than "here it is". Each one should look different:

| State | What the person sees |
|---|---|
| on its way | **Loading…** (also after picking another deck, never the old deck) |
| failed | what went wrong, and a way to try again |
| empty | "This deck has no cards yet", not a blank list |
| loaded | the deck |

### What counts as failed

From JavaScript Tutorial 2: \`fetch\` only **rejects** when the request fails: no answer came (a network error, a timeout), the address is malformed, or the browser refuses to hand over the answer (CORS, in the Build step). An error status is still an answer: \`fetch\` resolves, with \`response.ok\` false. And an answer that isn't JSON (a web page from a wrong address, say) makes \`response.json()\` reject with a \`SyntaxError\`. So:

\`\`\`jsx
fetch(url)
  .then((response) => {
    if (!response.ok) throw new Error(\`The API answered \${response.status}.\`);
    return response.json();
  })
  .then((deck) => { /* keep the deck */ })
  .catch((error) => { /* keep error.message: every failure lands here */ });
\`\`\`

Skip the \`ok\` check and the 503's error body, \`{ "message": "Service Unavailable" }\`, is treated as a deck: \`deck.cards\` is \`undefined\`, and the page crashes.

### Keep one answer, not three flags

A common start is three pieces of state, \`loading\`, \`error\` and \`deck\`, and an effect that begins with \`setLoading(true)\`. It works, but every path has to set all three: forget \`setLoading(false)\` after an error and the page says Loading… for ever; forget \`setError(null)\` and an old error stays next to a new deck. React's lint rule \`set-state-in-effect\` also flags "setting loading state synchronously" at the start of an effect.

Instead, keep **the last answer, and which deck it answers**:

\`\`\`jsx
const [result, setResult] = useState(null);   // { deckId, deck } or { deckId, error }

// in the effect, when the answer comes:
setResult({ deckId, deck });          // or { deckId, error: error.message }

// while rendering:
if (!result || result.deckId !== deckId) return <p className="status">Loading…</p>;
\`\`\`

"Loading" isn't stored at all: it's **computed**, an answer for another deck (or none yet) means this one is on its way. An answer is a deck or an error, never both, so nothing can contradict.

### Don't copy data with an effect

Tutorial 2 said: if you can compute it while rendering, don't keep it in state. That goes double for effects:

\`\`\`jsx
const [count, setCount] = useState(0);
useEffect(() => { if (deck) setCount(deck.cards.length); }, [deck]);   // no
const count = deck.cards.length;                                          // yes
\`\`\`

The effect version renders twice, shows the old count in between, and is one more thing to keep in step. Effects are for talking to the outside world, like the API, not for working out values from state you already have.`,
    },
    {
      id: 'loading-error-empty',
      kind: 'try',
      runtime: 'react',
      title: 'Loading, error and empty states',
      minutes: 20,
      body: 'Now each deck takes a moment. **Security**\'s API is down (503), **Networking**\'s server answers with a web page instead of JSON, and **Your own cards** has no cards yet. A teammate also added a card count.',
      task: `In \`DeckView.jsx\`:
- While a deck is on its way, also after picking another one, show \`<p className="status">Loading…</p>\`, not the deck before.
- When loading fails (an error status, or an answer that isn't JSON), show \`<p className="error">\` with what went wrong. For an error status, say the number: **The API answered 503.**
- For a deck without cards, show \`<p className="status">This deck has no cards yet.</p>\`.
- \`<p className="count">\` says how many cards the deck has, computed while rendering: no state, no effect.

Keep the cleanup from the last step.`,
      hint: 'Keep one answer: `const [result, setResult] = useState(null);`. In the effect, `` if (!response.ok) throw new Error(`The API answered ${response.status}.`); ``, then `setResult({ deckId, deck })` or, in `.catch`, `setResult({ deckId, error: error.message })` (both only if `!ignore`). While rendering: `if (!result || result.deckId !== deckId)` it\'s loading; then the error; then `deck.cards.length === 0`; then the deck.',
      solution: { 'DeckView.jsx': DECKVIEW_3 },
      files: pageFiles(DECKVIEW_3_STARTER),
      scenario: { web: WEB.states },
      probe: probeFor(3),
      check: checkStates,
      success: 'Four states, each one honest, and none of them can contradict another: "loading" is worked out from the answer you have, and an answer is either a deck or an error.',
    },
    {
      id: 'timeouts-and-retry',
      kind: 'read',
      title: 'Timeouts, Try again and polling',
      minutes: 6,
      body: `### A time limit

An API that never answers leaves the page on Loading… for ever. As in JavaScript Tutorial 2, give every request a limit:

\`\`\`jsx
fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) })
\`\`\`

When it fires, \`fetch\` rejects with an error named \`TimeoutError\`, and your \`.catch\` shows it: "The API took too long to answer."

If your effect also aborts on cleanup with an \`AbortController\`, a request has two reasons to stop. \`AbortSignal.any\` combines them; it aborts when the first one does, and its reason is that first signal's:

\`\`\`jsx
const controller = new AbortController();
const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(TIMEOUT_MS)]);
\`\`\`

In \`.catch\`, \`controller.signal.aborted\` tells you it was your cleanup (do nothing) and not the timeout (show it). With an ignore flag, \`AbortSignal.timeout\` alone is enough.

### Try again

Asking again is something the person **does**, so it starts in an event handler. The effect still does the fetching: give it one more dependency, an attempt number, and change it in the handler:

\`\`\`jsx
const [attempt, setAttempt] = useState(0);

useEffect(() => {
  // ...the same fetch...
}, [deckId, attempt]);

function retry() {
  setResult(null);              // forget the error: Loading… again
  setAttempt((n) => n + 1);     // a new attempt runs the effect again
}
\`\`\`

The handler clears the error itself, where the click happens. An effect that "notices" an error and resets it would be event work in the wrong place.

### Polling, briefly

To keep data fresh while it's on screen, like the dashboard's 30-second refresh, start a timer in an effect and stop it in the cleanup:

\`\`\`jsx
useEffect(() => {
  const timer = setInterval(() => setAttempt((n) => n + 1), 30000);
  return () => clearInterval(timer);
}, []);
\`\`\`

Without \`clearInterval\`, every remount (Strict Mode's included) leaves another timer running, and a component that's gone keeps asking.

### What teams use later

Loading states, caching, deduplicating requests and retries are a lot to write by hand in every component. The React docs suggest a framework's own data fetching, or a client-side cache such as TanStack Query, useSWR or React Router. They use effects like these underneath; knowing how they work is what this tutorial is for.`,
    },
    {
      id: 'timeout-and-retry',
      kind: 'try',
      runtime: 'react',
      title: 'A timeout and Try again',
      minutes: 15,
      body: '**Security** fails the first time and works on the second try. **Networking** doesn\'t answer at all the first time. (In the check\'s copy of the page, time limits run ten times faster, so 5 seconds takes half a second.)',
      task: `In \`DeckView.jsx\`:
- Give the request a time limit of \`TIMEOUT_MS\`, and show the error when it's reached.
- Under every error, a **Try again** button with \`id="retry"\` asks for the same deck again, showing **Loading…** (not the old error) while it does.`,
      hint: '`fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) })`. Then `const [attempt, setAttempt] = useState(0);`, add `attempt` to the dependency array, and `function retry() { setResult(null); setAttempt((n) => n + 1); }` for `<button id="retry" onClick={retry}>Try again</button>`.',
      solution: { 'DeckView.jsx': DECKVIEW_4 },
      files: pageFiles(DECKVIEW_4_STARTER),
      scenario: { web: WEB.retry },
      probe: probeFor(4),
      check: checkRetry,
      success: 'Every way a request can go wrong now ends in a message and a button, and a slow API can\'t keep the page waiting for ever.',
    },
    {
      id: 'custom-hook',
      kind: 'read',
      title: 'Your own hook: useDeck',
      minutes: 5,
      body: `\`DeckView\` now holds two jobs: getting a deck, and showing one. The getting part (two pieces of state, an effect, a handler) would be the same in any component that needs a deck. A **custom hook** gives it a name:

\`\`\`jsx
// useDeck.js
export function useDeck(deckId) {
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => { /* the fetch, with its cleanup */ }, [deckId, attempt]);
  function retry() { /* ... */ }

  const current = result && result.deckId === deckId ? result : null;
  return { deck: current?.deck ?? null, error: current?.error ?? null, loading: !current, retry };
}

// DeckView.jsx
const { deck, error, loading, retry } = useDeck(deckId);
\`\`\`

A custom hook is a plain function that calls other hooks. Two rules from the React docs:

- **Its name starts with \`use\` and a capital letter**: \`useDeck\`, not \`loadDeck\`. That's how you, and React's lint rules, can tell it calls hooks, so the linter can check it is only called at the top of a component, never inside an \`if\` or a loop.
- **It shares logic, not state.** Every component that calls \`useDeck\` gets its own \`result\` and \`attempt\`, as if it had written the \`useState\` calls itself. Two components showing the same deck each ask the API.

The component reads like what it shows: loading, error, empty, deck. The hook is the one place to change how decks are fetched, for example to add the sign-in token in Tutorial 4.`,
    },
    {
      id: 'use-deck',
      kind: 'try',
      runtime: 'react',
      title: 'Move it into useDeck',
      minutes: 15,
      body: 'The page works. Now make `DeckView` only about showing a deck.',
      task: `Write \`useDeck(deckId)\` in \`useDeck.js\` and export it: the state, the effect, the time limit and \`retry\` move there. It returns \`{ deck, error, loading, retry }\`. \`DeckView\` calls \`useDeck(deckId)\` and no longer has an effect or a \`fetch\` of its own. The page behaves exactly as before.`,
      hint: 'Move everything above `// No answer yet` (and `TIMEOUT_MS`, `messageFor`) into `export function useDeck(deckId) { ... }` with the imports it needs (`useEffect`, `useState`, `API_URL`). End it with `const current = result && result.deckId === deckId ? result : null; return { deck: current ? current.deck : null, error: current ? current.error : null, loading: !current, retry };`.',
      solution: { 'DeckView.jsx': DECKVIEW_5, 'useDeck.js': USEDECK },
      files: pageFiles(DECKVIEW_5_STARTER, [{ path: 'useDeck.js', starter: USEDECK_STARTER }]),
      scenario: { web: WEB.retry },
      probe: probeFor(5),
      check: checkHook,
      success: 'Same page, two clear jobs: `useDeck` gets a deck, `DeckView` shows one. Tutorial 4 adds the sign-in token in one place, the hook.',
    },
    {
      id: 'quiz',
      kind: 'quiz',
      title: 'Check yourself',
      minutes: 6,
      questions: [
        { q: 'Why not call `fetch` in a component\'s body?', options: ['fetch doesn\'t work in JSX files', 'It runs on every render, and the answer\'s setState renders again: it asks for ever', 'React blocks network requests while rendering', 'It only runs once'], answer: 1, explain: 'Rendering must only work out what to show. Talking to a server belongs in an effect, which runs after the render, when its dependencies changed.' },
        { q: 'An effect fetches the deck for `deckId` and has `[]` as its dependency array. What happens when another deck is picked?', options: ['The new deck loads', 'Nothing: the effect ran once, when the component appeared', 'React throws an error', 'The page reloads'], answer: 1, explain: 'An empty array means "only when the component appears". List what the effect reads: [deckId].' },
        { q: 'In development the Network tab shows two requests for the first deck. Why?', options: ['A bug in fetch', 'Strict Mode mounts the component, cleans it up and mounts it again, so the effect runs twice', 'The API answered 301', 'useState calls fetch'], answer: 1, explain: 'It\'s on purpose, to show effects that don\'t clean up. In production it runs once. With a cleanup function the extra request does no harm.' },
        { q: 'Someone picks Storage, then Compute before Storage answers. Storage\'s answer comes last. What stops it replacing Compute?', options: ['A longer timeout', 'A cleanup function that ignores the old answer (or aborts its request)', 'Listing more dependencies', 'useRef to run the effect once'], answer: 1, explain: 'React runs the cleanup of the Storage run before the Compute run starts, so `ignore` is true when Storage\'s answer arrives.' },
        { q: 'The API answers 503. What does `fetch` do?', options: ['Rejects with an error', 'Resolves with a Response whose `ok` is false', 'Retries by itself', 'Resolves with null'], answer: 1, explain: 'fetch only rejects when no answer came. Check `response.ok` and throw, so the error state shows.' },
        { q: 'Which is the problem with `useEffect(async () => { ... }, [deckId])`?', options: ['async functions can\'t call fetch', 'It returns a Promise, and an effect may only return a cleanup function', 'It runs twice in production', 'Nothing'], answer: 1, explain: 'Put an async function inside the effect and call it. React warns about the Promise in the console.' },
        { q: 'Where should Try again clear the old error?', options: ['In an effect that watches the error', 'In the button\'s click handler', 'In CardList', 'Nowhere: errors clear themselves'], answer: 1, explain: 'Trying again is caused by a click, so the work belongs in the handler. The effect, with the attempt number in its dependencies, does the fetching.' },
        { q: 'What does `.env.local` with `VITE_API_URL=...` do in a Vite app?', options: ['Keeps the address secret from visitors', 'Makes it available as import.meta.env.VITE_API_URL, written into the built JavaScript', 'Configures CORS on the API', 'Nothing until the API is deployed'], answer: 1, explain: 'Vite exposes VITE_ variables to the page by writing their values into the bundle. Fine for an address, never for a secret.' },
        { q: 'Your page on http://localhost:5174 gets "blocked by CORS policy" from an HTTP API that allows http://localhost:5173. What\'s wrong?', options: ['The Lambda function must add CORS headers', 'The origin includes the port: 5174 isn\'t an allowed origin', 'GET requests never work with CORS', 'The API needs an OPTIONS route'], answer: 1, explain: 'An origin is scheme, host and port. With CORS configured on an HTTP API, API Gateway answers preflights itself and ignores CORS headers from the function.' },
      ],
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards',
      minutes: 5,
      cards: [
        { id: 'react3-effect', front: 'Load data for `deckId` when a component appears and when `deckId` changes', back: '`useEffect(() => { fetch(...).then(...); }, [deckId]);`', tags: ['effects'], difficulty: 'easy' },
        { id: 'react3-deps', front: '`useEffect(fn)`, `useEffect(fn, [])`, `useEffect(fn, [a])`: when does each run?', back: 'After every render; once when the component appears; when it appears and whenever `a` changed (compared with Object.is).', tags: ['effects'], difficulty: 'medium' },
        { id: 'react3-strict', front: 'Why do effects run twice in development?', back: 'Strict Mode mounts, cleans up and mounts again, to show effects that don\'t clean up. Fix the cleanup; don\'t block the second run with a ref.', tags: ['effects', 'strict mode'], difficulty: 'medium' },
        { id: 'react3-ignore', front: 'Ignore an answer for a deck the person already left', back: '`let ignore = false;` ... `if (!ignore) setDeck(data);` ... `return () => { ignore = true; };`', tags: ['effects', 'races'], difficulty: 'medium' },
        { id: 'react3-abort', front: 'Abort a request in an effect\'s cleanup', back: '`const controller = new AbortController(); fetch(url, { signal: controller.signal }) ... return () => controller.abort();` and catch the AbortError.', tags: ['effects', 'fetch'], difficulty: 'hard' },
        { id: 'react3-ok', front: 'Turn an error status into an error', back: '`` if (!response.ok) throw new Error(`The API answered ${response.status}.`); ``: fetch doesn\'t reject on 4xx or 5xx.', tags: ['fetch'], difficulty: 'easy' },
        { id: 'react3-loading', front: 'Show Loading… without a loading state', back: 'Keep `{ deckId, deck }` or `{ deckId, error }` as the answer; it\'s loading while `result.deckId !== deckId`.', tags: ['state'], difficulty: 'hard' },
        { id: 'react3-timeout', front: 'Give up on a request after 5 seconds', back: '`fetch(url, { signal: AbortSignal.timeout(5000) })`: it rejects with a TimeoutError. With a cleanup controller too: `AbortSignal.any([controller.signal, AbortSignal.timeout(5000)])`.', tags: ['fetch'], difficulty: 'medium' },
        { id: 'react3-retry', front: 'Try again, the React way', back: 'An `attempt` number in state and in the effect\'s dependencies; the click handler clears the error and does `setAttempt((n) => n + 1)`.', tags: ['effects', 'events'], difficulty: 'medium' },
        { id: 'react3-hook', front: 'What makes a function a custom hook?', back: 'It calls hooks and its name is `use` plus a capital letter. Each component that calls it gets its own state.', tags: ['hooks'], difficulty: 'easy' },
        { id: 'react3-vite-env', front: 'Read the API address from `.env.local` in a Vite app', back: '`VITE_API_URL=https://...` in `.env.local`, `import.meta.env.VITE_API_URL` in code. Only `VITE_` names reach the page, and they end up in the bundle: no secrets.', tags: ['vite'], difficulty: 'medium' },
        { id: 'react3-cors', front: 'An HTTP API with CORS configured: who sends the CORS headers?', back: 'API Gateway: it answers preflight OPTIONS requests and adds the headers, and ignores CORS headers from the function.', tags: ['cors', 'api gateway'], difficulty: 'hard' },
      ],
    },
    {
      id: 'build',
      kind: 'build',
      title: 'Build it with your own API',
      minutes: 45,
      body: `Put the deck API on your AWS account and point Tutorial 2's Vite app at it.

**Why an API, and not a JSON file in S3?** A file in a bucket would work for reading, but the bucket would have to be readable by everyone (S3 blocks public access by default, for good reasons), and a file can't check who is asking. An **API Gateway HTTP API** in front of a small **Lambda** function is what Tutorial 4 protects with a sign-in token, and it's the same kind of API you built in JavaScript Tutorial 3. Tutorial 5 puts the app itself in S3 the right way, behind CloudFront.

You need the AWS command line set up as in *Start here*, and Tutorial 2's project in \`~/aws-study-projects/react/flashcards\`.

**1. Your account's details**, in a new terminal:

\`\`\`sh
REGION=$(aws configure get region)
ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
echo "$REGION $ACCOUNT"
\`\`\`

If \`REGION\` is empty, set it: \`REGION=us-east-1\`. These variables live in this terminal window only: in a new one, run this step again.

**2. The function.** Make a folder for it:

\`\`\`sh
mkdir -p ~/aws-study-projects/react/deck-api
cd ~/aws-study-projects/react/deck-api
\`\`\`

Save **index.mjs** (download below) in it. It answers \`GET /decks/{id}\` with a deck, or \`404\` for a deck it doesn't have. Then a role that only lets it write its logs, and the function itself on Node.js 24:

\`\`\`sh
cat > trust.json <<'EOF'
{
  "Version": "2012-10-17",
  "Statement": [
    { "Effect": "Allow", "Principal": { "Service": "lambda.amazonaws.com" }, "Action": "sts:AssumeRole" }
  ]
}
EOF
aws iam create-role --role-name flashcards-decks-role --assume-role-policy-document file://trust.json
aws iam attach-role-policy --role-name flashcards-decks-role \\
  --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole
\`\`\`

Wait 10 seconds (a new role takes a moment to reach Lambda), then:

\`\`\`sh
zip function.zip index.mjs
aws lambda create-function --function-name flashcards-decks \\
  --runtime nodejs24.x --handler index.handler --timeout 5 \\
  --role "arn:aws:iam::\${ACCOUNT}:role/flashcards-decks-role" \\
  --zip-file fileb://function.zip
\`\`\`

If it says the role "cannot be assumed by Lambda", wait 10 seconds and run it again.

**3. The API, with CORS for your Vite app.** The browser only lets a page on \`http://localhost:5173\` read the API's answers if the API says that origin may. On an HTTP API you configure that on the API, and API Gateway adds the headers (and answers preflight requests) itself; it ignores CORS headers from the function ([API Gateway docs](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-cors.html), read 2026-12-01):

\`\`\`sh
cat > cors.json <<'EOF'
{ "AllowOrigins": ["http://localhost:5173"], "AllowMethods": ["GET"], "MaxAge": 300 }
EOF
API_ID=$(aws apigatewayv2 create-api --name flashcards-deck-api --protocol-type HTTP \\
  --cors-configuration file://cors.json --query ApiId --output text)
INTEGRATION_ID=$(aws apigatewayv2 create-integration --api-id "$API_ID" \\
  --integration-type AWS_PROXY --payload-format-version 2.0 \\
  --integration-uri "arn:aws:lambda:\${REGION}:\${ACCOUNT}:function:flashcards-decks" \\
  --query IntegrationId --output text)
aws apigatewayv2 create-route --api-id "$API_ID" --route-key 'GET /decks/{id}' \\
  --target "integrations/$INTEGRATION_ID"
aws apigatewayv2 create-stage --api-id "$API_ID" --stage-name '$default' --auto-deploy \\
  --default-route-settings ThrottlingBurstLimit=10,ThrottlingRateLimit=5
aws lambda add-permission --function-name flashcards-decks \\
  --statement-id allow-deck-api --action lambda:InvokeFunction \\
  --principal apigateway.amazonaws.com \\
  --source-arn "arn:aws:execute-api:\${REGION}:\${ACCOUNT}:\${API_ID}/*/GET/decks/*"
API_URL="https://$API_ID.execute-api.$REGION.amazonaws.com"
echo "$API_URL"
\`\`\`

There's no \`AllowHeaders\` yet: a plain \`GET\` with no extra headers needs no preflight. Tutorial 4 sends a sign-in token in an \`Authorization\` header and adds it.

**4. Try it with curl**, a deck, a missing deck, and the CORS header the browser looks for:

\`\`\`sh
curl -i "$API_URL/decks/storage"
curl -i "$API_URL/decks/nope"
curl -s -D - -o /dev/null -H 'Origin: http://localhost:5173' "$API_URL/decks/storage"
\`\`\`

The first answers \`200\` and the deck, the second \`404\`, and the third shows \`access-control-allow-origin: http://localhost:5173\`.

**5. The app's files.** In Tutorial 2's project, save the downloads below into \`src\`: \`DeckView.jsx\` and \`useDeck.js\` are new, \`App.jsx\` and \`style.css\` replace Tutorial 2's, and your own \`CardList.jsx\` stays as it is (DeckView doesn't pass \`known\`, so no card is marked). The other components stay too, unused for now. And \`api.js\` reads the address from an **environment variable**:

\`\`\`api.js
export const API_URL = import.meta.env.VITE_API_URL;
\`\`\`

**6. The address in \`.env.local\`.** In the same terminal (it still has \`API_URL\`):

\`\`\`sh
cd ~/aws-study-projects/react/flashcards
echo "VITE_API_URL=$API_URL" > .env.local
grep -qx '\\*.local' .gitignore || echo '*.local' >> .gitignore
\`\`\`

Vite only gives the page variables whose names start with \`VITE_\`, and \`*.local\` files stay out of git (the last line makes sure \`.gitignore\` says so). Vite reads \`.env\` files when it starts: after changing one, restart \`npm run dev\` ([vite.dev](https://vite.dev/guide/env-and-mode), read 2026-12-01).

**7. Run it:**

\`\`\`sh
npm run dev
\`\`\`

Open \`http://localhost:5173\`. The decks come from your API. In the browser's developer tools, the **Network** tab shows two requests for the first deck: that's Strict Mode in development. Pick decks quickly: never the wrong one. Press Ctrl+C to stop.

**8. See CORS refuse a page.** Start the app on another port:

\`\`\`sh
npm run dev -- --port 5174
\`\`\`

On \`http://localhost:5174\` your page shows its error state, and the console says the request was **blocked by CORS policy** because no \`Access-Control-Allow-Origin\` header is present. The browser doesn't tell JavaScript why (your page only sees a TypeError, such as "Failed to fetch" in Chrome), so read the console. \`http://localhost:5174\` is a different origin: the port counts. If Vite ever says port 5173 is in use and picks another, you'll see this same error: stop the other server. Press Ctrl+C.

**9. What a visitor can see.** Build the app and look for the address:

\`\`\`sh
npm run build
grep -l execute-api dist/assets/*.js
\`\`\`

The address is in the built JavaScript: \`VITE_\` values are written into the bundle, for anyone to read. An API address is fine there. A password, an AWS key or any other secret never is: secrets stay on the server, in Lambda's settings or Secrets Manager.

**Cost:** close to nothing. Lambda's free tier includes one million requests and 400,000 GB-seconds a month ([Lambda pricing](https://aws.amazon.com/lambda/pricing/)). An HTTP API costs $1.00 per million requests (the first 300 million a month, US East prices), and its free tier covers one million calls a month for up to 12 months; the same page says accounts made since July 15, 2025 get up to $200 in Free Tier credits ([API Gateway pricing](https://aws.amazon.com/api-gateway/pricing/), both read 2026-12-01). An API nobody calls costs nothing.

**Keep it for Tutorial 4**, which puts sign-in in front of it. **To clean up** when you're done:

\`\`\`sh
API_ID=$(aws apigatewayv2 get-apis --query "Items[?Name=='flashcards-deck-api'].ApiId" --output text)
aws apigatewayv2 delete-api --api-id "$API_ID"
aws lambda delete-function --function-name flashcards-decks
aws iam detach-role-policy --role-name flashcards-decks-role \\
  --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole
aws iam delete-role --role-name flashcards-decks-role
aws logs delete-log-group --log-group-name /aws/lambda/flashcards-decks
\`\`\``,
      downloads: [
        { label: 'Download index.mjs (the function)', filename: 'index.mjs', content: () => LAMBDA },
        { label: 'Download DeckView.jsx', filename: 'DeckView.jsx', content: () => FINAL['DeckView.jsx'] },
        { label: 'Download useDeck.js', filename: 'useDeck.js', content: () => FINAL['useDeck.js'] },
        { label: 'Download App.jsx', filename: 'App.jsx', content: () => FINAL['App.jsx'] },
        { label: 'Download api.js', filename: 'api.js', content: () => FINAL['api.js'] },
        { label: 'Download style.css', filename: 'style.css', content: () => FINAL['style.css'] },
      ],
      checklist: [
        'curl showed a deck (200), a missing deck (404) and the access-control-allow-origin header',
        'npm run dev shows the decks from my own API',
        'On port 5174 the console showed the CORS error, and the page its error state',
        '.env.local is not in git, and the address in it is the only thing it holds',
        'I know where the API is in my account, to clean it up after Tutorial 4',
      ],
    },
  ],
};

export default tutorial;
