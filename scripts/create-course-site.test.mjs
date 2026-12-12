// Tests for create-course-site.mjs against a pretend AWS CLI (no account needed):
//   node --test scripts/create-course-site.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, chmodSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT = fileURLToPath(new URL('./create-course-site.mjs', import.meta.url));
const { buildBucketPolicy, deployVariable, errorCode, DEPLOY_VARS, HAS_OLD_NAME_SITE } = await import(SCRIPT);

// A pretend `aws`: answers from a JSON state file, logs every call, and
// remembers what was created so a second run can find it.
const FAKE_AWS = `#!/usr/bin/env node
const fs = require('fs');
const statePath = process.env.FAKE_AWS_STATE;
const state = JSON.parse(fs.readFileSync(statePath, 'utf8'));
const args = process.argv.slice(2).filter((a, i, all) => a !== '--output' && all[i - 1] !== '--output');
fs.appendFileSync(process.env.FAKE_AWS_LOG, JSON.stringify(args) + '\\n');
const arg = (n) => args[args.indexOf('--' + n) + 1];
const readFile = (v) => JSON.parse(fs.readFileSync(v.replace('file://', ''), 'utf8'));
const out = (o) => { process.stdout.write(JSON.stringify(o)); process.exit(0); };
// Errors as aws-cli 2 prints them: "An error occurred (<Code>) when calling the <Op> operation: ..."
const err = (code, m = code) => { process.stderr.write('\\nAn error occurred (' + code + ') when calling the ' + cmd + ' operation: ' + m + '\\n'); process.exit(254); };
const save = () => fs.writeFileSync(statePath, JSON.stringify(state));
const [svc, cmd] = args;
const key = svc + ' ' + cmd;
// state.failures: { '<cmd> <bucket>': '<Code>' } makes that call fail with that code
const injected = (state.failures || {})[cmd + ' ' + arg('bucket')];
if (injected) err(injected, 'injected failure');
switch (key) {
  case 'sts get-caller-identity': out({ Account: state.account, Arn: 'arn:aws:iam::' + state.account + ':user/aws-cli' });
  case 'cloudfront list-distributions': out({ DistributionList: { Items: state.distributions.map((d) => ({ Id: d.Id, DomainName: d.DomainName, Aliases: d.Config.Aliases })) } });
  case 'cloudfront get-distribution-config': { const d = state.distributions.find((x) => x.Id === arg('id')); out({ ETag: 'E1', DistributionConfig: d.Config }); }
  case 'cloudfront create-distribution': {
    const Config = readFile(arg('distribution-config'));
    const d = { Id: 'ENEW' + state.distributions.length, DomainName: 'dnew' + state.distributions.length + '.cloudfront.net', Config };
    state.distributions.push(d); save(); out({ Distribution: { Id: d.Id, DomainName: d.DomainName } });
  }
  case 'acm describe-certificate': out({ Certificate: state.certs.find((c) => c.CertificateArn === arg('certificate-arn')) });
  case 'acm list-certificates': out({ CertificateSummaryList: state.certs.map((c) => ({ CertificateArn: c.CertificateArn })) });
  case 's3api head-bucket': state.buckets[arg('bucket')] ? out({}) : err('404', 'Not Found');
  case 's3api create-bucket': state.buckets[arg('bucket')] = {}; save(); out({ Location: '/' + arg('bucket') });
  case 's3api get-public-access-block': { const b = state.buckets[arg('bucket')]; b.pab ? out({ PublicAccessBlockConfiguration: b.pab }) : err('NoSuchPublicAccessBlockConfiguration'); }
  case 's3api get-bucket-ownership-controls': { const b = state.buckets[arg('bucket')]; b.own ? out({ OwnershipControls: b.own }) : err('OwnershipControlsNotFoundError'); }
  case 's3api get-bucket-encryption': { const b = state.buckets[arg('bucket')]; b.enc ? out({ ServerSideEncryptionConfiguration: b.enc }) : err('ServerSideEncryptionConfigurationNotFoundError'); }
  case 's3api get-bucket-website': { const b = state.buckets[arg('bucket')]; b.web ? out(b.web) : err('NoSuchWebsiteConfiguration'); }
  case 's3api get-bucket-policy': { const b = state.buckets[arg('bucket')]; b.policy ? out({ Policy: b.policy }) : err('NoSuchBucketPolicy'); }
  case 's3api put-public-access-block': state.buckets[arg('bucket')].pab = readFile(arg('public-access-block-configuration')); save(); out({});
  case 's3api put-bucket-ownership-controls': state.buckets[arg('bucket')].own = readFile(arg('ownership-controls')); save(); out({});
  case 's3api put-bucket-encryption': state.buckets[arg('bucket')].enc = readFile(arg('server-side-encryption-configuration')); save(); out({});
  case 's3api put-bucket-website': state.buckets[arg('bucket')].web = readFile(arg('website-configuration')); save(); out({});
  case 's3api put-bucket-policy': state.buckets[arg('bucket')].policy = arg('policy'); save(); out({});
  case 'route53 list-hosted-zones': out({ HostedZones: state.zones });
  case 'route53 list-resource-record-sets': out({ ResourceRecordSets: state.records[arg('hosted-zone-id')] || [] });
  case 'route53 change-resource-record-sets': {
    const zone = arg('hosted-zone-id');
    for (const c of readFile(arg('change-batch')).Changes) {
      state.records[zone] = (state.records[zone] || []).filter((r) => !(r.Name === c.ResourceRecordSet.Name + '.' && r.Type === c.ResourceRecordSet.Type));
      state.records[zone].push({ ...c.ResourceRecordSet, Name: c.ResourceRecordSet.Name + '.' });
    }
    save(); out({ ChangeInfo: { Status: 'PENDING' } });
  }
  default: err('Unhandled', 'fake aws: unhandled ' + key);
}
`;

