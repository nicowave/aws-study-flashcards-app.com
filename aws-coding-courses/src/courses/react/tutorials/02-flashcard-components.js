// Tutorial 2 (paid): the flashcard study page of JavaScript Tutorial 1, built
// again in React. Same eight cards ({ id, front, back, hint, tags, difficulty }),
// so the only new thing is React: components, props and children, lists and
// keys, state and events, lifting state up, derived values, and saving
// progress in localStorage.
//
// The page grows in five practice steps. Each step's starter is the step
// before's answer plus the next TODO, composed from the pieces below: edit a
// piece, not one stage. Files are laid out like Vite's React template
// (index.html loads /src/main.jsx, which renders <App /> in <StrictMode>).
// 02-flashcard-components.test.js keeps the wrong answers that must fail and the
// other-style answers that must pass.
//
// Facts, read on 2026-12-01:
// - Keys, index keys, Math.random keys, key isn't a prop: https://react.dev/learn/rendering-lists
// - set functions, updater functions, initializer functions (twice in Strict Mode):
//   https://react.dev/reference/react/useState
// - Treat arrays in state as read-only (push/pop/splice/sort vs spread/filter/map):
//   https://react.dev/learn/updating-arrays-in-state
// - Lifting state up: https://react.dev/learn/sharing-state-between-components
// - The five principles, avoid redundant state: https://react.dev/learn/choosing-the-state-structure
// - Effects vs event handlers, calculate during rendering: https://react.dev/learn/you-might-not-need-an-effect
// - npm create vite@latest NAME -- --template react, --no-interactive, Node.js 20.19+ or 22.12+
//   (some templates need newer), the dev/build scripts: https://vite.dev/guide/
import { MAIN, HTML } from './01-first-component';

// The same cards as JavaScript Tutorial 1's page (javascript/tutorials/01-flashcard-page.js)
export const DECK = [
  { id: 's3-bucket', front: 'What does Amazon S3 store?', back: 'Objects (files) in buckets', hint: 'S3 is short for Simple Storage Service', tags: ['storage', 's3'], difficulty: 'easy' },
  { id: 'lambda-what', front: 'Which service runs your code without servers to manage?', back: 'AWS Lambda', hint: 'You pay per request and per millisecond', tags: ['compute', 'serverless'], difficulty: 'easy' },
  { id: 'dynamodb-key', front: 'What must every item in a DynamoDB table have?', back: 'Its primary key: a partition key, plus a sort key if the table has one', hint: 'Think of the table\'s key schema', tags: ['database', 'dynamodb'], difficulty: 'medium' },
  { id: 'iam-least', front: 'What is the principle of least privilege?', back: 'Give each user or role only the permissions it needs, and nothing more', hint: 'An IAM best practice', tags: ['security', 'iam'], difficulty: 'easy' },
  { id: 'cloudfront-cache', front: 'What does Amazon CloudFront do for a website?', back: 'Keeps copies at edge locations close to visitors, so pages load faster', hint: 'A content delivery network', tags: ['networking', 'cloudfront'], difficulty: 'easy' },
  { id: 'sqs-dlq', front: 'Where does an Amazon SQS message go after failing too many times?', back: 'To a dead-letter queue, if the queue has one', hint: 'The redrive policy decides', tags: ['messaging', 'sqs'], difficulty: 'medium' },
  { id: 'region-az', front: 'How is a Region different from an Availability Zone?', back: 'A Region is a geographic area. It holds several Availability Zones: separate groups of data centers', hint: 'One contains the other', tags: ['infrastructure'], difficulty: 'easy' },
  { id: 'cognito-pool', front: 'What does an Amazon Cognito user pool give your app?', back: 'Sign-up and sign-in for its users, with tokens your API can check', hint: 'Users, passwords, tokens', tags: ['security', 'cognito'], difficulty: 'hard' },
];

export const STORAGE_KEY = 'flashcards-known';
const TOTAL = DECK.length;
const ORDER = { hard: 0, medium: 1, easy: 2 };
/** The deck as "Hardest first" shows it (Array.prototype.sort is stable). */
export const HARDEST_FIRST = [...DECK].sort((a, b) => ORDER[a.difficulty] - ORDER[b.difficulty]).map((c) => c.id);

// The deck as JavaScript source: single quotes, one card per line
const js = (v) => (Array.isArray(v) ? `[${v.map(js).join(', ')}]` : `'${String(v).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`);
export const DECK_JS = `// The cards: data on its own, apart from the components that show it
export const DECK = [
${DECK.map((c) => `  { ${Object.entries(c).map(([k, v]) => `${k}: ${js(v)}`).join(', ')} },`).join('\n')}
];
`;

export const CSS = `body {
  font-family: system-ui, sans-serif;
  background: #f4f1ea;
  color: #1d2430;
  margin: 0;
  padding: 24px 16px;
}
main { max-width: 36rem; margin: 0 auto; }
h1 { font-size: 1.4rem; margin: 0 0 12px; }
.panel { background: white; border-radius: 12px; box-shadow: 0 2px 10px rgb(0 0 0 / 0.08); padding: 16px 20px; margin-bottom: 16px; }
.panel h2 { font-size: 0.85rem; text-transform: uppercase; letter-spacing: 0.06em; color: #5b6472; margin: 0 0 10px; }
.flashcard { border-left: 4px solid #e3ddd0; padding-left: 12px; }
.flashcard.known { border-left-color: #0b6e4f; }
.front { font-size: 1.2rem; font-weight: 600; margin: 0; }
.back { color: #0b6e4f; font-size: 1.05rem; margin: 12px 0 0; }
.level { color: #5b6472; font-size: 0.85rem; margin: 6px 0 0; }
.tags { list-style: none; display: flex; flex-wrap: wrap; gap: 6px; padding: 0; margin: 10px 0; }
.tags li { background: #e3ddd0; border-radius: 999px; padding: 2px 10px; font-size: 0.8rem; }
.buttons, .nav { display: flex; flex-wrap: wrap; gap: 8px; margin: 12px 0 0; }
button { font: inherit; padding: 6px 14px; border-radius: 8px; border: 1px solid #1d2430; background: white; cursor: pointer; }
#know { background: #0b6e4f; border-color: #0b6e4f; color: white; }
button.quiet { border: 0; background: none; text-decoration: underline; padding: 0; color: #5b6472; }
.progress { display: flex; align-items: center; gap: 12px; }
.progress progress { flex: 1; }
.score { margin: 0; }
.card-list { list-style: none; padding: 0; margin: 10px 0 0; }
.row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 6px 0; border-top: 1px solid #eee; }
.row-front { flex: 1; }
.row.known .row-front::before { content: "✓ "; color: #0b6e4f; }
.hint { flex-basis: 100%; margin: 0; color: #5b6472; font-size: 0.9rem; }
`;

// ---------------------------------------------------------------------------
// The files, one stage at a time
// ---------------------------------------------------------------------------

const PANEL = `// A box with a heading. Whatever goes between <Panel> and </Panel> arrives as children.
function Panel({ title, children }) {
  return (
    <section className="panel">
      <h2>{title}</h2>
      {children}
    </section>
  );
}`;

// Stage 1: one big App, split into components
export const APP_INLINE = `import { DECK } from './deck.js';

// Everything in one component, for now. Split it into Panel, Flashcard and ProgressBar.
export default function App() {
  const card = DECK[0];
  return (
    <main>
      <h1>AWS flashcards</h1>
      <section className="panel">
        <h2>Study</h2>
        <article className="flashcard">
          <p className="front">{card.front}</p>
          <p className="level">{card.difficulty}</p>
        </article>
      </section>
      <section className="panel">
        <h2>Your progress</h2>
        <div className="progress">
          <progress value={0} max={DECK.length} />
          <p className="score">0 of {DECK.length} known</p>
        </div>
      </section>
    </main>
  );
}
`;

const FLASHCARD_TODO = `// TODO: export function Flashcard({ card }) { ... }
// It returns the <article className="flashcard"> that App draws now, for the card it's given.
`;

const PROGRESS_TODO = `// TODO: export function ProgressBar({ known = 0, total }) { ... }
// It returns the <div className="progress"> that App draws now, with known and total in it.
`;

export const FLASHCARD_1 = `export function Flashcard({ card }) {
  return (
    <article className="flashcard">
      <p className="front">{card.front}</p>
      <p className="level">{card.difficulty}</p>
    </article>
  );
}
`;

export const PROGRESS = `// known defaults to 0: a page that doesn't pass it yet still says "0 of 8 known"
export function ProgressBar({ known = 0, total }) {
  return (
    <div className="progress">
      <progress value={known} max={total} />
      <p className="score">{known} of {total} known</p>
    </div>
  );
}
`;

export const APP_1 = `import { DECK } from './deck.js';
import { Flashcard } from './Flashcard.jsx';
import { ProgressBar } from './ProgressBar.jsx';

${PANEL}

export default function App() {
  return (
    <main>
      <h1>AWS flashcards</h1>
      <Panel title="Study">
        <Flashcard card={DECK[0]} />
      </Panel>
      <Panel title="Your progress">
        <ProgressBar total={DECK.length} />
      </Panel>
    </main>
  );
}
`;

// Stage 2: lists and keys
export const APP_2 = `import { DECK } from './deck.js';
import { Flashcard } from './Flashcard.jsx';
import { CardList } from './CardList.jsx';
import { ProgressBar } from './ProgressBar.jsx';

${PANEL}

export default function App() {
  return (
    <main>
      <h1>AWS flashcards</h1>
      <Panel title="Study">
        <Flashcard card={DECK[0]} />
      </Panel>
      <Panel title="Your progress">
        <ProgressBar total={DECK.length} />
      </Panel>
      <Panel title="All cards">
        <CardList cards={DECK} />
      </Panel>
    </main>
  );
}
`;

