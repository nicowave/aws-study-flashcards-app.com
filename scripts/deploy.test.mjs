// Tests for deploy.sh against pretend aws / npm / npx (no account, no build):
//   node --test scripts/deploy.test.mjs
// Skipped when zsh is not installed. deploy.sh is copied into a temp folder with
// pretend site folders, so nothing in the repo is built or changed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, copyFileSync, chmodSync, existsSync, rmSync, utimesSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, delimiter } from 'node:path';
import { fileURLToPath } from 'node:url';

const DEPLOY = fileURLToPath(new URL('../deploy.sh', import.meta.url));
const skip = spawnSync('zsh', ['--version']).status === 0 ? false : 'zsh is not installed';

const OLD = 'aws-study-flashcards-app.com';
const NEW = 'levelupstudyhub.com';

// Buckets and old-name distributions never change; the new-name ids are from docs/domain-switch.md.
const SITES = [
  { target: 'hub', bucket: 'aws-study-flashcards-app-home', oldDist: 'E3D126UT3L72OL', newDist: 'EQQAL9UJ4QD8M', url: `https://${NEW}` },
  { target: 'cloud', bucket: `cloud.${OLD}`, oldDist: 'E6NUXKK8FTCR1', newDist: 'EDFO69NOBW3ND', url: `https://cloud.${NEW}` },
  { target: 'ai', bucket: `ai.${OLD}`, oldDist: 'E23TPCWLVKFC65', newDist: 'E10Z4YFFKV0730', url: `https://ai.${NEW}` },
  { target: 'saa', bucket: `saa.${OLD}`, oldDist: 'EBOXWN6EUZHKF', newDist: 'E2QGETZVAOUTUY', url: `https://architect.${NEW}` },
  { target: 'dva', bucket: `dva.${OLD}`, oldDist: 'E2UB744W5YUCTW', newDist: 'E1AE85QV25KDPD', url: `https://developer.${NEW}` },
  { target: 'bash', bucket: `bash.${OLD}`, oldDist: 'EYR8XH2CLI1DT', newDist: 'E1GVBB47Y9R725', url: `https://bash.${NEW}` },
  { target: 'python', bucket: `python.${OLD}`, oldDist: 'E205DY614C5Q4C', newDist: 'E3M8Y7JMGKWB6T', url: `https://python.${NEW}` },
  { target: 'js', bucket: `js.${OLD}`, oldDist: 'E1JMSZCG8CKTGT', newDist: 'E8AUAQW0X05X2', url: `https://js.${NEW}` },
  { target: 'typescript', bucket: `typescript.${OLD}`, oldDist: 'E2HBJJFM265RJL', newDist: 'EYRAVLUIZ7XC4', url: `https://typescript.${NEW}` },
  { target: 'tutorials', bucket: 'tutorials-aws-study-flashcards-app-418272768335', oldDist: 'E24YKUY1M23PV0', newDist: 'E3F0ZP2LBB09SZ', url: `https://tutorials.${NEW}` },
];
// The course sites that live on levelupstudyhub.com only (owner, 2026-12-12). Their buckets keep the old
// name; the address printed is the new one.
// Five were made on the old name first (TWO_NAME): <X>_DIST_ID is the old-name distribution, written in
// deploy.sh and read from it here; <X>_NEW_DIST_ID is the levelupstudyhub.com twin, empty and looked up by
// the new name until it is written (all five are written: React's 2026-12-13, the rest 2026-12-15). Both are invalidated once the twin exists.
// Every run starts from a copy of deploy.sh with the twins blanked (makeRoot), so the lookup, the missing
// twin and the live-link guard are tested for all five; the ids written so far get their own tests.
const DEPLOY_TEXT = readFileSync(DEPLOY, 'utf8');
const writtenId = (idVar) => new RegExp(`^${idVar}="(E[A-Z0-9]+)"$`, 'm').exec(DEPLOY_TEXT)?.[1];
const TWO_NAME = [
  { target: 'spanish', sub: 'spanish', course: 'tech-spanish', idVar: 'SPANISH_DIST_ID', name: 'Tech Spanish' },
  { target: 'react', sub: 'react', course: 'react', idVar: 'REACT_DIST_ID', name: 'React for AWS' },
  { target: 'maps', sub: 'maps', course: 'understanding-gis', idVar: 'MAPS_DIST_ID', name: 'Understanding GIS' },
  { target: 'tech', sub: 'tech', course: 'tech-basics', idVar: 'TECH_DIST_ID', name: 'Tech Basics' },
  { target: 'analytics', sub: 'analytics', course: 'data-analytics-basics', idVar: 'ANALYTICS_DIST_ID', name: 'Data Analytics Basics' },
].map((s) => ({
  ...s,
  newVar: s.idVar.replace('_DIST_ID', '_NEW_DIST_ID'),
  oldDist: writtenId(s.idVar),
  newDist: writtenId(s.idVar.replace('_DIST_ID', '_NEW_DIST_ID')),
  twin: `ETWIN${s.sub.toUpperCase().slice(0, 7)}`,
  bucket: `${s.sub}.${OLD}`,
  oldHost: `${s.sub}.${OLD}`,
  newHost: `${s.sub}.${NEW}`,
  url: `https://${s.sub}.${NEW}`,
  oldUrl: `https://${s.sub}.${OLD}`,
}));
// The other eleven have no site yet and get only a levelupstudyhub.com distribution (no old-name door):
// <X>_DIST_ID is that one, empty until the launch step that creates the site writes it.
const NEW_ONLY = [
  { target: 'work', course: 'working-with-ai', idVar: 'WORK_DIST_ID', name: 'Working with AI', fake: 'EWORKFAKE123' },
  { target: 'ai-security', course: 'ai-security', idVar: 'AISEC_DIST_ID', name: 'AI Security', fake: 'EAISECFAKE12' },
  { target: 'work-nonprofit', course: 'working-with-ai-nonprofit', idVar: 'WORKNP_DIST_ID', name: 'Working with AI: Nonprofit and Development Edition', fake: 'EWORKNPFAKE1' },
  { target: 'ai-security-nonprofit', course: 'ai-security-nonprofit', idVar: 'AISECNP_DIST_ID', name: 'AI Security: Nonprofit Edition', fake: 'EAISECNPFAK1' },
  { target: 'work-finance', course: 'working-with-ai-finance', idVar: 'WORKFIN_DIST_ID', name: 'Working with AI: Finance Edition', fake: 'EWORKFINFAK1' },
  { target: 'ai-security-finance', course: 'ai-security-finance', idVar: 'AISECFIN_DIST_ID', name: 'AI Security: Finance Edition', fake: 'EAISECFINFA1' },
  { target: 'ai-security-healthcare', course: 'ai-security-healthcare', idVar: 'AISECHC_DIST_ID', name: 'AI Security: Healthcare Back Office Edition', fake: 'EAISECHCFAK1' },
  { target: 'ai-security-government', course: 'ai-security-government', idVar: 'AISECGOV_DIST_ID', name: 'AI Security: Government and Public Sector Edition', fake: 'EAISECGOVFA1' },
  { target: 'work-corporate', course: 'working-with-ai-corporate', idVar: 'WORKCORP_DIST_ID', name: 'Working with AI: Corporate Edition', fake: 'EWORKCORPFA1' },
  { target: 'work-tech', course: 'working-with-ai-tech', idVar: 'WORKTECH_DIST_ID', name: 'Working with AI: Tech Edition', fake: 'EWORKTECHFA1' },
  { target: 'work-data', course: 'working-with-ai-data', idVar: 'WORKDATA_DIST_ID', name: 'Working with AI: Data Edition', fake: 'EWORKDATAFA1' },
  { target: 'portuguese', course: 'tech-portuguese', idVar: 'PORTUGUESE_DIST_ID', name: 'Tech Portuguese', fake: 'EPORTUGUESE1' },
].map((e) => ({ ...e, bucket: `${e.target}.${OLD}`, oldHost: `${e.target}.${OLD}`, newHost: `${e.target}.${NEW}`, url: `https://${e.target}.${NEW}` }));
const JAVASCRIPT_REDIRECT_DIST = 'E27Y7QTYXZD1SM';
const site = (target) => SITES.find((s) => s.target === target);