const OLD = 'aws-study-flashcards-app.com';
const NEW = 'levelupstudyhub.com';
const TS_OLD_DIST = 'E2HBJJFM265RJL'; // typescript.aws-study-flashcards-app.com
const TS_NEW_DIST = 'EYRAVLUIZ7XC4'; // typescript.levelupstudyhub.com, same bucket
const arnOf = (id) => `arn:aws:cloudfront::418272768335:distribution/${id}`;
const tsConfig = (alias = `typescript.${NEW}`, ref = 'ts-new') => ({
  CallerReference: ref,
  Aliases: { Quantity: 1, Items: [alias] },
  DefaultRootObject: 'index.html',
  Comment: 'typescript course site',
  Origins: { Quantity: 1, Items: [{ Id: `typescript.${OLD}.s3-website-us-east-1.amazonaws.com`, DomainName: `typescript.${OLD}.s3-website-us-east-1.amazonaws.com`, CustomOriginConfig: { OriginProtocolPolicy: 'http-only' } }] },
  DefaultCacheBehavior: { TargetOriginId: `typescript.${OLD}.s3-website-us-east-1.amazonaws.com`, ViewerProtocolPolicy: 'redirect-to-https', CachePolicyId: 'cp-1' },
  CacheBehaviors: { Quantity: 0 },
  CustomErrorResponses: { Quantity: 1, Items: [{ ErrorCode: 404, ResponsePagePath: '/index.html', ResponseCode: '200' }] },
  ViewerCertificate: { ACMCertificateArn: 'arn:cert-old', Certificate: 'arn:cert-old', CertificateSource: 'acm', SSLSupportMethod: 'sni-only', MinimumProtocolVersion: 'TLSv1.2_2021' },
  Logging: { Enabled: false, Bucket: '', Prefix: '' },
  Enabled: true,
});

