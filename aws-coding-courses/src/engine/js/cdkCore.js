// A pretend AWS Cloud Development Kit (aws-cdk-lib + constructs) for the
// TypeScript course: the same construct names and props as the real library,
// and app.synth() turns them into a CloudFormation-style template the checks
// can read. Real CDK deploys nothing either until `cdk deploy`.
//
// Self-contained (no imports): loaded as a data: URL module.

const SYNTHS = [];
let tokenCount = 0;
const TOKENS = new Map();

// Values that only exist after deploy (names, ARNs, URLs) are tokens, like real CDK
const token = (value) => {
  tokenCount += 1;
  const t = `\${Token[TOKEN.${tokenCount}]}`;
  TOKENS.set(t, value);
  return t;
};

const resolve = (v) => {
  if (typeof v === 'string') {
    if (TOKENS.has(v)) return TOKENS.get(v);
    if (v.includes('${Token[')) {
      const parts = v.split(/(\$\{Token\[TOKEN\.\d+\]\})/).filter(Boolean).map((p) => (TOKENS.has(p) ? TOKENS.get(p) : p));
      return { 'Fn::Join': ['', parts] };
    }
    return v;
  }
  if (v instanceof Duration) return v.toSeconds();
  if (Array.isArray(v)) return v.map(resolve);
  if (v && typeof v === 'object') {
    return Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined).map(([k, x]) => [k, resolve(x)]));
  }
  return v;
};

// MD5, for logical IDs: the real CDK names a resource after its construct path
// plus the first 8 hex digits of the path's MD5, and so does this one.
const md5 = (text) => {
  const bytes = new TextEncoder().encode(text);
  const words = new Uint32Array((((bytes.length + 8) >> 6) + 1) * 16);
  bytes.forEach((b, i) => { words[i >> 2] |= b << ((i % 4) * 8); });
  words[bytes.length >> 2] |= 0x80 << ((bytes.length % 4) * 8);
  words[words.length - 2] = bytes.length * 8;
  const S = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
  const K = Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) >>> 0);
  let [a0, b0, c0, d0] = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476];
  for (let chunk = 0; chunk < words.length; chunk += 16) {
    let [a, b, c, d] = [a0, b0, c0, d0];
    for (let i = 0; i < 64; i++) {
      let f;
      let g;
      if (i < 16) { f = (b & c) | (~b & d); g = i; } else if (i < 32) { f = (d & b) | (~d & c); g = (5 * i + 1) % 16; } else if (i < 48) { f = b ^ c ^ d; g = (3 * i + 5) % 16; } else { f = c ^ (b | ~d); g = (7 * i) % 16; }
      const sum = (a + f + K[i] + words[chunk + g]) >>> 0;
      const shift = S[(i >> 4) * 4 + (i % 4)];
      [a, d, c] = [d, c, b];
      b = (b + ((sum << shift) | (sum >>> (32 - shift)))) >>> 0;
    }
    [a0, b0, c0, d0] = [(a0 + a) >>> 0, (b0 + b) >>> 0, (c0 + c) >>> 0, (d0 + d) >>> 0];
  }
  return [a0, b0, c0, d0].map((n) => [0, 8, 16, 24].map((s) => ((n >>> s) & 0xff).toString(16).padStart(2, '0')).join('')).join('');
};

// As aws-cdk-lib names resources: 'Default' parts are skipped, 'Resource' is left out of the readable part
const alnum = (s) => s.replace(/[^A-Za-z0-9]/g, '');
const makeUniqueId = (components) => {
  const parts = components.filter((c) => c !== 'Default');
  if (parts.length === 1) return alnum(parts[0]);
  const human = [];
  for (const c of parts) if (!human.length || !human[human.length - 1].endsWith(c)) human.push(c);
  return human.filter((c) => c !== 'Resource').map(alnum).join('').slice(0, 240) + md5(parts.join('/')).slice(0, 8).toUpperCase();
};

const hash = (text) => {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (h >>> 0).toString(16).toUpperCase().padStart(8, '0');
};

// ---------------------------------------------------------------------------
// constructs
// ---------------------------------------------------------------------------

export class Construct {
  constructor(scope, id) {
    if (scope !== undefined && !(scope instanceof Construct)) throw new TypeError(`The scope of '${id}' must be a construct (usually \`this\` inside a stack)`);
    if (typeof id !== 'string' || (scope && !id)) throw new TypeError('Every construct needs an id: a string unique within its scope');
    if (scope && scope.node.children.some((c) => c.node.id === id)) {
      throw new Error(`There is already a Construct with name '${id}' in ${scope.constructor.name}${scope.node.id ? ` [${scope.node.id}]` : ''}`);
    }
    this.node = { id, scope, children: [], path: scope && scope.node.path ? `${scope.node.path}/${id}` : id };
    if (scope) scope.node.children.push(this);
  }

  get stack() {
    let s = this;
    while (s && !(s instanceof Stack)) s = s.node.scope;
    if (!s) throw new Error(`'${this.node.id}' must be created inside a Stack`);
    return s;
  }
}

// ---------------------------------------------------------------------------
// aws-cdk-lib core
// ---------------------------------------------------------------------------

export class Duration {
  constructor(seconds) { this.seconds = seconds; }
  static seconds(n) { return new Duration(n); }
  static minutes(n) { return new Duration(n * 60); }
  static hours(n) { return new Duration(n * 3600); }
  static days(n) { return new Duration(n * 86400); }
  toSeconds() { return this.seconds; }
  toMinutes() { return this.seconds / 60; }
}

export const RemovalPolicy = { DESTROY: 'Delete', RETAIN: 'Retain', SNAPSHOT: 'Snapshot', RETAIN_ON_UPDATE_OR_DELETE: 'RetainExceptOnCreate' };

export class App extends Construct {
  constructor(props = {}) {
    super(undefined, '');
    this.props = props;
  }

  synth() {
    const stacks = this.node.children.filter((c) => c instanceof Stack);
    const out = { stacks: stacks.map((s) => ({ stackName: s.stackName, id: s.node.id, template: s.template() })) };
    // As the real cloud assembly finds a stack (its messages, word for word)
    out.getStackByName = (name) => out.stacks.find((s) => s.stackName === name) || (() => { throw new Error(`Unable to find stack with stack name "${name}"`); })();
    out.getStackArtifact = (id) => out.stacks.find((s) => s.id === id) || (() => { throw new Error(`Unable to find artifact with id "${id}"`); })();
    SYNTHS.push(out);
    return out;
  }
}

export class Stack extends Construct {
  constructor(scope, id, props = {}) {
    if (!(scope instanceof App) && !(scope instanceof Stage)) throw new TypeError(`Stack '${id}' must be created inside the App: new ${id}(app, '${id}')`);
    super(scope, id);
    this.props = props;
    this.stackName = props.stackName || id;
    this.account = props.env?.account || token({ Ref: 'AWS::AccountId' });
    this.region = props.env?.region || token({ Ref: 'AWS::Region' });
    this.resources = {};
    this.finishers = []; // run just before a template is read (settings that can still change until then)
    this.outputs = {};
    this.urlSuffix = token({ Ref: 'AWS::URLSuffix' });
    this.partition = token({ Ref: 'AWS::Partition' });
    this.tags = { ...(props.tags || {}) };
  }

  static of(construct) { return construct.stack; }

  // The construct's path inside the stack, plus the parts below it that the real
  // construct adds (an L2 construct keeps its CloudFormation resource as 'Resource')
  logicalId(construct, below = ['Resource']) {
    const inStack = construct.node.path.split('/').slice(this.node.path.split('/').length);
    return makeUniqueId([...inStack, ...below]);
  }

  addResource(construct, type, properties, { path, dependsOn, deletion } = {}) {
    const id = this.logicalId(construct, path);
    // RETAIN_ON_UPDATE_OR_DELETE keeps the old resource on a replacement too, which CloudFormation calls Retain there
    const replaced = deletion === 'RetainExceptOnCreate' ? 'Retain' : deletion;
    this.resources[id] = { Type: type, Properties: properties, ...(dependsOn ? { DependsOn: dependsOn } : {}), ...(deletion ? { UpdateReplacePolicy: replaced, DeletionPolicy: deletion } : {}) };
    return id;
  }

