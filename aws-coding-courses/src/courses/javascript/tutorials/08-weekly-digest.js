// Tutorial 8: the weekly digest. A Lambda function that Amazon EventBridge
// Scheduler runs every Monday morning: it finds everyone who asked for a
// digest (a sparse index on Tutorial 7's StudyTracker table), works out last
// week in each person's own time zone, reads that week's sessions with a
// Query on the sort key (every page), sums them up in a pure module, and
// emails each person through Amazon SES, once, even when Lambda or the
// schedule runs it twice.
//
// How the "try" steps are checked: the pure modules by calling them with
// cases around the edges (time zones, a run on Sunday, a new year, the change
// to summer time), the learner's own test by running it against a copy of
// summary.mjs with a bug planted in it, and the handler by running it on a
// fresh copy of the practice account (the page never resets it between runs):
// once on time, once as the same event delivered again, once re-run by hand
// after a failed address is fixed.
// The practice clock (scenario.clock) is Monday 30 November 2026, 07:00 UTC,
// when the schedule (08:00 in Madrid) fires.
//
// AWS facts, read on 2026-11-30 (re-read them when editing this tutorial):
// - Lambda async retries: a function error is retried twice (1 minute, then 2
//   minutes later); throttling (429) and system errors (500-series) for up to
//   6 hours; the same event can arrive more than once even without an error.
//   https://docs.aws.amazon.com/lambda/latest/dg/invocation-async-error-handling.html
// - Scheduler with no input: the Lambda guide says an empty event; the
//   Scheduler API reference says "a default notification". The tutorial only
//   relies on <aws.scheduler.scheduled-time> in the input, and keeps a fallback.
//   https://docs.aws.amazon.com/lambda/latest/dg/with-eventbridge-scheduler.html
//   https://docs.aws.amazon.com/scheduler/latest/APIReference/API_Target.html
// - Scheduler's retry policy: maximum event age 60 to 86,400 seconds, up to 185 retries.
//   https://docs.aws.amazon.com/scheduler/latest/APIReference/API_RetryPolicy.html
// - Cron fields and wildcards (* in one day field means ? in the other).
//   https://docs.aws.amazon.com/scheduler/latest/UserGuide/schedule-types.html
// - A conditional write whose condition is false still consumes write capacity.
//   https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/read-write-operations.html
// - SES: $0.10 per 1,000 emails, no ongoing free tier (new accounts' Free Tier
//   credits cover it). https://aws.amazon.com/ses/pricing/
// - SendEmail's IAM resource is the identity. https://docs.aws.amazon.com/service-authorization/latest/reference/list_amazonsimpleemailservicev2.html
// - Runtimes: nodejs24.x (deprecated Apr 30, 2028), nodejs26.x also exists.
//   https://docs.aws.amazon.com/lambda/latest/dg/lambda-runtimes.html
import { ANA, BEN } from './04-study-tracker';
import { ITEMS as TRACKER_ITEMS } from './07-design-the-data';

// ---------------------------------------------------------------------------
// The modules, as the learner sees them (and the same logic as plain
// functions for the checks: 08-weekly-digest.test.js proves they agree)
// ---------------------------------------------------------------------------

const WEEK_HEAD = `// week.mjs: which week a digest is about. Pure: no AWS, no clock, no console.

// The calendar date and weekday of an instant in a time zone.
// weekday: 1 = Monday ... 7 = Sunday, as in ISO 8601 (JavaScript's getDay() has 0 = Sunday)
export function localDay(instant, timeZone) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: 'numeric', day: 'numeric', weekday: 'short' })
    .formatToParts(instant);
  const p = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return { y: Number(p.year), m: Number(p.month), d: Number(p.day), weekday: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(p.weekday) + 1 };
}

// How far a time zone's clocks are ahead of UTC at an instant, in milliseconds
// (Madrid in November: one hour; New York: minus five)
export function offset(instant, timeZone) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' })
    .formatToParts(instant);
  const p = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  const asIfUtc = Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day), Number(p.hour), Number(p.minute), Number(p.second));
  return asIfUtc - Math.floor(instant.getTime() / 1000) * 1000;
}

// The instant a calendar day starts (00:00) in a time zone
export function startOfDay(y, m, d, timeZone) {
  const midnightUtc = Date.UTC(y, m - 1, d);
  const guess = midnightUtc - offset(new Date(midnightUtc), timeZone);
  return new Date(midnightUtc - offset(new Date(guess), timeZone)); // again, in case the offset changed in between
}
`;

const WEEK_LABEL = `  const label = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', timeZone })
    .formatRange(start, new Date(end.getTime() - 1));`;

const WEEK_FN = `
// The last full week, Monday 00:00 to the next Monday 00:00, before \`scheduledTime\`,
// in the person's time zone: { key: '2026-11-23', start, end (ISO times, end not included), label }
export function weekBefore(scheduledTime, timeZone) {
  const today = localDay(new Date(scheduledTime), timeZone);
  // This week's Monday, then the one before it. Date.UTC counts on past the end
  // (or start) of a month: day 0 is the last day of the month before.
  const thisMonday = new Date(Date.UTC(today.y, today.m - 1, today.d - (today.weekday - 1)));
  const lastMonday = new Date(Date.UTC(today.y, today.m - 1, today.d - (today.weekday - 1) - 7));
  const start = startOfDay(lastMonday.getUTCFullYear(), lastMonday.getUTCMonth() + 1, lastMonday.getUTCDate(), timeZone);
  const end = startOfDay(thisMonday.getUTCFullYear(), thisMonday.getUTCMonth() + 1, thisMonday.getUTCDate(), timeZone);
${WEEK_LABEL}
  return { key: lastMonday.toISOString().slice(0, 10), start: start.toISOString(), end: end.toISOString(), label };
}
`;

const WEEK_STARTER_FN = `
// The last full week, Monday 00:00 to the next Monday 00:00, before \`scheduledTime\`,
// in the person's time zone: { key: '2026-11-23', start, end (ISO times, end not included), label }
export function weekBefore(scheduledTime, timeZone) {
  const today = localDay(new Date(scheduledTime), timeZone);
  // TODO 1: this week's Monday and last week's Monday, as calendar dates:
  //         new Date(Date.UTC(today.y, today.m - 1, <a day number>)). today.weekday is
  //         1 on a Monday, so today.d - (today.weekday - 1) is this week's Monday.
  //         (Date.UTC counts on past the start of a month: day 0 is the last day of the month before.)
  // TODO 2: start and end: when those two Mondays begin in the person's time zone (startOfDay).
  //         Not "start + 7 days": a week with a change to summer time is an hour shorter.
  const start = new Date(scheduledTime);
  const end = new Date(scheduledTime);
${WEEK_LABEL}
  // TODO 3: key: last week's Monday as text, like '2026-11-23'
  return { key: '', start: start.toISOString(), end: end.toISOString(), label };
}
`;

export const WEEK_STARTER = `${WEEK_HEAD}${WEEK_STARTER_FN}`;
export const WEEK_SOLUTION = `${WEEK_HEAD}${WEEK_FN}`;

const SUMMARY_HEAD = `// summary.mjs: a person's week in numbers, and the email that says it. Pure, like week.mjs.

// The calendar date of an ISO time in a time zone, as text: '2026-11-23'
// (Canadian English writes dates year first, which is why 'en-CA')
export const localDate = (iso, timeZone) =>
  new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso));
`;

const SUMMARIZE_FN = `
// sessions: [{ studiedAt, deckId, minutes }], all from one person's week
export function summarize(sessions, timeZone) {
  const minutes = sessions.reduce((sum, s) => sum + s.minutes, 0);
  const days = Object.entries(Object.groupBy(sessions, (s) => localDate(s.studiedAt, timeZone)))
    .map(([date, list]) => ({ date, minutes: list.reduce((sum, s) => sum + s.minutes, 0) }));
  const decks = Object.entries(Object.groupBy(sessions, (s) => s.deckId))
    .map(([deckId, list]) => ({ deckId, sessions: list.length, minutes: list.reduce((sum, s) => sum + s.minutes, 0) }))
    .sort((a, b) => b.minutes - a.minutes || a.deckId.localeCompare(b.deckId));
  // The day with the most minutes; on a tie, the earlier day
  const busiest = days.reduce((best, day) => (!best || day.minutes > best.minutes || (day.minutes === best.minutes && day.date < best.date) ? day : best), null);
  return { sessions: sessions.length, minutes, days: days.length, decks, busiest };
}
`;

const SUMMARIZE_STARTER_FN = `
// sessions: [{ studiedAt, deckId, minutes }], all from one person's week
export function summarize(sessions, timeZone) {
  // TODO 1: minutes: all minutes added up (reduce)
  // TODO 2: the days, in the person's time zone: group the sessions by localDate(s.studiedAt, timeZone)
  //         (Object.groupBy), and map each group to { date, minutes }
  // TODO 3: decks: one { deckId, sessions, minutes } per deck, most minutes first
  //         (on a tie, by deckId: a.deckId.localeCompare(b.deckId))
  // TODO 4: busiest: the day with the most minutes, { date, minutes } (on a tie, the earlier date),
  //         or null for a week without sessions
  return { sessions: sessions.length, minutes: 0, days: 0, decks: [], busiest: null };
}
`;

const DIGEST_TEXT_FN = `
const duration = (minutes) => (minutes < 60 ? \`\${minutes} min\` : \`\${Math.floor(minutes / 60)} h \${minutes % 60} min\`);
const plural = (n, word) => \`\${n} \${word}\${n === 1 ? '' : 's'}\`;

// The email: { subject, text }. person: { name }, week: from weekBefore, summary: from summarize
export function digestText(person, week, summary) {
  const subject = \`Your study week, \${week.label}\`;
  if (!summary.sessions) {
    return { subject, text: \`Hi \${person.name},\\n\\nNo study sessions last week (\${week.label}). Ten minutes today is a good restart.\\n\` };
  }
  // A calendar date names its weekday the same everywhere: read it at noon UTC
  const busiest = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
    .format(new Date(\`\${summary.busiest.date}T12:00:00Z\`));
  const decks = summary.decks.map((d) => \`- \${d.deckId}: \${duration(d.minutes)} in \${plural(d.sessions, 'session')}\`).join('\\n');
  return {
    subject,
    text: \`Hi \${person.name},\\n\\n\${week.label}: \${plural(summary.sessions, 'session')}, \${duration(summary.minutes)}, on \${summary.days} of 7 days.\\n\`
      + \`Your busiest day: \${busiest} (\${duration(summary.busiest.minutes)}).\\n\\n\${decks}\\n\\nSee you next week!\\n\`,
  };
}
`;

export const SUMMARY_STARTER = `${SUMMARY_HEAD}${SUMMARIZE_STARTER_FN}${DIGEST_TEXT_FN}`;
export const SUMMARY_SOLUTION = `${SUMMARY_HEAD}${SUMMARIZE_FN}${DIGEST_TEXT_FN}`;

const TEST_HEAD = `// summary.test.mjs: run with node --test. No AWS, no clock: summarize only does arithmetic.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { summarize } from './summary.mjs';

const session = (studiedAt, deckId, minutes) => ({ studiedAt, deckId, minutes });

test('adds up a week', () => {
  const week = [
    session('2026-11-23T08:00:00.000Z', 'aws-basics', 20),
    session('2026-11-23T19:00:00.000Z', 'exam-traps', 30),
    session('2026-11-25T08:00:00.000Z', 'aws-basics', 15),
  ];
  const result = summarize(week, 'UTC');
  assert.equal(result.sessions, 3);
  assert.equal(result.minutes, 65);
  assert.equal(result.days, 2);
  assert.deepEqual(result.decks, [
    { deckId: 'aws-basics', sessions: 2, minutes: 35 },
    { deckId: 'exam-traps', sessions: 1, minutes: 30 },
  ]);
  assert.deepEqual(result.busiest, { date: '2026-11-23', minutes: 50 });
});

test('a week off', () => {
  assert.deepEqual(summarize([], 'Europe/Madrid'), { sessions: 0, minutes: 0, days: 0, decks: [], busiest: null });
});
`;

export const TEST_STARTER = `${TEST_HEAD}
// TODO: a test that fails when the days are counted in UTC instead of the person's time zone.
//       Ben lives in New York (America/New_York, five hours behind UTC in November). A session
//       at 03:00 UTC on Tuesday 24 November is still Monday 23 November for him.
`;

export const TEST_SOLUTION = `${TEST_HEAD}
test('counts the days in the person\\'s time zone', () => {
  // 22:00 on Monday and 03:00 on Tuesday (UTC) are both Monday evening in New York
  const monday = [session('2026-11-23T22:00:00.000Z', 'aws-basics', 10), session('2026-11-24T03:00:00.000Z', 'aws-basics', 15)];
  const result = summarize(monday, 'America/New_York');
  assert.equal(result.days, 1);
  assert.deepEqual(result.busiest, { date: '2026-11-23', minutes: 25 });
});
`;

const MAIL_MJS = `// mail.mjs: one email through Amazon SES. The only file that knows about SES.
import { SESv2Client, SendEmailCommand } from '@aws-sdk/client-sesv2';

const ses = new SESv2Client({}); // created once, reused while the function stays warm

export async function sendDigest(to, { subject, text }) {
  const { MessageId } = await ses.send(new SendEmailCommand({
    FromEmailAddress: process.env.FROM_ADDRESS,
    Destination: { ToAddresses: [to] },
    Content: { Simple: { Subject: { Data: subject }, Body: { Text: { Data: text } } } },
  }));
  return MessageId;
}
`;

// --- The handler, in two stages ---------------------------------------------

