// The practice Python: output, errors, the console, the pretend AWS account
// and the pretend internet behave like the real things they stand in for.
import { describe, it, expect, beforeAll } from 'vitest';
import { nodePython } from './nodePython';

let py;
beforeAll(async () => { py = await nodePython(); }, 60000);

const run = async (code, { scenario = {}, probe, invoke, path = 'main.py' } = {}) => {
  await py.reset(scenario);
  return py.run({ path, files: { [path]: code }, probe, invoke });
};

describe('running code', () => {
  it('captures print output and exit codes', async () => {
    const r = await run('import sys\nprint("hello", 3 + 4)\nprint("oops", file=sys.stderr)\nsys.exit(2)');
    expect(r.stdout).toBe('hello 7\n');
    expect(r.stderr).toBe('oops\n');
    expect(r.exitCode).toBe(2);
    expect(r.error).toBeNull();
  });

  it('reports errors with the learner\'s line and a plain-English tip', async () => {
    const r = await run('teams = {"Network": 3}\nprint(teams["network"])');
    expect(r.error).toMatchObject({ type: 'KeyError', line: 2 });
    expect(r.stderr).toContain('File "main.py", line 2');
    expect(r.stderr).not.toContain('practice_sandbox');
    expect(r.transcript.some((c) => c.stream === 'tip' && c.text.includes('.get('))).toBe(true);
  });

  it('reports syntax errors before running anything', async () => {
    const r = await run('print("before")\nif True\n    print("x")');
    expect(r.error.type).toBe('SyntaxError');
    expect(r.stdout).toBe('');
  });

  it('imports the learner\'s own modules, fresh on every run', async () => {
    await py.reset({});
    let r = await py.run({ path: 'main.py', files: { 'helpers.py': 'X = 1', 'main.py': 'import helpers\nprint(helpers.X)' } });
    expect(r.stdout).toBe('1\n');
    r = await py.run({ path: 'main.py', files: { 'helpers.py': 'X = 2' } });
    expect(r.stdout).toBe('2\n');
  });

  it('reads scenario files and returns files the program wrote', async () => {
    const r = await run('with open("in.txt") as f:\n    n = len(f.read().splitlines())\nopen("out.txt", "w").write(f"{n} lines\\n")', {
      scenario: { files: { 'in.txt': 'a\nb\nc\n' } },
    });
    expect(r.files['out.txt']).toBe('3 lines\n');
  });

  it('runs a probe in the program\'s namespace without showing its output', async () => {
    const r = await run('def double(x):\n    print("called")\n    return x * 2', { probe: '[double(2), double(5)]' });
    expect(r.probe).toEqual({ value: [4, 10] });
    expect(r.stdout).toBe('');
  });

  it('keeps a probe\'s printing out of the output, even right after the program\'s own', async () => {
    const r = await run('def double(x):\n    print("called")\n    return x * 2\nprint("done")', { probe: 'double(4)' });
    expect(r.probe).toEqual({ value: 8 });
    expect(r.stdout).toBe('done\n');
  });

  it('explains that input() can\'t be used', async () => {
    const r = await run('name = input("Name? ")');
    expect(r.error.type).toBe('RuntimeError');
    expect(r.error.message).toMatch(/Put the value in a variable/);
  });
});

describe('the console', () => {
  it('shows the value of the last expression and keeps variables between cells', async () => {
    await py.reset({ setup: 'raw = "  network "' });
    let r = await py.cell({ source: 'team = raw.strip().title()\nteam' });
    expect(r.stdout).toBe("'Network'\n");
    r = await py.cell({ source: 'len(team)', probe: 'team' });
    expect(r.stdout).toBe('7\n');
    expect(r.probe.value).toBe('Network');
  });

  it('sees what a file defined after it runs', async () => {
    await py.reset({});
    await py.run({ path: 'a.py', files: { 'a.py': 'total = 41' } });
    const r = await py.cell({ source: 'total + 1' });
    expect(r.stdout).toBe('42\n');
  });

  it('forgets environment variables set in the console when the step is reset', async () => {
    await py.reset({ env: { KEEP_ME: 'yes' } });
    await py.cell({ source: 'import os\nos.environ["OPS_DAYS"] = "30"' });
    await py.reset({ env: { OTHER: '1' } });
    const r = await py.cell({ source: 'import os\nprint(os.environ.get("OPS_DAYS"), os.environ.get("KEEP_ME"), os.environ.get("OTHER"))' });
    expect(r.stdout).toBe('None None 1\n');
  });
});

const ACCOUNT = {
  aws: {
    regions: ['us-east-1', 'eu-west-1'],
    ec2: {
      'us-east-1': {
        instances: [
          { id: 'i-0aaa', state: 'running', tags: { Name: 'web' }, volumes: ['vol-01'] },
          { id: 'i-0bbb', state: 'stopped', stoppedAt: '2026-06-01T10:00:00Z', volumes: ['vol-02'] },
        ],
        volumes: [{ id: 'vol-01', size: 8, instance: 'i-0aaa' }, { id: 'vol-02', size: 30, instance: 'i-0bbb' }, { id: 'vol-03', size: 100, type: 'gp2' }],
        snapshots: [{ id: 'snap-01', size: 30, started: '2025-12-01T00:00:00Z' }],
        addresses: [{ id: 'eipalloc-01', ip: '198.51.100.7' }],
      },
    },
    publicSnapshots: 6,
    s3: { 'my-bucket': { 'a.txt': 'hello', 'docs/b.txt': 'b' } },
    sns: ['alerts'],
    dynamodb: { Orders: { key: ['order_id'], items: [{ order_id: 'A1', total: '12.50' }] } },
  },
};

describe('pretend AWS', () => {
  it('answers like boto3: nested EC2 responses, missing Tags keys, aware datetimes', async () => {
    const r = await run(`import boto3, datetime
ec2 = boto3.client('ec2')
res = ec2.describe_instances()
for r in res['Reservations']:
    for i in r['Instances']:
        print(i['InstanceId'], i['State']['Name'], 'Tags' in i, i['LaunchTime'].tzinfo is not None)
vols = ec2.describe_volumes(Filters=[{'Name': 'status', 'Values': ['available']}])['Volumes']
print([v['VolumeId'] for v in vols])
print(boto3.client('sts').get_caller_identity()['Account'])`, { scenario: ACCOUNT });
    expect(r.error).toBeNull();
    expect(r.stdout).toBe("i-0aaa running True True\ni-0bbb stopped False True\n['vol-03']\n111122223333\n");
  });

  it('includes public snapshots unless OwnerIds is set', async () => {
    const r = await run(`import boto3
ec2 = boto3.client('ec2')
print(len(ec2.describe_snapshots()['Snapshots']), len(ec2.describe_snapshots(OwnerIds=['self'])['Snapshots']))`, { scenario: ACCOUNT });
    expect(r.stdout).toBe('7 1\n');
  });

  it('validates parameters the way botocore does', async () => {
    let r = await run("import boto3\nboto3.client('s3').get_object(bucket='my-bucket', Key='a.txt')", { scenario: ACCOUNT });
    expect(r.error.type).toBe('ParamValidationError');
    expect(r.error.message).toContain('Unknown parameter in input: "bucket"');
    r = await run("import boto3\nboto3.client('ec2').describe_volumes(Filters=[{'Name': 'status', 'Values': 'available'}])", { scenario: ACCOUNT });
    expect(r.error.message).toContain('Invalid type for parameter Filters[0].Values');
    r = await run("import boto3\nboto3.client('ec2').describe_instance()", { scenario: ACCOUNT });
    expect(r.error).toMatchObject({ type: 'AttributeError', message: "'EC2' object has no attribute 'describe_instance'" });
  });

  it('raises modeled errors that are also ClientErrors', async () => {
    const r = await run(`import boto3
from botocore.exceptions import ClientError
s3 = boto3.client('s3')
try:
    s3.get_object(Bucket='my-bucket', Key='nope')
except s3.exceptions.NoSuchKey as e:
    print('NoSuchKey', isinstance(e, ClientError), e.response['Error']['Code'])
try:
    s3.head_object(Bucket='my-bucket', Key='nope')
except ClientError as e:
    print('head', e.response['Error']['Code'])
try:
    boto3.client('ec2').create_tags(Resources=['vol-03'], Tags=[{'Key': 'review', 'Value': 'yes'}], DryRun=True)
except ClientError as e:
    print(e.response['Error']['Code'])`, { scenario: ACCOUNT });
    expect(r.stdout).toBe('NoSuchKey True NoSuchKey\nhead 404\nDryRunOperation\n');
  });

  it('pages S3 listings at 1000 keys and paginators follow the tokens', async () => {
    const objects = Object.fromEntries(Array.from({ length: 1250 }, (_, n) => [`archive/${String(n).padStart(4, '0')}.csv`, 'x']));
    const r = await run(`import boto3
s3 = boto3.client('s3')
first = s3.list_objects_v2(Bucket='big', Prefix='archive/')
print(len(first['Contents']), first['IsTruncated'])
n = 0
for page in s3.get_paginator('list_objects_v2').paginate(Bucket='big', Prefix='archive/'):
    n += len(page.get('Contents', []))
print(n)
print('Contents' in s3.list_objects_v2(Bucket='big', Prefix='nothing/'))`, { scenario: { aws: { s3: { big: objects } } } });
    expect(r.stdout).toBe('1000 True\n1250\nFalse\n');
  });

  it('stores DynamoDB numbers as Decimal, refuses floats, and checks conditions', async () => {
    const r = await run(`import boto3
from decimal import Decimal
from boto3.dynamodb.conditions import Attr
table = boto3.resource('dynamodb').Table('Orders')
try:
    table.put_item(Item={'order_id': 'B2', 'total': 9.99})
except TypeError as e:
    print('float:', e)
table.put_item(Item={'order_id': 'B2', 'total': Decimal('9.99'), 'qty': 3})
print(repr(table.get_item(Key={'order_id': 'B2'})['Item']['qty']))
print('Item' in table.get_item(Key={'order_id': 'ZZ'}))
try:
    table.put_item(Item={'order_id': 'A1', 'total': Decimal('1')}, ConditionExpression='attribute_not_exists(order_id)')
except table.meta.client.exceptions.ConditionalCheckFailedException:
    print('duplicate kept out')
table.put_item(Item={'order_id': 'C3', 'total': Decimal('5')}, ConditionExpression=Attr('order_id').not_exists())`, { scenario: ACCOUNT });
    expect(r.stdout).toBe("float: Float types are not supported. Use Decimal types instead.\nDecimal('3')\nFalse\nduplicate kept out\n");
    expect(r.aws.dynamodb.Orders.map((i) => i.order_id).sort()).toEqual(['A1', 'B2', 'C3']);
    expect(r.aws.dynamodb.Orders.find((i) => i.order_id === 'A1').total).toBe('12.50');
  });

  it('refuses a number with more digits than DynamoDB stores, as boto3 does: a Decimal made from a float', async () => {
    const r = await run(`import boto3
from decimal import Decimal
table = boto3.resource('dynamodb').Table('Orders')
def put(order_id, total):
    try:
        table.put_item(Item={'order_id': order_id, 'total': total})
        return 'stored'
    except Exception as e:
        return type(e).__name__
print(put('D1', Decimal('0.1')), put('D2', Decimal('1.2345678901234567890123456789012345678')))
print(put('D3', Decimal('1.23456789012345678901234567890123456789')), put('D4', Decimal('1e200')))
table.put_item(Item={'order_id': 'D5', 'total': Decimal(0.1)})`, { scenario: ACCOUNT });
    expect(r.stdout).toBe('stored stored\nInexact Overflow\n');
    expect(r.error).toMatchObject({ type: 'Inexact', line: 12 });
    expect(r.transcript.some((c) => c.stream === 'tip' && c.text.includes('Make it from text'))).toBe(true);
    expect(r.aws.dynamodb.Orders.map((i) => i.order_id).sort()).toEqual(['A1', 'D1', 'D2']);
  });

  it('lets a check try things on a fresh account, then puts back what the program left', async () => {
    const r = await run(`import boto3
from decimal import Decimal
table = boto3.resource('dynamodb').Table('Orders')
s3 = boto3.client('s3')
table.put_item(Item={'order_id': 'B2', 'total': Decimal('3')})
s3.put_object(Bucket='my-bucket', Key='mine.txt', Body='kept')`, {
      scenario: ACCOUNT,
      probe: `import practice
_now = practice.aws.checkpoint()
practice.aws.restore()
_fresh = [len(practice.aws.CALLS), sorted(i['order_id'] for i in table.scan()['Items']), 'mine.txt' in practice.aws.STATE['s3']['my-bucket']]
table.put_item(Item={'order_id': 'FROM-THE-CHECK', 'total': Decimal('1')})
s3.put_object(Bucket='my-bucket', Key='check.txt', Body='gone again')
practice.aws.restore(_now)
RESULT = {'fresh': _fresh, 'after': sorted(i['order_id'] for i in table.scan()['Items'])}`,
    });
    expect(r.error).toBeNull();
    expect(r.probe).toEqual({ value: { fresh: [0, ['A1'], false], after: ['A1', 'B2'] } });
    expect(r.aws.dynamodb.Orders.map((i) => i.order_id).sort()).toEqual(['A1', 'B2']);
    expect(Object.keys(r.aws.s3['my-bucket'])).toContain('mine.txt');
    expect(Object.keys(r.aws.s3['my-bucket'])).not.toContain('check.txt');
    // the program's own two calls, and the scan that looked after the restore
    expect(r.aws.calls.map((c) => c.op)).toEqual(['put_item', 'put_object', 'scan']);
  });

  it('publishes to SNS with the real subject rules', async () => {
    const r = await run(`import boto3
sns = boto3.client('sns')
arn = 'arn:aws:sns:us-east-1:111122223333:alerts'
sns.publish(TopicArn=arn, Subject='Site down', Message='api is 503')
try:
    sns.publish(TopicArn=arn, Subject='two\\nlines', Message='x')
except sns.exceptions.InvalidParameterException as e:
    print(e.response['Error']['Code'])
try:
    sns.publish(TopicArn=arn + 'x', Message='x')
except sns.exceptions.NotFoundException:
    print('no topic')`, { scenario: ACCOUNT });
    expect(r.stdout).toBe('InvalidParameter\nno topic\n');
    expect(r.aws.sns['arn:aws:sns:us-east-1:111122223333:alerts'].messages).toHaveLength(1);
  });

  it('refuses regions that are not opted in and services it does not have', async () => {
    let r = await run("import boto3\nboto3.client('ec2', region_name='af-south-1').describe_instances()", { scenario: ACCOUNT });
    expect(r.error.message).toContain('AuthFailure');
    r = await run("import boto3\nboto3.client('rds')", { scenario: ACCOUNT });
    expect(r.error.type).toBe('PracticeAccountError');
  });
});