  // applyRemovalPolicy() on a construct: both attributes, as the removalPolicy prop sets them
  setRemoval(id, deletion) {
    const r = this.resources[id];
    r.UpdateReplacePolicy = deletion === 'RetainExceptOnCreate' ? 'Retain' : deletion;
    r.DeletionPolicy = deletion;
  }

  template() {
    for (const finish of this.finishers) finish();
    const t = { Resources: resolve(this.resources) };
    for (const r of Object.values(t.Resources)) {
      if (!r.Properties) continue;
      // Like the real CDK: properties in alphabetical order, and a resource with no settings has no Properties
      r.Properties = Object.fromEntries(Object.entries(r.Properties).sort(([a], [b]) => (a < b ? -1 : 1)));
      if (!Object.keys(r.Properties).length) delete r.Properties;
    }
    if (Object.keys(this.outputs).length) t.Outputs = resolve(this.outputs);
    return t;
  }
}

export class Stage extends Construct {}

export class CfnOutput extends Construct {
  constructor(scope, id, props) {
    super(scope, id);
    if (!props || props.value === undefined) throw new Error(`CfnOutput '${id}' needs a value`);
    this.stack.outputs[id] = { ...(props.description ? { Description: props.description } : {}), Value: props.value, ...(props.exportName ? { Export: { Name: props.exportName } } : {}) };
  }
}

export class Tags {
  static of(scope) {
    return { add: (key, value) => { scope.stack.tags[key] = value; } };
  }
}

// ---------------------------------------------------------------------------
// IAM (roles and policies the grants produce)
// ---------------------------------------------------------------------------

export const Effect = { ALLOW: 'Allow', DENY: 'Deny' };

export class PolicyStatement {
  constructor(props = {}) {
    this.effect = props.effect || 'Allow';
    this.actions = [...(props.actions || [])];
    this.resources = [...(props.resources || [])];
    this.listResources = false; // a table's grants keep their one ARN in a list, as the real CDK writes them
  }

  toJSON() {
    return { Action: this.actions.length === 1 ? this.actions[0] : this.actions, Effect: this.effect, Resource: this.resources.length === 1 && !this.listResources ? this.resources[0] : this.resources };
  }
}

export class ServicePrincipal {
  constructor(service) { this.service = service; }
}

export class Role extends Construct {
  constructor(scope, id, props = {}) {
    super(scope, id);
    this.statements = [];
    this.dependents = []; // resources that must wait for this role's policy (a function's DependsOn)
    this.managed = [...(props.managedPolicies || [])];
    this.logicalId = this.stack.addResource(this, 'AWS::IAM::Role', {
      AssumeRolePolicyDocument: { Statement: [{ Action: 'sts:AssumeRole', Effect: 'Allow', Principal: { Service: props.assumedBy?.service || 'lambda.amazonaws.com' } }], Version: '2012-10-17' },
      ManagedPolicyArns: this.managed,
    });
    this.roleArn = token({ 'Fn::GetAtt': [this.logicalId, 'Arn'] });
  }

  addToPolicy(statement) {
    this.statements.push(statement);
    const policyId = this.stack.logicalId(this, ['DefaultPolicy', 'Resource']);
    for (const id of this.dependents) {
      const depends = this.stack.resources[id].DependsOn;
      if (!depends.includes(policyId)) depends.unshift(policyId);
    }
    if (!(policyId in this.stack.resources)) {
      // The policy is part of the role, so the template lists it right after the role, as the real CDK does
      const entries = Object.entries(this.stack.resources);
      const at = entries.findIndex(([id]) => id === this.logicalId) + 1;
      entries.splice(at, 0, [policyId, null]);
      this.stack.resources = Object.fromEntries(entries);
    }
    this.stack.resources[policyId] = {
      Type: 'AWS::IAM::Policy',
      Properties: { PolicyDocument: { Statement: this.statements.map((s) => s.toJSON()), Version: '2012-10-17' }, PolicyName: policyId, Roles: [{ Ref: this.logicalId }] },
    };
  }
}

export class ManagedPolicy {
  static fromAwsManagedPolicyName(name) {
    return { 'Fn::Join': ['', ['arn:', { Ref: 'AWS::Partition' }, `:iam::aws:policy/${name}`]] };
  }
}

const grant = (grantee, actions, resources, { list = false } = {}) => {
  if (!grantee || typeof grantee.addToRolePolicy !== 'function') throw new TypeError('grant…() needs something with a role, like a lambda.Function');
  const statement = new PolicyStatement({ actions, resources });
  statement.listResources = list;
  grantee.addToRolePolicy(statement);
};

// ---------------------------------------------------------------------------
// S3
// ---------------------------------------------------------------------------

export class BlockPublicAccess {
  constructor(options = {}) {
    // The template lists the settings that were given, as the real construct writes them
    const names = { blockPublicAcls: 'BlockPublicAcls', blockPublicPolicy: 'BlockPublicPolicy', ignorePublicAcls: 'IgnorePublicAcls', restrictPublicBuckets: 'RestrictPublicBuckets' };
    for (const [key, name] of Object.entries(names)) if (options[key] !== undefined) this[name] = !!options[key];
  }
}
BlockPublicAccess.BLOCK_ALL = new BlockPublicAccess({ blockPublicAcls: true, blockPublicPolicy: true, ignorePublicAcls: true, restrictPublicBuckets: true });
BlockPublicAccess.BLOCK_ACLS = new BlockPublicAccess({ blockPublicAcls: true, ignorePublicAcls: true });
BlockPublicAccess.BLOCK_ACLS_ONLY = new BlockPublicAccess({ blockPublicAcls: true, blockPublicPolicy: false, ignorePublicAcls: true, restrictPublicBuckets: false });
export const BucketEncryption = { S3_MANAGED: 'AES256', KMS_MANAGED: 'aws:kms', UNENCRYPTED: 'none' };

const S3_READ = ['s3:GetObject*', 's3:GetBucket*', 's3:List*'];
const S3_PUT = ['s3:PutObject', 's3:PutObjectLegalHold', 's3:PutObjectRetention', 's3:PutObjectTagging', 's3:PutObjectVersionTagging', 's3:Abort*'];
const S3_WRITE = ['s3:DeleteObject*', ...S3_PUT];

export class Bucket extends Construct {
  constructor(scope, id, props = {}) {
    super(scope, id);
    if (props.autoDeleteObjects && props.removalPolicy !== RemovalPolicy.DESTROY) {
      throw new Error("Cannot use 'autoDeleteObjects' property on a bucket without setting removal policy to 'DESTROY'.");
    }
    // The real construct's two checks on public reading (its messages, word for word)
    if (props.publicReadAccess && (!props.blockPublicAccess || props.blockPublicAccess.BlockPublicPolicy !== false)) {
      throw new Error(props.blockPublicAccess?.BlockPublicPolicy
        ? "Cannot grant public access when 'blockPublicPolicy' is enabled"
        : "Cannot use 'publicReadAccess' property on a bucket without allowing bucket-level public access through 'blockPublicAccess' property.");
    }
    this.logicalId = this.stack.addResource(this, 'AWS::S3::Bucket', {
      BucketName: props.bucketName,
      VersioningConfiguration: props.versioned ? { Status: 'Enabled' } : undefined,
      PublicAccessBlockConfiguration: props.blockPublicAccess ? { ...props.blockPublicAccess } : undefined,
      BucketEncryption: props.encryption && props.encryption !== 'none' ? { ServerSideEncryptionConfiguration: [{ ServerSideEncryptionByDefault: { SSEAlgorithm: props.encryption } }] } : undefined,
      WebsiteConfiguration: props.websiteIndexDocument ? { IndexDocument: props.websiteIndexDocument } : undefined,
      Tags: props.autoDeleteObjects ? [{ Key: 'aws-cdk:auto-delete-objects', Value: 'true' }] : undefined,
    }, { deletion: props.removalPolicy || 'Retain' });
    this.bucketName = token({ Ref: this.logicalId });
    this.bucketArn = token({ 'Fn::GetAtt': [this.logicalId, 'Arn'] });
    this.bucketDomainName = token({ 'Fn::GetAtt': [this.logicalId, 'DomainName'] });
    this.bucketRegionalDomainName = token({ 'Fn::GetAtt': [this.logicalId, 'RegionalDomainName'] });
    this.policyStatements = [];
    this.applyRemovalPolicy = (policy) => this.stack.setRemoval(this.logicalId, policy);
    if (props.enforceSSL) {
      this.addToResourcePolicy({ Action: 's3:*', Condition: { Bool: { 'aws:SecureTransport': 'false' } }, Effect: 'Deny', Principal: { AWS: '*' }, Resource: [this.bucketArn, this.arnForObjects('*')] });
    }
    if (props.publicReadAccess) {
      this.addToResourcePolicy({ Action: 's3:GetObject', Effect: 'Allow', Principal: { AWS: '*' }, Resource: this.arnForObjects('*') });
    }
  }