// Pretend commands: log their arguments (tab-separated) and succeed. The pretend aws fails
// create-invalidation for the distribution named in FAKE_AWS_FAIL.
const FAKE = (name, extra = '') => `#!/bin/sh
IFS='\t'
printf '${name}\\t%s\\n' "$*" >> "$FAKE_LOG"
${extra}exit 0
`;
const FAKE_AWS = FAKE('aws', `if [ -n "$FAKE_AWS_FAIL" ]; then
  case "\t$*\t" in *"\tcreate-invalidation\t"*"\t$FAKE_AWS_FAIL\t"*) echo "fake aws: AccessDenied" >&2; exit 254;; esac
fi
`);

// Setups: change the copy of deploy.sh or the pretend aws before a run.
// cloudfront({ host: id | 'fail' }): `cloudfront list-distributions` answers with the id of the distribution
// that has that alias (as the real --query does), nothing for any other host, or fails like a CLI
// without credentials.
const cloudfront = (byHost) => (root) => {
  const arms = Object.entries(byHost).map(([host, id]) => (id === 'fail'
    ? `*"'${host}'"*) echo "fake aws: Unable to locate credentials" >&2; exit 253;;`
    : `*"'${host}'"*) echo ${id};;`)).join('\n    ');
  writeFileSync(join(root, 'bin', 'aws'), FAKE_AWS.replace('exit 0', `case "$*" in *list-distributions*)\n  case "$*" in\n    ${arms}\n  esac;;\nesac\nexit 0`));
};
// writeId(name, id): the line NAME="..." in the copy of deploy.sh says NAME="id" ('' blanks it)
const writeId = (idVar, id) => (root) => {
  const file = join(root, 'deploy.sh');
  const text = readFileSync(file, 'utf8');
  const line = new RegExp(`^${idVar}=".*"$`, 'm');
  if (!line.test(text)) throw new Error(`deploy.sh has no ${idVar} line`);
  writeFileSync(file, text.replace(line, `${idVar}="${id}"`));
};
const blank = (idVar) => writeId(idVar, '');
const all = (...setups) => (root) => { for (const s of setups) s(root); };
// every twin found by its new name
const twinsFound = () => cloudfront(Object.fromEntries(TWO_NAME.map((s) => [s.newHost, s.twin])));
// liveCourses(...subdomains): the pretend course lists (courseSites.js and the hub's courses.js, which
// check_live_links reads) mark those levelupstudyhub.com-only sites live. makeRoot marks none: bash.,
// python., js. and typescript. only, whose distributions are written in deploy.sh.
const COURSE_LISTS = {
  'aws-coding-courses/src/shared/courseSites.js': 'COURSE_SITES',
  'aws-study-homepage/src/data/courses.js': 'OTHER_COURSES',
};
const writeCourseLists = (root, live = []) => {
  const entries = ['bash', 'python', 'js', 'typescript'].map((sub) => ({ url: `https://${sub}.${NEW}`, live: true }))
    .concat([...TWO_NAME.map((s) => s.sub), ...NEW_ONLY.map((e) => e.target)].map((sub) => ({ url: `https://${sub}.${NEW}`, live: live.includes(sub) })));
  for (const [file, name] of Object.entries(COURSE_LISTS)) {
    mkdirSync(join(root, file, '..'), { recursive: true });
    writeFileSync(join(root, file), `export const ${name} = ${JSON.stringify(entries)};\n`);
  }
  writeFileSync(join(root, 'aws-coding-courses/src/package.json'), '{"type":"module"}');
};
const liveCourses = (...subs) => (root) => writeCourseLists(root, subs);