describe('pretend Amazon Bedrock', () => {
  const TICKET = 'Ticket: HD-9001\\nSubject: VPN drops every 10 minutes\\nFrom: ana.ruiz@example.com\\n\\nHi team, since this morning the VPN disconnects every ten minutes when I work from home. I have a client demo at 3 pm and cannot work like this. Thanks!';
  const HEAD = `import boto3, json, time
from botocore.exceptions import ClientError
from botocore.config import Config
bedrock = boto3.client('bedrock-runtime')
MODEL = 'amazon.nova-micro-v1:0'
TICKET = "${TICKET}"
def ask(text, model=MODEL, client=bedrock, **kwargs):
    return client.converse(modelId=model, messages=[{'role': 'user', 'content': [{'text': text}]}], **kwargs)
def code_of(fn):
    try:
        fn()
        return 'ok'
    except ClientError as e:
        return e.response['Error']['Code']
`;
  const model = (bedrock) => ({ aws: { bedrock } });

  it('answers converse() in the real response shape, with a reply worked out from the prompt', async () => {
    const r = await run(`${HEAD}
r = ask('Summarize this help desk ticket in one sentence:\\n\\n' + TICKET)
print(sorted(k for k in r if k != 'ResponseMetadata'))
print(r['output']['message']['role'], '|', r['output']['message']['content'][0]['text'])
print(r['stopReason'], r['usage'], r['metrics'], r['ResponseMetadata']['HTTPStatusCode'], r['ResponseMetadata']['RetryAttempts'])
again = ask('Summarize this help desk ticket in one sentence:\\n\\n' + TICKET, inferenceConfig={'temperature': 0.1})
print(again['output']['message']['content'][0]['text'] == r['output']['message']['content'][0]['text'])
print(ask('What is the capital of France?')['output']['message']['content'][0]['text'][:23])`, { scenario: {} });
    expect(r.error).toBeNull();
    expect(r.stdout).toBe(`['metrics', 'output', 'stopReason', 'usage']
assistant | VPN drops every 10 minutes: Since this morning the VPN disconnects every ten minutes when I work from home.
end_turn {'inputTokens': 71, 'outputTokens': 27, 'totalTokens': 98} {'latencyMs': 395} 200 0
True
I'm the practice model:
`);
    const [call] = r.aws.bedrock.calls;
    expect(call).toMatchObject({ modelId: 'amazon.nova-micro-v1:0', region: 'us-east-1', attempts: 1, error: null, stopReason: 'end_turn', inputTokens: 71, outputTokens: 27 });
    expect(call.user).toContain('HD-9001');
    expect(call.reply).toContain('VPN drops every 10 minutes');
  });

  it('returns JSON when the prompt asks for it, and cuts the reply off at maxTokens', async () => {
    const r = await run(`${HEAD}
system = [{'text': 'Reply with JSON only, with the keys summary, category and urgency.'}]
r = ask(f'<ticket>\\n{TICKET}\\n</ticket>', system=system, inferenceConfig={'maxTokens': 200, 'temperature': 0.2})
print(json.loads(r['output']['message']['content'][0]['text']))
cut = ask(f'<ticket>\\n{TICKET}\\n</ticket>', system=system, inferenceConfig={'maxTokens': 12})
print(cut['stopReason'], cut['usage']['outputTokens'], len(cut['output']['message']['content'][0]['text']))
print(ask('<ticket>Subject: New starter\\n\\nPlease create an account and a laptop for Maya, who starts next month. No rush.</ticket>', system=system)['output']['message']['content'][0]['text'])`, { scenario: {} });
    expect(r.error).toBeNull();
    expect(r.stdout).toBe(`{'summary': 'VPN drops every 10 minutes: Since this morning the VPN disconnects every ten minutes when I work from home.', 'category': 'Network', 'urgency': 'high'}
max_tokens 12 48
{"summary": "New starter: Please create an account and a laptop for Maya, who starts next month.", "category": "Accounts", "urgency": "low"}
`);
  });

  it('changes the wording when the same text is sent again at a high temperature, never at a low one', async () => {
    const r = await run(`${HEAD}
prompt = 'Summarize this ticket:\\n\\n' + TICKET
warm = {ask(prompt, inferenceConfig={'temperature': 0.9})['output']['message']['content'][0]['text'] for _ in range(3)}
cool = {ask(prompt, inferenceConfig={'temperature': 0.2})['output']['message']['content'][0]['text'] for _ in range(3)}
print(len(warm), len(cool))`, { scenario: {} });
    expect(r.stdout).toBe('3 1\n');
  });

  it('gets JSON wrong in the ways a scenario asks for', async () => {
    const r = await run(`${HEAD}
system = [{'text': 'Reply with JSON only.'}]
for ticket_id in ['HD-1', 'HD-2', 'HD-3', 'HD-4', 'HD-5', 'HD-6']:
    text = ask(f'<ticket>\\nTicket: {ticket_id}\\n{TICKET}\\n</ticket>', system=system)['output']['message']['content'][0]['text']
    try:
        print(ticket_id, sorted(json.loads(text).items())[2][1])
    except ValueError:
        print(ticket_id, 'not JSON:', text[:11].replace('\\n', ' '), '...', text[-12:].replace('\\n', ' '))`, {
      scenario: model({ quirks: [
        { match: 'HD-2', style: 'fenced' }, { match: 'HD-3', style: 'prose' }, { match: 'HD-4', style: 'invalid' },
        { match: 'HD-5', style: 'wrong-value' }, { match: 'HD-6', style: { text: 'I cannot help with that.' } },
      ] }),
    });
    expect(r.stdout).toBe(`HD-1 high
HD-2 not JSON: \`\`\`json {   ... "high" } \`\`\`
HD-3 not JSON: Here is the ... ything else.
HD-4 not JSON: {"summary": ... y": "high",}
HD-5 critical
HD-6 not JSON: I cannot he ... p with that.
`);
  });

  it('refuses requests the way the service does: model IDs, inference profiles, long input, bad values', async () => {
    const r = await run(`${HEAD}
west = boto3.client('bedrock-runtime', region_name='us-west-2')
print(code_of(lambda: ask(TICKET, model='amazon.nova-micro-v9:0')))
print(code_of(lambda: ask(TICKET, client=west)))
print(code_of(lambda: ask(TICKET, model='us.amazon.nova-micro-v1:0', client=west)))
print(code_of(lambda: ask(TICKET, model='arn:aws:bedrock:us-east-1::foundation-model/amazon.nova-micro-v1:0')))
print(code_of(lambda: ask(TICKET, model='eu.amazon.nova-micro-v1:0')))
print(code_of(lambda: ask('ERROR disk full\\n' * 40000)))
print(code_of(lambda: ask(TICKET, inferenceConfig={'temperature': 1.5})))
print(code_of(lambda: ask(TICKET, model='amazon.nova-lite-v1:0')))
print(code_of(lambda: bedrock.converse(modelId=MODEL, messages=[{'role': 'assistant', 'content': [{'text': 'Hello'}]}])))
try:
    ask(TICKET, client=west)
except bedrock.exceptions.ValidationException as e:
    print(e.response['ResponseMetadata']['HTTPStatusCode'], e.response['Error']['Message'])
try:
    ask('ERROR disk full\\n' * 40000)
except ClientError as e:
    print(e)`, { scenario: model({ denied: ['amazon.nova-lite-v1:0'] }) });
    expect(r.stdout).toBe(`ValidationException
ValidationException
ok
ok
ValidationException
ValidationException
ValidationException
AccessDeniedException
ValidationException
400 Invocation of model ID amazon.nova-micro-v1:0 with on-demand throughput isn't supported. Retry your request with the ID or ARN of an inference profile that contains this model.
An error occurred (ValidationException) when calling the Converse operation: Input is too long for requested model.
`);
    expect(r.aws.bedrock.calls.filter((c) => c.error).length).toBe(9);
  });

  it('checks parameters before sending, like botocore', async () => {
    let r = await run(`${HEAD}\nbedrock.converse(modelId=MODEL, messages=[{'role': 'user', 'content': 'hello'}])`, { scenario: {} });
    expect(r.error.type).toBe('ParamValidationError');
    expect(r.error.message).toContain("Invalid type for parameter messages[0].content, value: 'hello', type: <class 'str'>, valid types: <class 'list'>, <class 'tuple'>");
    r = await run(`${HEAD}\nbedrock.converse(modelId=MODEL, system='Be brief.', messages=[{'role': 'user', 'content': [{'txt': 'hello'}]}], inferenceConfig={'max_tokens': 50, 'maxTokens': 0})`, { scenario: {} });
    expect(r.error.message).toContain('Unknown parameter in messages[0].content[0]: "txt", must be one of: text, image');
    expect(r.error.message).toContain("Invalid type for parameter system, value: 'Be brief.'");
    expect(r.error.message).toContain('Unknown parameter in inferenceConfig: "max_tokens", must be one of: maxTokens, temperature, topP, stopSequences');
    expect(r.error.message).toContain('Invalid value for parameter inferenceConfig.maxTokens, value: 0, valid min value: 1');
    expect(r.aws.bedrock.calls).toEqual([]);
    r = await run(`${HEAD}\nbedrock.invoke_model(modelId=MODEL, body='{}')`, { scenario: {} });
    expect(r.error).toMatchObject({ type: 'PracticeAccountError' });
    expect(r.error.message).toContain('Use converse()');
  });

  it('retries throttling like the SDK (3 tries by default), then raises with RetryAttempts', async () => {
    const r = await run(`${HEAD}
start = time.monotonic()
try:
    ask(TICKET)
except bedrock.exceptions.ThrottlingException as e:
    print(e.response['Error']['Code'], e.response['ResponseMetadata']['HTTPStatusCode'], e.response['ResponseMetadata']['RetryAttempts'], isinstance(e, ClientError))
print(round(time.monotonic() - start))
r = ask(TICKET)
print(r['ResponseMetadata']['RetryAttempts'], r['stopReason'])
patient = boto3.client('bedrock-runtime', config=Config(retries={'total_max_attempts': 6, 'mode': 'standard'}))
print(ask('Second ticket, the same trouble: ' + TICKET, client=patient)['ResponseMetadata']['RetryAttempts'])
print(code_of(lambda: ask('Third ticket: ' + TICKET, client=boto3.client('bedrock-runtime', config=Config(retries={'max_attempts': 0})))))`, {
      scenario: model({ faults: [
        { code: 'ThrottlingException', times: 4, match: 'HD-9001' },
        { code: 'ServiceUnavailableException', times: 5, match: 'Second ticket' },
        { code: 'InternalServerException', times: 1, match: 'Third ticket' },
      ] }),
    });
    expect(r.error).toBeNull();
    // 3 throttled tries (waiting 1 s and 2 s), then one more throttled try and a good one
    expect(r.stdout).toBe('ThrottlingException 429 2 True\n3\n1 end_turn\n5\nInternalServerException\n');
    expect(r.aws.bedrock.calls.map((c) => c.attempts)).toEqual([3, 2, 6, 1]);
    expect(r.aws.bedrock.attempts).toBe(12);
    expect(r.web.slept).toBe(0); // the SDK's own waits aren't the program's time.sleep()
  });

  it('never retries what trying again cannot fix, and lets a check change the failures', async () => {
    const r = await run(`${HEAD}
import practice
print(code_of(lambda: ask(TICKET)), practice.aws.STATE['bedrock']['log'][-1]['attempts'])
practice.aws.bedrock_set(faults=[{'code': 'ModelTimeoutException', 'times': -1}])
print(code_of(lambda: ask(TICKET)), code_of(lambda: ask(TICKET)), practice.aws.STATE['bedrock']['log'][-1]['attempts'])
practice.aws.bedrock_set()
print(code_of(lambda: ask(TICKET)))`, { scenario: model({ faults: [{ code: 'AccessDeniedException', times: -1 }] }) });
    expect(r.stdout).toBe('AccessDeniedException 1\nModelTimeoutException ModelTimeoutException 1\nok\n');
  });

  it('lets a scenario add a model and choose which attempts fail', async () => {
    const r = await run(`${HEAD}
once = boto3.client('bedrock-runtime', config=Config(retries={'total_max_attempts': 1}))
print([code_of(lambda: ask(TICKET, client=once)) for _ in range(5)])
print(code_of(lambda: ask(TICKET, model='acme.tiny-v1:0')), code_of(lambda: ask('Summarize: the printer on floor three jams.', model='acme.tiny-v1:0')))`, {
      scenario: model({ models: { 'acme.tiny-v1:0': { contextWindow: 20 } }, faults: [{ code: 'ThrottlingException', after: 1, times: 3, match: 'HD-9001' }] }),
    });
    expect(r.stdout).toBe("['ok', 'ThrottlingException', 'ThrottlingException', 'ThrottlingException', 'ok']\nValidationException ok\n");
  });

  it('takes model time off the practice clock, so a Lambda function can run out of it', async () => {
    const r = await run(`import boto3
bedrock = boto3.client('bedrock-runtime')
def lambda_handler(event, context):
    left = []
    for n in range(3):
        bedrock.converse(modelId='amazon.nova-micro-v1:0', messages=[{'role': 'user', 'content': [{'text': 'Ticket %d: the printer on floor three is jammed again and nobody can print the payroll run.' % n}]}])
        left.append(round(context.get_remaining_time_in_millis() / 1000, 1))
    return {'left': left}`,
    { path: 'lambda_function.py', invoke: { event: {}, timeout: 5 }, scenario: model({ latencyMs: 2500 }) });
    expect(r.invoke.response).toEqual({ left: [2.5, 0, 0] });
    expect(r.invoke.error).toMatchObject({ type: 'Sandbox.Timedout' });
    expect(r.stderr).toContain('Task timed out after 5.00 seconds');
  });
  it('refuses calls botocore would never send: positional arguments, unknown, missing and mistyped parameters', async () => {
    let r = await run(`${HEAD}\nbedrock.converse(MODEL, [])`, { scenario: {} });
    expect(r.error).toMatchObject({ type: 'TypeError', message: 'converse() only accepts keyword arguments.' });
    r = await run(`${HEAD}\nbedrock.converse(messages=[], max_tokens=50)`, { scenario: {} });
    expect(r.error.type).toBe('ParamValidationError');
    expect(r.error.message).toContain('Missing required parameter in input: "modelId"');
    expect(r.error.message).toContain('Unknown parameter in input: "max_tokens", must be one of: modelId, messages, system, inferenceConfig');
    r = await run(`${HEAD}\nbedrock.converse(modelId=MODEL, messages=[{'content': [{'text': 5}]}, 'hello'], system=['Be brief.'], inferenceConfig={'maxTokens': 200.0, 'temperature': '0.2', 'topP': -1, 'stopSequences': '.'})`, { scenario: {} });
    for (const problem of [
      'Missing required parameter in messages[0]: "role"',
      "Invalid type for parameter messages[0].content[0].text, value: 5, type: <class 'int'>, valid types: <class 'str'>",
      "Invalid type for parameter messages[1], value: 'hello', type: <class 'str'>, valid types: <class 'dict'>",
      "Invalid type for parameter system[0], value: 'Be brief.', type: <class 'str'>, valid types: <class 'dict'>",
      "Invalid type for parameter inferenceConfig.maxTokens, value: 200.0, type: <class 'float'>, valid types: <class 'int'>",
      "Invalid type for parameter inferenceConfig.temperature, value: '0.2', type: <class 'str'>",
      'Invalid value for parameter inferenceConfig.topP, value: -1, valid min value: 0',
      "Invalid type for parameter inferenceConfig.stopSequences, value: '.', type: <class 'str'>, valid types: <class 'list'>, <class 'tuple'>",
    ]) expect(r.error.message).toContain(problem);
    expect(r.aws.bedrock.calls).toEqual([]);
    r = await run(`${HEAD}\nbedrock.count_tokens(modelId=MODEL, input={})`, { scenario: {} });
    expect(r.error.message).toContain('response["usage"]');
    r = await run(`${HEAD}\nboto3.client('bedrock-runtime', region_name='mars-east-1').converse(modelId=MODEL, messages=[])`, { scenario: {} });
    expect(r.error.type).toBe('EndpointConnectionError');
  });

  it('refuses a conversation the service cannot use, each with its own message', async () => {
    const r = await run(`${HEAD}
def why(**kwargs):
    try:
        bedrock.converse(modelId=MODEL, **kwargs)
        return 'ok'
    except ClientError as e:
        return e.response['Error']['Code'] + ': ' + e.response['Error']['Message'][:58]
user = lambda text: {'role': 'user', 'content': [{'text': text}]}
print(why())
print(why(messages=[]))
print(why(messages=[{'role': 'user', 'content': []}]))
print(why(messages=[user('   ')]))
print(why(messages=[user('Summarize this:'), user(TICKET)]))
print(why(messages=[{'role': 'User', 'content': [{'text': TICKET}]}]))
print(why(messages=[user(TICKET)], inferenceConfig={'maxTokens': 20000}))
print(why(messages=[user(TICKET)], inferenceConfig={'topP': 2}))
print(why(messages=[user(TICKET)], inferenceConfig={'maxTokens': 10000, 'topP': 1, 'temperature': 0}))`, { scenario: {} });
    expect(r.stdout).toBe(`ValidationException: A conversation must start with a user message. Try again w
ValidationException: A conversation must start with a user message. Try again w
ValidationException: The content field in the Message object at messages.0 is e
ValidationException: The text field in the ContentBlock object at messages.0.co
ValidationException: A conversation must alternate between user and assistant r
ValidationException: 1 validation error detected: Value 'User' at 'messages.1.m
ValidationException: The maximum tokens you requested exceeds the model limit o
ValidationException: 1 validation error detected: Value '2' at 'inferenceConfig
ok
`);
    expect(r.aws.bedrock.calls.map((c) => c.error)).toEqual([...Array(8).fill('ValidationException'), null]);
  });

  it('reads a system message, earlier turns and several text blocks, and stops at a stop sequence', async () => {
    const r = await run(`${HEAD}
user = lambda text: {'role': 'user', 'content': [{'text': text}]}
text = lambda r: r['output']['message']['content'][0]['text']
r = bedrock.converse(modelId=MODEL, messages=[{'role': 'system', 'content': [{'text': 'Reply with JSON only.'}]}, user(f'<ticket>{TICKET}</ticket>')])
print(sorted(json.loads(text(r))))
r = bedrock.converse(modelId=MODEL, messages=[user('Hello'), {'role': 'assistant', 'content': [{'text': 'Send me a ticket.'}]}, user(TICKET)], inferenceConfig={'temperature': 0})
print(text(r)[:26], '|', r['usage'])
r = bedrock.converse(modelId=MODEL, messages=[{'role': 'user', 'content': [{'text': 'Summarize this ticket:'}, {'text': TICKET}]}], inferenceConfig={'temperature': 0})
print(text(r)[:26])
r = bedrock.converse(modelId=MODEL, messages=[user(TICKET)], inferenceConfig={'temperature': 0, 'stopSequences': ['never there', ' when', ':']})
print(text(r), '|', r['stopReason'], r['usage']['outputTokens'])
r = bedrock.converse(modelId=MODEL, messages=[user(TICKET)], inferenceConfig={'temperature': 0, 'stopSequences': ['never there']})
print(r['stopReason'])`, { scenario: {} });
    expect(r.error).toBeNull();
    expect(r.stdout).toBe(`['category', 'summary', 'urgency']
VPN drops every 10 minutes | {'inputTokens': 65, 'outputTokens': 27, 'totalTokens': 92}
VPN drops every 10 minutes
VPN drops every 10 minutes | stop_sequence 7
end_turn
`);
  });

  it('takes inference profiles by ID and by ARN, from the Regions of their geography only', async () => {
    const r = await run(`${HEAD}
def where(region, model):
    return code_of(lambda: ask(TICKET, model=model, client=boto3.client('bedrock-runtime', region_name=region)))
print(where('eu-west-1', MODEL), where('eu-west-1', 'eu.' + MODEL), where('eu-west-1', 'us.' + MODEL))
print(where('eu-west-2', MODEL), where('us-east-2', MODEL), where('us-east-2', 'us.' + MODEL))
print(where('us-east-1', 'arn:aws:bedrock:us-east-1:111122223333:inference-profile/us.' + MODEL), where('us-east-1', 'global.' + MODEL))
print(where('us-east-1', 'anthropic.claude-3-haiku-20240307-v1:0'), where('us-east-1', ''))`, { scenario: { aws: { regions: ['us-east-1', 'us-east-2', 'eu-west-1', 'eu-west-2'] } } });
    expect(r.stdout).toBe(`ValidationException ok ValidationException
ok ValidationException ok
ok ValidationException
ValidationException ValidationException
`);
  });

  it('counts attempts as Config says: max_attempts are retries, legacy mode tries five times', async () => {
    const r = await run(`${HEAD}
def retries(**settings):
    client = boto3.client('bedrock-runtime', config=Config(retries=settings)) if settings else boto3.client('bedrock-runtime')
    try:
        ask(TICKET, client=client)
    except ClientError as e:
        return e.response['ResponseMetadata']['RetryAttempts']
print(retries(), retries(mode='standard'), retries(mode='legacy'), retries(max_attempts=4), retries(max_attempts=0), retries(total_max_attempts=1), retries(total_max_attempts=7, max_attempts=1))`, {
      scenario: model({ faults: [{ code: 'ThrottlingException', times: -1 }] }),
    });
    expect(r.stdout).toBe('2 2 4 4 0 0 6\n');
    expect(r.aws.bedrock.attempts).toBe(3 + 3 + 5 + 5 + 1 + 1 + 7);
  });

  it('lets a check use its own failures and start the scenario\'s again afterwards', async () => {
    const r = await run(`${HEAD}
print(code_of(lambda: ask(TICKET)))`, {
      scenario: model({ faults: [{ code: 'ThrottlingException', times: 4 }] }),
      probe: `import practice
_now = practice.aws.checkpoint()
practice.aws.bedrock_set(faults=[{"code": "AccessDeniedException", "times": -1, "message": "Not today."}], quirks=[{"match": "HD-9001", "style": "prose"}])
try:
    ask(TICKET)
except ClientError as e:
    _said = e.response["Error"]["Message"]
practice.aws.restore(_now)
_left = len(practice.aws.STATE["bedrock"]["log"])
practice.aws.restore()
RESULT = [_said, _left, len(practice.aws.STATE["bedrock"]["log"]), code_of(lambda: ask(TICKET)), code_of(lambda: ask(TICKET))]`,
    });
    expect(r.stdout).toBe('ThrottlingException\n');
    // back at the start, the four throttled attempts come again: one call fails (3 tries), the next gets through
    expect(r.probe).toEqual({ value: ['Not today.', 1, 0, 'ThrottlingException', 'ok'] });
  });
});

