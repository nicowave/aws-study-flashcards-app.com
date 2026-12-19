#!/usr/bin/env node
// Creates the hosting for a course site on levelupstudyhub.com by copying a site
// that already works there: its CloudFront distribution (certificate, cache
// policy, error pages, logging), its S3 bucket settings and its Route 53 records.
//
//   node scripts/create-course-site.mjs --from typescript --to work          # plan only, changes nothing
//   node scripts/create-course-site.mjs --from typescript --to work --apply  # create it
//
// Every new course site lives on levelupstudyhub.com only (owner, 2026-12-12):
// the source is the distribution that answers to <from>.levelupstudyhub.com,
// and the new one answers to <to>.levelupstudyhub.com and nothing else.
//
// The bucket keeps its old-style name (<to>.aws-study-flashcards-app.com,
// derived from the source's bucket): bucket names are internal and deploy.sh
// already uses them. A bucket that exists is reused. That is the case for the
// five sites made on the old name first (spanish, react, maps, tech,
// analytics): their old-name distribution keeps reading the bucket (its bucket
// policy is only ever added to, never replaced), the new distribution is
// added next to it, and deploys invalidate both.
//
//   --old-name   the previous behaviour: copy the distribution that answers to
//                <from>.aws-study-flashcards-app.com, under every name it
//                answers to, renamed to <to>. Kept so nothing is lost; new
//                sites don't need it.
//
// Why copy instead of a template: the course sites were set up by hand, so the
// live TypeScript site is the only exact record of how they are configured.
// Copying it gives the new site the same behaviour without guessing.
//
// Safe to run again: an existing bucket, distribution or DNS record is reused,
// an existing bucket's settings are never overwritten, and its policy only
// gains what the new distribution needs. A read that fails for any reason
// other than "there is none" (AccessDenied, a 403 from head-bucket, throttling,
// the network) stops the script before it changes anything after it.
// Uses the AWS CLI with your default profile (CLAUDE.md: never the nico-aws one).
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OLD_ROOT = 'aws-study-flashcards-app.com';
const NEW_ROOT = 'levelupstudyhub.com';
const ACCOUNT = '418272768335';
const CLOUDFRONT_ZONE = 'Z2FDTNDATAQYW2'; // the fixed hosted zone id of every CloudFront domain

// deploy.sh's variable for each course site's CloudFront id (<X>_DIST_ID).
export const DEPLOY_VARS = {
  spanish: 'SPANISH',
  react: 'REACT',
  maps: 'MAPS',
  tech: 'TECH',
  analytics: 'ANALYTICS',
  work: 'WORK',
  'ai-security': 'AISEC',
  'work-nonprofit': 'WORKNP',
  'ai-security-nonprofit': 'AISECNP',
  'work-finance': 'WORKFIN',
  'ai-security-finance': 'AISECFIN',
  'ai-security-healthcare': 'AISECHC',
  'ai-security-government': 'AISECGOV',
  'work-corporate': 'WORKCORP',
  'work-tech': 'WORKTECH',
  'work-data': 'WORKDATA',
  portuguese: 'PORTUGUESE',
};
// Sites that already have an old-name distribution (in <X>_DIST_ID): their
// levelupstudyhub.com one goes in <X>_NEW_DIST_ID.
export const HAS_OLD_NAME_SITE = new Set(['spanish', 'react', 'maps', 'tech', 'analytics']);

// The deploy.sh variable to write the new CloudFront id in, or null for a site deploy.sh doesn't know.
export const deployVariable = (to, { oldName = false } = {}) => {
  const x = DEPLOY_VARS[to];
  if (!x) return null;
  return !oldName && HAS_OLD_NAME_SITE.has(to) ? `${x}_NEW_DIST_ID` : `${x}_DIST_ID`;
};