const INDEX_DOC = `// index.mjs: the weekly digest. EventBridge Scheduler runs it every Monday at 08:00
// (Europe/Madrid), with the input {"scheduledTime":"<aws.scheduler.scheduled-time>"}.`;

const SUBSCRIBERS_FN = `
// Everyone who asked for the digest. The sparse index Digest holds only the
// SETTINGS items that have a digest attribute, with email, name and timeZone.
async function subscribers() {
  const people = [];
  for await (const page of paginateQuery({ client: db }, {
    TableName: TABLE,
    IndexName: 'Digest',
    KeyConditionExpression: 'digest = :weekly',
    ExpressionAttributeValues: { ':weekly': 'weekly' },
  })) people.push(...page.Items);
  return people;
}
`;

const SESSIONS_FN = `
// A person's sessions in a week: their partition, sort keys from the week's start up to
// the last millisecond before its end (BETWEEN includes both ends), every page
async function sessionsIn(userId, week) {
  const last = new Date(Date.parse(week.end) - 1).toISOString();
  const sessions = [];
  for await (const page of paginateQuery({ client: db }, {
    TableName: TABLE,
    KeyConditionExpression: 'userId = :u AND sk BETWEEN :from AND :to',
    ExpressionAttributeValues: { ':u': userId, ':from': \`SESSION#\${week.start}\`, ':to': \`SESSION#\${last}\` },
    ProjectionExpression: 'studiedAt, deckId, minutes',
  })) sessions.push(...page.Items);
  return sessions;
}
`;

const SESSIONS_STARTER_FN = `
// A person's sessions in a week
async function sessionsIn(userId, week) {
  // TODO 2: Query the person's partition for the sessions of the week, every page:
  //         KeyConditionExpression 'userId = :u AND sk BETWEEN :from AND :to', with
  //         :from \`SESSION#\${week.start}\` and :to the session key of the last millisecond
  //         before week.end (BETWEEN includes both ends, and week.end belongs to next week).
  //         paginateQuery({ client: db }, { ... }) in a for await loop, as in Tutorial 7.
  return [];
}
`;

const SCHEDULED_AT = `  // The time the schedule was meant to run, not the time this run started: a late or
  // repeated delivery must still be about the same week. No scheduledTime (an empty event): use now.
  const at = event.scheduledTime ? new Date(event.scheduledTime) : new Date();`;

const READ_HEAD = `${INDEX_DOC}
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, paginateQuery } from '@aws-sdk/lib-dynamodb';
import { weekBefore } from './week.mjs';
import { summarize } from './summary.mjs';

const db = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const TABLE = process.env.TABLE_NAME;
${SUBSCRIBERS_FN}`;

export const READ_STARTER = `${READ_HEAD}${SESSIONS_STARTER_FN}
export const handler = async (event) => {
  // TODO 1: the time this run is about: event.scheduledTime when the event has it, else now
  const at = new Date();
  const people = [];
  for (const person of await subscribers()) {
    const week = weekBefore(at, person.timeZone);
    // TODO 3: summarize this person's sessions in that week
    const summary = summarize([], person.timeZone);
    console.log(\`\${person.userId}: week of \${week.key}, \${summary.sessions} sessions\`);
    people.push({ userId: person.userId, week: week.key, ...summary });
  }
  return { at: at.toISOString(), people };
};
`;

export const READ_SOLUTION = `${READ_HEAD}${SESSIONS_FN}
export const handler = async (event) => {
${SCHEDULED_AT}
  const people = [];
  for (const person of await subscribers()) {
    const week = weekBefore(at, person.timeZone);
    const summary = summarize(await sessionsIn(person.userId, week), person.timeZone);
    console.log(\`\${person.userId}: week of \${week.key}, \${summary.sessions} sessions\`);
    people.push({ userId: person.userId, week: week.key, ...summary });
  }
  return { at: at.toISOString(), people };
};
`;

const SEND_HEAD = `${INDEX_DOC}
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, DeleteCommand, paginateQuery } from '@aws-sdk/lib-dynamodb';
import { weekBefore } from './week.mjs';
import { summarize, digestText } from './summary.mjs';
import { sendDigest } from './mail.mjs';

const db = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const TABLE = process.env.TABLE_NAME;
${SUBSCRIBERS_FN}${SESSIONS_FN}`;

const CLAIM_FNS = `
// Claim this person's digest for this week: a DIGEST#<week> item in their partition,
// written only if it isn't there yet. false: an earlier run already claimed it.
async function claim(userId, week) {
  try {
    await db.send(new PutCommand({
      TableName: TABLE,
      Item: { userId, sk: \`DIGEST#\${week.key}\`, claimedAt: new Date().toISOString() },
      ConditionExpression: 'attribute_not_exists(sk)',
    }));
    return true;
  } catch (err) {
    if (err.name === 'ConditionalCheckFailedException') return false;
    throw err;
  }
}

// Give the claim back when the email didn't go out, so a re-run (the same event again) tries again
async function release(userId, week) {
  await db.send(new DeleteCommand({ TableName: TABLE, Key: { userId, sk: \`DIGEST#\${week.key}\` } }));
}
`;

const CLAIM_STARTER_FNS = `
// Claim this person's digest for this week. false: an earlier run already claimed it.
async function claim(userId, week) {
  // TODO 1: put { userId, sk: \`DIGEST#\${week.key}\`, claimedAt: new Date().toISOString() }
  //         with ConditionExpression 'attribute_not_exists(sk)', and return true.
  //         When DynamoDB answers ConditionalCheckFailedException, return false (any other error: throw it on).
  return true;
}

// Give the claim back when the email didn't go out, so a re-run (the same event again) tries again
async function release(userId, week) {
  // TODO 2: delete that DIGEST# item (DeleteCommand with its Key)
}
`;

export const SEND_STARTER = `${SEND_HEAD}${CLAIM_STARTER_FNS}
export const handler = async (event) => {
${SCHEDULED_AT}
  const counts = { sent: 0, skipped: 0, failed: 0 };
  for (const person of await subscribers()) {
    const week = weekBefore(at, person.timeZone);
    // TODO 3: claim first: when claim() says false, count it as skipped and go on with the next person.
    // TODO 4: if anything fails for this person: release the claim, log what failed
    //         (console.error with the userId and the error's name), count it, and go on.
    const summary = summarize(await sessionsIn(person.userId, week), person.timeZone);
    await sendDigest(person.email, digestText(person, week, summary));
    counts.sent += 1;
  }
  console.log(JSON.stringify(counts));
  return counts;
};
`;

const SEND_LOOP = `  for (const person of await subscribers()) {
    const week = weekBefore(at, person.timeZone);
    if (!(await claim(person.userId, week))) {
      counts.skipped += 1;
      continue;
    }
    try {
      const summary = summarize(await sessionsIn(person.userId, week), person.timeZone);
      await sendDigest(person.email, digestText(person, week, summary));
      counts.sent += 1;
    } catch (err) {
      await release(person.userId, week);
      console.error(\`Digest for \${person.userId} (week of \${week.key}) failed: \${err.name}: \${err.message}\`);
      counts.failed += 1;
    }
  }`;

export const SEND_SOLUTION = `${SEND_HEAD}${CLAIM_FNS}
export const handler = async (event) => {
${SCHEDULED_AT}
  const counts = { sent: 0, skipped: 0, failed: 0 };
${SEND_LOOP}
  console.log(JSON.stringify(counts));
  return counts;
};
`;

// ---------------------------------------------------------------------------
// The same logic as functions, for the checks
// ---------------------------------------------------------------------------

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const partsOf = (instant, timeZone, options) => Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone, ...options }).formatToParts(instant).map((p) => [p.type, p.value]));
const localDay = (instant, timeZone) => {
  const p = partsOf(instant, timeZone, { year: 'numeric', month: 'numeric', day: 'numeric', weekday: 'short' });
  return { y: Number(p.year), m: Number(p.month), d: Number(p.day), weekday: WEEKDAYS.indexOf(p.weekday) + 1 };
};
const offset = (instant, timeZone) => {
  const p = partsOf(instant, timeZone, { hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
  return Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day), Number(p.hour), Number(p.minute), Number(p.second)) - Math.floor(instant.getTime() / 1000) * 1000;
};
const startOfDay = (y, m, d, timeZone) => {
  const midnightUtc = Date.UTC(y, m - 1, d);
  return new Date(midnightUtc - offset(new Date(midnightUtc - offset(new Date(midnightUtc), timeZone)), timeZone));
};
const ymd = (date) => [date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate()];

/** The last full week before `scheduledTime` in a time zone: { key, start, end } (no label: it differs between browsers) */
export const refWeek = (scheduledTime, timeZone) => {
  const today = localDay(new Date(scheduledTime), timeZone);
  const thisMonday = new Date(Date.UTC(today.y, today.m - 1, today.d - (today.weekday - 1)));
  const lastMonday = new Date(Date.UTC(today.y, today.m - 1, today.d - (today.weekday - 1) - 7));
  return { key: lastMonday.toISOString().slice(0, 10), start: startOfDay(...ymd(lastMonday), timeZone).toISOString(), end: startOfDay(...ymd(thisMonday), timeZone).toISOString() };
};

const localDate = (iso, timeZone) => {
  const p = partsOf(new Date(iso), timeZone, { year: 'numeric', month: '2-digit', day: '2-digit' });
  return `${p.year}-${p.month}-${p.day}`;
};
const sumMinutes = (list) => list.reduce((n, s) => n + s.minutes, 0);
const groupsOf = (list, keyOf) => list.reduce((groups, item) => { (groups[keyOf(item)] ||= []).push(item); return groups; }, {});

/** What summarize must answer */
export const refSummary = (sessions, timeZone) => {
  const days = Object.entries(groupsOf(sessions, (s) => localDate(s.studiedAt, timeZone))).map(([date, list]) => ({ date, minutes: sumMinutes(list) }));
  const decks = Object.entries(groupsOf(sessions, (s) => s.deckId)).map(([deckId, list]) => ({ deckId, sessions: list.length, minutes: sumMinutes(list) }))
    .sort((a, b) => b.minutes - a.minutes || (a.deckId < b.deckId ? -1 : 1));
  const busiest = days.reduce((best, day) => (!best || day.minutes > best.minutes || (day.minutes === best.minutes && day.date < best.date) ? day : best), null);
  return { sessions: sessions.length, minutes: sumMinutes(sessions), days: days.length, decks, busiest };
};

// ---------------------------------------------------------------------------
// The practice account: Tutorial 7's table, with digest settings and an index
// ---------------------------------------------------------------------------

export const CARLA = '0a7f3c21-5d9e-4b8a-a1c4-7e2f9d3b6c58';
export const DEV = '9b4e2d18-c3a7-4f15-8e90-2d6b1f7a3c44';
const NOT_SUBSCRIBED = '7d3e1f52-0a9b-4c6e-8f21-5b4d9e2a7c13'; // one of Tutorial 7's other people

export const PEOPLE = [
  { userId: ANA, name: 'Ana', email: 'ana@example.com', timeZone: 'Europe/Madrid' },
  { userId: BEN, name: 'Ben', email: 'ben@example.com', timeZone: 'America/New_York' },
  // carla@example.org isn't verified: in the SES sandbox, mail to her is refused (MessageRejected)
  { userId: CARLA, name: 'Carla', email: 'carla@example.org', timeZone: 'Asia/Tokyo' },
  { userId: DEV, name: 'Dev', email: 'dev@example.com', timeZone: 'Pacific/Honolulu' },
];
const personOf = (userId) => PEOPLE.find((p) => p.userId === userId);

const at = (iso, deckId, minutes) => ({ studiedAt: iso, deckId, minutes, cards: minutes * 2, known: minutes });
// Sessions near the edges of the weeks, each a trap for one mistake
const EDGE_SESSIONS = [
  // Ana, Madrid (UTC+1): 00:30 on Monday 23rd in Madrid is still Sunday in UTC; 00:20 on Monday 30th is next week
  [ANA, at('2026-11-22T23:30:00.000Z', 'serverless', 25)],
  [ANA, at('2026-11-29T23:20:00.000Z', 'aws-basics', 15)],
  // Ben, New York (UTC-5): Sunday 22nd 23:00 (the week before, left out), Sunday 29th 23:30 (in the digest's week),
  // and one at exactly 00:00 on Monday 30th, the first moment of the next week
  [BEN, at('2026-11-23T04:00:00.000Z', 'exam-traps', 20)],
  [BEN, at('2026-11-30T04:30:00.000Z', 'serverless', 30)],
  [BEN, at('2026-11-30T05:00:00.000Z', 'aws-basics', 12)],
  // Carla, Tokyo (UTC+9)
  [CARLA, at('2026-11-17T10:00:00.000Z', 'aws-basics', 30)],
  [CARLA, at('2026-11-22T15:30:00.000Z', 'iam-deep-dive', 40)],
  [CARLA, at('2026-11-24T11:00:00.000Z', 'iam-deep-dive', 35)],
  [CARLA, at('2026-11-26T12:15:00.000Z', 'aws-basics', 20)],
  [CARLA, at('2026-11-28T01:00:00.000Z', 'serverless', 45)],
  [CARLA, at('2026-11-29T15:10:00.000Z', 'aws-basics', 10)],
  // Dev, Honolulu (UTC-10): at 07:00 UTC on Monday 30th it's still Sunday evening there,
  // so his last full week is 16 to 22 November
  [DEV, at('2026-11-16T09:30:00.000Z', 'aws-basics', 15)],
  [DEV, at('2026-11-17T04:00:00.000Z', 'serverless', 25)],
  [DEV, at('2026-11-20T20:00:00.000Z', 'serverless', 35)],
  [DEV, at('2026-11-21T03:00:00.000Z', 'exam-traps', 20)],
  [DEV, at('2026-11-23T08:00:00.000Z', 'aws-basics', 30)],
  [DEV, at('2026-11-24T19:00:00.000Z', 'exam-traps', 40)],
].map(([userId, s]) => ({ userId, sk: `SESSION#${s.studiedAt}`, ...s }));

