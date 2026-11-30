// The TypeScript compiler, in its own worker: about 9 MB of JavaScript that
// takes a moment to load, so it loads once and never blocks the page.
import { createCompiler, loadLibs, TS_CDN, cleanCell, isReactFiles } from './compiler';
import { loadReactTypes, reactTypesCdn } from './reactTypes';

let ready = null;

const boot = async () => {
  const text = await (await fetch(`${TS_CDN}typescript.js`)).text();
  const ts = new Function(`${text}\nreturn ts;`)(); // eslint-disable-line no-new-func
  const libs = await loadLibs(async (name) => {
    const res = await fetch(`${TS_CDN}${name}`);
    if (!res.ok) throw new Error(`Couldn't load ${name}`);
    return res.text();
  });
  return { ts, compiler: createCompiler(ts, libs) };
};

self.onmessage = async ({ data: { id, request } }) => {
  try {
    ready = ready || boot();
    const { ts, compiler } = await ready;
    let response;
    if (request.op === 'boot') response = { ok: true };
    else if (request.op === 'compile') {
      // React trial: the React type packages load the first time a page has .jsx/.tsx files
      if (isReactFiles(request.files) && !compiler.hasPackages()) {
        compiler.addPackages(await loadReactTypes(async (pkg, v, file) => {
          const res = await fetch(reactTypesCdn(pkg, v, file));
          if (!res.ok) throw new Error(`Couldn't load ${pkg}/${file}`);
          return res.text();
        }));
      }
      response = compiler.compile(request.files);
    }
    else if (request.op === 'transpile') {
      // Console lines: types removed, no checking
      response = { code: cleanCell(ts.transpileModule(request.source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText) };
    }
    self.postMessage({ id, response });
  } catch (e) {
    ready = null;
    self.postMessage({ id, error: String(e?.message || e) });
  }
};
