// Tutorial 2's checks, tried the way learners will try them: for each practice
// step, the starter and wrong answers that must not pass (with the feedback they
// should get), right answers in other styles, a second Check on a page that was
// already used (saved progress in its storage), how long each check takes, and
// that each step's starter is the step before's answer.
import { describe, it, expect } from 'vitest';
import { runWebPage } from '../../../engine/js/webJsdom';
import { tutorialProblems } from '../../validate';
import tutorial, {
  DECK, STORAGE_KEY, APP_1, APP_2, APP_3, APP_4, APP_5, FLASHCARD_1, FLASHCARD_2, FLASHCARD_3, FLASHCARD_4,
  CARDLIST_2, CARDLIST_4, PROGRESS, ROWS,
} from './02-flashcard-components';

const step = (id) => tutorial.steps.find((s) => s.id === id);
const swap = (text, from, to) => {
  if (!text.includes(from)) throw new Error(`"${from}" is not in the file`);
  return text.split(from).join(to);
};
const edit = (text, ...pairs) => pairs.reduce((t, [from, to]) => swap(t, from, to), text);

// The step's files: the starters, the step's answer over them, then `changes` ({ path: code })
const filesOf = (s, changes = {}, { starter = false } = {}) => Object.fromEntries(s.files.map((f) => [f.path,
  changes[f.path] ?? (starter ? null : s.solution[f.path]) ?? f.starter]));

// One press of Check, as the page does it: the page and a hidden copy for the probe, both
// starting from `storage` (the scenario's, or what an earlier visit left)
const press = async (id, changes, { starter = false, storage } = {}) => {
  const s = step(id);
  const files = filesOf(s, changes, { starter });
  const started = performance.now();
  const r = await runWebPage({ files, storage: storage ?? s.scenario.storage, web: s.scenario.web, probe: s.probe, react: true });
  const verdict = s.check({ result: r.result, probe: r.probe, probeError: r.probeError, files, diagnostics: r.diagnostics, kind: 'run', sources: files });
  return { verdict, r, ms: performance.now() - started };
};

const expectVerdict = async (id, changes, expected, opts) => {
  const { verdict, r } = await press(id, changes, opts);
  const got = verdict === true ? 'PASS' : String(verdict);
  const detail = `${String(JSON.stringify(r.result)).slice(0, 1500)}\n${String(JSON.stringify(r.probe)).slice(0, 1500)}`;
  if (expected instanceof RegExp) {
    if (verdict === true || !expected.test(got)) throw new Error(`expected feedback like ${expected}, got: ${got}\n${detail}`);
  } else if (got !== expected) {
    throw new Error(`expected ${expected}, got: ${got}\n${detail}`);
  }
};

const cases = (id, list) => {
  describe(`flashcard-components / ${id}`, () => {
    for (const [name, expected, changes, opts] of list) {
      it(name, async () => { await expectVerdict(id, typeof changes === 'function' ? changes() : changes, expected, opts); }, 20000);
    }
  });
};

