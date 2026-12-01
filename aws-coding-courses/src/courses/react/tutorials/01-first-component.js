// Tutorial 1 (free), scaffold version: one short read and one React practice
// step, so the course builds, validates and ships the React practice runtime
// (vite.config.js ships it only when this folder has runtime: 'react' steps).
// The lessons pull request replaces this file with the real Tutorial 1
// ("The flashcard page again, as components", docs/courses-roadmap.md).
//
// Files are laid out like Vite's React template: index.html loads
// /src/main.jsx, which renders <App /> inside <StrictMode>.

const MAIN = `import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './style.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
`;

const HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>AWS flashcards</title>
</head>
<body>
  <div id="root"></div>
  <script type="module" src="/src/main.jsx"></script>
</body>
</html>
`;

const CSS = `body { font-family: system-ui, sans-serif; margin: 1.5rem; }
.card { border: 1px solid #ccc; border-radius: 8px; padding: 0.5rem 1rem; margin-bottom: 0.75rem; }
.card h2 { font-size: 1.1rem; }
`;

const STARTER = `export default function App() {
  return (
    <main>
      <h1>AWS flashcards</h1>
      <article className="card">
        <h2>What is Amazon S3?</h2>
      </article>
    </main>
  );
}
`;

const SOLUTION = `function Card({ front }) {
  return (
    <article className="card">
      <h2>{front}</h2>
    </article>
  );
}

export default function App() {
  return (
    <main>
      <h1>AWS flashcards</h1>
      <Card front="What is Amazon S3?" />
      <Card front="What is AWS Lambda?" />
    </main>
  );
}
`;

const FRONTS = ['What is Amazon S3?', 'What is AWS Lambda?'];

const firstComponent = {
  slug: 'first-component',
  number: 1,
  title: 'Your first component',
  situation: 'Your team\'s flashcard page repeats the same block of HTML for every card. One change to how a card looks means editing every copy. React lets you write the card once and use it as many times as you need.',
  level: 'Beginner',
  hours: 0.5,
  free: true,
  skills: ['JSX', 'components', 'props'],
  aws: [],
  overview: 'Write a component once, use it twice.',
  steps: [
    {
      id: 'components',
      kind: 'read',
      title: 'Components, JSX and props',
      minutes: 4,
      body: `A React app is built from **components**: functions that return what the page should show. The returned markup is **JSX**, which looks like HTML but lives inside JavaScript.

| You write | It means |
|---|---|
| \`function Card() { ... }\` | a component. Its name starts with a capital letter |
| \`<Card />\` | use the component here |
| \`<Card front="What is Amazon S3?" />\` | pass it a **prop** called \`front\` |
| \`function Card({ front })\` | read that prop inside the component |
| \`{front}\` | put a JavaScript value into the markup |
| \`className="card"\` | the HTML \`class\` attribute (\`class\` is a JavaScript keyword) |

A component can be used as many times as you like, with different props each time. Change the component once and every card on the page changes with it.

The practice page on the next step runs real React 19 in your browser, laid out the way a new Vite project is: \`index.html\` loads \`main.jsx\`, which shows your \`App\` component.`,
    },
    {
      id: 'card-component',
      kind: 'try',
      runtime: 'react',
      title: 'Write the Card component',
      minutes: 8,
      task: `In \`App.jsx\`, write a \`Card\` component that takes a \`front\` prop and shows it in an \`<h2>\` inside \`<article className="card">\`. Then use it twice in \`App\`: one card for **${FRONTS[0]}** and one for **${FRONTS[1]}**.`,
      hint: '`function Card({ front }) { return (<article className="card"><h2>{front}</h2></article>); }`, then `<Card front="..." />` twice inside `<main>`.',
      solution: SOLUTION,
      files: [
        { path: 'App.jsx', starter: STARTER },
        { path: 'main.jsx', starter: MAIN },
        { path: 'index.html', starter: HTML },
        { path: 'style.css', starter: CSS },
      ],
      scenario: {},
      probe: 'return { fronts: practice.all(\'article.card h2\').map((h) => h.textContent.trim()) };',
      check: ({ result, probe, probeError, files }) => {
        if (!result.loaded) return 'The page didn\'t load. Look at the first error in the console.';
        if (result.errors.length) return `The page has an error: ${result.errors[0].text}`;
        if (probeError || !probe) return `The check couldn't read the page (${probeError}).`;
        const app = files['App.jsx'] || '';
        if (!/\bfunction\s+Card\s*\(|\bconst\s+Card\s*=/.test(app)) return 'Write a component called `Card` in App.jsx: `function Card({ front }) { ... }`.';
        if ((app.match(/<Card\b/g) || []).length < 2) return 'Use the `Card` component twice in `App`: `<Card front="..." />` for each card.';
        if (JSON.stringify(probe.fronts) !== JSON.stringify(FRONTS)) {
          return `The page should show two cards, "${FRONTS[0]}" then "${FRONTS[1]}", each in an <h2> inside <article className="card">. It shows: ${probe.fronts.length ? probe.fronts.map((f) => `"${f}"`).join(', ') : 'no cards'}.`;
        }
        return true;
      },
      success: 'One component, two cards. Change how `Card` looks and both change with it: that is what components are for.',
    },
  ],
};

export default firstComponent;