describe('pretend Amazon SQS', () => {
  const QUEUES = { aws: { sqs: { jobs: { messages: ['one', 'two', 'three'] } } } };
  const HEAD = 'import boto3, json, time\nfrom botocore.exceptions import ClientError, ParamValidationError\nsqs = boto3.client("sqs")\n';
  const lines = (r) => r.stdout.trim().split('\n');

  it('creates queues, finds them by name and lists them, with boto3\'s response shapes', async () => {
    const r = await run(`${HEAD}
made = sqs.create_queue(QueueName="orders", Attributes={"VisibilityTimeout": "45"})
print(sorted(made), made["ResponseMetadata"]["HTTPStatusCode"], made["ResponseMetadata"]["HTTPHeaders"]["content-type"])
url = sqs.get_queue_url(QueueName="orders")["QueueUrl"]
print(url)
print(sqs.create_queue(QueueName="orders", Attributes={"VisibilityTimeout": "45"})["QueueUrl"] == url)
print(sqs.list_queues()["QueueUrls"], "QueueUrls" in sqs.list_queues(QueueNamePrefix="zzz"))
print("Attributes" in sqs.get_queue_attributes(QueueUrl=url))
attrs = sqs.get_queue_attributes(QueueUrl=url, AttributeNames=["All"])["Attributes"]
print(attrs["QueueArn"], attrs["VisibilityTimeout"], attrs["MessageRetentionPeriod"], attrs["MaximumMessageSize"], attrs["ReceiveMessageWaitTimeSeconds"])
print(sqs.get_queue_attributes(QueueUrl=url, AttributeNames=["ApproximateNumberOfMessages"])["Attributes"])
print([p["QueueUrls"] for p in sqs.get_paginator("list_queues").paginate()])
sqs.delete_queue(QueueUrl=url)
print("QueueUrls" in sqs.list_queues())`);
    expect(r.error).toBeNull();
    const url = 'https://sqs.us-east-1.amazonaws.com/111122223333/orders';
    expect(lines(r)).toEqual([
      "['QueueUrl', 'ResponseMetadata'] 200 application/x-amz-json-1.0", url, 'True', `['${url}'] False`, 'False',
      'arn:aws:sqs:us-east-1:111122223333:orders 45 345600 1048576 0', "{'ApproximateNumberOfMessages': '0'}", `[['${url}']]`, 'False',
    ]);
  });

  it('sends and receives: IDs, MD5 of the body, receipt handles, and attributes only when asked for', async () => {
    const r = await run(`${HEAD}
url = sqs.get_queue_url(QueueName="jobs")["QueueUrl"]
sent = sqs.send_message(QueueUrl=url, MessageBody="four")
print(sorted(sent), sent["MD5OfMessageBody"])
got = sqs.receive_message(QueueUrl=url)["Messages"]
print(len(got), sorted(got[0]), got[0]["Body"], got[0]["MD5OfBody"])
more = sqs.receive_message(QueueUrl=url, MaxNumberOfMessages=10, MessageSystemAttributeNames=["All"])["Messages"]
print([m["Body"] for m in more], more[-1]["MessageId"] == sent["MessageId"])
print(sorted(more[0]["Attributes"]), more[0]["Attributes"]["ApproximateReceiveCount"])
print("Messages" in sqs.receive_message(QueueUrl=url, MaxNumberOfMessages=10))
print(sqs.get_queue_attributes(QueueUrl=url, AttributeNames=["ApproximateNumberOfMessages", "ApproximateNumberOfMessagesNotVisible"])["Attributes"])`, { scenario: QUEUES });
    expect(r.error).toBeNull();
    expect(lines(r)).toEqual([
      "['MD5OfMessageBody', 'MessageId', 'ResponseMetadata'] 8cbad96aced40b3838dd9f07f6ef5772",
      "1 ['Body', 'MD5OfBody', 'MessageId', 'ReceiptHandle'] one f97c5d29941bfb1b2fdab0874906ab82",
      "['two', 'three', 'four'] True",
      "['ApproximateFirstReceiveTimestamp', 'ApproximateReceiveCount', 'SenderId', 'SentTimestamp'] 1",
      'False',
      "{'ApproximateNumberOfMessages': '0', 'ApproximateNumberOfMessagesNotVisible': '4'}",
    ]);
    expect(r.aws.sqs.jobs).toMatchObject({ visible: 0, inflight: 4, sent: 1, received: 4, deleted: 0 });
    expect(r.aws.sqs.jobs.messages.map((m) => [m.body, m.receives, m.visible])).toEqual([
      ['one', 1, false], ['two', 1, false], ['three', 1, false], ['four', 1, false]]);
    expect(r.aws.calls.filter((c) => c.service === 'sqs').map((c) => c.op)).toEqual(
      ['get_queue_url', 'send_message', 'receive_message', 'receive_message', 'receive_message', 'get_queue_attributes']);
  });

  it('hides a received message for the visibility timeout, on the practice clock, then hands it out again with a new handle', async () => {
    const r = await run(`${HEAD}
url = sqs.get_queue_url(QueueName="jobs")["QueueUrl"]
def take(**more):
    return sqs.receive_message(QueueUrl=url, MaxNumberOfMessages=10, MessageSystemAttributeNames=["ApproximateReceiveCount"], **more).get("Messages", [])
first = take()
print(len(first), len(take()))
time.sleep(29)
print(len(take()))
time.sleep(2)
again = take()
print([(m["Body"], m["Attributes"]["ApproximateReceiveCount"]) for m in again], again[0]["ReceiptHandle"] != first[0]["ReceiptHandle"])
sqs.delete_message(QueueUrl=url, ReceiptHandle=first[0]["ReceiptHandle"])   # an old handle: no error, nothing deleted
sqs.delete_message(QueueUrl=url, ReceiptHandle=again[0]["ReceiptHandle"])
sqs.change_message_visibility(QueueUrl=url, ReceiptHandle=again[1]["ReceiptHandle"], VisibilityTimeout=0)
print([m["Body"] for m in take(VisibilityTimeout=5)])
started = time.time()
print([m["Body"] for m in take(WaitTimeSeconds=20)], round(time.time() - started))   # long polling: back as soon as one is visible
started = time.time()
print(take(WaitTimeSeconds=10), round(time.time() - started))                       # nothing arrives: the whole wait
try:
    sqs.change_message_visibility(QueueUrl=url, ReceiptHandle=first[2]["ReceiptHandle"], VisibilityTimeout=60)
except sqs.exceptions.MessageNotInflight as e:
    print(e.response["Error"]["Code"])`, { scenario: QUEUES });
    expect(r.error).toBeNull();
    expect(lines(r)).toEqual(['3 0', '0', "[('one', '2'), ('two', '2'), ('three', '2')] True", "['two']", "['two'] 5", '[] 10',
      'AWS.SimpleQueueService.MessageNotInflight']);
    expect(r.aws.sqs.jobs).toMatchObject({ deleted: 1, emptyReceives: 3 });
  });

  it('moves a message to the dead-letter queue on the receive after maxReceiveCount, and redrives it as a new message', async () => {
    const r = await run(`${HEAD}
url = sqs.get_queue_url(QueueName="jobs")["QueueUrl"]
dlq = sqs.create_queue(QueueName="jobs-dlq")["QueueUrl"]
dlq_arn = sqs.get_queue_attributes(QueueUrl=dlq, AttributeNames=["QueueArn"])["Attributes"]["QueueArn"]
sqs.set_queue_attributes(QueueUrl=url, Attributes={"RedrivePolicy": json.dumps({"deadLetterTargetArn": dlq_arn, "maxReceiveCount": "2"})})
print(sqs.get_queue_attributes(QueueUrl=url, AttributeNames=["RedrivePolicy"])["Attributes"]["RedrivePolicy"])
for n in range(3):
    got = sqs.receive_message(QueueUrl=url, MaxNumberOfMessages=1, VisibilityTimeout=0, MessageSystemAttributeNames=["All"]).get("Messages", [])
    print([(m["Body"], m["Attributes"]["ApproximateReceiveCount"]) for m in got])
dead = sqs.receive_message(QueueUrl=dlq, VisibilityTimeout=0, MessageSystemAttributeNames=["All"])["Messages"][0]
print(dead["Body"], dead["Attributes"]["ApproximateReceiveCount"], dead["Attributes"]["DeadLetterQueueSourceArn"])
print(sorted(sqs.start_message_move_task(SourceArn=dlq_arn)))
print("Messages" in sqs.receive_message(QueueUrl=dlq))
back = sqs.receive_message(QueueUrl=url, MaxNumberOfMessages=10, MessageSystemAttributeNames=["All"])["Messages"]
print([(m["Body"], m["Attributes"]["ApproximateReceiveCount"]) for m in back], back[-1]["MessageId"] != dead["MessageId"])
try:
    sqs.start_message_move_task(SourceArn=dlq_arn.replace("-dlq", ""))
except ClientError as e:
    print(e.response["Error"]["Code"])
try:
    sqs.set_queue_attributes(QueueUrl=url, Attributes={"RedrivePolicy": json.dumps({"deadLetterTargetArn": dlq, "maxReceiveCount": 2})})
except sqs.exceptions.InvalidAttributeValue as e:
    print(e.response["Error"]["Code"])`, { scenario: QUEUES });
    expect(r.error).toBeNull();
    const arn = 'arn:aws:sqs:us-east-1:111122223333:jobs';
    expect(lines(r)).toEqual([
      `{"deadLetterTargetArn":"${arn}-dlq","maxReceiveCount":2}`,
      "[('one', '1')]", "[('one', '2')]", "[('two', '1')]",
      `one 3 ${arn}`, "['ResponseMetadata', 'TaskHandle']", 'False',
      "[('two', '2'), ('three', '1'), ('one', '1')] True", 'InvalidParameterValue', 'InvalidAttributeValue',
    ]);
    expect(r.aws.sqs.jobs).toMatchObject({ dlq: 'jobs-dlq', maxReceiveCount: 2, deadLettered: 1 });
  });

  it('raises SQS\'s own exception classes, with the error codes botocore reports for them', async () => {
    const r = await run(`${HEAD}
url = sqs.get_queue_url(QueueName="jobs")["QueueUrl"]
def show(call):
    try:
        call()
        print("no error")
    except ClientError as e:
        err = e.response["Error"]
        print(type(e).__name__, "|", err["Code"], "|", err.get("QueryErrorCode"), "|", e.response["ResponseMetadata"]["HTTPStatusCode"], "|", e)
show(lambda: sqs.get_queue_url(QueueName="nope"))
show(lambda: sqs.send_message(QueueUrl="jobs", MessageBody="x"))
show(lambda: boto3.client("sqs", region_name="eu-west-1").send_message(QueueUrl=url, MessageBody="x"))
message = sqs.receive_message(QueueUrl=url)["Messages"][0]
show(lambda: sqs.delete_message(QueueUrl=url, ReceiptHandle=message["MessageId"]))
show(lambda: sqs.receive_message(QueueUrl=url, MaxNumberOfMessages=11))
show(lambda: sqs.receive_message(QueueUrl=url, WaitTimeSeconds=30))
show(lambda: sqs.send_message(QueueUrl=url, MessageBody="x" * 1048577))
show(lambda: sqs.send_message(QueueUrl=url, MessageBody="bell \\x07"))
show(lambda: sqs.create_queue(QueueName="jobs", Attributes={"VisibilityTimeout": "60"}))
show(lambda: sqs.create_queue(QueueName="more", Attributes={"VisibilityTimeout": "50000"}))
show(lambda: sqs.get_queue_attributes(QueueUrl=url, AttributeNames=["Arn"]))
sqs.purge_queue(QueueUrl=url)
show(lambda: sqs.purge_queue(QueueUrl=url))
print(issubclass(sqs.exceptions.QueueDoesNotExist, ClientError), sqs.exceptions.QueueDoesNotExist.__module__)`, { scenario: QUEUES });
    expect(r.error).toBeNull();
    const out = lines(r);
    expect(out[0]).toBe('QueueDoesNotExist | AWS.SimpleQueueService.NonExistentQueue | QueueDoesNotExist | 400 | An error occurred (AWS.SimpleQueueService.NonExistentQueue) when calling the GetQueueUrl operation: The specified queue does not exist or you do not have access to it.');
    expect(out[1]).toContain('QueueDoesNotExist | AWS.SimpleQueueService.NonExistentQueue');
    expect(out[2]).toContain('QueueDoesNotExist | AWS.SimpleQueueService.NonExistentQueue');
    expect(out[3]).toMatch(/^ReceiptHandleIsInvalid \| ReceiptHandleIsInvalid \| ReceiptHandleIsInvalid \| 400 \| .*The input receipt handle "[0-9a-f-]{36}" is not a valid receipt handle\.$/);
    expect(out[4]).toContain('ClientError | InvalidParameterValue | None | 400 | An error occurred (InvalidParameterValue) when calling the ReceiveMessage operation: Value 11 for parameter MaxNumberOfMessages is invalid. Reason: Must be between 1 and 10, if provided.');
    expect(out[5]).toContain('Value 30 for parameter WaitTimeSeconds is invalid. Reason: Must be >= 0 and <= 20, if provided.');
    expect(out[6]).toContain('One or more parameters are invalid. Reason: Message must be shorter than 1048576 bytes.');
    expect(out[7]).toContain('InvalidMessageContents | InvalidMessageContents');
    expect(out[8]).toContain('QueueNameExists | QueueAlreadyExists | QueueNameExists | 400 | An error occurred (QueueAlreadyExists) when calling the CreateQueue operation: A queue already exists with the same name and a different value for attribute VisibilityTimeout');
    expect(out[9]).toContain('InvalidAttributeValue | InvalidAttributeValue');
    expect(out[10]).toContain('InvalidAttributeName | InvalidAttributeName');
    expect(out[11]).toContain('PurgeQueueInProgress | AWS.SimpleQueueService.PurgeQueueInProgress | PurgeQueueInProgress | 403');
    expect(out[12]).toBe('True botocore.errorfactory');
  });

  it('checks parameters before sending, in botocore\'s words', async () => {
    // Each expected text was produced by the real botocore (1.44.13) for the same call, without reaching AWS
    const cases = [
      ['sqs.send_message(QueueUrl="u")', 'Missing required parameter in input: "MessageBody"'],
      ['sqs.send_message(QueueUrl="u", MessageBody={"a": 1})', "Invalid type for parameter MessageBody, value: {'a': 1}, type: <class 'dict'>, valid types: <class 'str'>"],
      ['sqs.send_message(QueueUrl="u", Body="x")', 'Missing required parameter in input: "MessageBody"\nUnknown parameter in input: "Body", must be one of: QueueUrl, MessageBody, DelaySeconds, MessageAttributes, MessageSystemAttributes, MessageDeduplicationId, MessageGroupId'],
      ['sqs.receive_message(QueueUrl="u", MaxNumberOfMessages="10")', "Invalid type for parameter MaxNumberOfMessages, value: 10, type: <class 'str'>, valid types: <class 'int'>"],
      ['sqs.receive_message(QueueUrl="u", WaitTimeSeconds=1.5)', "Invalid type for parameter WaitTimeSeconds, value: 1.5, type: <class 'float'>, valid types: <class 'int'>"],
      ['sqs.receive_message(QueueUrl="u", MessageSystemAttributeNames="All")', "Invalid type for parameter MessageSystemAttributeNames, value: All, type: <class 'str'>, valid types: <class 'list'>, <class 'tuple'>"],
      ['sqs.receive_message(QueueUrl="u", AttributeNames=[1])', "Invalid type for parameter AttributeNames[0], value: 1, type: <class 'int'>, valid types: <class 'str'>"],
      ['sqs.delete_message(QueueUrl="u", ReceiptHandle=None)', "Invalid type for parameter ReceiptHandle, value: None, type: <class 'NoneType'>, valid types: <class 'str'>"],
      ['sqs.create_queue(QueueName="q", Attributes={"VisibilityTimeout": 30})', "Invalid type for parameter Attributes.VisibilityTimeout, value: 30, type: <class 'int'>, valid types: <class 'str'>"],
      ['sqs.create_queue(QueueName="q", Attributes={"RedrivePolicy": {"maxReceiveCount": 3}})', "Invalid type for parameter Attributes.RedrivePolicy, value: {'maxReceiveCount': 3}, type: <class 'dict'>, valid types: <class 'str'>"],
      ['sqs.set_queue_attributes(QueueUrl="u")', 'Missing required parameter in input: "Attributes"'],
      ['sqs.send_message_batch(QueueUrl="u", Entries=[{"Id": "1"}, {"MessageBody": "x", "Body": "y"}, "z"])',
        'Missing required parameter in Entries[0]: "MessageBody"\nMissing required parameter in Entries[1]: "Id"\nUnknown parameter in Entries[1]: "Body", must be one of: Id, MessageBody, DelaySeconds, MessageAttributes, MessageSystemAttributes, MessageDeduplicationId, MessageGroupId\nInvalid type for parameter Entries[2], value: z, type: <class \'str\'>, valid types: <class \'dict\'>'],
      ['sqs.send_message_batch(QueueUrl="u", Entries={"Id": "1"})', "Invalid type for parameter Entries, value: {'Id': '1'}, type: <class 'dict'>, valid types: <class 'list'>, <class 'tuple'>"],
      ['sqs.delete_message_batch(QueueUrl="u", Entries=[{"Id": 1, "ReceiptHandle": "h"}, {"Id": "a"}])', "Invalid type for parameter Entries[0].Id, value: 1, type: <class 'int'>, valid types: <class 'str'>\nMissing required parameter in Entries[1]: \"ReceiptHandle\""],
      ['sqs.change_message_visibility(QueueUrl="u", ReceiptHandle="h", VisibilityTimeout="0")', "Invalid type for parameter VisibilityTimeout, value: 0, type: <class 'str'>, valid types: <class 'int'>"],
      ['sqs.get_queue_attributes(QueueUrl="u", AttributeNames="QueueArn")', "Invalid type for parameter AttributeNames, value: QueueArn, type: <class 'str'>, valid types: <class 'list'>, <class 'tuple'>"],
      ['sqs.get_queue_url(Name="q")', 'Missing required parameter in input: "QueueName"\nUnknown parameter in input: "Name", must be one of: QueueName, QueueOwnerAWSAccountId'],
      ['sqs.start_message_move_task(SourceArn="a", MaxNumberOfMessagesPerSecond="5")', "Invalid type for parameter MaxNumberOfMessagesPerSecond, value: 5, type: <class 'str'>, valid types: <class 'int'>"],
      ['sqs.purge_queue(QueueUrl=5)', "Invalid type for parameter QueueUrl, value: 5, type: <class 'int'>, valid types: <class 'str'>"],
    ];
    const r = await run(`${HEAD}
import practice
out = []
for source in json.loads(${JSON.stringify(JSON.stringify(cases.map(([source]) => source)))}):
    try:
        eval(source)
        out.append("no error")
    except ParamValidationError as e:
        out.append(str(e))
try:
    sqs.send_message("u", "x")
except TypeError as e:
    out.append(str(e))
print(json.dumps(out))
print(len(practice.aws.CALLS))`);
    expect(r.error).toBeNull();
    const [said, calls] = lines(r);
    const got = JSON.parse(said);
    cases.forEach(([source, expected], n) => expect([source, got[n]]).toEqual([source, `Parameter validation failed:\n${expected}`]));
    expect(got[cases.length]).toBe('send_message() only accepts keyword arguments.');
    expect(calls).toBe('0');
  });

  it('sends and deletes in batches of up to ten, reporting each entry by itself', async () => {
    const r = await run(`${HEAD}
url = sqs.get_queue_url(QueueName="jobs")["QueueUrl"]
sent = sqs.send_message_batch(QueueUrl=url, Entries=[{"Id": str(n), "MessageBody": f"order {n}"} for n in range(4)])
print([e["Id"] for e in sent["Successful"]], sorted(sent["Successful"][0]), sent["Failed"])
again = sqs.send_message_batch(QueueUrl=url, Entries=[{"Id": "2", "MessageBody": "order 2"}])
print(len(again["Successful"]), again["Failed"])
def code(call):
    try:
        call()
    except ClientError as e:
        return type(e).__name__ + " " + e.response["Error"]["Code"] + ": " + e.response["Error"]["Message"]
print(code(lambda: sqs.send_message_batch(QueueUrl=url, Entries=[{"Id": str(n), "MessageBody": "x"} for n in range(11)])))
print(code(lambda: sqs.send_message_batch(QueueUrl=url, Entries=[])))
print(code(lambda: sqs.send_message_batch(QueueUrl=url, Entries=[{"Id": "a", "MessageBody": "x"}, {"Id": "a", "MessageBody": "y"}])))
print(code(lambda: sqs.send_message_batch(QueueUrl=url, Entries=[{"Id": "not ok!", "MessageBody": "x"}])))
got = sqs.receive_message(QueueUrl=url, MaxNumberOfMessages=10)["Messages"]
gone = sqs.delete_message_batch(QueueUrl=url, Entries=[{"Id": "a", "ReceiptHandle": got[0]["ReceiptHandle"]}, {"Id": "b", "ReceiptHandle": "made-up"}])
print(gone["Successful"], [(f["Id"], f["Code"], f["SenderFault"]) for f in gone["Failed"]])`,
    { scenario: { aws: { sqs: { jobs: { sendFaults: [{ match: 'order 2', times: 1, code: 'InternalError', message: 'Try again.' }] } } } } });
    expect(r.error).toBeNull();
    expect(lines(r)).toEqual([
      "['0', '1', '3'] ['Id', 'MD5OfMessageBody', 'MessageId'] [{'Id': '2', 'SenderFault': False, 'Code': 'InternalError', 'Message': 'Try again.'}]",
      '1 []',
      'TooManyEntriesInBatchRequest AWS.SimpleQueueService.TooManyEntriesInBatchRequest: Maximum number of entries per request are 10. You have sent 11.',
      "EmptyBatchRequest AWS.SimpleQueueService.EmptyBatchRequest: The batch request doesn't contain any entries.",
      'BatchEntryIdsNotDistinct AWS.SimpleQueueService.BatchEntryIdsNotDistinct: Two or more batch entries in the request have the same Id.',
      "InvalidBatchEntryId AWS.SimpleQueueService.InvalidBatchEntryId: The Id of a batch entry in a batch request doesn't abide by the specification.",
      "[{'Id': 'a'}] [('b', 'ReceiptHandleIsInvalid', True)]",
    ]);
    expect(r.aws.sqs.jobs).toMatchObject({ sent: 4, deleted: 1 });
  });

  it('says plainly what the practice queues leave out', async () => {
    const r = await run(`${HEAD}
import practice
url = sqs.get_queue_url(QueueName="jobs")["QueueUrl"]
for call in [
    lambda: sqs.create_queue(QueueName="orders.fifo", Attributes={"FifoQueue": "true"}),
    lambda: sqs.send_message(QueueUrl=url, MessageBody="x", MessageDeduplicationId="1"),
    lambda: sqs.send_message(QueueUrl=url, MessageBody="x", MessageAttributes={"kind": {"DataType": "String", "StringValue": "order"}}),
    lambda: sqs.send_message(QueueUrl=url, MessageBody="x", DelaySeconds=30),
    lambda: sqs.change_message_visibility_batch(QueueUrl=url, Entries=[]),
    lambda: sqs.tag_queue(QueueUrl=url, Tags={"team": "orders"}),
    lambda: sqs.set_queue_attributes(QueueUrl=url, Attributes={"Policy": "{}"}),
    lambda: sqs.create_queue(QueueName="slow", Attributes={"DelaySeconds": "5"}),
]:
    try:
        call()
        print("no error")
    except practice.PracticeAccountError as e:
        print("refused")
print(sqs.send_message(QueueUrl=url, MessageBody="x", MessageGroupId="northwind")["ResponseMetadata"]["HTTPStatusCode"])
try:
    sqs.delete_messages(QueueUrl=url)
except AttributeError as e:
    print(e)`, { scenario: QUEUES });
    expect(r.error).toBeNull();
    expect(lines(r)).toEqual([...Array(8).fill('refused'), '200', "'SQS' object has no attribute 'delete_messages'"]);
  });

  it('keeps a deleted queue\'s name for 60 seconds, and maxReceiveCount between 1 and 1,000', async () => {
    const r = await run(`${HEAD}
import json, time
url = sqs.get_queue_url(QueueName="jobs")["QueueUrl"]
dlq = sqs.get_queue_attributes(QueueUrl=sqs.create_queue(QueueName="jobs-dlq")["QueueUrl"], AttributeNames=["QueueArn"])["Attributes"]["QueueArn"]
for count in (0, 1, 1000, 1001):
    try:
        sqs.set_queue_attributes(QueueUrl=url, Attributes={"RedrivePolicy": json.dumps({"deadLetterTargetArn": dlq, "maxReceiveCount": count})})
        print(count, "ok")
    except sqs.exceptions.InvalidAttributeValue:
        print(count, "refused")
sqs.delete_queue(QueueUrl=url)
try:
    sqs.create_queue(QueueName="jobs")
except sqs.exceptions.QueueDeletedRecently as e:
    print(e.response["Error"]["Code"])
time.sleep(61)
print(sqs.create_queue(QueueName="jobs")["QueueUrl"] == url)`, { scenario: QUEUES });
    expect(r.error).toBeNull();
    expect(lines(r)).toEqual(['0 refused', '1 ok', '1000 ok', '1001 refused', 'AWS.SimpleQueueService.QueueDeletedRecently', 'True']);
  });

  it('gives errors a plain-English tip', async () => {
    const r = await run(`${HEAD}sqs.send_message(QueueUrl="jobs", MessageBody="x")`, { scenario: QUEUES });
    expect(r.error.type).toBe('QueueDoesNotExist');
    expect(r.transcript.find((c) => c.stream === 'tip').text).toContain('get_queue_url()');
  });

  // What Lambda's event source mapping does between a queue and a function
  const HANDLER = `import json
seen = []
def lambda_handler(event, context):
    failures = []
    for record in event["Records"]:
        seen.append(record["body"])
        if record["body"].startswith("bad"):
            failures.append({"itemIdentifier": record["messageId"]})
    return REPLY(failures)
`;
  const mixed = { aws: { sqs: { jobs: { messages: ['a', 'bad 1', 'b', 'c', 'bad 2'], redrive: { dlq: 'jobs-dlq', maxReceiveCount: 2 } }, 'jobs-dlq': {} } } };
  const drain = (reply, more = '') => run(`${HANDLER}${reply}`, { scenario: mixed, probe: `import practice
RESULT = practice.aws.sqs_drain("jobs", lambda_handler, practice.context(), batch_size=3${more})` });

  it('feeds a handler batches shaped like Lambda\'s SQS event', async () => {
    const r = await run(`${HANDLER}REPLY = lambda failures: {"batchItemFailures": failures}`, { scenario: mixed, probe: `import practice
_batch = practice.aws.sqs_begin("jobs", 2)
RESULT = {"event": _batch["event"], "done": practice.aws.sqs_finish(_batch, lambda_handler(_batch["event"], None))}` });
    const { event, done } = r.probe.value;
    expect(event.Records).toHaveLength(2);
    expect(Object.keys(event.Records[0]).sort()).toEqual(['attributes', 'awsRegion', 'body', 'eventSource', 'eventSourceARN', 'md5OfBody', 'messageAttributes', 'messageId', 'receiptHandle']);
    expect(event.Records[1]).toMatchObject({ body: 'bad 1', eventSource: 'aws:sqs', eventSourceARN: 'arn:aws:sqs:us-east-1:111122223333:jobs', awsRegion: 'us-east-1',
      attributes: { ApproximateReceiveCount: '1' }, messageAttributes: {} });
    expect(Object.keys(event.Records[0].attributes).sort()).toEqual(['ApproximateFirstReceiveTimestamp', 'ApproximateReceiveCount', 'SenderId', 'SentTimestamp']);
    expect(done).toMatchObject({ outcome: 'partial', deleted: [event.Records[0].messageId], returned: [event.Records[1].messageId] });
    expect(r.aws.sqs.jobs.messages.map((m) => m.body)).toEqual(['bad 1', 'b', 'c', 'bad 2']);
  });

  it('with batchItemFailures, deletes the rest, retries only the failures, and dead-letters them after maxReceiveCount', async () => {
    const r = await drain('REPLY = lambda failures: {"batchItemFailures": failures}');
    const rounds = r.probe.value;
    expect(rounds.map((p) => [p.bodies, p.outcome, p.waited])).toEqual([
      [['a', 'bad 1', 'b'], 'partial', 0], [['c', 'bad 2'], 'partial', 0], [['bad 1', 'bad 2'], 'partial', 30]]);
    expect(r.aws.sqs.jobs).toMatchObject({ visible: 0, inflight: 0, deleted: 3, deadLettered: 2 });
    expect(r.aws.sqs['jobs-dlq'].messages.map((m) => [m.body, m.receives])).toEqual([['bad 1', 2], ['bad 2', 2]]);
  });

  it('takes a handler that returns nothing as success for the whole batch, and one that raises as failure for all of it', async () => {
    let r = await drain('REPLY = lambda failures: None');
    expect(r.probe.value.map((p) => p.outcome)).toEqual(['success', 'success']);
    expect(r.aws.sqs.jobs.messages).toEqual([]);
    expect(r.aws.sqs['jobs-dlq'].messages).toEqual([]);   // the two bad messages are simply gone

    r = await drain('def REPLY(failures):\n    if failures:\n        raise RuntimeError("boom")');
    expect(r.probe.value.map((p) => [p.bodies, p.outcome])).toEqual([
      [['a', 'bad 1', 'b'], 'failure'], [['c', 'bad 2'], 'failure'], [['a', 'bad 1', 'b'], 'failure'], [['c', 'bad 2'], 'failure']]);
    expect(r.probe.value[0].error).toEqual({ type: 'RuntimeError', message: 'boom' });
    expect(r.aws.sqs['jobs-dlq'].messages.map((m) => m.body)).toEqual(['a', 'bad 1', 'b', 'c', 'bad 2']);   // the good ones too
  });

  it('counts a return value that can\'t be turned into JSON as an error, like the Test button does', async () => {
    const r = await drain('REPLY = lambda failures: {"batchItemFailures": failures, "seen": set(seen)}', ', max_polls=1');
    expect(r.probe.value[0]).toMatchObject({ outcome: 'failure', response: null, error: { type: 'Runtime.MarshalError' } });
    expect(r.aws.sqs.jobs.messages).toHaveLength(5);
  });

  it('takes a dictionary with no batchItemFailures in it as "nothing failed"', async () => {
    const r = await drain('REPLY = lambda failures: {"batchItemFailure": failures}', ', max_polls=1');
    expect(r.probe.value[0].outcome).toBe('success');
    expect(r.aws.sqs.jobs.messages.map((m) => m.body)).toEqual(['c', 'bad 2']);
  });

  it('counts a response Lambda can\'t use as failure for the whole batch, and ignores it without ReportBatchItemFailures', async () => {
    for (const reply of ['lambda failures: [f["itemIdentifier"] for f in failures]', 'lambda failures: {"batchItemFailures": [{"id": "x"}]}',
      'lambda failures: {"batchItemFailures": [{"itemIdentifier": "not-in-this-batch"}]}', 'lambda failures: {"batchItemFailures": [{"itemIdentifier": ""}]}']) {
      const r = await drain(`REPLY = ${reply}`, ', max_polls=1');
      expect([reply, r.probe.value[0].outcome]).toEqual([reply, 'invalid']);
      expect(r.aws.sqs.jobs.messages).toHaveLength(5);
    }
    const r = await drain('REPLY = lambda failures: {"batchItemFailures": failures}', ', report_batch_item_failures=False');
    expect(r.probe.value.map((p) => p.outcome)).toEqual(['success', 'success']);
    expect(r.aws.sqs.jobs.messages).toEqual([]);
  });

  it('runs a file\'s handler on the next batch of a queue (invoke.sqs), and says what Lambda did with it', async () => {
    const invoke = { handler: 'lambda_handler', sqs: { queue: 'jobs', batchSize: 3 } };
    const files = { 'lambda_function.py': `${HANDLER}REPLY = lambda failures: {"batchItemFailures": failures}` };
    await py.reset(mixed);
    let r = await py.run({ path: 'lambda_function.py', files, invoke });
    const said = () => r.transcript.filter((c) => c.stream === 'info').map((c) => c.text).join('');
    expect(said()).toContain('Lambda took 3 messages from jobs (batch size 3)');
    expect(said()).toContain('Lambda deleted 2 messages. The 1 in batchItemFailures stays on the queue, visible again after the queue\'s visibility timeout (30 seconds).');
    expect(r.invoke.sqs).toMatchObject({ batch: 3, outcome: 'partial', bodies: ['a', 'bad 1', 'b'] });
    expect(r.invoke.response.batchItemFailures).toHaveLength(1);
    r = await py.run({ path: 'lambda_function.py', files, invoke });
    expect(r.invoke.sqs).toMatchObject({ batch: 2, bodies: ['c', 'bad 2'], waited: 0 });
    r = await py.run({ path: 'lambda_function.py', files, invoke });
    expect(said()).toContain('Practice clock: 30 seconds later');
    expect(r.invoke.sqs).toMatchObject({ batch: 2, bodies: ['bad 1', 'bad 2'], waited: 30 });
    r = await py.run({ path: 'lambda_function.py', files, invoke });
    expect(said()).toContain('Amazon SQS moved 2 messages to the dead-letter queue');
    expect(said()).toContain('The queue jobs is empty');
    expect(r.invoke).toMatchObject({ skipped: true });
    expect(said()).not.toContain('START RequestId');
    expect(r.aws.sqs['jobs-dlq'].visible).toBe(2);
  });

  it('puts queues back with checkpoint() and restore(), like the rest of the account', async () => {
    const r = await run(`${HEAD}
import practice
url = sqs.get_queue_url(QueueName="jobs")["QueueUrl"]
sqs.receive_message(QueueUrl=url)
saved = practice.aws.checkpoint()
sqs.purge_queue(QueueUrl=url)
practice.aws.restore()
print(len(practice.aws.snapshot()["sqs"]["jobs"]["messages"]), practice.aws.snapshot()["sqs"]["jobs"]["inflight"])
practice.aws.restore(saved)
print(len(practice.aws.snapshot()["sqs"]["jobs"]["messages"]), practice.aws.snapshot()["sqs"]["jobs"]["inflight"])
# A check that lets time pass (a visibility timeout, a long poll) puts the practice clock back too
time.sleep(45)
print(practice.aws.snapshot()["sqs"]["jobs"]["inflight"])
practice.aws.restore(saved)
print(practice.aws.snapshot()["sqs"]["jobs"]["inflight"])`, { scenario: QUEUES });
    expect(lines(r)).toEqual(['3 0', '3 1', '0', '1']);
  });
});

