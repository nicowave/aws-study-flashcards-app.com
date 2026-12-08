// Tests only (Node): runs a JavaScript, TypeScript or React "try" step the
// way the site does and returns its check's verdict. Web and React pages run
// in jsdom, server code in the same runner the site's worker uses. A solution
// is code for the first file, or { path: code } for several files.
// Shared by courses.test.js and the engine's own tests (react.test.js).
import { nodeRunner, prepareFiles, transpile } from './nodeJs';
import { runWebPage } from './webJsdom';
import { mapCheckArgs } from '../map/mapFiles';

export const JS_RUNTIMES = ['web', 'react', 'node'];
const PAGE_RUNTIMES = ['web', 'react'];

const jsr = nodeRunner();
const scenarioOf = (step) => (typeof step.scenario === 'function' ? step.scenario() : step.scenario) || {};

/** The step's files with `code` in place: code for the first file, or { path: code }. */
export const filesFor = (step, code) => (step.files
  ? Object.fromEntries(step.files.map((f, i) => [f.path, typeof code === 'object' ? code[f.path] ?? f.starter ?? '' : i === 0 ? code : f.starter ?? '']))
  : {});

/** The starter files, as the learner first sees them. */
export const starterOf = (step) => Object.fromEntries((step.files || []).map((f) => [f.path, f.starter ?? '']));

export const jsAttempt = async (step, code) => {
  const scenario = scenarioOf(step);
  const files = filesFor(step, code);
  if (PAGE_RUNTIMES.includes(step.runtime)) {
    const r = await runWebPage({ files, storage: scenario.storage, web: scenario.web, probe: step.probe, react: step.runtime === 'react', url: scenario.url });
    return {
      result: r.result, diagnostics: r.diagnostics, probe: r.probe, probeError: r.probeError,
      verdict: step.check({ result: r.result, probe: r.probe, probeError: r.probeError, files, diagnostics: r.diagnostics, kind: 'run', sources: files }),
    };
  }
  await jsr.reset({ scenario });
  const prepared = await prepareFiles(files);
  const isTs = step.lang === 'ts' || Object.keys(files).some((p) => p.endsWith('.ts'));
  const result = step.files
    ? await jsr.run({ path: step.files[0].path, files: prepared.files, lineMaps: prepared.lineMaps, probe: step.probe, invoke: step.files[0].invoke })
    : await jsr.cell({ source: isTs ? transpile(code) : code, files: prepared.files, probe: step.probe });
  const verdict = step.check({
    result, invoke: result.invoke, aws: result.aws, web: result.web, cdk: result.cdk, probe: result.probe?.value, probeError: result.probe?.error,
    files, diagnostics: prepared.diagnostics, kind: step.files ? 'run' : 'cell', sources: files,
  });
  return { result, diagnostics: prepared.diagnostics, verdict };
};

/** A map step (runtime: 'map'): its files read as the site reads them, then its check. */
export const mapAttempt = (step, code) => {
  const args = mapCheckArgs(filesFor(step, code));
  return { args, verdict: step.check(args) };
};
