// Tutorial 7's checks, tried the way learners will try them: for each practice
// step, wrong answers that must not pass (with the feedback they should get),
// right answers in other styles, how long each check takes, every ```js block
// of the lesson text run in the practice console, and the Build step's seed script.
import { describe, it, expect } from 'vitest';
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { nodeRunner } from '../../../engine/js/nodeJs';
import tutorial, {
  ITEMS, LIST_STARTER, LIST_SOLUTION, PAGES_STARTER, PAGES_SOLUTION, LEARNERS_STARTER, LEARNERS_SOLUTION, SUMMARY_STARTER, SUMMARY_SOLUTION,
} from './07-design-the-data';

const jsr = nodeRunner();
const step = (id) => tutorial.steps.find((s) => s.id === id);
const swap = (text, from, to) => {
  if (!text.includes(from)) throw new Error(`"${from}" is not in the file`);
  return text.split(from).join(to);
};
const edit = (text, ...pairs) => pairs.reduce((t, [from, to]) => swap(t, from, to), text);

// One press of "Test with the sample event", as the page does it
const press = async (id, code) => {
  const s = step(id);
  await jsr.reset({ scenario: s.scenario });
  const files = { [s.files[0].path]: code };
  const started = performance.now();
  const result = await jsr.run({ path: s.files[0].path, files, probe: s.probe, invoke: s.files[0].invoke });
  const verdict = s.check({ result, invoke: result.invoke, aws: result.aws, probe: result.probe?.value, probeError: result.probe?.error, files, diagnostics: [], kind: 'run', sources: files });
  return { verdict, result, ms: performance.now() - started };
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
  describe(`design-the-data / ${id}`, () => {
    for (const [name, expected, code] of list) {
      it(name, async () => { await expectVerdict(id, typeof code === 'function' ? code() : code, expected); });
    }
  });
};

// ---------------------------------------------------------------------------

const LIST_QUERY = `  const { Items = [] } = await db.send(new QueryCommand({
    TableName: TABLE,
    KeyConditionExpression: 'userId = :u AND begins_with(sk, :session)',
    ExpressionAttributeValues: { ':u': userId, ':session': 'SESSION#' },
    ScanIndexForward: false, // newest first
    Limit: PAGE_SIZE,
  }));`;