const settings = (item) => {
  const person = item.sk === 'SETTINGS' && personOf(item.userId);
  return person ? { ...item, digest: 'weekly', email: person.email, name: person.name, timeZone: person.timeZone } : item;
};

const BASE_ITEMS = [
  ...TRACKER_ITEMS.map(settings),
  { userId: CARLA, sk: 'SETTINGS', dailyGoal: 30, reminders: true, digest: 'weekly', email: 'carla@example.org', name: 'Carla', timeZone: 'Asia/Tokyo' },
  { userId: DEV, sk: 'SETTINGS', dailyGoal: 20, reminders: false, digest: 'weekly', email: 'dev@example.com', name: 'Dev', timeZone: 'Pacific/Honolulu' },
  { userId: NOT_SUBSCRIBED, sk: 'SETTINGS', dailyGoal: 10, reminders: true }, // no digest: not in the index
  ...EDGE_SESSIONS,
];

export const SCHEDULED_TIME = '2026-11-30T07:00:00Z';
const CLOCK = '2026-11-30T07:00:12.000Z'; // the schedule fired a few seconds ago
const TABLE = 'StudyTracker';

// Ana pastes whole chapters into her notes: her last week is more than one 1 MB page
// (about 1.6 MB, so the page ends well before her last session: the item that crosses 1 MB is still on it)
const anaWeek = refWeek(SCHEDULED_TIME, 'Europe/Madrid');
const inWeek = (s, week) => s.studiedAt >= week.start && s.studiedAt < week.end;
const ANA_WEEK_COUNT = BASE_ITEMS.filter((i) => i.userId === ANA && i.studiedAt && inWeek(i, anaWeek)).length;
const NOTE = 'Notes: '.padEnd(Math.ceil(1600000 / ANA_WEEK_COUNT), 'IAM policies, S3 storage classes, Lambda limits. ');
export const ITEMS = BASE_ITEMS.map((i) => (i.userId === ANA && i.studiedAt && inWeek(i, anaWeek) ? { ...i, notes: NOTE } : i));

const tableWith = (items) => ({
  [TABLE]: {
    key: ['userId', 'sk'],
    types: { userId: 'S', sk: 'S' },
    indexes: {
      ByDeck: { key: ['deckId', 'studiedAt'], projection: 'KEYS_ONLY' },
      Digest: { key: ['digest', 'userId'], projection: ['email', 'name', 'timeZone'] },
    },
    items,
  },
});

export const AWS = { dynamodb: tableWith(ITEMS), ses: { sandbox: true, verified: ['example.com'] } };
const SCENARIO = { clock: CLOCK, env: { TABLE_NAME: TABLE, FROM_ADDRESS: 'digest@example.com' }, aws: AWS };
const READ_SCENARIO = { clock: CLOCK, env: { TABLE_NAME: TABLE }, aws: { dynamodb: tableWith(BASE_ITEMS) } };

/** Each subscriber's week and summary, worked out from the same data */
export const expectedDigests = (scheduledTime = SCHEDULED_TIME) => PEOPLE.map((p) => {
  const week = refWeek(scheduledTime, p.timeZone);
  const sessions = ITEMS.filter((i) => i.userId === p.userId && i.studiedAt && inWeek(i, week));
  return { ...p, week, summary: refSummary(sessions, p.timeZone) };
});

const SCHEDULE_INPUT = { scheduledTime: '<aws.scheduler.scheduled-time>' };
const INVOKE = { schedule: { input: SCHEDULE_INPUT, name: 'weekly-digest' }, timeout: 60 };

// ---------------------------------------------------------------------------
// Probes
// ---------------------------------------------------------------------------

// Week: call weekBefore with times and zones around the edges
export const WEEK_CASES = [
  ['2026-11-30T07:00:00Z', 'Europe/Madrid', 'the schedule\'s time, for Ana in Madrid'],
  ['2026-11-30T07:00:00Z', 'America/New_York', 'the same time, for Ben in New York'],
  ['2026-11-30T07:00:00Z', 'Asia/Tokyo', 'the same time, for Carla in Tokyo'],
  ['2026-11-30T07:00:00Z', 'Pacific/Honolulu', 'the same time, for Dev in Honolulu, where it is still Sunday evening'],
  ['2026-11-30T07:00:00Z', 'UTC', 'the same time, in UTC'],
  ['2026-11-30T23:30:00Z', 'Europe/Madrid', 'a late run at 00:30 on Tuesday in Madrid'],
  ['2026-11-29T12:00:00Z', 'Europe/Madrid', 'a run on Sunday 29 November'],
  ['2027-01-04T07:00:00Z', 'Europe/Madrid', 'Monday 4 January 2027, the first run of the new year'],
  ['2027-03-29T06:00:00Z', 'Europe/Madrid', 'Monday 29 March 2027, after the change to summer time on Sunday 28 March'],
];

// The clock is moved far from every case while weekBefore runs: an answer that reads it shows
export const FAR_CLOCK = '2031-06-18T12:00:00.000Z';
const WEEK_PROBE = `if (!mod || typeof mod !== 'object' || !Object.keys(mod).length) return { notLoaded: true }; // a file that failed to load exports nothing
if (typeof mod.weekBefore !== 'function') return { missing: true };
const cases = ${JSON.stringify(WEEK_CASES.map(([time, zone]) => [time, zone]))};
const __clock = practice.clock();
practice.clock('${FAR_CLOCK}');
try {
  return cases.map(([time, zone]) => {
    try {
      const w = mod.weekBefore(time, zone);
      return w && typeof w === 'object' ? { key: w.key, start: w.start, end: w.end, types: [typeof w.start, typeof w.end], label: typeof w.label } : { not: String(w) };
    } catch (e) { return { error: e.name + ': ' + e.message }; }
  });
} finally { practice.clock(__clock); }`;

// Summary: hidden tests run against the learner's summary.mjs, then the learner's
// own tests against the right summary.mjs and against one that counts days in UTC
export const SUMMARY_CASES = [
  ['the test file\'s week', [['2026-11-23T08:00:00.000Z', 'aws-basics', 20], ['2026-11-23T19:00:00.000Z', 'exam-traps', 30], ['2026-11-25T08:00:00.000Z', 'aws-basics', 15]], 'UTC'],
  ['a week off', [], 'Europe/Madrid'],
  ['Ben\'s Monday evening, in New York', [['2026-11-23T22:00:00.000Z', 'aws-basics', 10], ['2026-11-24T03:00:00.000Z', 'exam-traps', 15], ['2026-11-25T14:00:00.000Z', 'aws-basics', 20]], 'America/New_York'],
  ['Carla\'s week in Tokyo', [['2026-11-22T15:30:00.000Z', 'iam-deep-dive', 40], ['2026-11-24T11:00:00.000Z', 'iam-deep-dive', 35], ['2026-11-26T12:15:00.000Z', 'aws-basics', 20], ['2026-11-28T01:00:00.000Z', 'serverless', 45]], 'Asia/Tokyo'],
  ['two decks with the same minutes, and two days with the same minutes', [['2026-11-26T09:00:00.000Z', 'serverless', 30], ['2026-11-24T09:00:00.000Z', 'exam-traps', 30]], 'UTC'],
].map(([name, list, zone]) => [name, list.map(([studiedAt, deckId, minutes]) => ({ studiedAt, deckId, minutes })), zone]);

const HIDDEN_TESTS = `import { test } from 'node:test';
import assert from 'node:assert/strict';
import { summarize } from './summary.mjs';
const cases = ${JSON.stringify(SUMMARY_CASES)};
cases.forEach(([name, sessions, zone], n) => test(String(n), () => {
  const got = summarize(Object.freeze(JSON.parse(JSON.stringify(sessions)).map((s) => Object.freeze(s))), zone);
  assert.fail(JSON.stringify(got === undefined ? null : got));
}));
`;

// A copy of summary.mjs that counts days in UTC (its dates are the first 10 characters of studiedAt)
const UTC_DAYS = SUMMARY_SOLUTION.replace("new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso));", 'iso.slice(0, 10);');
if (UTC_DAYS === SUMMARY_SOLUTION) throw new Error('Tutorial 8: the UTC-days bug was not planted');

const SUMMARY_PROBE = `const brief = (r) => ({
  pass: r.pass, fail: r.fail, error: r.error && (r.error.name + ': ' + r.error.message),
  failed: r.tests.filter((t) => !t.ok && !t.skipped && !t.todo).map((t) => t.name), calls: r.aws.callCount,
});
// Every hidden test fails on purpose: its message is what summarize answered (or what it threw)
const own = await practice.runTests({ path: '__check.test.mjs', files: { '__check.test.mjs': ${JSON.stringify(HIDDEN_TESTS)} } });
const got = own.error ? { error: own.error.name + ': ' + own.error.message } : Object.fromEntries(own.tests.map((t) => {
  const m = t.error && t.error.message;
  try { return [t.name, { value: JSON.parse(m) }]; } catch { return [t.name, { error: (t.error && t.error.name) + ': ' + m }]; }
}));
return {
  got,
  right: brief(await practice.runTests({ path: 'summary.test.mjs', files: { 'summary.mjs': ${JSON.stringify(SUMMARY_SOLUTION)} } })),
  utcDays: brief(await practice.runTests({ path: 'summary.test.mjs', files: { 'summary.mjs': ${JSON.stringify(UTC_DAYS)} } })),
};`;

// Handlers: on a fresh copy of the practice account, put back afterwards
const HANDLER_HEAD = `if (typeof mod.handler !== 'function') return { noHandler: true };
const __saved = practice.checkpoint();
const __clock = practice.clock();
// One event, delivered or re-run several times: the same scheduled time, attempt-number 1 (Lambda's own retries reuse the event)
const event = () => practice.scheduledEvent({ input: ${JSON.stringify(SCHEDULE_INPUT)}, at: '${SCHEDULED_TIME}' });
const items = () => practice.state.dynamodb.${TABLE}.items;
const invoke = async (e) => {
  const before = practice.state.calls.length;
  let value;
  try {
    value = JSON.parse(JSON.stringify((await mod.handler(e, practice.context(60000, 'weekly-digest'))) ?? null));
  } catch (err) {
    return { crash: ((err && err.name) || 'Error') + ': ' + ((err && err.message) || err), calls: practice.state.calls.slice(before).map((c) => c.command) };
  }
  const calls = practice.state.calls.slice(before).map((c) => ({ command: c.command, index: c.input.IndexName || null, u: c.input.ExpressionAttributeValues ? c.input.ExpressionAttributeValues[':u'] || null : null, scanned: c.read ? c.read.scanned : null, sk: c.input.Item ? c.input.Item.sk : c.input.Key ? c.input.Key.sk : null, cond: c.input.ConditionExpression || null }));
  return { value, calls };
};
practice.restore();
try {`;
const HANDLER_TAIL = `} finally {
  practice.restore(__saved);
  practice.clock(__clock);
}`;

const READ_PROBE = `${HANDLER_HEAD}
  practice.clock('${CLOCK}');
  const onTime = await invoke(event());
  practice.clock('2026-11-30T11:30:00.000Z'); // a late delivery: a throttled event Lambda retries hours later
  const late = await invoke(event());
  practice.clock('${CLOCK}');
  const empty = await invoke({}); // a schedule without an input
  const people = (r) => (r.value && Array.isArray(r.value.people) ? r.value.people.map((p) => ({ userId: p.userId, week: p.week, sessions: p.sessions, minutes: p.minutes, days: p.days })) : null);
  return { onTime: { ...onTime, value: undefined, people: people(onTime) }, late: { crash: late.crash, people: people(late) }, empty: { crash: empty.crash, people: people(empty) } };
${HANDLER_TAIL}`;

const SEND_PROBE = `${HANDLER_HEAD}
  const sent = () => practice.state.ses.sent.map((m) => ({ to: m.to, subject: m.subject, text: m.text }));
  const markers = () => items().filter((i) => typeof i.sk === 'string' && i.sk.startsWith('DIGEST#')).map((i) => i.userId + ' ' + i.sk).sort();
  practice.clock('${CLOCK}');
  const first = await invoke(event());
  const afterFirst = { sent: sent(), markers: markers() };
  practice.clock('2026-11-30T09:15:00.000Z'); // the same event delivered again, two hours later (at least once)
  const second = await invoke(event());
  const afterSecond = { sent: sent().length, markers: markers() };
  practice.state.ses.verified.push('carla@example.org'); // her address is verified on Tuesday,
  practice.clock('2026-12-01T10:00:00.000Z'); // and someone re-runs Monday's event by hand
  const third = await invoke(event());
  const afterThird = { sent: sent().map((m) => m.to.join(',')), markers: markers() };
  return { first, afterFirst, second, afterSecond, third, afterThird };
${HANDLER_TAIL}`;

// ---------------------------------------------------------------------------
// Checks
// ---------------------------------------------------------------------------

// Equal as JSON, whatever order the learner wrote an object's keys in
const keysSorted = (v) => (Array.isArray(v) ? v.map(keysSorted) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, keysSorted(v[k])])) : v);
const same = (a, b) => JSON.stringify(keysSorted(a)) === JSON.stringify(keysSorted(b));
const DAY_MS = 24 * 60 * 60 * 1000;