// The TypeScript site as it is live: two distributions on one bucket, one per name
const baseState = (overrides = {}) => ({
  account: '418272768335',
  distributions: [
    { Id: TS_OLD_DIST, DomainName: 'dts-old.cloudfront.net', Config: tsConfig(`typescript.${OLD}`, 'ts-old') },
    { Id: TS_NEW_DIST, DomainName: 'dts-new.cloudfront.net', Config: tsConfig() },
  ],
  certs: [
    { CertificateArn: 'arn:cert-old', SubjectAlternativeNames: [`*.${OLD}`, OLD, `*.${NEW}`, NEW], Status: 'ISSUED' },
  ],
  buckets: {
    [`typescript.${OLD}`]: {
      pab: { BlockPublicAcls: false, IgnorePublicAcls: false, BlockPublicPolicy: false, RestrictPublicBuckets: false },
      own: { Rules: [{ ObjectOwnership: 'BucketOwnerEnforced' }] },
      web: { IndexDocument: { Suffix: 'index.html' }, ErrorDocument: { Key: 'index.html' } },
      policy: JSON.stringify({ Statement: [{ Effect: 'Allow', Principal: '*', Action: 's3:GetObject', Resource: `arn:aws:s3:::typescript.${OLD}/*` }] }),
    },
  },
  zones: [
    { Id: '/hostedzone/ZOLD', Name: `${OLD}.`, Config: { PrivateZone: false } },
    { Id: '/hostedzone/ZNEW', Name: `${NEW}.`, Config: { PrivateZone: false } },
  ],
  records: {
    ZOLD: [
      { Name: `typescript.${OLD}.`, Type: 'A', AliasTarget: { DNSName: 'dts-old.cloudfront.net', HostedZoneId: 'Z2FDTNDATAQYW2' } },
      { Name: `typescript.${OLD}.`, Type: 'AAAA', AliasTarget: { DNSName: 'dts-old.cloudfront.net', HostedZoneId: 'Z2FDTNDATAQYW2' } },
    ],
    ZNEW: [{ Name: `typescript.${NEW}.`, Type: 'A', AliasTarget: { DNSName: 'dts-new.cloudfront.net', HostedZoneId: 'Z2FDTNDATAQYW2' } }],
  },
  ...overrides,
});

// A private bucket read through CloudFront (origin access control): the TypeScript bucket's
// policy names both of its distributions
const oacStatement = (bucket, ids, extra = {}) => ({
  Sid: 'AllowCloudFrontServicePrincipal',
  Effect: 'Allow',
  Principal: { Service: 'cloudfront.amazonaws.com' },
  Action: 's3:GetObject',
  Resource: `arn:aws:s3:::${bucket}/*`,
  Condition: { StringEquals: { 'AWS:SourceArn': ids.length === 1 ? arnOf(ids[0]) : ids.map(arnOf) } },
  ...extra,
});
const privateState = (overrides = {}) => {
  const state = baseState(overrides);
  const src = state.buckets[`typescript.${OLD}`];
  delete src.web;
  src.pab = { BlockPublicAcls: true, IgnorePublicAcls: true, BlockPublicPolicy: true, RestrictPublicBuckets: true };
  src.policy = JSON.stringify({ Version: '2008-10-17', Id: 'PolicyForCloudFrontPrivateContent', Statement: [oacStatement(`typescript.${OLD}`, [TS_OLD_DIST, TS_NEW_DIST])] });
  return state;
};
// One of the five sites made on the old name first (tech.): its own bucket and one distribution
const TECH_OLD_DIST = 'E18BH31RFY2BTM';
const withOldNameSite = (state, sub = 'tech', id = TECH_OLD_DIST) => {
  const cfg = tsConfig(`${sub}.${OLD}`, `${sub}-old`);
  cfg.Origins.Items[0].Id = cfg.Origins.Items[0].DomainName = `${sub}.${OLD}.s3-website-us-east-1.amazonaws.com`;
  cfg.DefaultCacheBehavior.TargetOriginId = cfg.Origins.Items[0].Id;
  state.distributions.push({ Id: id, DomainName: `d${sub}-old.cloudfront.net`, Config: cfg });
  state.buckets[`${sub}.${OLD}`] = {
    pab: { BlockPublicAcls: true, IgnorePublicAcls: true, BlockPublicPolicy: true, RestrictPublicBuckets: true },
    own: { Rules: [{ ObjectOwnership: 'BucketOwnerEnforced' }] },
    policy: JSON.stringify({ Version: '2008-10-17', Statement: [
      oacStatement(`${sub}.${OLD}`, [id]),
      { Sid: 'OwnerList', Effect: 'Allow', Principal: { AWS: 'arn:aws:iam::418272768335:user/aws-cli' }, Action: 's3:ListBucket', Resource: `arn:aws:s3:::${sub}.${OLD}` },
    ] }),
  };
  state.records.ZOLD.push({ Name: `${sub}.${OLD}.`, Type: 'A', AliasTarget: { DNSName: `d${sub}-old.cloudfront.net`, HostedZoneId: 'Z2FDTNDATAQYW2' } });
  return state;
};