describe('pretend internet', () => {
  const WEB = {
    web: {
      'https://www.example.com': { status: 200, body: '<title>Shop</title>', ms: 180 },
      'https://api.example.com/health': { status: 503 },
      'https://slow.example.com': { hang: true },
    },
    certs: { 'www.example.com': { notAfter: 'Dec  5 12:00:00 2099 GMT' }, 'old.example.com': { notAfter: 'Jan  1 00:00:00 2020 GMT' } },
  };

  it('answers urlopen with statuses, HTTPError, DNS errors and timeouts', async () => {
    const r = await run(`import urllib.request, urllib.error, time
with urllib.request.urlopen('https://www.example.com', timeout=10) as resp:
    print(resp.status, resp.read().decode())
for url in ['https://api.example.com/health', 'https://nowhere.example.org', 'https://slow.example.com']:
    try:
        urllib.request.urlopen(url, timeout=5)
    except urllib.error.HTTPError as e:
        print('http', e.code)
    except urllib.error.URLError as e:
        print('url', type(e.reason).__name__)
    except TimeoutError:
        print('timeout')
start = time.monotonic(); time.sleep(30); print(round(time.monotonic() - start))`, { scenario: WEB });
    expect(r.stdout).toBe('200 <title>Shop</title>\nhttp 503\nurl gaierror\ntimeout\n30\n');
    expect(r.web.log.filter((e) => e.kind === 'http').every((e) => e.timeout !== null)).toBe(true);
  });

  it('warns when a request has no timeout', async () => {
    const r = await run("import urllib.request\ntry:\n    urllib.request.urlopen('https://slow.example.com')\nexcept Exception as e:\n    print(type(e).__name__)", { scenario: WEB });
    expect(r.stdout).toBe('TimeoutError\n');
    expect(r.stderr).toContain('never answered');
  });

  it('serves certificates through socket and ssl, and fails expired ones', async () => {
    const r = await run(`import socket, ssl
ctx = ssl.create_default_context()
def expiry(host):
    with socket.create_connection((host, 443), timeout=10) as sock:
        with ctx.wrap_socket(sock, server_hostname=host) as tls:
            return tls.getpeercert()['notAfter']
print(expiry('www.example.com'))
print(ssl.cert_time_to_seconds(expiry('www.example.com')) > 4e9)
try:
    expiry('old.example.com')
except ssl.SSLCertVerificationError as e:
    print(e.verify_message)`, { scenario: WEB });
    expect(r.error).toBeNull();
    expect(r.stdout).toBe('Dec  5 12:00:00 2099 GMT\nTrue\ncertificate has expired\n');
  });
});

