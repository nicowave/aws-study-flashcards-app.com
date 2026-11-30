// Scheduled Lambda functions: the practice clock (scenario.clock), the event
// EventBridge Scheduler sends (invoke.schedule), and SES's mailbox simulator.
// The event shapes follow the EventBridge Scheduler User Guide ("Adding context
// attributes"), the Lambda Developer Guide ("Invoke a Lambda function on a
// schedule": no payload means an empty event) and the EventBridge User Guide's
// "Scheduled Event" example, all read 2026-11-30.
import { describe, it, expect, beforeAll } from 'vitest';
import { nodeRunner, prepareFiles } from './nodeJs';
import { scheduledEventFor } from './runner';

let r;
beforeAll(() => { r = nodeRunner(); });

const run = async (code, { scenario = {}, path = 'index.mjs', invoke, probe, extra = {} } = {}) => {
  await r.reset({ scenario });
  const prepared = await prepareFiles({ [path]: code, ...extra });
  return r.run({ path, files: prepared.files, lineMaps: prepared.lineMaps, invoke, probe });
};

const CLOCK = '2026-11-30T07:00:12.000Z';

describe('the practice clock (scenario.clock)', () => {
  it('starts new Date() and Date.now() at the scenario time, in files and in the console', async () => {
    const res = await run(`const a = new Date();
console.log(a.toISOString().slice(0, 16), Math.abs(Date.now() - a.getTime()) < 1000);`, { scenario: { clock: CLOCK } });
    expect(res.stdout).toBe('2026-11-30T07:00 true\n');
    const cell = await r.cell({ source: 'new Date().toISOString().slice(0, 16)' });
    expect(cell.stdout).toContain("'2026-11-30T07:00'");
  });

  it('leaves everything else about Date as it is', async () => {
    const res = await run(`const given = new Date('2026-11-23T00:00:00Z');
console.log(given.toISOString(), given instanceof Date, Date.UTC(2026, 10, 23) === given.getTime(), Date.parse('2026-11-23T00:00:00Z') === given.getTime());
class Day extends Date {}
console.log(new Day(0).toISOString(), new Day(0) instanceof Date, typeof Date(), String(Date()).includes('2026'));
console.log(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', dateStyle: 'full' }).format(new Date()));`, { scenario: { clock: CLOCK } });
    expect(res.error).toBeNull();
    expect(res.stdout).toBe('2026-11-23T00:00:00.000Z true true true\n1970-01-01T00:00:00.000Z true string true\nMonday, 30 November 2026\n');
  });

  it('a file that declares its own Date keeps it (no "already been declared")', async () => {
    for (const decl of ['const Date = { now: () => 42 };', 'class Date { static now() { return 42; } }', 'export function Date() {}\nDate.now = () => 42;']) {
      const res = await run(`${decl}\nconsole.log(Date.now());`, { scenario: { clock: CLOCK } });
      expect(res.error, decl).toBeNull();
      expect(res.stdout, decl).toBe('42\n');
    }
  });

  it('dates from the pretend AWS are still instances of Date', async () => {
    const res = await run(`import { S3Client, HeadObjectCommand } from '@aws-sdk/client-s3';
const head = await new S3Client({}).send(new HeadObjectCommand({ Bucket: 'b', Key: 'k' }));
console.log(head.LastModified instanceof Date);`, { scenario: { clock: CLOCK, aws: { s3: { b: { k: 'x' } } } } });
    expect(res.stdout).toBe('true\n');
  });

  it('starts again at the scenario time on every run, and uses the real time without one', async () => {
    const code = 'export const at = new Date().toISOString().slice(0, 13);';
    const first = await run(code, { scenario: { clock: CLOCK }, probe: 'return mod.at;' });
    const second = await r.run({ path: 'index.mjs', files: { 'index.mjs': code }, probe: 'return mod.at;' });
    expect([first.probe.value, second.probe.value]).toEqual(['2026-11-30T07', '2026-11-30T07']);
    const real = await run(code, { probe: 'return mod.at;' });
    expect(real.probe.value).toBe(new Date().toISOString().slice(0, 13));
  });

  it('a probe can read and move the clock', async () => {
    const res = await run('export const now = () => new Date().toISOString();', {
      scenario: { clock: CLOCK },
      probe: 'const before = practice.clock(); practice.clock("2026-12-01T03:00:00Z"); return [before.slice(0, 16), mod.now().slice(0, 16)];',
    });
    expect(res.probe.value).toEqual(['2026-11-30T07:00', '2026-12-01T03:00']);
  });
});