const setup = (state, to = 'spanish') => {
  const dir = mkdtempSync(join(tmpdir(), 'fake-aws-'));
  writeFileSync(join(dir, 'aws'), FAKE_AWS);
  chmodSync(join(dir, 'aws'), 0o755);
  writeFileSync(join(dir, 'state.json'), JSON.stringify(state));
  writeFileSync(join(dir, 'log'), '');
  const run = (...extra) => {
    try {
      const stdout = execFileSync('node', [SCRIPT, '--from', 'typescript', '--to', to, ...extra], {
        encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
        env: { ...process.env, PATH: `${dir}:${process.env.PATH}`, FAKE_AWS_STATE: join(dir, 'state.json'), FAKE_AWS_LOG: join(dir, 'log') },
      });
      return { code: 0, stdout };
    } catch (e) { return { code: e.status, stdout: String(e.stdout), stderr: String(e.stderr) }; }
  };
  const calls = () => readFileSync(join(dir, 'log'), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l));
  const state_ = () => JSON.parse(readFileSync(join(dir, 'state.json'), 'utf8'));
  return { run, calls, state: state_ };
};

const WRITES = /^(create-|put-|change-)/;
const createdOf = (s) => s.distributions.find((d) => d.Id.startsWith('ENEW'));
const policyOf = (s, bucket) => JSON.parse(s.buckets[bucket].policy);

test('without --apply it plans and changes nothing', () => {
  const t = setup(baseState());
  const r = t.run();
  assert.equal(r.code, 0, r.stderr);
  assert.match(r.stdout, /Plan only: \d+ change/);
  assert.match(r.stdout, /The new site will answer to spanish\.levelupstudyhub\.com\n/);
  assert.match(r.stdout, /\[plan\] bucket policy on spanish\.aws-study-flashcards-app\.com/);
  assert.match(r.stdout, /"Resource": "arn:aws:s3:::spanish\.aws-study-flashcards-app\.com\/\*"/); // the policy it would set
  assert.deepEqual(t.calls().filter(([, cmd]) => WRITES.test(cmd)), []);
});

test('by default it copies the levelupstudyhub.com site and answers to the new name only', () => {
  const t = setup(baseState());
  const r = t.run('--apply');
  assert.equal(r.code, 0, r.stderr);
  const s = t.state();
  // The source is the distribution of typescript.levelupstudyhub.com
  assert.ok(t.calls().some(([svc, cmd, , id]) => svc === 'cloudfront' && cmd === 'get-distribution-config' && id === TS_NEW_DIST));
  const bucket = s.buckets[`spanish.${OLD}`]; // bucket names keep the old root
  assert.deepEqual(bucket.web, { IndexDocument: { Suffix: 'index.html' }, ErrorDocument: { Key: 'index.html' } });
  assert.deepEqual(bucket.own, { Rules: [{ ObjectOwnership: 'BucketOwnerEnforced' }] });
  assert.match(bucket.policy, /arn:aws:s3:::spanish\.aws-study-flashcards-app\.com\/\*/);
  assert.doesNotMatch(bucket.policy, /typescript/);

  const created = createdOf(s);
  const c = created.Config;
  assert.deepEqual(c.Aliases, { Quantity: 1, Items: [`spanish.${NEW}`] });
  assert.equal(c.Origins.Items[0].DomainName, `spanish.${OLD}.s3-website-us-east-1.amazonaws.com`);
  assert.equal(c.DefaultCacheBehavior.TargetOriginId, c.Origins.Items[0].Id);
  assert.deepEqual(c.CustomErrorResponses, tsConfig().CustomErrorResponses);
  assert.equal(c.ViewerCertificate.ACMCertificateArn, 'arn:cert-old');
  assert.notEqual(c.CallerReference, 'ts-new');
  assert.equal(s.distributions.length, 3); // no old-name door

  const alias = (zone, name, type) => s.records[zone].find((x) => x.Name === name && x.Type === type);
  assert.equal(alias('ZNEW', `spanish.${NEW}.`, 'A').AliasTarget.DNSName, created.DomainName);
  assert.equal(alias('ZNEW', `spanish.${NEW}.`, 'AAAA'), undefined); // the source had no AAAA there
  assert.equal(alias('ZOLD', `spanish.${OLD}.`, 'A'), undefined);
  assert.match(r.stdout, new RegExp(`CloudFront id: ${created.Id}`));
});

