// Test fixture, not a course: React steps written the way a React course's
// steps will be (runtime: 'react', Vite's file layout), run by react.test.js
// through the same harness as courses.test.js. Nothing imports this file
// outside the tests, so no build ships it.

export const MAIN = (ext) => `import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.${ext}';
import './style.css';

createRoot(document.getElementById('root')${ext === 'tsx' ? '!' : ''}).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
`;

export const HTML = (ext) => `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Flashcards</title>
</head>
<body>
  <div id="root"></div>
  <script type="module" src="/src/main.${ext}"></script>
</body>
</html>
`;

const CSS = `body { font-family: system-ui, sans-serif; margin: 1.5rem; }
.known { color: #1a7f37; font-weight: 600; }
`;

const pageFiles = (ext, app, extra = []) => [
  { path: `App.${ext}`, starter: app },
  ...extra,
  { path: `main.${ext}`, starter: MAIN(ext) },
  { path: 'index.html', starter: HTML(ext) },
  { path: 'style.css', starter: CSS },
];

const pageErrors = (result) => (result.errors.length ? `The page has an error: ${result.errors[0].text}` : null);
const unread = (probe, probeError) => (probeError || !probe ? `The check couldn't read the page (${probeError}).` : null);

// 1. State: a counter (JSX, useState) -----------------------------------------
const COUNTER_STARTER = `import { useState } from 'react';

export default function App() {
  let known = 0;
  return (
    <main>
      <h1>AWS flashcards</h1>
      <p id="score">Known: {known}</p>
      <button id="know" onClick={() => { known = known + 1; }}>I knew it</button>
    </main>
  );
}
`;
const COUNTER_SOLUTION = COUNTER_STARTER
  .replace('  let known = 0;', '  const [known, setKnown] = useState(0);')
  .replace('onClick={() => { known = known + 1; }}', 'onClick={() => setKnown(known + 1)}');

const counter = {
  id: 'counter',
  kind: 'try',
  runtime: 'react',
  title: 'State: make the button count',
  task: 'Clicking **I knew it** should add one to `Known:`. Keep the number in state.',
  hint: '`const [known, setKnown] = useState(0)`, then `setKnown(known + 1)`.',
  solution: COUNTER_SOLUTION,
  files: pageFiles('jsx', COUNTER_STARTER),
  scenario: {},
  probe: `const before = practice.text('#score');
await practice.click('#know');
await practice.click('#know');
await practice.click('#know');
return { before, after: practice.text('#score') };`,
  check: ({ result, probe, probeError }) => {
    if (!result.loaded) return 'The page didn\'t load.';
    const err = pageErrors(result) || unread(probe, probeError);
    if (err) return err;
    if (probe.before !== 'Known: 0') return `Before any click the page should say Known: 0. It says: ${probe.before}`;
    if (probe.after !== 'Known: 3') return `After three clicks the page should say Known: 3. It says: ${probe.after}. A plain variable starts again at every render: keep the number in state.`;
    return true;
  },
};

// 2. Data from an API: loading and error states -------------------------------
const DECK_STARTER = `import { useEffect, useState } from 'react';

function Deck({ url }) {
  const [cards, setCards] = useState([]);
  useEffect(() => {
    fetch(url)
      .then((res) => res.json())
      .then((data) => setCards(data.cards));
  }, [url]);
  return <ul>{cards.map((c) => <li key={c.id}>{c.front}</li>)}</ul>;
}

export default function App() {
  return (
    <main>
      <section id="aws"><Deck url="https://api.example.com/decks/aws" /></section>
      <section id="old"><Deck url="https://api.example.com/decks/old" /></section>
    </main>
  );
}
`;
const DECK_SOLUTION = `import { useEffect, useState } from 'react';

function Deck({ url }) {
  const [cards, setCards] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => {
    let ignore = false;
    fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(\`The API answered \${res.status}\`);
        return res.json();
      })
      .then((data) => { if (!ignore) setCards(data.cards); })
      .catch((e) => { if (!ignore) setError(e.message); });
    return () => { ignore = true; };
  }, [url]);
  if (error) return <p className="error">Couldn't load the cards: {error}</p>;
  if (!cards) return <p className="loading">Loading…</p>;
  return <ul>{cards.map((c) => <li key={c.id}>{c.front}</li>)}</ul>;
}

export default function App() {
  return (
    <main>
      <section id="aws"><Deck url="https://api.example.com/decks/aws" /></section>
      <section id="old"><Deck url="https://api.example.com/decks/old" /></section>
    </main>
  );
}
`;