describe('Lambda invocations', () => {
  it('calls the handler with the event and a context, and shows the response', async () => {
    const r = await run(`import json
def lambda_handler(event, context):
    print('got', event['n'])
    return {'statusCode': 200, 'body': json.dumps({'double': event['n'] * 2}), 'left': context.get_remaining_time_in_millis() > 0}`,
    { path: 'lambda_function.py', invoke: { event: { n: 21 } } });
    expect(r.invoke.response).toEqual({ statusCode: 200, body: '{"double": 42}', left: true });
    expect(r.transcript[0].text).toMatch(/^START RequestId/);
    expect(r.stdout).toBe('got 21\n');
  });

  it('explains responses Lambda can\'t turn into JSON', async () => {
    const r = await run('from decimal import Decimal\ndef lambda_handler(event, context):\n    return {"total": Decimal("1.5")}',
      { path: 'lambda_function.py', invoke: { event: {} } });
    expect(r.invoke.error.type).toBe('Runtime.MarshalError');
  });

  it('does not run the __main__ block when invoked as a function', async () => {
    const r = await run('def lambda_handler(e, c):\n    return 1\nif __name__ == "__main__":\n    print("local test")',
      { path: 'lambda_function.py', invoke: { event: {} } });
    expect(r.stdout).toBe('');
  });
});

