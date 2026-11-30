// Turns the learner's files into ES modules the browser (or Node, in the
// tests) can import: each file becomes a data: URL, its imports are pointed at
// the other files' URLs or at the pretend AWS SDK and CDK.
import sdkSource from './sdkCore.js?raw';
import cdkSource from './cdkCore.js?raw';

// Quotes encoded too, so a URL can sit inside an import's '...' or "..."
export const dataUrl = (source) => `data:text/javascript;charset=utf-8,${encodeURIComponent(source).replace(/'/g, '%27')}`;

const SDK = dataUrl(sdkSource);
const CDK = dataUrl(cdkSource);


// The SDK packages take their names from the one SDK module the runner has
// loaded (globalThis.__practiceSdk) instead of importing its URL: a learner's
// module carries the URL of everything it imports, and with the whole SDK
// inside, each run left some 300,000 characters per file behind. A step that
// runs the learner's tests a dozen times per check (JavaScript 6) filled the
// tab's memory within a hundred runs.
const SDK_GLOBAL = 'globalThis.__practiceSdk';
const fromSdk = (names) => dataUrl(`const m = ${SDK_GLOBAL}; ${names.map((n) => { const [name, alias] = n.split(' as '); return `export const ${alias || name} = m.${name};`; }).join(' ')}`);

// The same for the CDK: a learner's file that imported seven aws-cdk-lib/…
// packages carried seven copies of the whole CDK in its imports, some 1.5 MB
// per file, and took over a second to load. Tests that build the stack once
// per planted mistake (TypeScript 5) load it a dozen times per check.
const CDK_GLOBAL = 'globalThis.__practiceCdk';
const fromCdk = (names) => dataUrl(`const m = ${CDK_GLOBAL}; ${names.map((n) => `export const ${n} = m.${n};`).join(' ')}`);

const ERRORS = ['ServiceException'];
const CDK_NAMESPACES = {
  aws_s3: ['Bucket', 'BlockPublicAccess', 'BucketEncryption'],
  aws_dynamodb: ['Table', 'AttributeType', 'BillingMode'],
  aws_lambda: ['Function', 'Runtime', 'Code'],
  aws_lambda_nodejs: ['NodejsFunction'],
  aws_lambda_event_sources: ['SqsEventSource'],
  aws_sqs: ['Queue', 'QueueEncryption'],
  aws_apigatewayv2: ['HttpApi', 'HttpMethod', 'CorsHttpMethod'],
  aws_apigatewayv2_integrations: ['HttpLambdaIntegration'],
  aws_apigatewayv2_authorizers: ['HttpUserPoolAuthorizer'],
  aws_cognito: ['UserPool', 'UserPoolClient'],
  aws_iam: ['PolicyStatement', 'Effect', 'Role', 'ServicePrincipal', 'ManagedPolicy'],
  aws_cloudfront: ['Distribution', 'ViewerProtocolPolicy'],
  aws_cloudfront_origins: ['S3BucketOrigin'],
  aws_s3_deployment: ['BucketDeployment', 'Source'],
  assertions: ['Template', 'Match', 'Matcher', 'Capture', 'Annotations'], // aws-cdk-lib/assertions
};
const subpath = (ns) => `aws-cdk-lib/${ns.replace(/_/g, '-')}`; // aws_s3 -> aws-cdk-lib/aws-s3
const cdkSubpaths = Object.fromEntries(Object.entries(CDK_NAMESPACES).map(([ns, names]) => [subpath(ns), fromCdk(names)]));
const CDK_CORE = ['App', 'Stack', 'Stage', 'Duration', 'RemovalPolicy', 'CfnOutput', 'Tags'];
const cdkRoot = dataUrl([
  `export { ${CDK_CORE.join(', ')} } from ${JSON.stringify(fromCdk(CDK_CORE))};`,
  ...Object.keys(CDK_NAMESPACES).map((ns) => `export * as ${ns} from ${JSON.stringify(cdkSubpaths[subpath(ns)])};`),
].join('\n'));

// Stable across runs (same URL = same module), so their values must not be
// per-run: process is one object whose env the runner refills each run.
const processShim = dataUrl('const p = globalThis.__practiceProcess; export default p; export const env = p.env; export const argv = p.argv; export const exit = (...a) => p.exit(...a); export const cwd = () => p.cwd();');
const cryptoShim = dataUrl('export const randomUUID = () => globalThis.crypto.randomUUID(); export const getRandomValues = (a) => globalThis.crypto.getRandomValues(a); export default { randomUUID, getRandomValues };');

// node:test and node:assert are re-exports of the runner's one nodeTest object (nodeTest.js)
const NODE_TEST = 'globalThis.__practiceNodeTest';
const testShim = dataUrl(`const t = ${NODE_TEST}.test; export default t.test; export const { test, it, describe, suite, before, after, beforeEach, afterEach, mock } = t;`);
const ASSERT_NAMES = ['AssertionError', 'ok', 'equal', 'notEqual', 'strictEqual', 'notStrictEqual', 'deepEqual', 'notDeepEqual', 'deepStrictEqual', 'notDeepStrictEqual',
  'throws', 'doesNotThrow', 'rejects', 'doesNotReject', 'match', 'doesNotMatch', 'fail', 'strict'];