const deck = {
  id: 'loading-and-errors',
  kind: 'try',
  runtime: 'react',
  title: 'Loading and error states',
  task: 'Show **Loading…** until the cards arrive, and **Couldn\'t load the cards** when the API answers with an error.',
  hint: 'Two more pieces of state: `cards` starts as `null` (still loading), `error` holds the message. Check `res.ok`.',
  solution: DECK_SOLUTION,
  files: pageFiles('jsx', DECK_STARTER),
  scenario: {
    web: {
      'https://api.example.com/decks/aws': { json: { cards: [{ id: 's3', front: 'Object storage' }, { id: 'ec2', front: 'Virtual servers' }] }, ms: 4000 },
      'https://api.example.com/decks/old': { status: 500, json: { message: 'Internal error' }, ms: 2000 },
    },
  },
  probe: `const loading = practice.text('#aws');
await practice.until(() => practice.all('#aws li').length === 2, 3000);
await practice.settle();
return { loading, cards: practice.all('#aws li').map((li) => li.textContent), old: practice.text('#old'), asked: practice.fetchLog.length };`,
  check: ({ result, probe, probeError }) => {
    const err = pageErrors(result) || unread(probe, probeError);
    if (err) return err;
    if (!/loading/i.test(probe.loading || '')) return `While the cards are on their way the deck should say Loading…. It shows: "${probe.loading}"`;
    if (probe.cards.length !== 2) return `Once the API answers, the deck should list its 2 cards. It lists ${probe.cards.length}.`;
    if (!/couldn't load/i.test(probe.old || '')) return `The second deck's API answers 500: it should say "Couldn't load the cards". It shows: "${probe.old}"`;
    return true;
  },
};

// 3. An effect that cleans up --------------------------------------------------
const POLL_STARTER = `import { useEffect, useState } from 'react';

function Status() {
  const [status, setStatus] = useState('loading…');
  useEffect(() => {
    const load = () => fetch('https://api.example.com/status')
      .then((res) => res.json())
      .then((data) => setStatus(data.status));
    load();
    setInterval(load, 1000);
  }, []);
  return <p id="status">API: {status}</p>;
}

export default function App() {
  const [open, setOpen] = useState(true);
  return (
    <main>
      <button id="toggle" onClick={() => setOpen(!open)}>{open ? 'Hide' : 'Show'} status</button>
      {open && <Status />}
    </main>
  );
}
`;
const POLL_SOLUTION = POLL_STARTER.replace(`    load();
    setInterval(load, 1000);
  }, []);`, `    load();
    const timer = setInterval(load, 1000);
    return () => clearInterval(timer);
  }, []);`);

const cleanup = {
  id: 'effect-cleanup',
  kind: 'try',
  runtime: 'react',
  title: 'An effect that cleans up',
  task: 'Hiding the status panel should stop the polling. Return a cleanup function from the effect.',
  hint: '`const timer = setInterval(load, 1000); return () => clearInterval(timer);`',
  solution: POLL_SOLUTION,
  files: pageFiles('jsx', POLL_STARTER),
  scenario: { web: { 'https://api.example.com/status': { json: { status: 'ok' }, ms: 50 } } },
  probe: `await practice.until(() => practice.text('#status') === 'API: ok', 2000);
await practice.wait(1100);
const whileOpen = practice.fetchLog.length;
await practice.click('#toggle');
const atClose = practice.fetchLog.length;
await practice.wait(2200);
return { whileOpen, afterClose: practice.fetchLog.length - atClose };`,
  check: ({ result, probe, probeError }) => {
    const err = pageErrors(result) || unread(probe, probeError);
    if (err) return err;
    if (probe.whileOpen < 2) return 'While the panel is open, the page should ask the API about once a second.';
    if (probe.afterClose > 0) return `After hiding the panel the page still asked the API ${probe.afterClose} more times. Return a cleanup function that clears the interval.`;
    return true;
  },
};

// 4. TypeScript: lift state up, no type errors ---------------------------------
export const CARD_LIST = `export interface Card { id: string; front: string }

interface Props {
  cards: Card[];
  known: string[];
  onKnow: (id: string) => void;
}

export function CardList({ cards, known, onKnow }: Props) {
  return (
    <ul>
      {cards.map((card) => (
        <li key={card.id} className={known.includes(card.id) ? 'known' : ''}>
          {card.front} <button data-id={card.id} onClick={() => onKnow(card.id)}>Known</button>
        </li>
      ))}
    </ul>
  );
}
`;
const LIFT_STARTER = `import { useState } from 'react';
import { CardList, type Card } from './CardList';

const CARDS: Card[] = [
  { id: 's3', front: 'Object storage' },
  { id: 'ec2', front: 'Virtual servers' },
  { id: 'lambda', front: 'Run code without servers' },
];

function Score() {
  const [known] = useState<string[]>([]);
  return <p id="score">{known.length} of {CARDS.length} known</p>;
}