function makeRoot() {
  const root = mkdtempSync(join(tmpdir(), 'deploy-test-'));
  const write = (path, text = 'x') => {
    mkdirSync(join(root, path, '..'), { recursive: true });
    writeFileSync(join(root, path), text);
  };
  copyFileSync(DEPLOY, join(root, 'deploy.sh'));
  for (const s of TWO_NAME) blank(s.newVar)(root); // start with no twin written (see TWO_NAME)
  for (const [name, body] of [['aws', FAKE_AWS], ['npm', FAKE('npm')], ['npx', FAKE('npx')]]) {
    write(`bin/${name}`, body);
    chmodSync(join(root, 'bin', name), 0o755);
  }
  for (const app of ['aws-study-homepage', 'aws-cloud-practitioner-game', 'aws-ai-study-game', 'aws-saa-study-game', 'aws-dva-study-game']) {
    write(`${app}/package.json`, '{}');
    write(`${app}/.env`);
    write(`${app}/node_modules/.package-lock.json`, '{}');
    for (const out of ['dist', 'dist-next']) {
      write(`${app}/${out}/index.html`);
      write(`${app}/${out}/robots.txt`);
      write(`${app}/${out}/assets/app.js`);
    }
  }
  write('aws-coding-courses/node_modules/.package-lock.json', '{}');
  for (const course of ['bash', 'python', 'javascript', 'typescript', 'tech-spanish', 'react', 'understanding-gis', 'tech-basics', 'data-analytics-basics', 'working-with-ai', 'ai-security', 'working-with-ai-nonprofit', 'ai-security-nonprofit', 'working-with-ai-finance', 'ai-security-finance', 'ai-security-healthcare', 'ai-security-government', 'working-with-ai-corporate', 'working-with-ai-tech', 'working-with-ai-data', 'tech-portuguese']) {
    write(`aws-coding-courses/dist/${course}/index.html`);
    write(`aws-coding-courses/dist/${course}/robots.txt`);
  }
  write('home/dev/aws/tutorials-site/site/index.html');
  write('home/dev/aws/tutorials-site/site/python-training/index.html');
  write('aws-study-homepage/package.json', '{"type":"module"}');
  writeCourseLists(root);
  return root;
}