cases('recent-sessions', [
  ['the answer passes', 'PASS', LIST_SOLUTION],
  ['the starter does not', /No sessions came back/, LIST_STARTER],
  ['style: names and values in other words, a loop instead of map', 'PASS', () => swap(LIST_SOLUTION, LIST_QUERY + '\n  return reply(200, { sessions: Items.map(toSession) });', `  const input = {
    TableName: TABLE,
    KeyConditionExpression: '#user = :me and begins_with(#sort, :prefix)',
    ExpressionAttributeNames: { '#user': 'userId', '#sort': 'sk' },
    ExpressionAttributeValues: { ':me': userId, ':prefix': 'SESSION#' },
    Limit: 10,
    ScanIndexForward: false,
  };
  const out = await db.send(new QueryCommand(input));
  const sessions = [];
  for (const item of out.Items ?? []) sessions.push({ studiedAt: item.studiedAt, deckId: item.deckId, minutes: item.minutes, cards: item.cards });
  return reply(200, { sessions });`)],
  ['mistake: a Scan with a filter, sorted in JavaScript', /a Scan read all \d+ items/, () => edit(LIST_SOLUTION,
    ['import { DynamoDBDocumentClient, QueryCommand, paginateQuery }', 'import { DynamoDBDocumentClient, QueryCommand, ScanCommand, paginateQuery }'],
    [LIST_QUERY + '\n  return reply(200, { sessions: Items.map(toSession) });', `  const { Items = [] } = await db.send(new ScanCommand({ TableName: TABLE, FilterExpression: 'userId = :u AND begins_with(sk, :s)', ExpressionAttributeValues: { ':u': userId, ':s': 'SESSION#' } }));
  const newest = Items.sort((a, b) => (a.sk < b.sk ? 1 : -1)).slice(0, PAGE_SIZE);
  return reply(200, { sessions: newest.map(toSession) });`])],
  ['mistake: the whole partition, cut in JavaScript', /read \d+ items to find them/, () => edit(LIST_SOLUTION,
    ['    Limit: PAGE_SIZE,\n  }));\n  return reply(200, { sessions: Items.map(toSession) });', '  }));\n  return reply(200, { sessions: Items.slice(0, PAGE_SIZE).map(toSession) });'])],
  ['mistake: no begins_with, so SETTINGS comes first', /aren't sessions.*begins_with/, () => edit(LIST_SOLUTION,
    ["KeyConditionExpression: 'userId = :u AND begins_with(sk, :session)',", "KeyConditionExpression: 'userId = :u',"],
    ["ExpressionAttributeValues: { ':u': userId, ':session': 'SESSION#' },", "ExpressionAttributeValues: { ':u': userId },"])],
  ['mistake: oldest first', /oldest sessions first.*ScanIndexForward: false/, () => swap(LIST_SOLUTION, '    ScanIndexForward: false, // newest first\n', '')],
  ['mistake: no Limit', /sessions came back. Show ten at a time/, () => swap(LIST_SOLUTION, '    Limit: PAGE_SIZE,\n', '')],
  ['mistake: the items as they are', /leaves out the keys/, () => swap(LIST_SOLUTION, 'sessions: Items.map(toSession)', 'sessions: Items')],
  ['mistake: always Ana (hard-coded partition)', /Ben's ten newest/, () => swap(LIST_SOLUTION, "':u': userId,", `':u': '${ITEMS[0].userId}',`)],
  ['mistake: a filter instead of begins_with, cut short by Limit', /threw 1 away after Limit/, () => edit(LIST_SOLUTION,
    ["KeyConditionExpression: 'userId = :u AND begins_with(sk, :session)',", "KeyConditionExpression: 'userId = :u', FilterExpression: 'attribute_exists(studiedAt)',"],
    ["ExpressionAttributeValues: { ':u': userId, ':session': 'SESSION#' },", "ExpressionAttributeValues: { ':u': userId },"])],
  ['mistake: db.send without await', /A Query was sent, but the reply has no sessions/, () => swap(LIST_SOLUTION, 'await db.send(new QueryCommand', 'db.send(new QueryCommand')],
  ['style: BETWEEN, ConsistentRead and a ProjectionExpression', 'PASS', () => edit(LIST_SOLUTION,
    ["'userId = :u AND begins_with(sk, :session)'", "'userId = :u AND sk BETWEEN :a AND :b'"], ["':session': 'SESSION#' }", "':a': 'SESSION#', ':b': 'SESSION#~' }"],
    ['    Limit: PAGE_SIZE,\n', "    Limit: PAGE_SIZE,\n    ConsistentRead: true,\n    ProjectionExpression: 'studiedAt, deckId, minutes, cards',\n"])],
  ['mistake: a FilterExpression on the sort key', 'NULL', () => edit(LIST_SOLUTION,
    ["KeyConditionExpression: 'userId = :u AND begins_with(sk, :session)',", "KeyConditionExpression: 'userId = :u', FilterExpression: 'begins_with(sk, :session)',"])],
]);

// ---------------------------------------------------------------------------

const TO_TOKEN = "const toToken = (key) => Buffer.from(JSON.stringify({ sk: key.sk })).toString('base64url');";
const CHECKED = "    return typeof sk === 'string' && sk.startsWith('SESSION#') ? sk : null;";

