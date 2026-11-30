// THROWAWAY: React runtime trial. Runs the scratch tutorial's steps the way
// courses.test.js runs 'web' steps, and prints timings and error shapes.
import { describe, it, expect } from 'vitest';
import { runWebPage } from './webJsdom';
import { prepareFiles, nodeCompiler } from './nodeJs';
import trial from '../../courses/react-trial/tutorials/01-react-trial';

const filesFor = (step, code) => Object.fromEntries(step.files.map((f, i) => [f.path, typeof code === 'object' ? code[f.path] ?? f.starter ?? '' : i === 0 ? code : f.starter ?? '']));
const attempt = async (step, code) => {
  const files = filesFor(step, code);
  const scenario = step.scenario || {};
  const t0 = performance.now();
  const r = await runWebPage({ files, storage: scenario.storage, web: scenario.web, probe: step.probe });
  const ms = Math.round(performance.now() - t0);
  const verdict = step.check({ result: r.result, probe: r.probe, probeError: r.probeError, files, diagnostics: r.diagnostics, kind: 'run', sources: files });
  return { r, verdict, ms };
};

describe('React trial', () => {
  it('compiles a small app: cold and warm timings', async () => {
    const step = trial.steps[1];
    const files = filesFor(step, step.solution);
    let t = performance.now();
    await nodeCompiler();
    const boot = performance.now() - t;
    t = performance.now();
    const first = await prepareFiles(files);
    const cold = performance.now() - t;
    const warm = [];
    for (let i = 0; i < 5; i += 1) {
      const edited = { ...files, 'App.tsx': `${files['App.tsx']}\n// edit ${i}\n` };
      t = performance.now();
      await prepareFiles(edited);
      warm.push(Math.round(performance.now() - t));
    }
    console.log('TIMING compiler boot (lib .d.ts load) ms', Math.round(boot), '| first TSX compile incl. React types ms', Math.round(cold), '| warm recompiles ms', warm.join(', '));
    console.log('COMPILED App.tsx\n', first.files['App.tsx']);
    expect(first.diagnostics).toEqual([]);
  }, 60000);

  for (const step of trial.steps) {
    it(`${step.id}: the answer passes`, async () => {
      const { r, verdict, ms } = await attempt(step, step.solution);
      console.log(`RUN ${step.id} solution: ${ms} ms, verdict`, verdict, 'probe', JSON.stringify(r.probe), 'errors', JSON.stringify(r.result.errors), 'console', JSON.stringify(r.result.console).slice(0, 300));
      expect(verdict).toBe(true);
    }, 30000);
    it(`${step.id}: the starter doesn't pass`, async () => {
      const { r, verdict, ms } = await attempt(step, Object.fromEntries(step.files.map((f) => [f.path, f.starter])));
      console.log(`RUN ${step.id} starter: ${ms} ms, verdict:`, verdict, 'probe', JSON.stringify(r.probe));
      expect(verdict).not.toBe(true);
    }, 30000);
  }

  it('shows what errors look like', async () => {
    const counter = trial.steps[0];
    const lift = trial.steps[1];
    const show = async (label, step, code) => {
      const files = filesFor(step, code);
      const r = await runWebPage({ files, probe: 'return document.body.innerHTML.slice(0, 200)' });
      console.log(`ERRORS ${label}\n  diagnostics: ${JSON.stringify(r.diagnostics.map((d) => d.text))}\n  page errors: ${JSON.stringify(r.result.errors)}\n  console: ${JSON.stringify(r.result.console.map((c) => `${c.level}: ${c.text.slice(0, 260)}`))}\n  body: ${JSON.stringify(r.probe)}`);
      return r;
    };
    await show('TSX type error (prop typo)', lift, { 'App.tsx': lift.solution['App.tsx'].replace('<Score known={known} />', '<Score knwon={known} />') });
    await show('JSX missing closing tag', counter, counter.solution.replace('</main>', ''));
    await show('TSX missing closing tag', lift, { 'App.tsx': lift.solution['App.tsx'].replace('</main>', '') });
    await show('render throws', counter, counter.solution.replace('const [known, setKnown] = useState(0);', 'const [known, setKnown] = useState(0);\n  const card = undefined;\n  card.front;'));
    await show('missing key', counter, counter.solution.replace('<h1>AWS flashcards</h1>', '<ul>{["a", "b"].map((x) => <li>{x}</li>)}</ul>'));
    await show('unknown package', counter, counter.solution.replace("import { useState } from 'react';", "import { useState } from 'react';\nimport axios from 'axios';"));
    const loop = await show('endless loop in a click handler', { ...counter, files: counter.files }, counter.solution.replace('onClick={() => setKnown(known + 1)}', 'onClick={() => { while (true) {} }}'));
    const r = await runWebPage({ files: filesFor(counter, counter.solution.replace('onClick={() => setKnown(known + 1)}', 'onClick={() => { let i = 0; while (true) { i += 1; } }}')), probe: "await practice.click('#know'); return practice.errors" });
    console.log('LOOP GUARD probe errors', JSON.stringify(r.probe), JSON.stringify(r.result.errors));
    expect(loop).toBeTruthy();
  }, 60000);
});