describe('probes', () => {
  it('keeps what a probe prints out of the console, after a file and after a console line', async () => {
    const probe = 'print("from the probe")\nRESULT = 1';
    const r = await run('print("mine")', { probe });
    expect(r.stdout).toBe('mine\n');
    const cell = await py.cell({ source: 'print("typed")\n1 + 1', probe });
    expect(cell.stdout).toBe('typed\n2\n');
    expect(cell.probe).toEqual({ value: 1 });
  });
});

describe('unittest', () => {
  const TESTS = `import unittest
from orders import double

class TestDouble(unittest.TestCase):
    def test_two(self):
        self.assertEqual(double(2), EXPECTED)

if __name__ == "__main__":
    unittest.main()
`;

  it('unittest.main() finds the tests in the file that was run, and in files it imports from', async () => {
    await py.reset({});
    const files = { 'orders.py': 'def double(x):\n    return x * 2\n' };
    let r = await py.run({ path: 'test_orders.py', files: { ...files, 'test_orders.py': TESTS.replace('EXPECTED', '4') } });
    expect(r.stderr).toMatch(/Ran 1 test in [\s\S]*OK/);
    expect(r).toMatchObject({ exitCode: 0, error: null });
    r = await py.run({ path: 'test_orders.py', files: { ...files, 'test_orders.py': TESTS.replace('EXPECTED', '5') } });
    expect(r.stderr).toContain('AssertionError: 4 != 5');
    expect(r.stderr).toContain('File "test_orders.py", line 6, in test_two');
    expect(r).toMatchObject({ exitCode: 1, error: null });
  });

  it('says so when a file has no tests', async () => {
    const r = await run('import unittest\nunittest.main()');
    expect(r.stderr).toContain('NO TESTS RAN');
    expect(r.exitCode).toBe(5);
  });

  it('runs tests defined in the console, and ending with unittest.main() is not an error', async () => {
    await py.reset({});
    const r = await py.cell({ source: 'import unittest\nclass T(unittest.TestCase):\n    def test_a(self):\n        self.assertEqual(1, 1)\n\nunittest.main()' });
    expect(r.stderr).toMatch(/Ran 1 test in [\s\S]*OK/);
    expect(r).toMatchObject({ exitCode: 0, error: null });
    const after = await py.cell({ source: 'T.__module__' });
    expect(after.stdout).toBe("'__main__'\n");
  });
});