cases('next-page', [
  ['the answer passes', 'PASS', PAGES_SOLUTION],
  ['the starter does not', /first page has no next token/, PAGES_STARTER],
  ['style: the whole key in the token, checked against the signed-in user', 'PASS', () => edit(PAGES_SOLUTION,
    [TO_TOKEN, "const toToken = (key) => Buffer.from(JSON.stringify(key), 'utf8').toString('base64url');"],
    ['function fromToken(token) {', 'function fromToken(token, userId) {'],
    ["    const { sk } = JSON.parse(Buffer.from(token, 'base64url').toString('utf8'));\n" + CHECKED,
      "    const key = JSON.parse(Buffer.from(token, 'base64url').toString('utf8'));\n    if (!key || key.userId !== userId || typeof key.sk !== 'string' || !key.sk.startsWith('SESSION#') || Object.keys(key).length !== 2) return null;\n    return key.sk;"],
    ['const sk = fromToken(next);', 'const sk = fromToken(next, userId);'])],
  ['mistake: LastEvaluatedKey sent as it is', /next is an object/, () => swap(PAGES_SOLUTION, 'next: LastEvaluatedKey ? toToken(LastEvaluatedKey) : null', 'next: LastEvaluatedKey ?? null')],
  ['mistake: raw JSON as the token', /raw JSON/, () => swap(PAGES_SOLUTION, TO_TOKEN, 'const toToken = (key) => JSON.stringify({ sk: key.sk });')],
  ['mistake: plain base64 (btoa)', /\+, \/ or =/, () => swap(PAGES_SOLUTION, TO_TOKEN, 'const toToken = (key) => btoa(JSON.stringify({ sk: key.sk, pad: "??>>" }));')],
  ['mistake: the token read but never used', /second page is the same as the first/, () => swap(PAGES_SOLUTION, '    ExclusiveStartKey: start,\n', '')],
  ['mistake: the user taken from the token', /Ben's sessions!/, () => edit(PAGES_SOLUTION,
    [TO_TOKEN, "const toToken = (key) => Buffer.from(JSON.stringify(key)).toString('base64url');"],
    ["    const { sk } = JSON.parse(Buffer.from(token, 'base64url').toString('utf8'));\n" + CHECKED, "    return JSON.parse(Buffer.from(token, 'base64url').toString('utf8'));"],
    ['    start = { userId, sk };', '    start = sk;'],
    ["ExpressionAttributeValues: { ':u': userId, ':session': 'SESSION#' },\n    ScanIndexForward: false,\n    Limit: PAGE_SIZE,\n    ExclusiveStartKey: start,", "ExpressionAttributeValues: { ':u': start ? start.userId : userId, ':session': 'SESSION#' },\n    ScanIndexForward: false,\n    Limit: PAGE_SIZE,\n    ExclusiveStartKey: start,"])],
  ['mistake: the token trusted without a check', /crashed the function/, () => edit(PAGES_SOLUTION,
    ["  try {\n    const { sk } = JSON.parse(Buffer.from(token, 'base64url').toString('utf8'));\n" + CHECKED + "\n  } catch {\n    return null; // not base64url, not JSON, or not an object\n  }", "  return JSON.parse(Buffer.from(token, 'base64url').toString('utf8')).sk;"])],
  ['style: only the sort key, base64url, no JSON', 'PASS', () => edit(PAGES_SOLUTION, [TO_TOKEN, "const toToken = (key) => Buffer.from(key.sk).toString('base64url');"],
    ["  try {\n    const { sk } = JSON.parse(Buffer.from(token, 'base64url').toString('utf8'));\n" + CHECKED + "\n  } catch {\n    return null; // not base64url, not JSON, or not an object\n  }",
      "  const sk = Buffer.from(token, 'base64url').toString('utf8');\n  return sk.startsWith('SESSION#') ? sk : null;"])],
  ['style: DynamoDB\'s ValidationException caught and answered 400', 'PASS', () => edit(PAGES_SOLUTION, [CHECKED, '    return sk ?? null;'],
    ['  const { Items = [], LastEvaluatedKey } = await db.send(new QueryCommand({', '  let out;\n  try { out = await db.send(new QueryCommand({'],
    ['    ExclusiveStartKey: start,\n  }));', "    ExclusiveStartKey: start,\n  })); } catch (e) { if (e.name === 'ValidationException') return reply(400, { message: 'That page link is not valid.' }); throw e; }\n  const { Items = [], LastEvaluatedKey } = out;"])],
  ['mistake: the whole key from the token used as the start key', /Never take the user from the token/, () => edit(PAGES_SOLUTION,
    [TO_TOKEN, "const toToken = (key) => Buffer.from(JSON.stringify(key)).toString('base64url');"], ['    start = { userId, sk };', "    start = JSON.parse(Buffer.from(next, 'base64url').toString());"])],
  ['mistake: if (next), so an empty token gets the first page', /check next !== undefined, not if \(next\)/, () => swap(PAGES_SOLUTION, 'if (next !== undefined) {', 'if (next) {')],
  ['mistake: JSON.parse caught, but the sort key not checked', /PROGRESS# item crashed|sort key is a number crashed/, () => swap(PAGES_SOLUTION, CHECKED, '    return sk;')],
  ['mistake: a bad token gets the first page instead of a 400', /should get a 400/, () => swap(PAGES_SOLUTION, "if (!sk) return reply(400, { message: 'That page link is not valid. Start again from the first page.' });\n    start = { userId, sk };", 'if (sk) start = { userId, sk };')],
  ['mistake: the last page still has a token', /never end|last page, next should be null/, () => swap(PAGES_SOLUTION, 'next: LastEvaluatedKey ? toToken(LastEvaluatedKey) : null', "next: toToken(LastEvaluatedKey ?? { sk: 'SESSION#0' })")],
]);