// ---------- the bucket policy (pure) ----------
const DIST_ARN = /^arn:aws:cloudfront::[^:]*:distribution\/[^/*]+$/;
const isDistArn = (v) => typeof v === 'string' && DIST_ARN.test(v);
const asList = (v) => (v === undefined ? [] : Array.isArray(v) ? v : [v]);
const clone = (v) => JSON.parse(JSON.stringify(v));
const renameDeep = (v, from, to) => JSON.parse(JSON.stringify(v).split(from).join(to));

// Every condition entry (operator, key) whose values are CloudFront distribution ARNs
const distRefs = (st) => {
  const refs = [];
  for (const [op, block] of Object.entries(st.Condition || {})) {
    for (const [key, value] of Object.entries(block || {})) {
      if (asList(value).length && asList(value).every(isDistArn)) refs.push([op, key]);
    }
  }
  return refs;
};

// A statement's meaning without its Sid and without which distributions it names,
// so two statements that grant the same thing to different distributions compare equal.
const sortedDeep = (v) => {
  if (Array.isArray(v)) {
    const items = v.map(sortedDeep);
    return items.every((x) => typeof x === 'string') ? [...items].sort() : items;
  }
  if (v && typeof v === 'object') return Object.fromEntries(Object.keys(v).sort().map((k) => [k, sortedDeep(v[k])]));
  return v;
};
const LISTS = ['Action', 'NotAction', 'Resource', 'NotResource'];
const shapeOf = (st) => {
  const s = clone(st);
  delete s.Sid;
  for (const k of LISTS) if (k in s) s[k] = asList(s[k]);
  for (const [op, key] of distRefs(s)) s.Condition[op][key] = '<distributions>';
  return JSON.stringify(sortedDeep(s));
};

/**
 * The bucket policy the new site's bucket should have, or null when nothing needs to change.
 *
 * - `source`: the source bucket's policy text (or null); its statements are the pattern.
 * - `target`: the target bucket's current policy text (or null for a bucket with none, e.g. a new one).
 * - A statement that names CloudFront distributions (AWS:SourceArn) is copied for the new
 *   distribution only: the source site's own distributions are never copied.
 * - With a target policy, every statement and every ARN in it is kept: the new distribution is
 *   added to the statement that already grants the same access (its list grows), else the
 *   statement is appended. Statements without a distribution (public read) are added only when
 *   the target doesn't already have them. The result never has fewer statements or ARNs.
 */
export const buildBucketPolicy = ({ source, target, sourceBucket, bucket, newDistArn }) => {
  const src = source ? JSON.parse(source) : null;
  if (!src) return null; // nothing to copy: leave the target as it is
  const templates = [];
  for (const st of asList(src.Statement)) {
    const t = renameDeep(st, sourceBucket, bucket);
    for (const [op, key] of distRefs(t)) {
      t.Condition[op][key] = Array.isArray(t.Condition[op][key]) ? [newDistArn] : newDistArn;
    }
    if (!templates.some((x) => shapeOf(x) === shapeOf(t))) templates.push(t);
  }

  if (!target) {
    const { Statement, ...rest } = renameDeep(src, sourceBucket, bucket);
    return JSON.stringify({ ...rest, Statement: templates });
  }

  const policy = JSON.parse(target);
  const statements = asList(policy.Statement).map(clone);
  let changed = false;
  const sids = () => new Set(statements.map((s) => s.Sid).filter(Boolean));
  for (const t of templates) {
    const match = statements.find((s) => shapeOf(s) === shapeOf(t));
    const refs = distRefs(t);
    if (match && !refs.length) continue; // already granted (e.g. public read)
    if (match) {
      for (const [op, key] of distRefs(match)) {
        const list = asList(match.Condition[op][key]);
        if (list.includes(newDistArn)) continue;
        match.Condition[op][key] = [...list, newDistArn];
        changed = true;
      }
      continue;
    }
    const add = clone(t);
    if (add.Sid && sids().has(add.Sid)) {
      let n = 2;
      while (sids().has(`${t.Sid}${n}`)) n += 1;
      add.Sid = `${t.Sid}${n}`;
    }
    statements.push(add);
    changed = true;
  }
  if (!changed) return null;
  return JSON.stringify({ ...policy, Statement: statements });
};

// The error code in an AWS CLI error ("An error occurred (NoSuchBucketPolicy) when calling ..."), or null
export const errorCode = (stderr) => (String(stderr).match(/An error occurred \(([^)]+)\)/) || [])[1] || null;

