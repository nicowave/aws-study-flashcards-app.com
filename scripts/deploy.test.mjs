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
// Tech Spanish has no levelupstudyhub.com site yet: one distribution, old-name address.
const SPANISH = { target: 'spanish', bucket: `spanish.${OLD}`, oldDist: 'ED5TOS0C03S4Z', url: `https://spanish.${OLD}` };
// React for AWS: its id is written in deploy.sh (REACT_DIST_ID), read from the copy each test runs.
// Tests of the "no site yet" path blank it first (noReactId); deploy.sh then looks the distribution
// up by name, and the pretend aws finds none unless the test gives it one (reactSite).
const REACT_ID = /^REACT_DIST_ID="(E[A-Z0-9]+)"$/m.exec(readFileSync(DEPLOY, 'utf8'))?.[1];
const REACT = { target: 'react', bucket: `react.${OLD}`, oldDist: REACT_ID, url: `https://react.${OLD}` };
const LOOKED_UP = 'EREACTFAKE123';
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

// A pretend aws whose `cloudfront list-distributions` answers with the React site's id (as the real
// --query would once create-course-site.mjs made it), or fails like a CLI without credentials
const noReactId = (root) => {
  const file = join(root, 'deploy.sh');
  const text = readFileSync(file, 'utf8');
  const blank = text.replace(/^REACT_DIST_ID=".*"$/m, 'REACT_DIST_ID=""');
  if (blank === text) throw new Error('deploy.sh has no REACT_DIST_ID line to blank');
  writeFileSync(file, blank);
};
const noReactSite = (answer) => (root) => { noReactId(root); if (answer) reactSite(answer)(root); };
const reactSite = (answer = LOOKED_UP) => (root) => {
  const list = answer === 'fail'
    ? 'echo "fake aws: Unable to locate credentials" >&2; exit 253'
    : `echo ${answer}`;
  writeFileSync(join(root, 'bin', 'aws'), FAKE_AWS.replace('exit 0', `case "$*" in *list-distributions*) ${list};; esac\nexit 0`));
};