// ---------------------------------------------------------------------------

const LEARNERS_QUERY = `  const { Items = [] } = await db.send(new QueryCommand({
    TableName: TABLE,
    IndexName: 'ByDeck',
    KeyConditionExpression: 'deckId = :d AND studiedAt >= :since',
    ExpressionAttributeValues: { ':d': deckId, ':since': since },
  }));`;

cases('deck-learners', [
  ['the answer passes', 'PASS', LEARNERS_SOLUTION],
  ['the starter does not', /No Query was sent yet.*TODO 2/, LEARNERS_STARTER],
  ['style: paginateQuery and a Set built in a loop, BETWEEN', 'PASS', () => edit(LEARNERS_SOLUTION, [LEARNERS_QUERY + `
  // How many people, not who: the page shows a number, never other people's IDs
  const learners = new Set(Items.map((item) => item.userId)).size;
  return reply(200, { deckId, since, learners, sessions: Items.length });`, `  const people = new Set();
  let sessions = 0;
  for await (const page of paginateQuery({ client: db }, { TableName: TABLE, IndexName: 'ByDeck', KeyConditionExpression: '#d = :d AND #t BETWEEN :from AND :to', ExpressionAttributeNames: { '#d': 'deckId', '#t': 'studiedAt' }, ExpressionAttributeValues: { ':d': deckId, ':from': since, ':to': '9999' } })) {
    for (const item of page.Items) people.add(item.userId);
    sessions += page.Count;
  }
  return reply(200, { since, deckId, sessions, learners: people.size });`])],
  ['mistake: a Scan of the table', /a Scan read all \d+ items/, () => edit(LEARNERS_SOLUTION,
    ['import { DynamoDBDocumentClient, QueryCommand, paginateQuery }', 'import { DynamoDBDocumentClient, QueryCommand, ScanCommand, paginateQuery }'],
    [LEARNERS_QUERY, "  const { Items = [] } = await db.send(new ScanCommand({ TableName: TABLE, FilterExpression: 'deckId = :d AND studiedAt >= :since', ExpressionAttributeValues: { ':d': deckId, ':since': since } }));"])],
  ['mistake: the whole deck read, the day filtered in JavaScript', /entries, but only \d+ are since/, () => edit(LEARNERS_SOLUTION,
    ["KeyConditionExpression: 'deckId = :d AND studiedAt >= :since',\n    ExpressionAttributeValues: { ':d': deckId, ':since': since },\n  }));", "KeyConditionExpression: 'deckId = :d',\n    ExpressionAttributeValues: { ':d': deckId },\n  })).then((out) => ({ Items: out.Items.filter((i) => i.studiedAt >= since) }));"])],
  ['mistake: sessions counted as learners', /count different people/, () => swap(LEARNERS_SOLUTION, 'new Set(Items.map((item) => item.userId)).size', 'Items.length')],
  ['mistake: the IDs sent to the browser', /never their IDs/, () => swap(LEARNERS_SOLUTION, 'learners, sessions: Items.length', 'learners, sessions: Items.length, who: Items.map((i) => i.userId)')],
  ['mistake: ConsistentRead on the index (DynamoDB refuses it)', 'NULL', () => swap(LEARNERS_SOLUTION, "    IndexName: 'ByDeck',\n", "    IndexName: 'ByDeck',\n    ConsistentRead: true,\n")],
  ['mistake: no check of since', /should get a 400/, () => swap(LEARNERS_SOLUTION, "  if (!DAY.test(since ?? '')) return reply(400, { message: 'since must be a day, like 2026-11-23' });\n", '')],
  ['mistake: a fixed deck', /Use the deckId from the path/, () => swap(LEARNERS_SOLUTION, "':d': deckId,", "':d': 'aws-basics',")],
]);

// ---------------------------------------------------------------------------

