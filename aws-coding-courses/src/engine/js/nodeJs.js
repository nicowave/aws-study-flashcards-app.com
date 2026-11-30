// The JavaScript/TypeScript runtimes for tests: the same runner and compiler
// the site uses, with TypeScript and its lib files from npm.
import { createRequire } from 'module';
import { dirname, join } from 'path';
import { readFileSync } from 'fs';
import { createCompiler, loadLibs, cleanCell, isReactFiles } from './compiler';
import { loadReactTypes } from './reactTypes';

// React trial: the type packages come from a scratch install (a real version would make them devDependencies)
export const REACT_TRIAL_DIR = process.env.REACT_TRIAL_DIR || '/tmp/claude-0/-home-user-aws-study-flashcards-app-com/4938abef-3cd5-5781-87d8-429a96d9ccfd/scratchpad/react-trial/r19';
import { createJsRunner } from './runner';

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

/** Compile any .ts files, then hand everything to the runner like the site does. */
export const prepareFiles = async (files) => {
  const react = isReactFiles(files);
  if (!react && !Object.keys(files).some((p) => p.endsWith('.ts'))) return { files, lineMaps: {}, diagnostics: [] };
  const c = await nodeCompiler();
  if (react && !c.hasPackages()) c.addPackages(await loadReactTypes(async (pkg, v, file) => readFileSync(join(REACT_TRIAL_DIR, 'node_modules', pkg, file), 'utf8')));
  const { outputs, lineMaps, diagnostics } = c.compile(files);
  return { files: { ...files, ...outputs }, lineMaps, diagnostics };
};

export const nodeRunner = () => createJsRunner();

/** A console line in TypeScript: types removed, like the site's compiler worker does. */
export const transpile = (source) => {
  const ts = require('typescript');
  return cleanCell(ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText);
};