const TAGS_TODO = `      {/* TODO: a <ul className="tags"> with one <li> per tag in card.tags */}`;
const TAGS = `      <ul className="tags">
        {card.tags.map((tag) => <li key={tag}>{tag}</li>)}
      </ul>`;

const flashcard2 = (tags) => `export function Flashcard({ card }) {
  return (
    <article className="flashcard">
      <p className="front">{card.front}</p>
      <p className="level">{card.difficulty}</p>
${tags}
    </article>
  );
}
`;
export const FLASHCARD_2_STARTER = flashcard2(TAGS_TODO);
export const FLASHCARD_2 = flashcard2(TAGS);

const cardList = ({ rowProps = '{ card }', rowClass = '\'row\'', listProps = '{ cards }', rows }) => `import { useState } from 'react';

// One card in the list. It remembers on its own whether its hint is open:
// that memory is state (useState), which the next lessons are about.
function CardRow(${rowProps}) {
  const [hintOpen, setHintOpen] = useState(false);
  return (
    <li className={${rowClass}} data-id={card.id}>
      <span className="row-front">{card.front}</span>
      <button className="hint-toggle" onClick={() => setHintOpen(!hintOpen)}>
        {hintOpen ? 'Hide hint' : 'Hint'}
      </button>
      {hintOpen && <p className="hint">{card.hint}</p>}
    </li>
  );
}

const ORDER = { hard: 0, medium: 1, easy: 2 };

export function CardList(${listProps}) {
  const [hardestFirst, setHardestFirst] = useState(false);
  // sort() changes the array it sorts: sort a copy, never the cards you were given
  const shown = hardestFirst ? [...cards].sort((a, b) => ORDER[a.difficulty] - ORDER[b.difficulty]) : cards;
  return (
    <>
      <button id="sort" onClick={() => setHardestFirst(!hardestFirst)}>
        {hardestFirst ? 'Deck order' : 'Hardest first'}
      </button>
      <ul className="card-list">
${rows}
      </ul>
    </>
  );
}
`;
export const ROWS_TODO = '        {/* TODO: one <CardRow card={...} /> per card in shown, each with a key */}';
export const ROWS = '        {shown.map((card) => <CardRow key={card.id} card={card} />)}';
export const CARDLIST_2_STARTER = cardList({ rows: ROWS_TODO });
export const CARDLIST_2 = cardList({ rows: ROWS });

// Stage 3: state and events
const app3 = ({ imports = '', state, handlers, flashcard, progress = '<ProgressBar total={DECK.length} />', reset = '', list = '<CardList cards={DECK} />' }) => `import { useState } from 'react';
import { DECK } from './deck.js';
import { Flashcard } from './Flashcard.jsx';
import { CardList } from './CardList.jsx';
import { ProgressBar } from './ProgressBar.jsx';
${imports}
${PANEL}

export default function App() {
${state}
  const card = DECK[index];

${handlers}

  return (
    <main>
      <h1>AWS flashcards</h1>
      <Panel title="Study">
        ${flashcard}
        <div className="nav">
          <button id="prev" onClick={() => move(-1)}>Previous</button>
          <button id="next" onClick={() => move(1)}>Next</button>
          <button id="skip" onClick={() => { move(1); move(1); }}>Skip 2</button>
        </div>
      </Panel>
      <Panel title="Your progress">
        ${progress}${reset}
      </Panel>
      <Panel title="All cards">
        ${list}
      </Panel>
    </main>
  );
}
`;

export const APP_3_STARTER = app3({
  state: `  // TODO: these are plain variables. They start again at every render, and changing
  //       one doesn't tell React to draw the page again: make them state.
  let index = 0;
  let flipped = false;`,
  handlers: `  function flip() {
    flipped = !flipped;
  }

  // step is 1 for the next card, -1 for the previous one.
  // TODO: after the last card comes the first, and before the first the last.
  //       A new card starts face up. Skip 2 calls move(1) twice: make that move two cards.
  function move(step) {
    index = index + step;
  }`,
  flashcard: '<Flashcard card={card} flipped={flipped} onFlip={flip} />',
});

const MOVE = `  // step is 1 for the next card, -1 for the previous one. The updater gets the index
  // React has queued so far, so Skip 2, which calls move(1) twice, moves two cards.
  function move(step) {
    setIndex((i) => (i + step + DECK.length) % DECK.length);
    setFlipped(false);
  }`;

export const APP_3 = app3({
  state: `  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);`,
  handlers: MOVE,
  flashcard: '<Flashcard card={card} flipped={flipped} onFlip={() => setFlipped(!flipped)} />',
});

const flashcard3 = ({ props = '{ card, flipped, onFlip }', article = '"flashcard"', back, buttons = '' }) => `export function Flashcard(${props}) {
  return (
    <article className=${article}>
      <p className="front">{card.front}</p>
${back}
      <p className="level">{card.difficulty}</p>
${TAGS}
      <div className="buttons">
        <button id="flip" onClick={onFlip}>{flipped ? 'Hide the answer' : 'Show the answer'}</button>${buttons}
      </div>
    </article>
  );
}
`;
const BACK = '      {flipped && <p className="back">{card.back}</p>}';
export const FLASHCARD_3_STARTER = flashcard3({ back: '      {/* TODO: card.back in a <p className="back">, only while flipped is true */}' });
export const FLASHCARD_3 = flashcard3({ back: BACK });

// Stage 4: lift state up
export const APP_4_STARTER = app3({
  state: `  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  // TODO: the list of known card ids lives in Flashcard now, where ProgressBar
  //       and CardList can't see it. Keep it here instead, and pass it down.`,
  handlers: `${MOVE}

  function startOver() {
    // TODO: no known cards, back to the first card, face up
  }`,
  flashcard: '<Flashcard card={card} flipped={flipped} onFlip={() => setFlipped(!flipped)} />',
  reset: '\n        <button id="reset" className="quiet" onClick={startOver}>Start over</button>',
});

const KNOWN_HANDLERS = `  // Every change to the list of known cards goes through here
  function updateKnown(next) {
    setKnown(next);
  }

  function markKnown() {
    if (!known.includes(card.id)) updateKnown([...known, card.id]);
  }

  function markAgain() {
    updateKnown(known.filter((id) => id !== card.id));
  }

  function startOver() {
    updateKnown([]);
    setIndex(0);
    setFlipped(false);
  }`;

const app4 = ({ imports = '', known, handlers = KNOWN_HANDLERS }) => app3({
  imports,
  state: `  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
${known}`,
  handlers: `${MOVE}

${handlers}`,
  flashcard: `<Flashcard
          card={card}
          flipped={flipped}
          known={known.includes(card.id)}
          onFlip={() => setFlipped(!flipped)}
          onKnow={markKnown}
          onAgain={markAgain}
        />`,
  progress: '<ProgressBar known={known.length} total={DECK.length} />',
  reset: '\n        <button id="reset" className="quiet" onClick={startOver}>Start over</button>',
  list: '<CardList cards={DECK} known={known} />',
});

export const APP_4 = app4({ known: '  const [known, setKnown] = useState([]);' });