  // The bucket policy (AWS::S3::BucketPolicy), made with the first statement
  addToResourcePolicy(statement) {
    this.policyStatements.push(statement);
    const id = this.stack.logicalId(this, ['Policy', 'Resource']);
    this.stack.resources[id] = { Type: 'AWS::S3::BucketPolicy', Properties: { Bucket: { Ref: this.logicalId }, PolicyDocument: { Statement: this.policyStatements, Version: '2012-10-17' } } };
  }

  arnForObjects(pattern) { return `${this.bucketArn}/${pattern}`; }
  // The actions are what aws-cdk-lib 2.278 writes (grantReadWrite: one statement with both lists)
  grantRead(grantee) { grant(grantee, S3_READ, [this.bucketArn, this.arnForObjects('*')]); }
  grantWrite(grantee) { grant(grantee, S3_WRITE, [this.bucketArn, this.arnForObjects('*')]); }
  grantPut(grantee) { grant(grantee, S3_PUT, [this.arnForObjects('*')]); }
  grantReadWrite(grantee) { grant(grantee, [...S3_READ, ...S3_WRITE], [this.bucketArn, this.arnForObjects('*')]); }
}

// ---------------------------------------------------------------------------
// DynamoDB
// ---------------------------------------------------------------------------

export const AttributeType = { STRING: 'S', NUMBER: 'N', BINARY: 'B' };
export const BillingMode = { PAY_PER_REQUEST: 'PAY_PER_REQUEST', PROVISIONED: 'PROVISIONED' };

export class Table extends Construct {
  constructor(scope, id, props) {
    super(scope, id);
    if (!props?.partitionKey) throw new Error(`Table '${id}' needs a partitionKey, like { name: 'pk', type: AttributeType.STRING }`);
    const keys = [props.partitionKey, props.sortKey].filter(Boolean);
    const billing = props.billingMode || BillingMode.PROVISIONED;
    this.logicalId = this.stack.addResource(this, 'AWS::DynamoDB::Table', {
      TableName: props.tableName,
      KeySchema: keys.map((k, n) => ({ AttributeName: k.name, KeyType: n === 0 ? 'HASH' : 'RANGE' })),
      AttributeDefinitions: keys.map((k) => ({ AttributeName: k.name, AttributeType: k.type })),
      BillingMode: billing === BillingMode.PAY_PER_REQUEST ? 'PAY_PER_REQUEST' : undefined,
      ProvisionedThroughput: billing === BillingMode.PROVISIONED ? { ReadCapacityUnits: props.readCapacity || 5, WriteCapacityUnits: props.writeCapacity || 5 } : undefined,
      TimeToLiveSpecification: props.timeToLiveAttribute ? { AttributeName: props.timeToLiveAttribute, Enabled: true } : undefined,
      PointInTimeRecoverySpecification: props.pointInTimeRecovery ? { PointInTimeRecoveryEnabled: true } : undefined,
    }, { deletion: props.removalPolicy || 'Retain' });
    this.tableName = token({ Ref: this.logicalId });
    this.tableArn = token({ 'Fn::GetAtt': [this.logicalId, 'Arn'] });
  }

  applyRemovalPolicy(policy) { this.stack.setRemoval(this.logicalId, policy); }

  // The actions, their order and the second statement are what aws-cdk-lib 2.278 writes
  grant(grantee, ...actions) { grant(grantee, actions, [this.tableArn], { list: true }); }
  grantReadData(grantee) {
    this.grant(grantee, ...READ_DATA, 'dynamodb:DescribeTable');
    this.grant(grantee, ...STREAM_READ);
  }
  grantWriteData(grantee) { this.grant(grantee, ...WRITE_DATA, 'dynamodb:DescribeTable'); }
  grantReadWriteData(grantee) {
    this.grant(grantee, ...READ_DATA, ...WRITE_DATA, 'dynamodb:DescribeTable');
    this.grant(grantee, ...STREAM_READ);
  }
}

const READ_DATA = ['dynamodb:BatchGetItem', 'dynamodb:Query', 'dynamodb:GetItem', 'dynamodb:Scan', 'dynamodb:ConditionCheckItem'];
const WRITE_DATA = ['dynamodb:BatchWriteItem', 'dynamodb:PutItem', 'dynamodb:UpdateItem', 'dynamodb:DeleteItem'];
const STREAM_READ = ['dynamodb:GetRecords', 'dynamodb:GetShardIterator'];

// ---------------------------------------------------------------------------
// Lambda
// ---------------------------------------------------------------------------

export class Runtime {
  constructor(name) { this.name = name; }
  toString() { return this.name; }
}
Runtime.NODEJS_26_X = new Runtime('nodejs26.x');
// NODEJS_LATEST is nodejs24.x in aws-cdk-lib 2.278.0 (aws-lambda/lib/runtime.js, read offline 2026-11-30).
Runtime.NODEJS_LATEST = new Runtime('nodejs24.x');
Runtime.NODEJS_24_X = new Runtime('nodejs24.x');
Runtime.NODEJS_22_X = new Runtime('nodejs22.x');
Runtime.NODEJS_20_X = new Runtime('nodejs20.x');
Runtime.PYTHON_3_13 = new Runtime('python3.13');
Runtime.PYTHON_3_12 = new Runtime('python3.12');

export class Code {
  constructor(props) { Object.assign(this, props); }
  static fromAsset(path) {
    if (typeof path !== 'string' || !path) throw new TypeError('Code.fromAsset() needs the path to the folder with your function code');
    return new Code({ asset: path });
  }
  static fromInline(code) { return new Code({ inline: code }); }
}

export class Function extends Construct {
  constructor(scope, id, props) {
    super(scope, id);
    if (!props?.runtime || !props.handler || !props.code) throw new Error(`Function '${id}' needs runtime, handler and code`);
    if (props.timeout && props.timeout.toSeconds() > 1800) throw new Error(`Function '${id}': timeout can't be more than 30 minutes`);
    this.timeout = props.timeout; // left out: Lambda's own default, 3 seconds
    this.role = new Role(this, 'ServiceRole', { managedPolicies: [ManagedPolicy.fromAwsManagedPolicyName('service-role/AWSLambdaBasicExecutionRole')] });
    this.environment = { ...(props.environment || {}) };
    const properties = {
      FunctionName: props.functionName,
      Runtime: props.runtime.name,
      Handler: props.handler,
      Code: props.code.inline ? { ZipFile: props.code.inline } : { S3Bucket: { 'Fn::Sub': 'cdk-hnb659fds-assets-${AWS::AccountId}-${AWS::Region}' }, S3Key: `${hash(props.code.asset)}.zip` },
      Role: this.role.roleArn,
      Timeout: props.timeout ? props.timeout.toSeconds() : undefined, // left out, Lambda's own default applies (3 seconds)
      MemorySize: props.memorySize,
    };
    this.logicalId = this.stack.addResource(this, 'AWS::Lambda::Function', properties, { dependsOn: [this.role.logicalId] });
    this.role.dependents.push(this.logicalId);
    // addEnvironment() can still add variables; a function without any has no Environment
    this.stack.finishers.push(() => { properties.Environment = Object.keys(this.environment).length ? { Variables: this.environment } : undefined; });
    this.functionName = token({ Ref: this.logicalId });
    this.functionArn = token({ 'Fn::GetAtt': [this.logicalId, 'Arn'] });
  }