describe('flashcard-components', () => {
  it('is well formed', () => {
    expect(tutorialProblems(tutorial)).toEqual([]);
    expect(tutorial.free).toBe(false);
  });

  it('starts each practice step from the step before\'s answer', () => {
    const starters = (id) => Object.fromEntries(step(id).files.map((f) => [f.path, f.starter]));
    expect(starters('card-list')['ProgressBar.jsx']).toBe(PROGRESS);
    expect(swap(APP_2, '      <Panel title="All cards">\n        <CardList cards={DECK} />\n      </Panel>\n', '')
      .replace("import { CardList } from './CardList.jsx';\n", '')).toBe(APP_1);
    expect(starters('flip-and-move')['CardList.jsx']).toBe(CARDLIST_2);
    expect(starters('remember-known')['Flashcard.jsx']).toBe(FLASHCARD_4);
    expect(starters('remember-known')['CardList.jsx']).toBe(CARDLIST_4);
    // Every step's page has the same data and Vite files
    for (const s of tutorial.steps.filter((x) => x.kind === 'try')) {
      expect(s.files.map((f) => f.path).slice(-4)).toEqual(['deck.js', 'main.jsx', 'index.html', 'style.css']);
    }
    // The data file is the deck itself
    const deck = step('split-components').files.find((f) => f.path === 'deck.js').starter;
    for (const c of DECK) expect(deck).toContain(`id: '${c.id}'`);
  });

  it('has no regex lookbehind in the course file (old Safari)', async () => {
    const { readFileSync } = await import('node:fs');
    const text = readFileSync(new URL('./02-flashcard-components.js', import.meta.url), 'utf8');
    expect(text).not.toMatch(/\(\?<[=!]/);
  });

  it('checks each answer quickly', async () => {
    for (const s of tutorial.steps.filter((x) => x.kind === 'try')) {
      const { verdict, ms } = await press(s.id, {});
      expect(verdict, s.id).toBe(true);
      expect(ms, s.id).toBeLessThan(4000);
    }
  }, 60000);
});

// ---------------------------------------------------------------------------

const ONE_FILE = `import { DECK } from './deck.js';

const Panel = ({ title, children }) => (
  <section className="panel">
    <h2>{title}</h2>
    {children}
  </section>
);

const Flashcard = ({ card }) => (
  <article className="flashcard">
    <p className="front">{card.front}</p>
    <p className="level">{card.difficulty}</p>
  </article>
);

const ProgressBar = ({ known = 0, total }) => (
  <div className="progress">
    <progress value={known} max={total} />
    <p className="score">{known} of {total} known</p>
  </div>
);

export default function App() {
  return (
    <main>
      <h1>AWS flashcards</h1>
      <Panel title="Study"><Flashcard card={DECK[0]} /></Panel>
      <Panel title="Your progress"><ProgressBar total={DECK.length} /></Panel>
    </main>
  );
}
`;

cases('split-components', [
  ['the answer passes', 'PASS', {}],
  ['the starter does not', /Write a component called Flashcard/, {}, { starter: true }],
  ['style: every component in App.jsx, as arrow functions', 'PASS', { 'App.jsx': ONE_FILE, 'Flashcard.jsx': '// moved to App.jsx\n', 'ProgressBar.jsx': '// moved to App.jsx\n' }],
  ['style: a props object instead of destructuring', 'PASS', {
    'Flashcard.jsx': edit(FLASHCARD_1, ['({ card })', '(props)'], ['  return (', '  const card = props.card;\n  return (']),
  }],
  ['mistake: Panel leaves out its children', /\{children\}/, { 'App.jsx': swap(APP_1, '      {children}\n', '') }],
  ['mistake: Flashcard(card) takes the props object', /function Flashcard\(\{ card \}\)/, { 'Flashcard.jsx': swap(FLASHCARD_1, '({ card })', '(card)') }],
  ['mistake: no default for known', /known = 0/, { 'ProgressBar.jsx': swap(PROGRESS, 'known = 0, total', 'known, total') }],
  ['mistake: components written but App still draws the markup', /App should use the Flashcard component/, () => ({
    'App.jsx': swap(step('split-components').files[0].starter, 'export default function App', 'function Panel({ title, children }) {\n  return <section className="panel"><h2>{title}</h2>{children}</section>;\n}\n\nexport default function App'),
  })],
  ['mistake: Panel\'s title not shown', /show the title prop/, { 'App.jsx': swap(APP_1, '<h2>{title}</h2>', '<h2>Panel</h2>') }],
]);

cases('card-list', [
  ['the answer passes', 'PASS', {}],
  ['the starter does not', /should list its tags/, {}, { starter: true }],
  ['style: a map with a block body and the tag plus the card id as key', 'PASS', {
    'CardList.jsx': swap(CARDLIST_2, ROWS, `        {shown.map((card) => {
          return <CardRow key={card.id} card={card} />;
        })}`),
    'Flashcard.jsx': swap(FLASHCARD_2, '<li key={tag}>', '<li key={card.id + tag}>'),
  }],
  ['mistake: the index as key', /index as key/, { 'CardList.jsx': swap(CARDLIST_2, ROWS, '        {shown.map((card, index) => <CardRow key={index} card={card} />)}') }],
  ['mistake: a random key', /Math\.random/, { 'CardList.jsx': swap(CARDLIST_2, ROWS, '        {shown.map((card) => <CardRow key={Math.random()} card={card} />)}') }],
  ['mistake: no key on the rows', /unique "key" prop/, { 'CardList.jsx': swap(CARDLIST_2, ROWS, '        {shown.map((card) => <CardRow card={card} />)}') }],
  ['mistake: no key on the tags', /unique "key" prop/, { 'Flashcard.jsx': swap(FLASHCARD_2, '<li key={tag}>', '<li>') }],
  ['mistake: the key inside CardRow instead of on it', /unique "key" prop/, {
    'CardList.jsx': edit(CARDLIST_2, [ROWS, '        {shown.map((card) => <CardRow card={card} />)}'], ['<li className={\'row\'}', '<li key={card.id} className={\'row\'}']),
  }],
  ['mistake: mapping cards, not the sorted copy', /Map over shown/, { 'CardList.jsx': swap(CARDLIST_2, ROWS, '        {cards.map((card) => <CardRow key={card.id} card={card} />)}') }],
  ['mistake: sorting the cards CardList was given, in place', /Sort a copy: \[\.\.\.cards\]\.sort/, { 'CardList.jsx': swap(CARDLIST_2, '[...cards].sort(', 'cards.sort(') }],
]);

const MOVE_ANSWER = '    setIndex((i) => (i + step + DECK.length) % DECK.length);';

cases('flip-and-move', [
  ['the answer passes', 'PASS', {}],
  ['the starter does not', /Show the answer doesn't show the answer yet/, {}, { starter: true }],
  ['style: arrow-function handlers, a move(2) for Skip 2 and a ternary for the back', 'PASS', {
    'App.jsx': edit(APP_3,
      ['  function move(step) {\n', '  const move = (step) => {\n'],
      ['    setFlipped(false);\n  }', '    setFlipped(false);\n  };'],
      ['onClick={() => { move(1); move(1); }}', 'onClick={() => move(2)}']),
    'Flashcard.jsx': swap(FLASHCARD_3, '{flipped && <p className="back">{card.back}</p>}', '{flipped ? <p className="back">{card.back}</p> : null}'),
  }],
  ['mistake: no updater, so Skip 2 moves one card', /updater function/, { 'App.jsx': swap(APP_3, MOVE_ANSWER, '    setIndex((index + step + DECK.length) % DECK.length);') }],
  ['mistake: no wrapping around', /went past the last card/, { 'App.jsx': swap(APP_3, MOVE_ANSWER, '    setIndex((i) => i + step);') }],
  ['mistake: a new card stays flipped', /start face up/, { 'App.jsx': swap(APP_3, '    setFlipped(false);\n', '') }],
  ['mistake: the back always shows', /before anyone flips/, { 'Flashcard.jsx': swap(FLASHCARD_3, '{flipped && <p className="back">{card.back}</p>}', '<p className="back">{card.back}</p>') }],
  ['mistake: calling the set function while rendering', /Too many re-renders.*pass a function instead/, { 'App.jsx': swap(APP_3, 'onFlip={() => setFlipped(!flipped)}', 'onFlip={setFlipped(!flipped)}') }],
  ['mistake: calling the handler while rendering, onClick={onFlip()} in Flashcard', /Cannot update a component \(`App`\) while rendering a different component \(`Flashcard`\).*while Flashcard renders.*onClick=\{onFlip\}, not onClick=\{onFlip\(\)\}/, {
    'Flashcard.jsx': swap(FLASHCARD_3, 'onClick={onFlip}', 'onClick={onFlip()}'),
  }],
  ['mistake: flipped kept in Flashcard, so move() cannot turn the card back', /Keep flipped in App/, {
    'Flashcard.jsx': edit(FLASHCARD_3,
      ['export function Flashcard({ card, flipped, onFlip }) {\n', "import { useState } from 'react';\n\nexport function Flashcard({ card }) {\n  const [flipped, setFlipped] = useState(false);\n"],
      ['onClick={onFlip}', 'onClick={() => setFlipped(!flipped)}']),
  }],
]);

const MARK_KNOWN = '    if (!known.includes(card.id)) updateKnown([...known, card.id]);';
const MARK_AGAIN = '    updateKnown(known.filter((id) => id !== card.id));';

cases('lift-state', [
  ['the answer passes', 'PASS', {}],
  ['the starter does not', /ProgressBar can't see the list/, {}, { starter: true }],
  ['style: updater functions and concat, setKnown called directly', 'PASS', {
    'App.jsx': edit(APP_4,
      [MARK_KNOWN, '    setKnown((list) => (list.includes(card.id) ? list : list.concat(card.id)));'],
      [MARK_AGAIN, '    setKnown((list) => list.filter((id) => id !== card.id));']),
  }],
  ['mistake: push into the state array', /changed in place/, { 'App.jsx': swap(APP_4, MARK_KNOWN, '    if (!known.includes(card.id)) { known.push(card.id); updateKnown(known); }') }],
  ['mistake: splice out of the state array', /changed in place/, { 'App.jsx': swap(APP_4, MARK_AGAIN, '    if (known.includes(card.id)) known.splice(known.indexOf(card.id), 1);\n    updateKnown(known);') }],
  ['mistake: a card counted twice', /A card counts once/, { 'App.jsx': swap(APP_4, MARK_KNOWN, '    updateKnown([...known, card.id]);') }],
  ['mistake: a count in state that repeats known.length', /knownCount is state that repeats/, {
    'App.jsx': edit(APP_4,
      ['  const [known, setKnown] = useState([]);', '  const [known, setKnown] = useState([]);\n  const [knownCount, setKnownCount] = useState(0);'],
      ['  function updateKnown(next) {\n    setKnown(next);', '  function updateKnown(next) {\n    setKnown(next);\n    setKnownCount(next.length);'],
      ['<ProgressBar known={known.length}', '<ProgressBar known={knownCount}']),
  }],
  ['mistake: CardList not told what is known', /row for/, { 'App.jsx': swap(APP_4, '<CardList cards={DECK} known={known} />', '<CardList cards={DECK} />') }],
  ['mistake: Start over keeps the current card', /first card, face up/, { 'App.jsx': swap(APP_4, '    setIndex(0);\n', '') }],
  ['mistake: markKnown() called while App renders', /says "1 of 8 known"\. Something marks a card known while the page renders\. Pass the function itself/, {
    'App.jsx': swap(APP_4, 'onKnow={markKnown}', 'onKnow={markKnown()}'),
  }],
  ['mistake: onKnow() called while Flashcard renders', /Something marks a card known while the page renders \(React warned: Cannot update a component \(`App`\) while rendering a different component \(`Flashcard`\)\)/, {
    'Flashcard.jsx': swap(FLASHCARD_4, 'onClick={onKnow}', 'onClick={onKnow()}'),
  }],
  ['style: the known list named countedIds is not redundant state', 'PASS', {
    'App.jsx': swap(APP_4, '  const [known, setKnown] = useState([]);', '  const [countedIds, setCountedIds] = useState([]);\n  const known = countedIds;\n  const setKnown = setCountedIds;'),
  }],
  ['mistake: a number in state kept in step by an effect', /done is state that repeats/, {
    'App.jsx': edit(APP_4,
      ["import { useState } from 'react';", "import { useEffect, useState } from 'react';"],
      ['  const [known, setKnown] = useState([]);', '  const [known, setKnown] = useState([]);\n  const [done, setDone] = useState(0);\n  useEffect(() => setDone(known.length), [known]);'],
      ['<ProgressBar known={known.length}', '<ProgressBar known={done}']),
  }],
  ['mistake: Start over empties the list in place (setIndex hides it on screen)', /changed in place/, {
    'App.jsx': swap(APP_4, '    updateKnown([]);\n', '    known.length = 0;\n    updateKnown(known);\n'),
  }],
  ['mistake: an updater pushes into its list, then copies it', /changed in place/, {
    'App.jsx': swap(APP_4, MARK_KNOWN, '    setKnown((list) => { if (!list.includes(card.id)) list.push(card.id); return [...list]; });'),
  }],
]);

const SAVE = '    saveKnown(next);\n';

cases('remember-known', [
  ['the answer passes', 'PASS', {}],
  ['the starter does not', /should hold/, {}, { starter: true }],
  ['style: an effect saves the list, and an arrow function as initializer', 'PASS', {
    'App.jsx': edit(APP_5,
      ["import { useState } from 'react';", "import { useEffect, useState } from 'react';"],
      [SAVE, ''],
      ['  const [known, setKnown] = useState(loadKnown);', '  const [known, setKnown] = useState(() => loadKnown());\n  useEffect(() => { saveKnown(known); }, [known]);']),
  }],
  ['mistake: useState(loadKnown()) reads storage on every render', /every time it renders/, { 'App.jsx': swap(APP_5, 'useState(loadKnown)', 'useState(loadKnown())') }],
  ['mistake: the saved list is never loaded', /useState\(loadKnown\)/, { 'App.jsx': swap(APP_5, 'useState(loadKnown)', 'useState([])') }],
  ['mistake: only I knew it saves', /Save every change/, {
    'App.jsx': edit(APP_5, [SAVE, ''], [MARK_KNOWN, '    if (!known.includes(card.id)) { updateKnown([...known, card.id]); saveKnown([...known, card.id]); }']),
  }],
  ['mistake: saving the old snapshot', /should hold/, { 'App.jsx': swap(APP_5, SAVE, '    saveKnown(known);\n') }],
  ['style: saving with bracket assignment, localStorage[key] = text', 'PASS', {
    'App.jsx': swap(APP_5, '  localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));', '  localStorage[STORAGE_KEY] = JSON.stringify(ids);'),
  }],
  ['style: reading with brackets, localStorage[key]', 'PASS', {
    'App.jsx': swap(APP_5, '  const saved = localStorage.getItem(STORAGE_KEY);\n  if (saved === null) return [];', '  const saved = localStorage[STORAGE_KEY];\n  if (saved === undefined) return [];'),
  }],
  ['mistake: reading with brackets on every render', /every time it renders/, {
    'App.jsx': edit(APP_5,
      ['  const saved = localStorage.getItem(STORAGE_KEY);\n  if (saved === null) return [];', '  const saved = localStorage[STORAGE_KEY];\n  if (saved === undefined) return [];'],
      ['useState(loadKnown)', 'useState(loadKnown())']),
  }],
  ['mistake: a module-level reference to localStorage, read on every render', /every time it renders/, {
    'App.jsx': edit(APP_5,
      ['function loadKnown() {\n  const saved = localStorage.getItem(STORAGE_KEY);', 'const store = window.localStorage;\n\nfunction loadKnown() {\n  const saved = store.getItem(STORAGE_KEY);'],
      ['useState(loadKnown)', 'useState(loadKnown())']),
  }],
  ['mistake: saving under another key', /still holds what was saved before the page opened \(\["s3-bucket","iam-least"\]\): nothing was saved after the clicks/, {
    'App.jsx': swap(APP_5, '  localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));', "  localStorage.setItem('known', JSON.stringify(ids));"),
  }],
  ['mistake: JSON.parse without try / catch', /try \{/, {
    'App.jsx': swap(APP_5, `  try {
    const ids = JSON.parse(saved);
    return Array.isArray(ids) ? ids : [];
  } catch {
    return []; // someone (or an older version of the page) saved text that isn't JSON
  }`, '  const ids = JSON.parse(saved);\n  return Array.isArray(ids) ? ids : [];'),
  }],
]);

describe('flashcard-components / remember-known on a used page', () => {
  const id = 'remember-known';

  it('passes a second Check, after the page saved progress of its own', async () => {
    const first = await press(id, {});
    expect(first.verdict).toBe(true);
    // The learner then knew every card in the preview, and pressed Check again
    const used = { ...first.r.storage, [STORAGE_KEY]: JSON.stringify(DECK.map((c) => c.id)) };
    expect((await press(id, {}, { storage: used })).verdict).toBe(true);
    // and once more after Start over (an empty list saved)
    expect((await press(id, {}, { storage: { [STORAGE_KEY]: '[]' } })).verdict).toBe(true);
  }, 20000);

  it('passes with the effect style too, which saves when the page opens', async () => {
    const effect = {
      'App.jsx': edit(APP_5,
        ["import { useState } from 'react';", "import { useEffect, useState } from 'react';"],
        [SAVE, ''],
        ['  const [known, setKnown] = useState(loadKnown);', '  const [known, setKnown] = useState(loadKnown);\n  useEffect(() => { saveKnown(known); }, [known]);']),
    };
    const first = await press(id, effect);
    expect(first.verdict).toBe(true);
    expect(JSON.parse(first.r.storage[STORAGE_KEY])).toEqual(['s3-bucket', 'iam-least']);
    expect((await press(id, effect, { storage: first.r.storage })).verdict).toBe(true);
  }, 20000);

  it('starts fresh from broken saved text, and the answer still passes', async () => {
    const { verdict, r } = await press(id, {}, { storage: { [STORAGE_KEY]: '{oops' } });
    expect(r.result.errors).toEqual([]);
    expect(verdict).toBe(true);
  }, 20000);

  it('the other steps pass a second Check on a page with saved progress too', async () => {
    const storage = { [STORAGE_KEY]: JSON.stringify(['lambda-what']) };
    for (const s of tutorial.steps.filter((x) => x.kind === 'try' && x.id !== id)) {
      expect((await press(s.id, {}, { storage })).verdict, s.id).toBe(true);
    }
  }, 30000);
});

describe('flashcard-components: the finished page', () => {
  it('is the last step\'s answer, with Flashcard and CardList from the step before', () => {
    const build = step('build');
    const files = Object.fromEntries(build.downloads.map((d) => [d.filename, d.content()]));
    expect(files['App.jsx']).toBe(APP_5);
    expect(files['Flashcard.jsx']).toBe(FLASHCARD_4);
    expect(files['CardList.jsx']).toBe(CARDLIST_4);
    // Every file the page imports is downloadable (index.html comes from the Vite template)
    expect(Object.keys(files).sort()).toEqual(['App.jsx', 'CardList.jsx', 'Flashcard.jsx', 'ProgressBar.jsx', 'deck.js', 'main.jsx', 'style.css']);
    expect(APP_4).toContain('updateKnown');
    expect(APP_3).toContain('setIndex((i) =>');
  });
});