const checkWeek = ({ probe, probeError }) => {
  if (probeError || !probe) return null;
  if (probe.notLoaded) return 'week.mjs didn\'t load. Press Run week.mjs to see the error and its line.';
  if (probe.missing) return 'week.mjs no longer exports weekBefore. Keep `export function weekBefore(scheduledTime, timeZone)`.';
  if (!Array.isArray(probe)) return null;
  for (let n = 0; n < WEEK_CASES.length; n += 1) {
    const [time, zone, what] = WEEK_CASES[n];
    const got = probe[n];
    const want = refWeek(time, zone);
    if (got.error) return `For ${what}, weekBefore threw ${got.error}. Run week.mjs's lines in the console to see where.`;
    if (got.not !== undefined) return 'weekBefore should return an object: { key, start, end, label }.';
    if (got.key === '' && got.start === new Date(time).toISOString()) return 'weekBefore still returns the starter\'s answer. Work out last week\'s Monday (TODO 1), the two instants (TODO 2) and the key (TODO 3).';
    const clockWeek = refWeek(FAR_CLOCK, zone);
    if (got.key === clockWeek.key && got.start === clockWeek.start) return `For ${what}, weekBefore answered the week before today's date (${clockWeek.key}), not the week before scheduledTime: it read the clock (new Date()). Start from the argument: localDay(new Date(scheduledTime), timeZone).`;
    if (got.types && got.types.some((t) => t !== 'string')) return 'start and end should be ISO times as text, like \'2026-11-22T23:00:00.000Z\': it returned Date objects. Call .toISOString() on them. (The handler puts them into sort keys, where a Date would turn into text like "Mon Nov 23 2026 ...".)';
    if (same([got.start, got.end], [want.start, want.end]) && got.key !== want.key) return `For ${what}, start and end are right, but the key should be last week's Monday, ${want.key}, as a calendar date: it was ${JSON.stringify(got.key)}. Take it from the Monday's date, lastMonday.toISOString().slice(0, 10), not from start (start is midnight in ${zone}, which can be the day before in UTC).`;
    if (got.start === new Date(Date.parse(time) - 7 * DAY_MS).toISOString()) return `For ${what}, the week starts exactly 7 days before the run: that's "the last 7 days", which moves with every run (a run an hour late reads a different hour of data). The digest is about a calendar week: from Monday 00:00 to the next Monday 00:00, in the person's time zone.`;
    if (same([got.key, got.start, got.end], [want.key, want.start, want.end])) continue;
    const thisWeek = refWeek(new Date(Date.parse(time) + 7 * DAY_MS).toISOString(), zone);
    if (got.start === thisWeek.start) return `For ${what}, that's this week, which isn't over yet. The digest is about the week before: last Monday, 7 days before this week's Monday.`;
    if (got.key && /^\d{4}-\d{2}-\d{2}$/.test(got.key) && new Date(`${got.key}T00:00:00Z`).getUTCDay() === 0) return `For ${what}, the week starts on a Sunday (${got.key}). JavaScript's getDay() counts from Sunday = 0, but an ISO week starts on Monday: use localDay(...).weekday, which is 1 on a Monday and 7 on a Sunday.`;
    if (got.start === want.start && got.key === want.key && got.end === new Date(Date.parse(want.start) + 7 * DAY_MS).toISOString()) return `For ${what}, the end is the start plus 7 × 24 hours, but that week had the change to summer time: it's an hour shorter. Work out the end the same way as the start: startOfDay(...) of this week's Monday.`;
    const utc = refWeek(time, 'UTC');
    if (zone !== 'UTC' && (got.key === utc.key && got.start === utc.start)) return `For ${what}, the week runs from midnight UTC, not midnight in ${zone}. Pass the person's time zone to startOfDay.`;
    if (got.key !== want.key) return `For ${what}, the key should be last week's Monday, ${want.key}: it was ${JSON.stringify(got.key)}. ${zone === 'Pacific/Honolulu' ? 'In Honolulu it is still Sunday 29 November: take the weekday from localDay in the person\'s time zone, not from UTC.' : 'lastMonday.toISOString().slice(0, 10) gives it as text.'}`;
    if (got.start !== want.start) return `For ${what}, the week should start at ${want.start} (Monday ${want.key}, 00:00 in ${zone}): it was ${got.start}. startOfDay(year, month, day, timeZone) gives that instant.`;
    return `For ${what}, the week should end at ${want.end} (the next Monday, 00:00 in ${zone}): it was ${got.end}.`;
  }
  return true;
};

// The engine names a module by its data: URL, kilobytes long: name the file instead
const tidy = (text, file) => String(text).replace(/'data:text\/javascript[^']*'/g, `'${file}'`);

const checkSummary = ({ probe, probeError }) => {
  if (probeError || !probe) return null;
  if (probe.got.error) return `summary.mjs couldn't be loaded: ${tidy(probe.got.error, './summary.mjs')}. Run it to see where.`;
  for (let n = 0; n < SUMMARY_CASES.length; n += 1) {
    const [what, sessions, zone] = SUMMARY_CASES[n];
    const r = probe.got[String(n)];
    const want = refSummary(sessions, zone);
    if (!r) return null;
    if (/groupBy is not a function/.test(r.error || '')) return 'Your browser is older than Object.groupBy (Lambda\'s Node.js 24 has it). Group with reduce instead: sessions.reduce((groups, s) => { (groups[key(s)] ||= []).push(s); return groups; }, {}).';
    if (/read[- ]only|frozen|not extensible|object is not extensible/i.test(r.error || '')) return `For ${what}, summarize changed the list of sessions it was given (${r.error}). A pure function leaves its arguments alone: sort or add to a copy, [...sessions].sort(...), not sessions itself.`;
    if (r.error) return `For ${what}, summarize threw ${tidy(r.error, './summary.mjs')}.`;
    const got = r.value || {};
    if (same(got, want)) continue;
    const utcDays = new Set(sessions.map((s) => s.studiedAt.slice(0, 10))).size;
    if (got.days === utcDays && utcDays !== want.days && got.minutes === want.minutes) return `For ${what}, the days were counted in UTC (${utcDays}), but in ${zone} the sessions fall on ${want.days} day${want.days === 1 ? '' : 's'}. Group them by localDate(s.studiedAt, timeZone), not by studiedAt.slice(0, 10).`;
    if (n === 0 && got.minutes === 0 && !got.decks?.length) return 'summarize still answers zeros. Add up the minutes (TODO 1), then the days, decks and busiest day.';
    if (got.minutes !== want.minutes) return `For ${what}, minutes should be ${want.minutes}: it was ${JSON.stringify(got.minutes)}. sessions.reduce((sum, s) => sum + s.minutes, 0)`;
    if (got.days === want.sessions && want.days !== want.sessions) return `For ${what}, days is the number of sessions. Count different days: group the sessions by localDate(s.studiedAt, timeZone), and count the groups.`;
    if (got.days !== want.days) return `For ${what}, days should be ${want.days}: it was ${JSON.stringify(got.days)}.`;
    if (!same(got.decks, want.decks)) {
      const byId = (list) => [...(list || [])].sort((a, b) => (a.deckId < b.deckId ? -1 : 1));
      if (same(byId(got.decks), byId(want.decks))) return `For ${what}, the decks are right but in the wrong order: the most minutes first, and on a tie by deckId: sort((a, b) => b.minutes - a.minutes || a.deckId.localeCompare(b.deckId)).`;
      return `For ${what}, decks should be ${JSON.stringify(want.decks)}: it was ${JSON.stringify(got.decks)}. One { deckId, sessions, minutes } per deck.`;
    }
    if (!same(got.busiest, want.busiest)) {
      if (!want.busiest) return 'For a week without sessions, busiest should be null: there is no busiest day.';
      return `For ${what}, busiest should be ${JSON.stringify(want.busiest)}: it was ${JSON.stringify(got.busiest)}. The day (in the person's time zone) with the most minutes, as { date, minutes }; on a tie, the earlier date.`;
    }
    if (got.sessions !== want.sessions) return `For ${what}, sessions should be ${want.sessions}.`;
    return `For ${what}, summarize should answer exactly { sessions, minutes, days, decks, busiest }: it answered ${JSON.stringify(got)}.`;
  }
  const { right, utcDays } = probe;
  if (right.error) return `summary.test.mjs couldn't be loaded (${tidy(right.error, './summary.mjs')}). Press Run the tests to see where.`;
  if (right.pass + right.fail === 0) return 'No test ran in summary.test.mjs. Keep the test() calls in it.';
  if (right.fail) return `"${right.failed[0]}" fails, although summarize is right. Run the tests and read what's under "failing tests": the first line says what the test expected, and what it got.`;
  if (right.pass < 3) return 'Add your own test to summary.test.mjs (the TODO): two tests ran, both given.';
  if (!utcDays.fail) return 'Your tests still pass when summarize counts the days in UTC. Add a test whose sessions fall on different days in UTC but on the same day in New York, like 22:00 on Monday and 03:00 on Tuesday (UTC), and assert that result.days is 1 for \'America/New_York\'.';
  return true;
};

const PERSON_NAMES = Object.fromEntries(PEOPLE.map((p) => [p.userId, p.name]));

const checkRead = ({ probe, probeError }) => {
  if (probeError || !probe) return null;
  if (probe.noHandler) return 'index.mjs should export the handler. Press Test with the sample event on index.mjs.';
  const { onTime, late, empty } = probe;
  if (onTime.crash) return `The function failed: ${onTime.crash}. Press Test with the sample event to see the error and its line.`;
  if (!onTime.people) return 'The handler should return { at, people: [...] }, one entry per subscriber, as the starter does.';
  const want = expectedDigests();
  const calls = onTime.calls || [];
  if (calls.some((c) => c.command === 'ScanCommand')) return `A Scan read all ${ITEMS.length} items of the table, everyone's notes included. Query each person's partition for their week: 'userId = :u AND sk BETWEEN :from AND :to'.`;
  const got = Object.fromEntries(onTime.people.map((p) => [p.userId, p]));
  if (want.every((p) => !got[p.userId]?.sessions)) return 'No sessions came back for anyone. Finish sessionsIn (TODO 2), and pass what it returns to summarize (TODO 3).';
  for (const p of want) {
    const g = got[p.userId];
    if (!g) return `${p.name} is missing from the answer: the starter's loop over subscribers() should stay.`;
    if (g.week !== p.week.key) return `${p.name}'s week should be the one starting ${p.week.key}: it was ${g.week}. Pass weekBefore the person's own time zone.`;
  }
  const anaGot = got[ANA];
  const ana = want.find((p) => p.userId === ANA);
  const anaQueries = calls.filter((c) => c.command === 'QueryCommand' && c.u === ANA);
  if (anaGot.sessions < ana.summary.sessions && anaQueries.length === 1) return `Ana's week came back with ${anaGot.sessions} of her ${ana.summary.sessions} sessions. Her notes make her week bigger than 1 MB, so the first answer stops early with a LastEvaluatedKey. Read every page: for await (const page of paginateQuery({ client: db }, { ... })).`;
  for (const p of want) {
    const scanned = calls.filter((c) => c.command === 'QueryCommand' && c.u === p.userId).reduce((n, c) => n + (c.scanned || 0), 0);
    const g = got[p.userId];
    if (scanned > p.summary.sessions + 1) return `For ${p.name}'s week of ${p.summary.sessions} sessions, DynamoDB read ${scanned} items: other weeks too, and you pay for every item read. Put the week in the key condition, sk BETWEEN :from AND :to, not in a filter or in JavaScript.`;
    if (p.userId === BEN && g.sessions === p.summary.sessions + 1) return 'Ben has one session too many: the one at exactly 00:00 on Monday 30 November in New York, which belongs to this week. BETWEEN includes both ends, so end :to one millisecond before week.end: new Date(Date.parse(week.end) - 1).toISOString().';
    if (g.sessions !== p.summary.sessions || g.minutes !== p.summary.minutes) return `${p.name} studied ${p.summary.sessions} times for ${p.summary.minutes} minutes in the week of ${p.week.key} (${p.timeZone}): the answer said ${g.sessions} times, ${g.minutes} minutes. Query from SESSION# + week.start to SESSION# + the last millisecond before week.end.`;
    if (g.days !== p.summary.days) return `${p.name}'s days should be ${p.summary.days}: it was ${g.days}. Summarize with the person's time zone: summarize(sessions, person.timeZone).`;
  }
  if (late.crash) return `Run again four and a half hours late, the function failed: ${late.crash}.`;
  const devLate = (late.people || []).find((p) => p.userId === DEV);
  const devWant = want.find((p) => p.userId === DEV);
  if (!devLate || devLate.week !== devWant.week.key || devLate.sessions !== devWant.summary.sessions) {
    return `Run four and a half hours late (as a throttled event that Lambda retries hours later can be), the function gave Dev a different week (${devLate?.week}). At 11:30 UTC it's already Monday in Honolulu, so "now" moves him into the next week, and he could get two digests. Use the time the schedule was meant to run: new Date(event.scheduledTime) (TODO 1).`;
  }
  if (empty.crash) return `Invoked with an empty event ({}, which the Lambda guide says a schedule with no input sends), the function failed: ${empty.crash}. When event.scheduledTime isn't there, use new Date().`;
  if (!same(empty.people, onTime.people)) return 'Invoked with an empty event ({}), the answer should be the same as on time a few seconds earlier: when event.scheduledTime isn\'t there, use new Date().';
  return true;
};