  addEnvironment(key, value) { this.environment[key] = value; return this; }
  addToRolePolicy(statement) { this.role.addToPolicy(statement); }
  // lambda.IEventSource: an SqsEventSource makes the mapping (and grants what it needs) when it's bound
  addEventSource(source) {
    if (!source || typeof source.bind !== 'function') throw new TypeError('addEventSource() needs an event source, like new SqsEventSource(queue)');
    source.bind(this);
  }
  grantInvoke(grantee) { grant(grantee, ['lambda:InvokeFunction'], [this.functionArn]); }
}

// With no runtime, a project made by `cdk init` gets NODEJS_LATEST (the
// LAMBDA_NODEJS_USE_LATEST_RUNTIME flag in its cdk.json; without that flag the real one picks nodejs16.x).
export class NodejsFunction extends Function {
  constructor(scope, id, props = {}) {
    const { entry, handler, ...rest } = props;
    super(scope, id, { ...rest, runtime: props.runtime || Runtime.NODEJS_LATEST, handler: `index.${handler || 'handler'}`, code: Code.fromAsset(entry || `lambda/${id}.ts`) });
  }
}

// ---------------------------------------------------------------------------
// SQS, and a queue as a Lambda event source
// ---------------------------------------------------------------------------

// Ranges and defaults from the aws-cdk-lib 2.278 reference (QueueProps, SqsEventSourceProps), read 2026-11-30
export const QueueEncryption = { UNENCRYPTED: 'NONE', KMS_MANAGED: 'KMS_MANAGED', KMS: 'KMS', SQS_MANAGED: 'SQS_MANAGED' };

const inRange = (what, value, low, high) => {
  if (value !== undefined && (value < low || value > high)) throw new Error(`${what} must be between ${low} and ${high} (inclusive), got ${value}`);
};

// As aws-cdk-lib's Names.nodeUniqueId(): the construct's whole path, made into an ID
const nodeUniqueId = (construct) => makeUniqueId(construct.node.path.split('/'));

export class Queue extends Construct {
  constructor(scope, id, props = {}) {
    super(scope, id);
    const seconds = (d) => (d === undefined ? undefined : d instanceof Duration ? d.toSeconds() : (() => { throw new TypeError(`Queue '${id}': durations are written Duration.seconds(30), Duration.days(14) …`); })());
    const visibility = seconds(props.visibilityTimeout);
    const retention = seconds(props.retentionPeriod);
    const delay = seconds(props.deliveryDelay);
    const wait = seconds(props.receiveMessageWaitTime);
    inRange('visibilityTimeout', visibility, 0, 43200);
    inRange('retentionPeriod', retention, 60, 1209600);
    inRange('deliveryDelay', delay, 0, 900);
    inRange('receiveMessageWaitTime', wait, 0, 20);
    inRange('maxMessageSizeBytes', props.maxMessageSizeBytes, 1024, 1048576);
    if (props.fifo || (props.queueName || '').endsWith('.fifo')) throw new Error('The practice CDK has standard queues only: leave out fifo (FIFO queues are for the real aws-cdk-lib).');
    const dlq = props.deadLetterQueue;
    if (dlq !== undefined) {
      if (!(dlq.queue instanceof Queue)) throw new TypeError(`Queue '${id}': deadLetterQueue is { queue, maxReceiveCount }, with queue a sqs.Queue`);
      if (dlq.queue === this) throw new Error(`Queue '${id}' can't be its own dead-letter queue`);
      if (!Number.isInteger(dlq.maxReceiveCount)) throw new TypeError(`Queue '${id}': deadLetterQueue needs maxReceiveCount, a whole number (how many receives before a message moves to the dead-letter queue)`);
    }
    const enc = props.encryption;
    this.logicalId = this.stack.addResource(this, 'AWS::SQS::Queue', {
      QueueName: props.queueName,
      VisibilityTimeout: visibility,
      MessageRetentionPeriod: retention,
      DelaySeconds: delay,
      ReceiveMessageWaitTimeSeconds: wait,
      MaximumMessageSize: props.maxMessageSizeBytes,
      RedrivePolicy: dlq ? { deadLetterTargetArn: dlq.queue.queueArn, maxReceiveCount: dlq.maxReceiveCount } : undefined,
      SqsManagedSseEnabled: enc === QueueEncryption.SQS_MANAGED ? true : enc === QueueEncryption.UNENCRYPTED ? false : undefined,
      KmsMasterKeyId: enc === QueueEncryption.KMS_MANAGED ? 'alias/aws/sqs' : undefined,
    }, { deletion: props.removalPolicy || 'Delete' }); // queues are DESTROY by default: their contents are passing through
    this.deadLetterQueue = dlq;
    this.fifo = false;
    this.queueArn = token({ 'Fn::GetAtt': [this.logicalId, 'Arn'] });
    this.queueUrl = token({ Ref: this.logicalId });
    this.queueName = token({ 'Fn::GetAtt': [this.logicalId, 'QueueName'] });
  }

  applyRemovalPolicy(policy) { this.stack.setRemoval(this.logicalId, policy); }

  // The actions are those of aws-cdk-lib 2.278 (their order from its source, not checked against a real synth)
  grant(grantee, ...actions) { grant(grantee, actions, [this.queueArn]); }
  grantSendMessages(grantee) { this.grant(grantee, 'sqs:SendMessage', 'sqs:GetQueueAttributes', 'sqs:GetQueueUrl'); }
  grantConsumeMessages(grantee) { this.grant(grantee, 'sqs:ReceiveMessage', 'sqs:ChangeMessageVisibility', 'sqs:GetQueueUrl', 'sqs:DeleteMessage', 'sqs:GetQueueAttributes'); }
  grantPurge(grantee) { this.grant(grantee, 'sqs:PurgeQueue', 'sqs:GetQueueAttributes', 'sqs:GetQueueUrl'); }
}

class EventSourceMapping extends Construct {
  constructor(fn, id, props) {
    super(fn, id);
    this.logicalId = this.stack.addResource(this, 'AWS::Lambda::EventSourceMapping', {
      BatchSize: props.batchSize,
      Enabled: props.enabled,
      EventSourceArn: props.eventSourceArn,
      FunctionName: fn.functionName,
      FunctionResponseTypes: props.reportBatchItemFailures ? ['ReportBatchItemFailures'] : undefined,
      MaximumBatchingWindowInSeconds: props.maxBatchingWindow?.toSeconds(),
      ScalingConfig: props.maxConcurrency !== undefined ? { MaximumConcurrency: props.maxConcurrency } : undefined,
    });
  }
}

export class SqsEventSource {
  constructor(queue, props = {}) {
    if (!(queue instanceof Queue)) throw new TypeError('new SqsEventSource(queue, props) needs a sqs.Queue');
    const window = props.maxBatchingWindow?.toSeconds();
    if (props.batchSize !== undefined) {
      if (window === undefined && (props.batchSize < 1 || props.batchSize > 10)) {
        throw new Error(`Maximum batch size must be between 1 and 10 inclusive (given ${props.batchSize}) when batching window is not specified.`);
      }
      if (props.batchSize < 1 || props.batchSize > 10000) throw new Error(`Maximum batch size must be between 1 and 10000 inclusive (given ${props.batchSize})`);
    }
    if (window !== undefined && window > 300) throw new Error(`Maximum batching window must be 300 seconds or less (given ${props.maxBatchingWindow.toMinutes()} minutes)`);
    if (props.maxConcurrency !== undefined && (props.maxConcurrency < 2 || props.maxConcurrency > 1000)) {
      throw new Error('maxConcurrency must be between 2 and 1000 concurrent invocations');
    }
    this.queue = queue;
    this.props = props;
  }

  bind(fn) {
    if (this.mapping) throw new Error('This SqsEventSource is already bound to a function: make one per function');
    this.mapping = new EventSourceMapping(fn, `SqsEventSource:${nodeUniqueId(this.queue)}`, { ...this.props, eventSourceArn: this.queue.queueArn });
    this.eventSourceMappingId = token({ Ref: this.mapping.logicalId });
    this.queue.grantConsumeMessages(fn);
  }
}

