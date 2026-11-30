// THROWAWAY: three React steps for the runtime trial (counter, lifted state in
// TSX, an effect that must clean up). Same step shape as runtime: 'web'; the
// engine treats a page with .jsx/.tsx files as a React page.

const MAIN = (ext) => `import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.${ext}';
import './style.css';

createRoot(document.getElementById('root')${ext === 'tsx' ? '!' : ''}).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
`;

const HTML = (ext) => `<!doctype html>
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
button { font: inherit; padding: .4rem .8rem; margin-right: .4rem; }
.known { color: #1a7f37; font-weight: 600; }
`;

const files = (ext, app, extra = []) => [
  { path: `App.${ext}`, starter: app },
  ...extra,
  { path: `main.${ext}`, starter: MAIN(ext) },
  { path: 'index.html', starter: HTML(ext) },
  { path: 'style.css', starter: CSS },
];

// ---------------------------------------------------------------------------
// 1. Counter (JSX, useState)
// ---------------------------------------------------------------------------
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
const COUNTER_SOLUTION = `import { useState } from 'react';

export default function App() {
  const [known, setKnown] = useState(0);
  return (
    <main>
      <h1>AWS flashcards</h1>
      <p id="score">Known: {known}</p>
      <button id="know" onClick={() => setKnown(known + 1)}>I knew it</button>
    </main>
  );
}
`;

// ---------------------------------------------------------------------------
// 2. Lift state up (TSX): the score and the cards share one list
// ---------------------------------------------------------------------------
const CARD_LIST = `export interface Card { id: string; front: string }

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
const LIFT_SOLUTION = `import { useState } from 'react';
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

// ---------------------------------------------------------------------------
// 3. An effect that cleans up: poll the status API while the panel is open
// ---------------------------------------------------------------------------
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

const noErrors = (result) => (result.errors.length ? `The page has an error: ${result.errors[0].text}` : null);

const tutorial = {
  slug: 'react-trial',
  number: 1,
  title: 'React runtime trial',
  situation: 'Throwaway steps that exercise the React practice runtime.',
  level: 'Trial',
  hours: 1,
  free: true,
  steps: [
    {
      id: 'counter',
      kind: 'try',
      runtime: 'web',
      title: 'State: make the button count',
      task: 'Clicking **I knew it** should add one to `Known:`. Use `useState`.',
      hint: '`const [known, setKnown] = useState(0)`, then `setKnown(known + 1)`.',
      solution: COUNTER_SOLUTION,
      files: files('jsx', COUNTER_STARTER),
      scenario: {},
      probe: `const before = practice.text('#score');
await practice.click('#know');
await practice.click('#know');
await practice.click('#know');
const after = await practice.until(() => practice.text('#score') === 'Known: 3' && practice.text('#score'), 1000) || practice.text('#score');
return { before, after };`,
      check: ({ result, probe, probeError }) => {
        if (!result.loaded) return 'The page didn\'t load.';
        const err = noErrors(result); if (err) return err;
        if (probeError || !probe) return `The check couldn't read the page (${probeError}).`;
        if (probe.before !== 'Known: 0') return `Before any click the page should say Known: 0. It says: ${probe.before}`;
        if (probe.after !== 'Known: 3') return `After three clicks the page should say Known: 3. It says: ${probe.after}. A plain variable resets on every render: keep the number in state.`;
        return true;
      },
    },
    {
      id: 'lift-state',
      kind: 'try',
      runtime: 'web',
      title: 'Lift state up (TypeScript)',
      task: '`Score` and `CardList` both need the list of known cards. Move it into `App`, pass it down, and pass `CardList` a function that marks a card known. No type errors.',
      hint: '`const [known, setKnown] = useState<string[]>([])` in `App`; `<Score known={known} />`.',
      solution: { 'App.tsx': LIFT_SOLUTION },
      files: files('tsx', LIFT_STARTER, [{ path: 'CardList.tsx', starter: CARD_LIST }]),
      scenario: {},
      probe: `await practice.click('button[data-id="s3"]');
await practice.click('button[data-id="lambda"]');
await practice.click('button[data-id="lambda"]');
await practice.until(() => practice.text('#score') === '2 of 3 known', 1000);
return { score: practice.text('#score'), marked: practice.all('li.known').length };`,
      check: ({ result, probe, probeError, diagnostics, files: src }) => {
        if (diagnostics.length) return `Fix the type errors first: ${diagnostics[0].text}`;
        const err = noErrors(result); if (err) return err;
        if (probeError || !probe) return `The check couldn't read the page (${probeError}).`;
        if (probe.marked !== 2) return `After marking two cards, two cards should show as known. ${probe.marked} do.`;
        if (probe.score !== '2 of 3 known') return `The score should say "2 of 3 known" (and not count a card twice). It says: ${probe.score}`;
        if (/useState/.test(src['App.tsx'].match(/function Score[\s\S]*?\n}/)?.[0] || '')) return 'Score still keeps its own copy of the list. It should only read the one App passes down.';
        return true;
      },
    },
    {
      id: 'effect-cleanup',
      kind: 'try',
      runtime: 'web',
      title: 'An effect that cleans up',
      task: 'Hiding the status panel should stop the polling. Return a cleanup function from the effect.',
      hint: '`const timer = setInterval(load, 1000); return () => clearInterval(timer);`',
      solution: POLL_SOLUTION,
      files: files('jsx', POLL_STARTER),
      scenario: { web: { 'https://api.example.com/status': { status: 200, json: { status: 'ok' }, ms: 50 } } },
      probe: `await practice.until(() => practice.text('#status') === 'API: ok', 2000);
await practice.wait(1100);
const whileOpen = practice.fetchLog.length;
await practice.click('#toggle');
const atClose = practice.fetchLog.length;
await practice.wait(2200);
return { status: practice.text('#status'), whileOpen, afterClose: practice.fetchLog.length - atClose };`,
      check: ({ result, probe, probeError }) => {
        const err = noErrors(result); if (err) return err;
        if (probeError || !probe) return `The check couldn't read the page (${probeError}).`;
        if (probe.whileOpen < 2) return 'While the panel is open, the page should ask the API about once a second.';
        if (probe.afterClose > 0) return `After hiding the panel the page still asked the API ${probe.afterClose} more times. The interval keeps running: return a cleanup function that clears it.`;
        return true;
      },
    },
  ],
};

export default tutorial;
