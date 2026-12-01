// The JavaScript/TypeScript runtimes for tests: the same runner and compiler
// the site uses, with TypeScript and its lib files from npm.
import { createRequire } from 'module';
import { dirname, join } from 'path';
import { readFileSync } from 'fs';
import { createCompiler, loadLibs, cleanCell, cellTranspileOptions } from './compiler';
import { createJsRunner } from './runner';
import { REACT_RUNTIME_FILE, REACT_TYPES_FILE } from './reactRuntime';

const require = createRequire(import.meta.url);
let compiler = null;

export const nodeCompiler = async () => {
  if (!compiler) {
    const ts = require('typescript');
    const libDir = dirname(require.resolve('typescript/lib/lib.d.ts'));
    compiler = createCompiler(ts, await loadLibs(async (name) => readFileSync(join(libDir, name), 'utf8')));
  }
  return compiler;
};

// The React practice runtime and its type packages, read from the files the site serves
const vendor = (name) => readFileSync(new URL(`../../../vendor/react-runtime/${name}`, import.meta.url), 'utf8');
let reactRuntime = null;
export const reactRuntimeCode = () => (reactRuntime ??= vendor(REACT_RUNTIME_FILE));
export const reactTypeFiles = () => JSON.parse(vendor(REACT_TYPES_FILE)).files;

/**
 * Compile any .ts files (every script file of a React page), then hand
 * everything to the runner like the site does.
 */
export const prepareFiles = async (files, { react = false } = {}) => {
  if (!react && !Object.keys(files).some((p) => p.endsWith('.ts'))) return { files, lineMaps: {}, diagnostics: [] };
  const c = await nodeCompiler();
  if (react && !c.hasReactTypes()) c.addReactTypes(reactTypeFiles());
  const { outputs, lineMaps, columnMaps, diagnostics } = c.compile(files, { react });
  return { files: { ...files, ...outputs }, lineMaps, columnMaps, diagnostics };
};

export const nodeRunner = () => createJsRunner();

/** A console line in TypeScript (or a React step's, with JSX: { react, tsx }): types removed, like the site's compiler worker does. */
export const transpile = (source, options = {}) => {
  const ts = require('typescript');
  return cleanCell(ts.transpileModule(source, cellTranspileOptions(ts, options)).outputText);
};