// ---------------------------------------------------------------------------
// API Gateway HTTP APIs
// ---------------------------------------------------------------------------

export const HttpMethod = { ANY: 'ANY', GET: 'GET', POST: 'POST', PUT: 'PUT', PATCH: 'PATCH', DELETE: 'DELETE', OPTIONS: 'OPTIONS', HEAD: 'HEAD' };
export const CorsHttpMethod = { ...HttpMethod };

export class HttpLambdaIntegration {
  constructor(id, handler) {
    if (!(handler instanceof Function)) throw new TypeError(`HttpLambdaIntegration('${id}', …) needs a lambda.Function`);
    this.id = id;
    this.handler = handler;
  }
}

export class HttpUserPoolAuthorizer {
  constructor(id, userPool, props = {}) {
    this.id = id;
    this.userPool = userPool;
    this.clients = props.userPoolClients || [];
  }
}

export class HttpApi extends Construct {
  constructor(scope, id, props = {}) {
    super(scope, id);
    const cors = props.corsPreflight;
    this.logicalId = this.stack.addResource(this, 'AWS::ApiGatewayV2::Api', {
      Name: props.apiName || id,
      ProtocolType: 'HTTP',
      CorsConfiguration: cors ? { AllowOrigins: cors.allowOrigins, AllowMethods: cors.allowMethods, AllowHeaders: cors.allowHeaders, MaxAge: cors.maxAge?.toSeconds() } : undefined,
    });
    this.stack.addResource(this, 'AWS::ApiGatewayV2::Stage', { ApiId: { Ref: this.logicalId }, StageName: '$default', AutoDeploy: true }, { path: ['DefaultStage', 'Resource'] });
    this.apiId = token({ Ref: this.logicalId });
    this.apiEndpoint = token({ 'Fn::GetAtt': [this.logicalId, 'ApiEndpoint'] });
    this.url = `https://${this.apiId}.execute-api.${this.stack.region}.${this.stack.urlSuffix}/`;
    this.routes = [];
    this.integrations = new Map(); // one Integration resource per integration, shared by its routes
    this.authorizers = new Map(); // and one Authorizer per authorizer
    this.defaultAuthorizer = props.defaultAuthorizer;
  }

  addRoutes(options) {
    if (!options?.path?.startsWith('/')) throw new Error("Route paths must start with '/', like '/progress'");
    if (!options.integration) throw new Error('addRoutes() needs an integration, like new HttpLambdaIntegration(...)');
    const methods = options.methods || [HttpMethod.ANY];
    const integration = options.integration;
    const authorizer = options.authorizer || this.defaultAuthorizer;
    for (const method of methods) {
      const key = `${method} ${options.path}`;
      if (this.routes.includes(key)) throw new Error(`Route '${key}' already exists`);
      this.routes.push(key);
      // Construct ids like the real CDK's: the route GET--progress--{deckId}, with the integration below the first route that uses it
      const route = `${method}${options.path.replace(/\//g, '--')}`;
      if (!this.integrations.has(integration)) {
        this.integrations.set(integration, this.stack.addResource(this, 'AWS::ApiGatewayV2::Integration', {
          ApiId: { Ref: this.logicalId }, IntegrationType: 'AWS_PROXY', IntegrationUri: integration.handler.functionArn, PayloadFormatVersion: '2.0',
        }, { path: [route, integration.id, 'Resource'] }));
      }
      this.stack.addResource(this, 'AWS::Lambda::Permission', {
        Action: 'lambda:InvokeFunction', FunctionName: integration.handler.functionArn, Principal: 'apigateway.amazonaws.com',
        SourceArn: `arn:${this.stack.partition}:execute-api:${this.stack.region}:${this.stack.account}:${this.apiId}/*/*${options.path}`,
      }, { path: [route, `${integration.id}-Permission`] });
      const newAuthorizer = authorizer && !this.authorizers.has(authorizer);
      if (newAuthorizer) this.authorizers.set(authorizer, this.stack.logicalId(this, [authorizer.id, 'Resource']));
      this.stack.addResource(this, 'AWS::ApiGatewayV2::Route', {
        ApiId: { Ref: this.logicalId },
        // A route without an authorizer says so: NONE means anyone on the internet may call it
        ...(authorizer ? { AuthorizationType: 'JWT', AuthorizerId: { Ref: this.authorizers.get(authorizer) } } : { AuthorizationType: 'NONE' }),
        RouteKey: key, Target: { 'Fn::Join': ['', ['integrations/', { Ref: this.integrations.get(integration) }]] },
      }, { path: [route, 'Resource'] });
      // (after the first route that uses it, where the real CDK's template has it)
      if (newAuthorizer) {
        this.stack.addResource(this, 'AWS::ApiGatewayV2::Authorizer', {
          ApiId: { Ref: this.logicalId }, AuthorizerType: 'JWT', IdentitySource: ['$request.header.Authorization'],
          JwtConfiguration: { Audience: authorizer.clients.map((c) => c.userPoolClientId), Issuer: `https://cognito-idp.${this.stack.region}.amazonaws.com/${authorizer.userPool.userPoolId}` },
          Name: authorizer.id,
        }, { path: [authorizer.id, 'Resource'] });
      }
    }
    return this;
  }
}

// ---------------------------------------------------------------------------
// Cognito
// ---------------------------------------------------------------------------

export class UserPoolClient extends Construct {
  constructor(scope, id, props) {
    super(scope, id);
    if (!props?.userPool) throw new Error(`UserPoolClient '${id}' needs a userPool`);
    const flows = props.authFlows || {};
    this.logicalId = this.stack.addResource(this, 'AWS::Cognito::UserPoolClient', {
      UserPoolId: props.userPool.userPoolId,
      GenerateSecret: !!props.generateSecret,
      ExplicitAuthFlows: [flows.userPassword && 'ALLOW_USER_PASSWORD_AUTH', flows.userSrp && 'ALLOW_USER_SRP_AUTH', 'ALLOW_REFRESH_TOKEN_AUTH'].filter(Boolean),
      // The real construct's OAuth defaults
      AllowedOAuthFlows: ['implicit', 'code'],
      AllowedOAuthFlowsUserPoolClient: true,
      AllowedOAuthScopes: ['profile', 'phone', 'email', 'openid', 'aws.cognito.signin.user.admin'],
      CallbackURLs: ['https://example.com'],
      SupportedIdentityProviders: ['COGNITO'],
    });
    this.userPoolClientId = token({ Ref: this.logicalId });
  }
}

export class UserPool extends Construct {
  constructor(scope, id, props = {}) {
    super(scope, id);
    this.logicalId = this.stack.addResource(this, 'AWS::Cognito::UserPool', {
      UserPoolName: props.userPoolName,
      AdminCreateUserConfig: { AllowAdminCreateUserOnly: !props.selfSignUpEnabled },
      UsernameAttributes: props.signInAliases?.email ? ['email'] : undefined,
      AutoVerifiedAttributes: props.autoVerify?.email ? ['email'] : undefined,
      Policies: props.passwordPolicy ? { PasswordPolicy: { MinimumLength: props.passwordPolicy.minLength || 8 } } : undefined,
      // The real construct's defaults
      AccountRecoverySetting: { RecoveryMechanisms: [{ Name: 'verified_phone_number', Priority: 1 }, { Name: 'verified_email', Priority: 2 }] },
      EmailVerificationMessage: 'The verification code to your new account is {####}',
      EmailVerificationSubject: 'Verify your new account',
      SmsVerificationMessage: 'The verification code to your new account is {####}',
      VerificationMessageTemplate: { DefaultEmailOption: 'CONFIRM_WITH_CODE', EmailMessage: 'The verification code to your new account is {####}', EmailSubject: 'Verify your new account', SmsMessage: 'The verification code to your new account is {####}' },
    }, { deletion: props.removalPolicy || 'Retain' });
    this.userPoolId = token({ Ref: this.logicalId });
    this.userPoolArn = token({ 'Fn::GetAtt': [this.logicalId, 'Arn'] });
  }

  applyRemovalPolicy(policy) { this.stack.setRemoval(this.logicalId, policy); }