describe('invoke.schedule: the event EventBridge Scheduler sends', () => {
  const ECHO = 'export const handler = async (event) => event;';

  it('is an empty event when the schedule has no input', async () => {
    const res = await run(ECHO, { scenario: { clock: CLOCK }, invoke: { schedule: {} } });
    expect(res.invoke.response).toEqual({});
    expect(res.transcript[0].text).toMatch(/EventBridge Scheduler runs the schedule weekly-digest .*an empty event/);
  });

  it('fills in the context attributes of the input, on the minute of the practice clock', async () => {
    const input = { scheduledTime: '<aws.scheduler.scheduled-time>', schedule: '<aws.scheduler.schedule-arn>', execution: '<aws.scheduler.execution-id>', attempt: '<aws.scheduler.attempt-number>' };
    const res = await run(ECHO, { scenario: { clock: CLOCK, aws: { account: '444455556666', region: 'eu-west-1' } }, invoke: { schedule: { input, name: 'digest' } } });
    expect(res.invoke.response).toMatchObject({
      scheduledTime: '2026-11-30T07:00:00Z',
      schedule: 'arn:aws:scheduler:eu-west-1:444455556666:schedule/default/digest',
      attempt: '1',
    });
    expect(res.invoke.response.execution).toMatch(/^[0-9a-f]{16}$/);
  });

  it('takes the input as JSON text too, with a time and an attempt of its own', async () => {
    const res = await run(ECHO, { invoke: { schedule: { input: '{"at":"<aws.scheduler.scheduled-time>","n":<aws.scheduler.attempt-number>}', at: '2026-11-23T08:00:00+01:00', attempt: 3 } } });
    expect(res.invoke.response).toEqual({ at: '2026-11-23T07:00:00Z', n: 3 });
  });

  it('sends the legacy scheduled rule\'s "Scheduled Event" when asked for a rule', async () => {
    const res = await run(ECHO, { scenario: { clock: CLOCK }, invoke: { schedule: { rule: true, name: 'SampleRule' } } });
    expect(res.invoke.response).toMatchObject({
      version: '0', 'detail-type': 'Scheduled Event', source: 'aws.events', account: '111122223333', time: '2026-11-30T07:00:00Z',
      region: 'us-east-1', resources: ['arn:aws:events:us-east-1:111122223333:rule/SampleRule'], detail: {},
    });
  });

  it('is there for probes, and as a function for the tests', async () => {
    const res = await run(ECHO, { scenario: { clock: CLOCK }, probe: 'return practice.scheduledEvent({ input: { t: "<aws.scheduler.scheduled-time>" }, attempt: 2 });' });
    expect(res.probe.value).toEqual({ t: '2026-11-30T07:00:00Z' });
    expect(scheduledEventFor({ input: { a: '<aws.scheduler.attempt-number>' }, attempt: 2 })).toEqual({ a: '2' });
    expect(() => scheduledEventFor({ input: 'not json' })).toThrow(SyntaxError);
  });
});

describe('Amazon SES: the mailbox simulator', () => {
  const SEND = (to, from = 'digest@example.com') => `import { SESv2Client, SendEmailCommand } from '@aws-sdk/client-sesv2';
try {
  await new SESv2Client({}).send(new SendEmailCommand({ FromEmailAddress: '${from}', Destination: { ToAddresses: ['${to}'] }, Content: { Simple: { Subject: { Data: 'Hi' }, Body: { Text: { Data: 'Hello' } } } } }));
  console.log('sent');
} catch (e) { console.log(e.name, e.message); }`;
  const scenario = { aws: { ses: { verified: ['digest@example.com'] } } };

  it('takes mail for the simulator in the sandbox, labels included, without verifying it', async () => {
    for (const to of ['success@simulator.amazonses.com', 'bounce+ben@simulator.amazonses.com']) {
      expect((await run(SEND(to), { scenario })).stdout).toBe('sent\n');
    }
  });

  it('still refuses other unverified recipients, and the simulator as a sender', async () => {
    expect((await run(SEND('ana@example.org'), { scenario })).stdout).toMatch(/^MessageRejected Email address is not verified.*ana@example.org/);
    expect((await run(SEND('ana@example.org', 'success@simulator.amazonses.com'), { scenario })).stdout).toMatch(/^MessageRejected .*success@simulator\.amazonses\.com, ana@example\.org/);
  });
});