export default function App() {
  return (
    <main>
      <Score />
      <CardList cards={CARDS} known={[]} onKnow={(id) => console.log('known', id)} />
    </main>
  );
}
`;
export const LIFT_SOLUTION = `import { useState } from 'react';
import { CardList, type Card } from './CardList';

const CARDS: Card[] = [
  { id: 's3', front: 'Object storage' },
  { id: 'ec2', front: 'Virtual servers' },
  { id: 'lambda', front: 'Run code without servers' },
];

function Score({ known }: { known: string[] }) {
  return <p id="score">{known.length} of {CARDS.length} known</p>;
}

export default function App() {
  const [known, setKnown] = useState<string[]>([]);
  const markKnown = (id: string) => setKnown((list) => (list.includes(id) ? list : [...list, id]));
  return (
    <main>
      <Score known={known} />
      <CardList cards={CARDS} known={known} onKnow={markKnown} />
    </main>
  );
}
`;

const lift = {
  id: 'lift-state',
  kind: 'try',
  runtime: 'react',
  title: 'Lift state up (TypeScript)',
  task: '`Score` and `CardList` both need the list of known cards. Keep it in `App`, pass it down, and give `CardList` a function that marks a card known. No type errors.',
  hint: '`const [known, setKnown] = useState<string[]>([])` in `App`; `<Score known={known} />`.',
  solution: { 'App.tsx': LIFT_SOLUTION },
  files: pageFiles('tsx', LIFT_STARTER, [{ path: 'CardList.tsx', starter: CARD_LIST }]),
  scenario: {},
  probe: `await practice.click('button[data-id="s3"]');
await practice.click('button[data-id="lambda"]');
await practice.click('button[data-id="lambda"]');
return { score: practice.text('#score'), marked: practice.all('li.known').length };`,
  check: ({ result, probe, probeError, diagnostics }) => {
    if (diagnostics.length) return `Fix the type errors first: ${diagnostics[0].text}`;
    const err = pageErrors(result) || unread(probe, probeError);
    if (err) return err;
    if (probe.marked !== 2) return `After marking two cards, two cards should show as known. ${probe.marked} do.`;
    if (probe.score !== '2 of 3 known') return `The score should say "2 of 3 known" (a card counts once). It says: ${probe.score}`;
    return true;
  },
};

// 5. A controlled input: filter the cards as you type ---------------------------
const FILTER_STARTER = `import { useState } from 'react';

const CARDS = ['Amazon S3', 'Amazon EC2', 'AWS Lambda', 'Amazon DynamoDB'];

export default function App() {
  const query = '';
  return (
    <main>
      <input id="q" placeholder="Filter" value={query} />
      <ul>{CARDS.map((c) => <li key={c}>{c}</li>)}</ul>
    </main>
  );
}
`;
const FILTER_SOLUTION = `import { useState } from 'react';

const CARDS = ['Amazon S3', 'Amazon EC2', 'AWS Lambda', 'Amazon DynamoDB'];

export default function App() {
  const [query, setQuery] = useState('');
  const shown = CARDS.filter((c) => c.toLowerCase().includes(query.toLowerCase()));
  return (
    <main>
      <input id="q" placeholder="Filter" value={query} onChange={(e) => setQuery(e.target.value)} />
      <ul>{shown.map((c) => <li key={c}>{c}</li>)}</ul>
    </main>
  );
}
`;

const filter = {
  id: 'controlled-input',
  kind: 'try',
  runtime: 'react',
  title: 'Filter as you type',
  task: 'Typing in the box should keep only the cards that contain the text.',
  hint: 'Keep the text in state, set it in `onChange`, and filter the list with it.',
  solution: FILTER_SOLUTION,
  files: pageFiles('jsx', FILTER_STARTER),
  scenario: {},
  probe: `await practice.type('#q', 'amazon');
const amazon = practice.all('li').length;
await practice.type('#q', 'lambda');
return { amazon, lambda: practice.all('li').map((li) => li.textContent), value: practice.$('#q').value };`,
  check: ({ result, probe, probeError }) => {
    const err = pageErrors(result) || unread(probe, probeError);
    if (err) return err;
    if (probe.value !== 'lambda') return `The box should keep what was typed. After typing "lambda" it shows "${probe.value}": set the state in onChange.`;
    if (probe.amazon !== 3 || probe.lambda.join() !== 'AWS Lambda') return `"amazon" should leave 3 cards and "lambda" 1. They leave ${probe.amazon} and ${probe.lambda.length}.`;
    return true;
  },
};

const tutorial = {
  slug: 'react-fixture',
  number: 1,
  title: 'React runtime fixture',
  situation: 'Steps that exercise the React practice runtime in the engine\'s tests.',
  level: 'Test',
  hours: 1,
  free: true,
  steps: [counter, deck, cleanup, lift, filter],
};

export default tutorial;