  addClient(id, props = {}) { return new UserPoolClient(this, id, { ...props, userPool: this }); }
}

// ---------------------------------------------------------------------------
// CloudFront and bucket deployments (website hosting)
// ---------------------------------------------------------------------------

export const ViewerProtocolPolicy = { REDIRECT_TO_HTTPS: 'redirect-to-https', HTTPS_ONLY: 'https-only', ALLOW_ALL: 'allow-all' };

export class S3BucketOrigin {
  constructor(bucket) { this.bucket = bucket; }
  static withOriginAccessControl(bucket) {
    if (!(bucket instanceof Bucket)) throw new TypeError('S3BucketOrigin.withOriginAccessControl() needs an s3.Bucket');
    return new S3BucketOrigin(bucket);
  }
}

export class Distribution extends Construct {
  constructor(scope, id, props) {
    super(scope, id);
    if (!props?.defaultBehavior?.origin) throw new Error(`Distribution '${id}' needs defaultBehavior: { origin: ... }`);
    const bucket = props.defaultBehavior.origin.bucket;
    const oac = this.stack.addResource(this, 'AWS::CloudFront::OriginAccessControl', {
      OriginAccessControlConfig: { Name: `${id}OAC`, OriginAccessControlOriginType: 's3', SigningBehavior: 'always', SigningProtocol: 'sigv4' },
    }, { path: ['Origin1', 'S3OriginAccessControl', 'Resource'] });
    this.logicalId = this.stack.addResource(this, 'AWS::CloudFront::Distribution', {
      DistributionConfig: {
        Enabled: true,
        DefaultRootObject: props.defaultRootObject,
        Origins: [{ Id: `${id}Origin1`, DomainName: bucket.bucketRegionalDomainName, OriginAccessControlId: { 'Fn::GetAtt': [oac, 'Id'] }, S3OriginConfig: { OriginAccessIdentity: '' } }],
        DefaultCacheBehavior: { TargetOriginId: `${id}Origin1`, ViewerProtocolPolicy: props.defaultBehavior.viewerProtocolPolicy || 'allow-all', Compress: true },
        CustomErrorResponses: props.errorResponses?.map((e) => ({ ErrorCode: e.httpStatus, ResponseCode: e.responseHttpStatus, ResponsePagePath: e.responsePagePath })),
      },
    });
    this.distributionId = token({ Ref: this.logicalId });
    this.distributionDomainName = token({ 'Fn::GetAtt': [this.logicalId, 'DomainName'] });
  }
}

export class Source {
  static asset(path) { return { asset: path }; }
}

export class BucketDeployment extends Construct {
  constructor(scope, id, props) {
    super(scope, id);
    if (!props?.sources?.length || !props.destinationBucket) throw new Error(`BucketDeployment '${id}' needs sources and destinationBucket`);
    this.stack.addResource(this, 'Custom::CDKBucketDeployment', {
      SourceObjectKeys: props.sources.map((s) => `${hash(s.asset)}.zip`),
      DestinationBucketName: props.destinationBucket.bucketName,
      DistributionId: props.distribution?.distributionId,
      DistributionPaths: props.distributionPaths,
    }, { path: ['CustomResource', 'Default'] });
  }
}

// ---------------------------------------------------------------------------
// aws-cdk-lib/assertions: Template, Match
//
// The matching rules, and the text of a failed assertion, follow the real
// library (aws-cdk-lib 2.278, Apache-2.0) line for line, so a test written
// here passes or fails the same way under `npm test` on the learner's own
// computer and says the same thing when it fails:
//  - hasResourceProperties() and hasResource() match objects partially, at
//    every depth; a list must have the same length, in the same order;
//  - inside Match.arrayWith(), Match.exact() and Match.objectEquals() a
//    plain object must match exactly;
//  - a failure prints the closest resources, with !! on the lines that differ.
// What the subset leaves out says so by name (Capture, Annotations, …).
// ---------------------------------------------------------------------------

class AssertionError extends Error {
  constructor(message) {
    super(message);
    this.name = 'AssertionError';
  }
}

const typeName = (v) => (Array.isArray(v) ? 'array' : typeof v);

export class Matcher {
  static isMatcher(x) { return !!x && x instanceof Matcher; }
}

class MatchResult {
  constructor(target) {
    this.target = target;
    this.failuresHere = new Map();
    this.inner = new Map();
    this.failCount = 0;
    this.failCost = 0;
  }

  recordFailure({ matcher, path, message, cost = 1 }) {
    const key = path.join('.');
    if (!this.failuresHere.has(key)) this.failuresHere.set(key, []);
    this.failuresHere.get(key).push({ matcher, path, message });
    this.failCount += 1;
    this.failCost += cost;
    this.failed = true;
    return this;
  }

  hasFailed() { return !!this.failed; }

  compose(id, inner) {
    if (inner.hasFailed()) {
      this.failed = true;
      this.failCount += inner.failCount;
      this.failCost += inner.failCost;
      this.inner.set(id, inner);
    }
    return this;
  }

  toHumanStrings() {
    const failures = [];
    const recurse = (x, prefix) => {
      for (const fail of [...x.failuresHere.values()].flat()) failures.push({ ...fail, path: [...prefix, ...fail.path] });
      for (const [key, inner] of x.inner.entries()) recurse(inner, [...prefix, key]);
    };
    recurse(this, []);
    return failures.map((r) => `${r.message}${r.path.length ? ` at /${r.path.join('/')}` : ''} (using ${r.matcher.name} matcher)`);
  }

  // The value that was looked at, as JSON, with a "!! what was wrong" line above each part that didn't match
  renderMismatch() {
    if (!this.hasFailed()) return '<match>';
    const parts = [];
    const indents = [];
    const jsonify = (x) => JSON.stringify(x) ?? 'undefined';
    const abridged = (x) => {
      if (Array.isArray(x)) {
        if (x.length === 0) return '[]';
        if (x.length === 1) return `[ ${abridged(x[0])} ]`;
        return x.length === 2 && x.every((e) => ['number', 'boolean', 'string'].includes(typeof e)) ? `[ ${x.map(abridged).join(', ')} ]` : '[ ... ]';
      }
      if (x && typeof x === 'object') {
        const keys = Object.keys(x);
        if (keys.length === 0) return '{}';
        return keys.length === 1 ? `{ ${JSON.stringify(keys[0])}: ${abridged(x[keys[0]])} }` : '{ ... }';
      }
      return jsonify(x);
    };
    const emit = (x) => parts.push(x.replace(/\n/g, `\n${indents.join('')}`));
    const emitFailures = (r, path, scrap) => {
      for (const fail of r.failuresHere.get(path) ?? []) emit(`!! ${fail.message}\n`);
      scrap?.delete(path);
    };
    const recurse = (r) => {
      const remaining = new Set([...r.failuresHere.keys()].filter((x) => x !== ''));
      const emitRemaining = () => {
        if (remaining.size > 0) emit('\n');
        for (const key of remaining) emitFailures(r, key);
      };
      const comparing = (inner, actual) => {
        if (inner.target !== actual) { emit(abridged(actual)); emit(' <*> '); }
        recurse(inner);
      };
      if (Array.isArray(r.target)) {
        indents.push('  ');
        emit('[\n');
        r.target.forEach((item, i) => {
          if (i > 0) emit(',\n');
          emitFailures(r, `${i}`, remaining);
          const inner = r.inner.get(`${i}`);
          if (inner) { emitFailures(inner, ''); comparing(inner, item); } else emit(abridged(item));
        });
        emitRemaining();
        indents.pop();
        emit('\n]');
        return;
      }
      if (r.target && typeof r.target === 'object') {
        indents.push('  ');
        emit('{\n');
        [...new Set([...Object.keys(r.target), ...remaining])].sort().forEach((key, n) => {
          if (n > 0) emit(',\n');
          emitFailures(r, key, remaining);
          const inner = r.inner.get(key);
          if (inner) emitFailures(inner, '');
          emit(`${jsonify(key)}: `);
          if (inner) comparing(inner, r.target[key]); else emit(abridged(r.target[key]));
        });
        emitRemaining();
        indents.pop();
        emit('\n}');
        return;
      }
      emitRemaining();
      emit(jsonify(r.target));
    };
    emitFailures(this, '');
    recurse(this);
    return parts.join('').trimEnd().replace(/^(\s+)!!/gm, (_, spaces) => `!!${spaces.substring(0, spaces.length - 2)}`);
  }
}