export const FLASHCARD_4_STARTER = `import { useState } from 'react';

${flashcard3({
    article: '{isKnown ? \'flashcard known\' : \'flashcard\'}',
    back: BACK,
    buttons: `
        <button id="know" onClick={() => setKnown([...known, card.id])}>I knew it</button>
        <button id="again" onClick={() => setKnown(known.filter((id) => id !== card.id))}>Again</button>`,
  }).replace(`  return (`, `  // TODO: move this list up to App: ProgressBar and CardList need it too.
  //       Flashcard gets known (true or false) and onKnow / onAgain as props instead.
  const [known, setKnown] = useState([]);
  const isKnown = known.includes(card.id);
  return (`)}`;

export const FLASHCARD_4 = flashcard3({
  props: '{ card, flipped, known = false, onFlip, onKnow, onAgain }',
  article: '{known ? \'flashcard known\' : \'flashcard\'}',
  back: BACK,
  buttons: `
        <button id="know" onClick={onKnow}>I knew it</button>
        <button id="again" onClick={onAgain}>Again</button>`,
});

const KNOWN_ROW = { rowProps: '{ card, known }', rowClass: 'known ? \'row known\' : \'row\'' };
export const CARDLIST_4_STARTER = cardList({ ...KNOWN_ROW, rows: `        {/* TODO: tell each row whether its card is known */}
${ROWS}` });
export const CARDLIST_4 = cardList({ ...KNOWN_ROW, listProps: '{ cards, known = [] }', rows: '        {shown.map((card) => <CardRow key={card.id} card={card} known={known.includes(card.id)} />)}' });

// Stage 5: remember the known cards
const STORAGE_HEAD_STARTER = `
const STORAGE_KEY = '${STORAGE_KEY}';

// The ids saved last time, or [] when nothing (or nothing readable) is saved
function loadKnown() {
  // TODO: read the text saved under STORAGE_KEY. null means nothing saved yet: [].
  //       Otherwise JSON.parse it, inside try / catch: broken text also gives [].
  return [];
}

function saveKnown(ids) {
  // TODO: save ids as JSON text under STORAGE_KEY
}
`;

const STORAGE_HEAD = `
const STORAGE_KEY = '${STORAGE_KEY}';

// The ids saved last time, or [] when nothing (or nothing readable) is saved
function loadKnown() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === null) return [];
  try {
    const ids = JSON.parse(saved);
    return Array.isArray(ids) ? ids : [];
  } catch {
    return []; // someone (or an older version of the page) saved text that isn't JSON
  }
}

function saveKnown(ids) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
}
`;

export const APP_5_STARTER = app4({
  imports: STORAGE_HEAD_STARTER,
  known: `  // TODO: start from the saved list: hand useState the function, so it reads storage once
  const [known, setKnown] = useState([]);`,
  handlers: KNOWN_HANDLERS.replace('    setKnown(next);\n', '    setKnown(next);\n    // TODO: save it too\n'),
});

export const APP_5 = app4({
  imports: STORAGE_HEAD,
  known: '  const [known, setKnown] = useState(loadKnown);',
  handlers: KNOWN_HANDLERS.replace('    setKnown(next);\n', '    setKnown(next);\n    saveKnown(next);\n'),
});

// ---------------------------------------------------------------------------
// Steps' files: App.jsx first (the file a solution string replaces), then the
// components, the data and Vite's three files
// ---------------------------------------------------------------------------

const pageFiles = ({ app, flashcard, cardList, progress = PROGRESS }) => [
  { path: 'App.jsx', starter: app },
  { path: 'Flashcard.jsx', starter: flashcard },
  ...(cardList ? [{ path: 'CardList.jsx', starter: cardList }] : []),
  { path: 'ProgressBar.jsx', starter: progress },
  { path: 'deck.js', starter: DECK_JS },
  { path: 'main.jsx', starter: MAIN },
  { path: 'index.html', starter: HTML },
  { path: 'style.css', starter: CSS },
];

// The finished page, for the Build step's downloads
export const FINAL = {
  'App.jsx': APP_5,
  'Flashcard.jsx': FLASHCARD_4,
  'CardList.jsx': CARDLIST_4,
  'ProgressBar.jsx': PROGRESS,
  'deck.js': DECK_JS,
  'main.jsx': MAIN,
  'style.css': CSS,
};

// ---------------------------------------------------------------------------
// Checks. Feedback is plain text (no Markdown).
// ---------------------------------------------------------------------------

const SCRIPT = /\.(jsx|js)$/;
// The learner's own code: every script file but the data and Vite's entry
const codeOf = (files) => Object.entries(files || {})
  .filter(([p]) => SCRIPT.test(p) && p !== 'deck.js' && p !== 'main.jsx')
  .map(([, text]) => (text || '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, ''))
  .join('\n');
const defines = (code, name) => new RegExp(`(function\\s+${name}\\s*\\(|(const|let|var)\\s+${name}\\s*=)`).test(code);
const uses = (code, name) => new RegExp(`<${name}\\b`).test(code);

// React's warning when a component's render sets another component's state, e.g. a
// handler called with brackets: <button onClick={onFlip()}> in Flashcard sets App's state
const RENDER_UPDATE = /Cannot update a component \(`(\w+)`\) while rendering a different component \(`(\w+)`\)/;
const renderUpdate = (result) => {
  const line = (result.console || []).find((l) => RENDER_UPDATE.test(l.text));
  return line ? RENDER_UPDATE.exec(line.text) : null;
};
const calledWhileRendering = (where, fn = 'onFlip') => `A handler or set function is being called while ${where} renders, not when it's clicked. Pass the function itself, onClick={${fn}}, not onClick={${fn}()}: with the brackets it runs during rendering.`;

const pageError = (result) => {
  if (!result.loaded) return 'The page didn\'t load. Look at the first error in the console under the preview.';
  if (!result.errors.length) return null;
  const text = result.errors[0].text;
  const first = text.split('\n')[0];
  if (/reading '(front|back|tags|id|difficulty)'/.test(text)) {
    return `DECK[index] was undefined, so the page stopped (${first}). The index went past the last card or before the first: wrap it around with %.`;
  }
  if (/Too many re-renders/.test(text)) {
    return `The page has an error: ${first} A set function is being called while rendering, often onClick={setFlipped(!flipped)}: pass a function instead, onClick={() => setFlipped(!flipped)}.`;
  }
  // React recovers from the setState-in-render and reports only that it recovered: the
  // console's warning names the component, so lead with that
  const update = renderUpdate(result);
  if (update || /error during concurrent rendering/.test(text)) {
    return `The page has an error. React says: ${update ? update[0] : first}. ${calledWhileRendering(update ? update[2] : 'a component')}`;
  }
  return `The page has an error: ${text}`;
};
const unread = (probe, probeError) => (probeError || !probe ? `The check couldn't read the page (${probeError || 'no answer'}). Run the page and try again.` : null);

const KEY_WARNING = /unique "?key"? prop/i;
const keyWarning = (result) => result.console.find((l) => KEY_WARNING.test(l.text));

const scoreText = (n) => `${n} of ${TOTAL} known`;

// 1. Components, props, children and a default ---------------------------------

const COMPONENTS_PROBE = `return {
  panels: practice.all('section.panel').map((s) => ({
    title: s.querySelector('h2') ? s.querySelector('h2').textContent.trim() : null,
    front: s.querySelector('article.flashcard .front') ? s.querySelector('article.flashcard .front').textContent.trim() : null,
    level: s.querySelector('article.flashcard .level') ? s.querySelector('article.flashcard .level').textContent.trim() : null,
    score: s.querySelector('.score') ? s.querySelector('.score').textContent.replace(/\\s+/g, ' ').trim() : null,
    progress: s.querySelector('progress') ? s.querySelector('progress').getAttribute('value') : null,
  })),
};`;

const checkComponents = ({ result, probe, probeError, files }) => {
  const err = pageError(result) || unread(probe, probeError);
  if (err) return err;
  const code = codeOf(files);
  for (const [name, how] of [
    ['Flashcard', 'function Flashcard({ card }) that returns the card\'s <article className="flashcard">'],
    ['ProgressBar', 'function ProgressBar({ known = 0, total }) that returns the <div className="progress">'],
    ['Panel', 'function Panel({ title, children }) that returns a <section className="panel"> with the title in an <h2>'],
  ]) {
    if (!defines(code, name)) return `Write a component called ${name}: ${how}.`;
  }
  for (const [name, how] of [
    ['Flashcard', '<Flashcard card={DECK[0]} />'],
    ['ProgressBar', '<ProgressBar total={DECK.length} />'],
    ['Panel', '<Panel title="Study"> ... </Panel>'],
  ]) {
    if (!uses(code.replace(new RegExp(`function\\s+${name}\\b`, 'g'), ''), name)) return `App should use the ${name} component, like ${how}, instead of writing its markup out.`;
  }
  const { panels } = probe;
  if (panels.length !== 2) return `The page should have two panels (<section className="panel">): Study and Your progress. It has ${panels.length}.`;
  const [study, progress] = panels;
  if (study.title !== 'Study' || progress.title !== 'Your progress') {
    return `The panels' headings should be "Study" and "Your progress". They are ${panels.map((p) => JSON.stringify(p.title)).join(' and ')}: show the title prop in Panel's <h2>.`;
  }
  if (study.front === null && progress.score === null) return 'The panels are empty: Panel should show what you put between <Panel> and </Panel>. That arrives as the children prop: put {children} under the <h2>.';
  if (study.front === null) return 'The Study panel has no <article className="flashcard"> in it. Put <Flashcard card={DECK[0]} /> between <Panel title="Study"> and </Panel>.';
  if (study.front !== DECK[0].front || study.level !== DECK[0].difficulty) {
    return `The card should show "${DECK[0].front}" and "${DECK[0].difficulty}". It shows ${JSON.stringify(study.front)} and ${JSON.stringify(study.level)}. A component gets all its props in one object: write function Flashcard({ card }) to take the card out of it.`;
  }
  if (progress.score === null) return 'The Your progress panel has no score. Put <ProgressBar total={DECK.length} /> in it.';
  if (progress.score !== scoreText(0) || progress.progress !== '0') {
    return `The progress panel should say "${scoreText(0)}". It says "${progress.score}". App doesn't pass known yet, so give it a default: function ProgressBar({ known = 0, total }).`;
  }
  return true;
};

// 2. Lists and keys ------------------------------------------------------------

const LIST_PROBE = `const rows = () => practice.all('ul.card-list > li').map((li) => ({
  id: li.dataset.id,
  hint: li.querySelector('.hint') ? li.querySelector('.hint').textContent : null,
}));
const tags = practice.all('article.flashcard .tags li').map((li) => li.textContent.trim());
const before = rows();
let opened = null;
let sorted = null;
let back = null;
const row = practice.all('ul.card-list > li').find((li) => li.dataset.id === 'lambda-what');
const toggle = row && row.querySelector('button.hint-toggle');
if (toggle) {
  toggle.click();
  await practice.wait(30);
  opened = rows();
  if (practice.exists('#sort')) {
    await practice.click('#sort');
    sorted = rows();
    await practice.click('#sort');
    back = rows();
  }
}
return { tags, before, opened, sorted, back };`;

const ids = (rows) => (rows || []).map((r) => r.id).join();
const hintRows = (rows) => (rows || []).filter((r) => r.hint !== null).map((r) => r.id);

const checkList = ({ result, probe, probeError }) => {
  const err = pageError(result) || unread(probe, probeError);
  if (err) return err;
  const want = DECK[0].tags;
  if (probe.tags.join() !== want.join()) {
    return `The card should list its tags, ${want.join(' and ')}, one <li> each in <ul className="tags">. It lists ${probe.tags.length ? probe.tags.join(', ') : 'none'}: card.tags.map((tag) => <li key={tag}>{tag}</li>).`;
  }
  if (!probe.before.length) return 'The All cards panel lists no cards yet. In CardList, turn shown into rows: shown.map((card) => <CardRow key={card.id} card={card} />).';
  if (ids(probe.before) !== DECK.map((c) => c.id).join()) return `CardList should show one row per card, in the deck's order: ${TOTAL} rows. It shows ${probe.before.length}.`;
  const warned = keyWarning(result);
  if (warned) {
    const where = /render method of `(\w+)`/.exec(warned.text);
    return `React warned in the console: each child in a list should have a unique "key" prop${where ? ` (in ${where[1]})` : ''}. The key goes on the element that map returns: <li key={tag}> for the tags, <CardRow key={card.id} card={card} /> for the rows.`;
  }
  if (!probe.opened || JSON.stringify(hintRows(probe.opened)) !== '["lambda-what"]') return 'Clicking Hint on a row should open that row\'s hint. Keep CardRow as it was given.';
  if (ids(probe.sorted) !== HARDEST_FIRST.join()) {
    return 'Hardest first should put the hard card first, then the medium ones. Map over shown (the sorted copy), not cards.';
  }
  const open = hintRows(probe.sorted);
  if (!open.length) {
    return 'After Hardest first, the open hint closed: React made every row again, because its key changed. A key must stay the same from one render to the next: use the card\'s id, never Math.random() or anything made while rendering.';
  }
  if (open.join() !== 'lambda-what') {
    const moved = DECK.find((c) => c.id === open[0]);
    return `The hint you opened was the Lambda card's. After Hardest first it shows under "${moved ? moved.front : open[0]}" instead: the row's state stayed at its position in the list. That's what an index as key does when a list is reordered. Use key={card.id}, which goes with the card wherever it moves.`;
  }
  if (ids(probe.back) === HARDEST_FIRST.join()) {
    return 'After Hardest first, Deck order still shows the cards sorted: sort() changed the cards CardList was given, so the deck itself stayed sorted. Sort a copy: [...cards].sort(...).';
  }
  if (ids(probe.back) !== DECK.map((c) => c.id).join() || hintRows(probe.back).join() !== 'lambda-what') return 'Clicking Deck order should put the cards back in the deck\'s order, with the Lambda hint still open.';
  return true;
};

// 3. State and events ----------------------------------------------------------

const STATE_PROBE = `const look = () => ({ front: practice.text('article.flashcard .front'), back: practice.text('article.flashcard .back') });
const s = { start: look() };
await practice.click('#flip'); s.flip = look();
await practice.click('#flip'); s.flipBack = look();
await practice.click('#flip'); await practice.click('#next'); s.next = look();
await practice.click('#prev'); s.prev = look();
await practice.click('#prev'); s.wrapBack = look();
await practice.click('#next'); s.wrapNext = look();
await practice.click('#skip'); s.skip = look();
return s;`;

const checkState = ({ result, probe, probeError }) => {
  const err = pageError(result) || unread(probe, probeError);
  if (err) return err;
  const [first, second, third, last] = [DECK[0], DECK[1], DECK[2], DECK[TOTAL - 1]];
  const s = probe;
  if (s.start.front !== first.front) return `The page should open on the first card, "${first.front}". It shows ${JSON.stringify(s.start.front)}.`;
  if (s.start.back !== null) return 'The answer shows before anyone flips the card. Show <p className="back"> only while flipped is true: {flipped && <p className="back">{card.back}</p>}.';
  if (s.flip.back !== first.back) {
    return 'Show the answer doesn\'t show the answer yet. Keep flipped in state, const [flipped, setFlipped] = useState(false), and set it in the click handler: setting state is what makes React draw the page again. Then show <p className="back"> only while flipped is true.';
  }
  if (s.flipBack.back !== null) return 'A second click should hide the answer again: setFlipped(!flipped).';
  if (s.next.front !== second.front) return `Next should move to the second card, "${second.front}". Keep the card's position in state: const [index, setIndex] = useState(0).`;
  if (s.next.back !== null) return 'A new card should start face up: set flipped back to false when you move. Keep flipped in App, as Flashcard\'s flipped and onFlip props expect, so move() can set it back.';
  if (s.prev.front !== first.front) return 'Previous should move back one card.';
  if (s.wrapBack.front !== last.front) return `Before the first card comes the last one, "${last.front}". Wrap the index around: (i + step + DECK.length) % DECK.length.`;
  if (s.wrapNext.front !== first.front) return 'After the last card comes the first one again. Wrap the index around with %.';
  if (s.skip.front === second.front) {
    return 'Skip 2 moved one card, not two. It calls move(1) twice in one click, and both calls read the same index: state is a snapshot of this render. Pass an updater function instead, setIndex((i) => ...), which gets the index React has queued so far.';
  }
  if (s.skip.front !== third.front) return `Skip 2 should move two cards, from the first to the third, "${third.front}". It shows ${JSON.stringify(s.skip.front)}.`;
  return true;
};

// 4. Lift state up, copy instead of changing, derive the score -----------------

const LIFT_PROBE = `const score = () => practice.text('.score');
const front = () => practice.text('article.flashcard .front');
const knownRows = () => practice.all('ul.card-list > li.known').map((li) => li.dataset.id);
// A set call made while rendering (onKnow() instead of onKnow) is applied in a later render:
// on a slow machine it isn't on screen yet when the probe starts, so wait for React to finish
await practice.settle();
const s = { start: score() };
await practice.click('#know');
s.know = { score: score(), front: front(), rows: knownRows(), value: practice.$('progress') ? practice.$('progress').getAttribute('value') : null, card: practice.$('article.flashcard').className };
await practice.click('#flip');
s.knowRendered = score();
await practice.click('#flip');
await practice.click('#know');
s.twice = score();
await practice.click('#next');
await practice.click('#know');
s.second = { score: score(), rows: knownRows() };
await practice.click('#again');
s.again = score();
await practice.click('#flip');
s.againRendered = score();
await practice.click('#flip');
s.againRows = knownRows();
await practice.click('#next'); await practice.click('#know');
await practice.click('#next'); await practice.click('#know');
s.three = score();
await practice.click('#reset');
s.reset = { score: score(), front: front(), rows: knownRows(), back: practice.exists('article.flashcard .back') };
return s;`;

// A number in state (useState(0), whatever its name) that only repeats what the list of
// known ids already says: ProgressBar is given it, or its set function is given a length
// (by a handler, or by an effect that keeps it in step): a list's length, not the deck's.
// index is a number in state too, but only ever gets positions in DECK.
const NUMBER_STATE = /const\s*\[\s*(\w+)\s*,\s*(\w+)\s*\]\s*=\s*useState\(\s*-?\d+\s*\)/g;
const redundantState = (code) => {
  for (const [, name, setter] of code.matchAll(NUMBER_STATE)) {
    if (new RegExp(`<ProgressBar\\b[^>]*\\bknown=\\{\\s*${name}\\s*\\}`).test(code) || new RegExp(`\\b${setter}\\([^;]*\\b(?!DECK\\b|cards\\b)\\w+\\.length\\b`).test(code)) return name;
  }
  return null;
};

// The list changed in place: known.push(...), known.length = 0, or a push on an updater's list
const MUTATORS = '(push|splice|pop|shift|unshift|sort|reverse|fill|copyWithin)\\(|length\\s*=[^=]';
const changesInPlace = (code) => {
  const names = ['known'];
  for (const [, name] of code.matchAll(/setKnown\(\s*\(?\s*(\w+)\s*\)?\s*=>/g)) names.push(name);
  return names.some((n) => new RegExp(`\\b${n}\\.(${MUTATORS})`).test(code));
};
const IN_PLACE = 'The list of known cards is changed in place (push, splice, or setting its length). React gets the same array back, so it may see nothing new. Make a new array: [...known, card.id] to add, known.filter(...) to remove, [] to empty it.';

const checkLift = ({ result, probe, probeError, files }) => {
  const err = pageError(result) || unread(probe, probeError);
  if (err) return err;
  const code = codeOf(files);
  const redundant = redundantState(code);
  if (redundant) {
    return `${redundant} is state that repeats what the list of known ids already says, and two pieces of state that must agree will drift apart (an effect that keeps it in step doesn't fix that). Remove it and compute the number while rendering: known.length.`;
  }
  const s = probe;
  if (s.start !== scoreText(0)) {
    const update = renderUpdate(result);
    return `Before any answer the score should say "${scoreText(0)}". It says "${s.start}". Something marks a card known while the page renders${update ? ` (React warned: ${update[0]})` : ''}. Pass the function itself, onKnow={markKnown} and onClick={onKnow}, not markKnown() or onKnow(): with the brackets it runs during rendering, not on a click.`;
  }
  if (s.know.score === scoreText(0) && s.knowRendered === scoreText(1)) {
    return 'After I knew it the score only changed on the next render. The list was changed in place (push or splice) and handed back to React as the same array, so React saw nothing new. Make a new array: [...known, card.id] to add, known.filter(...) to remove.';
  }
  if (s.know.score !== scoreText(1)) {
    return `After I knew it the score should say "${scoreText(1)}". It says "${s.know.score}". ProgressBar can't see the list while it lives in Flashcard: keep known in App with useState, pass known.length to ProgressBar, and give Flashcard onKnow and onAgain.`;
  }
  if (s.know.value !== '1') return 'The <progress> bar should move too: it takes the same known prop.';
  if (s.know.front !== DECK[0].front) return 'I knew it should keep the same card on screen (Next moves on).';
  if (!/\bknown\b/.test(s.know.card)) return 'The card you know should get the class "known" (className={known ? \'flashcard known\' : \'flashcard\'}): pass Flashcard known={known.includes(card.id)}.';
  if (s.know.rows.join() !== DECK[0].id) return `In All cards, the row for "${DECK[0].front}" should get the class "known". Pass known to CardList, and each CardRow known={known.includes(card.id)}.`;
  if (s.twice !== scoreText(1)) {
    return `After two clicks on I knew it for the same card the score says "${s.twice}". A card counts once: add its id only when known doesn't include it yet. (A push inside an updater adds it twice too: Strict Mode calls updater functions twice to find exactly that.)`;
  }
  if (s.second.score !== scoreText(2) || s.second.rows.join() !== `${DECK[0].id},${DECK[1].id}`) return `After knowing two cards the score should say "${scoreText(2)}", with both rows marked. It says "${s.second.score}".`;
  if (s.again === scoreText(2) && s.againRendered === scoreText(1)) {
    return 'After Again the score only changed on the next render: the list was changed in place. Remove the id with known.filter((id) => id !== card.id), which makes a new array.';
  }
  if (s.again !== scoreText(1) || s.againRows.join() !== DECK[0].id) return `Again should take the card out of the known list: the score should go back to "${scoreText(1)}". It says "${s.again}".`;
  if (s.three !== scoreText(3)) return `After knowing three cards the score should say "${scoreText(3)}". It says "${s.three}".`;
  if (s.reset.score !== scoreText(0) || s.reset.rows.length) return `Start over should empty the known list: "${scoreText(0)}" and no row marked. It shows "${s.reset.score}".`;
  if (s.reset.front !== DECK[0].front || s.reset.back) return 'Start over should also go back to the first card, face up.';
  // Some in-place changes still show on screen (another set function in the same click
  // renders anyway, or the updater copies after pushing): the rule is the same
  if (changesInPlace(code)) return IN_PLACE;
  return true;
};

// 5. Remember the known cards ---------------------------------------------------

const REMEMBER_PROBE = `const KEY = '${STORAGE_KEY}';
const saved = practice.storage()[KEY] ?? null;
const score = () => practice.text('.score');
const real = window.localStorage;
const peek = real.getItem; // the check's own reads, not counted
let reads = 0;
// From here on, count the page's reads: a click that renders again shouldn't read storage.
// getItem is counted on the storage itself (so a reference the page kept counts too), and
// window.localStorage becomes a Proxy over it that also counts localStorage[key] reads and
// passes everything else on (localStorage[key] = text still saves).
try {
  Object.defineProperty(real, 'getItem', { configurable: true, writable: true, value: (k) => { reads += 1; return peek(k); } });
} catch (e) { /* counted below, through window.localStorage */ }
const countsGetItem = real.getItem !== peek;
Object.defineProperty(window, 'localStorage', {
  configurable: true,
  value: new Proxy(real, {
    get: (t, k) => {
      if (k === 'getItem' && !countsGetItem) return (key) => { reads += 1; return peek(key); };
      if (typeof k === 'string' && !(k in t)) reads += 1;
      return t[k];
    },
    set: (t, k, v) => { t[k] = v; return true; },
    has: (t, k) => k in t,
    ownKeys: (t) => Reflect.ownKeys(t),
    getOwnPropertyDescriptor: (t, k) => Reflect.getOwnPropertyDescriptor(t, k),
  }),
});
const s = { saved, start: score(), front: practice.text('article.flashcard .front') };
await practice.click('#reset');
s.reset = { score: score(), stored: peek(KEY) };
await practice.click('#know');
s.know = { score: score(), stored: peek(KEY) };
await practice.click('#next'); await practice.click('#know');
s.two = peek(KEY);
await practice.click('#again');
s.again = peek(KEY);
await practice.click('#flip');
s.reads = reads;
return s;`;

const parse = (text) => { try { return JSON.parse(text); } catch { return undefined; } };

const checkRemember = ({ result, probe, probeError, files }) => {
  const err = pageError(result) || unread(probe, probeError);
  if (err) return err;
  const s = probe;
  const saved = s.saved === null ? [] : parse(s.saved);
  const startIds = Array.isArray(saved) ? saved : [];
  if (s.reset.score !== scoreText(0)) return `Start over should still empty the list ("${scoreText(0)}"). It shows "${s.reset.score}".`;
  const stored = (text) => (text === null ? null : parse(text));
  if (s.know.score !== scoreText(1)) return `After Start over and I knew it the score should say "${scoreText(1)}". It says "${s.know.score}".`;
  const afterKnow = stored(s.know.stored);
  if (JSON.stringify(afterKnow) !== JSON.stringify([DECK[0].id])) {
    if (s.saved !== null && s.know.stored === s.saved) {
      return `After Start over and I knew it, the key '${STORAGE_KEY}' should hold ${JSON.stringify([DECK[0].id])}. It still holds what was saved before the page opened (${s.saved}): nothing was saved after the clicks. Save the new list as JSON in updateKnown: localStorage.setItem(STORAGE_KEY, JSON.stringify(next)).`;
    }
    return `After I knew it, the key '${STORAGE_KEY}' should hold ${JSON.stringify([DECK[0].id])}. It holds ${s.know.stored === null ? 'nothing' : s.know.stored}. Save the new list as JSON in updateKnown: localStorage.setItem(STORAGE_KEY, JSON.stringify(next)).`;
  }
  if (JSON.stringify(stored(s.two)) !== JSON.stringify([DECK[0].id, DECK[1].id])) return `After knowing a second card the saved list should be ${JSON.stringify([DECK[0].id, DECK[1].id])}. It is ${s.two}.`;
  if (JSON.stringify(stored(s.again)) !== JSON.stringify([DECK[0].id])) return `After Again the saved list should lose that card: ${JSON.stringify([DECK[0].id])}. It is ${s.again}. Save every change to the list, not only I knew it.`;
  if (s.reset.stored !== null && JSON.stringify(stored(s.reset.stored)) !== '[]') return 'Start over should also clear the saved list.';
  if (s.start !== scoreText(startIds.length)) {
    return `The page opened with ${JSON.stringify(startIds)} saved, so it should start at "${scoreText(startIds.length)}". It says "${s.start}". Start the state from what is saved: useState(loadKnown).`;
  }
  if (s.reads > 0) {
    return 'The page reads localStorage every time it renders, not only when it opens: useState(loadKnown()) calls loadKnown on every render and then throws the answer away. Hand useState the function itself, useState(loadKnown), and React calls it once.';
  }
  if (!/try\s*\{[\s\S]{0,400}?JSON\.parse/.test(codeOf(files))) {
    return 'Almost: when the saved text isn\'t valid JSON, JSON.parse throws and the page shows nothing at all. Put it inside try { ... } catch { return []; }.';
  }
  return true;
};

// ---------------------------------------------------------------------------

const tutorial = {
  slug: 'flashcard-components',
  number: 2,
  title: 'The flashcard page, as components',
  situation: 'The team\'s flashcard page works, but every change means finding the right element, emptying it and filling it again, and remembering to call render() after each one. A new teammate added a list of all the cards and the score stopped matching it. You rebuild the page in React: small components that each show one thing, and state that React keeps on screen for you.',
  level: 'Beginner',
  hours: 3,
  free: false,
  skills: ['components', 'props and children', 'lists and keys', 'useState', 'events', 'lifting state up', 'derived values', 'localStorage'],
  aws: [],
  overview: 'You\'ll rebuild the flashcard study page in React, one piece at a time: split it into components, show lists with keys that survive reordering, flip and move with state, share what you know between components, and remember it in the browser. Then you\'ll make the same app with Vite on your own computer.',
  steps: [
    {
      id: 'why-components',
      kind: 'read',
      title: 'From render() to components',
      minutes: 6,
      body: `JavaScript Tutorial 1 built a flashcard page in plain JavaScript. It kept a \`state\` object, and after every change it called \`render()\`, which found each element and set its text:

\`\`\`js
document.querySelector('#front-text').textContent = card.front;
const tags = document.querySelector('#tags');
tags.textContent = ''; // empty it first, or old tags pile up
\`\`\`

That works, and it's exactly the idea React is built on: **the page is a function of the state**. What React takes off your hands is the part that goes wrong as a page grows:

| Plain JavaScript | React |
|---|---|
| You find elements with \`querySelector\` and change them | You return what the page should look like, as JSX |
| You call \`render()\` after every change, and forget one | Setting state tells React to draw that part again |
| \`render()\` must empty lists first | React compares the new JSX with the last and changes only what differs |
| One big \`render()\` for the whole page | Small **components**, each drawing one piece |

Add a list of all the cards to the old page and you have two places to keep in step with the score, by hand. In React, both read the same state, so they can't disagree.

### The page you'll build

The same eight AWS cards, in five components:

\`\`\`text
App            keeps the state: which card, flipped or not, which cards you know
├─ Panel       a box with a heading, around whatever you put in it
├─ Flashcard   one card: question, answer, tags, buttons
├─ ProgressBar "3 of 8 known"
└─ CardList    every card, with a hint you can open, sorted if you like
\`\`\`

The files are laid out the way a new Vite project lays them out (*Build it* at the end makes one): \`index.html\` loads \`main.jsx\`, which renders \`App\` inside \`<StrictMode>\`. Strict Mode is a development helper: it runs some of your code twice on purpose, to show bugs early. The read step *Lifting state up, and what not to keep in state* shows it catching one.

The cards live in \`deck.js\`, apart from the components that show them: data in one place, the way to show it in another.`,
    },
    {
      id: 'props',
      kind: 'read',
      title: 'Props, children and defaults',
      minutes: 6,
      body: `Tutorial 1 gave a component one prop: \`<Card front="What is Amazon S3?" />\`. A prop can be any JavaScript value: text, a number, a whole card object, a function.

\`\`\`jsx
<Flashcard card={DECK[0]} />
\`\`\`

Inside, React calls your function with **one object** holding every prop. Taking the parts you need out of it is called **destructuring**:

\`\`\`jsx
function Flashcard({ card }) {      // the same as: function Flashcard(props) { const card = props.card;
  return <p className="front">{card.front}</p>;
}
\`\`\`

A common slip is \`function Flashcard(card)\`: then \`card\` is the props object, and \`card.front\` is \`undefined\`.

### Defaults

Destructuring can give a prop a value for when it isn't passed:

\`\`\`jsx
function ProgressBar({ known = 0, total }) {
  return <p className="score">{known} of {total} known</p>;
}

<ProgressBar total={8} />     // "0 of 8 known"
\`\`\`

### children

Whatever you put **between** a component's opening and closing tags arrives as a prop called \`children\`. That lets a component wrap things it knows nothing about:

\`\`\`jsx
function Panel({ title, children }) {
  return (
    <section className="panel">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

<Panel title="Study">
  <Flashcard card={DECK[0]} />
</Panel>
\`\`\`

\`Panel\` draws the box and heading; the card inside is up to whoever uses it. Forget \`{children}\` and the box comes out empty.

### Files

Each component can have its own file, exported by name and imported where it's used:

\`\`\`jsx
// Flashcard.jsx
export function Flashcard({ card }) { /* ... */ }

// App.jsx
import { Flashcard } from './Flashcard.jsx';
\`\`\`

Small components that only one file uses (like \`Panel\` here) can stay in that file. Both are fine; split a file when it gets hard to find things in.`,
    },
    {
      id: 'split-components',
      kind: 'try',
      runtime: 'react',
      title: 'Split the page into components',
      minutes: 15,
      body: '`App.jsx` draws the whole page in one component. Make it three smaller ones, and leave `App` as a short list of what goes where.',
      task: `Write three components and use them in \`App\`:
- \`Flashcard({ card })\` in \`Flashcard.jsx\`: the \`<article className="flashcard">\` with the card's front and difficulty.
- \`ProgressBar({ known = 0, total })\` in \`ProgressBar.jsx\`: the \`<div className="progress">\`, saying **0 of 8 known** when \`known\` isn't passed.
- \`Panel({ title, children })\` in \`App.jsx\`: a \`<section className="panel">\` with the title in an \`<h2>\`, then its children.

\`App\` then shows \`<Panel title="Study">\` around \`<Flashcard card={DECK[0]} />\`, and \`<Panel title="Your progress">\` around \`<ProgressBar total={DECK.length} />\`.`,
      hint: 'Move the markup as it is into each component, and put the props where the values were: `{card.front}`, `{known} of {total} known`, `{title}`, `{children}`. Export them by name (`export function Flashcard...`) and import them in App: `import { Flashcard } from \'./Flashcard.jsx\';`.',
      solution: { 'App.jsx': APP_1, 'Flashcard.jsx': FLASHCARD_1, 'ProgressBar.jsx': PROGRESS },
      files: pageFiles({ app: APP_INLINE, flashcard: FLASHCARD_TODO, progress: PROGRESS_TODO }),
      scenario: {},
      probe: COMPONENTS_PROBE,
      check: checkComponents,
      success: 'Same page, but now each piece has a name. `App` reads like a table of contents, and the next steps only change one component at a time.',
    },
    {
      id: 'lists-and-keys',
      kind: 'read',
      title: 'Lists and keys',
      minutes: 6,
      body: `To show a list, turn the data into JSX with \`map\`, the same array method you know from JavaScript:

\`\`\`jsx
<ul className="tags">
  {card.tags.map((tag) => <li key={tag}>{tag}</li>)}
</ul>
\`\`\`

No loop that empties the list first: return the new list, and React works out what changed.

### Why every item needs a key

Each element that \`map\` returns needs a \`key\`: a string or number that says which item it is, unique among its siblings. Keys let React match each item with the one it drew last time, so when the list is **sorted, added to or deleted from**, React moves the right elements instead of rewriting them. Leave the key out and React prints a warning in the console: *Each child in a list should have a unique "key" prop.*

The best key is an id that comes with the data, like each card's \`id\`. For tags, the text itself is unique within a card.

### Why not the position?

\`map\` also hands you the index, and \`key={index}\` makes the warning go away. React uses the index anyway when there's no key. But the index belongs to the **position**, not the item. Sort the list and a different card is now at position 1, so React keeps position 1's element, and anything that element remembers, and just gives it the other card's text.

In the next step each row of the card list remembers whether its hint is open. Open the Lambda card's hint, sort the list, and with index keys the open hint jumps to whichever card moved into that position. With \`key={card.id}\` it stays with Lambda.

Two more rules from the React docs:
- **Keys must not change between renders.** \`key={Math.random()}\` is new every time, so React throws every row away and makes it again: slow, and every open hint closes.
- **A component doesn't receive \`key\` as a prop.** It's for React only. If \`CardRow\` needs the id, pass it as well: \`<CardRow key={card.id} card={card} />\`.

### Sorting without breaking anything

\`sort()\` changes the array it's called on. Sorting \`cards\`, the array \`App\` passed in, would change \`App\`'s data behind its back. So the list sorts a copy:

\`\`\`jsx
const shown = hardestFirst ? [...cards].sort(byDifficulty) : cards;
\`\`\``,
    },
    {
      id: 'card-list',
      kind: 'try',
      runtime: 'react',
      title: 'Tags and the card list',
      minutes: 15,
      body: 'The page has a third panel now, **All cards**. `CardList.jsx` is mostly written: `CardRow` draws one row with its own Hint button, and the **Hardest first** button sorts a copy of the cards. Two lists are missing.',
      task: `1. In \`Flashcard.jsx\`, list the card's tags: a \`<ul className="tags">\` with one \`<li>\` per tag.
2. In \`CardList.jsx\`, draw one \`<CardRow>\` per card in \`shown\`, inside the \`<ul className="card-list">\`.

Give every item a key that stays with it. Then try it in the preview: open a hint, press **Hardest first**, and the open hint should still be under the same card.`,
      hint: '`{card.tags.map((tag) => <li key={tag}>{tag}</li>)}` and `{shown.map((card) => <CardRow key={card.id} card={card} />)}`. The key goes on the element `map` returns.',
      solution: { 'Flashcard.jsx': FLASHCARD_2, 'CardList.jsx': CARDLIST_2 },
      files: pageFiles({ app: APP_2, flashcard: FLASHCARD_2_STARTER, cardList: CARDLIST_2_STARTER }),
      scenario: {},
      probe: LIST_PROBE,
      check: checkList,
      success: 'Keys from the data mean every row keeps what it remembers wherever the list moves it. Try `key={index}` in the preview and sort again to see the hint jump.',
    },
    {
      id: 'state-and-events',
      kind: 'read',
      title: 'State and events',
      minutes: 7,
      body: `A component's plain variables start again every time it renders, and changing one tells React nothing. For anything that changes on screen, use **state**:

\`\`\`jsx
import { useState } from 'react';

const [flipped, setFlipped] = useState(false);
\`\`\`

\`useState(false)\` gives the value for this render and a **set function**. Calling \`setFlipped(true)\` stores the new value and asks React to render the component again, which shows it.

### Events

JSX takes event handlers as props: \`onClick\`, \`onChange\`, \`onKeyDown\`. Pass a **function**, as with \`addEventListener\`:

\`\`\`jsx
<button onClick={() => setFlipped(!flipped)}>Flip</button>   // right: runs on each click
<button onClick={setFlipped(!flipped)}>Flip</button>         // wrong: runs while rendering
\`\`\`

A child can't change its parent's state, but the parent can hand it a function that does: \`<Flashcard onFlip={() => setFlipped(!flipped)} />\`, and inside, \`<button onClick={onFlip}>\`. By habit these props are called \`onSomething\`.

### Showing something only sometimes

\`\`\`jsx
{flipped && <p className="back">{card.back}</p>}
{flipped ? 'Hide the answer' : 'Show the answer'}
\`\`\`

\`&&\` shows the right side only when the left is true; \`? :\` picks one of two.

### State is a snapshot

A set function doesn't change the variable you already have: it changes what the **next** render gets. So inside one click:

\`\`\`jsx
setIndex(index + 1);
setIndex(index + 1);   // index is still 0 here: both say "make it 1"
\`\`\`

The card moves once. When the new value depends on the old one, pass an **updater function**. React queues it and hands it the latest value:

\`\`\`jsx
setIndex((i) => i + 1);
setIndex((i) => i + 1);   // gets 1, makes 2
\`\`\`

The next step's **Skip 2** button calls \`move(1)\` twice, so only an updater gets it right.

### Never change state in place

Objects and arrays in state are read-only. Make a new one instead of changing the old:

| Instead of | Write |
|---|---|
| \`known.push(id)\` | \`[...known, id]\` |
| \`known.splice(i, 1)\` | \`known.filter((x) => x !== id)\` |
| \`cards.sort(...)\` | \`[...cards].sort(...)\` |
| \`progress.index = 2\` | \`{ ...progress, index: 2 }\` |

React compares the new value with the old: hand it the same array, changed in place, and it sees nothing new and may not render at all.`,
    },
    {
      id: 'flip-and-move',
      kind: 'try',
      runtime: 'react',
      title: 'Flip and move with state',
      minutes: 20,
      body: '`App` keeps `index` and `flipped` in plain variables, so the buttons change them and nothing happens. `Flashcard` now takes `flipped` and `onFlip`, and has a **Show the answer** button.',
      task: `Make the study panel work:
- **Show the answer** shows the card's back in a \`<p className="back">\`, and hides it again on a second click. Show it only while \`flipped\` is true.
- **Next** and **Previous** move one card; after the last card comes the first, and before the first the last. A new card starts face up.
- **Skip 2** calls \`move(1)\` twice: it must move two cards.`,
      hint: '`const [index, setIndex] = useState(0);` and `const [flipped, setFlipped] = useState(false);`. In `move`: `setIndex((i) => (i + step + DECK.length) % DECK.length); setFlipped(false);`. In Flashcard: `{flipped && <p className="back">{card.back}</p>}`.',
      solution: { 'App.jsx': APP_3, 'Flashcard.jsx': FLASHCARD_3 },
      files: pageFiles({ app: APP_3_STARTER, flashcard: FLASHCARD_3_STARTER, cardList: CARDLIST_2 }),
      scenario: {},
      probe: STATE_PROBE,
      check: checkState,
      success: 'The buttons only change state; React draws the result. Compare that with Tutorial 1\'s `render()`: nothing here finds an element or empties a list.',
    },
    {
      id: 'share-state',
      kind: 'read',
      title: 'Lifting state up, and what not to keep in state',
      minutes: 6,
      body: `Now the cards you know. A first try puts the list where the buttons are, in \`Flashcard\`:

\`\`\`jsx
function Flashcard({ card }) {
  const [known, setKnown] = useState([]);
  // ...
}
\`\`\`

The buttons work, but \`ProgressBar\` and \`CardList\` need the same list, and a component's state is its own: no other component can read it. The React docs' answer is **lifting state up**: remove the state from the component that has it, move it to the closest parent that every user of it shares (here \`App\`), and pass it down as props, together with functions that change it.

\`\`\`jsx
// App
const [known, setKnown] = useState([]);

<Flashcard card={card} known={known.includes(card.id)} onKnow={markKnown} onAgain={markAgain} />
<ProgressBar known={known.length} total={DECK.length} />
<CardList cards={DECK} known={known} />
\`\`\`

One list, three readers: the score, the card's colour and the ticks in the card list can never disagree. Data goes down as props; changes come back up through the \`on...\` functions.

### Don't keep what you can compute

It's tempting to add \`const [knownCount, setKnownCount] = useState(0)\` for the score, and update it whenever the list changes. Don't: it's **redundant state**. If you can calculate something from props or existing state while rendering, calculate it:

\`\`\`jsx
known.length                    // the score
known.includes(card.id)         // is this card known?
\`\`\`

Two pieces of state that must agree will, sooner or later, not: someone adds Start over and resets one of them. A value computed during render is always right, and it's less code. [Choosing the State Structure](https://react.dev/learn/choosing-the-state-structure) lists this with its neighbours: group related state, avoid contradictions, avoid redundant state, avoid duplication, avoid deeply nested state.

### One place that changes the list

\`App\` gets three ways to change \`known\`: I knew it, Again and Start over. Sending all three through one small function, \`updateKnown(next)\`, gives you one place to add things later. The last practice step adds saving there.

A card counts once, so I knew it adds the id only when it isn't there yet:

\`\`\`jsx
function markKnown() {
  if (!known.includes(card.id)) updateKnown([...known, card.id]);
}
\`\`\`

### Strict Mode catches a change in place

An updater function changing the list it was given looks harmless:

\`\`\`jsx
setKnown((k) => { k.push(card.id); return k; });   // wrong: changes k in place
\`\`\`

In Strict Mode, React calls updater functions twice in development to help you find accidental impurities ([useState](https://react.dev/reference/react/useState)). A pure updater gives the same answer both times. This one pushes into the same array twice, so in development one click puts the card in the list twice. The score even stays at 0 after the click, because React got the same array back, and jumps to 2 on the next render: odd enough that you notice the mistake now, not in production. \`(k) => [...k, card.id]\` makes a new array and is safe to call twice.`,
    },
    {
      id: 'lift-state',
      kind: 'try',
      runtime: 'react',
      title: 'Share what you know',
      minutes: 20,
      body: '`Flashcard` has **I knew it** and **Again**, with the known list in its own state. The score always says 0, and the card list never shows a tick. `CardRow` already takes a `known` prop (true or false).',
      task: `Lift the list of known card ids up to \`App\`, and share it:
- **I knew it** adds the current card (once); **Again** takes it out. Both keep the same card on screen.
- \`ProgressBar\` shows how many are known, and the card gets the class \`known\` (\`Flashcard\` takes \`known\`, \`onKnow\` and \`onAgain\` props).
- \`CardList\` takes \`known\` and marks each known card's row.
- **Start over** empties the list and goes back to the first card, face up.

Never change the array in place, and don't keep the score in a state of its own: compute it from the list.`,
      hint: 'In App: `const [known, setKnown] = useState([]);` and `function updateKnown(next) { setKnown(next); }`, then `function markKnown() { if (!known.includes(card.id)) updateKnown([...known, card.id]); }`, `function markAgain() { updateKnown(known.filter((id) => id !== card.id)); }`, and `updateKnown([])` in startOver. Pass `known={known.length}` to ProgressBar and `known={known}` to CardList, which gives each row `known={known.includes(card.id)}`.',
      solution: { 'App.jsx': APP_4, 'Flashcard.jsx': FLASHCARD_4, 'CardList.jsx': CARDLIST_4 },
      files: pageFiles({ app: APP_4_STARTER, flashcard: FLASHCARD_4_STARTER, cardList: CARDLIST_4_STARTER }),
      scenario: {},
      probe: LIFT_PROBE,
      check: checkLift,
      success: 'One list in `App`, read by three components, and every number on the page computed from it. That is most of React: state in the closest common parent, props down, functions up.',
    },
    {
      id: 'remember',
      kind: 'read',
      title: 'Remembering, without an effect',
      minutes: 6,
      body: `The page should remember which cards you know when you close it. As in JavaScript Tutorial 1, \`localStorage\` keeps text for this site in this browser, and JSON turns the list into text and back.

Two questions are new in React: **when** to read, and **when** to save.

### Read once: hand useState a function

\`\`\`jsx
const [known, setKnown] = useState(loadKnown());   // calls loadKnown on every render
const [known, setKnown] = useState(loadKnown);     // calls it only for the first render
\`\`\`

\`useState\` only uses its argument for the first render and ignores it after. With \`loadKnown()\` the function still **runs** every render (every click), reading and parsing storage for nothing. Passing the function itself, without brackets, makes it an **initializer function**: React calls it once, when the component first appears. In Strict Mode, React calls an initializer twice in development to help you find accidental side effects; a function that only reads is unaffected.

### Save in the event that changed it

React has \`useEffect\` for code that should run *because a component is on screen*. Tutorial 3 is about effects, for loading data from an API. An effect could save the list after every render that changed it:

\`\`\`jsx
useEffect(() => { saveKnown(known); }, [known]);
\`\`\`

That works, and the check accepts it. But the React docs give a test for choosing: ask **why** the code runs. The list is saved because someone pressed I knew it, Again or Start over, not because the page was shown. Code caused by a particular interaction belongs in the event handler. Here that's one place, since every change goes through \`updateKnown\`:

\`\`\`jsx
function updateKnown(next) {
  setKnown(next);
  saveKnown(next);   // next, not known: known is still this render's snapshot
}
\`\`\`

This tutorial saves in \`updateKnown\`: one line, it runs exactly when the list changes, and it doesn't also run when the page opens, as the effect does (twice in development, under Strict Mode).

### Broken text

If the saved text isn't JSON (edited by hand, or saved by an older version of the page), \`JSON.parse\` throws, and an error while rendering stops the whole app. \`loadKnown\` catches it and starts with \`[]\`.

> \`localStorage\` belongs to one browser on one device. That's fine for study progress, and wrong for anything secret. Tutorial 4 adds sign-in with Amazon Cognito.`,
    },
    {
      id: 'remember-known',
      kind: 'try',
      runtime: 'react',
      title: 'Remember the known cards',
      minutes: 15,
      body: `This page has saved progress from an earlier visit: two known cards. It still opens on **0 of ${TOTAL} known**. Mark a few cards, press **Run the page** again, and see that it remembers.`,
      task: `In \`App.jsx\`:
- \`loadKnown()\` returns the list saved under \`'${STORAGE_KEY}'\`, or \`[]\` when nothing is saved or the text isn't valid JSON.
- \`saveKnown(ids)\` saves the list as JSON text under the same key.
- \`known\` starts from the saved list, read once when the page opens.
- Every change to the list is saved (all of them go through \`updateKnown\`).`,
      hint: '`const saved = localStorage.getItem(STORAGE_KEY); if (saved === null) return [];` then `try { const ids = JSON.parse(saved); return Array.isArray(ids) ? ids : []; } catch { return []; }`. Save with `localStorage.setItem(STORAGE_KEY, JSON.stringify(ids))`. Start with `useState(loadKnown)`, and call `saveKnown(next)` in `updateKnown`.',
      solution: { 'App.jsx': APP_5 },
      files: pageFiles({ app: APP_5_STARTER, flashcard: FLASHCARD_4, cardList: CARDLIST_4 }),
      scenario: { storage: { [STORAGE_KEY]: JSON.stringify(['s3-bucket', 'iam-least']) } },
      probe: REMEMBER_PROBE,
      check: checkRemember,
      success: 'The page reads storage once, saves on every change, and survives broken text. Close it, open it, and your known cards are still ticked.',
    },
    {
      id: 'quiz',
      kind: 'quiz',
      title: 'Check yourself',
      minutes: 6,
      questions: [
        { q: 'In plain JavaScript, `render()` had to empty `#tags` before adding the new tags. Why doesn\'t the React version?', options: ['React lists can only hold one item', 'You return the whole new list and React changes only what differs from the last render', 'React empties the page before every render', 'Tags are kept in localStorage'], answer: 1, explain: 'You describe what the page should look like now; React compares it with what it drew last time and updates the DOM to match.' },
        { q: 'What does `function Flashcard(card)` get in `card`?', options: ['The card you passed as card={...}', 'The props object, so card.front is undefined', 'Nothing: it\'s an error', 'The card\'s key'], answer: 1, explain: 'React calls a component with one object holding every prop. `function Flashcard({ card })` takes the card out of it.' },
        { q: 'A list can be sorted and cards deleted. Which key should each row get?', options: ['key={index}', 'key={Math.random()}', 'key={card.id}', 'No key: React works it out'], answer: 2, explain: 'An id from the data stays with the card wherever it moves. An index belongs to the position, and a random key changes every render, so React rebuilds every row.' },
        { q: '`index` is 0. One click runs `setIndex(index + 1); setIndex(index + 1);`. What is `index` on the next render?', options: ['0', '1', '2', 'An error'], answer: 1, explain: 'Both calls read the same snapshot, 0, and both ask for 1. `setIndex((i) => i + 1)` twice gives 2.' },
        { q: 'What is wrong with `known.push(card.id); setKnown(known);`?', options: ['Nothing', 'push is slower than spread', 'It changes the array in place and hands React the same array, so React may not render again', 'setKnown only takes numbers'], answer: 2, explain: 'Treat arrays in state as read-only: `setKnown([...known, card.id])` makes a new array React can tell apart from the old one.' },
        { q: 'Where should the number of known cards come from?', options: ['A knownCount state, updated with the list', 'known.length, computed while rendering', 'localStorage, read in ProgressBar', 'A global variable'], answer: 1, explain: 'It can be calculated from existing state, so keeping it in state too is redundant, and two values that must agree eventually won\'t.' },
        { q: 'Why `useState(loadKnown)` and not `useState(loadKnown())`?', options: ['They are the same', 'The first passes the function, which React calls only for the first render; the second calls it on every render', 'The second is the only one that works in Strict Mode', 'The first saves the list'], answer: 1, explain: 'useState ignores its argument after the first render, but `loadKnown()` would still run each time. An initializer function runs once.' },
        { q: 'The list of known cards changes because someone pressed I knew it. Where does saving it belong, by the React docs\' rule?', options: ['In an effect, because it changes the page', 'In the event handler, because a particular interaction caused it', 'In ProgressBar, which shows it', 'In main.jsx'], answer: 1, explain: 'Effects are for code that runs because a component was displayed. Code caused by an interaction goes in its event handler; here, in updateKnown.' },
      ],
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards',
      minutes: 5,
      cards: [
        { id: 'react2-props', front: 'Read a `card` prop in a component', back: '`function Flashcard({ card }) { ... }`: React passes one object with every prop; destructure what you need.', tags: ['props'], difficulty: 'easy' },
        { id: 'react2-default', front: 'Give the prop `known` a default of 0', back: '`function ProgressBar({ known = 0, total })`', tags: ['props'], difficulty: 'easy' },
        { id: 'react2-children', front: 'What is the `children` prop?', back: 'Whatever is written between a component\'s opening and closing tags. The component shows it with `{children}`.', tags: ['props'], difficulty: 'easy' },
        { id: 'react2-key', front: 'Why not `key={index}` on a list that can be sorted?', back: 'The index belongs to the position. After sorting, React keeps each position\'s element and its state, and gives it another item\'s data. Use an id from the data.', tags: ['lists', 'keys'], difficulty: 'medium' },
        { id: 'react2-key-prop', front: 'Can a component read its own `key`?', back: 'No. The key is for React only. Pass the id again as another prop if the component needs it.', tags: ['keys'], difficulty: 'medium' },
        { id: 'react2-updater', front: 'Move two cards in one click', back: '`setIndex((i) => i + 1)` twice. An updater gets the value React has queued so far; `setIndex(index + 1)` twice moves one.', tags: ['state'], difficulty: 'medium' },
        { id: 'react2-copy', front: 'Add `id` to the array `known` in state', back: '`setKnown([...known, id])`. Never `known.push(id)`: state is read-only.', hint: 'A new array', tags: ['state', 'arrays'], difficulty: 'easy' },
        { id: 'react2-lift', front: 'Two components need the same state. Where does it go?', back: 'In their closest common parent, passed down as props together with functions that change it: lifting state up.', tags: ['state'], difficulty: 'medium' },
        { id: 'react2-derived', front: 'Should the score have its own state?', back: 'No: compute it while rendering, `known.length`. State that repeats other state drifts out of step.', tags: ['state'], difficulty: 'medium' },
        { id: 'react2-lazy', front: 'Read localStorage once, for the first render only', back: '`useState(loadKnown)`: pass the function itself. `useState(loadKnown())` runs it on every render.', tags: ['state', 'storage'], difficulty: 'hard' },
      ],
    },
    {
      id: 'build',
      kind: 'build',
      title: 'Build it on your computer',
      minutes: 30,
      body: `Make the same app as a real Vite project. Nothing in this tutorial uses AWS: there is nothing to create in your account and nothing to pay. Putting the app on AWS is Tutorial 5.

1. **Check Node.js.** Vite needs Node.js 20.19 or newer, or 22.12 or newer, and some templates need a newer one ([vite.dev](https://vite.dev/guide/), read on 2026-12-01):

\`\`\`sh
node --version
\`\`\`

If that says the command isn't found, or shows a version older than 20.19, install the current LTS release (Node.js 24) from [nodejs.org](https://nodejs.org), as JavaScript Tutorial 3 does, then open a new terminal and check again.

2. **Make the project** with Vite's React template, in your projects folder:

\`\`\`sh
mkdir -p ~/aws-study-projects/react
cd ~/aws-study-projects/react
npm create vite@latest flashcards -- --template react --no-interactive
cd flashcards
npm install
\`\`\`

The extra \`--\` passes the rest on to Vite's tool: \`--template react\` picks the React template, and \`--no-interactive\` makes the project without asking any questions ([vite.dev](https://vite.dev/guide/)). Without it, Vite may offer to install and start the app right away: answer No, so the next two lines run as written.

3. **Copy in the files.** Use the download buttons below (or copy each editor tab of the last step) and save them all in the project's \`src\` folder: \`App.jsx\` and \`main.jsx\` replace the template's, and \`Flashcard.jsx\`, \`CardList.jsx\`, \`ProgressBar.jsx\`, \`deck.js\` and \`style.css\` are new. The template's own \`index.html\` already loads \`/src/main.jsx\`, so keep it. Its \`App.css\` and \`index.css\` aren't imported any more; delete them if you like:

\`\`\`sh
rm -f src/App.css src/index.css
\`\`\`

4. **Run it:**

\`\`\`sh
npm run dev
\`\`\`

Open the address it prints (\`http://localhost:5173\`). Edit a component and save: the page updates without a reload. Open the browser's console (right-click, **Inspect**, **Console**) and you'll see React's warnings there too, the same as on this site. Press Ctrl+C in the terminal to stop it.

5. **Make it yours.** Add cards for the exam you're studying to \`deck.js\`, each with its own \`id\`, and sort the list your way.

6. **Build it.** This makes the files a web server would send, in \`dist/\`:

\`\`\`sh
npm run build
\`\`\`

\`dist/\` is what Tutorial 5 puts on AWS. Until then, put the project on GitHub (see *Start here*).`,
      downloads: [
        { label: 'Download App.jsx', filename: 'App.jsx', content: () => FINAL['App.jsx'] },
        { label: 'Download Flashcard.jsx', filename: 'Flashcard.jsx', content: () => FINAL['Flashcard.jsx'] },
        { label: 'Download CardList.jsx', filename: 'CardList.jsx', content: () => FINAL['CardList.jsx'] },
        { label: 'Download ProgressBar.jsx', filename: 'ProgressBar.jsx', content: () => FINAL['ProgressBar.jsx'] },
        { label: 'Download deck.js', filename: 'deck.js', content: () => FINAL['deck.js'] },
        { label: 'Download main.jsx', filename: 'main.jsx', content: () => FINAL['main.jsx'] },
        { label: 'Download style.css', filename: 'style.css', content: () => FINAL['style.css'] },
      ],
      checklist: [
        'npm run dev shows the flashcard page on my computer',
        'Known cards are still ticked after I reload the page',
        'I added at least three cards of my own',
        'npm run build makes a dist folder',
      ],
    },
  ],
};

export default tutorial;