describe('logging', () => {
  it('starts every run like a new Python: no handlers, WARNING and above only', async () => {
    let r = await run('import logging\nlogging.basicConfig(level=logging.DEBUG, format="%(levelname)s %(message)s")\nlogging.getLogger("orders").debug("detail")');
    expect(r.stderr).toBe('DEBUG detail\n');
    r = await py.run({ path: 'main.py', files: { 'main.py': 'import logging\nlog = logging.getLogger("orders")\nlog.info("quiet")\nlog.warning("loud")\nprint(logging.getLogger().handlers)' } });
    expect(r.stderr).toBe('loud\n');
    expect(r.stdout).toBe('[]\n');
  });

  it('writes log lines the way Lambda does when a file is invoked as a function', async () => {
    const r = await run(`import logging
logging.basicConfig(level=logging.DEBUG)  # does nothing in Lambda: logging is already set up
logger = logging.getLogger()
def lambda_handler(event, context):
    logger.info("not shown: Lambda starts at WARNING")
    logger.warning("Rejected %s", "globex.csv")
    logger.setLevel(logging.INFO)
    logger.info("Processed %d orders", 12)
    try:
        int("two")
    except ValueError:
        logger.exception("Bad quantity")
    return context.aws_request_id`, { path: 'lambda_function.py', invoke: { event: {} } });
    const id = r.invoke.response;
    const lines = r.stdout.split('\n');
    expect(lines[0]).toMatch(new RegExp(`^\\[WARNING\\]\\t\\d{4}-\\d\\d-\\d\\dT\\d\\d:\\d\\d:\\d\\d\\.\\d{3}Z\\t${id}\\tRejected globex.csv$`));
    expect(lines[1]).toMatch(new RegExp(`^\\[INFO\\]\\t[^\\t]+\\t${id}\\tProcessed 12 orders$`));
    expect(lines[2]).toMatch(/^\[ERROR\]\t.*\tBad quantity$/);
    expect(r.stdout).toContain('File "lambda_function.py", line 10, in lambda_handler');
    expect(r.stdout).toContain('ValueError');
    expect(r.stdout).not.toContain('not shown');
    expect(r.stderr).toBe('');
  });

  it('goes back to plain Python logging in the console once the invocation is over', async () => {
    await run('import logging\nlogger = logging.getLogger()\ndef lambda_handler(event, context):\n    logger.warning("in Lambda")\n    return 1',
      { path: 'lambda_function.py', invoke: { event: {} } });
    const r = await py.cell({ source: 'logger.warning("in the console")\nlogger.handlers' });
    expect(r.stderr).toBe('in the console\n');
    expect(r.stdout).toBe('[]\n');
  });
});