class AbsentMatch extends Matcher {
  constructor() { super(); this.name = 'absent'; }
  test(actual) {
    const result = new MatchResult(actual);
    if (actual !== undefined) result.recordFailure({ matcher: this, path: [], message: `Received ${actual}, but key should be absent` });
    return result;
  }
}

class LiteralMatch extends Matcher {
  constructor(name, pattern, { partialObjects = false } = {}) {
    super();
    Object.assign(this, { name, pattern, partialObjects });
    if (Matcher.isMatcher(pattern)) throw new AssertionError('LiteralMatch cannot directly contain another matcher. Remove the top-level matcher or nest it more deeply.');
  }

  test(actual) {
    if (Array.isArray(this.pattern)) return new ArrayMatch(this.name, this.pattern, { subsequence: false, partialObjects: this.partialObjects }).test(actual);
    if (typeof this.pattern === 'object') return new ObjectMatch(this.name, this.pattern, { partial: this.partialObjects }).test(actual);
    const result = new MatchResult(actual);
    if (typeof this.pattern !== typeof actual) return result.recordFailure({ matcher: this, path: [], message: `Expected type ${typeof this.pattern} but received ${typeName(actual)}` });
    if (actual !== this.pattern) result.recordFailure({ matcher: this, path: [], message: `Expected ${this.pattern} but received ${actual}` });
    return result;
  }
}

const matcherFor = (name, pattern, partialObjects) => (Matcher.isMatcher(pattern) ? pattern : new LiteralMatch(name, pattern, { partialObjects }));
const byCost = (keyOf) => (a, b) => {
  const [ak, bk] = [keyOf(a), keyOf(b)];
  for (let i = 0; i < ak.length; i++) {
    const diff = typeof ak[i] === 'number' ? ak[i] - bk[i] : ak[i].localeCompare(bk[i]);
    if (diff !== 0) return diff;
  }
  return 0;
};

class ArrayMatch extends Matcher {
  constructor(name, pattern, { subsequence = true, partialObjects = false } = {}) {
    super();
    Object.assign(this, { name, pattern, subsequence, partialObjects });
  }

  test(actual) {
    if (!Array.isArray(actual)) return new MatchResult(actual).recordFailure({ matcher: this, path: [], message: `Expected type array but received ${typeName(actual)}` });
    return this.subsequence ? this.testSubsequence(actual) : this.testFullArray(actual);
  }

  testFullArray(actual) {
    const result = new MatchResult(actual);
    let i = 0;
    for (; i < this.pattern.length && i < actual.length; i++) result.compose(`${i}`, matcherFor(this.name, this.pattern[i], this.partialObjects).test(actual[i]));
    if (i < this.pattern.length) result.recordFailure({ matcher: this, message: `Not enough elements in array (expecting ${this.pattern.length}, got ${actual.length})`, path: [`${i}`] });
    if (i < actual.length) result.recordFailure({ matcher: this, message: `Too many elements in array (expecting ${this.pattern.length}, got ${actual.length})`, path: [`${i}`] });
    return result;
  }

  // The pattern's elements must all be found, in order, with anything in between
  testSubsequence(actual) {
    const result = new MatchResult(actual);
    let patternIdx = 0;
    let actualIdx = 0;
    const tried = new Map(); // pattern index -> [[actual index, result]]
    while (patternIdx < this.pattern.length && actualIdx < actual.length) {
      const matcher = matcherFor(this.name, this.pattern[patternIdx], this.partialObjects);
      if (matcher.name === 'absent' || matcher.name === 'anyValue') throw new AssertionError(`The Matcher ${matcher.name}() cannot be nested within arrayWith()`);
      const inner = matcher.test(actual[actualIdx]);
      if (!tried.has(patternIdx)) tried.set(patternIdx, []);
      tried.get(patternIdx).push([actualIdx, inner]);
      actualIdx += 1;
      if (!inner.hasFailed()) {
        result.compose(`${actualIdx}`, inner);
        patternIdx += 1;
      }
    }
    if (patternIdx < this.pattern.length) {
      for (let done = 0; done < patternIdx; done++) {
        const found = (tried.get(done) || []).find(([, r]) => !r.hasFailed());
        if (found) result.compose(`${found[0]}`, new MatchResult(actual[found[0]]).recordFailure({ matcher: this, message: `arrayWith pattern ${done} matched here`, path: [], cost: 0 }));
      }
      const failed = [...(tried.get(patternIdx) || [])].sort(byCost(([i, r]) => [r.failCost, i]));
      if (failed.length > 0) {
        const [index, inner] = failed[0];
        result.recordFailure({ matcher: this, message: `Could not match arrayWith pattern ${patternIdx}. This is the closest match`, path: [`${index}`], cost: 0 });
        result.compose(`${index}`, inner);
      } else {
        result.recordFailure({ matcher: this, message: `Could not match arrayWith pattern ${patternIdx}. No more elements to try`, path: [`${actual.length}`] });
      }
    }
    return result;
  }
}

class ObjectMatch extends Matcher {
  constructor(name, pattern, { partial = true } = {}) {
    super();
    Object.assign(this, { name, pattern, partial });
  }

  test(actual) {
    if (typeof actual !== 'object' || Array.isArray(actual)) return new MatchResult(actual).recordFailure({ matcher: this, path: [], message: `Expected type object but received ${typeName(actual)}` });
    const result = new MatchResult(actual);
    if (!this.partial) {
      for (const key of Object.keys(actual)) if (!(key in this.pattern)) result.recordFailure({ matcher: this, path: [key], message: `Unexpected key ${key}` });
    }
    for (const [key, value] of Object.entries(this.pattern)) {
      if (!(key in actual) && !(value instanceof AbsentMatch)) {
        result.recordFailure({ matcher: this, path: [key], message: `Missing key '${key}'` });
      } else {
        result.compose(key, matcherFor(this.name, value, this.partial).test(actual[key]));
      }
    }
    return result;
  }
}

class NotMatch extends Matcher {
  constructor(pattern) { super(); this.name = 'not'; this.pattern = pattern; }
  test(actual) {
    const inner = matcherFor(this.name, this.pattern, false).test(actual);
    const result = new MatchResult(actual);
    if (inner.failCount === 0) result.recordFailure({ matcher: this, path: [], message: `Found unexpected match: ${JSON.stringify(actual, undefined, 2)}` });
    return result;
  }
}

class AnyMatch extends Matcher {
  constructor() { super(); this.name = 'anyValue'; }
  test(actual) {
    const result = new MatchResult(actual);
    if (actual == null) result.recordFailure({ matcher: this, path: [], message: 'Expected a value but found none' });
    return result;
  }
}

class StringLikeRegexpMatch extends Matcher {
  constructor(pattern) { super(); this.name = 'stringLikeRegexp'; this.pattern = pattern; }
  test(actual) {
    const result = new MatchResult(actual);
    if (typeof actual !== 'string') result.recordFailure({ matcher: this, path: [], message: `Expected a string, but got '${typeof actual}'` });
    if (!new RegExp(this.pattern, 'gm').test(actual)) result.recordFailure({ matcher: this, path: [], message: `String '${actual}' did not match pattern '${this.pattern}'` });
    return result;
  }
}

// A name the practice CDK doesn't have explains itself instead of "x is not a function"
const notIncluded = (what, has) => { throw new Error(`The practice CDK's ${what} isn't included. It has: ${has}.`); };
const explaining = (target, label, has) => new Proxy(target, {
  get(t, k, receiver) {
    if (typeof k !== 'string' || k in t || ['then', 'toJSON', 'inspect', 'constructor', 'prototype', 'name', 'length', 'caller', 'arguments'].includes(k)) return Reflect.get(t, k, receiver);
    return () => notIncluded(`${label}.${k}()`, has);
  },
});

