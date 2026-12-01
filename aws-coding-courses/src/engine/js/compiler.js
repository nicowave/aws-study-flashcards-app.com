// Type-checks and compiles the learner's TypeScript with the real compiler,
// in strict mode, against the standard library and typings for the pretend
// AWS SDK and CDK. Code still runs when there are type errors (like tsc's
// default), and the checks get the errors so a task can require zero.
//
// Shared by the browser's compiler worker and the Node tests: the caller
// passes in the `typescript` module and the lib .d.ts files.
import sdkTypes from './typings/aws-sdk.d.ts?raw';
import cdkTypes from './typings/aws-cdk-lib.d.ts?raw';
import nodeTypes from './typings/node.d.ts?raw';

// Pinned: the browser loads this version from the CDN, the tests from npm.
// TypeScript 7 is the native compiler with no JavaScript API, so stay on 6.
export const TS_VERSION = '6.0.3';

// A console line after transpiling: drop what the compiler adds for whole
// files, the "use strict" line and the `export {}` it writes when the only
// import was type-only, so a cell of just types runs and shows nothing.
export const cleanCell = (js) => js.replace(/^\s*["']use strict["'];?[ \t]*$/m, '').replace(/^export \{\};?[ \t]*$/m, '');
// How a console line is transpiled (types removed, no checking). In a React step it may hold JSX:
// the classic transform, through the page's own React (a console line can't import)
export const cellTranspileOptions = (ts, { react = false, tsx = false } = {}) => ({
  fileName: react ? (tsx ? 'cell.tsx' : 'cell.jsx') : 'cell.ts',
  compilerOptions: {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    ...(react ? { jsx: ts.JsxEmit.React, jsxFactory: 'window.__practiceLibs.react.createElement', jsxFragmentFactory: 'window.__practiceLibs.react.Fragment', allowJs: true } : {}),
  },
});
export const TS_CDN = `https://cdn.jsdelivr.net/npm/typescript@${TS_VERSION}/lib/`;
export const ROOT_LIBS = ['lib.es2022.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'];

/** Every lib file the roots pull in through /// <reference lib="..." />. */
export const loadLibs = async (readLib) => {
  const libs = {};
  let wave = [...ROOT_LIBS];
  while (wave.length) {
    const texts = await Promise.all(wave.map((name) => readLib(name)));
    const next = [];
    wave.forEach((name, i) => {
      libs[name] = texts[i];
      for (const m of texts[i].matchAll(/\/\/\/\s*<reference lib="([^"]+)"/g)) {
        const file = `lib.${m[1].toLowerCase()}.d.ts`;
        if (!(file in libs) && !wave.includes(file) && !next.includes(file)) next.push(file);
      }
    });
    wave = next;
  }
  return libs;
};

export const TS_TIPS = {
  2339: 'That property doesn\'t exist on this type. Check the spelling against the type or interface it comes from.',
  2345: 'The value you\'re passing doesn\'t match what the function expects. Compare its type with the parameter\'s type.',
  2322: 'This value\'s type doesn\'t match the variable or property it\'s going into.',
  2532: 'This might be undefined. Check it first (if (x) { … }), or use ?. to read it safely.',
  18048: 'This might be undefined. Check it first (if (x) { … }), or use ?. to read it safely.',
  18047: 'This might be null, for example when querySelector finds nothing. Check it first.',
  2531: 'This might be null, for example when querySelector finds nothing. Check it first.',
  7006: 'Strict mode wants a type for this parameter: (card: Card) instead of (card).',
  7005: 'Strict mode wants a type here, so TypeScript can check how it\'s used.',
  2304: 'TypeScript doesn\'t know that name. Check the spelling, and import it if it lives in another file or package.',
  2307: 'TypeScript can\'t find that module. Check the path (./file.js for your own files) or the package name.',
  2554: 'The function is called with the wrong number of arguments.',
  2741: 'An object is missing a property its type requires.',
  2353: 'This object has a property its type doesn\'t allow: often a typo in a property name.',
  2551: 'That property doesn\'t exist, but a similar one does: probably a typo.',
  2367: 'This comparison is always false: the two types never overlap. Often a typo in a string value.',
  2769: 'None of the ways to call this function match these arguments. Read the first error underneath.',
  // JSX (React pages)
  17002: 'Every JSX tag needs its closing tag: <main> ... </main>, or close it on the spot: <img />.',
  17008: 'This JSX tag is never closed. Add its closing tag, or write it as <Tag />.',
  2657: 'A component returns one element: wrap the elements side by side in a parent, or in <> ... </> (a fragment).',
  17004: 'JSX needs the compiler to know it\'s JSX: the file must end in .jsx or .tsx.',
  // Errors that stop a React page from running (ENGINE_REFUSES)
  2451: 'Each name can be declared once per block. Give the second one another name, or drop `let` / `const` to change the first one.',
  2300: 'This name is declared twice. Rename one of them.',
  1101: '`with` isn\'t allowed in modern JavaScript (strict mode). Write the object\'s name in front of each property instead.',
  1214: 'That word is reserved in modern JavaScript (strict mode): pick another name.',
  1212: 'That word is reserved in modern JavaScript (strict mode): pick another name.',
  1308: '`await` only works inside an `async` function: add `async` in front of the function that holds it.',
  1121: 'A number that starts with 0 (like 017) isn\'t allowed: drop the 0, or write 0o17 for octal.',
  1378: 'Put the `await` inside an async function, for example in an effect: useEffect(() => { (async () => { const res = await fetch(url); ... })(); }, []).',
  2786: 'That can\'t be used as a JSX component. A component is a function that returns JSX (or null): check what it returns and how it is imported.',
};

const FILE_ROOT = '/src/';

// Errors the compiler finds while checking (not parsing) that a JavaScript
// engine refuses when it reads the file, so a React page holding one can't
// run at all: report them as syntax errors and don't run the page
export const ENGINE_REFUSES = new Set([
  2451, // Cannot redeclare block-scoped variable
  2300, // Duplicate identifier
  2528, // A module cannot have multiple default exports
  1101, // 'with' statements are not allowed in strict mode
  1212, 1213, 1214, 1215, // a reserved word in strict mode used as a name
  1308, // 'await' outside an async function
  1375, 1378, 1431, 1432, // top-level await (a practice page's files aren't ES modules)
  1100, // eval or arguments used as a name in strict mode
  1102, // delete of a plain name in strict mode
  1121, 1489, // octal literals in strict mode
  1344, // a label not found
  1104, 1105, 1107, 1116, // continue / break outside a loop, a jump to a missing label
  18012, // '#constructor' is a reserved word
]);
const TOP_LEVEL_AWAIT = new Set([1375, 1378, 1431, 1432]);
const TOP_LEVEL_AWAIT_MESSAGE = '\'await\' can\'t be used at the top level of a file here: a practice page runs its files as scripts, not as ES modules.';

// React pages (runtime: 'react'): every .js, .jsx, .ts and .tsx file compiles
// to CommonJS with the automatic JSX runtime (jsx: react-jsx, as Vite's React
// template sets it), so the page's small loader can run each file as a classic
// script with its own require(). .ts and .tsx files are type-checked against
// @types/react and @types/react-dom; .js and .jsx files only for syntax.
export const REACT_SOURCE = /\.(jsx|tsx|js|ts)$/;
// `import './style.css'` (the page adds the file's CSS) would otherwise be TS2307
const REACT_PAGE_TYPES = `declare module '*.css';
`;

export const createCompiler = (ts, libs) => {
  const typings = { '/typings/aws-sdk.d.ts': sdkTypes, '/typings/aws-cdk-lib.d.ts': cdkTypes, '/typings/node.d.ts': nodeTypes };
  const reactTypings = { '/typings/react-page.d.ts': REACT_PAGE_TYPES };
  const libFiles = Object.fromEntries(Object.entries(libs).map(([name, text]) => [`/lib/${name}`, text]));
  // Type packages found by module resolution only ("react" -> /node_modules/@types/react/index.d.ts), loaded on the first React page
  const packages = {};
  const registry = ts.createDocumentRegistry();

  const baseOptions = {
    strict: true,
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    lib: ROOT_LIBS,
    types: [],
    skipLibCheck: true,
    noEmitOnError: false,
    sourceMap: true,
    esModuleInterop: true,
    allowJs: false,
    isolatedModules: false,
    forceConsistentCasingInFileNames: true,
    noFallthroughCasesInSwitch: true,
    newLine: ts.NewLineKind.LineFeed,
  };
  const reactOptions = {
    ...baseOptions,
    module: ts.ModuleKind.CommonJS,
    jsx: ts.JsxEmit.ReactJSX,
    allowJs: true,
    // checkJs left unset (not false): TypeScript then still reports, in .js and .jsx files, the
    // errors plain JavaScript gets too (a redeclared let, top-level await), and nothing else
    // allowJs with no outDir would refuse to emit a .js file over itself (TS5055)
    outDir: '/out/',
    // import App from './App.tsx' (as Vite's template writes it) compiles to require('./App.js')
    rewriteRelativeImportExtensions: true,
  };

  // One language service per mode, sharing parsed lib files: a course page can
  // hold plain TypeScript steps and React steps without one recompiling the other
  const makeService = (options, roots, sourcePattern, { withPackages = false } = {}) => {
    let files = {};
    const versions = {};
    const snapshots = new Map();
    // Only the React service sees the type packages: a plain TypeScript step that imports 'react' stays TS2307
    const read = (name) => files[name] ?? roots[name] ?? libFiles[name] ?? (withPackages ? packages[name] : undefined);
    const snapshot = (name) => {
      const text = read(name);
      if (text === undefined) return undefined;
      const key = `${name}@${versions[name] || 0}`;
      if (!snapshots.has(key)) snapshots.set(key, ts.ScriptSnapshot.fromString(text));
      return snapshots.get(key);
    };
    const host = {
      getCompilationSettings: () => options,
      getScriptFileNames: () => [...Object.keys(files), ...Object.keys(roots)],
      getScriptVersion: (name) => String(versions[name] || 0),
      getScriptSnapshot: snapshot,
      getCurrentDirectory: () => FILE_ROOT,
      getDefaultLibFileName: () => '/lib/lib.d.ts',
      fileExists: (name) => read(name) !== undefined,
      readFile: read,
      directoryExists: (dir) => ['/src', '/lib', '/typings', ...(withPackages ? ['/node_modules'] : []), '/'].some((d) => dir === d || dir.startsWith(`${d}/`)),
      getDirectories: () => [],
    };
    const service = ts.createLanguageService(host, registry);
    return {
      service,
      setFiles(sources) {
        const next = {};
        for (const [path, text] of Object.entries(sources)) {
          if (!sourcePattern.test(path)) continue;
          const name = FILE_ROOT + path;
          next[name] = text;
          if (files[name] !== text) versions[name] = (versions[name] || 0) + 1;
        }
        files = next;
        return Object.keys(files);
      },
    };
  };
  const plain = makeService(baseOptions, typings, /\.ts$/);
  let react = null;

  // TypeScript doesn't report a top-level await in a .js or .jsx file; the page couldn't run it either
  const topLevelAwaits = (sf) => {
    const found = [];
    const visit = (node) => {
      if (ts.isFunctionLike(node) || ts.isClassStaticBlockDeclaration(node)) return;
      if (ts.isAwaitExpression(node) || (ts.isForOfStatement(node) && node.awaitModifier)) {
        const at = ts.isAwaitExpression(node) ? node : node.awaitModifier;
        found.push({ file: sf, start: at.getStart(sf), length: 5, messageText: '', category: ts.DiagnosticCategory.Error, code: 1378 });
      }
      ts.forEachChild(node, visit);
    };
    if (sf) ts.forEachChild(sf, visit);
    return found;
  };

  const format = (d, kind) => {
    // TypeScript's own words for a top-level await talk about compiler options a learner can't set
    const message = TOP_LEVEL_AWAIT.has(d.code) && kind === 'syntax' ? TOP_LEVEL_AWAIT_MESSAGE : ts.flattenDiagnosticMessageText(d.messageText, '\n');
    const where = d.file && d.start !== undefined ? d.file.getLineAndCharacterOfPosition(d.start) : null;
    const file = d.file ? d.file.fileName.replace(FILE_ROOT, '') : null;
    return {
      file,
      line: where ? where.line + 1 : null,
      column: where ? where.character + 1 : null,
      code: d.code,
      category: d.category === ts.DiagnosticCategory.Error ? 'error' : 'warning',
      kind, // 'syntax' (the file can't be read as written) or 'type'
      message,
      text: `${file ? `${file}(${where.line + 1},${where.character + 1}): ` : ''}${d.category === ts.DiagnosticCategory.Error ? 'error' : 'warning'} TS${d.code}: ${message}`,
      tip: TS_TIPS[TOP_LEVEL_AWAIT.has(d.code) ? 1378 : d.code] || null,
    };
  };

  // generated line -> original line, from the source map's "mappings"; with
  // segments: also, per generated line, [[column, original line], ...] (one
  // compiled line can hold several source lines, as JSX often does)
  const lineMap = (mappings, segments = null) => {
    const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    const out = [];
    let srcLine = 0;
    for (const line of mappings.split(';')) {
      let first = null;
      let col = 0;
      const segs = [];
      for (const seg of line.split(',').filter(Boolean)) {
        const values = [];
        let value = 0;
        let shift = 0;
        for (const ch of seg) {
          const digit = B64.indexOf(ch);
          value += (digit & 31) << shift;
          if (digit & 32) shift += 5;
          else {
            values.push(value & 1 ? -(value >> 1) : value >> 1);
            value = 0;
            shift = 0;
          }
        }
        col += values[0];
        if (values.length >= 3) {
          srcLine += values[2];
          if (first === null) first = srcLine;
          if (!segs.length || segs[segs.length - 1][1] !== srcLine) segs.push([col, srcLine]);
        }
      }
      out.push(first ?? srcLine);
      segments?.push(segs);
    }
    return out;
  };

  return {
    /** Has the first React page given the compiler the React type packages yet? */
    hasReactTypes: () => '/node_modules/@types/react/index.d.ts' in packages,
    /** { '/node_modules/@types/react/index.d.ts': text, ... } (from vendor/react-runtime/react-types-*.json) */
    addReactTypes(files) { Object.assign(packages, files); },
    /**
     * sources: { 'app.ts': text, ... } (other files are passed through).
     * { react: true } compiles a React page (see REACT_SOURCE above).
     * Returns { outputs: { 'app.ts': javascript }, lineMaps, columnMaps (React pages), diagnostics }.
     */
    compile(sources, { react: isReact = false } = {}) {
      if (isReact && !react) react = makeService(reactOptions, reactTypings, REACT_SOURCE, { withPackages: true });
      const { service, setFiles } = isReact ? react : plain;
      const names = setFiles(sources);
      const outputs = {};
      const maps = {};
      const columns = {};
      const diagnostics = [];
      for (const name of names) {
        const path = name.slice(FILE_ROOT.length);
        for (const d of service.getSyntacticDiagnostics(name)) diagnostics.push(format(d, 'syntax'));
        // In .js and .jsx files (checkJs unset) TypeScript reports only the errors a JavaScript engine
        // refuses too (TypeScript's "plainJSErrors"); in .ts and .tsx files, ENGINE_REFUSES are those
        const plainJs = /\.jsx?$/.test(path);
        for (const d of service.getSemanticDiagnostics(name)) diagnostics.push(format(d, isReact && (plainJs || ENGINE_REFUSES.has(d.code)) ? 'syntax' : 'type'));
        if (isReact && plainJs) for (const d of topLevelAwaits(service.getProgram().getSourceFile(name))) diagnostics.push(format(d, 'syntax'));
        const emitted = service.getEmitOutput(name);
        const js = emitted.outputFiles.find((f) => f.name.endsWith('.js'));
        const map = emitted.outputFiles.find((f) => f.name.endsWith('.js.map'));
        outputs[path] = js ? js.text.replace(/\n\/\/# sourceMappingURL=.*$/, '\n') : '';
        const segments = isReact ? [] : null;
        maps[path] = map ? lineMap(JSON.parse(map.text).mappings, segments) : [];
        if (segments) columns[path] = segments;
      }
      for (const d of service.getCompilerOptionsDiagnostics()) diagnostics.push(format(d, 'type'));
      return { outputs, lineMaps: maps, columnMaps: columns, diagnostics: diagnostics.filter((d) => !d.file || !d.file.startsWith('/')) };
    },
  };
};