const checkSend = ({ probe, probeError }) => {
  if (probeError || !probe) return null;
  if (probe.noHandler) return 'index.mjs should export the handler. Press Test with the sample event on index.mjs.';
  const { first, afterFirst, second, afterSecond, third, afterThird } = probe;
  const want = expectedDigests();
  const carla = want.find((p) => p.userId === CARLA);
  const others = want.filter((p) => p.userId !== CARLA);
  const allCalls = [...(first.calls || []), ...(second.calls || []), ...(third.calls || [])];
  if (first.crash) {
    if (/MessageRejected/.test(first.crash)) return `SES refused Carla's email (her address, ${carla.email}, isn't verified in the sandbox), and that one error failed the whole run${afterFirst.sent.length ? '' : ': nobody got a digest'}. In a loop, everyone after her is left out; with Promise.all, one rejected promise rejects the whole Promise.all. Put each person's work in its own try / catch: release the claim, log the error, count it as failed, and go on (TODO 4).`;
    return `The function failed: ${first.crash}. Press Test with the sample event to see the error and its line.`;
  }
  const to = afterFirst.sent.map((m) => m.to.join(','));
  // A claim is a write of a DIGEST# item: a PutCommand, or an UpdateCommand that creates it
  const isClaim = (c) => (c.command === 'PutCommand' || c.command === 'UpdateCommand') && /^DIGEST#/.test(c.sk || '');
  if (!allCalls.some(isClaim)) return 'Nothing marks a digest as sent, so the same event delivered twice would send everyone a second one. Claim first (TODO 1): put a DIGEST#<week> item in the person\'s partition before sending.';
  for (const p of others) {
    const n = to.filter((t) => t === p.email).length;
    if (n === 0) return `${p.name} (${p.email}) got no digest on the first run. Claim, summarize, send: in that order, for everyone.`;
    if (n > 1) return `${p.name} got ${n} digests in one run.`;
  }
  if (to.includes(carla.email)) return 'Carla\'s address isn\'t verified, so SES refuses it in the sandbox: no email to her should have been sent.';
  for (const p of others) {
    const mail = afterFirst.sent.find((m) => m.to.join(',') === p.email);
    const says = [p.name, `${p.summary.sessions} session`, duration(p.summary.minutes)];
    if (!String(mail.subject).startsWith('Your study week') || !says.every((w) => String(mail.text).includes(w))) {
      return `${p.name}'s email should say their week (${p.summary.sessions} sessions, ${duration(p.summary.minutes)}): it says "${String(mail.text).slice(0, 140)}". Send what digestText(person, week, summarize(...)) returns.`;
    }
  }
  const unconditional = allCalls.find((c) => isClaim(c) && !c.cond);
  if (afterSecond.sent > afterFirst.sent.length) {
    if (unconditional) return `The same event, delivered again two hours later, sent ${afterSecond.sent - afterFirst.sent.length} digest${afterSecond.sent - afterFirst.sent.length === 1 ? '' : 's'} again: the DIGEST# item is written without a ConditionExpression, so it never says no. Add ConditionExpression: 'attribute_not_exists(sk)', and return false on ConditionalCheckFailedException.`;
    return `The same event, delivered again two hours later, sent ${afterSecond.sent - afterFirst.sent.length} digest${afterSecond.sent - afterFirst.sent.length === 1 ? '' : 's'} again. When claim() returns false, skip the person: count it, and continue with the next one (TODO 3).`;
  }
  if (second.crash) return `With the same event delivered again, the function failed: ${second.crash}. A ConditionalCheckFailedException means "already claimed": catch it in claim() and return false.`;
  if (unconditional) return 'No one got two digests, but a DIGEST# item was written without a ConditionExpression. A GetCommand first and then a write leaves a gap: two runs at the same moment both see nothing and both send. Let DynamoDB decide in one step: ConditionExpression: \'attribute_not_exists(sk)\'.';
  const wantMarkers = others.map((p) => `${p.userId} DIGEST#${p.week.key}`).sort();
  if (afterFirst.markers.includes(`${CARLA} DIGEST#${carla.week.key}`)) return 'Carla\'s email failed, but her DIGEST# item stayed: a re-run will skip her, and she never gets this week\'s digest. In the catch, release the claim (TODO 2 and 4).';
  if (!same(afterFirst.markers, wantMarkers)) return `After the first run, the table should have one DIGEST# item for each digest sent: ${others.map((p) => `${p.name}: DIGEST#${p.week.key}`).join(', ')} (Dev's week starts on the 16th). It has ${JSON.stringify(afterFirst.markers.map((m) => `${PERSON_NAMES[m.split(' ')[0]] || m.split(' ')[0]}: ${m.split(' ')[1]}`))}.`;
  const counts = (r) => r.value && ['sent', 'skipped', 'failed'].map((k) => r.value[k]);
  if (!same(counts(first), [3, 0, 1])) return `Return the counts: on the first run { sent: 3, skipped: 0, failed: 1 }. It returned ${JSON.stringify(first.value)}.`;
  if (!same(counts(second), [0, 3, 1])) return `On the second delivery: { sent: 0, skipped: 3, failed: 1 } (Carla is tried again, and refused again). It returned ${JSON.stringify(second.value)}.`;
  if (third.crash) return `Re-run by hand with Monday's event after Carla's address was verified, the function failed: ${third.crash}.`;
  const carlaMails = afterThird.sent.filter((t) => t === carla.email).length;
  const again = others.filter((p) => afterThird.sent.filter((t) => t === p.email).length > 1);
  if (again.length) return `Re-run by hand on Tuesday 1 December with Monday's event, the function sent ${again.map((p) => p.name).join(', ')} a second digest: it worked out a different week, which happens when the week comes from the clock (new Date()) instead of event.scheduledTime. Keep const at = event.scheduledTime ? new Date(event.scheduledTime) : new Date();`;
  if (carlaMails !== 1) return `Once Carla's address was verified, a re-run by hand with Monday's event should send her her digest, once: she got ${carlaMails}.`;
  if (afterThird.sent.length !== afterFirst.sent.length + 1) return 'Once Carla\'s address was verified, only Carla should get an email: the others have theirs.';
  return true;
};