const MATCH_HAS = 'Match.objectLike, objectEquals, arrayWith, arrayEquals, exact, absent, anyValue, stringLikeRegexp and not';
const TEMPLATE_HAS = 'Template.fromStack, fromJSON and fromString, and on a template: toJSON, resourceCountIs, resourcePropertiesCountIs, hasResourceProperties, hasResource, allResources, allResourcesProperties, findResources, getResourceId, hasOutput, findOutputs and templateMatches';

export const Match = explaining({
  absent: () => new AbsentMatch(),
  anyValue: () => new AnyMatch(),
  arrayWith: (pattern) => new ArrayMatch('arrayWith', pattern),
  arrayEquals: (pattern) => new ArrayMatch('arrayEquals', pattern, { subsequence: false }),
  exact: (pattern) => new LiteralMatch('exact', pattern, { partialObjects: false }),
  objectLike: (pattern) => new ObjectMatch('objectLike', pattern),
  objectEquals: (pattern) => new ObjectMatch('objectEquals', pattern, { partial: false }),
  not: (pattern) => new NotMatch(pattern),
  stringLikeRegexp: (pattern) => new StringLikeRegexpMatch(pattern),
}, 'Match', MATCH_HAS);

// Every entry of one template section against a pattern: the ones that match, or the three closest
const matchSection = (section, props) => {
  const matcher = Matcher.isMatcher(props) ? props : new ObjectMatch('objectLike', props);
  const matches = {};
  const failures = [];
  for (const [id, entry] of Object.entries(section)) {
    const result = matcher.test(entry);
    if (result.hasFailed()) failures.push([id, result]); else matches[id] = entry;
  }
  const analyzedCount = Object.keys(section).length;
  if (Object.keys(matches).length > 0) return { match: true, matches, analyzedCount, analyzed: section };
  failures.sort(byCost(([id, result]) => [result.failCost, id]));
  return { match: false, closest: failures.slice(0, 3), analyzedCount, analyzed: section };
};

const sectionFailure = (qualifier, result) => {
  const closest = result.closest.length === 0
    ? 'No matches found'
    : [`The ${result.closest.length} closest matches:`, ...result.closest.map(([id, r]) => `${id} :: ${r.renderMismatch()}`)].join('\n');
  return `Template has ${result.analyzedCount} ${qualifier}${result.analyzedCount > 0 ? ', but none match as expected' : ''}.\n${closest}`;
};

const mismatches = (analyzed, matches = {}) => ['The following resources do not match the given definition:', ...Object.keys(analyzed).filter((id) => !(id in matches)).map((id) => `\t${id}`)].join('\n');

const everyPath = (construct, out = []) => {
  for (const child of construct.node.children) { out.push(child.node.path); everyPath(child, out); }
  return out;
};

export class Template {
  constructor(template) {
    if (!template || typeof template !== 'object') throw new TypeError('A template is an object, like { Resources: { … } }');
    this.template = template;
    return explaining(this, 'template', TEMPLATE_HAS);
  }

  static fromStack(stack) {
    if (!(stack instanceof Stack)) throw new TypeError('Template.fromStack() needs a Stack: const template = Template.fromStack(stack);');
    // The first template taken from an app synthesizes the whole app, and the real CDK
    // refuses constructs added after that. Tests learn to build everything first.
    let app = stack;
    while (app.node.scope) app = app.node.scope;
    const paths = everyPath(app);
    if (app.synthesizedPaths) {
      const added = paths.filter((path) => !app.synthesizedPaths.includes(path));
      if (added.length) {
        const error = new Error(`Synthesis has been called multiple times and the construct tree was modified after the first synthesis (+${added[0]}) This is not allowed. Remove multple synth() calls and do not modify the construct tree after the first synth().`);
        error.name = 'ConstructTreeModifiedAfterSynth';
        throw error;
      }
    } else app.synthesizedPaths = paths;
    return new Template(JSON.parse(JSON.stringify(stack.template())));
  }

  static fromJSON(template) { return new Template(template); }
  static fromString(text) { return new Template(JSON.parse(text)); }

  toJSON() { return this.template; }

  resources(type, properties) {
    const section = Object.fromEntries(Object.entries(this.template.Resources ?? {}).filter(([, r]) => r.Type === type));
    if (!properties) return section;
    // …Properties() assertions treat a resource without Properties as one with none
    for (const [id, r] of Object.entries(section)) if (!Object.hasOwn(r, 'Properties')) section[id] = { ...r, Properties: {} };
    return section;
  }

  resourceCountIs(type, count) {
    const counted = Object.keys(this.resources(type)).length;
    if (counted !== count) throw new AssertionError(`Expected ${count} resources of type ${type} but found ${counted}`);
  }

  resourcePropertiesCountIs(type, props, count) {
    const result = matchSection(this.resources(type, !(props instanceof AbsentMatch)), new ObjectMatch('objectLike', { Properties: props }));
    const counted = result.match ? Object.keys(result.matches).length : 0;
    if (counted !== count) throw new AssertionError(`Expected ${count} resources of type ${type} but found ${counted}`);
  }

  hasResource(type, props) {
    const result = matchSection(this.resources(type), props);
    if (!result.match) throw new AssertionError(sectionFailure(`resources with type ${type}`, result));
  }

  hasResourceProperties(type, props) {
    const result = matchSection(this.resources(type, !(props instanceof AbsentMatch)), new ObjectMatch('objectLike', { Properties: props }));
    if (!result.match) throw new AssertionError(sectionFailure(`resources with type ${type}`, result));
  }

  allResources(type, props, section = this.resources(type)) {
    const result = matchSection(section, props);
    const matched = result.match ? Object.keys(result.matches).length : 0;
    if (!result.match) throw new AssertionError(`Template has ${result.analyzedCount} resource(s) with type ${type}, but none match as expected.\n${mismatches(result.analyzed)}`);
    if (result.analyzedCount > matched) throw new AssertionError(`Template has ${result.analyzedCount} resource(s) with type ${type}, but only ${matched} match as expected.\n${mismatches(result.analyzed, result.matches)}`);
  }

  allResourcesProperties(type, props) {
    this.allResources(type, new ObjectMatch('objectLike', { Properties: props }), this.resources(type, !(props instanceof AbsentMatch)));
  }

  findResources(type, props = {}) {
    const result = matchSection(this.resources(type), props);
    return result.match ? result.matches : {};
  }

  getResourceId(type, props = {}) {
    const result = matchSection(this.resources(type), props);
    if (!result.match) throw new AssertionError(sectionFailure(`resources with type ${type}`, result));
    const ids = Object.keys(result.matches);
    if (ids.length !== 1) throw new AssertionError(`Template has ${ids.length} matches, expected only one.\n  ${JSON.stringify(result.matches, undefined, 2).split('\n').join('\n  ')}`);
    return ids[0];
  }

  outputs(logicalId) {
    return Object.fromEntries(Object.entries(this.template.Outputs ?? {}).filter(([id]) => logicalId === '*' || id === logicalId));
  }

  hasOutput(logicalId, props) {
    const result = matchSection(this.outputs(logicalId), props);
    if (!result.match) throw new AssertionError(sectionFailure(`outputs named ${logicalId}`, result));
  }

  findOutputs(logicalId, props = {}) {
    const result = matchSection(this.outputs(logicalId), props);
    return result.match ? result.matches : {};
  }

  templateMatches(expected) {
    const result = (Matcher.isMatcher(expected) ? expected : new ObjectMatch('objectLike', expected)).test(this.template);
    if (result.hasFailed()) throw new AssertionError(['Template did not match as expected. The following mismatches were found:', ...result.toHumanStrings().map((line) => `\t${line}`)].join('\n'));
  }
}

// Parts of the real module the practice one leaves out: importing them works, using them explains
export class Capture {
  constructor() { notIncluded('Capture', `${TEMPLATE_HAS}. To read a value out of a template, use findResources() or getResourceId()`); }
}
export const Annotations = explaining({}, 'Annotations', TEMPLATE_HAS);

// For the practice runner: every template synthesized during a run
export const practice = {
  synths: SYNTHS,
  reset() { SYNTHS.length = 0; TOKENS.clear(); tokenCount = 0; },
};