function deploy(target, { fail = '', setup } = {}) {
  const root = makeRoot();
  if (setup) setup(root);
  const log = join(root, 'calls.log');
  const run = spawnSync('zsh', ['-f', join(root, 'deploy.sh'), target], {
    encoding: 'utf8',
    // Only these variables: no real AWS credentials or profile can reach the script.
    env: { PATH: join(root, 'bin') + delimiter + process.env.PATH, HOME: join(root, 'home'), FAKE_LOG: log, FAKE_AWS_FAIL: fail },
  });
  const calls = existsSync(log) ? readFileSync(log, 'utf8').trim().split('\n').map((line) => line.split('\t')) : [];
  rmSync(root, { recursive: true, force: true });
  const aws = calls.filter((c) => c[0] === 'aws');
  const output = (run.stdout + run.stderr).replace(/\x1b\[[0-9;]*m/g, '');
  return {
    status: run.status,
    output,
    npm: calls.filter((c) => c[0] === 'npm').map((c) => c.slice(1).join(' ')),
    urls: output.match(/https:\/\/\S+/g) || [],
    buckets: [...new Set(aws.flatMap((c) => c.map((a) => /^s3:\/\/([^/]+)/.exec(a)?.[1]).filter(Boolean)))],
    uploads: aws.filter((c) => c[1] === 's3').length,
    lookups: aws.filter((c) => c.includes('list-distributions')).length,
    lookedUp: aws.filter((c) => c.includes('list-distributions'))
      .map((c) => /contains\(Aliases\.Items, '([^']+)'\)/.exec(c.join(' '))?.[1]),
    invalidations: aws.filter((c) => c.includes('create-invalidation'))
      .map((c) => [c[c.indexOf('--distribution-id') + 1], c[c.indexOf('--paths') + 1]]),
  };
}

for (const { target, bucket, oldDist, newDist, url } of SITES) {
  test(`${target}: same bucket, both distributions invalidated, new-name address printed`, { skip }, () => {
    const r = deploy(target);
    assert.equal(r.status, 0, r.output);
    assert.deepEqual(r.buckets, [bucket]);
    assert.deepEqual(r.invalidations, [[oldDist, '/*'], [newDist, '/*']]);
    assert.deepEqual(r.urls, [url]);
  });
}

// The five sites made on the old name first
for (const s of TWO_NAME) {
  test(`${s.target}: ${s.idVar} holds the old-name distribution and ${s.newVar} is empty or the twin's own id`, () => {
    assert.ok(s.oldDist, `${s.idVar} in deploy.sh holds a CloudFront id`);
    if (!s.newDist) assert.match(DEPLOY_TEXT, new RegExp(`^${s.newVar}=""$`, 'm'));
    // Not another site's id: the owner once pasted TypeScript's, which create-course-site.mjs prints as its source
    const others = [
      ...SITES.flatMap((o) => [o.oldDist, o.newDist]), 'EYRAVLUIZ7XC4',
      ...TWO_NAME.filter((o) => o !== s).flatMap((o) => [o.oldDist, o.newDist]).filter(Boolean),
    ];
    assert.ok(!others.includes(s.oldDist), `${s.idVar} is not another site's distribution`);
    if (s.newDist) {
      assert.notEqual(s.newDist, s.oldDist, `${s.newVar} is not the old-name distribution`);
      assert.ok(!others.includes(s.newDist), `${s.newVar} is not another site's distribution`);
    }
  });

  if (s.newDist) {
    test(`${s.target}: as written in deploy.sh, both distributions invalidated with no lookup, new-name address printed`, { skip }, () => {
      const r = deploy(s.target, { setup: writeId(s.newVar, s.newDist) });
      assert.equal(r.status, 0, r.output);
      assert.deepEqual(r.invalidations, [[s.oldDist, '/*'], [s.newDist, '/*']]);
      assert.deepEqual(r.urls, [s.url]);
      assert.equal(r.lookups, 0);
    });

    test(`hub: deploys with ${s.sub}. live as written in deploy.sh, with no lookup`, { skip }, () => {
      const r = deploy('hub', { setup: all(liveCourses(s.sub), writeId(s.newVar, s.newDist)) });
      assert.equal(r.status, 0, r.output);
      assert.equal(r.lookups, 0);
    });
  }

  test(`${s.target}: tests, builds COURSE=${s.course}, invalidates the old-name distribution and the twin found by ${s.newHost}, prints the new-name address`, { skip }, () => {
    const r = deploy(s.target, { setup: cloudfront({ [s.newHost]: s.twin }) });
    assert.equal(r.status, 0, r.output);
    assert.deepEqual(r.npm, ['test', 'run build']);
    assert.deepEqual(r.buckets, [s.bucket]);
    assert.deepEqual(r.invalidations, [[s.oldDist, '/*'], [s.twin, '/*']]);
    assert.deepEqual(r.urls, [s.url]);
    assert.deepEqual(r.lookedUp, [s.newHost]);
    assert.doesNotMatch(r.output, /has no CloudFront distribution yet/);
  });

  test(`${s.target}: with ${s.newVar} written, no lookup, both distributions invalidated`, { skip }, () => {
    const r = deploy(s.target, { setup: writeId(s.newVar, 'EWRITTENTWIN1') });
    assert.equal(r.status, 0, r.output);
    assert.deepEqual(r.invalidations, [[s.oldDist, '/*'], ['EWRITTENTWIN1', '/*']]);
    assert.deepEqual(r.urls, [s.url]);
    assert.equal(r.lookups, 0);
  });

  test(`${s.target}: no twin yet: deploys to the old-name distribution alone, succeeds, and says how to make the twin`, { skip }, () => {
    const r = deploy(s.target);
    assert.equal(r.status, 0, r.output);
    assert.deepEqual(r.buckets, [s.bucket]);
    assert.deepEqual(r.invalidations, [[s.oldDist, '/*']]);
    assert.ok(r.output.includes(`${s.newHost} has no CloudFront distribution yet: deploying to the old-name one (${s.oldDist}) only`), r.output);
    assert.ok(r.output.includes(`node scripts/create-course-site.mjs --from typescript --to ${s.sub} --apply, then write its id in ${s.newVar}`), r.output);
    assert.deepEqual(r.urls, [s.oldUrl]);  // the only address that answers until the twin exists
    assert.match(r.output, /course deployed!/);
  });

  test(`${s.target}: a failed lookup of the twin fails the deploy before anything is built or uploaded`, { skip }, () => {
    const r = deploy(s.target, { setup: cloudfront({ [s.newHost]: 'fail' }) });
    assert.notEqual(r.status, 0);
    assert.ok(r.output.includes(`Could not look up the ${s.newHost} CloudFront distribution`), r.output);
    assert.equal(r.uploads, 0);
    assert.deepEqual(r.npm, []);
  });

  test(`${s.target}: with no id written, finds both distributions by name`, { skip }, () => {
    const r = deploy(s.target, { setup: all(blank(s.idVar), cloudfront({ [s.oldHost]: 'EOLDBYNAME12', [s.newHost]: s.twin })) });
    assert.equal(r.status, 0, r.output);
    assert.deepEqual(r.invalidations, [['EOLDBYNAME12', '/*'], [s.twin, '/*']]);
    assert.deepEqual(r.lookedUp.sort(), [s.newHost, s.oldHost].sort());
    assert.deepEqual(r.urls, [s.url]);
  });

  test(`${s.target}: with no id written and no site under either name, refuses with the command that creates it`, { skip }, () => {
    const r = deploy(s.target, { setup: blank(s.idVar) });
    assert.notEqual(r.status, 0);
    assert.ok(r.output.includes(`${s.newHost} has no CloudFront distribution yet.`), r.output);
    assert.ok(r.output.includes(`node scripts/create-course-site.mjs --from typescript --to ${s.sub} --apply`), r.output);
    assert.equal(r.uploads, 0);
    assert.deepEqual(r.invalidations, []);
    assert.deepEqual(r.npm, []);
  });

  test(`${s.target}: with no id written, a failed old-name lookup says so instead of claiming the site is missing`, { skip }, () => {
    const r = deploy(s.target, { setup: all(blank(s.idVar), cloudfront({ [s.oldHost]: 'fail', [s.newHost]: s.twin })) });
    assert.notEqual(r.status, 0);
    assert.ok(r.output.includes(`Could not look up the ${s.oldHost} CloudFront distribution`), r.output);
    assert.doesNotMatch(r.output, /has no CloudFront distribution yet/);
    assert.equal(r.uploads, 0);
  });

  test(`all: with no ${s.name} id written and no site yet, ${s.name} is skipped and listed as skipped`, { skip }, () => {
    const r = deploy('all', { setup: blank(s.idVar) });
    assert.equal(r.status, 0, r.output);
    assert.ok(r.output.includes(`Skipping ${s.name}: its site isn't created yet`), r.output);
    assert.ok(r.output.split('\n').some((l) => l.includes(s.url) && /\(skipped\)/.test(l)));
    assert.ok(!r.buckets.includes(s.bucket));
  });
}

// The eleven sites on levelupstudyhub.com only
for (const e of NEW_ONLY) {
  test(`${e.target}: ${e.idVar} is still empty (the launch step that creates the site writes it, and updates these tests)`, () => {
    assert.match(DEPLOY_TEXT, new RegExp(`^${e.idVar}=""$`, 'm'));
  });

  test(`${e.target}: looks the site up by ${e.newHost} and refuses, with the command that creates it, while it has no distribution`, { skip }, () => {
    const r = deploy(e.target);
    assert.notEqual(r.status, 0);
    assert.ok(r.output.includes(`${e.newHost} has no CloudFront distribution yet.`), r.output);
    assert.ok(r.output.includes(`node scripts/create-course-site.mjs --from typescript --to ${e.target} --apply`), r.output);
    assert.deepEqual(r.lookedUp, [e.newHost]);
    assert.equal(r.uploads, 0);
    assert.deepEqual(r.npm, []);
  });

  test(`${e.target}: once its levelupstudyhub.com site exists, tests, builds COURSE=${e.course} and deploys to that one distribution`, { skip }, () => {
    // an old-name distribution of the same name would not count: there is no old-name door
    const r = deploy(e.target, { setup: cloudfront({ [e.oldHost]: 'EOLDNAMEFAKE', [e.newHost]: e.fake }) });
    assert.equal(r.status, 0, r.output);
    assert.deepEqual(r.npm, ['test', 'run build']);
    assert.deepEqual(r.buckets, [e.bucket]);
    assert.deepEqual(r.invalidations, [[e.fake, '/*']]);
    assert.deepEqual(r.urls, [e.url]);
    assert.deepEqual(r.lookedUp, [e.newHost]);
  });

  test(`${e.target}: a failed lookup says so instead of claiming the site is missing`, { skip }, () => {
    const r = deploy(e.target, { setup: cloudfront({ [e.newHost]: 'fail' }) });
    assert.notEqual(r.status, 0);
    assert.ok(r.output.includes(`Could not look up the ${e.newHost} CloudFront distribution`), r.output);
    assert.doesNotMatch(r.output, /has no CloudFront distribution yet/);
    assert.equal(r.uploads, 0);
  });
}

test('all: skips every levelupstudyhub.com-only site with a note, no lookup of it and no summary line, while its id is empty', { skip }, () => {
  const r = deploy('all', { setup: cloudfront(Object.fromEntries(NEW_ONLY.map((e) => [e.newHost, e.fake]))) });
  assert.equal(r.status, 0, r.output);
  for (const e of NEW_ONLY) {
    assert.ok(r.output.includes(`Skipping ${e.name}: its site isn't created yet`), e.name);
    assert.ok(!r.buckets.includes(e.bucket), e.target);
    assert.ok(!r.output.includes(e.url), e.target);
    assert.ok(!r.lookedUp.includes(e.newHost), e.target);
  }
});

test('all: deploys a levelupstudyhub.com-only site once its id is written, with its summary line on the new name', { skip }, () => {
  const work = NEW_ONLY.find((e) => e.target === 'work');
  const r = deploy('all', { setup: writeId(work.idVar, work.fake) });
  assert.equal(r.status, 0, r.output);
  assert.ok(r.buckets.includes(work.bucket));
  assert.ok(r.invalidations.some(([id]) => id === work.fake));
  assert.ok(!r.lookedUp.includes(work.newHost));
  const summary = r.output.slice(r.output.indexOf('Deployment Complete!'));
  assert.ok(summary.split('\n').some((l) => l.includes(`${work.url}`) && l.includes('✓')), summary);
});

test('all: every site once, the javascript. redirect never, a missing twin fails nothing, and a summary on the new name', { skip }, () => {
  const r = deploy('all');
  assert.equal(r.status, 0, r.output);
  assert.match(r.output, /Deployment Complete!/);
  assert.match(r.output, /All sites deployed successfully/);
  assert.doesNotMatch(r.output, /NOT deployed/);
  assert.deepEqual(r.buckets.sort(), [...SITES, ...TWO_NAME].map((s) => s.bucket).sort());
  const expected = [...SITES.flatMap((s) => [[s.oldDist, '/*'], [s.newDist, '/*']]), ...TWO_NAME.map((s) => [s.oldDist, '/*'])];
  const byId = (a, b) => a[0].localeCompare(b[0]);
  assert.deepEqual([...r.invalidations].sort(byId), expected.sort(byId));
  assert.ok(!r.invalidations.some(([id]) => id === JAVASCRIPT_REDIRECT_DIST));
  for (const s of TWO_NAME) assert.ok(r.output.includes(`${s.newHost} has no CloudFront distribution yet: deploying to the old-name one`), s.target);
  const summary = r.output.slice(r.output.indexOf('Deployment Complete!')).match(/https:\/\/\S+/g);
  assert.deepEqual(summary.sort(), [...SITES, ...TWO_NAME].map((s) => s.url).sort());
  assert.doesNotMatch(r.output, /\(skipped\)/);
  // one lookup per twin, by the new name, and nothing else
  assert.deepEqual(r.lookedUp.sort(), TWO_NAME.map((s) => s.newHost).sort());
});

test('all: with every twin found, both distributions of the five are invalidated', { skip }, () => {
  const r = deploy('all', { setup: twinsFound() });
  assert.equal(r.status, 0, r.output);
  for (const s of TWO_NAME) {
    assert.ok(r.invalidations.some(([id]) => id === s.oldDist), s.target);
    assert.ok(r.invalidations.some(([id]) => id === s.twin), s.target);
  }
  assert.doesNotMatch(r.output, /has no CloudFront distribution yet/);
  assert.equal(r.invalidations.length, SITES.length * 2 + TWO_NAME.length * 2);
});

test('all: a failed twin lookup fails that site only', { skip }, () => {
  const react = TWO_NAME.find((s) => s.target === 'react');
  const r = deploy('all', { setup: cloudfront({ [react.newHost]: 'fail' }) });
  assert.notEqual(r.status, 0);
  assert.match(r.output, /1 deployment\(s\) failed/);
  assert.ok(!r.buckets.includes(react.bucket));
  const summary = r.output.slice(r.output.indexOf('Deployment finished with failures')).split('\n').filter((l) => l.includes('https://'));
  for (const line of summary) assert.equal(/NOT deployed/.test(line), line.includes(`${react.url} `), line);
});

test('all: with no React id written, a failed React lookup skips React with a warning and fails nothing else', { skip }, () => {
  const react = TWO_NAME.find((s) => s.target === 'react');
  const r = deploy('all', { setup: all(blank(react.idVar), cloudfront({ [react.oldHost]: 'fail' })) });
  assert.equal(r.status, 0, r.output);
  assert.match(r.output, /All sites deployed successfully/);
  assert.match(r.output, /Skipping React for AWS: could not look up its CloudFront distribution/);
  assert.ok(r.output.split('\n').some((l) => l.includes(react.url) && /\(skipped\)/.test(l)));
  assert.ok(!r.buckets.includes(react.bucket));
  assert.doesNotMatch(r.output, /NOT deployed/);
});

test('all: with no React id written, finds it by name, deploys it, and looks each name up once', { skip }, () => {
  const react = TWO_NAME.find((s) => s.target === 'react');
  const r = deploy('all', { setup: all(blank(react.idVar), cloudfront({ [react.oldHost]: 'EOLDBYNAME12', [react.newHost]: react.twin })) });
  assert.equal(r.status, 0, r.output);
  assert.match(r.output, /All sites deployed successfully/);
  assert.ok(r.buckets.includes(react.bucket));
  assert.ok(r.invalidations.some(([id]) => id === 'EOLDBYNAME12'));
  assert.ok(r.invalidations.some(([id]) => id === react.twin));
  assert.equal(r.lookedUp.filter((h) => h === react.oldHost).length, 1);
  assert.equal(r.lookedUp.filter((h) => h === react.newHost).length, 1);
  assert.doesNotMatch(r.output, /\(skipped\)/);
});

test('all: a twin found with no old-name id deploys the site to the twin alone', { skip }, () => {
  const react = TWO_NAME.find((s) => s.target === 'react');
  const r = deploy('all', { setup: all(blank(react.idVar), cloudfront({ [react.newHost]: react.twin })) });
  assert.equal(r.status, 0, r.output);
  assert.ok(r.buckets.includes(react.bucket));
  assert.ok(r.invalidations.some(([id]) => id === react.twin));
  assert.doesNotMatch(r.output, /\(skipped\)/);
});

// A live course on levelupstudyhub.com only is linked from the hub and every course footer at its new
// name (onThisName() sends every visitor there), so nothing that links to it ships before that name answers.
const REACT = TWO_NAME.find((s) => s.target === 'react');
for (const target of ['hub', 'bash', 'react', 'tech']) {
  test(`${target}: refused before any test, build or upload while React is live and react.${NEW} has no distribution`, { skip }, () => {
    const r = deploy(target, { setup: liveCourses('react') });
    assert.notEqual(r.status, 0, r.output);
    assert.ok(r.output.includes(`Not deploying: react. is live, so the hub and every course link to https://react.${NEW}`), r.output);
    assert.ok(r.output.includes('node scripts/create-course-site.mjs --from typescript --to react --apply, then write its id in REACT_NEW_DIST_ID'), r.output);
    assert.deepEqual(r.npm, []);
    assert.equal(r.uploads, 0);
    assert.deepEqual(r.invalidations, []);
  });
}

test('a live levelupstudyhub.com-only site with no site at all (no old-name door) names its own id variable', { skip }, () => {
  const r = deploy('hub', { setup: liveCourses('work') });
  assert.notEqual(r.status, 0, r.output);
  assert.ok(r.output.includes(`Not deploying: work. is live`), r.output);
  assert.ok(r.output.includes('then write its id in WORK_DIST_ID'), r.output);
  assert.equal(r.uploads, 0);
});

test('a game deploys while React is live without its distribution: games link to no course site', { skip }, () => {
  const r = deploy('cloud', { setup: liveCourses('react') });
  assert.equal(r.status, 0, r.output);
  assert.equal(r.lookups, 0);
});

test('hub: deploys once the live React site\'s levelupstudyhub.com distribution is found by name or written', { skip }, () => {
  const found = deploy('hub', { setup: all(liveCourses('react'), cloudfront({ [REACT.newHost]: REACT.twin })) });
  assert.equal(found.status, 0, found.output);
  assert.deepEqual(found.lookedUp, [REACT.newHost]);
  const written = deploy('hub', { setup: all(liveCourses('react'), writeId(REACT.newVar, 'EWRITTENTWIN1')) });
  assert.equal(written.status, 0, written.output);
  assert.equal(written.lookups, 0);
});

test('hub: a failed lookup of a live site\'s levelupstudyhub.com distribution refuses the deploy', { skip }, () => {
  const r = deploy('hub', { setup: all(liveCourses('react'), cloudfront({ [REACT.newHost]: 'fail' })) });
  assert.notEqual(r.status, 0, r.output);
  assert.ok(r.output.includes(`could not look up the ${REACT.newHost} CloudFront distribution`), r.output);
  assert.equal(r.uploads, 0);
});

test('hub: course lists that cannot be read refuse the deploy', { skip }, () => {
  const r = deploy('hub', { setup: (root) => writeFileSync(join(root, 'aws-study-homepage/src/data/courses.js'), 'export const SOMETHING_ELSE = [];\n') });
  assert.notEqual(r.status, 0, r.output);
  assert.match(r.output, /could not read which course sites are live/);
  assert.equal(r.uploads, 0);
});

test('all: React live with no distribution on its name: the hub and every course fail, the games and tutorials deploy, checked once', { skip }, () => {
  const r = deploy('all', { setup: liveCourses('react') });
  assert.notEqual(r.status, 0);
  for (const t of ['cloud', 'ai', 'saa', 'dva', 'tutorials']) assert.ok(r.buckets.includes(site(t).bucket), t);
  for (const t of ['hub', 'bash', 'python', 'js', 'typescript']) assert.ok(!r.buckets.includes(site(t).bucket), t);
  for (const s of TWO_NAME) assert.ok(!r.buckets.includes(s.bucket), s.target);
  assert.equal(r.output.split(`Not deploying: react. is live`).length - 1, 1); // the reason once, then "see above"
});

test('the real course lists are readable by the check, and list the live React site', { skip }, () => {
  const run = spawnSync('zsh', ['-fc', `SCRIPT_DIR=${JSON.stringify(fileURLToPath(new URL('..', import.meta.url)))}; eval "$(sed -n '/^live_new_name_sites() {/,/^}/p' ${JSON.stringify(DEPLOY)})"; live_new_name_sites`], { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
  const subs = run.stdout.trim().split('\n');
  for (const sub of ['bash', 'python', 'js', 'typescript', 'react']) assert.ok(subs.includes(sub), sub);
});

test('a failed new-name invalidation is reported and fails the deploy, after the upload', { skip }, () => {
  const { oldDist, newDist } = site('hub');
  const r = deploy('hub', { fail: newDist });
  assert.notEqual(r.status, 0);
  assert.match(r.output, new RegExp(`CloudFront invalidation failed for ${newDist}`));
  assert.doesNotMatch(r.output, /deployed!/);
  assert.ok(r.uploads > 0);
  assert.deepEqual(r.invalidations.map(([id]) => id), [oldDist, newDist]);
});

test('a failed old-name invalidation is reported the same way, and the new name is still cleared', { skip }, () => {
  const { oldDist, newDist } = site('bash');
  const r = deploy('bash', { fail: oldDist });
  assert.notEqual(r.status, 0);
  assert.match(r.output, new RegExp(`CloudFront invalidation failed for ${oldDist}`));
  assert.doesNotMatch(r.output, /deployed!/);
  assert.deepEqual(r.invalidations.map(([id]) => id), [oldDist, newDist]);
});

test('all: a failed invalidation counts as one failed deployment and the other sites still deploy', { skip }, () => {
  const r = deploy('all', { fail: site('cloud').newDist });
  assert.match(r.output, /1 deployment\(s\) failed/);
  assert.doesNotMatch(r.output, /All sites deployed successfully/);
  assert.equal(r.invalidations.length, SITES.length * 2 + TWO_NAME.length); // + the five old-name sites (no twin yet: one each)
});

// Regression: the summary listed every address under "Deployment Complete!" even when sites had failed
test('all: the summary marks a failed site as not deployed, and the run exits non-zero', { skip }, () => {
  const cloud = site('cloud');
  const r = deploy('all', { fail: cloud.newDist });
  assert.notEqual(r.status, 0);
  assert.doesNotMatch(r.output, /Deployment Complete!/);
  const summary = r.output.slice(r.output.indexOf('Deployment finished with failures')).split('\n').filter((l) => l.includes('https://'));
  assert.equal(summary.length, SITES.length + TWO_NAME.length); // + the five old-name sites
  for (const line of summary) {
    const failed = line.includes(`${cloud.url} `);
    assert.equal(/NOT deployed/.test(line), failed, line);
    assert.equal(line.includes('✓'), !failed, line);
  }
});

test('next: test builds go to the same buckets and clear /next/ on both distributions', { skip }, () => {
  const apps = ['hub', 'cloud', 'ai', 'saa', 'dva'].map(site);
  const r = deploy('next');
  assert.equal(r.status, 0, r.output);
  assert.match(r.output, /All 5 test versions deployed/);
  assert.deepEqual(r.buckets, apps.map((s) => s.bucket));
  assert.deepEqual(r.invalidations, apps.flatMap((s) => [[s.oldDist, '/next/*'], [s.newDist, '/next/*']]));
  assert.deepEqual(r.urls, apps.map((s) => `${s.url}/next/`));
});

test('next: a failed invalidation is counted, not printed as deployed', { skip }, () => {
  const r = deploy('next', { fail: site('ai').newDist });
  assert.notEqual(r.status, 0);
  assert.match(r.output, /1 failed/);
  assert.doesNotMatch(r.output, /All 5 test versions deployed/);
  assert.doesNotMatch(r.output, /✓ ai\.levelupstudyhub\.com\/next\//);
  assert.equal(r.invalidations.length, 10);
});

// A git pull can add a dependency (the courses got their test libraries that way). A deploy that only
// checks that node_modules exists then runs the tests without it, and fails on the missing package.
const changedSince = (app) => (root) => {
  writeFileSync(join(root, app, 'package.json'), '{}');
  const later = new Date(Date.now() + 60_000);
  utimesSync(join(root, app, 'package.json'), later, later);   // newer than the last install's marker
};
for (const [target, app] of [['bash', 'aws-coding-courses'], ['spanish', 'aws-coding-courses'], ['cloud', 'aws-cloud-practitioner-game'], ['hub', 'aws-study-homepage']]) {
  test(`${target}: installs dependencies before the tests when package.json changed since the last install`, { skip }, () => {
    const r = deploy(target, { setup: changedSince(app) });
    assert.equal(r.status, 0, r.output);
    assert.ok(r.npm.includes('install'), `no npm install in: ${r.npm.join(' | ')}`);
    assert.ok(r.npm.indexOf('install') < r.npm.indexOf('test'), `install must come before test: ${r.npm.join(' | ')}`);
  });
}

test('bash: no install when nothing changed since the last one', { skip }, () => {
  const r = deploy('bash');
  assert.equal(r.status, 0, r.output);
  assert.deepEqual(r.npm.filter((c) => c === 'install'), []);
  assert.ok(r.npm.includes('test'));
});

test('next: a test build installs dependencies first when package.json changed', { skip }, () => {
  const r = deploy('next', { setup: changedSince('aws-cloud-practitioner-game') });
  assert.equal(r.status, 0, r.output);
  assert.ok(r.npm.includes('install'), `no npm install in: ${r.npm.join(' | ')}`);
});