test('the certificate check is for the new name only', () => {
  const t = setup(baseState({ certs: [{ CertificateArn: 'arn:cert-old', SubjectAlternativeNames: [`typescript.${OLD}`, `typescript.${NEW}`], Status: 'ISSUED' }] }));
  const r = t.run('--apply');
  assert.equal(r.code, 1);
  assert.match(r.stderr, /aws acm request-certificate --region us-east-1 --validation-method DNS --domain-name spanish\.levelupstudyhub\.com\n/);
  assert.deepEqual(t.calls().filter(([, cmd]) => WRITES.test(cmd)), []);
});

test('a certificate for levelupstudyhub.com alone is enough', () => {
  const t = setup(baseState({ certs: [
    { CertificateArn: 'arn:cert-old', SubjectAlternativeNames: [`typescript.${OLD}`, `typescript.${NEW}`] },
    { CertificateArn: 'arn:cert-new', SubjectAlternativeNames: [NEW, `*.${NEW}`] },
  ] }));
  assert.equal(t.run('--apply').code, 0);
  assert.equal(createdOf(t.state()).Config.ViewerCertificate.ACMCertificateArn, 'arn:cert-new');
});

// The sector editions' names (docs/launch-nonprofit-editions.md, docs/launch-finance-editions.md,
// docs/launch-healthcare-government-editions.md, docs/launch-corporate-tech-editions.md,
// docs/launch-data-edition.md)
for (const to of ['work-nonprofit', 'ai-security-nonprofit', 'work-finance', 'ai-security-finance', 'ai-security-healthcare', 'ai-security-government', 'work-corporate', 'work-tech', 'work-data']) test(`a longer hyphenated name (the sector edition ${to}.) gets its own bucket, distribution and record on levelupstudyhub.com`, () => {
  const t = setup(baseState(), to);
  const r = t.run('--apply');
  assert.equal(r.code, 0, r.stderr);
  const s = t.state();
  assert.ok(s.buckets[`${to}.${OLD}`]);
  assert.ok(`${to}.${OLD}`.length <= 63); // S3's limit on a bucket name
  assert.deepEqual(createdOf(s).Config.Aliases, { Quantity: 1, Items: [`${to}.${NEW}`] });
  assert.ok(s.records.ZNEW.some((x) => x.Name === `${to}.${NEW}.` && x.Type === 'A'));
  assert.ok(!s.records.ZOLD.some((x) => x.Name.startsWith(`${to}.`)));
});

test('running it again reuses what exists instead of creating a second distribution', () => {
  const t = setup(baseState());
  assert.equal(t.run('--apply').code, 0);
  const before = t.state();
  const firstRun = t.calls().length;
  const again = t.run('--apply');
  assert.equal(again.code, 0, again.stderr);
  assert.equal(t.state().distributions.length, before.distributions.length);
  assert.equal(t.state().buckets[`spanish.${OLD}`].policy, before.buckets[`spanish.${OLD}`].policy);
  assert.match(again.stdout, /already exists: keeping it/);
  assert.match(again.stdout, /already answers to/);
  assert.match(again.stdout, /policy already allows what ENEW\d+ needs: keeping it/);
  assert.ok(!t.calls().slice(firstRun).some(([, cmd]) => cmd === 'put-bucket-policy' || cmd === 'put-bucket-website'));
});

test('a fresh private bucket allows only the new distribution (TypeScript\'s two are not copied)', () => {
  const t = setup(privateState(), 'work');
  assert.equal(t.run('--apply').code, 0);
  const s = t.state();
  const created = createdOf(s);
  const policy = policyOf(s, `work.${OLD}`);
  assert.equal(policy.Version, '2008-10-17');
  assert.equal(policy.Statement.length, 1);
  assert.deepEqual(policy.Statement[0].Principal, { Service: 'cloudfront.amazonaws.com' });
  assert.equal(policy.Statement[0].Resource, `arn:aws:s3:::work.${OLD}/*`);
  assert.deepEqual(policy.Statement[0].Condition.StringEquals['AWS:SourceArn'], [arnOf(created.Id)]);
  assert.doesNotMatch(s.buckets[`work.${OLD}`].policy, new RegExp(`${TS_OLD_DIST}|${TS_NEW_DIST}|typescript`));
  assert.deepEqual(s.buckets[`work.${OLD}`].pab, s.buckets[`typescript.${OLD}`].pab);
});