const assertShim = (which) => dataUrl(`const a = ${NODE_TEST}.${which}; export default a; export const { ${ASSERT_NAMES.join(', ')} } = a;`);

export const PACKAGES = {
  '@aws-sdk/client-dynamodb': fromSdk(['DynamoDBClient', 'PutItemCommand', 'GetItemCommand', 'DeleteItemCommand', 'LowQueryCommand as QueryCommand',
    'LowScanCommand as ScanCommand', 'paginateLowQuery as paginateQuery', 'paginateLowScan as paginateScan', 'DescribeTableCommand', 'ListTablesCommand', 'ConditionalCheckFailedException', 'ResourceNotFoundException',
    'ServiceException as DynamoDBServiceException', ...ERRORS]),
  '@aws-sdk/lib-dynamodb': fromSdk(['DynamoDBDocumentClient', 'PutCommand', 'GetCommand', 'QueryCommand', 'ScanCommand', 'UpdateCommand', 'DeleteCommand',
    'paginateQuery', 'paginateScan']),
  '@aws-sdk/util-dynamodb': fromSdk(['marshall', 'unmarshall']),
  '@aws-sdk/client-sesv2': fromSdk(['SESv2Client', 'SendEmailCommand', 'MessageRejected', 'ServiceException as SESv2ServiceException', ...ERRORS]),
  '@aws-sdk/client-s3': fromSdk(['S3Client', 'ListBucketsCommand', 'ListObjectsV2Command', 'GetObjectCommand', 'HeadObjectCommand', 'PutObjectCommand',
    'DeleteObjectCommand', 'CopyObjectCommand', 'paginateListObjectsV2', 'NoSuchKey', 'NoSuchBucket', 'NotFound', 'ServiceException as S3ServiceException', ...ERRORS]),
  '@aws-sdk/s3-request-presigner': fromSdk(['getSignedUrl']),
  '@aws-sdk/client-sts': fromSdk(['STSClient', 'GetCallerIdentityCommand', 'ServiceException as STSServiceException', ...ERRORS]),
  '@aws-sdk/client-cloudfront': fromSdk(['CloudFrontClient', 'CreateInvalidationCommand', 'GetInvalidationCommand', 'ListDistributionsCommand',
    'NoSuchDistribution', 'ServiceException as CloudFrontServiceException', ...ERRORS]),
  '@aws-sdk/client-sqs': fromSdk(['SQSClient', 'SendMessageCommand', 'SendMessageBatchCommand', 'ReceiveMessageCommand', 'DeleteMessageCommand',
    'DeleteMessageBatchCommand', 'GetQueueUrlCommand', 'GetQueueAttributesCommand', 'SQSServiceException', 'QueueDoesNotExist', 'TooManyEntriesInBatchRequest',
    'EmptyBatchRequest', 'BatchEntryIdsNotDistinct', 'InvalidBatchEntryId', 'BatchRequestTooLong', 'ReceiptHandleIsInvalid', 'InvalidMessageContents',
    'InvalidAttributeName', ...ERRORS]),
  '@aws-sdk/client-ec2': fromSdk(['EC2Client', 'DescribeInstancesCommand', 'paginateDescribeInstances', 'ServiceException as EC2ServiceException', ...ERRORS]),
  'aws-cdk-lib': cdkRoot,
  ...cdkSubpaths,
  'aws-cdk-lib/core': fromCdk(CDK_CORE), // as cdk init's projects import them
  constructs: fromCdk(['Construct']),
  'node:process': processShim,
  process: processShim,
  'node:crypto': cryptoShim,
  crypto: cryptoShim,
  'node:test': testShim, // only under the node: scheme, as in Node.js
  'node:assert': assertShim('assert'),
  assert: assertShim('assert'),
  'node:assert/strict': assertShim('assertStrict'),
  'assert/strict': assertShim('assertStrict'),
};

export const SDK_URL = SDK;
export const CDK_URL = CDK;

const NODE_BUILTINS = ['fs', 'path', 'os', 'http', 'https', 'child_process', 'util', 'events', 'stream', 'url', 'readline', 'zlib', 'buffer'];

export class ModuleError extends Error {
  constructor(message, code = 'ERR_MODULE_NOT_FOUND') {
    super(message);
    this.name = 'Error';
    this.code = code;
  }
}

const dirOf = (path) => (path.includes('/') ? path.slice(0, path.lastIndexOf('/') + 1) : '');
const normalize = (path) => {
  const out = [];
  for (const part of path.split('/')) {
    if (part === '..') out.pop();
    else if (part && part !== '.') out.push(part);
  }
  return out.join('/');
};

// Which learner file does './cards.js' mean? TypeScript code imports
// './cards.js' for the file cards.ts, like the real compiler expects.
export const resolveFile = (files, from, spec) => {
  const base = normalize(dirOf(from) + spec);
  const stem = base.replace(/\.(m?js|ts)$/, '');
  for (const candidate of [base, `${stem}.ts`, `${stem}.js`, `${stem}.mjs`, `${base}/index.ts`, `${base}/index.js`, `${base}/index.mjs`]) {
    if (candidate in files) return candidate;
  }
  return null;
};

