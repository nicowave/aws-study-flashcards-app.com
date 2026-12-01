// Tutorial 3's runtime rule, tried the way learners will try it: the function
// must run on Node.js 24 (Node.js 26 is accepted too), and an answer on
// Node.js 22 or older is turned down with the reason (Lambda's runtimes page,
// read 2026-11-30: nodejs22.x is deprecated on May 30, 2027).
import { describe, it, expect } from 'vitest';
import { nodeRunner, prepareFiles } from '../../../engine/js/nodeJs';
import tutorial from './03-deploy-with-code';

const jsr = nodeRunner();
const step = (id) => tutorial.steps.find((s) => s.id === id);

const press = async (id, source) => {
  const s = step(id);
  const path = s.files[0].path;
  await jsr.reset({ scenario: s.scenario });
  const prepared = await prepareFiles({ [path]: source });
  const result = await jsr.run({ path, files: prepared.files, lineMaps: prepared.lineMaps });
  return s.check({ result, cdk: result.cdk, files: { [path]: source }, diagnostics: prepared.diagnostics, kind: 'run' });
};

const withRuntime = (id, name) => {
  const solution = step(id).solution;
  expect(solution).toContain('lambda.Runtime.NODEJS_24_X');
  return solution.replace('lambda.Runtime.NODEJS_24_X', `lambda.Runtime.${name}`);
};

describe('TypeScript Tutorial 3: the function runtime', () => {
  for (const id of ['fix-the-types', 'whole-app']) {
    it(`${id}: passes on Node.js 24 and 26, and turns down 22 and older with the reason`, async () => {
      expect(await press(id, step(id).solution)).toBe(true);
      expect(await press(id, withRuntime(id, 'NODEJS_26_X'))).toBe(true);
      expect(await press(id, withRuntime(id, 'NODEJS_22_X'))).toMatch(/nodejs22\.x, which Lambda's runtimes page \(read 2026-11-30\) lists for deprecation on May 30, 2027\. Use Node\.js 24: lambda\.Runtime\.NODEJS_24_X/);
      expect(await press(id, withRuntime(id, 'NODEJS_20_X'))).toMatch(/nodejs20\.x, which is no longer in Lambda's list of supported runtimes/);
    }, 30000);
  }

  it('the starter misspells the runtime, and the compiler suggests NODEJS_24_X (the hint says so)', async () => {
    const s = step('fix-the-types');
    expect(s.files[0].starter).toContain('lambda.Runtime.NODEJS_24,');
    const prepared = await prepareFiles({ [s.files[0].path]: s.files[0].starter });
    expect(prepared.diagnostics.map((d) => d.message).join(' ')).toMatch(/Did you mean 'NODEJS_24_X'\?/);
    expect(s.hint).toContain('NODEJS_24_X');
  }, 30000);
});