test('a source policy with one statement per distribution becomes one statement for the new one', () => {
  const state = privateState();
  state.buckets[`typescript.${OLD}`].policy = JSON.stringify({ Statement: [
    oacStatement(`typescript.${OLD}`, [TS_OLD_DIST], { Sid: 'Old' }),
    oacStatement(`typescript.${OLD}`, [TS_NEW_DIST], { Sid: 'New' }),
  ] });
  const t = setup(state, 'work');
  assert.equal(t.run('--apply').code, 0);
  const s = t.state();
  const policy = policyOf(s, `work.${OLD}`);
  assert.equal(policy.Statement.length, 1);
  assert.equal(policy.Statement[0].Condition.StringEquals['AWS:SourceArn'], arnOf(createdOf(s).Id));
});

test('an existing bucket (an old-name site) keeps its old distribution\'s access and gains the new one', () => {
  const t = setup(withOldNameSite(privateState()), 'tech');
  const before = t.state().buckets[`tech.${OLD}`];
  const r = t.run('--apply');
  assert.equal(r.code, 0, r.stderr);
  const s = t.state();
  const created = createdOf(s);
  assert.deepEqual(created.Config.Aliases, { Quantity: 1, Items: [`tech.${NEW}`] });
  assert.equal(created.Config.Origins.Items[0].DomainName, `tech.${OLD}.s3-website-us-east-1.amazonaws.com`);
  assert.ok(s.distributions.some((d) => d.Id === TECH_OLD_DIST)); // the old door stays

  const policy = policyOf(s, `tech.${OLD}`);
  const old = JSON.parse(before.policy);
  assert.equal(policy.Version, old.Version);
  assert.equal(policy.Statement.length, 2); // nothing removed, the CloudFront statement grew
  assert.deepEqual(policy.Statement[0].Condition.StringEquals['AWS:SourceArn'], [arnOf(TECH_OLD_DIST), arnOf(created.Id)]);
  assert.deepEqual(policy.Statement[1], old.Statement[1]);
  assert.doesNotMatch(s.buckets[`tech.${OLD}`].policy, new RegExp(`${TS_OLD_DIST}|${TS_NEW_DIST}|typescript`));
  // Its live settings are left alone
  assert.deepEqual(s.buckets[`tech.${OLD}`].pab, before.pab);
  assert.equal(s.buckets[`tech.${OLD}`].web, undefined);
  assert.ok(!t.calls().some(([, cmd]) => cmd === 'put-public-access-block' || cmd === 'put-bucket-ownership-controls'));
  assert.match(r.stdout, /add ENEW\d+ to the bucket policy on tech\.aws-study-flashcards-app\.com \(everything it allows now stays\)/);
  assert.match(r.stdout, new RegExp(`old-name distribution ${TECH_OLD_DIST} \\(tech\\.aws-study-flashcards-app\\.com\\) stays`));
});

test('an existing bucket whose policy has no CloudFront statement gets one appended', () => {
  const state = withOldNameSite(privateState(), 'maps', 'E3U7R8K1R56MNC');
  state.buckets[`maps.${OLD}`].policy = JSON.stringify({ Statement: [
    { Sid: 'AllowCloudFrontServicePrincipal', Effect: 'Allow', Principal: { AWS: 'arn:aws:iam::418272768335:user/aws-cli' }, Action: 's3:GetObject', Resource: `arn:aws:s3:::maps.${OLD}/*` },
  ] });
  const t = setup(state, 'maps');
  assert.equal(t.run('--apply').code, 0);
  const s = t.state();
  const policy = policyOf(s, `maps.${OLD}`);
  assert.equal(policy.Statement.length, 2);
  assert.deepEqual(policy.Statement[0], JSON.parse(state.buckets[`maps.${OLD}`].policy).Statement[0]);
  assert.equal(policy.Statement[1].Sid, 'AllowCloudFrontServicePrincipal2'); // Sids stay unique
  assert.deepEqual(policy.Statement[1].Condition.StringEquals['AWS:SourceArn'], [arnOf(createdOf(s).Id)]);
});