const PAGES_LOOP = `  const pages = paginateQuery({ client: db }, {
    TableName: TABLE,
    KeyConditionExpression: 'userId = :u AND begins_with(sk, :month)',
    ExpressionAttributeValues: { ':u': userId, ':month': \`SESSION#\${month}\` },
    ProjectionExpression: 'studiedAt, deckId, minutes',
  });
  for await (const page of pages) sessions.push(...page.Items);`;

cases('month-summary', [
  ['the answer passes', 'PASS', SUMMARY_SOLUTION],
  ['the starter does not', /No sessions were found/, SUMMARY_STARTER],
  ['style: an ExclusiveStartKey loop, reduce for the groups, localeCompare', 'PASS', () => edit(SUMMARY_SOLUTION, [PAGES_LOOP, `  let start;
  do {
    const out = await db.send(new QueryCommand({ TableName: TABLE, KeyConditionExpression: 'userId = :u AND begins_with(sk, :m)', ExpressionAttributeValues: { ':u': userId, ':m': 'SESSION#' + month }, ExclusiveStartKey: start }));
    sessions.push(...out.Items);
    start = out.LastEvaluatedKey;
  } while (start);`], ['const decks = Object.entries(Object.groupBy(sessions, (s) => s.deckId))\n    .map(([deckId, list]) => ({ deckId, sessions: list.length, minutes: list.reduce((sum, s) => sum + s.minutes, 0) }))\n    .sort((a, b) => b.minutes - a.minutes);', `const totals = sessions.reduce((acc, s) => {
    acc[s.deckId] ??= { deckId: s.deckId, sessions: 0, minutes: 0 };
    acc[s.deckId].sessions += 1;
    acc[s.deckId].minutes += s.minutes;
    return acc;
  }, {});
  const decks = Object.values(totals).sort((a, b) => (b.minutes - a.minutes) || a.deckId.localeCompare(b.deckId));`])],
  ['mistake: one Query, the first page only', /Read every page/, () => swap(SUMMARY_SOLUTION, PAGES_LOOP, `  const out = await db.send(new QueryCommand({ TableName: TABLE, KeyConditionExpression: 'userId = :u AND begins_with(sk, :month)', ExpressionAttributeValues: { ':u': userId, ':month': \`SESSION#\${month}\` } }));
  sessions.push(...out.Items);`)],
  ['mistake: every month read, then filtered in JavaScript', /other months too/, () => edit(SUMMARY_SOLUTION, ["':month': `SESSION#${month}`", "':month': 'SESSION#'"],
    ['for await (const page of pages) sessions.push(...page.Items);', 'for await (const page of pages) sessions.push(...page.Items.filter((s) => s.studiedAt.startsWith(month)));'])],
  ['mistake: a Scan', /A Scan read the whole table/, () => edit(SUMMARY_SOLUTION,
    ['import { DynamoDBDocumentClient, QueryCommand, paginateQuery }', 'import { DynamoDBDocumentClient, QueryCommand, ScanCommand, paginateQuery, paginateScan }'],
    [PAGES_LOOP, `  for await (const page of paginateScan({ client: db }, { TableName: TABLE, FilterExpression: 'userId = :u AND begins_with(sk, :m)', ExpressionAttributeValues: { ':u': userId, ':m': 'SESSION#' + month } })) sessions.push(...page.Items);`])],
  ['mistake: sessions counted as days', /count different days/, () => swap(SUMMARY_SOLUTION, 'new Set(sessions.map((s) => s.studiedAt.slice(0, 10))).size', 'sessions.length')],
  ['mistake: sort() without a comparator', /Right totals, wrong order/, () => swap(SUMMARY_SOLUTION, '.sort((a, b) => b.minutes - a.minutes)', '.sort()')],
  ['a browser without Object.groupBy: told to use reduce', /older than Object\.groupBy.*reduce/, () => swap(SUMMARY_SOLUTION, 'Object.entries(Object.groupBy(', 'Object.entries(({ entries: Object.entries }).groupBy(')],
  ['style: grouped with reduce, as the older-browser message says', 'PASS', () => swap(SUMMARY_SOLUTION, 'Object.groupBy(sessions, (s) => s.deckId)', 'sessions.reduce((groups, s) => { (groups[s.deckId] ||= []).push(s); return groups; }, {})')],
  ['mistake: smallest first', /Right totals, wrong order/, () => swap(SUMMARY_SOLUTION, '.sort((a, b) => b.minutes - a.minutes)', '.sort((a, b) => a.minutes - b.minutes)')],
  ['mistake: minutes as text (added up as strings)', /minutes should add up/, () => swap(SUMMARY_SOLUTION, 'const minutes = sessions.reduce((sum, s) => sum + s.minutes, 0);', "const minutes = sessions.reduce((sum, s) => sum + String(s.minutes), '');")],
  ['mistake: a fixed month', /Ben's October/, () => swap(SUMMARY_SOLUTION, "':month': `SESSION#${month}`", "':month': 'SESSION#2026-11'")],
]);

// ---------------------------------------------------------------------------

// The course loads this file in the browser, where there is no Buffer: nothing at the top
// level may need it (a first version did, and the whole JavaScript course site went blank)
describe('design-the-data: loads without Buffer', () => {
  it('imports and builds its probes in a page that has no Buffer', async () => {
    // Vitest itself needs Buffer while the test runs, so it stays, watched: any use from
    // the tutorial's own file while it loads is noted
    const saved = globalThis.Buffer;
    const uses = [];
    globalThis.Buffer = new Proxy(saved, {
      get(target, key, receiver) {
        if (/07-design-the-data\.js/.test(new Error().stack)) uses.push(String(key));
        return Reflect.get(target, key, receiver);
      },
    });
    let probe;
    try {
      probe = (await import('./07-design-the-data.js?no-buffer')).default.steps.find((s) => s.id === 'next-page').probe;
    } finally {
      globalThis.Buffer = saved;
    }
    expect(uses).toEqual([]);
    expect(probe).toBe(step('next-page').probe); // the same forged tokens as Node's Buffer makes
  });
});

describe('design-the-data: client-dynamodb\'s paginateQuery with the document client', () => {
  it('is refused as the real SDK refuses it (the document client is not a DynamoDBClient)', async () => {
    const code = edit(SUMMARY_SOLUTION,
      ["import { DynamoDBClient } from '@aws-sdk/client-dynamodb';", "import { DynamoDBClient, paginateQuery } from '@aws-sdk/client-dynamodb';"],
      ['import { DynamoDBDocumentClient, QueryCommand, paginateQuery }', 'import { DynamoDBDocumentClient, QueryCommand }']);
    const { verdict, result } = await press('month-summary', code);
    expect(verdict).toBeNull();
    expect(`${result.stderr}${JSON.stringify(result.invoke)}`).toContain('Invalid client, expected instance of DynamoDBClient');
  });
});

describe('design-the-data: each check is quick', () => {
  for (const [id, solution] of [['recent-sessions', LIST_SOLUTION], ['next-page', PAGES_SOLUTION], ['deck-learners', LEARNERS_SOLUTION], ['month-summary', SUMMARY_SOLUTION]]) {
    it(`${id} runs and checks in well under a second`, async () => {
      await press(id, solution); // warm up
      const runs = [];
      for (let n = 0; n < 3; n += 1) runs.push((await press(id, solution)).ms);
      const best = Math.min(...runs);
      console.log(`${id}: run + probe + check in ${best.toFixed(0)} ms`);
      expect(best).toBeLessThan(500);
    });
  }
});

// Every ```js block of a read step, run in the practice console in order, as a learner pressing each Run
describe('design-the-data: the lesson text runs', () => {
  const blocks = (body) => [...body.matchAll(/```js\n([\s\S]*?)```/g)].map((m) => m[1]);
  // The blocks that show a refusal, and the error they must show
  const REFUSED = [/Query condition missed key schema element: userId/, /Filter Expression can only contain non-primary key attributes: Primary key attribute: sk/,
    /Global secondary index ByDeck does not project \[minutes\]/, /Consistent reads are not supported on global secondary indexes/];
  for (const s of tutorial.steps.filter((x) => x.kind !== 'build' && x.runtime === 'node')) {
    it(`${s.id}: every console block runs`, async () => {
      await jsr.reset({ scenario: s.scenario });
      // In a try step the learner has run the file first: the console then has its exports (handler)
      if (s.kind === 'try') await jsr.run({ path: s.files[0].path, files: { [s.files[0].path]: s.solution }, invoke: s.files[0].invoke });
      for (const code of blocks(s.body)) {
        const out = await jsr.cell({ source: code, files: {} });
        if (out.error) {
          expect(REFUSED.some((re) => re.test(`${out.error.message}`)), `${s.id}: ${code}\n${out.stderr}`).toBe(true);
        }
      }
    });
  }

  it('next-page: the "try page 2 by hand" block works with the starter and with paging done', async () => {
    const s = step('next-page');
    const block = blocks(s.body).find((b) => b.includes('handler(ana)'));
    expect(block).toBeTruthy();
    const tryWith = async (code) => {
      await jsr.reset({ scenario: s.scenario });
      await jsr.run({ path: 'index.mjs', files: { 'index.mjs': code }, invoke: s.files[0].invoke });
      const shown = await jsr.cell({ source: block });
      expect(shown.error, shown.stderr).toBeNull();
      const out = await jsr.cell({ source: '[typeof first.next, second.sessions.length, second.sessions[0].studiedAt === JSON.parse((await handler(ana)).body).sessions[0].studiedAt]' });
      expect(out.error, out.stderr).toBeNull();
      return out.stdout;
    };
    expect(await tryWith(PAGES_STARTER)).toContain("'object', 10, true"); // next is null: the first ten again
    expect(await tryWith(PAGES_SOLUTION)).toContain("'string', 10, false"); // a token, and the page after it
  });

  it('the console answers match what the text says', async () => {
    const s = step('scan-trap');
    await jsr.reset({ scenario: s.scenario });
    const [scanBlock] = blocks(s.body);
    const out = await jsr.cell({ source: `${scanBlock}`, files: {} });
    expect(out.error).toBeNull();
    // Ten read, a LastEvaluatedKey to go on
    expect(out.stdout + JSON.stringify(out.transcript)).toMatch(/10/);
    const sorted = await jsr.cell({ source: '[40, 8, 100, 25].sort()', files: {} });
    expect(JSON.stringify(sorted.transcript)).toContain('100, 25, 40, 8');
  });
});

describe('design-the-data: the Build step', () => {
  const build = step('build').body;

  it('has a seed script that writes batches of at most 25 valid items', () => {
    const script = build.match(/```js\n([\s\S]*?)```/)[1];
    const dir = mkdtempSync(join(tmpdir(), 'js7-seed-'));
    writeFileSync(join(dir, 'seed.mjs'), script);
    const said = execFileSync(process.execPath, ['seed.mjs'], { cwd: dir, encoding: 'utf8' });
    const files = readdirSync(dir).filter((f) => /^seed-\d+\.json$/.test(f));
    expect(said).toBe(`52 items in ${files.length} files\n`);
    const items = files.flatMap((f) => {
      const batch = JSON.parse(readFileSync(join(dir, f), 'utf8')).StudyTracker;
      expect(batch.length).toBeLessThanOrEqual(25);
      return batch.map((w) => w.PutRequest.Item);
    });
    expect(items).toHaveLength(52);
    const keys = items.map((i) => `${i.userId.S}|${i.sk.S}`);
    expect(new Set(keys).size).toBe(52); // no two items share a key
    for (const i of items.filter((x) => x.sk.S.startsWith('SESSION#'))) {
      expect(i.sk.S).toBe(`SESSION#${i.studiedAt.S}`);
      expect(Number(i.minutes.N)).toBeGreaterThan(0);
    }
  });

  it('uses no trailing comments in shell blocks, and cleans up everything it creates', () => {
    const shell = [...build.matchAll(/```sh\n([\s\S]*?)```/g)].map((m) => m[1]).join('\n');
    expect(shell).not.toMatch(/\s#\s/); // zsh without interactive comments would run them
    for (const made of ['create-table --table-name StudyTracker', 'create-role --role-name study-history-api', 'create-function --function-name study-history-api', 'put-role-policy --role-name study-history-api']) {
      expect(shell).toContain(made);
    }
    for (const gone of ['delete-table --table-name StudyTracker', 'delete-role --role-name study-history-api', 'delete-function --function-name study-history-api',
      'delete-role-policy --role-name study-history-api --policy-name study-tracker-read', 'detach-role-policy --role-name study-history-api', 'delete-log-group --log-group-name /aws/lambda/study-history-api']) {
      expect(shell).toContain(gone);
    }
  });
});