// How digestText writes a number of minutes
const duration = (minutes) => (minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`);

// ---------------------------------------------------------------------------

const tutorial = {
  slug: 'weekly-digest',
  number: 8,
  title: 'The weekly digest',
  situation: 'People study in the tracker all week, and then forget about it. The team wants a short email every Monday morning: how much you studied last week, on how many days, which decks. Nobody clicks anything to start it, and nobody is watching when it runs. It has to pick the right week for someone in Madrid and someone in Honolulu, email hundreds of people when a few addresses are bad, and never send the same person two digests, even when AWS runs it twice.',
  level: 'Advanced',
  hours: 6,
  free: false,
  skills: ['dates and time zones', 'Intl.DateTimeFormat', 'ES modules', 'map, filter and reduce', 'tests with node:test', 'error handling per item', 'idempotency'],
  aws: ['Amazon EventBridge Scheduler', 'AWS Lambda', 'Amazon DynamoDB', 'Amazon SES', 'Amazon SQS', 'IAM'],
  overview: 'You\'ll split one job into four modules: two pure ones (which week, and the week in numbers) with a test of your own, one that sends email, and the handler that ties them together. You\'ll work out "last week" in each person\'s own time zone with Intl.DateTimeFormat, read it with a Query on the sort key and a sparse index, and send each digest with Amazon SES so that one bad address can\'t stop the others and the same event arriving twice can\'t send twice. The Build step deploys the function and creates the schedule with EventBridge Scheduler: a cron expression in your time zone, a flexible time window, a retry policy and a dead-letter queue.',
  steps: [
    {
      id: 'scheduled-jobs',
      kind: 'read',
      runtime: 'node',
      title: 'A job nobody waits for',
      minutes: 12,
      body: `Every function in this course so far ran because someone clicked. The digest runs because it's Monday, 08:00 in Madrid. Nobody is waiting for an answer, and nobody sees an error.

### Amazon EventBridge Scheduler

A **schedule** is four things: *when* (an expression and a time zone), *what* to call (the **target**: here, your Lambda function), *with what* (the **input**), and *who* calls it (an **execution role** that the scheduler takes on, allowed to invoke that function). For every Monday at 08:00:

\`\`\`text
cron(0 8 ? * MON *)        time zone: Europe/Madrid
\`\`\`

Six fields: minutes, hours, day of month, month, day of week, year. \`*\` means "every", \`?\` means "any": when one day field has a value (or \`*\`), the other must be \`?\`. The time zone matters: Scheduler moves the run with summer time, so it stays at 08:00 on the clock in Madrid. For "every 15 minutes" there are **rate expressions**: \`rate(15 minutes)\`.

> EventBridge also has **scheduled rules**, which you'll find in older tutorials and exam questions. AWS now calls them a legacy feature and recommends Scheduler: rules always run in UTC and have fewer options.

### What the function receives

Scheduler invokes Lambda **asynchronously**: Lambda puts the event in a queue, answers "accepted", and runs the function. Three things can make a run late or repeated:

- **The function fails** (it throws, or times out): Lambda tries again, by default twice more, a minute and then two minutes later.
- **Lambda throttles it** (no concurrency free) or has a system error: the event goes back in the queue and is tried again for up to **6 hours**, with longer and longer waits.
- **The same event arrives twice**, even when nothing failed: Lambda's queue delivers **at least once**. (And Scheduler itself retries a delivery Lambda didn't accept, within the schedule's maximum event age, up to 24 hours.)

A function that catches its errors and returns normally has *succeeded*: nobody retries it.

And the event? Without an input there's nothing in it that says when the run was meant to happen (the Lambda guide says the event is then empty, \`{}\`). To learn that, put a **context attribute** in the input, which Scheduler fills in on every run:

\`\`\`text
input:   {"scheduledTime":"<aws.scheduler.scheduled-time>"}
event:   {"scheduledTime":"2026-11-30T07:00:00Z"}
\`\`\`

(The other attributes are \`<aws.scheduler.schedule-arn>\`, \`<aws.scheduler.execution-id>\` and \`<aws.scheduler.attempt-number>\`, which counts Scheduler's own delivery attempts. A legacy scheduled rule sends an envelope instead, with \`"detail-type": "Scheduled Event"\` and the time in \`time\`.)

### Why not just \`new Date()\`?

Because a run can start late: a throttled event hours later, or the same event a second time. The practice account's clock says it's Monday 30 November, a few seconds after 07:00 UTC, when the schedule fired:

\`\`\`js
new Date().toISOString()
\`\`\`

\`\`\`js
const event = { scheduledTime: '2026-11-30T07:00:00Z' };
const at = event.scheduledTime ? new Date(event.scheduledTime) : new Date();
new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', dateStyle: 'full', timeStyle: 'short' }).format(at)
\`\`\`

The scheduled time is the same on the first try and on a run of the same event hours later; \`new Date()\` isn't. Every decision that depends on "when" (which week, which digest) is taken from the scheduled time.`,
      scenario: READ_SCENARIO,
    },
    {
      id: 'which-week',
      kind: 'read',
      runtime: 'node',
      title: 'Which week? Dates and time zones',
      minutes: 15,
      body: `"Last week" sounds obvious. It isn't.

### Last 7 days, or last calendar week?

**The last 7 days** is \`at - 7 × 24 hours\` to \`at\`. Simple, but the window moves with every run: a run four hours late reads four hours more and four hours less. A session in those hours is in two digests, or in none.

**The last calendar week** is fixed: Monday 00:00 to the next Monday 00:00. Every run on that Monday, early or late, reads the same week. That's the digest's choice. Weeks start on **Monday** in ISO 8601; JavaScript's \`getDay()\` counts from Sunday = 0, so don't use it for this.

### Whose Monday?

Ben lives in New York. His session on Sunday at 23:30 is 04:30 on Monday in UTC. Counted in UTC, it lands in the wrong week. The week is the person's own: from midnight to midnight **in their time zone**.

**Intl.DateTimeFormat** shows an instant in any time zone (IANA names, like \`Europe/Madrid\`):

\`\`\`js
const sunday = new Date('2026-11-30T04:30:00Z');
['UTC', 'America/New_York', 'Asia/Tokyo'].map((timeZone) => new Intl.DateTimeFormat('en-GB', { timeZone, weekday: 'long', hour: '2-digit', minute: '2-digit' }).format(sunday))
\`\`\`

To compute with it, ask for the parts instead of text:

\`\`\`js
new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', year: 'numeric', month: 'numeric', day: 'numeric', weekday: 'short' }).formatToParts(sunday).filter((p) => p.type !== 'literal')
\`\`\`

### Days aren't always 24 hours

Madrid changes to summer time on Sunday 28 March 2027, so that week is an hour short. "Monday + 7 × 24 h" ends at 01:00 the next Monday. Work out each Monday's midnight on its own.

### Calendar arithmetic with Date.UTC

\`Date.UTC(year, monthIndex, day)\` (months from 0) counts on past the end of a month, and back past its start: day 0 is the last day of the month before. That makes "7 days before Monday 4 January" easy:

\`\`\`js
new Date(Date.UTC(2027, 0, 4 - 7)).toISOString().slice(0, 10)
\`\`\`

The next step's \`week.mjs\` has three helpers: **\`localDay\`** (the date and ISO weekday of an instant in a zone), **\`offset\`** (how far the zone is ahead of UTC at an instant) and **\`startOfDay\`** (the instant a date begins in a zone). You'll write \`weekBefore\` with them.`,
      scenario: READ_SCENARIO,
    },
    {
      id: 'week-boundaries',
      kind: 'try',
      runtime: 'node',
      title: 'Last week, in each person\'s time zone',
      minutes: 25,
      body: `\`week.mjs\` is a **pure module**: what it returns depends only on what you pass it. No AWS, no clock, no console. That's what makes it easy to check: the same arguments always give the same answer.

\`weekBefore(scheduledTime, timeZone)\` answers four things about last week:

| Field | For Ana (Madrid), run at 07:00 UTC on 30 November |
|---|---|
| \`key\` | \`'2026-11-23'\`: last week's Monday, as text (it will name the digest) |
| \`start\` | \`'2026-11-22T23:00:00.000Z'\`: Monday 23rd, 00:00 in Madrid |
| \`end\` | \`'2026-11-29T23:00:00.000Z'\`: Monday 30th, 00:00 in Madrid (not included) |
| \`label\` | \`'23 – 29 November'\`, for the email (already written) |

Try the helpers first. Press **Run week.mjs**, then in the console:

\`\`\`js
localDay(new Date('2026-11-30T07:00:00Z'), 'Pacific/Honolulu')
\`\`\`

In Honolulu (10 hours behind UTC) it's still Sunday the 29th: \`weekday: 7\`. So Dev's last *full* week is 16 to 22 November. The week that ends tonight isn't over for him yet.

\`\`\`js
startOfDay(2026, 11, 23, 'Europe/Madrid').toISOString()
\`\`\`

The check calls your \`weekBefore\` for Ana, Ben, Carla and Dev, in UTC, for a late run just after midnight, for a run on a Sunday, on the first Monday of 2027, and in the week of the change to summer time.`,
      task: 'Finish `weekBefore(scheduledTime, timeZone)` in `week.mjs`: return the last full week (Monday 00:00 to the next Monday 00:00) before `scheduledTime` in that time zone, as `{ key, start, end, label }`, with `start` and `end` as ISO times and `key` last week\'s Monday like `2026-11-23`.',
      hint: 'TODO 1: `const thisMonday = new Date(Date.UTC(today.y, today.m - 1, today.d - (today.weekday - 1)));` and `const lastMonday = new Date(Date.UTC(today.y, today.m - 1, today.d - (today.weekday - 1) - 7));`. TODO 2: `const start = startOfDay(lastMonday.getUTCFullYear(), lastMonday.getUTCMonth() + 1, lastMonday.getUTCDate(), timeZone);` and the same with `thisMonday` for `end`. TODO 3: `key: lastMonday.toISOString().slice(0, 10)`.',
      solution: WEEK_SOLUTION,
      files: [{ path: 'week.mjs', starter: WEEK_STARTER }],
      scenario: READ_SCENARIO,
      probe: WEEK_PROBE,
      check: checkWeek,
      success: 'Nine weeks, all right: four time zones on the same Monday morning, a late run after midnight, a run on Sunday, a new year, and the week that was an hour short. Because weekBefore takes the time as an argument instead of reading the clock, every one of those could be checked in a millisecond.',
    },
    {
      id: 'modules',
      kind: 'read',
      runtime: 'node',
      title: 'One job, four modules',
      minutes: 10,
      body: `The digest does four different things: work out a week, sum it up, send an email, and walk through the people in the table. Each goes in its own **module**, a file that \`export\`s what others may use and \`import\`s what it needs:

| File | Does | Talks to AWS? |
|---|---|---|
| \`week.mjs\` | \`weekBefore\`: which week | no |
| \`summary.mjs\` | \`summarize\`: the week in numbers; \`digestText\`: the email's words | no |
| \`mail.mjs\` | \`sendDigest\`: one email through SES | SES |
| \`index.mjs\` | \`handler\`: for each person, the steps in order | DynamoDB, and SES through mail.mjs |

\`\`\`text
// index.mjs
import { weekBefore } from './week.mjs';
import { summarize, digestText } from './summary.mjs';
import { sendDigest } from './mail.mjs';
\`\`\`

The \`./\` means "a file next to this one", and on Lambda the name ends in \`.mjs\` (or the folder's \`package.json\` says \`"type": "module"\`). Names that aren't exported stay private: \`localDate\` in \`summary.mjs\` is exported so other modules and tests can use it; a helper only the module needs isn't.

### Why split it

- **Testing.** The two pure modules need no pretend AWS at all: give them data, compare the answer. Most of the digest's logic, and most of its bugs, live there.
- **Changing one thing.** Moving from SES to another email service touches \`mail.mjs\` only.
- **Reading.** The handler reads like the job's description: claim, read, summarize, send.

### What a pure function looks like

A pure function gets everything it needs as arguments and changes nothing outside itself. \`summarize\` takes the sessions *and* the time zone; it doesn't read the table, the clock or an environment variable. Compare:

\`\`\`js
const daysImpure = (sessions) => new Set(sessions.map((s) => s.studiedAt.slice(0, 10))).size;
const localDate = (iso, timeZone) => new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso));
const days = (sessions, timeZone) => new Set(sessions.map((s) => localDate(s.studiedAt, timeZone))).size;
const ben = [{ studiedAt: '2026-11-23T22:00:00.000Z' }, { studiedAt: '2026-11-24T03:00:00.000Z' }];
[daysImpure(ben), days(ben, 'America/New_York'), days(ben, 'UTC')]
\`\`\`

The first isn't impure in the strict sense, but it quietly decides the time zone (UTC) for you. Passing \`timeZone\` in makes the choice visible, and testable.

On Lambda, all four files go in the same zip; the handler setting \`index.handler\` names the file and the export Lambda calls.`,
      scenario: READ_SCENARIO,
    },
    {
      id: 'week-summary',
      kind: 'try',
      runtime: 'node',
      title: 'The week in numbers, with a test',
      minutes: 30,
      body: `\`summarize(sessions, timeZone)\` turns one person's sessions into what the email says:

\`\`\`text
{ sessions: 5, minutes: 145, days: 3,
  decks: [ { deckId: 'serverless', sessions: 2, minutes: 70 }, ... ],
  busiest: { date: '2026-11-24', minutes: 60 } }
\`\`\`

The tools are the ones from Tutorial 7: \`reduce\` for sums, \`Object.groupBy\` (or \`reduce\`) for groups, \`map\` to shape each group, \`sort\` with a comparator. What's new is that **days are the person's days**: group by \`localDate(s.studiedAt, timeZone)\`, not by the first ten characters of \`studiedAt\`.

\`busiest\` is a \`reduce\` that keeps the better of two days at each step. \`null\` as the start value means "none yet", which is also the answer for a week without sessions:

\`\`\`js
const days = [{ date: '2026-11-24', minutes: 60 }, { date: '2026-11-23', minutes: 25 }, { date: '2026-11-26', minutes: 60 }];
days.reduce((best, day) => (!best || day.minutes > best.minutes || (day.minutes === best.minutes && day.date < best.date) ? day : best), null)
\`\`\`

### The test

\`summary.test.mjs\` has two tests already. Press **Run the tests** to see them fail against the starter. Then finish \`summarize\`, and add a third test (the TODO): one that would catch days counted in UTC. Ben, in New York, studies at 22:00 on Monday and at 03:00 on Tuesday, UTC times. For him both are Monday evening: one day.

Your test is checked the way Tutorial 6 checked tests: it must pass with a right \`summarize\`, and fail with a copy that counts days in UTC.

> \`digestText\` (already written, below \`summarize\`) turns a summary into the email. It formats the busiest day's name with \`Intl.DateTimeFormat\` in \`'UTC'\`, and that's not a mistake: \`'2026-11-24'\` is already a date in the person's zone, and a calendar date has the same weekday everywhere.`,
      task: 'Finish `summarize(sessions, timeZone)` in `summary.mjs` so it returns `{ sessions, minutes, days, decks, busiest }`, with days counted in the person\'s time zone, decks most minutes first, and `busiest` the day with the most minutes (`null` for an empty week). Then add a test to `summary.test.mjs` that fails if days were counted in UTC.',
      hint: '`const minutes = sessions.reduce((sum, s) => sum + s.minutes, 0);` `const days = Object.entries(Object.groupBy(sessions, (s) => localDate(s.studiedAt, timeZone))).map(([date, list]) => ({ date, minutes: list.reduce((sum, s) => sum + s.minutes, 0) }));` Decks the same way with `s.deckId`, then `.sort((a, b) => b.minutes - a.minutes || a.deckId.localeCompare(b.deckId))`. Busiest: the `reduce` from the lesson. Return `{ sessions: sessions.length, minutes, days: days.length, decks, busiest }`. The test: `const result = summarize([session(\'2026-11-23T22:00:00.000Z\', \'aws-basics\', 10), session(\'2026-11-24T03:00:00.000Z\', \'aws-basics\', 15)], \'America/New_York\'); assert.equal(result.days, 1);`',
      solution: { 'summary.mjs': SUMMARY_SOLUTION, 'summary.test.mjs': TEST_SOLUTION },
      files: [
        { path: 'summary.mjs', starter: SUMMARY_STARTER, runLabel: 'Run summary.mjs' },
        { path: 'summary.test.mjs', starter: TEST_STARTER, runLabel: 'Run the tests', command: 'node --test' },
      ],
      scenario: READ_SCENARIO,
      probe: SUMMARY_PROBE,
      check: checkSummary,
      success: 'summarize answered five weeks right, from Tokyo to a week off. And your test did what a test is for: it passed on the right code and failed on a copy that counted days in UTC, the bug that would have sent Ben a digest with the wrong number of days.',
    },
    {
      id: 'everyones-week',
      kind: 'try',
      runtime: 'node',
      title: 'Everyone\'s week, from the table',
      minutes: 30,
      body: `Now the handler. The data is Tutorial 7's \`StudyTracker\` table, with one addition: people who want the digest have \`digest: 'weekly'\` and their \`email\`, \`name\` and \`timeZone\` in their \`SETTINGS\` item.

### Who gets one: a sparse index

The index \`Digest\` has \`digest\` as its partition key and \`userId\` as its sort key. Only items with a \`digest\` attribute are in it (a **sparse index**, Tutorial 7), so one Query of it is the list of subscribers, with no filter and nothing else read. Its projection is \`INCLUDE\` with \`email\`, \`name\` and \`timeZone\`: just what the digest needs. \`subscribers()\` is written: it reads every page with \`paginateQuery\`.

### Their week: a range of sort keys

Sessions have sort keys like \`SESSION#2026-11-24T19:05:12.000Z\`, in time order. A week is a range of them:

\`\`\`text
userId = :u AND sk BETWEEN :from AND :to
:from  SESSION#2026-11-22T23:00:00.000Z     (week.start)
:to    SESSION#2026-11-29T22:59:59.999Z     (one millisecond before week.end)
\`\`\`

\`BETWEEN\` includes **both** ends, and \`week.end\` is the first moment of the *next* week, so stop one millisecond before it.

Ana pastes whole chapters into her session notes, so her week is more than 1 MB: read every page, as in Tutorial 7's summary. And since the Query's \`ProjectionExpression\` names only \`studiedAt, deckId, minutes\`, the notes don't travel to the function (they're still read, and paid for).

### The time

The sample event is what Scheduler sends with the input \`{"scheduledTime":"<aws.scheduler.scheduled-time>"}\`. Press **Test with the sample event** to see it. Use \`event.scheduledTime\`, and \`new Date()\` only when it isn't there.

This step only reads and returns the numbers; the next one sends the emails. \`week.mjs\` and \`summary.mjs\` are there as you finished them.`,
      task: 'In `index.mjs`, take the run\'s time from `event.scheduledTime` (or now when the event has none), finish `sessionsIn(userId, week)` to read every page of the person\'s sessions in that week with a Query on the sort key, and summarize them for each subscriber.',
      hint: 'TODO 1: `const at = event.scheduledTime ? new Date(event.scheduledTime) : new Date();`. TODO 2: `const last = new Date(Date.parse(week.end) - 1).toISOString();` then `for await (const page of paginateQuery({ client: db }, { TableName: TABLE, KeyConditionExpression: \'userId = :u AND sk BETWEEN :from AND :to\', ExpressionAttributeValues: { \':u\': userId, \':from\': `SESSION#${week.start}`, \':to\': `SESSION#${last}` } })) sessions.push(...page.Items);`. TODO 3: `const summary = summarize(await sessionsIn(person.userId, week), person.timeZone);`',
      solution: { 'index.mjs': READ_SOLUTION, 'week.mjs': WEEK_SOLUTION, 'summary.mjs': SUMMARY_SOLUTION },
      files: [
        { path: 'index.mjs', starter: READ_STARTER, invoke: INVOKE },
        { path: 'week.mjs', starter: WEEK_SOLUTION },
        { path: 'summary.mjs', starter: SUMMARY_SOLUTION },
      ],
      scenario: { ...READ_SCENARIO, aws: { dynamodb: tableWith(ITEMS) } },
      probe: READ_PROBE,
      check: checkRead,
      success: 'Four people, four time zones, four weeks read with one Query each (two pages for Ana), and nothing read that wasn\'t in someone\'s week. The check also ran it four and a half hours late, as a throttled event\'s retry can be, and with an empty event: the same weeks every time.',
    },
    {
      id: 'send-once',
      kind: 'read',
      runtime: 'node',
      title: 'One email per person, per week',
      minutes: 15,
      body: `Sending is where a scheduled job gets hurt. Three things can go wrong.

### 1. SES says no

Amazon SES sends only **from** addresses or domains you have verified. A new account is also in the **sandbox**: it sends only **to** verified addresses (and to SES's mailbox simulator), at most 200 messages a day and 1 a second, until you ask for production access. An unverified address is refused with **\`MessageRejected\`**:

\`\`\`js
import { SESv2Client, SendEmailCommand } from '@aws-sdk/client-sesv2';
const ses = new SESv2Client({});
const email = (to) => new SendEmailCommand({ FromEmailAddress: 'digest@example.com', Destination: { ToAddresses: [to] }, Content: { Simple: { Subject: { Data: 'Hi' }, Body: { Text: { Data: 'Hello' } } } } });
try { await ses.send(email('carla@example.org')); } catch (err) { console.log(err.name, '|', err.message); }
\`\`\`

The practice account has the domain \`example.com\` verified, so the others go through.

### 2. One failure stops the rest

A loop with one \`await\` that throws ends the whole invocation: everyone after Carla gets nothing. **Each person gets their own \`try\` / \`catch\`**: log what failed (the userId and \`err.name\`, which is enough to find it in CloudWatch Logs), count it, and carry on.

### 3. The same digest twice

Lambda's documentation is plain about it: a function invoked asynchronously can receive **the same event more than once**, even when nothing failed. And when a run crashes half way, Lambda runs it again: the people who already got their email would get a second one. Code that can run twice with the same effect as once is **idempotent**.

The fix is a note in the table, per person and week, written **before** sending, by a write that refuses to happen twice:

\`\`\`js
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';
const db = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const claimIt = () => db.send(new PutCommand({ TableName: 'StudyTracker', Item: { userId: 'ana', sk: 'DIGEST#2026-11-23' }, ConditionExpression: 'attribute_not_exists(sk)' }));
await claimIt();
try { await claimIt(); } catch (err) { console.log(err.name); }
\`\`\`

The **ConditionExpression** makes DynamoDB check and write in one step: of two runs at the same moment, exactly one wins. (A GetCommand first and a PutCommand after leaves a gap where both see nothing.)

If sending then fails, **delete the claim**. That makes running the same event again safe: a duplicate delivery, or a re-run by hand with the same \`scheduledTime\` (Build step 7 does one), sends only the digests that are missing.

Notice what *doesn't* happen. The handler catches each person's error and returns normally, so the invocation succeeds, and neither Lambda nor Scheduler retries it. That's on purpose: a failed invocation would be retried for everyone, three times. So Carla's digest goes out only if someone re-runs that week by hand after fixing her address; otherwise her next one is next week's. The error log is how you find out.

One gap is left: if the function itself dies between the claim and the send (a timeout), that person misses a week. The other order (send, then note) has the opposite gap: a second email. For a digest, a missed week is the smaller harm; the error log shows who.`,
      scenario: SCENARIO,
    },
    {
      id: 'send-digests',
      kind: 'try',
      runtime: 'node',
      title: 'Send it, once',
      minutes: 30,
      body: `The last piece. \`mail.mjs\` sends one email with SES; \`index.mjs\` has last step's handler, now with \`claim\` and \`release\` to write, and a loop that sends to everyone and stops at the first problem.

For each subscriber, in order:

1. **Claim** the week: \`DIGEST#<week.key>\` in their partition, \`attribute_not_exists(sk)\`. Already claimed: count it as \`skipped\`, next person.
2. **Read and sum up** their week, as before.
3. **Send** \`digestText(person, week, summary)\`.
4. If 2 or 3 fails: **release** the claim, **log** it with \`console.error\`, count it as \`failed\`, next person.

Return \`{ sent, skipped, failed }\`. Lambda ignores what an asynchronously invoked function returns, but it's in the log, and it's what a test checks.

The marker's key is \`week.key\`, which comes from the scheduled time, so a second delivery or a re-run claims the *same* item. Dev's marker is \`DIGEST#2026-11-16\`: his last full week started on the 16th.

### How it's checked

On a fresh copy of the practice account, the check runs the handler three times:

- **On time**: Ana, Ben and Dev get one digest each; Carla's address isn't verified, so hers fails, and her claim must be gone.
- **Two hours later**, the same event delivered again (asynchronous delivery is at least once): no new email; Carla is tried and refused again.
- **The next day**, a re-run by hand with Monday's event, after Carla's address is verified: Carla gets hers, and nobody else gets anything.

Pressing **Test with the sample event** works on the practice account as it is: the first press sends, the second skips everyone (that's the point). **Reset the practice account** starts over.`,
      task: 'Make the handler send each subscriber their digest exactly once: claim `DIGEST#<week.key>` with a conditional write before sending (skip when it\'s taken), give the claim back when that person\'s email fails, keep going after a failure, and return `{ sent, skipped, failed }`.',
      hint: 'claim: `try { await db.send(new PutCommand({ TableName: TABLE, Item: { userId, sk: `DIGEST#${week.key}`, claimedAt: new Date().toISOString() }, ConditionExpression: \'attribute_not_exists(sk)\' })); return true; } catch (err) { if (err.name === \'ConditionalCheckFailedException\') return false; throw err; }`. release: `await db.send(new DeleteCommand({ TableName: TABLE, Key: { userId, sk: `DIGEST#${week.key}` } }));`. In the loop: `if (!(await claim(person.userId, week))) { counts.skipped += 1; continue; }`, then `try { ...summarize, send, counts.sent += 1 } catch (err) { await release(person.userId, week); console.error(...); counts.failed += 1; }`.',
      solution: { 'index.mjs': SEND_SOLUTION, 'mail.mjs': MAIL_MJS, 'week.mjs': WEEK_SOLUTION, 'summary.mjs': SUMMARY_SOLUTION },
      files: [
        { path: 'index.mjs', starter: SEND_STARTER, invoke: INVOKE },
        { path: 'mail.mjs', starter: MAIL_MJS },
        { path: 'week.mjs', starter: WEEK_SOLUTION },
        { path: 'summary.mjs', starter: SUMMARY_SOLUTION },
      ],
      scenario: SCENARIO,
      probe: SEND_PROBE,
      check: checkSend,
      success: 'Three digests on time, none when the same event came again, and Carla\'s on the re-run after her address was fixed: one email per person per week, however many times the function runs. A bad address cost one person their digest, not everyone after them.',
    },
    {
      id: 'exam-tips',
      kind: 'read',
      title: 'Exam tips: Developer Associate',
      minutes: 8,
      body: `The Developer Associate exam (DVA-C02) asks about event-driven code, Lambda's ways of being invoked, and DynamoDB writes that must not happen twice. What to know from this tutorial:

- **Invocation types.** API Gateway calls Lambda **synchronously** (the caller waits for the answer). EventBridge, EventBridge Scheduler, S3 and SNS invoke it **asynchronously**: Lambda queues the event and the caller never sees the result. SQS, Kinesis and DynamoDB Streams use an **event source mapping**: Lambda polls them.
- **Async retries.** On a function error, Lambda retries an asynchronous event **twice** by default (after about 1 and then 2 more minutes). Throttling (429) and system errors (500-series) are retried for up to **6 hours**, the default maximum event age. A function that catches its errors and returns normally succeeded: it isn't retried. You can lower both (maximum retry attempts 0 to 2, maximum event age). Failed events go to a **dead-letter queue** (SQS or SNS) or, better, an **on-failure destination**, which also records the error.
- **At least once.** Asynchronous invocation can deliver the same event twice. "Prevent duplicate processing" → make the function **idempotent**: a conditional write (\`attribute_not_exists\`) keyed on something stable in the event.
- **Conditional writes.** A PutItem with a failed ConditionExpression throws **ConditionalCheckFailedException** and writes nothing. It still consumes write capacity units (by the item's size). For counters and versions, use \`UpdateItem\` with a condition (optimistic locking).
- **EventBridge Scheduler vs scheduled rules.** Scheduler: one-time (\`at()\`), \`rate()\` and \`cron()\` schedules, a **time zone** with summer time handled, a **flexible time window**, a **retry policy** (maximum event age up to 24 hours, up to 185 retries) and an SQS **DLQ**, and an **execution role** it assumes to call the target. Rules: cron and rate in **UTC** only.
- **Cron fields.** Six of them: minutes, hours, day of month, month, day of week, year. One of the two day fields must be \`?\`.
- **SES.** The sandbox sends only to verified addresses, 200 a day, 1 per second; production access is per Region. \`MessageRejected\` for an unverified identity. The sender must always be verified, in or out of the sandbox.
- **Keep work small.** A function with a 15-minute maximum that loops over every user doesn't scale for ever: the next step is to have the scheduled function put one message per person on an SQS queue, and a second function send them.`,
    },
    {
      id: 'quiz',
      kind: 'quiz',
      title: 'Check yourself',
      minutes: 6,
      questions: [
        { q: 'How does a Lambda function invoked by an EventBridge Scheduler schedule learn when the run was meant to happen?', options: ['Put <aws.scheduler.scheduled-time> in the schedule\'s input', 'Read context.scheduledTime', 'Call new Date() at the start of the handler', 'Read the time field Scheduler adds to every event'], answer: 0, explain: 'Scheduler fills in context attributes like <aws.scheduler.scheduled-time> in the input on every run. new Date() is the time the run started, which can be later. The "Scheduled Event" envelope with a time field is what legacy scheduled rules send.' },
        { q: 'A scheduled function computes "last week" from new Date(). Lambda is throttled and runs the event 3 hours later. What can go wrong?', options: ['Nothing: Date is always the scheduled time', 'For some time zones, the late run is about a different week, and people can get two digests', 'Lambda refuses to retry functions that use Date', 'The late run gets an empty event'], answer: 1, explain: 'Throttled events are retried for up to 6 hours, and the same event can also arrive twice. Take decisions that depend on "when" from the scheduled time in the event, which is the same on every delivery.' },
        { q: 'Which DynamoDB write lets exactly one of two simultaneous runs claim a digest?', options: ['A GetCommand, then a PutCommand if nothing was found', 'A PutCommand with ConditionExpression: attribute_not_exists(sk)', 'A PutCommand with ReturnValues: ALL_OLD', 'A ScanCommand with a filter'], answer: 1, explain: 'The condition is checked and the item written in one step. A get followed by a put leaves a gap in which both runs see nothing.' },
        { q: 'Which cron expression runs at 08:00 every Monday in EventBridge Scheduler?', options: ['cron(0 8 * * MON *)', 'cron(8 0 ? * MON *)', 'cron(0 8 ? * MON *)', 'cron(0 8 * * 1)'], answer: 2, explain: 'Minutes, hours, day of month, month, day of week, year. With a day of week, the day of month must be ?, and there are six fields.' },
        { q: 'An SES account is in the sandbox. Sending to an address that isn\'t verified...', options: ['works, but lands in spam', 'is refused with MessageRejected', 'is queued until the address is verified', 'is sent from AWS\'s own address instead'], answer: 1, explain: 'In the sandbox, recipients must be verified identities (or the mailbox simulator). Request production access to send to anyone; the sender must always be verified.' },
        { q: 'Why is "Monday + 7 × 24 hours" a wrong way to find the end of a week?', options: ['JavaScript dates have no hours', 'Weeks with a change to or from summer time are 167 or 169 hours long', 'Date.UTC can\'t add days', 'ISO weeks have 8 days'], answer: 1, explain: 'Work out each Monday\'s midnight in the time zone on its own. Days of 23 and 25 hours happen twice a year in many zones.' },
      ],
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards',
      minutes: 5,
      cards: [
        { id: 'js8-scheduler-event', front: 'What does a Lambda function receive from EventBridge Scheduler?', back: 'The schedule\'s input (JSON), with context attributes like `<aws.scheduler.scheduled-time>` filled in. Put the scheduled time in the input yourself: nothing else says when the run was meant to happen.', tags: ['eventbridge', 'lambda'], difficulty: 'medium' },
        { id: 'js8-cron', front: 'Every Monday at 08:00, as an EventBridge Scheduler cron expression', back: '`cron(0 8 ? * MON *)`, with the schedule\'s time zone set (for example Europe/Madrid)', tags: ['eventbridge'], difficulty: 'medium' },
        { id: 'js8-async', front: 'Lambda\'s retries for an asynchronous invocation, by default', back: 'Two retries after a function error (about 1 and 2 minutes apart); throttling and system errors retried for up to 6 hours. The same event can also arrive twice: make the function idempotent.', tags: ['lambda'], difficulty: 'hard' },
        { id: 'js8-claim', front: 'Write an item only if it isn\'t there yet', back: '`PutCommand` with `ConditionExpression: \'attribute_not_exists(sk)\'`; a second write throws `ConditionalCheckFailedException`.', tags: ['dynamodb'], difficulty: 'medium' },
        { id: 'js8-intl', front: 'Show an instant in someone\'s time zone', back: '`new Intl.DateTimeFormat(\'en-GB\', { timeZone: \'America/New_York\', dateStyle: \'full\', timeStyle: \'short\' }).format(date)`; `formatToParts` for the pieces', tags: ['javascript'], difficulty: 'easy' },
        { id: 'js8-week', front: '"Last 7 days" or "last calendar week" for a scheduled report?', back: 'The calendar week (Monday 00:00 to Monday 00:00 in the person\'s zone): it doesn\'t move when the run is late or retried.', tags: ['javascript'], difficulty: 'medium' },
        { id: 'js8-ses-sandbox', front: 'The SES sandbox', back: 'Send only to verified addresses and the mailbox simulator, 200 messages a day, 1 per second. Unverified: `MessageRejected`.', tags: ['ses'], difficulty: 'easy' },
        { id: 'js8-pure', front: 'Why keep the date and summary logic in pure modules?', back: 'Same input, same answer, no AWS: they can be tested with node:test in milliseconds, and the handler stays a short list of steps.', tags: ['javascript', 'testing'], difficulty: 'easy' },
      ],
    },
    {
      id: 'build',
      kind: 'build',
      title: 'Build it for real',
      minutes: 75,
      body: `Deploy the digest on your own account and put it on a schedule: a table with sample sessions for you and two made-up people, the function, a test run by hand, and then EventBridge Scheduler, with a weekly schedule and a one-time schedule that fires in a few minutes so you can watch it work.

**Before you start:** the AWS command line signed in (see *Start here*), Node.js 24 or newer, and \`zip\`. If you kept Tutorial 7's \`StudyTracker\` table, delete it first (its cleanup command is at the end of that tutorial): this one has another index.

1. **A folder, and your settings.** Put your four files from the *Send it, once* step in it (\`index.mjs\`, \`mail.mjs\`, \`week.mjs\`, \`summary.mjs\`). Use your own address for \`EMAIL\`. If you open a new terminal later, run this block again.

\`\`\`sh
mkdir -p ~/aws-study-projects/javascript/weekly-digest && cd ~/aws-study-projects/javascript/weekly-digest
EMAIL=you@example.com
REGION=$(aws configure get region)
ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
ZONE=$(node -e "console.log(Intl.DateTimeFormat().resolvedOptions().timeZone)")
echo "$EMAIL $REGION $ACCOUNT $ZONE"
\`\`\`

\`ZONE\` is your computer's time zone, like \`Europe/Madrid\`. If the region is empty, set it: \`REGION=us-east-1\`.

2. **Verify your address with SES** (skip if it's still verified from Tutorial 3). Click the link in the email from Amazon Web Services, then check that this prints \`true\`:

\`\`\`sh
aws sesv2 create-email-identity --email-identity "$EMAIL"
aws sesv2 get-email-identity --email-identity "$EMAIL" --query VerifiedForSendingStatus
\`\`\`

3. **The table**, with the sparse \`Digest\` index:

\`\`\`sh
cat > digest-index.json <<'EOF'
[{"IndexName":"Digest","KeySchema":[{"AttributeName":"digest","KeyType":"HASH"},{"AttributeName":"userId","KeyType":"RANGE"}],"Projection":{"ProjectionType":"INCLUDE","NonKeyAttributes":["email","name","timeZone"]}}]
EOF
aws dynamodb create-table --table-name StudyTracker \\
  --attribute-definitions AttributeName=userId,AttributeType=S AttributeName=sk,AttributeType=S AttributeName=digest,AttributeType=S \\
  --key-schema AttributeName=userId,KeyType=HASH AttributeName=sk,KeyType=RANGE \\
  --global-secondary-indexes file://digest-index.json \\
  --billing-mode PAY_PER_REQUEST > /dev/null
aws dynamodb wait table-exists --table-name StudyTracker
\`\`\`

4. **Sample data.** Save this as \`seed.mjs\`. It writes three weeks of sessions for you (in your time zone, to your address), for Ben (to SES's mailbox simulator, which accepts mail even in the sandbox) and for Carla (to \`carla@example.org\`, not verified: her digest will fail, on purpose).

\`\`\`js
// seed.mjs: sample settings and sessions, as DynamoDB JSON for batch-write-item
import { writeFileSync } from 'node:fs';

const { EMAIL, ZONE } = process.env;
if (!EMAIL || !ZONE) throw new Error('Set EMAIL and ZONE first (step 1)');
const people = [
  { userId: 'you', name: 'there', email: EMAIL, timeZone: ZONE, count: 14 },
  { userId: 'ben', name: 'Ben', email: 'success@simulator.amazonses.com', timeZone: 'America/New_York', count: 9 },
  { userId: 'carla', name: 'Carla', email: 'carla@example.org', timeZone: 'Asia/Tokyo', count: 6 },
];
const DECKS = ['aws-basics', 'exam-traps', 'serverless'];
const HOUR = 60 * 60 * 1000;
const items = [];
for (const p of people) {
  items.push({ userId: { S: p.userId }, sk: { S: 'SETTINGS' }, digest: { S: 'weekly' }, email: { S: p.email }, name: { S: p.name }, timeZone: { S: p.timeZone } });
  for (let n = 0; n < p.count; n += 1) {
    const studiedAt = new Date(Date.now() - (n * 37 + 5) * HOUR).toISOString();
    const minutes = 10 + ((n * 11) % 40);
    items.push({ userId: { S: p.userId }, sk: { S: \`SESSION#\${studiedAt}\` }, studiedAt: { S: studiedAt }, deckId: { S: DECKS[n % DECKS.length] }, minutes: { N: String(minutes) } });
  }
}
for (let n = 0; n < items.length; n += 25) {
  const batch = items.slice(n, n + 25).map((Item) => ({ PutRequest: { Item } }));
  writeFileSync(\`seed-\${n / 25 + 1}.json\`, JSON.stringify({ StudyTracker: batch }));
}
console.log(\`\${items.length} items in \${Math.ceil(items.length / 25)} files\`);
\`\`\`

\`\`\`sh
EMAIL="$EMAIL" ZONE="$ZONE" node seed.mjs
for f in seed-*.json; do aws dynamodb batch-write-item --request-items "file://$f" --query UnprocessedItems; done
\`\`\`

Each file should print \`{}\`. (If your account is out of the SES sandbox, change Carla's address in \`seed.mjs\` to \`bounce@simulator.amazonses.com\` first: out of the sandbox, \`example.org\` would really be sent to, and bounce.)

5. **The function's role**: logs, Query on the table and the index, the claim's Put and Delete, and SendEmail on \`identity/*\`: any verified identity in this account and Region, so it works whether you verified an address or a domain:

\`\`\`sh
cat > lambda-trust.json <<'EOF'
{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"Service":"lambda.amazonaws.com"},"Action":"sts:AssumeRole"}]}
EOF
cat > digest-policy.json <<EOF
{"Version":"2012-10-17","Statement":[
  {"Effect":"Allow","Action":"dynamodb:Query","Resource":["arn:aws:dynamodb:$REGION:\${ACCOUNT}:table/StudyTracker","arn:aws:dynamodb:$REGION:\${ACCOUNT}:table/StudyTracker/index/Digest"]},
  {"Effect":"Allow","Action":["dynamodb:PutItem","dynamodb:DeleteItem"],"Resource":"arn:aws:dynamodb:$REGION:\${ACCOUNT}:table/StudyTracker"},
  {"Effect":"Allow","Action":"ses:SendEmail","Resource":"arn:aws:ses:$REGION:\${ACCOUNT}:identity/*"}]}
EOF
aws iam create-role --role-name weekly-digest-function \\
  --assume-role-policy-document file://lambda-trust.json > /dev/null
aws iam attach-role-policy --role-name weekly-digest-function \\
  --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole
aws iam put-role-policy --role-name weekly-digest-function \\
  --policy-name weekly-digest --policy-document file://digest-policy.json
\`\`\`

6. **The function**, on Node.js 24, with a minute to work through everyone. (The practice runs like Node.js 24; \`Object.groupBy\` and \`formatRange\`, which the modules use, are in Node.js 24 and in current browsers.)

\`\`\`sh
zip function.zip index.mjs mail.mjs week.mjs summary.mjs
sleep 10
aws lambda create-function --function-name weekly-digest \\
  --runtime nodejs24.x --handler index.handler --timeout 60 \\
  --role "arn:aws:iam::\${ACCOUNT}:role/weekly-digest-function" \\
  --zip-file fileb://function.zip \\
  --environment "Variables={TABLE_NAME=StudyTracker,FROM_ADDRESS=$EMAIL}" > /dev/null
aws lambda wait function-active-v2 --function-name weekly-digest
\`\`\`

7. **Run it by hand**, with the event the schedule will send (the time is now):

\`\`\`sh
node -e "console.log(JSON.stringify({ scheduledTime: new Date().toISOString() }))" > now.json
aws lambda invoke --function-name weekly-digest --cli-binary-format raw-in-base64-out \\
  --payload file://now.json out.json > /dev/null
cat out.json
\`\`\`

\`{"sent":2,"skipped":0,"failed":1}\`: your digest (check your inbox, and the spam folder the first time), Ben's to the simulator, and Carla's refused. Run the same two commands again: \`{"sent":0,"skipped":2,"failed":1}\`. The log says why Carla's failed:

\`\`\`sh
aws logs tail /aws/lambda/weekly-digest --since 10m
\`\`\`

In the sandbox SES sends at most one email a second. If the log shows a \`TooManyRequestsException\` for you or Ben, run the two commands again a second later: the claims make that safe, and only the missing digest goes out. That's also the only way Carla's would go out: the function caught her error and returned normally, so the invocation succeeded and nothing retries it. With her address fixed, the same \`now.json\` again sends hers, and only hers.

8. **The schedule's role and its dead-letter queue.** Scheduler takes on this role to invoke the function, and to put an event it couldn't deliver on the queue. The trust policy's conditions keep other accounts' schedules from using it:

\`\`\`sh
DLQ_URL=$(aws sqs create-queue --queue-name weekly-digest-dlq --query QueueUrl --output text)
cat > scheduler-trust.json <<EOF
{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"Service":"scheduler.amazonaws.com"},"Action":"sts:AssumeRole",
  "Condition":{"StringEquals":{"aws:SourceAccount":"$ACCOUNT","aws:SourceArn":"arn:aws:scheduler:$REGION:\${ACCOUNT}:schedule-group/default"}}}]}
EOF
cat > scheduler-policy.json <<EOF
{"Version":"2012-10-17","Statement":[
  {"Effect":"Allow","Action":"lambda:InvokeFunction","Resource":"arn:aws:lambda:$REGION:\${ACCOUNT}:function:weekly-digest"},
  {"Effect":"Allow","Action":"sqs:SendMessage","Resource":"arn:aws:sqs:$REGION:\${ACCOUNT}:weekly-digest-dlq"}]}
EOF
aws iam create-role --role-name weekly-digest-scheduler \\
  --assume-role-policy-document file://scheduler-trust.json > /dev/null
aws iam put-role-policy --role-name weekly-digest-scheduler \\
  --policy-name invoke-digest --policy-document file://scheduler-policy.json
\`\`\`

9. **The weekly schedule**: Mondays at 08:00 in your time zone, within a 15-minute flexible window (Scheduler spreads runs over it, which is fine for a digest), the scheduled time as input, three retries within an hour, then the dead-letter queue:

\`\`\`sh
cat > target.json <<EOF
{"Arn":"arn:aws:lambda:$REGION:\${ACCOUNT}:function:weekly-digest",
 "RoleArn":"arn:aws:iam::\${ACCOUNT}:role/weekly-digest-scheduler",
 "Input":"{\\"scheduledTime\\":\\"<aws.scheduler.scheduled-time>\\"}",
 "RetryPolicy":{"MaximumEventAgeInSeconds":3600,"MaximumRetryAttempts":3},
 "DeadLetterConfig":{"Arn":"arn:aws:sqs:$REGION:\${ACCOUNT}:weekly-digest-dlq"}}
EOF
sleep 10
aws scheduler create-schedule --name weekly-digest \\
  --schedule-expression "cron(0 8 ? * MON *)" --schedule-expression-timezone "$ZONE" \\
  --flexible-time-window '{"Mode":"FLEXIBLE","MaximumWindowInMinutes":15}' \\
  --target file://target.json
aws scheduler get-schedule --name weekly-digest --query "[State, ScheduleExpression, ScheduleExpressionTimezone]"
\`\`\`

The retry policy covers *delivering* the event to Lambda (throttling, a missing function, a role it can't use). Once Lambda has accepted it, a failing function is retried by Lambda, as in the lesson (this one catches its errors, so it doesn't fail).

10. **Watch one run, without waiting for Monday.** A one-time schedule two minutes from now, in UTC, deleted by Scheduler after it fires:

\`\`\`sh
AT=$(node -e "console.log(new Date(Date.now() + 120000).toISOString().slice(0, 19))")
aws scheduler create-schedule --name weekly-digest-now \\
  --schedule-expression "at($AT)" --schedule-expression-timezone UTC \\
  --flexible-time-window '{"Mode":"OFF"}' --action-after-completion DELETE \\
  --target file://target.json
\`\`\`

After three minutes, read the log:

\`\`\`sh
aws logs tail /aws/lambda/weekly-digest --since 5m
\`\`\`

The run was started by Scheduler, with \`scheduledTime\` filled in. It sent nothing: \`{"sent":0,"skipped":2,"failed":1}\`, because your and Ben's digests for that week were sent in step 7 (unless a new week has begun since then in your zone, New York or Tokyo: then that week's digests go out). That's idempotency, on real AWS.

11. **Push to GitHub**: the four modules, \`summary.test.mjs\` and \`seed.mjs\`. The JSON files and \`function.zip\` are generated: leave them out.

**Cost:** at the time of writing, EventBridge Scheduler includes 14 million invocations a month free (then $1.00 per million), SES costs $0.10 per 1,000 emails, and Lambda, DynamoDB on demand and SQS stay within their free amounts or a fraction of a cent at this size. AWS's pricing pages have today's numbers.

**Clean up.** These need only the settings from step 1. Delete the schedule first, so it can't run while you're deleting what it calls:

\`\`\`sh
aws scheduler delete-schedule --name weekly-digest
aws lambda delete-function --function-name weekly-digest
aws logs delete-log-group --log-group-name /aws/lambda/weekly-digest
aws iam delete-role-policy --role-name weekly-digest-scheduler --policy-name invoke-digest
aws iam delete-role --role-name weekly-digest-scheduler
aws iam delete-role-policy --role-name weekly-digest-function --policy-name weekly-digest
aws iam detach-role-policy --role-name weekly-digest-function \\
  --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole
aws iam delete-role --role-name weekly-digest-function
aws sqs delete-queue --queue-url "$(aws sqs get-queue-url --queue-name weekly-digest-dlq --query QueueUrl --output text)"
aws dynamodb delete-table --table-name StudyTracker > /dev/null
aws sesv2 delete-email-identity --email-identity "$EMAIL"
\`\`\`

The one-time schedule deleted itself after it ran; if it never fired, \`aws scheduler delete-schedule --name weekly-digest-now\` removes it.`,
      checklist: [
        'My address is verified in SES, and the table has the sample data (every file printed `{}`)',
        'Run by hand, the function sent my digest and Ben\'s, logged Carla\'s failure, and skipped everyone on the second run',
        'The weekly schedule is ENABLED, with my time zone, a retry policy and a dead-letter queue',
        'The one-time schedule invoked the function a few minutes later, and it skipped the digests already sent',
        'I cleaned up (or kept it, knowing what it costs)',
      ],
    },
  ],
};

export default tutorial;