// (also import('./file.mjs') with the name written out, as tests use after setting process.env)
const IMPORT_RE = /(\bimport\s*(?:[\w*{}\s,$]+?\s*from\s*)?|\bimport\s*\(\s*|\bexport\s*(?:\*(?:\s*as\s+[\w$]+)?|\{[^}]*\})\s*from\s*)(['"])([^'"\n]+)\2/g;

// The values a module gets from the practice runner. Kept on the first line
// so line numbers in errors still match the editor.
// A file that declares its own top-level Date keeps it (the prelude's would clash with it)
const DECLARES_DATE = /^[ \t]*(?:export[ \t]+)?(?:const|let|var|class|(?:async[ \t]+)?function\*?)[ \t]+Date\b/m;
const prelude = (source) => {
  const names = ['console', 'fetch', 'setTimeout', 'clearTimeout'];
  if (!DECLARES_DATE.test(source)) names.push('Date'); // the practice clock (runner.js)
  if (!/\bimport\b[^;]*\bprocess\b[^;]*from\s*['"](node:)?process['"]/.test(source)) names.push('process');
  return `const { ${names.join(', ')} } = globalThis.__practice;`;
};

let runCounter = 0;

/**
 * files: { path: compiled JavaScript }. Returns { url(path) } with a data:
 * URL per learner file, or throws a ModuleError for an import it can't find.
 */
export const linkModules = (files) => {
  runCounter += 1;
  const urls = {};
  const visiting = new Set();
  const link = (path) => {
    if (urls[path]) return urls[path];
    if (visiting.has(path)) throw new ModuleError(`Circular import: ${[...visiting, path].join(' -> ')}. Move the shared code into a third file.`, 'ERR_CIRCULAR');
    visiting.add(path);
    const source = files[path];
    const rewritten = source.replace(IMPORT_RE, (whole, head, q, spec) => {
      let target;
      if (head.endsWith('(') || /\(\s*$/.test(head)) {
        // import('./file.mjs'): linked when we know the file or package; otherwise left as written
        // (it may sit in a string or a comment, and it only matters if that line runs)
        const found = spec.startsWith('.') ? resolveFile(files, path, spec) : null;
        if (found && visiting.has(found)) return whole;
        target = found ? link(found) : PACKAGES[spec];
        return target ? `${head}${q}${target}${q}` : whole;
      }
      if (spec.startsWith('.') || spec.startsWith('/')) {
        const found = resolveFile(files, path, spec);
        if (!found) throw new ModuleError(`Cannot find module './${normalize(dirOf(path) + spec)}' imported from ${path}`);
        target = link(found);
      } else if (PACKAGES[spec]) {
        target = PACKAGES[spec];
      } else {
        const bare = spec.replace(/^node:/, '');
        if (spec === 'test') throw new ModuleError(`Cannot find package 'test' imported from ${path}. The test runner is only available as 'node:test'.`);
        if (NODE_BUILTINS.includes(bare)) {
          throw new ModuleError(`The practice runner doesn't include the Node.js module '${spec}'. These tutorials run like a Lambda function: use the AWS SDK and fetch() instead.`);
        }
        throw new ModuleError(`Cannot find package '${spec}' imported from ${path}. The practice runner has the AWS SDK for JavaScript v3 packages the tutorials use, aws-cdk-lib and constructs, plus node:test and node:assert.`);
      }
      return `${head}${q}${target}${q}`;
    });
    visiting.delete(path);
    // sourceURL names the file in stack traces; the run number makes each run a fresh module
    urls[path] = dataUrl(`${prelude(source)}${rewritten}\n//# sourceURL=${path}\n// run ${runCounter}`);
    return urls[path];
  };
  return { url: (path) => link(path) };
};

/** Rewrites console-cell imports into awaits on the same modules. */
export const cellImports = (source, files, from = '<console>') => source.replace(
  /^\s*import\s+([\w$*{}\s,]+?)\s+from\s+(['"])([^'"]+)\2\s*;?\s*$/gm,
  (whole, what, q, spec) => {
    let url;
    if (spec.startsWith('.')) {
      const found = resolveFile(files, from, spec);
      if (!found) throw new ModuleError(`Cannot find module '${spec}'`);
      url = linkModules(files).url(found);
    } else if (PACKAGES[spec]) url = PACKAGES[spec];
    else throw new ModuleError(`Cannot find package '${spec}'`);
    const mod = `(await __import(${JSON.stringify(url)}))`; // the runner passes its importer in
    what = what.trim();
    if (what.startsWith('* as ')) return `${what.slice(5).trim()} = ${mod};`;
    if (what.startsWith('{')) {
      return what.slice(1, -1).split(',').map((p) => p.trim()).filter(Boolean).map((p) => {
        const [name, alias] = p.split(/\s+as\s+/);
        return `${(alias || name).trim()} = ${mod}.${name.trim()};`;
      }).join(' ');
    }
    return `${what} = ${mod}.default;`;
  },
);
