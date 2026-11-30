// Tutorial 8's checks, tried the way learners will try them: for each practice
// step, wrong answers that must not pass (with the feedback they should get),
// right answers in other styles, a second press on a practice account the first
// press already changed, how long each check takes, the modules learners see
// against the functions the checks use, every ```js block of the lesson text run
// in the practice console, and the Build step's seed script and shell blocks.
import { describe, it, expect } from 'vitest';
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { nodeRunner } from '../../../engine/js/nodeJs';
import tutorial, {
  WEEK_STARTER, WEEK_SOLUTION, SUMMARY_STARTER, SUMMARY_SOLUTION, TEST_STARTER, TEST_SOLUTION,
  READ_STARTER, READ_SOLUTION, SEND_STARTER, SEND_SOLUTION, refWeek, refSummary, SUMMARY_CASES, expectedDigests, ITEMS,
} from './08-weekly-digest';

const jsr = nodeRunner();
const step = (id) => tutorial.steps.find((s) => s.id === id);
const swap = (text, from, to) => {
  if (!text.includes(from)) throw new Error(`"${from}" is not in the file`);
  return text.split(from).join(to);
};
const edit = (text, ...pairs) => pairs.reduce((t, [from, to]) => swap(t, from, to), text);

// The files of a step with some of them replaced: code for the first file, or { path: code }
const filesOf = (s, code) => Object.fromEntries(s.files.map((f, i) => [f.path,
  typeof code === 'object' ? code[f.path] ?? (typeof s.solution === 'object' ? s.solution[f.path] : null) ?? f.starter : i === 0 ? code : f.starter]));

const verdictOf = (s, result, files) => s.check({ result, invoke: result.invoke, aws: result.aws, probe: result.probe?.value, probeError: result.probe?.error, files, diagnostics: [], kind: 'run', sources: files });

// One press of the step's first Run button, as the page does it; `fresh: false` keeps the account as the last press left it
const press = async (id, code, { fresh = true, path } = {}) => {
  const s = step(id);
  if (fresh) await jsr.reset({ scenario: s.scenario });
  const files = filesOf(s, code);
  const file = s.files.find((f) => f.path === (path || s.files[0].path));
  const started = performance.now();
  const result = await jsr.run({ path: file.path, files, probe: s.probe, invoke: file.invoke });
  return { verdict: verdictOf(s, result, files), result, ms: performance.now() - started };
};

const expectVerdict = async (id, code, expected) => {
  const { verdict, result } = await press(id, code);
  const got = verdict === true ? 'PASS' : verdict === null || verdict === undefined ? 'NULL' : String(verdict);
  const detail = `${result.stderr}\n${JSON.stringify(result.probe).slice(0, 1500)}`;
  if (expected instanceof RegExp) {
    if (verdict === true || !expected.test(got)) throw new Error(`expected feedback like ${expected}, got: ${got}\n${detail}`);
  } else if (got !== expected) {
    throw new Error(`expected ${expected}, got: ${got}\n${detail}`);
  }
};

const cases = (id, list) => {
  describe(`weekly-digest / ${id}`, () => {
    for (const [name, expected, code] of list) {
      it(name, async () => { await expectVerdict(id, typeof code === 'function' ? code() : code, expected); });
    }
  });
};

// ---------------------------------------------------------------------------

const MONDAYS = `  const thisMonday = new Date(Date.UTC(today.y, today.m - 1, today.d - (today.weekday - 1)));
  const lastMonday = new Date(Date.UTC(today.y, today.m - 1, today.d - (today.weekday - 1) - 7));`;
const END = '  const end = startOfDay(thisMonday.getUTCFullYear(), thisMonday.getUTCMonth() + 1, thisMonday.getUTCDate(), timeZone);';