test('a public-read policy is copied with the bucket renamed, and not added twice to a bucket that has it', () => {
  const fresh = setup(baseState(), 'work');
  assert.equal(fresh.run('--apply').code, 0);
  assert.deepEqual(policyOf(fresh.state(), `work.${OLD}`), { Statement: [{ Effect: 'Allow', Principal: '*', Action: 's3:GetObject', Resource: `arn:aws:s3:::work.${OLD}/*` }] });

  const state = baseState();
  state.buckets[`react.${OLD}`] = { policy: JSON.stringify({ Version: '2012-10-17', Statement: [{ Sid: 'PublicRead', Effect: 'Allow', Principal: '*', Action: ['s3:GetObject'], Resource: [`arn:aws:s3:::react.${OLD}/*`] }] }) };
  const t = setup(state, 'react');
  const r = t.run('--apply');
  assert.equal(r.code, 0, r.stderr);
  assert.equal(t.state().buckets[`react.${OLD}`].policy, state.buckets[`react.${OLD}`].policy);
  assert.ok(!t.calls().some(([, cmd]) => cmd === 'put-bucket-policy'));
});

test('--old-name keeps the previous behaviour: copy the old-name site under every name it answers to', () => {
  const state = baseState();
  state.distributions[0].Config.Aliases = { Quantity: 2, Items: [`typescript.${OLD}`, `typescript.${NEW}`] };
  state.distributions.splice(1, 1); // one distribution with both names, as the games have
  const t = setup(state);
  const r = t.run('--apply', '--old-name');
  assert.equal(r.code, 0, r.stderr);
  const s = t.state();
  const created = createdOf(s);
  assert.ok(t.calls().some(([svc, cmd, , id]) => svc === 'cloudfront' && cmd === 'get-distribution-config' && id === TS_OLD_DIST));
  assert.deepEqual(created.Config.Aliases, { Quantity: 2, Items: [`spanish.${OLD}`, `spanish.${NEW}`] });
  const alias = (zone, name, type) => s.records[zone].find((x) => x.Name === name && x.Type === type);
  assert.equal(alias('ZOLD', `spanish.${OLD}.`, 'A').AliasTarget.DNSName, created.DomainName);
  assert.equal(alias('ZOLD', `spanish.${OLD}.`, 'AAAA').AliasTarget.DNSName, created.DomainName);
  assert.equal(alias('ZNEW', `spanish.${NEW}.`, 'A').AliasTarget.DNSName, created.DomainName);
  assert.match(r.stdout, new RegExp(`SPANISH_DIST_ID="${created.Id}"`));
});

test('it prints the deploy.sh variable: <X>_NEW_DIST_ID for a site with an old-name door, <X>_DIST_ID otherwise', () => {
  const tech = setup(withOldNameSite(privateState()), 'tech');
  const r1 = tech.run('--apply');
  assert.equal(r1.code, 0, r1.stderr);
  assert.match(r1.stdout, new RegExp(`write it in deploy\\.sh as TECH_NEW_DIST_ID="${createdOf(tech.state()).Id}", then \\./deploy\\.sh tech`));

  const work = setup(privateState(), 'work');
  const r2 = work.run('--apply');
  assert.equal(r2.code, 0, r2.stderr);
  assert.match(r2.stdout, new RegExp(`write it in deploy\\.sh as WORK_DIST_ID="${createdOf(work.state()).Id}", then \\./deploy\\.sh work`));
  assert.doesNotMatch(r2.stdout, /old-name distribution/);

  const other = setup(baseState(), 'chess');
  const r3 = other.run('--apply');
  assert.equal(r3.code, 0, r3.stderr);
  assert.match(r3.stdout, /a <NAME>_DIST_ID variable and the matching deploy_ function/);
});

test('every course site deploy.sh knows has its variable there', () => {
  const deploy = readFileSync(fileURLToPath(new URL('../deploy.sh', import.meta.url)), 'utf8');
  for (const [sub, x] of Object.entries(DEPLOY_VARS)) {
    assert.match(deploy, new RegExp(`^${deployVariable(sub)}=`, 'm'), sub);
    assert.match(deploy, new RegExp(`^${x}_DIST_ID=`, 'm'), sub);
    assert.equal(deployVariable(sub), HAS_OLD_NAME_SITE.has(sub) ? `${x}_NEW_DIST_ID` : `${x}_DIST_ID`);
    assert.equal(deployVariable(sub, { oldName: true }), `${x}_DIST_ID`);
  }
  assert.equal(deployVariable('chess'), null);
});