// What each read answers when there is nothing there (the only errors that mean "none")
export const ABSENT = {
  'head-bucket': ['404', 'NotFound', 'NoSuchBucket'],
  'get-bucket-policy': ['NoSuchBucketPolicy'],
  'get-public-access-block': ['NoSuchPublicAccessBlockConfiguration'],
  'get-bucket-ownership-controls': ['OwnershipControlsNotFoundError'],
  'get-bucket-encryption': ['ServerSideEncryptionConfigurationNotFoundError'],
  'get-bucket-website': ['NoSuchWebsiteConfiguration'],
};

// ---------- the script ----------
const main = () => {
  const argv = process.argv.slice(2);
  const opt = (name) => { const i = argv.indexOf(`--${name}`); return i >= 0 ? argv[i + 1] : undefined; };
  const FROM = opt('from');
  const TO = opt('to');
  const APPLY = argv.includes('--apply');
  const OLD_NAME = argv.includes('--old-name');
  const SUB = /^[a-z0-9-]+$/;
  if (!SUB.test(FROM || '') || !SUB.test(TO || '') || FROM === TO) {
    console.error('Usage: node scripts/create-course-site.mjs --from <existing subdomain> --to <new subdomain> [--apply] [--old-name]');
    console.error(`  Creates <to>.${NEW_ROOT} as a copy of <from>.${NEW_ROOT} (plan only without --apply).`);
    console.error(`  --old-name: copy <from>.${OLD_ROOT} under every name it answers to instead (the previous behaviour).`);
    console.error('Example: node scripts/create-course-site.mjs --from typescript --to work');
    process.exit(64);
  }
  const ROOT = OLD_NAME ? OLD_ROOT : NEW_ROOT;

  // ---------- the AWS CLI ----------
  const work = mkdtempSync(join(tmpdir(), 'course-site-'));
  // `absent`: the error codes that mean "there is none" (a bucket that doesn't exist, a bucket with no
  // policy). Only those return null; any other error (AccessDenied, throttling, the network) stops the
  // script, because reading "none" by mistake would make it create or overwrite settings on a live bucket.
  const aws = (args, { absent = [] } = {}) => {
    try {
      const out = execFileSync('aws', [...args, '--output', 'json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
      return out.trim() ? JSON.parse(out) : {};
    } catch (e) {
      const msg = String(e.stderr || e.message).trim();
      const code = errorCode(msg);
      if (code && absent.includes(code)) return null;
      fail(`aws ${args.slice(0, 2).join(' ')} failed: ${msg}`);
    }
  };
  const file = (name, data) => { const p = join(work, name); writeFileSync(p, JSON.stringify(data, null, 2)); return `file://${p}`; };

  const planned = [];
  // A change: printed in a plan, run with --apply
  const change = (what, args) => {
    planned.push(what);
    if (!APPLY) { console.log(`  [plan] ${what}`); return null; }
    console.log(`  ✓ ${what}`);
    return aws(args);
  };

  const step = (s) => console.log(`\n▸ ${s}`);
  const fail = (msg) => { console.error(`\n✗ ${msg}`); process.exit(1); };
  const rename = (s) => s.split(`${FROM}.`).join(`${TO}.`);

  // ---------- 1. who am I ----------
  step('AWS account');
  const me = aws(['sts', 'get-caller-identity']);
  if (me.Account !== ACCOUNT) fail(`These credentials are for account ${me.Account}, not ${ACCOUNT}. Use the default profile.`);
  console.log(`  ${me.Arn}`);

  // ---------- 2. the site to copy ----------
  step(`The site to copy: ${FROM}.${ROOT}`);
  const distributions = aws(['cloudfront', 'list-distributions']).DistributionList?.Items || [];
  const hasAlias = (d, name) => (d.Aliases?.Items || []).includes(name);
  const source = distributions.find((d) => hasAlias(d, `${FROM}.${ROOT}`));
  if (!source) fail(`No CloudFront distribution answers to ${FROM}.${ROOT}.`);
  const { DistributionConfig: sourceConfig } = aws(['cloudfront', 'get-distribution-config', '--id', source.Id]);
  const sourceNames = sourceConfig.Aliases?.Items || [];
  // levelupstudyhub.com only by default; with --old-name every name the source answers to
  const names = OLD_NAME ? sourceNames.filter((n) => n.startsWith(`${FROM}.`)).map(rename) : [`${TO}.${NEW_ROOT}`];
  console.log(`  ${source.Id} answers to ${sourceNames.join(', ')}`);
  console.log(`  The new site will answer to ${names.join(', ')}`);

  // ---------- 3. a certificate for the new names ----------
  step('Certificate (us-east-1, for CloudFront)');
  const covers = (sans, name) => sans.some((san) => san === name || (san.startsWith('*.') && name.split('.').slice(1).join('.') === san.slice(2)));
  const describeCert = (arn) => aws(['acm', 'describe-certificate', '--region', 'us-east-1', '--certificate-arn', arn]).Certificate;
  let certArn = sourceConfig.ViewerCertificate?.ACMCertificateArn;
  let cert = certArn ? describeCert(certArn) : null;
  if (!cert || !names.every((n) => covers(cert.SubjectAlternativeNames || [], n))) {
    const issued = aws(['acm', 'list-certificates', '--region', 'us-east-1', '--certificate-statuses', 'ISSUED']).CertificateSummaryList || [];
    cert = issued.map((c) => describeCert(c.CertificateArn)).find((c) => names.every((n) => covers(c.SubjectAlternativeNames || [], n)));
    if (!cert) {
      const [first, ...rest] = names;
      fail(`No issued certificate covers ${names.join(' and ')}. Request one, add its DNS validation records, wait until it is ISSUED, then run this again:\n\n` +
        `  aws acm request-certificate --region us-east-1 --validation-method DNS --domain-name ${first}` +
        (rest.length ? ` --subject-alternative-names ${rest.join(' ')}` : ''));
    }
    certArn = cert.CertificateArn;
  }
  console.log(`  ${certArn} covers ${names.join(', ')}`);

  // ---------- 4. the bucket ----------
  step('S3 bucket');
  const bucketOf = (domain) => (domain.match(/^(.+?)\.s3([.-]website)?[.-]/) || [])[1];
  const s3Origins = (sourceConfig.Origins?.Items || []).filter((o) => bucketOf(o.DomainName));
  if (s3Origins.length !== 1) fail(`Expected one S3 origin on ${source.Id}, found ${s3Origins.length}. Copy this site by hand.`);
  const sourceBucket = bucketOf(s3Origins[0].DomainName);
  // Bucket names keep the old root (internal; deploy.sh uses them)
  const bucket = sourceBucket.startsWith(`${FROM}.`) ? rename(sourceBucket) : `${TO}.${OLD_ROOT}`;
  console.log(`  copy the settings of ${sourceBucket} to ${bucket}`);

  // Only a 404 means "no such bucket": a 403 (no s3:ListBucket) or a network error stops the script,
  // since create-bucket in us-east-1 answers 200 for a bucket you already own and the settings below
  // would then be written over a live site's.
  const bucketExists = aws(['s3api', 'head-bucket', '--bucket', bucket], { absent: ABSENT['head-bucket'] }) !== null;
  if (bucketExists) console.log(`  ${bucket} already exists: keeping it and the settings it has`);
  else change(`create bucket ${bucket}`, ['s3api', 'create-bucket', '--bucket', bucket, '--region', 'us-east-1']);

  // Each setting is copied only when the source bucket has it, and never over one the target already has
  // (an existing bucket may be serving a live site)
  const copySetting = (getArgs, putArgs, pick, label) => {
    const absent = ABSENT[getArgs[0]];
    const got = aws(['s3api', ...getArgs, '--bucket', sourceBucket], { absent });
    if (!got) return;
    if (bucketExists && aws(['s3api', ...getArgs, '--bucket', bucket], { absent })) {
      console.log(`  ${bucket} has its own ${label.replace(/ \(as the source\)$/, '')}: keeping it`);
      return;
    }
    change(`${label} on ${bucket}`, ['s3api', ...putArgs, '--bucket', bucket, ...pick(got)]);
  };
  copySetting(['get-public-access-block'], ['put-public-access-block'],
    (g) => ['--public-access-block-configuration', file('public-access.json', g.PublicAccessBlockConfiguration)], 'block public access (as the source)');
  copySetting(['get-bucket-ownership-controls'], ['put-bucket-ownership-controls'],
    (g) => ['--ownership-controls', file('ownership.json', g.OwnershipControls)], 'object ownership (as the source)');
  copySetting(['get-bucket-encryption'], ['put-bucket-encryption'],
    (g) => ['--server-side-encryption-configuration', file('encryption.json', g.ServerSideEncryptionConfiguration)], 'default encryption (as the source)');
  copySetting(['get-bucket-website'], ['put-bucket-website'],
    (g) => ['--website-configuration', file('website.json', { IndexDocument: g.IndexDocument, ErrorDocument: g.ErrorDocument, RoutingRules: g.RoutingRules })], 'static website hosting (as the source)');

  // ---------- 5. the distribution ----------
  step('CloudFront distribution');
  const existing = distributions.find((d) => names.some((n) => hasAlias(d, n)));
  let distId;
  let distDomain;
  if (existing) {
    distId = existing.Id;
    distDomain = existing.DomainName;
    console.log(`  ${distId} already answers to ${(existing.Aliases?.Items || []).join(', ')}: keeping it`);
  } else {
    const config = clone(sourceConfig);
    config.CallerReference = `${TO}-site-${Date.now()}`;
    config.Aliases = { Quantity: names.length, Items: names };
    config.Comment = rename(config.Comment || '') || names[0];
    const originIds = {};
    for (const o of config.Origins.Items) {
      if (!bucketOf(o.DomainName)) continue;
      const newId = o.Id.split(sourceBucket).join(bucket);
      originIds[o.Id] = newId;
      o.Id = newId;
      o.DomainName = o.DomainName.split(sourceBucket).join(bucket);
    }
    const retarget = (b) => { if (b && originIds[b.TargetOriginId]) b.TargetOriginId = originIds[b.TargetOriginId]; };
    retarget(config.DefaultCacheBehavior);
    (config.CacheBehaviors?.Items || []).forEach(retarget);
    if (config.Logging?.Enabled && config.Logging.Prefix) config.Logging.Prefix = rename(config.Logging.Prefix);
    config.ViewerCertificate = { ...config.ViewerCertificate, ACMCertificateArn: certArn, Certificate: certArn, CertificateSource: 'acm', CloudFrontDefaultCertificate: false };
    const created = change(`create a distribution for ${names.join(', ')} (copy of ${source.Id})`,
      ['cloudfront', 'create-distribution', '--distribution-config', file('distribution.json', config)]);
    distId = created?.Distribution?.Id || '<new distribution id>';
    distDomain = created?.Distribution?.DomainName || '<new distribution>.cloudfront.net';
  }
  const oldNameDist = OLD_NAME ? null : distributions.find((d) => d.Id !== distId && hasAlias(d, `${TO}.${OLD_ROOT}`));

  // The bucket policy names the bucket and, for a private bucket, the distributions allowed to read it.
  // Built from the target's own policy when it has one, so nothing it allows today is lost.
  step('Bucket policy');
  // Only NoSuchBucketPolicy means "no policy": a policy that could not be read is never treated as
  // none, or the new policy would replace the live one and drop the old-name distribution's access.
  const readPolicy = (b) => {
    const got = aws(['s3api', 'get-bucket-policy', '--bucket', b], { absent: ABSENT['get-bucket-policy'] });
    if (got && typeof got.Policy !== 'string') fail(`aws s3api get-bucket-policy on ${b} answered without a policy. Check it by hand.`);
    return got ? got.Policy : null;
  };
  const sourcePolicy = readPolicy(sourceBucket);
  const targetPolicy = bucketExists ? readPolicy(bucket) : null;
  const newPolicy = buildBucketPolicy({
    source: sourcePolicy, target: targetPolicy, sourceBucket, bucket,
    newDistArn: `arn:aws:cloudfront::${ACCOUNT}:distribution/${distId}`,
  });
  if (!sourcePolicy) console.log(`  ${sourceBucket} has no bucket policy: nothing to copy`);
  else if (!newPolicy) console.log(`  ${bucket}'s policy already allows what ${distId} needs: keeping it`);
  else {
    const what = targetPolicy ? `add ${distId} to the bucket policy on ${bucket} (everything it allows now stays)` : `bucket policy on ${bucket} (as the source, for ${distId})`;
    change(what, ['s3api', 'put-bucket-policy', '--bucket', bucket, '--policy', newPolicy]);
    console.log(JSON.stringify(JSON.parse(newPolicy), null, 2).replace(/^/gm, '      '));
  }

  // ---------- 6. DNS ----------
  step('DNS (Route 53)');
  const zones = aws(['route53', 'list-hosted-zones']).HostedZones || [];
  const zoneFor = (name) => zones
    .filter((z) => !z.Config?.PrivateZone && `${name}.`.endsWith(`.${z.Name}`))
    .sort((a, b) => b.Name.length - a.Name.length)[0];
  const manual = [];
  for (const name of names) {
    const zone = zoneFor(name);
    const sourceName = name.replace(new RegExp(`^${TO}\\.`), `${FROM}.`);
    if (!zone) { manual.push(name); continue; }
    const zoneId = zone.Id.replace('/hostedzone/', '');
    const records = aws(['route53', 'list-resource-record-sets', '--hosted-zone-id', zoneId, '--start-record-name', sourceName, '--max-items', '10']).ResourceRecordSets || [];
    const types = records.filter((r) => r.Name === `${sourceName}.` && r.AliasTarget && ['A', 'AAAA'].includes(r.Type)).map((r) => r.Type);
    if (!types.length) { manual.push(name); continue; }
    const batch = {
      Comment: `${name} → CloudFront (copied from ${sourceName})`,
      Changes: types.map((Type) => ({
        Action: 'UPSERT',
        ResourceRecordSet: { Name: name, Type, AliasTarget: { HostedZoneId: CLOUDFRONT_ZONE, DNSName: distDomain, EvaluateTargetHealth: false } },
      })),
    };
    change(`${types.join(' + ')} alias ${name} → ${distDomain}`, ['route53', 'change-resource-record-sets', '--hosted-zone-id', zoneId, '--change-batch', file(`dns-${name}.json`, batch)]);
  }

  // ---------- done ----------
  console.log('');
  if (manual.length) {
    console.log(`⚠ No Route 53 record to copy for ${manual.join(', ')}. Point ${manual.length > 1 ? 'them' : 'it'} at ${distDomain} where that domain's DNS lives (a CNAME, or an alias if the provider supports it).`);
  }
  if (!APPLY) {
    console.log(`Plan only: ${planned.length} change(s) above, nothing was changed. Run again with --apply to make them.`);
    return;
  }
  console.log(`Done. CloudFront id: ${distId}`);
  const variable = deployVariable(TO, { oldName: OLD_NAME });
  if (variable) console.log(`Next: write it in deploy.sh as ${variable}="${distId}", then ./deploy.sh ${TO}`);
  else console.log(`Next: put it in deploy.sh (a <NAME>_DIST_ID variable and the matching deploy_ function), then ./deploy.sh ${TO}`);
  if (oldNameDist) console.log(`The old-name distribution ${oldNameDist.Id} (${TO}.${OLD_ROOT}) stays and still reads the bucket; deploys invalidate both.`);
  console.log('A new distribution takes a few minutes to deploy; the site answers once its status is "Deployed".');
};

// Run only as a script, so the tests can import buildBucketPolicy and deployVariable
const isMain = (() => {
  try { return Boolean(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)); } catch { return false; }
})();
if (isMain) main();