cases('week-boundaries', [
  ['the answer passes', 'PASS', WEEK_SOLUTION],
  ['the starter does not', /still returns the starter's answer/, WEEK_STARTER],
  ['style: step back day by day with setUTCDate', 'PASS', () => swap(WEEK_SOLUTION, MONDAYS, `  const thisMonday = new Date(Date.UTC(today.y, today.m - 1, today.d));
  for (let w = today.weekday; w > 1; w -= 1) thisMonday.setUTCDate(thisMonday.getUTCDate() - 1);
  const lastMonday = new Date(thisMonday);
  lastMonday.setUTCDate(lastMonday.getUTCDate() - 7);`)],
  ['mistake: the last 7 days', /"the last 7 days"/, () => edit(WEEK_SOLUTION,
    ['  const start = startOfDay(lastMonday.getUTCFullYear(), lastMonday.getUTCMonth() + 1, lastMonday.getUTCDate(), timeZone);', '  const start = new Date(Date.parse(scheduledTime) - 7 * 24 * 60 * 60 * 1000);'],
    [END, '  const end = new Date(scheduledTime);'])],
  ['mistake: this week instead of last', /this week, which isn't over yet/, () => swap(WEEK_SOLUTION, MONDAYS, `  const lastMonday = new Date(Date.UTC(today.y, today.m - 1, today.d - (today.weekday - 1)));
  const thisMonday = new Date(Date.UTC(today.y, today.m - 1, today.d - (today.weekday - 1) + 7));`)],
  ['mistake: weeks that start on Sunday', /starts on a Sunday/, () => swap(WEEK_SOLUTION, MONDAYS, MONDAYS.split('(today.weekday - 1)').join('(today.weekday % 7)'))],
  ['mistake: the end is the start plus 7 × 24 hours', /an hour shorter/, () => swap(WEEK_SOLUTION, END, '  const end = new Date(start.getTime() + 7 * 24 * 60 * 60 * 1000);')],
  ['mistake: midnight in UTC', /midnight UTC/, () => swap(WEEK_SOLUTION, 'lastMonday.getUTCDate(), timeZone);\n  const end = startOfDay(thisMonday.getUTCFullYear(), thisMonday.getUTCMonth() + 1, thisMonday.getUTCDate(), timeZone);',
    "lastMonday.getUTCDate(), 'UTC');\n  const end = startOfDay(thisMonday.getUTCFullYear(), thisMonday.getUTCMonth() + 1, thisMonday.getUTCDate(), 'UTC');")],
  ['mistake: the weekday read in UTC', /Honolulu/, () => swap(WEEK_SOLUTION, 'const today = localDay(new Date(scheduledTime), timeZone);', "const today = localDay(new Date(scheduledTime), 'UTC');")],
  ['mistake: no key', /key should be last week's Monday/, () => swap(WEEK_SOLUTION, "key: lastMonday.toISOString().slice(0, 10)", "key: lastMonday.toISOString()")],
  ['mistake: the key taken from start (the UTC date)', /not from start/, () => swap(WEEK_SOLUTION, "key: lastMonday.toISOString().slice(0, 10)", "key: start.toISOString().slice(0, 10)")],
  ['mistake: the week from the clock, not scheduledTime', /read the clock/, () => swap(WEEK_SOLUTION, 'const today = localDay(new Date(scheduledTime), timeZone);', 'const today = localDay(new Date(), timeZone);')],
  ['mistake: start and end as Date objects', /returned Date objects/, () => swap(WEEK_SOLUTION, 'start: start.toISOString(), end: end.toISOString()', 'start, end')],
  ['a syntax error: told the file did not load', /didn't load/, () => swap(WEEK_SOLUTION, 'export function weekBefore(scheduledTime, timeZone) {', 'export function weekBefore(scheduledTime, timeZone) {{')],
]);

// ---------------------------------------------------------------------------

const GROUP_DAYS = "Object.entries(Object.groupBy(sessions, (s) => localDate(s.studiedAt, timeZone)))";
const DECK_SORT = '    .sort((a, b) => b.minutes - a.minutes || a.deckId.localeCompare(b.deckId));';
const OWN_TEST = TEST_SOLUTION.slice(TEST_SOLUTION.indexOf("test('counts the days"));
const both = (summary, test = TEST_SOLUTION) => ({ 'summary.mjs': summary, 'summary.test.mjs': test });

cases('week-summary', [
  ['the answer passes', 'PASS', both(SUMMARY_SOLUTION)],
  ['the starter does not', /still answers zeros/, both(SUMMARY_STARTER, TEST_STARTER)],
  ['the answer passes when the tests were the last file run', 'PASS', both(SUMMARY_SOLUTION)],
  ['style: a Map and a for...of loop, the whole answer compared in the test', 'PASS', () => both(swap(SUMMARY_SOLUTION, SUMMARY_SOLUTION.slice(SUMMARY_SOLUTION.indexOf('export function summarize'), SUMMARY_SOLUTION.indexOf('const duration')), `export function summarize(sessions, timeZone) {
  const byDay = new Map();
  const byDeck = new Map();
  let minutes = 0;
  for (const s of sessions) {
    minutes += s.minutes;
    const day = localDate(s.studiedAt, timeZone);
    byDay.set(day, (byDay.get(day) ?? 0) + s.minutes);
    const deck = byDeck.get(s.deckId) ?? { deckId: s.deckId, sessions: 0, minutes: 0 };
    deck.sessions += 1;
    deck.minutes += s.minutes;
    byDeck.set(s.deckId, deck);
  }
  const decks = [...byDeck.values()].sort((a, b) => (b.minutes - a.minutes) || (a.deckId < b.deckId ? -1 : 1));
  let busiest = null;
  for (const [date, m] of [...byDay].sort(([a], [b]) => (a < b ? -1 : 1))) if (!busiest || m > busiest.minutes) busiest = { date, minutes: m };
  return { sessions: sessions.length, minutes, days: byDay.size, decks, busiest };
}

`), swap(TEST_SOLUTION, OWN_TEST, `test('Ben\\'s Monday evening is one day in New York', () => {
  assert.deepEqual(summarize([session('2026-11-23T23:59:00.000Z', 'serverless', 5), session('2026-11-24T04:00:00.000Z', 'serverless', 5)], 'America/New_York'),
    { sessions: 2, minutes: 10, days: 1, decks: [{ deckId: 'serverless', sessions: 2, minutes: 10 }], busiest: { date: '2026-11-23', minutes: 10 } });
});
`))],
  ['style: the summary\'s keys in another order', 'PASS', () => both(swap(SUMMARY_SOLUTION, 'return { sessions: sessions.length, minutes, days: days.length, decks, busiest };', 'return { minutes, sessions: sessions.length, days: days.length, busiest, decks };'))],
  ['style: each deck written { deckId, minutes, sessions }', 'PASS', () => both(swap(SUMMARY_SOLUTION, '({ deckId, sessions: list.length, minutes: list.reduce((sum, s) => sum + s.minutes, 0) })', '({ deckId, minutes: list.reduce((sum, s) => sum + s.minutes, 0), sessions: list.length })'))],
  ['style: each day written { minutes, date }', 'PASS', () => both(swap(SUMMARY_SOLUTION, '({ date, minutes: list.reduce((sum, s) => sum + s.minutes, 0) })', '({ minutes: list.reduce((sum, s) => sum + s.minutes, 0), date })'))],
  ['mistake: sorting the sessions it was given', /changed the list of sessions/, () => both(swap(SUMMARY_SOLUTION, '  const minutes = sessions.reduce(', '  sessions.sort((a, b) => (a.studiedAt < b.studiedAt ? -1 : 1));\n  const minutes = sessions.reduce('))],
  ['a test that imports a name summary.mjs lacks: no data: URL in the feedback', /summary\.mjs.*nope/, () => both(SUMMARY_SOLUTION, swap(TEST_SOLUTION, "import { summarize } from './summary.mjs';", "import { summarize, nope } from './summary.mjs';"))],
  ['mistake: days counted in UTC', /counted in UTC/, () => both(swap(SUMMARY_SOLUTION, GROUP_DAYS, 'Object.entries(Object.groupBy(sessions, (s) => s.studiedAt.slice(0, 10)))'))],
  ['mistake: days is the number of sessions', /days is the number of sessions/, () => both(swap(SUMMARY_SOLUTION, 'days: days.length, decks', 'days: sessions.length, decks'))],
  ['mistake: decks in the order they came', /wrong order/, () => both(swap(SUMMARY_SOLUTION, DECK_SORT, ';'))],
  ['mistake: no tie-break for decks', /wrong order/, () => both(swap(SUMMARY_SOLUTION, DECK_SORT, '    .sort((a, b) => b.minutes - a.minutes);'))],
  ['mistake: on a tie, the later day', /busiest should be/, () => both(swap(SUMMARY_SOLUTION, ' || (day.minutes === best.minutes && day.date < best.date)', ''))],
  ['mistake: no test of my own', /Add your own test/, () => both(SUMMARY_SOLUTION, TEST_STARTER)],
  ['mistake: a test whose sessions are on the same day in UTC too', /still pass when summarize counts the days in UTC/, () => both(SUMMARY_SOLUTION, swap(TEST_SOLUTION, "session('2026-11-24T03:00:00.000Z', 'aws-basics', 15)", "session('2026-11-23T23:00:00.000Z', 'aws-basics', 15)"))],
  ['mistake: a test that expects the UTC answer', /fails, although summarize is right/, () => both(SUMMARY_SOLUTION, swap(TEST_SOLUTION, 'assert.equal(result.days, 1);', 'assert.equal(result.days, 2);'))],
  ['a browser without Object.groupBy: told to use reduce', /older than Object\.groupBy/, () => both(swap(SUMMARY_SOLUTION, GROUP_DAYS, "Object.entries(({ entries: Object.entries }).groupBy(sessions, (s) => localDate(s.studiedAt, timeZone)))"))],
]);

describe('weekly-digest / week-summary: pressing "Run the tests"', () => {
  it('checks the same, whichever of the two files was run', async () => {
    const { verdict, result } = await press('week-summary', both(SUMMARY_SOLUTION), { path: 'summary.test.mjs' });
    expect(verdict).toBe(true);
    expect(result.tests.map((t) => t.ok)).toEqual([true, true, true]);
  });
});

// ---------------------------------------------------------------------------

const AT = 'const at = event.scheduledTime ? new Date(event.scheduledTime) : new Date();';
const PAGES = `  for await (const page of paginateQuery({ client: db }, {
    TableName: TABLE,
    KeyConditionExpression: 'userId = :u AND sk BETWEEN :from AND :to',
    ExpressionAttributeValues: { ':u': userId, ':from': \`SESSION#\${week.start}\`, ':to': \`SESSION#\${last}\` },
    ProjectionExpression: 'studiedAt, deckId, minutes',
  })) sessions.push(...page.Items);`;

cases('everyones-week', [
  ['the answer passes', 'PASS', READ_SOLUTION],
  ['the starter does not', /No sessions came back/, READ_STARTER],
  ['style: an ExclusiveStartKey loop, and everyone at once with Promise.all', 'PASS', () => edit(READ_SOLUTION,
    ["import { DynamoDBDocumentClient, paginateQuery } from '@aws-sdk/lib-dynamodb';", "import { DynamoDBDocumentClient, QueryCommand, paginateQuery } from '@aws-sdk/lib-dynamodb';"],
    [PAGES, `  let start;
  do {
    const out = await db.send(new QueryCommand({ TableName: TABLE, KeyConditionExpression: '#u = :u AND #k BETWEEN :a AND :b', ExpressionAttributeNames: { '#u': 'userId', '#k': 'sk' }, ExpressionAttributeValues: { ':u': userId, ':a': 'SESSION#' + week.start, ':b': 'SESSION#' + last }, ExclusiveStartKey: start }));
    sessions.push(...out.Items);
    start = out.LastEvaluatedKey;
  } while (start);`],
    [`  const people = [];
  for (const person of await subscribers()) {
    const week = weekBefore(at, person.timeZone);
    const summary = summarize(await sessionsIn(person.userId, week), person.timeZone);
    console.log(\`\${person.userId}: week of \${week.key}, \${summary.sessions} sessions\`);
    people.push({ userId: person.userId, week: week.key, ...summary });
  }`, `  const people = await Promise.all((await subscribers()).map(async ({ userId, timeZone }) => {
    const week = weekBefore(at, timeZone);
    return { userId, week: week.key, ...summarize(await sessionsIn(userId, week), timeZone) };
  }));`])],
  ['mistake: the time from the clock, not the event', /different week/, () => swap(READ_SOLUTION, AT, 'const at = new Date();')],
  ['mistake: no fallback for an empty event', /empty event/, () => swap(READ_SOLUTION, AT, 'const at = new Date(event.scheduledTime);')],
  ['mistake: BETWEEN up to week.end itself', /Ben has one session too many/, () => swap(READ_SOLUTION, "':to': `SESSION#${last}`", "':to': `SESSION#${week.end}`")],
  ['mistake: one Query, the first page only', /Read every page/, () => edit(READ_SOLUTION,
    ["import { DynamoDBDocumentClient, paginateQuery } from '@aws-sdk/lib-dynamodb';", "import { DynamoDBDocumentClient, QueryCommand, paginateQuery } from '@aws-sdk/lib-dynamodb';"],
    [PAGES, `  const out = await db.send(new QueryCommand({ TableName: TABLE, KeyConditionExpression: 'userId = :u AND sk BETWEEN :from AND :to', ExpressionAttributeValues: { ':u': userId, ':from': \`SESSION#\${week.start}\`, ':to': \`SESSION#\${last}\` } }));
  sessions.push(...out.Items);`])],
  ['mistake: every session read, the week picked in JavaScript', /other weeks too/, () => swap(READ_SOLUTION, PAGES, `  for await (const page of paginateQuery({ client: db }, {
    TableName: TABLE,
    KeyConditionExpression: 'userId = :u AND begins_with(sk, :s)',
    ExpressionAttributeValues: { ':u': userId, ':s': 'SESSION#' },
  })) sessions.push(...page.Items.filter((s) => s.studiedAt >= week.start && s.studiedAt < week.end));`)],
  ['mistake: a Scan', /A Scan read all/, () => edit(READ_SOLUTION,
    ["import { DynamoDBDocumentClient, paginateQuery } from '@aws-sdk/lib-dynamodb';", "import { DynamoDBDocumentClient, paginateQuery, paginateScan } from '@aws-sdk/lib-dynamodb';"],
    [PAGES, `  for await (const page of paginateScan({ client: db }, { TableName: TABLE, FilterExpression: 'userId = :u AND sk BETWEEN :from AND :to', ExpressionAttributeValues: { ':u': userId, ':from': \`SESSION#\${week.start}\`, ':to': \`SESSION#\${last}\` } })) sessions.push(...page.Items);`])],
  ['mistake: everyone\'s week in UTC', /Dev's week should be the one starting 2026-11-16/, () => swap(READ_SOLUTION, '    const week = weekBefore(at, person.timeZone);', "    const week = weekBefore(at, 'UTC');")],
  ['mistake: the days summed up in UTC', /days should be/, () => swap(READ_SOLUTION, 'summarize(await sessionsIn(person.userId, week), person.timeZone)', "summarize(await sessionsIn(person.userId, week), 'UTC')")],
]);

// ---------------------------------------------------------------------------

const CLAIM_PUT = `    await db.send(new PutCommand({
      TableName: TABLE,
      Item: { userId, sk: \`DIGEST#\${week.key}\`, claimedAt: new Date().toISOString() },
      ConditionExpression: 'attribute_not_exists(sk)',
    }));`;
const CATCH = `    } catch (err) {
      await release(person.userId, week);
      console.error(`;

cases('send-digests', [
  ['the answer passes', 'PASS', SEND_SOLUTION],
  ['the starter does not', /failed the whole run/, SEND_STARTER],
  ['style: the claim as an UpdateCommand that creates the item', 'PASS', () => edit(SEND_SOLUTION,
    ['import { DynamoDBDocumentClient, PutCommand, DeleteCommand, paginateQuery }', 'import { DynamoDBDocumentClient, UpdateCommand, DeleteCommand, paginateQuery }'],
    [CLAIM_PUT, `    await db.send(new UpdateCommand({
      TableName: TABLE,
      Key: { userId, sk: \`DIGEST#\${week.key}\` },
      UpdateExpression: 'SET claimedAt = :t',
      ExpressionAttributeValues: { ':t': new Date().toISOString() },
      ConditionExpression: 'attribute_not_exists(sk)',
    }));`])],
  ['mistake: the UpdateCommand claim without a condition', /without a ConditionExpression, so it never says no/, () => edit(SEND_SOLUTION,
    ['import { DynamoDBDocumentClient, PutCommand, DeleteCommand, paginateQuery }', 'import { DynamoDBDocumentClient, UpdateCommand, DeleteCommand, paginateQuery }'],
    [CLAIM_PUT, `    await db.send(new UpdateCommand({ TableName: TABLE, Key: { userId, sk: \`DIGEST#\${week.key}\` }, UpdateExpression: 'SET claimedAt = :t', ExpressionAttributeValues: { ':t': new Date().toISOString() } }));`])],
  ['mistake: the time from the clock, not the event', /instead of event\.scheduledTime/, () => swap(SEND_SOLUTION, 'const at = event.scheduledTime ? new Date(event.scheduledTime) : new Date();', 'const at = new Date();')],
  ['mistake: everyone at once with Promise.all, no catch', /one rejected promise rejects the whole Promise\.all/, () => swap(SEND_SOLUTION, SEND_SOLUTION.slice(SEND_SOLUTION.indexOf('  for (const person of await subscribers())'), SEND_SOLUTION.indexOf('  console.log(JSON.stringify(counts));')), `  await Promise.all((await subscribers()).map(async (person) => {
    const week = weekBefore(at, person.timeZone);
    if (!(await claim(person.userId, week))) { counts.skipped += 1; return; }
    await sendDigest(person.email, digestText(person, week, summarize(await sessionsIn(person.userId, week), person.timeZone)));
    counts.sent += 1;
  }));
`)],
  ['style: everyone at once with Promise.allSettled, a status attribute in the claim', 'PASS', () => swap(SEND_SOLUTION, SEND_SOLUTION.slice(SEND_SOLUTION.indexOf('  const counts = { sent: 0'), SEND_SOLUTION.indexOf('  console.log(JSON.stringify(counts));')), `  const people = await subscribers();
  const results = await Promise.allSettled(people.map(async (person) => {
    const week = weekBefore(at, person.timeZone);
    if (!(await claim(person.userId, week))) return 'skipped';
    try {
      await sendDigest(person.email, digestText(person, week, summarize(await sessionsIn(person.userId, week), person.timeZone)));
      return 'sent';
    } catch (err) {
      await release(person.userId, week);
      console.error(person.userId, err.name);
      throw err;
    }
  }));
  const counts = {
    sent: results.filter((r) => r.value === 'sent').length,
    skipped: results.filter((r) => r.value === 'skipped').length,
    failed: results.filter((r) => r.status === 'rejected').length,
  };
`)],
  ['mistake: the claim without a condition', /without a ConditionExpression, so it never says no/, () => swap(SEND_SOLUTION, "\n      ConditionExpression: 'attribute_not_exists(sk)',", '')],
  ['mistake: the claim kept when the email failed', /her DIGEST# item stayed/, () => swap(SEND_SOLUTION, CATCH, '    } catch (err) {\n      console.error(')],
  ['mistake: a GetCommand first, then a PutCommand', /GetCommand first/, () => edit(SEND_SOLUTION,
    ['import { DynamoDBDocumentClient, PutCommand, DeleteCommand, paginateQuery }', 'import { DynamoDBDocumentClient, GetCommand, PutCommand, DeleteCommand, paginateQuery }'],
    [CLAIM_PUT, `    const { Item } = await db.send(new GetCommand({ TableName: TABLE, Key: { userId, sk: \`DIGEST#\${week.key}\` } }));
    if (Item) return false;
    await db.send(new PutCommand({ TableName: TABLE, Item: { userId, sk: \`DIGEST#\${week.key}\`, claimedAt: new Date().toISOString() } }));`])],
  ['mistake: a taken claim is not skipped', /sent 3 digests again.*skip the person/, () => swap(SEND_SOLUTION, '    if (!(await claim(person.userId, week))) {\n      counts.skipped += 1;\n      continue;\n    }', '    await claim(person.userId, week);')],
  ['mistake: ConditionalCheckFailedException not caught', /delivered again, the function failed: ConditionalCheckFailedException/, () => swap(SEND_SOLUTION, "    if (err.name === 'ConditionalCheckFailedException') return false;\n", '')],
  ['mistake: skips not counted', /On the second delivery/, () => swap(SEND_SOLUTION, '      counts.skipped += 1;\n', '')],
  ['mistake: the marker keyed on the run\'s own day', /delivered again two hours later, sent/, () => edit(SEND_SOLUTION, ['sk: `DIGEST#${week.key}`, claimedAt', 'sk: `DIGEST#${new Date().toISOString()}`, claimedAt'])],
  ['mistake: send first, then note it', /delivered again two hours later, sent 3 digests again/, () => edit(SEND_SOLUTION,
    ['    if (!(await claim(person.userId, week))) {\n      counts.skipped += 1;\n      continue;\n    }\n', ''],
    ['      counts.sent += 1;\n', '      await claim(person.userId, week);\n      counts.sent += 1;\n'])],
]);

describe('weekly-digest: a second press on a used practice account', () => {
  // The page never resets the practice account between runs: the first press sent
  // the digests and wrote the claims, so the second press's own run skips everyone
  it('send-digests still passes, and the visible run skipped everyone', async () => {
    const first = await press('send-digests', SEND_SOLUTION);
    expect(first.verdict).toBe(true);
    expect(first.result.invoke.response).toEqual({ sent: 3, skipped: 0, failed: 1 });
    const second = await press('send-digests', SEND_SOLUTION, { fresh: false });
    expect(second.result.invoke.response).toEqual({ sent: 0, skipped: 3, failed: 1 });
    expect(second.verdict).toBe(true);
    expect(second.result.aws.ses.sent).toHaveLength(3); // the check's runs happened on a copy, and were put back
  });

  it('everyones-week and week-summary pass on a second press too', async () => {
    for (const [id, code] of [['everyones-week', READ_SOLUTION], ['week-summary', both(SUMMARY_SOLUTION)]]) {
      await press(id, code);
      expect((await press(id, code, { fresh: false })).verdict).toBe(true);
    }
  });
});

describe('weekly-digest: each check is quick', () => {
  for (const [id, solution] of [['week-boundaries', WEEK_SOLUTION], ['week-summary', both(SUMMARY_SOLUTION)], ['everyones-week', READ_SOLUTION], ['send-digests', SEND_SOLUTION]]) {
    it(`${id} runs and checks in well under a second`, async () => {
      await press(id, solution); // warm up
      const runs = [];
      for (let n = 0; n < 3; n += 1) runs.push((await press(id, solution)).ms);
      const best = Math.min(...runs);
      console.log(`${id}: run + probe + check in ${best.toFixed(0)} ms`);
      expect(best).toBeLessThan(800);
    });
  }
});

// ---------------------------------------------------------------------------

describe('weekly-digest: the modules learners see do what the checks expect', () => {
  const ZONES = ['Europe/Madrid', 'America/New_York', 'Asia/Tokyo', 'Pacific/Honolulu', 'UTC', 'Australia/Sydney', 'Asia/Kolkata', 'America/Sao_Paulo'];
  // Every 29 hours for over a year: every weekday and hour of the day, both changes of summer time, a new year
  const TIMES = Array.from({ length: 330 }, (_, n) => new Date(Date.UTC(2026, 9, 1) + n * 29 * 3600000).toISOString());

  it('weekBefore in week.mjs gives the same weeks as the check, and a label', async () => {
    await jsr.reset({ scenario: step('week-boundaries').scenario });
    const out = await jsr.run({ path: 'week.mjs', files: { 'week.mjs': WEEK_SOLUTION }, probe: `const zones = ${JSON.stringify(ZONES)}; const times = ${JSON.stringify(TIMES)};
return zones.flatMap((z) => times.map((t) => { const w = mod.weekBefore(t, z); return [w.key, w.start, w.end, w.label]; }));` });
    expect(out.probe.error).toBeUndefined();
    const want = ZONES.flatMap((z) => TIMES.map((t) => { const w = refWeek(t, z); return [w.key, w.start, w.end]; }));
    expect(out.probe.value.map(([k, s, e]) => [k, s, e])).toEqual(want);
    for (const [key, start, end, label] of out.probe.value) {
      expect(new Date(`${key}T00:00:00Z`).getUTCDay()).toBe(1); // a Monday
      const hours = (Date.parse(end) - Date.parse(start)) / 3600000;
      expect([167, 168, 169]).toContain(hours);
      expect(label).toMatch(/^\d{1,2}/);
    }
    // Spot checks against the lesson text
    expect(refWeek('2026-11-30T07:00:00Z', 'Europe/Madrid')).toEqual({ key: '2026-11-23', start: '2026-11-22T23:00:00.000Z', end: '2026-11-29T23:00:00.000Z' });
    expect(refWeek('2026-11-30T07:00:00Z', 'Pacific/Honolulu').key).toBe('2026-11-16');
    expect(refWeek('2027-03-29T06:00:00Z', 'Europe/Madrid')).toEqual({ key: '2027-03-22', start: '2027-03-21T23:00:00.000Z', end: '2027-03-28T22:00:00.000Z' });
  });

  it('summarize in summary.mjs answers like the check, and digestText writes the email', async () => {
    const extra = ZONES.map((z) => [`a month in ${z}`, ITEMS.filter((i) => i.studiedAt && i.studiedAt.startsWith('2026-11')).slice(0, 60).map(({ studiedAt, deckId, minutes }) => ({ studiedAt, deckId, minutes })), z]);
    const all = [...SUMMARY_CASES, ...extra];
    await jsr.reset({ scenario: step('week-summary').scenario });
    const out = await jsr.run({ path: 'summary.mjs', files: { 'summary.mjs': SUMMARY_SOLUTION }, probe: `const cases = ${JSON.stringify(all)};
return { got: cases.map(([, s, z]) => mod.summarize(s, z)), text: mod.digestText({ name: 'Ana' }, { label: '23 – 29 November' }, mod.summarize(cases[2][1], cases[2][2])), off: mod.digestText({ name: 'Ben' }, { label: 'x' }, mod.summarize([], 'UTC')) };` });
    expect(out.probe.error).toBeUndefined();
    expect(out.probe.value.got).toEqual(all.map(([, s, z]) => refSummary(s, z)));
    expect(out.probe.value.text).toEqual({
      subject: 'Your study week, 23 – 29 November',
      text: 'Hi Ana,\n\n23 – 29 November: 3 sessions, 45 min, on 2 of 7 days.\nYour busiest day: Monday 23 November (25 min).\n\n- aws-basics: 30 min in 2 sessions\n- exam-traps: 15 min in 1 session\n\nSee you next week!\n',
    });
    expect(out.probe.value.off.text).toMatch(/No study sessions last week/);
  });

  it('the practice data has every trap the checks talk about', () => {
    const want = Object.fromEntries(expectedDigests().map((p) => [p.name, p]));
    expect(want.Dev.week.key).toBe('2026-11-16');
    expect(want.Ana.week.key).toBe('2026-11-23');
    // Ana's week is over 1 MB with her notes
    const anaBytes = ITEMS.filter((i) => i.userId === want.Ana.userId && i.studiedAt >= want.Ana.week.start && i.studiedAt < want.Ana.week.end).reduce((n, i) => n + (i.notes || '').length, 0);
    expect(anaBytes).toBeGreaterThan(1024 * 1024);
    // A session at the first moment of Ben's next week
    expect(ITEMS.some((i) => i.userId === want.Ben.userId && i.studiedAt === want.Ben.week.end)).toBe(true);
    // Everyone has sessions in their week, and the days in UTC differ from the days in their zone for at least one
    for (const p of Object.values(want)) expect(p.summary.sessions).toBeGreaterThan(0);
    expect(Object.values(want).some((p) => refSummary(ITEMS.filter((i) => i.userId === p.userId && i.studiedAt >= p.week.start && i.studiedAt < p.week.end), 'UTC').days !== p.summary.days)).toBe(true);
  });
});

// Every ```js block of a read or try step, run in the practice console in order, as a learner pressing each Run
describe('weekly-digest: the lesson text runs', () => {
  const blocks = (body) => [...body.matchAll(/```js\n([\s\S]*?)```/g)].map((m) => m[1]);
  for (const s of tutorial.steps.filter((x) => x.kind !== 'build' && x.runtime === 'node')) {
    it(`${s.id}: every console block runs`, async () => {
      await jsr.reset({ scenario: s.scenario });
      // In a try step the learner has run the file first: the console then has its exports
      if (s.kind === 'try') {
        const files = filesOf(s, s.solution);
        await jsr.run({ path: s.files[0].path, files, invoke: s.files[0].invoke });
      }
      for (const code of blocks(s.body)) {
        const out = await jsr.cell({ source: code });
        expect(out.error, `${s.id}: ${code}\n${out.stderr}`).toBeNull();
      }
    });
  }

  it('the console answers match what the text says', async () => {
    const say = async (id, n) => {
      const s = step(id);
      await jsr.reset({ scenario: s.scenario });
      if (s.kind === 'try') await jsr.run({ path: s.files[0].path, files: filesOf(s, s.solution) });
      const list = blocks(s.body);
      let out;
      for (let i = 0; i <= n; i += 1) out = await jsr.cell({ source: list[i] });
      return out.stdout;
    };
    expect(await say('scheduled-jobs', 0)).toContain("'2026-11-30T07:00:");
    expect(await say('scheduled-jobs', 1)).toMatch(/Monday,? 30 November 2026 at 08:00/);
    expect(await say('which-week', 0)).toMatch(/Monday 04:30.*Sunday 23:30.*Monday 13:30/);
    expect(await say('which-week', 2)).toContain("'2026-12-28'");
    expect(await say('week-boundaries', 0)).toMatch(/d: 29.*weekday: 7/s);
    expect(await say('week-boundaries', 1)).toContain("'2026-11-22T23:00:00.000Z'");
    expect(await say('modules', 0)).toContain('[ 2, 1, 2 ]');
    expect(await say('week-summary', 0)).toContain("date: '2026-11-24'");
    const send = await say('send-once', 0);
    expect(send).toMatch(/MessageRejected \| Email address is not verified/);
    expect(await say('send-once', 1)).toContain('ConditionalCheckFailedException');
  });
});

describe('weekly-digest: the Build step', () => {
  const build = step('build').body;

  it('has a seed script that writes batches of at most 25 valid items', () => {
    const script = build.match(/```js\n([\s\S]*?)```/)[1];
    const dir = mkdtempSync(join(tmpdir(), 'js8-seed-'));
    writeFileSync(join(dir, 'seed.mjs'), script);
    const said = execFileSync(process.execPath, ['seed.mjs'], { cwd: dir, encoding: 'utf8', env: { ...process.env, EMAIL: 'me@example.com', ZONE: 'Europe/Madrid' } });
    const files = readdirSync(dir).filter((f) => /^seed-\d+\.json$/.test(f));
    expect(said).toBe(`32 items in ${files.length} files\n`);
    const items = files.flatMap((f) => {
      const batch = JSON.parse(readFileSync(join(dir, f), 'utf8')).StudyTracker;
      expect(batch.length).toBeLessThanOrEqual(25);
      return batch.map((w) => w.PutRequest.Item);
    });
    expect(new Set(items.map((i) => `${i.userId.S}|${i.sk.S}`)).size).toBe(32);
    for (const i of items.filter((x) => x.sk.S.startsWith('SESSION#'))) expect(i.sk.S).toBe(`SESSION#${i.studiedAt.S}`);
    expect(items.filter((i) => i.sk.S === 'SETTINGS').map((i) => [i.email.S, i.timeZone.S, i.digest.S])).toEqual([
      ['me@example.com', 'Europe/Madrid', 'weekly'], ['success@simulator.amazonses.com', 'America/New_York', 'weekly'], ['carla@example.org', 'Asia/Tokyo', 'weekly'],
    ]);
    // Without the settings it says so instead of writing an address of "undefined"
    expect(() => execFileSync(process.execPath, ['seed.mjs'], { cwd: dir, encoding: 'utf8', stdio: 'pipe', env: { PATH: process.env.PATH } })).toThrow(/Set EMAIL and ZONE first/);
  });

  it('uses no trailing comments in shell blocks, runs on Node.js 24, and cleans up everything it creates', () => {
    const shell = [...build.matchAll(/```sh\n([\s\S]*?)```/g)].map((m) => m[1]).join('\n');
    expect(shell).not.toMatch(/\s#\s/); // zsh without interactive comments would run them
    expect(shell).toContain('--runtime nodejs24.x');
    expect(shell).toContain('cron(0 8 ? * MON *)');
    expect(shell).toContain('"Input":"{\\"scheduledTime\\":\\"<aws.scheduler.scheduled-time>\\"}"');
    for (const made of ['create-table --table-name StudyTracker', 'create-role --role-name weekly-digest-function', 'create-role --role-name weekly-digest-scheduler',
      'create-function --function-name weekly-digest', 'create-queue --queue-name weekly-digest-dlq', 'create-schedule --name weekly-digest ', 'create-email-identity']) {
      expect(shell).toContain(made);
    }
    for (const gone of ['delete-table --table-name StudyTracker', 'delete-role --role-name weekly-digest-function', 'delete-role --role-name weekly-digest-scheduler',
      'delete-role-policy --role-name weekly-digest-function --policy-name weekly-digest', 'delete-role-policy --role-name weekly-digest-scheduler --policy-name invoke-digest',
      'detach-role-policy --role-name weekly-digest-function', 'delete-function --function-name weekly-digest', 'delete-queue', 'delete-schedule --name weekly-digest',
      'delete-log-group --log-group-name /aws/lambda/weekly-digest', 'delete-email-identity']) {
      expect(shell).toContain(gone);
    }
    // The one-time schedule deletes itself
    expect(shell).toMatch(/create-schedule --name weekly-digest-now[\s\S]*--action-after-completion DELETE/);
  });

  it('target.json is valid JSON once the shell has filled it in, with the input Scheduler needs', () => {
    const heredoc = build.match(/cat > target\.json <<EOF\n([\s\S]*?)\nEOF/)[1];
    const filled = heredoc.split('$REGION').join('us-east-1').split('$ACCOUNT').join('111122223333');
    const target = JSON.parse(filled);
    expect(JSON.parse(target.Input)).toEqual({ scheduledTime: '<aws.scheduler.scheduled-time>' });
    expect(target.RetryPolicy.MaximumEventAgeInSeconds).toBeGreaterThanOrEqual(60);
    expect(target.RetryPolicy.MaximumRetryAttempts).toBeLessThanOrEqual(185);
    for (const doc of ['digest-policy.json', 'scheduler-trust.json', 'scheduler-policy.json']) {
      const body = build.match(new RegExp(`cat > ${doc.replace('.', '\\.')} <<EOF\\n([\\s\\S]*?)\\nEOF`))[1];
      expect(() => JSON.parse(body.split('$REGION').join('us-east-1').split('$ACCOUNT').join('111122223333')), doc).not.toThrow();
    }
  });
});