// A read that fails for another reason than "there is none" must never be taken as "none":
// that would create the bucket again, copy settings over a live bucket's and replace its policy
// (dropping the old-name distribution's access). The script stops before writing anything.
for (const [what, failures, code] of [
  ['get-bucket-policy answers AccessDenied on the live bucket', { [`get-bucket-policy tech.${OLD}`]: 'AccessDenied' }, 'AccessDenied'],
  ['head-bucket answers 403 on the live bucket', { [`head-bucket tech.${OLD}`]: '403' }, '403'],
  ['head-bucket is throttled', { [`head-bucket tech.${OLD}`]: 'SlowDown' }, 'SlowDown'],
  ['a live bucket setting cannot be read', { [`get-public-access-block tech.${OLD}`]: 'AccessDenied' }, 'AccessDenied'],
  ['the source bucket policy cannot be read', { [`get-bucket-policy typescript.${OLD}`]: 'AccessDenied' }, 'AccessDenied'],
]) test(`it stops without changing the bucket when ${what}`, () => {
  const state = withOldNameSite(privateState());
  state.failures = failures;
  const t = setup(state, 'tech');
  const before = t.state().buckets[`tech.${OLD}`];
  for (const mode of [[], ['--apply']]) {
    const r = t.run(...mode);
    assert.notEqual(r.code, 0, r.stdout);
    assert.match(r.stderr, new RegExp(`\\(${code}\\)`));
    assert.ok(!t.calls().some(([svc, cmd]) => svc === 's3api' && WRITES.test(cmd)), JSON.stringify(t.calls().filter(([, cmd]) => WRITES.test(cmd))));
    assert.deepEqual(t.state().buckets[`tech.${OLD}`], before);
  }
});

test('errorCode reads the code out of an AWS CLI error', () => {
  assert.equal(errorCode('\nAn error occurred (NoSuchBucketPolicy) when calling the GetBucketPolicy operation: The bucket policy does not exist'), 'NoSuchBucketPolicy');
  assert.equal(errorCode('An error occurred (404) when calling the HeadBucket operation: Not Found'), '404');
  assert.equal(errorCode('Could not connect to the endpoint URL'), null);
});

test('buildBucketPolicy never shrinks a policy and leaves one that already allows the distribution alone', () => {
  const bucket = `tech.${OLD}`;
  const source = JSON.stringify({ Statement: [oacStatement(`typescript.${OLD}`, [TS_OLD_DIST, TS_NEW_DIST])] });
  const target = JSON.stringify({ Statement: [oacStatement(bucket, [TECH_OLD_DIST, 'EOTHER'])] });
  const once = buildBucketPolicy({ source, target, sourceBucket: `typescript.${OLD}`, bucket, newDistArn: arnOf('ENEWX') });
  assert.deepEqual(JSON.parse(once).Statement[0].Condition.StringEquals['AWS:SourceArn'], [arnOf(TECH_OLD_DIST), arnOf('EOTHER'), arnOf('ENEWX')]);
  assert.equal(buildBucketPolicy({ source, target: once, sourceBucket: `typescript.${OLD}`, bucket, newDistArn: arnOf('ENEWX') }), null);
  assert.equal(buildBucketPolicy({ source: null, target, sourceBucket: `typescript.${OLD}`, bucket, newDistArn: arnOf('ENEWX') }), null);
});

test('importing the script runs nothing', async () => {
  const mod = await import(SCRIPT);
  assert.equal(typeof mod.buildBucketPolicy, 'function');
});

test('it refuses other AWS accounts', () => {
  const t = setup(baseState({ account: '111122223333' }));
  const r = t.run();
  assert.equal(r.code, 1);
  assert.match(r.stderr, /not 418272768335/);
});

test('a name whose DNS is not in Route 53 is reported, not guessed', () => {
  const t = setup(baseState({ zones: [{ Id: '/hostedzone/ZOLD', Name: `${OLD}.`, Config: { PrivateZone: false } }] }));
  const r = t.run('--apply');
  assert.equal(r.code, 0, r.stderr);
  assert.match(r.stdout, /No Route 53 record to copy for spanish\.levelupstudyhub\.com\. Point it at dnew\d+\.cloudfront\.net/);
});

test('bad arguments print the usage', () => {
  let status;
  let stderr;
  try { execFileSync('node', [SCRIPT, '--from', 'typescript'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) { status = e.status; stderr = String(e.stderr); }
  assert.equal(status, 64);
  assert.match(stderr, /Usage: node scripts\/create-course-site\.mjs --from/);
  assert.match(stderr, /--old-name/);
});
