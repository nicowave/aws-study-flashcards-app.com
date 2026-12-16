// The React practice runtime (runtime: 'react'): the pinned runtime files,
// the compiler's React mode, the page loader, error mapping, refusing syntax
// errors, and a fixture of React steps run through the same harness as
// courses.test.js (solutions pass, starters don't).
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { jsAttempt, filesFor, starterOf } from './stepAttempt';
import { runWebPage } from './webJsdom';
import { prepareFiles, transpile, reactRuntimeCode, nodeCompiler } from './nodeJs';
import { reactEntry, buildPage } from './webPage';
import { RUNTIME_BANNER } from './reactAssets';
import { guardLoopsMapped, unguardColumn } from './loopGuard';
import { courseUsesReact, practiceReactRuntime, VIRTUAL_ID } from './reactRuntimePlugin';
import { REACT_VERSION, REACT_TYPES_VERSION, REACT_RUNTIME_FILE, REACT_TYPES_FILE, REACT_MODULES, usesReactRuntime } from './reactRuntime';
import { tutorialProblems, reactStepProblems } from '../../courses/validate';
import fixture, { MAIN, HTML, CARD_LIST, LIFT_SOLUTION } from './reactFixture';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const vendor = join(root, 'vendor/react-runtime');
const buildDir = join(root, 'scripts/react-runtime');
const step = (id) => fixture.steps.find((s) => s.id === id);

// A small page: App.jsx (or .tsx) plus Vite's main file, index.html and CSS
const page = (app, ext = 'jsx', extra = {}) => ({ [`App.${ext}`]: app, ...extra, [`main.${ext}`]: MAIN(ext), 'index.html': HTML(ext), 'style.css': 'p { margin: 0; }' });
const run = (files, probe = 'return document.querySelector("#root").innerHTML') => runWebPage({ files, probe, react: true });

describe('the React runtime files', () => {
  it('are the pinned versions', () => {
    const pins = JSON.parse(readFileSync(join(buildDir, 'package.json'), 'utf8')).dependencies;
    expect(pins.react).toBe(REACT_VERSION);
    expect(pins['react-dom']).toBe(REACT_VERSION);
    expect(pins['@types/react']).toBe(REACT_TYPES_VERSION);
    // Exact versions only: no lockfile is kept, so a range could build something else
    for (const v of Object.values(pins)) expect(v).toMatch(/^\d+\.\d+\.\d+$/);
    // Only the current files: an old version left behind would still be served by nothing, but confuse
    expect(readdirSync(vendor).sort()).toEqual([REACT_RUNTIME_FILE, REACT_TYPES_FILE].sort());
    const runtime = readFileSync(join(vendor, REACT_RUNTIME_FILE), 'utf8');
    expect(runtime.slice(0, 300)).toContain(`react ${REACT_VERSION}, react-dom ${REACT_VERSION}, scheduler ${pins.scheduler}`);
    expect(runtime).toContain(`window.__practiceReactVersion = "${REACT_VERSION}"`);
    expect(runtime).toContain('@license React'); // React's MIT notices stay with the code
    expect(runtime).toContain('Permission is hereby granted, free of charge'); // and the license text they point at
    expect(runtime.startsWith(RUNTIME_BANNER)).toBe(true); // what loadReactRuntime looks for
    // The development build, for readable errors
    expect(runtime).toContain('Each child in a list should have a unique');
    const types = JSON.parse(readFileSync(join(vendor, REACT_TYPES_FILE), 'utf8'));
    expect(types.versions).toEqual({ '@types/react': pins['@types/react'], '@types/react-dom': pins['@types/react-dom'] });
    expect(Object.keys(types.files)).toContain('/node_modules/@types/react/index.d.ts');
  });

  it.skipIf(!existsSync(join(buildDir, 'node_modules/esbuild')))('are exactly what the build script makes from the pinned packages', () => {
    // node scripts/react-runtime/build.mjs --check exits 1 when a committed file differs
    expect(() => execFileSync(process.execPath, [join(buildDir, 'build.mjs'), '--check'], { encoding: 'utf8' })).not.toThrow();
  }, 30000);

  it('give the page every module it may import', async () => {
    const res = await run(page('export default function App() { return <p>hi</p>; }\n'),
      'return { libs: Object.keys(window.__practiceLibs).sort(), version: window.__practiceReactVersion }');
    expect(res.probe).toEqual({ libs: [...REACT_MODULES].sort(), version: REACT_VERSION });
  });

  it('are only built into a course that has React steps', () => {
    // vite.config.js asks courseUsesReact about the course's folder (courses.test.js checks it against the steps)
    const courses = join(root, 'src/courses');
    // React for AWS is the one course with React steps; every other build stays without the runtime
    for (const id of readdirSync(courses).filter((d) => existsSync(join(courses, d, 'meta.json')))) {
      expect(courseUsesReact(join(courses, id)), id).toBe(id === 'react');
    }
    expect(usesReactRuntime(readFileSync(new URL('./reactFixture.js', import.meta.url), 'utf8'))).toBe(true);
  });

  it('are emitted as hashed assets by the build plugin, only when enabled', () => {
    const load = (enabled, base, command = 'build') => {
      const plugin = practiceReactRuntime({ enabled, vendorDir: vendor });
      plugin.configResolved({ base, command });
      const emitted = [];
      const id = plugin.resolveId(VIRTUAL_ID);
      const code = plugin.load.call({ emitFile: (f) => emitted.push(f) }, id);
      return { code, emitted };
    };
    const off = load(false, '/');
    expect(off.code).toBe('export const reactRuntimeUrl = null;\nexport const reactTypesUrl = null;\n');
    expect(off.emitted).toEqual([]);
    const on = load(true, '/');
    expect(on.emitted.map((f) => f.fileName)).toEqual([
      expect.stringMatching(new RegExp(`^assets/react-${REACT_VERSION.replace(/\./g, '\\.')}\\.development-[0-9a-f]{8}\\.js$`)),
      expect.stringMatching(/^assets\/react-types-[\d.]+-[0-9a-f]{8}\.json$/),
    ]);
    expect(on.emitted[0].source.equals(readFileSync(join(vendor, REACT_RUNTIME_FILE)))).toBe(true);
    expect(on.code).toContain(`reactRuntimeUrl = "/${on.emitted[0].fileName}"`);
    // Under a base path, in the build and on the dev server
    expect(load(true, '/learn/').code).toContain('reactRuntimeUrl = "/learn/assets/react-');
    expect(load(true, '/learn/', 'serve').code).toContain(`reactRuntimeUrl = "/learn/__practice-react/${REACT_RUNTIME_FILE}"`);
    expect(practiceReactRuntime({ enabled: true, vendorDir: vendor }).load.call({}, 'other')).toBe(null);
  });
});