describe('command lines (a file\'s "command")', () => {
  const PKG = {
    'ops/__init__.py': '',
    'ops/__main__.py': 'import sys\nfrom ops.cli import main\nsys.exit(main())\n',
    'ops/cli.py': `import argparse
import logging
import os


def main(argv=None):
    parser = argparse.ArgumentParser(prog="ops")
    parser.add_argument("-v", "--verbose", action="store_true")
    sub = parser.add_subparsers(dest="command", required=True)
    bill = sub.add_parser("bill")
    bill.add_argument("--days", type=int, default=90)
    args = parser.parse_args(argv)
    logging.basicConfig(level=logging.DEBUG if args.verbose else logging.WARNING, format="%(levelname)s %(message)s")
    logging.getLogger("ops").debug("days=%s", args.days)
    print(f"bill {args.days} {os.environ.get('OPS_REGION', '-')}")
    return 0 if args.days < 1000 else 3
`,
  };
  const PYPROJECT = '[project]\nname = "ops-tool"\nversion = "1.0.0"\n\n[project.scripts]\nops = "ops.cli:main"\n';
  const cmd = async (command, files = PKG) => {
    await py.reset({ files });
    return py.run({ path: 'ops/cli.py', command, files: {} });
  };

  it('runs python -m PACKAGE with the arguments, the way a terminal does', async () => {
    const r = await cmd('python -m ops bill --days 30');
    expect(r).toMatchObject({ stdout: 'bill 30 -\n', exitCode: 0, error: null });
  });

  it('shows argparse\'s usage error and exit status 2, with no traceback', async () => {
    const r = await cmd('python -m ops bill --days thirty');
    expect(r.stderr).toMatch(/^usage: ops bill \[-h\] \[--days DAYS\]\nops bill: error: argument --days: invalid int value: 'thirty'\n$/);
    expect(r.exitCode).toBe(2);
    expect(r.error).toBeNull();
    expect(r.transcript.at(-1)).toEqual({ stream: 'info', text: '(exit status 2)\n' });
  });

  it('prints --help to standard output and exits 0', async () => {
    const r = await cmd('python -m ops --help');
    expect(r.stdout).toMatch(/^usage: ops \[-h\] \[-v\] \{bill\} \.\.\./);
    expect(r).toMatchObject({ stderr: '', exitCode: 0 });
    expect(r.transcript.some((c) => c.stream === 'info')).toBe(false);
  });

  it('puts the module\'s file in sys.argv[0], as Python 3.13 does (argparse then says __main__.py)', async () => {
    const r = await cmd('python -m ops', { ...PKG, 'ops/__main__.py': 'import sys\nprint(sys.argv)\n' });
    expect(r.stdout).toBe("['/home/learner/ops/__main__.py']\n");
  });

  it('sets NAME=value words as environment variables for that run only', async () => {
    let r = await cmd('OPS_REGION=eu-west-1 python -m ops bill');
    expect(r.stdout).toBe('bill 90 eu-west-1\n');
    r = await py.run({ path: 'ops/cli.py', command: 'python -m ops bill', files: {} });
    expect(r.stdout).toBe('bill 90 -\n');
  });

  it('sends logging to standard error, like a new Python process', async () => {
    const r = await cmd('python -m ops -v bill');
    expect(r.stderr).toBe('DEBUG days=90\n');
    expect(r.stdout).toBe('bill 90 -\n');
  });

  it('runs python FILE.py with arguments, and returns main()\'s exit code', async () => {
    const r = await cmd('python args.py one "two words"', { 'args.py': 'import sys\nprint(sys.argv)\nsys.exit(4)\n' });
    expect(r.stdout).toBe("['args.py', 'one', 'two words']\n");
    expect(r.exitCode).toBe(4);
  });

  it('drops a # comment at the end of the line, as bash does, but keeps a # inside a word', async () => {
    const r = await cmd('python args.py one a#b # the rest is a comment', { 'args.py': 'import sys\nprint(sys.argv)\n' });
    expect(r.stdout).toBe("['args.py', 'one', 'a#b']\n");
  });

  it('says "No module named" for a module that isn\'t there, like python -m', async () => {
    const r = await cmd('python -m ops.report');
    expect(r.stderr).toBe('python: No module named ops.report\n');
    expect(r.exitCode).toBe(1);
  });

  it('runs a console script from pyproject.toml\'s [project.scripts], as an editable install would', async () => {
    let r = await cmd('ops bill --days 5000', { ...PKG, 'pyproject.toml': PYPROJECT });
    expect(r).toMatchObject({ stdout: 'bill 5000 -\n', exitCode: 3, error: null });
    r = await cmd('ops --help', { ...PKG, 'pyproject.toml': PYPROJECT });
    expect(r.stdout).toMatch(/^usage: ops /);
  });

  it('says "command not found" when pyproject.toml has no such script, and why', async () => {
    let r = await cmd('ops --help');
    expect(r.stderr).toBe('ops: command not found\n');
    expect(r.exitCode).toBe(127);
    expect(r.transcript.find((c) => c.stream === 'tip').text).toContain('no pyproject.toml');
    r = await cmd('ops --help', { ...PKG, 'pyproject.toml': '[project]\nname = "ops-tool"\nversion = "1.0.0"\n' });
    expect(r.transcript.find((c) => c.stream === 'tip').text).toContain('[project.scripts]');
    r = await cmd('ops --help', { ...PKG, 'pyproject.toml': '[project\nname = 1' });
    expect(r.transcript.find((c) => c.stream === 'tip').text).toContain('not valid TOML');
  });

  it('refuses an entry point pip would refuse', async () => {
    const r = await cmd('ops', { ...PKG, 'pyproject.toml': PYPROJECT.replace('ops.cli:main', 'ops/cli.py:main') });
    expect(r.stderr).toContain('pip would refuse the entry point "ops/cli.py:main"');
    expect(r.exitCode).toBe(1);
  });

  it('reports an error in the learner\'s code with its own file and line', async () => {
    const r = await cmd('ops bill', { ...PKG, 'pyproject.toml': PYPROJECT, 'ops/cli.py': 'def main():\n    return 1 / 0\n' });
    expect(r.error).toMatchObject({ type: 'ZeroDivisionError', line: 2 });
    expect(r.stderr).toContain('File "ops/cli.py", line 2, in main');
  });

  it('gives python -m\'s own messages for a file name and for a package with no __main__.py', async () => {
    let r = await cmd('python -m ops.cli.py');
    expect(r.stderr).toBe("python: Error while finding module specification for 'ops.cli.py' (ModuleNotFoundError: __path__ attribute not found on 'ops.cli' while trying to find 'ops.cli.py'). Try using 'ops.cli' instead of 'ops.cli.py' as the module name.\n");
    expect(r.exitCode).toBe(1);
    expect(r.transcript.at(-1)).toEqual({ stream: 'info', text: '(exit status 1)\n' });
    const { 'ops/__main__.py': _, ...noMain } = PKG;
    r = await cmd('python -m ops', noMain);
    expect(r.stderr).toBe("python: No module named ops.__main__; 'ops' is a package and cannot be directly executed\n");
    expect(r.transcript.find((c) => c.stream === 'tip').text).toContain('__main__.py');
  });

  it('points pip, pytest and shell commands at the right place instead of at pyproject.toml', async () => {
    const tips = {};
    for (const name of ['pip', 'pytest', 'echo']) {
      const r = await cmd(`${name} x`, { ...PKG, 'pyproject.toml': PYPROJECT });
      expect([name, r.stderr, r.exitCode]).toEqual([name, `${name}: command not found\n`, 127]);
      tips[name] = r.transcript.find((c) => c.stream === 'tip').text;
      expect(r.transcript.at(-1)).toEqual({ stream: 'info', text: '(exit status 127)\n' });
    }
    expect(tips.pip).toContain('pip install -e .');
    expect(tips.pytest).toContain('python -m unittest -v');
    expect(tips.echo).toContain('only runs Python');
  });

  it('runs one program only: no pipes or redirections', async () => {
    const r = await cmd('python -m ops bill | head');
    expect(r.stderr).toContain('no pipes');
    expect(r.stdout).toBe('');
  });

  it('runs the step\'s probe after the command', async () => {
    await py.reset({ files: PKG });
    const r = await py.run({ path: 'ops/cli.py', command: 'python -m ops bill', files: {}, probe: 'import ops.cli\nRESULT = ops.cli.main(["bill", "--days", "7"])' });
    expect(r.probe).toEqual({ value: 0 });
    expect(r.stdout).toBe('bill 90 -\n');
  });
});

describe('python FILE.py on the command line', () => {
  it('puts the script\'s folder first on sys.path, so a file inside a package can\'t import the package', async () => {
    await py.reset({ files: { 'ops/__init__.py': '', 'ops/cleaning.py': 'X = 1\n', 'ops/report.py': 'from ops.cleaning import X\nprint(X)\n' } });
    let r = await py.run({ path: 'ops/report.py', command: 'python ops/report.py', files: {} });
    expect(r.error).toMatchObject({ type: 'ModuleNotFoundError', message: "No module named 'ops'" });
    expect(r.transcript.find((c) => c.stream === 'tip').text).toContain('python -m ops.report');
    r = await py.run({ path: 'ops/report.py', command: 'python -m ops.report', files: {} });
    expect(r).toMatchObject({ stdout: '1\n', error: null });
    r = await py.cell({ source: 'import ops.cleaning\nops.cleaning.X' });
    expect(r.stdout).toBe('1\n');
  });
});