function makeRoot() {
  const root = mkdtempSync(join(tmpdir(), 'deploy-test-'));
  const write = (path, text = 'x') => {
    mkdirSync(join(root, path, '..'), { recursive: true });
    writeFileSync(join(root, path), text);
  };
  copyFileSync(DEPLOY, join(root, 'deploy.sh'));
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
  for (const course of ['bash', 'python', 'javascript', 'typescript', 'tech-spanish', 'react', 'understanding-gis', 'tech-basics', 'data-analytics-basics', 'working-with-ai', 'ai-security', 'working-with-ai-nonprofit', 'ai-security-nonprofit', 'working-with-ai-finance', 'ai-security-finance', 'ai-security-healthcare', 'ai-security-government', 'working-with-ai-corporate', 'working-with-ai-tech', 'working-with-ai-data']) {
    write(`aws-coding-courses/dist/${course}/index.html`);
    write(`aws-coding-courses/dist/${course}/robots.txt`);
  }
  write('home/dev/aws/tutorials-site/site/index.html');
  write('home/dev/aws/tutorials-site/site/python-training/index.html');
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

test('spanish: one distribution and the old-name address until its new-name site exists', { skip }, () => {
  const r = deploy('spanish');
  assert.equal(r.status, 0, r.output);
  assert.deepEqual(r.buckets, [SPANISH.bucket]);
  assert.deepEqual(r.invalidations, [[SPANISH.oldDist, '/*']]);
  assert.deepEqual(r.urls, [SPANISH.url]);
});

test('react: deploys to the id written in deploy.sh, on the old name, with no lookup', { skip }, () => {
  assert.ok(REACT_ID, 'REACT_DIST_ID in deploy.sh holds a CloudFront id');
  const r = deploy('react');
  assert.equal(r.status, 0, r.output);
  assert.deepEqual(r.buckets, [REACT.bucket]);
  assert.deepEqual(r.invalidations, [[REACT_ID, '/*']]);
  assert.deepEqual(r.urls, [REACT.url]);
  assert.equal(r.lookups, 0);
});

test('react: with no id written, refuses, with the command that creates the site, while it has no distribution', { skip }, () => {
  const r = deploy('react', { setup: noReactSite() });
  assert.notEqual(r.status, 0);
  assert.match(r.output, /react\.aws-study-flashcards-app\.com has no CloudFront distribution yet/);
  assert.match(r.output, /node scripts\/create-course-site\.mjs --from typescript --to react --apply/);
  assert.equal(r.uploads, 0);
  assert.deepEqual(r.invalidations, []);
  assert.deepEqual(r.npm, []);
});

test('react: with no id written, a failed lookup says so instead of claiming the site is missing', { skip }, () => {
  const r = deploy('react', { setup: noReactSite('fail') });
  assert.notEqual(r.status, 0);
  assert.match(r.output, /Could not look up the react\. CloudFront distribution/);
  assert.doesNotMatch(r.output, /has no CloudFront distribution yet/);
  assert.equal(r.uploads, 0);
});

test('react: with no id written, finds the site by name, tests, builds COURSE=react and deploys to one distribution on the old name', { skip }, () => {
  const r = deploy('react', { setup: noReactSite(LOOKED_UP) });
  assert.equal(r.status, 0, r.output);
  assert.deepEqual(r.npm, ['test', 'run build']);
  assert.deepEqual(r.buckets, [REACT.bucket]);
  assert.deepEqual(r.invalidations, [[LOOKED_UP, '/*']]);
  assert.deepEqual(r.urls, [REACT.url]);
});

// Understanding GIS: its id is written in deploy.sh (MAPS_DIST_ID, launch step 1), like React's; the
// "no site yet" path blanks it first (noMapsId) and deploy.sh then looks it up by name.
const MAPS_ID = /^MAPS_DIST_ID="(E[A-Z0-9]+)"$/m.exec(readFileSync(DEPLOY, 'utf8'))?.[1];
const MAPS = { bucket: `maps.${OLD}`, oldDist: MAPS_ID, url: `https://maps.${OLD}` };
const noMapsId = (root) => {
  const file = join(root, 'deploy.sh');
  const text = readFileSync(file, 'utf8');
  const blank = text.replace(/^MAPS_DIST_ID=".*"$/m, 'MAPS_DIST_ID=""');
  if (blank === text) throw new Error('deploy.sh has no MAPS_DIST_ID line to blank');
  writeFileSync(file, blank);
};

test('maps: deploys to the id written in deploy.sh, tests, builds COURSE=understanding-gis, on the old name, with no lookup', { skip }, () => {
  assert.ok(MAPS_ID, 'MAPS_DIST_ID in deploy.sh holds a CloudFront id');
  const r = deploy('maps');
  assert.equal(r.status, 0, r.output);
  assert.deepEqual(r.npm, ['test', 'run build']);
  assert.deepEqual(r.buckets, [MAPS.bucket]);
  assert.deepEqual(r.invalidations, [[MAPS_ID, '/*']]);
  assert.deepEqual(r.urls, [MAPS.url]);
  assert.equal(r.lookups, 0);
});

test('maps: with no id written, refuses, with the command that creates the site, while it has no distribution', { skip }, () => {
  const r = deploy('maps', { setup: noMapsId });
  assert.notEqual(r.status, 0);
  assert.match(r.output, /maps\.aws-study-flashcards-app\.com has no CloudFront distribution yet/);
  assert.match(r.output, /node scripts\/create-course-site\.mjs --from typescript --to maps --apply/);
  assert.equal(r.uploads, 0);
  assert.deepEqual(r.npm, []);
});

test('all: with no GIS id written and no site yet, Understanding GIS is skipped and listed as skipped', { skip }, () => {
  const r = deploy('all', { setup: noMapsId });
  assert.equal(r.status, 0, r.output);
  assert.match(r.output, /Skipping Understanding GIS: its site isn't created yet/);
  assert.ok(r.output.split('\n').some((l) => l.includes(MAPS.url) && /\(skipped\)/.test(l)));
  assert.ok(!r.buckets.includes(MAPS.bucket));
});

// Tech Basics for Everyone: its id is written in deploy.sh (TECH_DIST_ID), like React's; the
// "no site yet" path blanks it first (noTechId) and deploy.sh then looks it up by name.
const TECH_ID = /^TECH_DIST_ID="(E[A-Z0-9]+)"$/m.exec(readFileSync(DEPLOY, 'utf8'))?.[1];
const TECH = { bucket: `tech.${OLD}`, oldDist: TECH_ID, url: `https://tech.${OLD}` };
const noTechId = (root) => {
  const file = join(root, 'deploy.sh');
  const text = readFileSync(file, 'utf8');
  const blank = text.replace(/^TECH_DIST_ID=".*"$/m, 'TECH_DIST_ID=""');
  if (blank === text) throw new Error('deploy.sh has no TECH_DIST_ID line to blank');
  writeFileSync(file, blank);
};

test('tech: deploys to the id written in deploy.sh, on the old name, with no lookup', { skip }, () => {
  assert.ok(TECH_ID, 'TECH_DIST_ID in deploy.sh holds a CloudFront id');
  const r = deploy('tech');
  assert.equal(r.status, 0, r.output);
  assert.deepEqual(r.npm, ['test', 'run build']);
  assert.deepEqual(r.buckets, [TECH.bucket]);
  assert.deepEqual(r.invalidations, [[TECH_ID, '/*']]);
  assert.deepEqual(r.urls, [TECH.url]);
  assert.equal(r.lookups, 0);
});

test('tech: with no id written, refuses, with the command that creates the site, while it has no distribution', { skip }, () => {
  const r = deploy('tech', { setup: noTechId });
  assert.notEqual(r.status, 0);
  assert.match(r.output, /tech\.aws-study-flashcards-app\.com has no CloudFront distribution yet/);
  assert.match(r.output, /node scripts\/create-course-site\.mjs --from typescript --to tech --apply/);
  assert.equal(r.uploads, 0);
  assert.deepEqual(r.npm, []);
});

test('tech: with no id written, finds the site by name and deploys on the old name', { skip }, () => {
  const r = deploy('tech', { setup: (root) => { noTechId(root); reactSite('ETECHFAKE123')(root); } });
  assert.equal(r.status, 0, r.output);
  assert.deepEqual(r.buckets, [TECH.bucket]);
  assert.deepEqual(r.invalidations, [['ETECHFAKE123', '/*']]);
});

test('all: with no Tech Basics id written and no site yet, Tech Basics is skipped and listed as skipped', { skip }, () => {
  const r = deploy('all', { setup: noTechId });
  assert.equal(r.status, 0, r.output);
  assert.match(r.output, /Skipping Tech Basics: its site isn't created yet/);
  assert.ok(r.output.split('\n').some((l) => l.includes(TECH.url) && /\(skipped\)/.test(l)));
  assert.ok(!r.buckets.includes(TECH.bucket));
});

// Data Analytics Basics: its id is written in deploy.sh (ANALYTICS_DIST_ID), like Tech Basics'; the
// "no site yet" path blanks it first (noAnalyticsId) and deploy.sh then looks it up by name.
const ANALYTICS_ID = /^ANALYTICS_DIST_ID="(E[A-Z0-9]+)"$/m.exec(readFileSync(DEPLOY, 'utf8'))?.[1];
const ANALYTICS = { bucket: `analytics.${OLD}`, oldDist: ANALYTICS_ID, url: `https://analytics.${OLD}` };
const noAnalyticsId = (root) => {
  const file = join(root, 'deploy.sh');
  const text = readFileSync(file, 'utf8');
  const blank = text.replace(/^ANALYTICS_DIST_ID=".*"$/m, 'ANALYTICS_DIST_ID=""');
  if (blank === text) throw new Error('deploy.sh has no ANALYTICS_DIST_ID line to blank');
  writeFileSync(file, blank);
};

test('analytics: deploys to the id written in deploy.sh, on the old name, with no lookup', { skip }, () => {
  assert.ok(ANALYTICS_ID, 'ANALYTICS_DIST_ID in deploy.sh holds a CloudFront id');
  // Not another site's id: the owner first pasted TypeScript's, which create-course-site.mjs prints as its source
  assert.ok(![...SITES, SPANISH, REACT, TECH, MAPS].some((s) => s.oldDist === ANALYTICS_ID || s.newDist === ANALYTICS_ID), 'ANALYTICS_DIST_ID is not another site\'s distribution');
  const r = deploy('analytics');
  assert.equal(r.status, 0, r.output);
  assert.deepEqual(r.npm, ['test', 'run build']);
  assert.deepEqual(r.buckets, [ANALYTICS.bucket]);
  assert.deepEqual(r.invalidations, [[ANALYTICS_ID, '/*']]);
  assert.deepEqual(r.urls, [ANALYTICS.url]);
  assert.equal(r.lookups, 0);
});

test('analytics: with no id written, refuses, with the command that creates the site, while it has no distribution', { skip }, () => {
  const r = deploy('analytics', { setup: noAnalyticsId });
  assert.notEqual(r.status, 0);
  assert.match(r.output, /analytics\.aws-study-flashcards-app\.com has no CloudFront distribution yet/);
  assert.match(r.output, /node scripts\/create-course-site\.mjs --from typescript --to analytics --apply/);
  assert.equal(r.uploads, 0);
  assert.deepEqual(r.npm, []);
});

test('analytics: with no id written, finds the site by name and deploys on the old name', { skip }, () => {
  const r = deploy('analytics', { setup: (root) => { noAnalyticsId(root); reactSite('EANALYTICS123')(root); } });
  assert.equal(r.status, 0, r.output);
  assert.deepEqual(r.npm, ['test', 'run build']);
  assert.deepEqual(r.buckets, [ANALYTICS.bucket]);
  assert.deepEqual(r.invalidations, [['EANALYTICS123', '/*']]);
  assert.deepEqual(r.urls, [ANALYTICS.url]);
});

test('all: with no Data Analytics id written and no site yet, Data Analytics is skipped and listed as skipped', { skip }, () => {
  const r = deploy('all', { setup: noAnalyticsId });
  assert.equal(r.status, 0, r.output);
  assert.match(r.output, /Skipping Data Analytics Basics: its site isn't created yet/);
  assert.ok(r.output.split('\n').some((l) => l.includes(ANALYTICS.url) && /\(skipped\)/.test(l)));
  assert.ok(!r.buckets.includes(ANALYTICS.bucket));
});

// Working with AI to Level Up Your Career: no site yet (WORK_DIST_ID="", docs/launch-working-with-ai.md).
// "./deploy.sh work" looks the id up by name; "all" skips it with a note and no lookup until the id is written.
const WORK = { bucket: `work.${OLD}`, url: `https://work.${OLD}` };

test('work: WORK_DIST_ID is still empty (launch step 1 writes it, and updates these tests)', () => {
  assert.match(readFileSync(DEPLOY, 'utf8'), /^WORK_DIST_ID=""$/m);
});

test('work: refuses, with the command that creates the site, while it has no distribution', { skip }, () => {
  const r = deploy('work');
  assert.notEqual(r.status, 0);
  assert.match(r.output, /work\.aws-study-flashcards-app\.com has no CloudFront distribution yet/);
  assert.match(r.output, /node scripts\/create-course-site\.mjs --from typescript --to work --apply/);
  assert.equal(r.uploads, 0);
  assert.deepEqual(r.npm, []);
});

test('work: once the site exists, tests, builds COURSE=working-with-ai and deploys on the old name', { skip }, () => {
  const r = deploy('work', { setup: reactSite('EWORKFAKE123') });
  assert.equal(r.status, 0, r.output);
  assert.deepEqual(r.npm, ['test', 'run build']);
  assert.deepEqual(r.buckets, [WORK.bucket]);
  assert.deepEqual(r.invalidations, [['EWORKFAKE123', '/*']]);
  assert.deepEqual(r.urls, [WORK.url]);
});

test('all: skips Working with AI with a note, no lookup and no summary line, while its id is empty', { skip }, () => {
  const r = deploy('all', { setup: reactSite('EWORKFAKE123') });
  assert.equal(r.status, 0, r.output);
  assert.match(r.output, /Skipping Working with AI: its site isn't created yet/);
  assert.ok(!r.buckets.includes(WORK.bucket));
  assert.ok(!r.output.includes(WORK.url));
  assert.equal(r.lookups, 0);
});

// AI Security: no site yet (AISEC_DIST_ID="", docs/launch-ai-security.md). "./deploy.sh ai-security"
// looks the id up by name; "all" skips it with a note and no lookup until the id is written. ("ai" alone
// is the AI Practitioner game.)
const AISEC = { bucket: `ai-security.${OLD}`, url: `https://ai-security.${OLD}` };

test('ai-security: AISEC_DIST_ID is still empty (launch step 1 writes it, and updates these tests)', () => {
  assert.match(readFileSync(DEPLOY, 'utf8'), /^AISEC_DIST_ID=""$/m);
});

test('ai-security: refuses, with the command that creates the site, while it has no distribution', { skip }, () => {
  const r = deploy('ai-security');
  assert.notEqual(r.status, 0);
  assert.match(r.output, /ai-security\.aws-study-flashcards-app\.com has no CloudFront distribution yet/);
  assert.match(r.output, /node scripts\/create-course-site\.mjs --from typescript --to ai-security --apply/);
  assert.equal(r.uploads, 0);
  assert.deepEqual(r.npm, []);
});

test('ai-security: once the site exists, tests, builds COURSE=ai-security and deploys on the old name', { skip }, () => {
  const r = deploy('ai-security', { setup: reactSite('EAISECFAKE12') });
  assert.equal(r.status, 0, r.output);
  assert.deepEqual(r.npm, ['test', 'run build']);
  assert.deepEqual(r.buckets, [AISEC.bucket]);
  assert.deepEqual(r.invalidations, [['EAISECFAKE12', '/*']]);
  assert.deepEqual(r.urls, [AISEC.url]);
});

test('all: skips AI Security with a note, no lookup and no summary line, while its id is empty', { skip }, () => {
  const r = deploy('all', { setup: reactSite('EAISECFAKE12') });
  assert.equal(r.status, 0, r.output);
  assert.match(r.output, /Skipping AI Security: its site isn't created yet/);
  assert.ok(!r.buckets.includes(AISEC.bucket));
  assert.ok(!r.output.includes(AISEC.url));
  assert.equal(r.lookups, 0);
});

// The sector editions, nonprofit (docs/launch-nonprofit-editions.md), finance
// (docs/launch-finance-editions.md), healthcare and government
// (docs/launch-healthcare-government-editions.md), corporate and tech
// (docs/launch-corporate-tech-editions.md), data (docs/launch-data-edition.md): no sites yet
// (WORKNP_DIST_ID="", AISECNP_DIST_ID="", WORKFIN_DIST_ID="", AISECFIN_DIST_ID="", AISECHC_DIST_ID="",
// AISECGOV_DIST_ID="", WORKCORP_DIST_ID="", WORKTECH_DIST_ID="", WORKDATA_DIST_ID=""). Each is looked
// up by name on its own; "all" skips each with a note and no lookup until its id is written.
const EDITIONS = [
  { target: 'work-nonprofit', course: 'working-with-ai-nonprofit', idVar: 'WORKNP_DIST_ID', name: 'Working with AI: Nonprofit and Development Edition', fake: 'EWORKNPFAKE1' },
  { target: 'ai-security-nonprofit', course: 'ai-security-nonprofit', idVar: 'AISECNP_DIST_ID', name: 'AI Security: Nonprofit Edition', fake: 'EAISECNPFAK1' },
  { target: 'work-finance', course: 'working-with-ai-finance', idVar: 'WORKFIN_DIST_ID', name: 'Working with AI: Finance Edition', fake: 'EWORKFINFAK1' },
  { target: 'ai-security-finance', course: 'ai-security-finance', idVar: 'AISECFIN_DIST_ID', name: 'AI Security: Finance Edition', fake: 'EAISECFINFA1' },
  { target: 'ai-security-healthcare', course: 'ai-security-healthcare', idVar: 'AISECHC_DIST_ID', name: 'AI Security: Healthcare Back Office Edition', fake: 'EAISECHCFAK1' },
  { target: 'ai-security-government', course: 'ai-security-government', idVar: 'AISECGOV_DIST_ID', name: 'AI Security: Government and Public Sector Edition', fake: 'EAISECGOVFA1' },
  { target: 'work-corporate', course: 'working-with-ai-corporate', idVar: 'WORKCORP_DIST_ID', name: 'Working with AI: Corporate Edition', fake: 'EWORKCORPFA1' },
  { target: 'work-tech', course: 'working-with-ai-tech', idVar: 'WORKTECH_DIST_ID', name: 'Working with AI: Tech Edition', fake: 'EWORKTECHFA1' },
  { target: 'work-data', course: 'working-with-ai-data', idVar: 'WORKDATA_DIST_ID', name: 'Working with AI: Data Edition', fake: 'EWORKDATAFA1' },
].map((e) => ({ ...e, bucket: `${e.target}.${OLD}`, url: `https://${e.target}.${OLD}` }));

for (const e of EDITIONS) {
  test(`${e.target}: ${e.idVar} is still empty (launch step 2 writes it, and updates these tests)`, () => {
    assert.match(readFileSync(DEPLOY, 'utf8'), new RegExp(`^${e.idVar}=""$`, 'm'));
  });

  test(`${e.target}: refuses, with the command that creates the site, while it has no distribution`, { skip }, () => {
    const r = deploy(e.target);
    assert.notEqual(r.status, 0);
    assert.ok(r.output.includes(`${e.target}.${OLD} has no CloudFront distribution yet`), r.output);
    assert.ok(r.output.includes(`node scripts/create-course-site.mjs --from typescript --to ${e.target} --apply`), r.output);
    assert.equal(r.uploads, 0);
    assert.deepEqual(r.npm, []);
  });

  test(`${e.target}: once the site exists, tests, builds COURSE=${e.course} and deploys on the old name`, { skip }, () => {
    const r = deploy(e.target, { setup: reactSite(e.fake) });
    assert.equal(r.status, 0, r.output);
    assert.deepEqual(r.npm, ['test', 'run build']);
    assert.deepEqual(r.buckets, [e.bucket]);
    assert.deepEqual(r.invalidations, [[e.fake, '/*']]);
    assert.deepEqual(r.urls, [e.url]);
  });
}

test('all: skips every sector edition with a note, no lookup and no summary line, while their ids are empty', { skip }, () => {
  const r = deploy('all', { setup: reactSite('EEDITIONFAK1') });
  assert.equal(r.status, 0, r.output);
  for (const e of EDITIONS) {
    assert.ok(r.output.includes(`Skipping ${e.name}: its site isn't created yet`), e.name);
    assert.ok(!r.buckets.includes(e.bucket));
    assert.ok(!r.output.includes(e.url));
  }
  assert.equal(r.lookups, 0);
});

test('all: every site once, the javascript. redirect never, and a summary on the new name', { skip }, () => {
  const r = deploy('all');
  assert.equal(r.status, 0, r.output);
  assert.match(r.output, /Deployment Complete!/);
  assert.match(r.output, /All sites deployed successfully/);
  assert.doesNotMatch(r.output, /NOT deployed/);
  assert.deepEqual(r.buckets.sort(), [...SITES, SPANISH, REACT, TECH, MAPS, ANALYTICS].map((s) => s.bucket).sort());
  const expected = [...SITES.flatMap((s) => [[s.oldDist, '/*'], [s.newDist, '/*']]), [SPANISH.oldDist, '/*'], [REACT.oldDist, '/*'], [TECH.oldDist, '/*'], [MAPS.oldDist, '/*'], [ANALYTICS.oldDist, '/*']];
  const byId = (a, b) => a[0].localeCompare(b[0]);
  assert.deepEqual([...r.invalidations].sort(byId), expected.sort(byId));
  assert.ok(!r.invalidations.some(([id]) => id === JAVASCRIPT_REDIRECT_DIST));
  const summary = r.output.slice(r.output.indexOf('Deployment Complete!')).match(/https:\/\/\S+/g);
  assert.deepEqual(summary.sort(), [...SITES, SPANISH, REACT, TECH, MAPS, ANALYTICS].map((s) => s.url).sort());
  assert.doesNotMatch(r.output, /\(skipped\)/);
  assert.equal(r.lookups, 0);
});

test('all: with no React id written and no site yet, React is skipped, said so, and listed as skipped', { skip }, () => {
  const r = deploy('all', { setup: noReactSite() });
  assert.equal(r.status, 0, r.output);
  assert.match(r.output, /All sites deployed successfully/);
  assert.match(r.output, /Skipping React for AWS: its site isn't created yet/);
  assert.ok(r.output.split('\n').some((l) => l.includes(REACT.url) && /\(skipped\)/.test(l)));
  assert.ok(!r.buckets.includes(REACT.bucket));
});

test('all: with no React id written, deploys React for AWS too once its site exists', { skip }, () => {
  const r = deploy('all', { setup: noReactSite(LOOKED_UP) });
  assert.equal(r.status, 0, r.output);
  assert.match(r.output, /All sites deployed successfully/);
  assert.ok(r.buckets.includes(REACT.bucket));
  assert.ok(r.invalidations.some(([id]) => id === LOOKED_UP));
  assert.doesNotMatch(r.output, /\(skipped\)/);
});

test('all: with no React id written, a failed React lookup skips React with a warning and fails nothing else', { skip }, () => {
  const r = deploy('all', { setup: noReactSite('fail') });
  assert.equal(r.status, 0, r.output);
  assert.match(r.output, /All sites deployed successfully/);
  assert.match(r.output, /Skipping React for AWS: could not look up its CloudFront distribution/);
  assert.ok(r.output.split('\n').some((l) => l.includes(REACT.url) && /\(skipped\)/.test(l)));
  assert.ok(!r.buckets.includes(REACT.bucket));
  assert.doesNotMatch(r.output, /NOT deployed/);
});

test('all: with no React id written, looks the React distribution up once', { skip }, () => {
  const r = deploy('all', { setup: noReactSite(LOOKED_UP) });
  assert.equal(r.status, 0, r.output);
  assert.equal(r.lookups, 1);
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
  assert.equal(r.invalidations.length, SITES.length * 2 + 5); // + Spanish, React, Tech Basics, GIS, Data Analytics (one each)
});

// Regression: the summary listed every address under "Deployment Complete!" even when sites had failed
test('all: the summary marks a failed site as not deployed, and the run exits non-zero', { skip }, () => {
  const cloud = site('cloud');
  const r = deploy('all', { fail: cloud.newDist });
  assert.notEqual(r.status, 0);
  assert.doesNotMatch(r.output, /Deployment Complete!/);
  const summary = r.output.slice(r.output.indexOf('Deployment finished with failures')).split('\n').filter((l) => l.includes('https://'));
  assert.equal(summary.length, SITES.length + 5); // + Spanish, React, Tech Basics, GIS, Data Analytics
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