describe('React pages', () => {
  it('compile JSX with the automatic runtime to CommonJS', async () => {
    const { files, diagnostics } = await prepareFiles(page("import { useState } from 'react';\nexport default function App() {\n  const [n] = useState(1);\n  return <p>{n}</p>;\n}\n"), { react: true });
    expect(diagnostics).toEqual([]);
    expect(files['App.jsx']).toContain('require("react/jsx-runtime")');
    expect(files['App.jsx']).toContain('exports.default = App');
    expect(files['main.jsx']).toContain('require("./App.jsx")');
  });

  it('find the entry the way Vite does', () => {
    expect(reactEntry(page('', 'tsx'))).toBe('main.tsx');
    expect(reactEntry({ 'App.jsx': '', 'index.jsx': '' })).toBe('index.jsx');
    expect(reactEntry({ 'index.html': '<script src="./boot.js"></script>', 'boot.js': '', 'main.jsx': '' })).toBe('boot.js');
  });

  it('run without an index.html, in a page with a #root', async () => {
    const res = await run({ 'App.jsx': 'export default function App() { return <p>hi</p>; }\n', 'main.jsx': MAIN('jsx').replace("import './style.css';\n", '') });
    expect(res.probe).toBe('<p>hi</p>');
  });

  it('add imported CSS to the page, once', async () => {
    const res = await run(page('import "./style.css";\nexport default function App() { return <p>hi</p>; }\n'), 'return document.querySelectorAll("style[data-file=\'style.css\']").length');
    expect(res.probe).toBe(1);
  });

  it('report type errors in .tsx and still run, like other TypeScript steps', async () => {
    const files = page(LIFT_SOLUTION.replace('export default function App() {', "export default function App() {\n  const total: number = 'three';"), 'tsx', { 'CardList.tsx': CARD_LIST });
    const res = await run(files, 'return document.querySelectorAll("li").length');
    expect(res.diagnostics.map((d) => [d.file, d.line, d.code, d.kind])).toEqual([['App.tsx', 15, 2322, 'type']]);
    expect(res.diagnostics[0].text).toBe("App.tsx(15,9): error TS2322: Type 'string' is not assignable to type 'number'.");
    // A prop that isn't there is a type error too
    const typo = await prepareFiles(page(LIFT_SOLUTION.replace('<Score known={known} />', '<Score knwon={known} />'), 'tsx', { 'CardList.tsx': CARD_LIST }), { react: true });
    expect(typo.diagnostics.map((d) => [d.file, d.line, d.code])).toEqual([['App.tsx', 19, 2322]]);
    expect(typo.diagnostics[0].message).toMatch(/Property 'knwon' does not exist on type 'IntrinsicAttributes & \{ known: string\[\]; \}'/);
    expect(res.probe).toBe(3);
    expect(res.result.loaded).toBe(true);
  });

  it('know React\'s hooks, events and children types in strict mode', async () => {
    const app = `import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ChangeEvent, type ReactNode } from 'react';

const Theme = createContext<'light' | 'dark'>('light');
type Action = { type: 'add'; id: string } | { type: 'clear' };
const reducer = (state: string[], action: Action): string[] => (action.type === 'add' ? [...state, action.id] : []);

function Panel({ title, children }: { title: string; children: ReactNode }) {
  const theme = useContext(Theme);
  return <section className={theme}><h2>{title}</h2>{children}</section>;
}

export default function App() {
  const [text, setText] = useState('');
  const [ids, dispatch] = useReducer(reducer, []);
  const input = useRef<HTMLInputElement>(null);
  const upper = useMemo(() => text.toUpperCase(), [text]);
  const onChange = useCallback((e: ChangeEvent<HTMLInputElement>) => setText(e.target.value), []);
  useEffect(() => { input.current?.focus(); }, []);
  return (
    <Theme.Provider value="dark">
      <Panel title="Cards">
        <input ref={input} value={text} onChange={onChange} />
        <button onClick={() => dispatch({ type: 'add', id: upper })}>Add</button>
        <p>{ids.length}</p>
      </Panel>
    </Theme.Provider>
  );
}
`;
    const ok = await prepareFiles(page(app, 'tsx'), { react: true });
    expect(ok.diagnostics).toEqual([]);
    const bad = await prepareFiles(page(app.replace("dispatch({ type: 'add', id: upper })", "dispatch({ type: 'remove' })").replace('<Panel title="Cards">', '<Panel>'), 'tsx'), { react: true });
    expect(bad.diagnostics.map((d) => d.code).sort()).toEqual([2322, 2741]);
  });

  it('refuse to run with a JSX syntax error, and say where it is', async () => {
    const res = await run(page('export default function App() {\n  return (\n    <main>\n      <p>Hello\n    </main>\n  );\n}\n'));
    expect(res.result.loaded).toBe(false);
    expect(res.probe).toBeUndefined();
    expect(res.probeError).toBe('NotRun');
    expect(res.result.errors[0]).toMatchObject({ file: 'App.jsx', line: 4 });
    expect(res.result.errors[0].text).toMatch(/^SyntaxError: App\.jsx\(4,8\): error TS17008: JSX element 'p' has no corresponding closing tag\./);
    expect(res.result.errors[0].tip).toBeTruthy();
    // In a .tsx file too, and two elements side by side
    const tsx = await run(page('export default function App() {\n  return <h1>A</h1><p>B</p>;\n}\n', 'tsx'));
    expect(tsx.result.loaded).toBe(false);
    expect(tsx.result.errors.map((e) => [e.file, e.line])).toContainEqual(['App.tsx', 2]);
  });

  it('point a render error at the file, line and component', async () => {
    const list = "export function CardList({ cards }) {\n  return (\n    <ul>\n      {cards.map((c) => <li key={c.id}>{c.front}</li>)}\n    </ul>\n  );\n}\n";
    const app = "import { CardList } from './CardList';\n\nexport default function App() {\n  return <main><CardList /></main>;\n}\n";
    const res = await run(page(app, 'jsx', { 'CardList.jsx': list }));
    expect(res.result.errors).toHaveLength(1);
    expect(res.result.errors[0]).toMatchObject({ file: 'CardList.jsx', line: 4 });
    expect(res.result.errors[0].text).toMatch(/^Uncaught TypeError: Cannot read properties of undefined \(reading 'map'\)\n {4}at CardList\.jsx:4\n {4}in <CardList>.*in <main>.*in <App>/);
    expect(res.result.console).toEqual([]); // reported once, not again by React's own console.error
  });

  it('point an unknown import at its line', async () => {
    const res = await run(page("import { useState } from 'react';\nimport axios from 'axios';\nexport default function App() { return <p>x</p>; }\n"));
    expect(res.result.errors[0]).toMatchObject({ file: 'App.jsx', line: 2 });
    expect(res.result.errors[0].text).toMatch(/Cannot find module 'axios' imported in App\.jsx\. A practice page can import react, /);
    const own = await run(page("import { Card } from './Card';\nexport default function App() { return <p>x</p>; }\n"));
    expect(own.result.errors[0].text).toMatch(/Cannot find module '\.\/Card' imported in App\.jsx\. Check the file name/);
  });

  it('show React\'s warnings as a browser console would', async () => {
    const res = await run(page("export default function App() {\n  return <ul>{['a', 'b'].map((x) => <li>{x}</li>)}</ul>;\n}\n"));
    expect(res.result.console).toHaveLength(1);
    expect(res.result.console[0].level).toBe('error');
    expect(res.result.console[0].text).toMatch(/^Each child in a list should have a unique "key" prop\.\n\nCheck the render method of `App`\. See https:\/\/react\.dev\/link\/warning-keys/);
    expect(res.result.console[0].text).not.toContain('%s');
  });

  it('keep the loop guard in components', async () => {
    const res = await runWebPage({
      react: true,
      files: page("export default function App() {\n  return <button id=\"b\" onClick={() => {\n    let i = 0;\n    while (true) { i += 1; }\n  }}>Go</button>;\n}\n"),
      probe: "await practice.click('#b'); return practice.errors.map((e) => [e.file, e.line])",
    });
    expect(res.probe).toEqual([['App.jsx', 4]]);
    expect(res.result.errors[0].text).toMatch(/Stopped a loop that ran for more than 2 seconds/);
  }, 15000);

  it('run plain .js helper files next to the components', async () => {
    for (const ext of ['jsx', 'tsx']) {
      const files = page("import { f } from './util.js';\nexport default function App() { return <p>{f()}</p>; }\n", ext, { 'util.js': 'export function f() { return 1; }\n' });
      const res = await run(files);
      expect(res.diagnostics).toEqual([]);
      expect(res.result.errors).toEqual([]);
      expect(res.probe).toBe('<p>1</p>');
    }
  });

  it('refuse code the browser couldn\'t read, though it parses: a redeclared name, top-level await, with', async () => {
    const cases = [
      ['let a = 1;\nlet a = 2;\n', 'jsx', 2451, 1],
      ['const r = await Promise.resolve(1);\n', 'jsx', 1378, 1],
      ['const r = await Promise.resolve(1);\n', 'tsx', 1378, 1],
      ['with ({}) {}\n', 'jsx', 1101, 1],
      ['let a = 1;\nlet a = 2;\n', 'tsx', 2451, 1],
    ];
    for (const [code, ext, tsCode, line] of cases) {
      const res = await run(page(`${code}export default function App() { return <p>x</p>; }\n`, ext));
      expect(res.result.loaded, code).toBe(false);
      expect(res.probeError).toBe('NotRun');
      expect(res.result.errors[0]).toMatchObject({ file: `App.${ext}`, line });
      expect(res.result.errors[0].text).toContain(`error TS${tsCode}:`);
      expect(res.result.errors[0].tip).toBeTruthy();
    }
    const tla = await run(page('const r = await Promise.resolve(1);\nexport default function App() { return <p>x</p>; }\n'));
    expect(tla.result.errors[0].text).toMatch(/'await' can't be used at the top level of a file here/);
    // An await inside a function is fine
    const ok = await run(page('async function g() { await 1; for await (const x of []) {} }\nexport default function App() { g(); return <p>x</p>; }\n'));
    expect(ok.result.errors).toEqual([]);
  });

  it('say so when the browser can\'t read the files and the compiler didn\'t notice', async () => {
    // A duplicate parameter name: allowed by TypeScript in a .jsx file, refused by the engine in strict mode
    const res = await run(page('function h(a, a) {}\nexport default function App() { return <p>x</p>; }\n'));
    expect(res.result.loaded).toBe(false);
    expect(res.probeError).toBe('NotRun');
    expect(res.result.errors).toHaveLength(1); // and no "__practiceStart is not defined" after it
    expect(res.result.errors[0]).toMatchObject({ file: 'practice-modules.js', line: null });
    expect(res.result.errors[0].text).toMatch(/^Uncaught SyntaxError: .*\n {4}at practice-modules\.js\n {4}Your files run together in this one script/);
  });

  it('stop an endless loop in a render in about one loop guard\'s time, not one per React retry', async () => {
    const t0 = performance.now();
    const res = await run(page('export default function App() {\n  let i = 0;\n  while (i >= 0) i++;\n  return <p>x</p>;\n}\n'));
    const ms = performance.now() - t0;
    expect(res.result.errors[0]).toMatchObject({ file: 'App.jsx', line: 3 });
    // Two pages (the preview and the check's copy), each stopped once after 2 s; it took 12 s before
    expect(ms).toBeLessThan(6500);
    console.log(`endless loop in a render, both pages: ${Math.round(ms)} ms`);
  }, 20000);

  it('point React\'s own errors at the component, with a tip', async () => {
    const many = await run(page("import { useState } from 'react';\nexport default function App() {\n  const [n, setN] = useState(0);\n  return <button onClick={setN(n + 1)}>{n}</button>;\n}\n"));
    // React's frame for the component (somewhere in App), as the stack has no line of the learner's
    expect(many.result.errors[0].file).toBe('App.jsx');
    expect(many.result.errors[0].line).toBeGreaterThanOrEqual(2);
    expect(many.result.errors[0].line).toBeLessThanOrEqual(4);
    expect(many.result.errors[0].text).toMatch(/^Uncaught Error: Too many re-renders/);
    expect(many.result.errors[0].tip).toMatch(/onClick=\{\(\) => setN\(n \+ 1\)\}/);
    const invalid = await run(page("import { CardList } from './CardList';\n\nexport default function App() {\n  return <main><CardList /></main>;\n}\n", 'jsx', { 'CardList.jsx': 'export default function CardList() { return <ul />; }\n' }));
    expect(invalid.result.errors[0]).toMatchObject({ file: 'App.jsx', line: 3 });
    expect(invalid.result.errors[0].text).toMatch(/^Uncaught Error: Element type is invalid/);
    expect(invalid.result.errors[0].tip).toMatch(/import \{ CardList \} from/);
  });

  it('show messages without the compiled code\'s names, with tips for React\'s missing exports', async () => {
    const typo = await run(page("import { useStat } from 'react';\nexport default function App() {\n  const [n] = useStat(0);\n  return <p>{n}</p>;\n}\n"));
    expect(typo.result.errors[0]).toMatchObject({ file: 'App.jsx', line: 3 });
    expect(typo.result.errors[0].text).toMatch(/^Uncaught TypeError: useStat is not a function/);
    expect(typo.result.errors[0].tip).toMatch(/React has no export by that name/);
    const old = await run({ ...page(''), 'main.jsx': "import ReactDOM from 'react-dom';\nimport App from './App';\nReactDOM.render(<App />, document.getElementById('root'));\n", 'App.jsx': 'export default function App() { return <p>x</p>; }\n' });
    expect(old.result.errors[0]).toMatchObject({ file: 'main.jsx', line: 3 });
    expect(old.result.errors[0].text).not.toMatch(/_1\./);
    expect(old.result.errors[0].tip).toMatch(/removed in React 19/);
  });

  it('run the entry after the page is parsed, even when index.html loads it from <head>', async () => {
    const files = { ...page('export default function App() { return <p>hi</p>; }\n'), 'index.html': '<!doctype html><html><head><script type="module" src="/src/main.jsx"></script></head><body><div id="root"></div></body></html>' };
    const res = await run(files);
    expect(res.result.errors).toEqual([]);
    expect(res.probe).toBe('<p>hi</p>');
  });

  it('report an unhandled rejection, as the browser does', async () => {
    const res = await runWebPage({
      react: true,
      files: page("import { useEffect, useState } from 'react';\nexport default function App() {\n  const [d, setD] = useState(null);\n  useEffect(() => { fetch('https://api.example.com/x').then((r) => r.json()).then(setD); }, []);\n  return <p>{String(d)}</p>;\n}\n"),
      web: { 'https://api.example.com/x': { error: 'dns' } },
      probe: 'await practice.wait(100); return practice.errors.length',
    });
    expect(res.result.errors[0].text).toBe('Uncaught TypeError: Failed to fetch');
    expect(res.probe).toBeGreaterThan(0);
  });

  it('keep a "<!-- <script>" in a file from breaking the page', async () => {
    const res = await run(page('const s = "<!-- <script>";\nconst t = "</script>";\nconst r = /<script>/;\nexport default function App() { return <p>{s.length + t.length}{String(r.test("<script>"))}</p>; }\n'));
    expect(res.result.errors).toEqual([]);
    expect(res.probe).toBe('<p>22true</p>');
  });

  it('count error columns without the loop guards written into a line', () => {
    // The compiler ends a line after a loop's header, so this only matters inside the header
    // (a condition written over several lines); the shifts are checked here directly
    const src = 'f(); while (a) { g(); } for (;;) h(x.y);\nnext();';
    const { code, shifts } = guardLoopsMapped(src, 'App.jsx');
    expect(code.split('\n')).toHaveLength(2);
    expect(shifts).toHaveLength(1); // only the lines that got a guard
    const line = code.split('\n')[0];
    for (const token of ['f()', 'a)', 'g()', 'h(x.y)', 'x.y']) {
      expect(unguardColumn(shifts[0], line.indexOf(token)), token).toBe(src.indexOf(token));
    }
    expect(unguardColumn(shifts[0], line.indexOf('__practiceLoop'))).toBe(src.indexOf('a)')); // in the guard: where it was written
    expect(unguardColumn(null, 7)).toBe(7);
  });

  it('put the runtime before the learner\'s files', async () => {
    const prepared = await prepareFiles(page('export default function App() { return <p>x</p>; }\n'), { react: true });
    const { html } = buildPage({ files: page('export default function App() { return <p>x</p>; }\n'), compiled: prepared.files, lineMaps: prepared.lineMaps, columnMaps: prepared.columnMaps, react: true, libs: [reactRuntimeCode()] });
    // locate() relies on it: the runtime's lines come before the mark, so none can fall in a file's range
    expect(html.indexOf(RUNTIME_BANNER)).toBeGreaterThan(-1);
    expect(html.indexOf(RUNTIME_BANNER)).toBeLessThan(html.indexOf('data-modules="practice-modules.js"'));
    expect(html.indexOf('data-modules="practice-modules.js"')).toBeGreaterThan(html.indexOf('<div id="root">'));
  });

  it('take JSX in the page console', async () => {
    const jsx = transpile('<p className="a">{1 + 1}</p>', { react: true });
    expect(jsx).toContain('window.__practiceLibs.react.createElement("p"');
    const tsx = transpile('const n: number = 2; <><b>{n}</b></>', { react: true, tsx: true });
    expect(tsx).toContain('window.__practiceLibs.react.Fragment');
    const res = await run(page('export default function App() { return <p>x</p>; }\n'), `const el = (0, eval)(${JSON.stringify(jsx)}); return [el.type, el.props.className, el.props.children]`);
    expect(res.probe).toEqual(['p', 'a', 2]);
  });

  it('keep React\'s types out of plain TypeScript steps', async () => {
    await prepareFiles(page('export default function App() { return <p>x</p>; }\n', 'tsx'), { react: true }); // the React types are loaded now
    const c = await nodeCompiler();
    const plain = c.compile({ 'app.ts': "import { useState } from 'react';\nconsole.log(useState);\n" });
    expect(plain.diagnostics.map((d) => d.code)).toEqual([2307]);
  });

  // React's scheduler renders in a task of its own after createRoot().render(). On a busy computer
  // (a full test run, a slow laptop) that task can come after the page's load event and the 20 ms the
  // shim waits before 'ready': the probe then read a page React hadn't drawn yet ("The form needs an
  // input..."). Here every 0 ms timer is 80 ms late, as a starved scheduler's would be.
  it('start the probe only once React has drawn the first render, however late the scheduler runs', async () => {
    const slow = HTML('jsx').replace('</head>', `<script>
  const later = window.setTimeout;
  window.setTimeout = (fn, ms, ...args) => later(fn, ms ? ms : 80, ...args);
</script>
</head>`);
    const res = await runWebPage({
      react: true,
      files: { ...page('export default function App() {\n  return <form><input id="email" /></form>;\n}\n'), 'index.html': slow },
      probe: "return practice.exists('#email')",
    });
    expect(res.result.errors).toEqual([]);
    expect(res.probe).toBe(true);
  });

  // The commit's effects run in a task of their own, which leaves no mark on the root: a form drawn
  // by an effect's setState was missing from the probe's page until 'ready' waited for them too
  it('start the probe only once the first render\'s effects have run, however late the scheduler runs', async () => {
    const slow = HTML('jsx').replace('</head>', `<script>
  const later = window.setTimeout;
  window.setTimeout = (fn, ms, ...args) => later(fn, ms ? ms : 80, ...args);
</script>
</head>`);
    const app = "import { useEffect, useState } from 'react';\nexport default function App() {\n  const [ok, setOk] = useState(false);\n  useEffect(() => { setOk(true); }, []);\n  return ok ? <form><input id=\"email\" /></form> : <p>wait</p>;\n}\n";
    const res = await runWebPage({ react: true, files: { ...page(app), 'index.html': slow }, probe: "return practice.exists('#email')" });
    expect(res.result.errors).toEqual([]);
    expect(res.probe).toBe(true);
  });

  it('give React a DevTools hook that prints nothing and is no global the page lists', async () => {
    const res = await runWebPage({
      react: true,
      files: page('export default function App() {\n  return <p id="n">1</p>;\n}\n'),
      probe: "return [typeof window.__REACT_DEVTOOLS_GLOBAL_HOOK__.renderers.get(1), Object.keys(window).includes('__REACT_DEVTOOLS_GLOBAL_HOOK__'), practice.text('#n')]",
    });
    expect(res.probe).toEqual(['object', false, '1']);
    expect(res.result.console).toEqual([]);
  });

  it('let a probe wait until React has finished rendering', async () => {
    const res = await runWebPage({
      react: true,
      files: page("import { useEffect, useState } from 'react';\nexport default function App() {\n  const [n, setN] = useState(0);\n  useEffect(() => { if (n < 5) setTimeout(() => setN(n + 1), 20); }, [n]);\n  return <p id=\"n\">{n}</p>;\n}\n"),
      probe: "const settled = await practice.settle(80); return [settled, practice.text('#n')]",
    });
    expect(res.probe).toEqual([true, '5']);
  });
});

// The pretend address bar (webPage.js): a sandboxed preview is at about:srcdoc, where
// pushState to a path throws and a followed link would load another page into the frame
describe('React pages: the pretend address bar', () => {
  const ROUTER = `import { useEffect, useState } from 'react';
export default function App() {
  const [path, setPath] = useState(window.location.pathname);
  useEffect(() => {
    const onPop = (e) => { setPath(location.pathname); window.lastState = e.state; };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  const go = (e, to) => { e.preventDefault(); history.pushState({ to }, '', to); setPath(window.location.pathname); };
  return (
    <main>
      <p id="path">{path}</p>
      <a id="good" href="/decks/storage" onClick={(e) => go(e, '/decks/storage')}>Storage</a>
      <a id="plain" href="/decks/compute">Compute</a>
      <a id="far" href="https://example.com/x">Elsewhere</a>
      <a id="frag" href="#cards">Cards</a>
      <button id="out" onClick={() => history.pushState(null, '', 'https://example.com/')}>x</button>
    </main>
  );
}
`;
  const probe = `const s = {};
s.start = [practice.address(), practice.text('#path')];
await practice.click('#good');
s.pushed = [practice.address(), practice.text('#path'), practice.entries()];
await practice.back();
s.back = [practice.address(), practice.text('#path')];
await practice.forward();
s.forward = [practice.address(), practice.text('#path'), window.lastState];
await practice.click('#plain');
await practice.click('#plain', { ctrlKey: true });
await practice.click('#far');
s.after = [practice.address(), practice.loads.map((l) => l.how + ' ' + l.url)];
await practice.click('#frag');
s.frag = [practice.address(), practice.entries().paths.length];
await practice.visit('/no/such/page');
s.visit = [practice.address(), practice.text('#path')];
try { await practice.click('#out'); } catch (e) { s.out = e.name; }
s.warned = practice.console.some((l) => /\\(practice page\\) Following the link to \\/decks\\/compute would load the whole page again/.test(l.text));
return s;`;
  it('give the page its own history and location, starting at scenario.url', async () => {
    const res = await runWebPage({ react: true, files: page(ROUTER), probe, url: 'https://d111111abcdef8.cloudfront.net/decks/networking' });
    const p = res.probe;
    expect(p.start).toEqual(['/decks/networking', '/decks/networking']);
    expect(p.pushed[0]).toBe('/decks/storage');
    expect(p.pushed[1]).toBe('/decks/storage');
    expect(p.pushed[2]).toEqual({ index: 1, paths: ['/decks/networking', '/decks/storage'] });
    expect(p.back).toEqual(['/decks/networking', '/decks/networking']);
    expect(p.forward).toEqual(['/decks/storage', '/decks/storage', { to: '/decks/storage' }]);
    // A link the page doesn't handle is a full page load (not followed), a modifier click a new tab
    expect(p.after).toEqual(['/decks/storage', ['Following the link /decks/compute', 'new tab /decks/compute', 'Following the link /x']]);
    expect(p.frag).toEqual(['/decks/storage#cards', 3]);
    expect(p.visit).toEqual(['/no/such/page', '/no/such/page']);
    // pushState to another origin throws, as a browser's does (React reports the click's error)
    expect(res.result.errors.map((e) => e.text).join('\n')).toMatch(/SecurityError[\s\S]*cannot be created in a document with origin 'https:\/\/d111111abcdef8\.cloudfront\.net'/);
    expect(p.warned).toBe(true);
  });

  it('refuse an address the URL parser can\'t read with a SecurityError, as a browser does', async () => {
    const app = `export default function App() {
  return <button id="b" onClick={() => history.pushState(null, '', '//')}>x</button>;
}
`;
    const res = await runWebPage({ react: true, files: page(app), probe: "try { await practice.click('#b'); } catch (e) { /* reported */ } return 1;", url: 'http://localhost:5173/decks/compute' });
    const text = res.result.errors.map((e) => e.text).join('\n');
    expect(text).toMatch(/SecurityError[\s\S]*pushState/);
    expect(text).not.toMatch(/Invalid URL/);
  });

  it('let a file declare its own top-level history, location or window', async () => {
    const app = `const history = { name: 'mine' };
const location = 'here';
export default function App() { return <p>{history.name} {location}</p>; }
`;
    const res = await runWebPage({ react: true, files: page(app), probe: 'return document.querySelector("p").textContent' });
    expect(res.result.errors).toEqual([]);
    expect(res.result.loaded).toBe(true);
    expect(res.probe).toBe('mine here');
  });

  it('start at Vite\'s dev server address when the step names none', async () => {
    const res = await runWebPage({ react: true, files: page('export default function App() { return <p>{window.location.href} {location.origin}</p>; }\n'), probe: 'return document.querySelector("p").textContent' });
    expect(res.probe).toBe('http://localhost:5173/ http://localhost:5173');
  });
});

describe('React fixture steps', () => {
  it('are well formed', () => {
    expect(tutorialProblems(fixture)).toEqual([]);
  });

  for (const s of fixture.steps) {
    it(`${s.id}: the answer passes and the starter doesn't`, async () => {
      const t0 = performance.now();
      const answer = await jsAttempt(s, s.solution);
      const ms = Math.round(performance.now() - t0);
      if (answer.verdict !== true) console.log(s.id, answer.verdict, JSON.stringify(answer.result).slice(0, 2000));
      expect(answer.verdict).toBe(true);
      const starter = await jsAttempt(s, starterOf(s));
      expect(starter.verdict).not.toBe(true);
      expect(typeof starter.verdict).toBe('string');
      console.log(`react step ${s.id}: answer checked in ${ms} ms`);
    }, 30000);
  }

  it('a syntax error fails the check with the reason', async () => {
    const s = step('counter');
    const { verdict, result } = await jsAttempt(s, s.solution.replace('</main>', ''));
    expect(result.loaded).toBe(false);
    expect(verdict).toBe('The page didn\'t load.');
  });

  it('the .tsx step reports a type error, runs anyway, and doesn\'t pass', async () => {
    const s = step('lift-state');
    const files = filesFor(s, { 'App.tsx': LIFT_SOLUTION.replace('(id: string) => setKnown', '(id: number) => setKnown') });
    const { verdict, diagnostics, probe } = await jsAttempt(s, files);
    expect(diagnostics.length).toBeGreaterThan(0);
    expect(probe).toBeTruthy(); // the page ran and the probe read it
    expect(verdict).toMatch(/^Fix the type errors first: App\.tsx/);
  });
});

describe('React step shape', () => {
  const ok = step('counter');
  const at = 'x/y';
  it('accepts the fixture', () => {
    for (const s of fixture.steps) expect(reactStepProblems(s, at)).toEqual([]);
  });
  it('names what is wrong', () => {
    expect(reactStepProblems({ ...ok, runtime: 'web' }, at)).toEqual([`${at}: .jsx and .tsx files need runtime: 'react'`]);
    expect(reactStepProblems({ ...ok, files: [{ path: 'app.js', starter: '' }] }, at)).toEqual([`${at}: a React step needs a .jsx or .tsx file`]);
    expect(reactStepProblems({ ...ok, files: [...ok.files, { path: 'logo.png' }] }, at)).toEqual([`${at}: logo.png: a React page takes .jsx, .tsx, .js, .ts, .css and .html files`]);
    expect(reactStepProblems({ ...ok, files: [...ok.files, { path: 'App.tsx', starter: '' }] }, at)[0]).toMatch(/differ only in their extension/);
    expect(reactStepProblems({ ...ok, files: ok.files.map((f) => (f.path === 'index.html' ? { ...f, starter: '<div id="root"></div>' } : f)) }, at)[0]).toMatch(/index\.html must load the entry file/);
    expect(reactStepProblems({ ...ok, solution: { 'Main.jsx': '' } }, at)).toEqual([`${at}: the solution names Main.jsx, which isn't one of the step's files`]);
    expect(tutorialProblems({ ...fixture, steps: [{ ...ok, runtime: 'reactjs' }] })[0]).toMatch(/unknown runtime "reactjs"/);
  });
});
