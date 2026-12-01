// Tutorial 7: design a DynamoDB table around the questions an app asks.
// One table (StudyTracker) holds each person's progress, settings and study
// sessions under composite sort keys (PROGRESS#…, SETTINGS, SESSION#<time>),
// with a global secondary index ByDeck (deckId + studiedAt, KEYS_ONLY) for the
// one question that crosses people. One Lambda function answers three routes
// with Query (never Scan), pages with an opaque token, and shapes the results
// with map, filter, reduce, sort and Object.groupBy.
//
// How the "try" steps are checked: by the end state (what the handler answered
// for Ana, for Ben, and for requests nobody would send by hand) and by what each
// read cost. Every DynamoDB call in the practice account records how many items
// it read (calls[n].read.scanned), so a Scan, or a Query that reads a whole
// partition to show ten items, is turned down on cost even when its output is right.
import { ANA, BEN } from './04-study-tracker';

// ---------------------------------------------------------------------------
// The practice table: the same data every time (a fixed pseudo-random sequence)
// ---------------------------------------------------------------------------

const TABLE = 'StudyTracker';
const INDEX = 'ByDeck';
const DECKS = ['aws-basics', 'exam-traps', 'iam-deep-dive', 'serverless'];
const OTHERS = [
  '7d3e1f52-0a9b-4c6e-8f21-5b4d9e2a7c13', '0e8b5a2c-71d4-4f3a-9c6e-2d1b8f7a4e90', 'a4c9e7b1-3f2d-4e58-b06a-9d7c1e3f5a28',
  '5f1d8c3a-e92b-47a0-8d64-1c7b3a9e2f55', 'c2a7f4e9-1b8d-4c3f-a5e0-6d9b2c8e1f47', '91e3b6d8-4a2c-4f7e-b1d9-8c5a3e7f0b62',
];

let seed = 20261130;
const rand = () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
};
const pick = (list) => list[Math.floor(rand() * list.length)];
const pad = (n) => String(n).padStart(2, '0');

const MONTH_DAYS = { 9: 30, 10: 31, 11: 28 }; // November: up to the 28th
const sessionsFor = (userId, perMonth, decks) => {
  const out = [];
  const used = new Set();
  for (const [month, count] of Object.entries(perMonth)) {
    for (let n = 0; n < count; n += 1) {
      let at;
      do {
        at = `2026-${pad(month)}-${pad(1 + Math.floor(rand() * MONTH_DAYS[month]))}T${pad(6 + Math.floor(rand() * 17))}:${pad(Math.floor(rand() * 60))}:${pad(Math.floor(rand() * 60))}.000Z`;
      } while (used.has(at));
      used.add(at);
      const minutes = 5 + Math.floor(rand() * 41);
      const cards = minutes + Math.floor(rand() * minutes);
      out.push({ userId, sk: `SESSION#${at}`, studiedAt: at, deckId: pick(decks), minutes, cards, known: Math.floor(cards * (0.4 + rand() * 0.5)) });
    }
  }
  return out;
};

const progress = (userId, deckId, index, updatedAt) => ({ userId, sk: `PROGRESS#${deckId}`, deckId, index, known: [], unknown: [], updatedAt });

const ANA_SESSIONS = sessionsFor(ANA, { 9: 18, 10: 22, 11: 24 }, ['aws-basics', 'aws-basics', 'exam-traps', 'iam-deep-dive', 'serverless']);
const BEN_SESSIONS = sessionsFor(BEN, { 9: 6, 10: 9, 11: 12 }, ['aws-basics', 'exam-traps', 'serverless']);
const OTHER_SESSIONS = OTHERS.flatMap((id, n) => sessionsFor(id, { 10: 2 + n, 11: 3 + n }, DECKS));

export const ITEMS = [
  progress(ANA, 'aws-basics', 3, '2026-11-28T19:40:02.000Z'),
  progress(ANA, 'exam-traps', 7, '2026-11-27T07:12:45.000Z'),
  { userId: ANA, sk: 'SETTINGS', dailyGoal: 20, reminders: true },
  ...ANA_SESSIONS,
  progress(BEN, 'aws-basics', 12, '2026-11-26T21:13:05.000Z'),
  { userId: BEN, sk: 'SETTINGS', dailyGoal: 15, reminders: false },
  ...BEN_SESSIONS,
  ...OTHER_SESSIONS,
];

const tableWith = (items) => ({
  [TABLE]: {
    key: ['userId', 'sk'],
    types: { userId: 'S', sk: 'S' },
    indexes: { [INDEX]: { key: ['deckId', 'studiedAt'], projection: 'KEYS_ONLY' } },
    items,
  },
});

const SCENARIO = { env: { TABLE_NAME: TABLE }, aws: { dynamodb: tableWith(ITEMS) } };

// Ana pastes whole chapters into her notes: in November, about 50 KB a session,
// so her month is more than one 1 MB page
const NOTE = 'Notes: '.padEnd(50000, 'IAM policies, S3 storage classes, Lambda limits. ');
const NOTES_SCENARIO = {
  env: { TABLE_NAME: TABLE },
  aws: { dynamodb: tableWith(ITEMS.map((i) => (i.userId === ANA && i.sk.startsWith('SESSION#2026-11') ? { ...i, notes: NOTE } : i))) },
};

// What the right answers are, worked out from the same data
const sessionsOf = (userId) => ITEMS.filter((i) => i.userId === userId && i.sk.startsWith('SESSION#'));
const newestFirst = (list) => [...list].sort((a, b) => (a.studiedAt < b.studiedAt ? 1 : -1));
export const expectedSummary = (userId, month) => {
  const list = sessionsOf(userId).filter((s) => s.studiedAt.startsWith(month));
  const decks = {};
  for (const s of list) {
    decks[s.deckId] = decks[s.deckId] || { deckId: s.deckId, sessions: 0, minutes: 0 };
    decks[s.deckId].sessions += 1;
    decks[s.deckId].minutes += s.minutes;
  }
  return {
    month,
    sessions: list.length,
    minutes: list.reduce((n, s) => n + s.minutes, 0),
    days: new Set(list.map((s) => s.studiedAt.slice(0, 10))).size,
    decks: Object.values(decks).sort((a, b) => b.minutes - a.minutes || (a.deckId < b.deckId ? -1 : 1)),
  };
};
export const expectedLearners = (deckId, since) => {
  const list = ITEMS.filter((i) => i.deckId === deckId && i.studiedAt && i.studiedAt >= since);
  return { deckId, since, learners: new Set(list.map((i) => i.userId)).size, sessions: list.length };
};

// ---------------------------------------------------------------------------
// The Lambda function, built up over three steps
// ---------------------------------------------------------------------------

const HEAD = `// index.mjs: the study tracker's history. One Lambda function, three questions:
//   GET /sessions                   my sessions, newest first, 10 at a time
//   GET /decks/{deckId}/learners    how many people studied a deck since a day
//   GET /summary?month=2026-11      my month in numbers
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, QueryCommand, paginateQuery } from '@aws-sdk/lib-dynamodb';

const db = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const TABLE = process.env.TABLE_NAME;
const PAGE_SIZE = 10;

const reply = (statusCode, body) => ({
  statusCode,
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
});

export const handler = async (event) => {
  // As in Tutorial 4: the user is whoever the verified token says
  const userId = event.requestContext?.authorizer?.jwt?.claims?.sub;
  if (!userId) return reply(401, { message: 'Sign in first' });
  const query = event.queryStringParameters ?? {};

  switch (event.routeKey) {
    case 'GET /sessions':
      return listSessions(userId, query.next);
    case 'GET /decks/{deckId}/learners':
      return deckLearners(event.pathParameters?.deckId, query.since);
    case 'GET /summary':
      return monthSummary(userId, query.month);
    default:
      return reply(404, { message: \`No route \${event.routeKey}\` });
  }
};

// What the page shows of a session: no keys, no notes
const toSession = ({ studiedAt, deckId, minutes, cards }) => ({ studiedAt, deckId, minutes, cards });
`;

const NOT_YET = (what) => `  return reply(501, { message: 'Not built yet: ${what}' });`;

const LIST_FIRST = `
async function listSessions(userId) {
  const { Items = [] } = await db.send(new QueryCommand({
    TableName: TABLE,
    KeyConditionExpression: 'userId = :u AND begins_with(sk, :session)',
    ExpressionAttributeValues: { ':u': userId, ':session': 'SESSION#' },
    ScanIndexForward: false, // newest first
    Limit: PAGE_SIZE,
  }));
  return reply(200, { sessions: Items.map(toSession) });
}`;

const LIST_STARTER_FN = `
async function listSessions(userId) {
  // TODO: Query this user's partition for the items whose sort key begins
  //       with 'SESSION#' (and not PROGRESS# or SETTINGS), newest first,
  //       PAGE_SIZE of them. Reply 200 { sessions: Items.map(toSession) }.
  return reply(200, { sessions: [] });
}`;

const TOKEN_FNS = `
// The page token: where the next page starts, as text that is safe in an address.
// It holds only the sort key. The user always comes from the sign-in token.
const toToken = (key) => Buffer.from(JSON.stringify({ sk: key.sk })).toString('base64url');

// A token back from the browser, checked: its sort key, or null when it isn't one of ours
function fromToken(token) {
  try {
    const { sk } = JSON.parse(Buffer.from(token, 'base64url').toString('utf8'));
    return typeof sk === 'string' && sk.startsWith('SESSION#') ? sk : null;
  } catch {
    return null; // not base64url, not JSON, or not an object
  }
}

async function listSessions(userId, next) {
  let start;
  if (next !== undefined) {
    const sk = fromToken(next);
    if (!sk) return reply(400, { message: 'That page link is not valid. Start again from the first page.' });
    start = { userId, sk };
  }
  const { Items = [], LastEvaluatedKey } = await db.send(new QueryCommand({
    TableName: TABLE,
    KeyConditionExpression: 'userId = :u AND begins_with(sk, :session)',
    ExpressionAttributeValues: { ':u': userId, ':session': 'SESSION#' },
    ScanIndexForward: false,
    Limit: PAGE_SIZE,
    ExclusiveStartKey: start,
  }));
  return reply(200, { sessions: Items.map(toSession), next: LastEvaluatedKey ? toToken(LastEvaluatedKey) : null });
}`;

const TOKEN_STARTER_FNS = `
// The page token: where the next page starts, as text that is safe in an address.
function toToken(key) {
  // TODO 1: turn the key into text the browser can send back in ?next=...
  //         JSON.stringify, then Buffer.from(text).toString('base64url').
  //         (Does the token need the userId? Where does the user come from?)
}

// A token back from the browser: return its sort key, or null when it isn't one of ours
function fromToken(token) {
  // TODO 2: the reverse, inside try / catch: Buffer.from(token, 'base64url'),
  //         .toString('utf8'), JSON.parse. Return null for anything that isn't
  //         an object with a string sk that starts with 'SESSION#'.
  return null;
}

async function listSessions(userId, next) {
  // TODO 3: when there is a next token, check it with fromToken (bad: reply 400),
  //         and start the Query after that key: ExclusiveStartKey: { userId, sk }.
  const { Items = [], LastEvaluatedKey } = await db.send(new QueryCommand({
    TableName: TABLE,
    KeyConditionExpression: 'userId = :u AND begins_with(sk, :session)',
    ExpressionAttributeValues: { ':u': userId, ':session': 'SESSION#' },
    ScanIndexForward: false,
    Limit: PAGE_SIZE,
  }));
  // TODO 4: next: a token for LastEvaluatedKey when there is one, else null
  return reply(200, { sessions: Items.map(toSession), next: null });
}`;

const LEARNERS_FN = `
const DECK_ID = /^[a-z0-9-]{1,64}$/;
const DAY = /^\\d{4}-\\d{2}-\\d{2}$/;

async function deckLearners(deckId, since) {
  if (!DECK_ID.test(deckId ?? '')) return reply(400, { message: 'Unknown deck' });
  if (!DAY.test(since ?? '')) return reply(400, { message: 'since must be a day, like 2026-11-23' });

  const { Items = [] } = await db.send(new QueryCommand({
    TableName: TABLE,
    IndexName: 'ByDeck',
    KeyConditionExpression: 'deckId = :d AND studiedAt >= :since',
    ExpressionAttributeValues: { ':d': deckId, ':since': since },
  }));
  // How many people, not who: the page shows a number, never other people's IDs
  const learners = new Set(Items.map((item) => item.userId)).size;
  return reply(200, { deckId, since, learners, sessions: Items.length });
}`;

const LEARNERS_STARTER_FN = `
const DECK_ID = /^[a-z0-9-]{1,64}$/;
const DAY = /^\\d{4}-\\d{2}-\\d{2}$/;

async function deckLearners(deckId, since) {
  if (!DECK_ID.test(deckId ?? '')) return reply(400, { message: 'Unknown deck' });
  // TODO 1: since must look like 2026-11-23 (DAY.test): otherwise reply 400.

  // TODO 2: Query the ByDeck index (IndexName) for this deck's sessions
  //         since that day: KeyConditionExpression 'deckId = :d AND studiedAt >= :since'.
  // TODO 3: reply 200 { deckId, since, learners, sessions }: learners is how many
  //         different people (a Set of userId), sessions how many sessions.
  return reply(200, { deckId, since, learners: 0, sessions: 0 });
}`;

const SUMMARY_FN = `
const MONTH = /^\\d{4}-(0[1-9]|1[0-2])$/;

async function monthSummary(userId, month) {
  if (!MONTH.test(month ?? '')) return reply(400, { message: 'month must look like 2026-11' });

  // Every page of the month: paginateQuery asks again while there is a LastEvaluatedKey
  const sessions = [];
  const pages = paginateQuery({ client: db }, {
    TableName: TABLE,
    KeyConditionExpression: 'userId = :u AND begins_with(sk, :month)',
    ExpressionAttributeValues: { ':u': userId, ':month': \`SESSION#\${month}\` },
    ProjectionExpression: 'studiedAt, deckId, minutes',
  });
  for await (const page of pages) sessions.push(...page.Items);

  const minutes = sessions.reduce((sum, s) => sum + s.minutes, 0);
  const days = new Set(sessions.map((s) => s.studiedAt.slice(0, 10))).size;
  const decks = Object.entries(Object.groupBy(sessions, (s) => s.deckId))
    .map(([deckId, list]) => ({ deckId, sessions: list.length, minutes: list.reduce((sum, s) => sum + s.minutes, 0) }))
    .sort((a, b) => b.minutes - a.minutes);
  return reply(200, { month, sessions: sessions.length, minutes, days, decks });
}`;

const SUMMARY_STARTER_FN = `
const MONTH = /^\\d{4}-(0[1-9]|1[0-2])$/;

async function monthSummary(userId, month) {
  if (!MONTH.test(month ?? '')) return reply(400, { message: 'month must look like 2026-11' });

  // TODO 1: every session of that month, from every page. The sort key of a
  //         session starts with \`SESSION#\${month}\`, so begins_with finds them,
  //         and paginateQuery({ client: db }, { ...the Query's input }) gives you
  //         each page in a for await loop: sessions.push(...page.Items)
  const sessions = [];

  // TODO 2: shape the answer:
  //   minutes  all minutes added up (reduce)
  //   days     how many different days (a Set of studiedAt.slice(0, 10))
  //   decks    one { deckId, sessions, minutes } per deck (Object.groupBy, then map),
  //            the deck with the most minutes first (sort with a comparator)
  return reply(200, { month, sessions: sessions.length, minutes: 0, days: 0, decks: [] });
}`;

const file = (...parts) => `${parts.join('\n')}\n`;

export const LIST_STARTER = file(HEAD, LIST_STARTER_FN, `\nasync function deckLearners() {\n${NOT_YET('a later step')}\n}`, `\nasync function monthSummary() {\n${NOT_YET('a later step')}\n}`);
export const LIST_SOLUTION = file(HEAD, LIST_FIRST, `\nasync function deckLearners() {\n${NOT_YET('a later step')}\n}`, `\nasync function monthSummary() {\n${NOT_YET('a later step')}\n}`);
export const PAGES_STARTER = file(HEAD, TOKEN_STARTER_FNS, `\nasync function deckLearners() {\n${NOT_YET('a later step')}\n}`, `\nasync function monthSummary() {\n${NOT_YET('a later step')}\n}`);
export const PAGES_SOLUTION = file(HEAD, TOKEN_FNS, `\nasync function deckLearners() {\n${NOT_YET('a later step')}\n}`, `\nasync function monthSummary() {\n${NOT_YET('a later step')}\n}`);
export const LEARNERS_STARTER = file(HEAD, TOKEN_FNS, LEARNERS_STARTER_FN, `\nasync function monthSummary() {\n${NOT_YET('the next step')}\n}`);
export const LEARNERS_SOLUTION = file(HEAD, TOKEN_FNS, LEARNERS_FN, `\nasync function monthSummary() {\n${NOT_YET('the next step')}\n}`);
export const SUMMARY_STARTER = file(HEAD, TOKEN_FNS, LEARNERS_FN, SUMMARY_STARTER_FN);
export const SUMMARY_SOLUTION = file(HEAD, TOKEN_FNS, LEARNERS_FN, SUMMARY_FN);

// ---------------------------------------------------------------------------
// Sample events ("Test with the sample event") and probes
// ---------------------------------------------------------------------------

const event = ({ routeKey, path, query, pathParameters, sub = ANA }) => {
  const e = {
    version: '2.0',
    routeKey,
    rawPath: path,
    rawQueryString: query ? new URLSearchParams(query).toString() : '',
    headers: { authorization: 'Bearer eyJraWQiOi...', host: 'abc123.execute-api.us-east-1.amazonaws.com' },
    requestContext: {
      accountId: '111122223333', apiId: 'abc123', domainName: 'abc123.execute-api.us-east-1.amazonaws.com', domainPrefix: 'abc123',
      http: { method: 'GET', path, protocol: 'HTTP/1.1', sourceIp: '203.0.113.20', userAgent: 'Mozilla/5.0' },
      requestId: 'JKJaXmPLvHcESHA=', routeKey, stage: '$default', timeEpoch: 1796036400000,
      authorizer: { jwt: { claims: { sub, token_use: 'access', scope: 'aws.cognito.signin.user.admin' }, scopes: null } },
    },
    isBase64Encoded: false,
  };
  if (query) e.queryStringParameters = query;
  if (pathParameters) e.pathParameters = pathParameters;
  return e;
};

const SESSIONS_EVENT = event({ routeKey: 'GET /sessions', path: '/sessions' });
const LEARNERS_EVENT = event({ routeKey: 'GET /decks/{deckId}/learners', path: '/decks/aws-basics/learners', pathParameters: { deckId: 'aws-basics' }, query: { since: '2026-11-09' } });
const SUMMARY_EVENT = event({ routeKey: 'GET /summary', path: '/summary', query: { month: '2026-11' } });

// Calls the handler as API Gateway would, and notes what each DynamoDB call read
const PROBE_HELPERS = `const ana = { sub: '${ANA}', token_use: 'access' };
const ben = { sub: '${BEN}', token_use: 'access' };
const call = async (opts, claims = ana) => {
  const before = practice.state.calls.length;
  let res;
  try {
    res = await mod.handler(practice.apiEvent({ method: 'GET', ...opts, claims }), practice.context());
  } catch (e) {
    return { status: 'crash', error: e.name + ': ' + e.message, calls: [] };
  }
  const calls = practice.state.calls.slice(before).map((c) => ({ command: c.command, index: c.input.IndexName || null, scanned: c.read ? c.read.scanned : null, count: c.read ? c.read.count : null, consistent: c.input.ConsistentRead === true }));
  let body = null;
  try { body = JSON.parse(res.body); } catch { /* not JSON */ }
  return { status: res && res.statusCode, body, calls };
};
const sessions = (query, claims) => call({ path: '/sessions', routeKey: 'GET /sessions', query }, claims);`;

const LIST_PROBE = `${PROBE_HELPERS}
return { ana: await sessions(), ben: await sessions(undefined, ben), nobody: await call({ path: '/sessions', routeKey: 'GET /sessions' }, null) };`;

// base64url without Buffer: this runs when the course loads in the browser, which has no Buffer
// (the JSON here is plain ASCII, so btoa can take it as it is)
const token = (obj) => btoa(JSON.stringify(obj)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

const PAGES_PROBE = `${PROBE_HELPERS}
const pages = [];
let next;
for (let n = 0; n < 12; n += 1) {
  const page = await sessions(next === undefined ? undefined : { next });
  pages.push({ status: page.status, at: (page.body && page.body.sessions || []).map((s) => s.studiedAt), next: page.body ? page.body.next : undefined, error: page.error, calls: page.calls });
  next = page.body && page.body.next;
  if (page.status !== 200 || typeof next !== 'string' || !next) break;
}
const tampered = {
  ben: await sessions({ next: '${token({ userId: BEN, sk: newestFirst(sessionsOf(BEN))[4].sk })}' }),
  benOnly: await sessions({ next: '${token({ sk: newestFirst(sessionsOf(BEN))[4].sk })}' }),
  progress: await sessions({ next: '${token({ userId: ANA, sk: 'PROGRESS#aws-basics' })}' }),
  garbage: await sessions({ next: '%%not-a-token' }),
  notObject: await sessions({ next: '${token(null)}' }),
  numberKey: await sessions({ next: '${token({ userId: ANA, sk: 5 })}' }),
  empty: await sessions({ next: '' }),
};
const brief = (r) => ({ status: r.status, error: r.error, at: (r.body && r.body.sessions || []).map((s) => s.studiedAt), body: r.status === 200 ? null : r.body });
return { pages, tampered: Object.fromEntries(Object.entries(tampered).map(([k, r]) => [k, brief(r)])) };`;

const LEARNERS_PROBE = `${PROBE_HELPERS}
const learners = (deckId, query, claims) => call({ path: '/decks/' + deckId + '/learners', routeKey: 'GET /decks/{deckId}/learners', pathParameters: { deckId }, query }, claims);
return {
  basics: await learners('aws-basics', { since: '2026-11-09' }),
  serverless: await learners('serverless', { since: '2026-11-01' }, ben),
  traps: await learners('exam-traps', { since: '2026-10-15' }),
  noSince: await learners('aws-basics', undefined),
  badSince: await learners('aws-basics', { since: 'last week' }),
};`;

const SUMMARY_PROBE = `${PROBE_HELPERS}
const summary = (month, claims) => call({ path: '/summary', routeKey: 'GET /summary', query: month === undefined ? undefined : { month } }, claims);
return {
  november: await summary('2026-11'),
  october: await summary('2026-10', ben),
  empty: await summary('2026-08'),
  bad: await summary('November'),
  missing: await summary(undefined),
};`;

// ---------------------------------------------------------------------------
// Checks
// ---------------------------------------------------------------------------

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const readMany = (calls) => calls.reduce((n, c) => n + (c.scanned || 0), 0);
const usedScan = (...results) => results.some((r) => (r?.calls || []).some((c) => c.command === 'ScanCommand'));
const crashed = (r) => r?.status === 'crash' || r?.status === 500;

const ANA_NEWEST = newestFirst(sessionsOf(ANA));
const BEN_NEWEST = newestFirst(sessionsOf(BEN));

const checkList = ({ invoke, probe, probeError }) => {
  if (!invoke || invoke.error || probeError || !probe) return null;
  const { ana, ben } = probe;
  if (crashed(ana)) return `The function failed for Ana: ${ana.error || 'status 500'}. Press Test with the sample event to see the error and its line.`;
  if (ana.status === 501) return 'GET /sessions still answers "Not built yet". Finish listSessions.';
  if (ana.body?.sessions !== undefined && !Array.isArray(ana.body.sessions)) return 'The reply\'s sessions isn\'t a list. Reply 200 { sessions: Items.map(toSession) }, an array with one object per session.';
  const got = (ana.body?.sessions || []).map((s) => s.studiedAt);
  if (!got.length) {
    // A Query that found items, but a reply without them: a missing await, or another name than sessions
    if (ana.calls.some((c) => c.command === 'QueryCommand' && c.count !== 0)) return 'A Query was sent, but the reply has no sessions in it. Wait for the answer (await db.send(...)), and reply 200 { sessions: Items.map(toSession) }.';
    return 'No sessions came back for Ana. Query her partition: KeyConditionExpression \'userId = :u AND begins_with(sk, :session)\'.';
  }
  if (usedScan(ana, ben)) return `Right idea, wrong price: a Scan read all ${ITEMS.length} items in the table to find Ana's. Use a QueryCommand on her partition.`;
  if (got.some((at) => at === undefined)) return 'Some of those items aren\'t sessions: PROGRESS# and SETTINGS items sit in the same partition. Add begins_with(sk, :session) with \':session\': \'SESSION#\' to the key condition.';
  if (same(got, ANA_NEWEST.slice(-got.length).map((s) => s.studiedAt).reverse()) || got[0] < got[got.length - 1]) return 'Those are Ana\'s oldest sessions first. Ask for the newest first: ScanIndexForward: false reads the partition backwards.';
  if (got.length < 10 && ana.calls.some((c) => c.scanned === 10 && c.count < 10)) return `DynamoDB read ten items, but a FilterExpression threw ${10 - got.length} away after Limit, so ${got.length} came back. Limit counts items read, before the filter: put the condition in the key instead, begins_with(sk, :session).`;
  if (got.length !== 10) return `${got.length} sessions came back. Show ten at a time: Limit: PAGE_SIZE in the Query.`;
  if (!same(got, ANA_NEWEST.slice(0, 10).map((s) => s.studiedAt))) return 'Ten sessions, but not Ana\'s ten newest. Query her partition newest first, with ScanIndexForward: false and Limit: PAGE_SIZE.';
  const scanned = readMany(ana.calls);
  if (scanned > 10) return `The right ten, but DynamoDB read ${scanned} items to find them, and you pay for every one. Put Limit: PAGE_SIZE in the Query, so it stops after ten, instead of cutting the list in JavaScript.`;
  const s = ana.body.sessions[0];
  if ('userId' in s || 'sk' in s) return 'Right sessions! Now send only what the page shows: map each item through toSession, which leaves out the keys.';
  if (s.deckId !== ANA_NEWEST[0].deckId || s.minutes !== ANA_NEWEST[0].minutes || s.cards !== ANA_NEWEST[0].cards) return 'Each session needs its studiedAt, deckId, minutes and cards: map the items through toSession.';
  if (!same((ben.body?.sessions || []).map((x) => x.studiedAt), BEN_NEWEST.slice(0, 10).map((x) => x.studiedAt))) return 'Signed in as Ben, the list should show Ben\'s ten newest sessions: the partition comes from the token\'s userId.';
  if (probe.nobody.status !== 401) return 'Keep the 401 for a request with nobody signed in.';
  return true;
};

const checkPages = ({ invoke, probe, probeError }) => {
  if (!invoke || invoke.error || probeError || !probe) return null;
  const { pages, tampered } = probe;
  const first = pages[0];
  if (!first || first.status === 'crash') return `The first page failed: ${first?.error || 'no answer'}. Press Test with the sample event to see the error and its line.`;
  if (first.status !== 200) return `The first page answered ${first.status}. Without a next token, listSessions should run the Query from the start.`;
  if (first.next === null || first.next === undefined) return 'The first page has no next token, but Ana has more sessions: when the answer has a LastEvaluatedKey, reply next: toToken(LastEvaluatedKey) (TODO 1 and 4).';
  if (typeof first.next !== 'string') return 'next is an object. The browser sends it back in an address (?next=...), so make it text: toToken should return Buffer.from(JSON.stringify(...)).toString(\'base64url\').';
  if (/[{}"]/.test(first.next)) return 'The token is the key as raw JSON. It works, but the browser can read and edit it at a glance, and braces and quotes need escaping in an address. Encode it: Buffer.from(JSON.stringify(...)).toString(\'base64url\').';
  if (/[+/=]/.test(first.next)) return 'The token has +, / or = in it, which change meaning in an address (a + turns into a space). Use base64url, the address-safe form: .toString(\'base64url\').';
  if (first.next.length > 300) return 'That token is very long. Put only what the next Query needs in it: the sort key.';
  const second = pages[1];
  if (second?.status !== 200) {
    return second?.status === 'crash' || second?.status === 500
      ? `Sending the token back crashed the function: ${second.error || 'status 500'}. Turn it back into a key with fromToken, and pass ExclusiveStartKey: { userId, sk } (TODO 2 and 3).`
      : `Sending the first page's token back got a ${second?.status}. fromToken should accept your own tokens: decode them the same way toToken encodes.`;
  }
  if (same(second.at, first.at)) return 'The second page is the same as the first: pass ExclusiveStartKey: { userId, sk } so the Query starts after where the last page stopped (TODO 3).';
  const all = pages.flatMap((p) => p.at);
  const want = ANA_NEWEST.map((s) => s.studiedAt);
  if (pages.length >= 12 && pages[pages.length - 1].next) return 'The pages never end: on the last page there\'s no LastEvaluatedKey, so next should be null.';
  if (!same(all, want)) return `Following the tokens gave ${all.length} sessions, in ${pages.length} pages; Ana has ${want.length}. Every page should continue right after the one before, newest first: ExclusiveStartKey: { userId, sk } with the sk from the token.`;
  if (pages[pages.length - 1].next !== null) return 'On the last page, next should be null, so the page knows to hide its "More" button.';
  const benAt = BEN_NEWEST.map((s) => s.studiedAt);
  for (const [name, r] of Object.entries(tampered)) {
    if (r.at.some((at) => benAt.includes(at))) return 'A token edited to hold Ben\'s userId showed Ana Ben\'s sessions! Never take the user from the token: the partition is always the userId from the sign-in claims.';
    if (r.status === 'crash' || r.status === 500) {
      const what = { ben: 'with Ben\'s userId in it', benOnly: 'pointing at one of Ben\'s sessions', progress: 'pointing at a PROGRESS# item', garbage: 'that isn\'t base64url at all', notObject: 'that holds null instead of an object', numberKey: 'whose sort key is a number', empty: 'that is empty' }[name];
      if (name === 'ben') return `A token ${what} crashed the function (${r.error || 'status 500'}): DynamoDB refuses a start key from another drawer. Never take the user from the token: build the start key from the sign-in userId, ExclusiveStartKey: { userId, sk }, with only the sk from the token.`;
      return `A token ${what} crashed the function (${r.error || 'status 500'}). Anything the browser sends can be edited: in fromToken, catch what JSON.parse throws and return null unless sk is a string that starts with 'SESSION#'. Then reply 400.`;
    }
    if (r.status !== 400 && r.status !== 200) return `A token that was tampered with got a ${r.status}. Answer 400 with a message.`;
  }
  if (tampered.empty.status === 200 && ['progress', 'garbage', 'notObject', 'numberKey'].every((n) => tampered[n].status === 400)) return 'An empty token (?next=) got the first page. An empty next is still a token the browser sent: check next !== undefined, not if (next), so it reaches fromToken and gets the 400.';
  for (const name of ['progress', 'garbage', 'notObject', 'numberKey', 'empty']) {
    if (tampered[name].status !== 400) return `A token that isn't one of yours (${{ progress: 'one pointing at a PROGRESS# item', garbage: '"%%not-a-token"', notObject: 'one that holds null', numberKey: 'one whose sort key is a number', empty: 'an empty one' }[name]}) should get a 400 that says the page link is not valid.`;
  }
  return true;
};

const checkLearners = ({ invoke, probe, probeError }) => {
  if (!invoke || invoke.error || probeError || !probe) return null;
  const { basics, serverless, traps } = probe;
  if (crashed(basics)) return `The function failed: ${basics.error || 'status 500'}. Press Test with the sample event to see the error and its line.`;
  if (basics.status === 501) return 'This route still answers "Not built yet". Finish deckLearners.';
  if (basics.status !== 200) return `The sample request got a ${basics.status}. A deck and a since like 2026-11-23 are fine: reply 200.`;
  if (usedScan(basics, serverless, traps)) return `The right question, the wrong read: a Scan read all ${ITEMS.length} items of the table, everyone's. Query the ByDeck index instead: IndexName: 'ByDeck', KeyConditionExpression 'deckId = :d AND studiedAt >= :since'.`;
  if (!basics.calls.length) return 'No Query was sent yet. Ask the ByDeck index for this deck\'s sessions since that day (TODO 2).';
  if (!basics.calls.some((c) => c.index === 'ByDeck')) return 'Ask the ByDeck index: add IndexName: \'ByDeck\' to the Query. On the table, deckId isn\'t a key, so DynamoDB can\'t find sessions by it.';
  const want = expectedLearners('aws-basics', '2026-11-09');
  const b = basics.body || {};
  if ([ANA, BEN, ...OTHERS].some((id) => JSON.stringify(b).includes(id))) return 'The answer lists who studied the deck. The page only needs how many: send the number of different people, never their IDs.';
  const scanned = readMany(basics.calls);
  if (scanned > want.sessions) return `The numbers come from ${scanned} index entries, but only ${want.sessions} are since 2026-11-09. Put the day in the key condition, studiedAt >= :since, so DynamoDB reads only those.`;
  if (b.sessions !== want.sessions) return `sessions should be ${want.sessions} for aws-basics since 2026-11-09: it was ${b.sessions}. Reply the number of items the Query returned, Items.length.`;
  if (b.learners === want.sessions && want.learners !== want.sessions) return `learners is the number of sessions (${want.sessions}). Some people studied more than once: count different people, new Set(Items.map((item) => item.userId)).size.`;
  if (b.learners !== want.learners) return `learners should be ${want.learners} different people: it was ${b.learners}. new Set(Items.map((item) => item.userId)).size.`;
  if (b.deckId !== 'aws-basics' || b.since !== '2026-11-09') return 'Send deckId and since back too, so the page can show what the numbers are about.';
  for (const [r, deckId, since] of [[serverless, 'serverless', '2026-11-01'], [traps, 'exam-traps', '2026-10-15']]) {
    const w = expectedLearners(deckId, since);
    if (r.status !== 200 || r.body?.learners !== w.learners || r.body?.sessions !== w.sessions) return `For ${deckId} since ${since} the answer should be ${w.learners} learners and ${w.sessions} sessions: it was ${JSON.stringify(r.body)}. Use the deckId from the path and since from the query string, not fixed values.`;
  }
  if (probe.noSince.status !== 400 || probe.badSince.status !== 400) return 'A request without since, or with since=last week, should get a 400 (TODO 1): DAY.test(since ?? \'\').';
  return true;
};

const checkSummary = ({ invoke, probe, probeError }) => {
  // Lambda's Node.js 24 has Object.groupBy; a browser older than it doesn't (the practice runs in the browser)
  if (/groupBy is not a function/.test(`${invoke?.error?.message ?? ''} ${probe?.november?.error ?? ''}`)) return 'Your browser is older than Object.groupBy (Lambda\'s Node.js 24 has it, so your code is right for Lambda). To pass here, group with reduce instead: sessions.reduce((groups, s) => { (groups[s.deckId] ||= []).push(s); return groups; }, {}).';
  if (!invoke || invoke.error || probeError || !probe) return null;
  const { november, october } = probe;
  if (crashed(november)) return `The function failed: ${november.error || 'status 500'}. Press Test with the sample event to see the error and its line.`;
  if (november.status !== 200) return `GET /summary?month=2026-11 got a ${november.status}: reply 200 with the summary.`;
  const want = expectedSummary(ANA, '2026-11');
  const got = november.body || {};
  if (!got.sessions) return 'No sessions were found for November. Query Ana\'s partition with begins_with(sk, :month), \':month\': `SESSION#${month}` (TODO 1).';
  if (usedScan(november, october)) return `A Scan read the whole table (${ITEMS.length} items, everyone's) for one person's month. Query the partition instead.`;
  if (november.calls.length === 1 && got.sessions < want.sessions) return `${got.sessions} sessions, but Ana had ${want.sessions} in November. Her notes make the month bigger than 1 MB, so the first answer stops early and has a LastEvaluatedKey. Read every page: for await (const page of paginateQuery({ client: db }, { ... })).`;
  const scanned = readMany(november.calls);
  if (scanned > want.sessions) return `The Query read ${scanned} items for a month of ${want.sessions} sessions: other months too. Put the month in the key condition, begins_with(sk, :month) with \`SESSION#\${month}\`, not in a filter or in JavaScript.`;
  if (got.sessions !== want.sessions) return `sessions should be ${want.sessions}: it was ${got.sessions}. Push the Items of every page into sessions, and reply sessions.length.`;
  if (got.minutes !== want.minutes) return `minutes should add up to ${want.minutes}: it was ${got.minutes}. sessions.reduce((sum, s) => sum + s.minutes, 0)`;
  if (got.days === want.sessions) return `days is the number of sessions. Ana studied twice on some days: count different days, new Set(sessions.map((s) => s.studiedAt.slice(0, 10))).size.`;
  if (got.days !== want.days) return `days should be ${want.days} different days: it was ${got.days}. Cut each studiedAt to its date with .slice(0, 10), and count them with a Set.`;
  const decks = Array.isArray(got.decks) ? got.decks : [];
  const byId = (list) => [...list].sort((a, b) => (a.deckId < b.deckId ? -1 : 1));
  if (!same(byId(decks).map(({ deckId, sessions, minutes }) => ({ deckId, sessions, minutes })), byId(want.decks))) return `decks should have one { deckId, sessions, minutes } per deck: ${want.decks.length} decks. Group with Object.groupBy(sessions, (s) => s.deckId), then map each group to its totals.`;
  if (!same(decks.map((d) => d.deckId), want.decks.map((d) => d.deckId))) return 'Right totals, wrong order: the deck with the most minutes comes first. Sort with a comparator, sort((a, b) => b.minutes - a.minutes). (A sort() without one compares text, and objects all look the same as text, so it can\'t do this.)';
  const wantBen = expectedSummary(BEN, '2026-10');
  const ob = october.body || {};
  if (october.status !== 200 || ob.sessions !== wantBen.sessions || ob.minutes !== wantBen.minutes || ob.days !== wantBen.days) return `Ben's October should be ${wantBen.sessions} sessions, ${wantBen.minutes} minutes, ${wantBen.days} days: it was ${JSON.stringify({ sessions: ob.sessions, minutes: ob.minutes, days: ob.days })}. Use the month from the query string and the user from the token.`;
  if (probe.empty.status !== 200 || probe.empty.body?.sessions !== 0 || !same(probe.empty.body?.decks, [])) return 'A month with no sessions should still be a 200: 0 sessions, 0 minutes, 0 days, and decks: [].';
  if (probe.bad.status !== 400 || probe.missing.status !== 400) return 'Keep the 400 for a month that doesn\'t look like 2026-11.';
  return true;
};

// ---------------------------------------------------------------------------

const tutorial = {
  slug: 'design-the-data',
  number: 7,
  title: 'One table, many questions',
  situation: 'The study tracker from Tutorial 4 saves progress one deck at a time, and reads it back by key. Now people want more from it: their recent study sessions, newest first; a monthly summary; and on each deck\'s page, how many people studied it this week. The first draft of the history page read the whole table and filtered it in the function. It worked on the test account. With everyone\'s data, every page view reads everyone\'s sessions, and the bill grows with every new user. You redesign the data around the questions the app asks, so each answer is one cheap read.',
  level: 'Advanced',
  hours: 5,
  free: false,
  skills: ['data modeling', 'map, filter and reduce', 'sorting with a comparator', 'grouping', 'Sets', 'pagination', 'checking what the browser sends'],
  aws: ['Amazon DynamoDB', 'global secondary indexes', 'AWS Lambda', 'IAM'],
  overview: 'You\'ll start from the questions the app asks, and design the keys to answer them: a partition key and a sort key, composite sort keys that keep several kinds of item in one table, and a global secondary index for a question that crosses people. You\'ll see why a Scan with a filter isn\'t a shortcut, page through results with a token the browser can\'t abuse, and shape what comes back with map, filter, reduce, sort and Object.groupBy. The Build step creates the table and its index with the AWS command line, deploys the function, and compares what a Query and a Scan cost on your own account.',
  steps: [
    {
      id: 'questions-first',
      kind: 'read',
      runtime: 'node',
      title: 'Start from the questions',
      minutes: 15,
      body: `A table in a spreadsheet or a classic database is designed around the *data*: one table per kind of thing, and any question can be asked later. DynamoDB works the other way round. It answers a few kinds of question very fast, at any size, and everything else slowly and expensively. So you design the table around the **questions** first. AWS's own guide says it plainly: don't start designing until you know the questions the table has to answer.

These are the questions the study tracker asks, written the way the app needs them. They're called **access patterns**:

| # | Question | Asked by |
|---|---|---|
| 1 | My progress in every deck | the tracker page (Tutorial 4) |
| 2 | My last ten study sessions, newest first, and the ten before that | the history page |
| 3 | My month in numbers: minutes, days, minutes per deck | the summary card |
| 4 | How many people studied this deck since a day | each deck's page |

### Drawers, and the order inside them

Picture a filing cabinet. Each person has their own **drawer**, and inside it the cards stand **in order**. To answer "my last ten sessions", you open one drawer and take ten cards from the back. You never look in anyone else's drawer.

That's the whole idea of a DynamoDB key:

- The **partition key** picks the drawer. DynamoDB keeps all items with the same partition key together (AWS calls them an **item collection**), and finds them directly, however many other drawers there are.
- The **sort key** is the order inside the drawer. Items with the same partition key are stored sorted by it, so "from here to there" and "the last ten" are cheap.
- Together they're the **primary key**: no two items share both.

### Two ways to read many items

- **Query** opens one drawer: you must give the partition key's value, exactly (\`=\`). You may add one condition on the sort key. It reads only that drawer, or the part of it you asked for.
- **Scan** opens every drawer and reads every card. It's for exports and one-off jobs, not for answering a page view.

The console below has the practice table, \`StudyTracker\`, with Ana's, Ben's and a few other people's data. Press **Run** to read Ana's drawer:

\`\`\`js
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, QueryCommand, ScanCommand } from '@aws-sdk/lib-dynamodb';
const db = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const ANA = '${ANA}';
const mine = await db.send(new QueryCommand({ TableName: 'StudyTracker', KeyConditionExpression: 'userId = :u', ExpressionAttributeValues: { ':u': ANA } }));
[mine.Count, mine.ScannedCount]
\`\`\`

**ScannedCount** is how many items DynamoDB read; **Count** is how many it sent back. Now the same question with a Scan, filtering on the user:

\`\`\`js
const everyone = await db.send(new ScanCommand({ TableName: 'StudyTracker', FilterExpression: 'userId = :u', ExpressionAttributeValues: { ':u': ANA } }));
[everyone.Count, everyone.ScannedCount]
\`\`\`

The same ${ITEMS.filter((i) => i.userId === ANA).length} items, but it read all ${ITEMS.length}. On this small table that's nothing. With 50,000 people it's 50,000 drawers for every page view, and DynamoDB charges for what it reads, not for what it sends back.

### What's in a drawer

Look at the sort keys in Ana's drawer:

\`\`\`js
mine.Items.map((item) => item.sk).slice(0, 5)
\`\`\`

\`\`\`js
mine.Items.map((item) => item.sk).slice(-3)
\`\`\`

Progress, settings and study sessions, all in one partition, told apart by the start of the sort key. The next step explains why.`,
      scenario: SCENARIO,
    },
    {
      id: 'one-table',
      kind: 'read',
      runtime: 'node',
      title: 'Several kinds of item in one table',
      minutes: 15,
      body: `In Tutorial 4 the table had \`deckId\` as its sort key, and one kind of item: progress. The history adds a second kind, study sessions. Where do they go?

The tracker's table now uses a generic sort key called \`sk\`, and starts each value with the kind of item:

| userId (partition key) | sk (sort key) | other attributes |
|---|---|---|
| Ana | \`PROGRESS#aws-basics\` | deckId, index, known, unknown |
| Ana | \`PROGRESS#exam-traps\` | … |
| Ana | \`SESSION#2026-11-02T18:41:09.000Z\` | studiedAt, deckId, minutes, cards, known |
| Ana | \`SESSION#2026-11-05T07:15:33.000Z\` | … |
| Ana | \`SETTINGS\` | dailyGoal, reminders |

A value built from parts like this is a **composite sort key**. The \`#\` is only a separator people agree on; DynamoDB sees plain text.

### Why the order works

Sort keys of type string are kept in order of their bytes, letter by letter, like a dictionary. So:

- All \`PROGRESS#…\` items sit together, then all \`SESSION#…\`, then \`SETTINGS\`: P comes before S, and SES before SET.
- Dates written as **ISO 8601** text (\`2026-11-05T07:15:33.000Z\`, what \`new Date().toISOString()\` gives) sort in time order, because the biggest unit comes first and every part has a fixed width. \`5/11/2026\` wouldn't.

That turns questions into **key conditions** on the sort key:

| Question | Key condition |
|---|---|
| All my sessions | \`userId = :u AND begins_with(sk, :p)\` with \`:p\` = \`SESSION#\` |
| My sessions in November 2026 | the same, with \`:p\` = \`SESSION#2026-11\` |
| My sessions in one week | \`userId = :u AND sk BETWEEN :from AND :to\` |
| My progress | \`begins_with(sk, :p)\` with \`:p\` = \`PROGRESS#\` |
| My settings | \`sk = :s\` (or a GetCommand with the whole key) |

A key condition takes \`=\`, \`<\`, \`<=\`, \`>\`, \`>=\`, \`BETWEEN … AND …\` and \`begins_with\` on the sort key, and only \`=\` on the partition key. Try one:

\`\`\`js
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, QueryCommand } from '@aws-sdk/lib-dynamodb';
const db = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const ANA = '${ANA}';
const nov = await db.send(new QueryCommand({
  TableName: 'StudyTracker',
  KeyConditionExpression: 'userId = :u AND begins_with(sk, :p)',
  ExpressionAttributeValues: { ':u': ANA, ':p': 'SESSION#2026-11' },
}));
[nov.Count, nov.ScannedCount, nov.Items[0].studiedAt]
\`\`\`

Newest first is one setting: **\`ScanIndexForward: false\`** reads the drawer backwards (despite the name, it has nothing to do with Scan). And **\`Limit\`** stops after that many items:

\`\`\`js
const last = await db.send(new QueryCommand({
  TableName: 'StudyTracker',
  KeyConditionExpression: 'userId = :u AND begins_with(sk, :p)',
  ExpressionAttributeValues: { ':u': ANA, ':p': 'SESSION#' },
  ScanIndexForward: false,
  Limit: 3,
}));
last.Items.map((s) => s.studiedAt)
\`\`\`

A condition on anything that isn't a key is refused. DynamoDB can't find items by \`deckId\` here, because \`deckId\` doesn't decide the drawer or the order:

\`\`\`js
await db.send(new QueryCommand({ TableName: 'StudyTracker', KeyConditionExpression: 'deckId = :d', ExpressionAttributeValues: { ':d': 'aws-basics' } }))
\`\`\`

DynamoDB refuses it with a \`ValidationException\` (its error for a request it won't run): a Query needs the partition key.

### One table, or one per kind of item?

Putting several kinds of item in one table is called **single-table design**. AWS's guide lists both sides, and both are real:

| One table | One table per kind of item |
|---|---|
| Items you read together come back in **one** Query (progress and recent sessions for the tracker page: one request) | Easier to understand at first sight, closer to what you know from spreadsheets and SQL |
| One table to secure, monitor and back up | Each table can have its own backups, encryption key and settings |
| A steeper learning curve, and the item shapes must be planned up front | Data you need together takes several reads, joined in your code |

The rule of thumb from the same guide: if your questions read several kinds of item **together**, one table pays off. If they never do, separate tables are "good and sufficient". The study tracker reads a person's progress, settings and recent sessions on one page, so it uses one table. A team that only ever reads sessions on their own would be fine with a \`Sessions\` table.`,
      scenario: SCENARIO,
    },
    {
      id: 'recent-sessions',
      kind: 'try',
      runtime: 'node',
      title: 'Newest first, ten at a time',
      minutes: 25,
      body: `Question 2 first: the history page shows a person's ten most recent sessions. \`index.mjs\` is the start of the history API: the same shape as Tutorial 4's function, with three routes. The other two answer "Not built yet" for now.

The one-line function at the bottom of the head, \`toSession\`, picks the four fields the page shows out of an item, so the keys and anything else stored with a session stay in the table:

\`\`\`js
const toSession = ({ studiedAt, deckId, minutes, cards }) => ({ studiedAt, deckId, minutes, cards });
toSession({ userId: 'f81a…', sk: 'SESSION#2026-11-02T18:41:09.000Z', studiedAt: '2026-11-02T18:41:09.000Z', deckId: 'aws-basics', minutes: 12, cards: 20, known: 14 })
\`\`\`

\`Items.map(toSession)\` does that to every item: **map** makes a new array, with the function applied to each element.

Three settings make the Query answer the question exactly:

| Part of the question | Query setting |
|---|---|
| *my* sessions | \`userId = :u\`, with the userId from the token |
| my *sessions* (not progress or settings) | \`AND begins_with(sk, :session)\`, \`':session': 'SESSION#'\` |
| *newest first* | \`ScanIndexForward: false\` |
| *ten* | \`Limit: PAGE_SIZE\` |

**Test with the sample event** sends what API Gateway would for Ana.`,
      task: 'Finish `listSessions(userId)`: Query the user\'s partition for their study sessions only, newest first, `PAGE_SIZE` (10) of them, and reply 200 with `{ sessions: Items.map(toSession) }`. Use Query, not Scan, and let DynamoDB stop after ten.',
      hint: '`const { Items = [] } = await db.send(new QueryCommand({ TableName: TABLE, KeyConditionExpression: \'userId = :u AND begins_with(sk, :session)\', ExpressionAttributeValues: { \':u\': userId, \':session\': \'SESSION#\' }, ScanIndexForward: false, Limit: PAGE_SIZE }));` then `return reply(200, { sessions: Items.map(toSession) });`',
      solution: LIST_SOLUTION,
      files: [{ path: 'index.mjs', starter: LIST_STARTER, invoke: { event: SESSIONS_EVENT, timeout: 10 } }],
      scenario: SCENARIO,
      probe: LIST_PROBE,
      check: checkList,
      success: 'Ten sessions, newest first, and DynamoDB read exactly ten items to find them. However many sessions Ana collects over the years, and however many people use the tracker, this request costs the same.',
    },
    {
      id: 'scan-trap',
      kind: 'read',
      runtime: 'node',
      title: 'Why not Scan and filter?',
      minutes: 15,
      body: `A Scan with a **FilterExpression** looks like a Query with extra freedom: filter on anything. It isn't, and the reason is the order things happen in. AWS's documentation describes it step by step:

1. DynamoDB **reads** items: for a Scan, from the start of the table; for a Query, from the start of the part you chose.
2. It stops at **\`Limit\`** items, or at **1 MB** of data, whichever comes first.
3. **Then** it applies the filter, and throws away what doesn't match.
4. You're charged for everything read in step 1.

So a filter saves bandwidth, never reading. Watch it in the console. Ask a Scan for Ben's sessions, ten at a time:

\`\`\`js
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, QueryCommand, ScanCommand } from '@aws-sdk/lib-dynamodb';
const db = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const BEN = '${BEN}';
const page = await db.send(new ScanCommand({ TableName: 'StudyTracker', FilterExpression: 'userId = :u', ExpressionAttributeValues: { ':u': BEN }, Limit: 10 }));
[page.Count, page.ScannedCount, page.LastEvaluatedKey]
\`\`\`

Ten items read, probably none of them Ben's, and a **LastEvaluatedKey**: "I stopped here; ask again to go on". Limit counts items *read*, not items *found*, so a page can come back empty and still not be the last one. To find all of Ben's sessions, the Scan has to walk the whole table, page by page.

### What reading costs

DynamoDB measures reads in **read units**: reading up to 4 KB with an eventually consistent read (the default, which may miss a write from the last moment) costs half a unit; a strongly consistent read costs one. A Query or Scan adds up the size of every item it read, rounds up to the next 4 KB, and charges for that. The **ConsumedCapacity** in the answer shows it, when you ask:

\`\`\`js
const scan = await db.send(new ScanCommand({ TableName: 'StudyTracker', FilterExpression: 'userId = :u', ExpressionAttributeValues: { ':u': BEN }, ReturnConsumedCapacity: 'TOTAL' }));
const query = await db.send(new QueryCommand({ TableName: 'StudyTracker', KeyConditionExpression: 'userId = :u', ExpressionAttributeValues: { ':u': BEN }, ReturnConsumedCapacity: 'TOTAL' }));
[scan.ConsumedCapacity.CapacityUnits, query.ConsumedCapacity.CapacityUnits]
\`\`\`

On this tiny table both round up to a few units. Now scale it: a 10 GB table is about 2.6 million blocks of 4 KB, so **one** full Scan reads about 1.3 million units. In the example on AWS's pricing page for on-demand tables (US East, at the time of writing), a million read units cost $0.125. That's about 16 cents per page view, or $1,600 for 10,000 views, to show each person their own ten items. The Query reads the same ten items whatever the table's size: well under a cent per thousand views.

### Filters still have a place

A **FilterExpression on a Query** is fine when it throws away little: "my sessions in November, only the long ones" reads one month of one drawer. A filter can't use key attributes, though: those belong in the key condition.

\`\`\`js
await db.send(new QueryCommand({ TableName: 'StudyTracker', KeyConditionExpression: 'userId = :u', FilterExpression: 'begins_with(sk, :p)', ExpressionAttributeValues: { ':u': BEN, ':p': 'SESSION#' } }))
\`\`\`

The rule to remember: **if the answer is a small part of what was read, the key is wrong for that question.** Fix the key, or add an index (two steps from now).

> **Scan has its uses**: an export, a migration, a nightly report over everything. Large Scans can even be split up and run side by side (a **parallel scan**, with \`Segment\` and \`TotalSegments\`). Just never on the path of a page view.`,
      scenario: SCENARIO,
    },
    {
      id: 'next-page',
      kind: 'try',
      runtime: 'node',
      title: 'Pages, and a token the browser can\'t abuse',
      minutes: 30,
      body: `The history page has a **More** button. Each Query answer with a \`LastEvaluatedKey\` can be continued: send the same Query again with **\`ExclusiveStartKey\`** set to that key, and DynamoDB starts right after it. When an answer has no \`LastEvaluatedKey\`, you've reached the end.

The key has to travel through the browser: the function answers, the person presses More a minute later, and the page asks again with something that says "after this one". That something is a **page token**.

### Don't send the key as it is

\`LastEvaluatedKey\` for Ana looks like \`{ "userId": "f81a…", "sk": "SESSION#2026-11-02T18:41:09.000Z" }\`. Two problems if the page sends that back as is:

- **It goes in an address**, \`/sessions?next=…\`, where braces and quotes need escaping. And plain **base64** has \`+\`, \`/\` and \`=\`, which mean other things in an address (a \`+\` turns into a space). **base64url** is the address-safe variant, the same one JWTs use (Tutorial 4). Node.js has it built in:

\`\`\`js
const token = Buffer.from(JSON.stringify({ sk: 'SESSION#2026-11-02T18:41:09.000Z' })).toString('base64url');
token
\`\`\`

\`\`\`js
JSON.parse(Buffer.from(token, 'base64url').toString('utf8'))
\`\`\`

- **The browser can change it.** base64url makes the token *opaque* (it doesn't invite editing), not *secret*: anyone can decode it, as you just did. So treat a token like any input from a request:
  - **The user never comes from the token.** If it carried a userId and your code used it, editing the token would open someone else's drawer. Put only the sort key in it, and build the start key from the sign-in token's user: \`{ userId, sk }\`.
  - **Check it before DynamoDB does.** A start key from outside the drawer, or one of the wrong type, can make DynamoDB refuse the request with a \`ValidationException\`, and an uncaught error is a 500. A broken token is the browser's mistake: a **400**.

(If even the sort key must not be changed, the function can also sign the token with a secret key, so it can tell its own tokens from edited ones. Here, the worst an edited token can do is start a page of your *own* sessions somewhere else, so checking it is enough.)

### Try the function

The step's file has the paging parts as TODOs. To try page 2 by hand after a run, call the handler from the console with an event of your own (the console knows what your file exports, \`handler\` included):

\`\`\`js
const ana = { routeKey: 'GET /sessions', requestContext: { authorizer: { jwt: { claims: { sub: '${ANA}' } } } } };
const first = JSON.parse((await handler(ana)).body);
const second = JSON.parse((await handler({ ...ana, queryStringParameters: { next: first.next } })).body);
[first.next, second.sessions.map((s) => s.studiedAt)]
\`\`\`

With the starter, \`first.next\` is \`null\` and the "second" page is the first ten again. Once paging works, it's a token, and the second page continues where the first stopped.`,
      task: 'Add paging to `GET /sessions`: reply `next` (a base64url token for `LastEvaluatedKey`, or `null` on the last page), and when a request has `?next=`, continue after that key. The token must not decide whose sessions are read, and any token you didn\'t make (edited, broken, empty) gets a 400, never a crash.',
      hint: 'toToken: `return Buffer.from(JSON.stringify({ sk: key.sk })).toString(\'base64url\');`. fromToken: inside `try`, `const { sk } = JSON.parse(Buffer.from(token, \'base64url\').toString(\'utf8\'));` then `return typeof sk === \'string\' && sk.startsWith(\'SESSION#\') ? sk : null;`, and `catch { return null; }`. In listSessions: `let start; if (next !== undefined) { const sk = fromToken(next); if (!sk) return reply(400, { message: \'That page link is not valid.\' }); start = { userId, sk }; }`, add `ExclusiveStartKey: start` to the Query, and reply `next: LastEvaluatedKey ? toToken(LastEvaluatedKey) : null`.',
      solution: PAGES_SOLUTION,
      files: [{ path: 'index.mjs', starter: PAGES_STARTER, invoke: { event: SESSIONS_EVENT, timeout: 10 } }],
      scenario: SCENARIO,
      probe: PAGES_PROBE,
      check: checkPages,
      success: `The check followed your tokens through all ${ANA_NEWEST.length} of Ana's sessions, page by page, and then sent seven tokens nobody would send by hand: one rewritten to Ben's userId, one pointing at a progress item, one that isn't base64url, one holding null, and more. Each got a 400 or Ana's own sessions, and none reached Ben's drawer or crashed the function.`,
    },
    {
      id: 'second-question',
      kind: 'read',
      runtime: 'node',
      title: 'A second question: a global secondary index',
      minutes: 15,
      body: `Question 4, "how many people studied this deck since a day", doesn't fit the drawers. Every drawer belongs to one person, and this question crosses all of them. With the table's keys, the only way is a Scan.

A **global secondary index** (GSI) is a second set of drawers for the same data, sorted by other attributes. You choose its partition key and sort key; DynamoDB keeps it up to date by itself whenever an item in the table is written. You never write to an index, only read it with Query (or Scan).

The tracker's index is called \`ByDeck\`:

| | Partition key | Sort key |
|---|---|---|
| Table \`StudyTracker\` | userId | sk |
| Index \`ByDeck\` | deckId | studiedAt |

In \`ByDeck\`, each deck is a drawer, and its sessions stand in time order. "aws-basics since 9 November" is now one Query, with **\`IndexName\`**:

\`\`\`js
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, QueryCommand } from '@aws-sdk/lib-dynamodb';
const db = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const recent = await db.send(new QueryCommand({
  TableName: 'StudyTracker',
  IndexName: 'ByDeck',
  KeyConditionExpression: 'deckId = :d AND studiedAt >= :since',
  ExpressionAttributeValues: { ':d': 'aws-basics', ':since': '2026-11-09' },
}));
[recent.Count, recent.ScannedCount, recent.Items[0]]
\`\`\`

### Four things to know about an index

**1. It only holds items that have its keys.** Progress items have a \`deckId\` but no \`studiedAt\`, so they're simply not in \`ByDeck\`. An index where only some items appear is called a **sparse index**, and it's a feature: the index stays small, and "sessions of this deck" needs no filter to leave out progress.

**2. It holds only the attributes you project.** When you create it, you choose what is copied in, its **projection**:

| Projection | The index holds | |
|---|---|---|
| \`KEYS_ONLY\` | the table's keys and the index's keys | smallest |
| \`INCLUDE\` | those, plus the attributes you list | |
| \`ALL\` | every attribute | the whole table again |

\`ByDeck\` is \`KEYS_ONLY\`: \`userId\`, \`sk\`, \`deckId\`, \`studiedAt\`. That's enough to count people. A GSI can't fetch anything else from the table:

\`\`\`js
await db.send(new QueryCommand({ TableName: 'StudyTracker', IndexName: 'ByDeck', KeyConditionExpression: 'deckId = :d', ExpressionAttributeValues: { ':d': 'aws-basics' }, ProjectionExpression: 'userId, minutes' }))
\`\`\`

(**ProjectionExpression** asks for some attributes only. It makes the answer smaller, not the read cheaper: DynamoDB charges for the items it read, whatever it sends back.)

**3. It's eventually consistent, only.** DynamoDB copies each write to the index in the background, usually within a fraction of a second. A session saved a moment ago may not be counted yet, and \`ConsistentRead: true\` is refused on a GSI:

\`\`\`js
await db.send(new QueryCommand({ TableName: 'StudyTracker', IndexName: 'ByDeck', KeyConditionExpression: 'deckId = :d', ExpressionAttributeValues: { ':d': 'aws-basics' }, ConsistentRead: true }))
\`\`\`

For "how many people this week", a second's delay doesn't matter. For "did my save work?", read the table.

**4. It costs.** Every write to the table that touches the index is written to the index too, and billed as an index write. The index's storage is billed as well (the bigger the projection, the more). Reads of the index are billed like reads of a table. So add an index for a question you ask often, not for every question you can think of. A table can have up to 20 GSIs by default.

> **Local secondary indexes** also exist: the same partition key as the table, another sort key. They allow strongly consistent reads, but they can only be created together with the table, and the items of one partition key value, in the table and its local indexes together, may total 10 GB at most. A GSI can be added and removed at any time.`,
      scenario: SCENARIO,
    },
    {
      id: 'deck-learners',
      kind: 'try',
      runtime: 'node',
      title: 'How many people studied this deck?',
      minutes: 25,
      body: `Now \`GET /decks/{deckId}/learners?since=2026-11-09\`. The deck's page shows "4 people studied this deck since 9 November, in 13 sessions": that is what the practice data holds. Your listSessions from the last step is already in the file.

Two things to notice before you write it:

**Count people, not sessions.** The index has one entry per *session*, and people study a deck more than once. A **Set** keeps each value once, so its \`size\` is the number of different values:

\`\`\`js
const ids = ['ana', 'ben', 'ana', 'carla', 'ana'];
[ids.length, new Set(ids).size]
\`\`\`

**Send a number, not names.** The index entries carry each person's userId. The deck's page needs how many, not who: never send other people's IDs to a browser.

\`since\` comes from the query string, so check it like any input: \`DAY.test(since ?? '')\`. A day like \`2026-11-23\` compares correctly with a full time like \`2026-11-23T08:15:00.000Z\`, because ISO text sorts by its first characters first.

> One Query of an index stops at 1 MB too. A \`KEYS_ONLY\` entry is small, so a page holds thousands of sessions; a deck with more than that in a week would need the paging from the step after next.`,
      task: 'Finish `deckLearners(deckId, since)`: a `since` that isn\'t a day like `2026-11-23` gets a 400; otherwise Query the `ByDeck` index for that deck\'s sessions since that day, and reply 200 with `{ deckId, since, learners, sessions }`, where `learners` is how many different people and `sessions` how many sessions. No Scan, and no user IDs in the answer.',
      hint: '`if (!DAY.test(since ?? \'\')) return reply(400, { message: \'since must be a day, like 2026-11-23\' });` then `const { Items = [] } = await db.send(new QueryCommand({ TableName: TABLE, IndexName: \'ByDeck\', KeyConditionExpression: \'deckId = :d AND studiedAt >= :since\', ExpressionAttributeValues: { \':d\': deckId, \':since\': since } }));` and `return reply(200, { deckId, since, learners: new Set(Items.map((item) => item.userId)).size, sessions: Items.length });`',
      solution: LEARNERS_SOLUTION,
      files: [{ path: 'index.mjs', starter: LEARNERS_STARTER, invoke: { event: LEARNERS_EVENT, timeout: 10 } }],
      scenario: SCENARIO,
      probe: LEARNERS_PROBE,
      check: checkLearners,
      success: 'One Query of the index, and it read only the entries since that day: the cost follows the answer, not the size of the table. The check also asked about two other decks and days, as other people, and sent a since of "last week": all answered right.',
    },
    {
      id: 'shape-results',
      kind: 'read',
      runtime: 'node',
      title: 'Shape the answer: map, filter, reduce, sort, group',
      minutes: 15,
      body: `Question 3 is the summary card: "November: 24 sessions, 9 h 4 min, on 16 days. Most time: aws-basics." DynamoDB has no "add up" or "group by": it finds items fast, and your code turns them into an answer. JavaScript's array methods are made for that. The console has some of Ana's sessions in \`list\`:

\`\`\`js
const list = [
  { studiedAt: '2026-11-02T18:41:09.000Z', deckId: 'aws-basics', minutes: 12 },
  { studiedAt: '2026-11-02T21:05:44.000Z', deckId: 'exam-traps', minutes: 30 },
  { studiedAt: '2026-11-05T07:15:33.000Z', deckId: 'aws-basics', minutes: 25 },
  { studiedAt: '2026-11-09T19:30:00.000Z', deckId: 'serverless', minutes: 8 },
  { studiedAt: '2026-11-12T06:58:10.000Z', deckId: 'aws-basics', minutes: 40 },
];
list.length
\`\`\`

| Method | Gives you | |
|---|---|---|
| \`map(fn)\` | a new array: \`fn\` applied to each element | one in, one out |
| \`filter(fn)\` | a new array: the elements where \`fn\` returns true | fewer out |
| \`reduce(fn, start)\` | **one** value, built up element by element | many in, one out |
| \`sort(compare)\` | the same array, sorted | changes the array |

\`\`\`js
list.filter((s) => s.minutes >= 20).map((s) => s.deckId)
\`\`\`

\`reduce\` carries a running value (here \`sum\`) from element to element. The second argument is where it starts:

\`\`\`js
list.reduce((sum, s) => sum + s.minutes, 0)
\`\`\`

Different days: cut each time to its date, and let a Set drop the repeats:

\`\`\`js
new Set(list.map((s) => s.studiedAt.slice(0, 10))).size
\`\`\`

### Grouping

**\`Object.groupBy(array, fn)\`** puts the elements into groups, by what \`fn\` returns for each, and gives back an object with one array per group. It's in Node.js since version 21, so the \`nodejs24.x\` Lambda runtime has it (on older runtimes, \`reduce\` does the same job):

\`\`\`js
const byDeck = Object.groupBy(list, (s) => s.deckId);
Object.keys(byDeck)
\`\`\`

\`Object.entries\` turns that object into \`[deckId, sessions]\` pairs, ready to \`map\` into totals:

\`\`\`js
const decks = Object.entries(byDeck).map(([deckId, sessions]) => ({ deckId, sessions: sessions.length, minutes: sessions.reduce((sum, s) => sum + s.minutes, 0) }));
decks
\`\`\`

### Sorting needs a comparator

Without an argument, \`sort\` turns everything into **text** and sorts it like a dictionary. For numbers that's wrong, and objects all turn into the same text:

\`\`\`js
[40, 8, 100, 25].sort()
\`\`\`

Give it a **comparator**: a function of two elements that returns a negative number if \`a\` goes first, a positive number if \`b\` goes first, and 0 if it doesn't matter. For "biggest first", that's \`b - a\`:

\`\`\`js
[40, 8, 100, 25].sort((a, b) => b - a)
\`\`\`

\`\`\`js
decks.sort((a, b) => b.minutes - a.minutes).map((d) => d.deckId)
\`\`\`

For text, \`a.localeCompare(b)\` returns the right negative or positive number.

### All the pages

A month of sessions is usually one Query answer. But a Query stops at 1 MB, and Ana pastes whole chapters into her session notes: her November is over 1 MB. The SDK has a **paginator** that asks again with \`ExclusiveStartKey\` as long as there's a \`LastEvaluatedKey\`, and hands you the pages one by one in a **\`for await\`** loop (a \`for … of\` loop that waits for each next value: here, the next page, fetched only when the loop asks for it):

\`\`\`text
const sessions = [];
for await (const page of paginateQuery({ client: db }, { TableName, KeyConditionExpression, ... })) {
  sessions.push(...page.Items);
}
\`\`\`

\`...page.Items\` (spread) pushes each item of the page, not the page's array as one element. Use a paginator when you need everything, as for a summary; use a page token, as in the history, when a person decides whether to see more.`,
      scenario: SCENARIO,
    },
    {
      id: 'month-summary',
      kind: 'try',
      runtime: 'node',
      title: 'A month in numbers',
      minutes: 30,
      body: `\`GET /summary?month=2026-11\` answers the summary card:

\`\`\`text
{ "month": "2026-11", "sessions": 24, "minutes": 692, "days": 18,
  "decks": [ { "deckId": "aws-basics", "sessions": 11, "minutes": 351 }, ... ] }
\`\`\`

(The numbers above are made up; the check works out the real ones from the practice table.)

The month is part of the sort key, so the Query reads that month and nothing else: \`begins_with(sk, :month)\`, with \`:month\` set to \`SESSION#\` and the month: \`SESSION#2026-11\`. In this step, Ana's November sessions carry her long notes, so the month comes back in more than one page.

The Query in the hint also has \`ProjectionExpression: 'studiedAt, deckId, minutes'\`. It doesn't make the read cheaper, but it keeps 1 MB of notes from travelling to your function for nothing.`,
      task: 'Finish `monthSummary(userId, month)`: read every session of that month from the user\'s partition (all pages), and reply 200 with `{ month, sessions, minutes, days, decks }`: how many sessions, all minutes added up, how many different days, and one `{ deckId, sessions, minutes }` per deck, the most minutes first. A month without sessions is a 200 with zeros and `decks: []`.',
      hint: 'TODO 1: `for await (const page of paginateQuery({ client: db }, { TableName: TABLE, KeyConditionExpression: \'userId = :u AND begins_with(sk, :month)\', ExpressionAttributeValues: { \':u\': userId, \':month\': `SESSION#${month}` }, ProjectionExpression: \'studiedAt, deckId, minutes\' })) sessions.push(...page.Items);`. TODO 2: `const minutes = sessions.reduce((sum, s) => sum + s.minutes, 0);`, `const days = new Set(sessions.map((s) => s.studiedAt.slice(0, 10))).size;` and `const decks = Object.entries(Object.groupBy(sessions, (s) => s.deckId)).map(([deckId, list]) => ({ deckId, sessions: list.length, minutes: list.reduce((sum, s) => sum + s.minutes, 0) })).sort((a, b) => b.minutes - a.minutes);`',
      solution: SUMMARY_SOLUTION,
      files: [{ path: 'index.mjs', starter: SUMMARY_STARTER, invoke: { event: SUMMARY_EVENT, timeout: 10 } }],
      scenario: NOTES_SCENARIO,
      probe: SUMMARY_PROBE,
      check: checkSummary,
      success: 'Every page, only the month that was asked for, and the totals shaped in a few lines: reduce for the sums, a Set for the days, Object.groupBy and map for the decks, and a comparator for the order. The check also asked for Ben\'s October, a month with no sessions, and a month written as "November".',
    },
    {
      id: 'exam-tips',
      kind: 'read',
      title: 'Exam tips: Developer Associate',
      minutes: 8,
      body: `The exam guide for the AWS Certified Developer – Associate (DVA-C02) has a task on data stores (Domain 1, Task 3: "Use data stores in application development") that lists these skills: high-cardinality partition keys, consistency models, the differences between Query and Scan, and DynamoDB keys and indexing. What to know for each:

- **Query vs Scan.** Query needs the partition key's value (with \`=\`) and reads one item collection; Scan reads every item of the table or index. "Reduce cost and latency" → replace a Scan with a Query, often on a new GSI.
- **Filters don't save capacity.** A FilterExpression is applied after the read, so a Query or Scan consumes the same read capacity with or without it. Same for ProjectionExpression: it trims the answer, not the cost.
- **Limit and 1 MB.** One Query or Scan reads at most \`Limit\` items or 1 MB, *before* the filter. More results → \`LastEvaluatedKey\` in the answer → pass it as \`ExclusiveStartKey\`. Only an answer without \`LastEvaluatedKey\` is the last page. The CLI pages for you by default; \`--no-paginate\` turns it off.
- **Counting read units.** One read unit = one strongly consistent read per second of up to 4 KB, or two eventually consistent ones. Items are rounded up to 4 KB: a 7 KB item, strongly consistent, costs 2 units; eventually consistent, 1. A Query adds up the sizes of all items it read before rounding. A transactional read costs twice a strongly consistent one.
- **Reads are eventually consistent by default.** \`ConsistentRead: true\` gives a strongly consistent read on a table or a local secondary index, at twice the cost. On a GSI it's refused with a ValidationException.
- **GSI vs LSI.** GSI: any partition and sort key, added or removed at any time, its own capacity, eventually consistent reads only, only projected attributes. LSI: same partition key as the table, another sort key, created only with the table, strongly consistent reads possible, and 10 GB per partition key value.
- **A GSI can throttle the table.** In provisioned mode, if a GSI has too little write capacity for the writes the table sends it, writes to the table itself are throttled. Give the index at least the table's write capacity.
- **Sparse indexes**: only items that have the index's key attributes appear in it. "Find the few open orders among millions" → a GSI on an attribute only open orders have.
- **Partition key design.** Choose a key with many different values that are used evenly: a user ID, not a status code or the day an item was created. Every partition serves up to 3,000 read units and 1,000 write units per second.
- **Parallel scan** (\`Segment\`, \`TotalSegments\`): split a big Scan among several workers. Faster, but it uses the capacity faster too.`,
    },
    {
      id: 'quiz',
      kind: 'quiz',
      title: 'Check yourself',
      minutes: 6,
      questions: [
        { q: 'A table has partition key `userId` and sort key `sk`. Which key condition gets one person\'s sessions in November 2026, when session sort keys look like `SESSION#2026-11-05T07:15:33.000Z`?', options: ['`begins_with(sk, :p)` alone', '`userId = :u AND begins_with(sk, :p)` with `:p` = `SESSION#2026-11`', '`userId = :u`, then filter `sk` with a FilterExpression', '`userId BETWEEN :a AND :b`'], answer: 1, explain: 'A key condition needs the partition key with = and may add one condition on the sort key. A FilterExpression can\'t use key attributes, and the partition key takes = only.' },
        { q: 'A Scan with `Limit: 10` and a FilterExpression returns 0 items and a LastEvaluatedKey. What does that mean?', options: ['There are no matching items in the table', 'The filter has a syntax error', 'The table is empty', 'DynamoDB read 10 items, none matched, and there is more to read'], answer: 3, explain: 'Limit counts items read before the filter. A page can be empty and still not be the last: only an answer without LastEvaluatedKey is.' },
        { q: 'You add `ProjectionExpression: \'deckId\'` to a Query whose items are 6 KB each. What happens to the read cost?', options: ['It falls to a fraction', 'It doubles', 'It stays the same: DynamoDB charges for the items it read', 'Projections are free reads'], answer: 2, explain: 'Capacity is based on the size of the items read, not on what is returned. A projection only makes the answer smaller.' },
        { q: 'Why should a page token not contain the userId that the function then uses?', options: ['Because anyone can decode and edit the token, and would read another person\'s data', 'Because base64url can\'t encode IDs', 'Because DynamoDB refuses ExclusiveStartKey with a userId', 'Because tokens must be under 10 characters'], answer: 0, explain: 'base64url hides nothing. The user must come from the verified sign-in claims; the token only says where to continue.' },
        { q: 'Which request fails with a ValidationException?', options: ['A Query on a GSI without ConsistentRead', 'A Query on the table with ConsistentRead: true', 'A Scan of a GSI', 'A Query on a GSI with ConsistentRead: true'], answer: 3, explain: 'Global secondary indexes support eventually consistent reads only. Tables and local secondary indexes can be read strongly consistent.' },
        { q: '`[40, 8, 100, 25].sort()` returns what?', options: ['[8, 25, 40, 100]', '[100, 25, 40, 8]', '[100, 40, 25, 8]', '[8, 100, 25, 40]'], answer: 1, explain: 'Without a comparator, sort compares the elements as text: "100" < "25" < "40" < "8". For numbers, pass (a, b) => a - b, or b - a for biggest first.' },
      ],
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards',
      minutes: 5,
      cards: [
        { id: 'js7-keys', front: 'Partition key vs sort key', back: 'The partition key picks the item collection ("the drawer"), and a Query must give its value with =. The sort key orders the items inside it, and supports =, <, <=, >, >=, BETWEEN and begins_with.', tags: ['dynamodb'], difficulty: 'easy' },
        { id: 'js7-newest', front: 'A Query for the newest ten items first', back: '`ScanIndexForward: false, Limit: 10`', tags: ['dynamodb'], difficulty: 'medium' },
        { id: 'js7-filter', front: 'When is a FilterExpression applied, and what does it cost?', back: 'After the items are read (up to Limit or 1 MB), before they are returned. You pay for everything read.', tags: ['dynamodb'], difficulty: 'medium' },
        { id: 'js7-pages', front: 'Get the next page of a Query', back: 'Send the same Query with `ExclusiveStartKey` set to the answer\'s `LastEvaluatedKey`. No LastEvaluatedKey: that was the last page.', tags: ['dynamodb'], difficulty: 'medium' },
        { id: 'js7-token', front: 'Turn a key into a page token for the browser, and back', back: '`Buffer.from(JSON.stringify({ sk })).toString(\'base64url\')`, and `JSON.parse(Buffer.from(token, \'base64url\').toString(\'utf8\'))` inside try/catch, then check it. The user comes from the sign-in claims.', tags: ['javascript', 'security'], difficulty: 'hard' },
        { id: 'js7-gsi', front: 'Three limits of a global secondary index', back: 'Eventually consistent reads only; only projected attributes can be read; only items that have its key attributes are in it (sparse).', tags: ['dynamodb'], difficulty: 'medium' },
        { id: 'js7-reduce', front: 'Add up the minutes of every session', back: '`sessions.reduce((sum, s) => sum + s.minutes, 0)`', tags: ['javascript'], difficulty: 'easy' },
        { id: 'js7-group', front: 'Group sessions by deck, biggest total first', back: '`Object.entries(Object.groupBy(sessions, (s) => s.deckId)).map(([deckId, list]) => ({ deckId, minutes: list.reduce((n, s) => n + s.minutes, 0) })).sort((a, b) => b.minutes - a.minutes)`', tags: ['javascript'], difficulty: 'hard' },
      ],
    },
    {
      id: 'build',
      kind: 'build',
      title: 'Build it for real',
      minutes: 60,
      body: `Create the tracker's table with its index on your own AWS account, fill it with sample sessions, deploy the function from the last practice step, and ask it the three questions. Then compare what a Query and a Scan read, on real DynamoDB.

**Before you start:** the AWS command line signed in (see *Start here*), Node.js 24 or newer (\`node --version\`, as in Tutorial 6), and \`zip\` (on Ubuntu or the Windows Subsystem for Linux: \`sudo apt install -y zip\`). This is a new table, \`StudyTracker\`, next to anything you kept from Tutorial 4.

1. **A folder, and your settings.** Put your finished \`index.mjs\` from the *A month in numbers* step in it. If you close the terminal later, come back here and run this block again: the commands below use \`REGION\` and \`ACCOUNT\`.

\`\`\`sh
mkdir -p ~/aws-study-projects/javascript/study-history && cd ~/aws-study-projects/javascript/study-history
REGION=$(aws configure get region)
ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
echo "$ACCOUNT $REGION"
\`\`\`

If the region comes out empty, set it yourself: \`REGION=us-east-1\` (or your region).

2. **The table and its index**, paid per request. Only key attributes are declared: the table's two and the index's two. The index inherits the table's on-demand mode, so it needs no capacity settings of its own.

\`\`\`sh
cat > by-deck.json <<'EOF'
[{"IndexName":"ByDeck","KeySchema":[{"AttributeName":"deckId","KeyType":"HASH"},{"AttributeName":"studiedAt","KeyType":"RANGE"}],"Projection":{"ProjectionType":"KEYS_ONLY"}}]
EOF
aws dynamodb create-table --table-name StudyTracker \\
  --attribute-definitions AttributeName=userId,AttributeType=S AttributeName=sk,AttributeType=S \\
    AttributeName=deckId,AttributeType=S AttributeName=studiedAt,AttributeType=S \\
  --key-schema AttributeName=userId,KeyType=HASH AttributeName=sk,KeyType=RANGE \\
  --global-secondary-indexes file://by-deck.json \\
  --billing-mode PAY_PER_REQUEST > /dev/null
aws dynamodb wait table-exists --table-name StudyTracker
aws dynamodb describe-table --table-name StudyTracker \\
  --query "Table.GlobalSecondaryIndexes[0].IndexStatus" --output text
\`\`\`

The waiter only watches the table. The last command should print \`ACTIVE\` for the index too; if it says \`CREATING\`, wait a minute and run it again.

3. **Sample data.** A small Node.js script writes sessions for three made-up people (Ana, Ben and Carla, over the last few weeks) in the format the command line takes, 25 items per file, because \`batch-write-item\` takes at most 25 writes per call. Save it as \`seed.mjs\`:

\`\`\`js
// seed.mjs: sample study sessions, as DynamoDB JSON for batch-write-item
import { writeFileSync } from 'node:fs';

const DECKS = ['aws-basics', 'exam-traps', 'serverless'];
const DAY = 24 * 60 * 60 * 1000;
const items = [];
for (const [userId, count] of [['ana', 30], ['ben', 12], ['carla', 8]]) {
  for (let n = 0; n < count; n += 1) {
    const studiedAt = new Date(Date.now() - n * 1.3 * DAY - count * 60000).toISOString();
    const minutes = 5 + ((n * 7 + count) % 35);
    items.push({
      userId: { S: userId }, sk: { S: \`SESSION#\${studiedAt}\` }, studiedAt: { S: studiedAt },
      deckId: { S: DECKS[(n + count) % DECKS.length] }, minutes: { N: String(minutes) }, cards: { N: String(minutes * 2) },
    });
  }
}
items.push({ userId: { S: 'ana' }, sk: { S: 'PROGRESS#aws-basics' }, deckId: { S: 'aws-basics' }, index: { N: '3' } });
items.push({ userId: { S: 'ana' }, sk: { S: 'SETTINGS' }, dailyGoal: { N: '20' } });

for (let n = 0; n < items.length; n += 25) {
  const batch = items.slice(n, n + 25).map((Item) => ({ PutRequest: { Item } }));
  writeFileSync(\`seed-\${n / 25 + 1}.json\`, JSON.stringify({ StudyTracker: batch }));
}
console.log(\`\${items.length} items in \${Math.ceil(items.length / 25)} files\`);
\`\`\`

\`\`\`sh
node seed.mjs
\`\`\`

Then write the files to the table:

\`\`\`sh
for f in seed-*.json; do aws dynamodb batch-write-item --request-items "file://$f" --query UnprocessedItems; done
\`\`\`

Each file should print \`{}\`: nothing left unwritten. If one prints items instead, run the second block again (only the loop, not \`node seed.mjs\`: that makes new times, so new items). Writing the same item twice does no harm: the second write replaces the first.

4. **Ask DynamoDB directly**, with the same key conditions as your function. Ana's three newest sessions:

\`\`\`sh
cat > ana.json <<'EOF'
{":u":{"S":"ana"},":p":{"S":"SESSION#"}}
EOF
aws dynamodb query --table-name StudyTracker \\
  --key-condition-expression "userId = :u AND begins_with(sk, :p)" \\
  --expression-attribute-values file://ana.json \\
  --no-scan-index-forward --max-items 3 --query "Items[].studiedAt.S"
\`\`\`

Now the cost. The same question as a Query and as a Scan with a filter, counting only (\`--select COUNT\`), with the read units each consumed:

\`\`\`sh
aws dynamodb query --table-name StudyTracker \\
  --key-condition-expression "userId = :u AND begins_with(sk, :p)" \\
  --expression-attribute-values file://ana.json \\
  --select COUNT --return-consumed-capacity TOTAL
aws dynamodb scan --table-name StudyTracker \\
  --filter-expression "userId = :u AND begins_with(sk, :p)" \\
  --expression-attribute-values file://ana.json \\
  --select COUNT --return-consumed-capacity TOTAL
\`\`\`

The same \`Count\`, but look at \`ScannedCount\`: the Scan read every item in the table. On a table this small, both round up to about the same read units; the gap grows with every item anyone adds. And the index, for the last seven days (\`node -e\` works out the date the same way on macOS and Linux):

\`\`\`sh
SINCE=$(node -e "console.log(new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10))")
cat > deck.json <<EOF
{":d":{"S":"aws-basics"},":since":{"S":"$SINCE"}}
EOF
aws dynamodb query --table-name StudyTracker --index-name ByDeck \\
  --key-condition-expression "deckId = :d AND studiedAt >= :since" \\
  --expression-attribute-values file://deck.json --query "Items[].userId.S"
\`\`\`

5. **The function's role**, allowed to write logs and to Query this table and its index, nothing else. A Query on an index is a permission on the index's own ARN (\`…/index/ByDeck\`):

\`\`\`sh
cat > trust.json <<'EOF'
{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"Service":"lambda.amazonaws.com"},"Action":"sts:AssumeRole"}]}
EOF
cat > read.json <<EOF
{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Action":"dynamodb:Query","Resource":["arn:aws:dynamodb:$REGION:\${ACCOUNT}:table/StudyTracker","arn:aws:dynamodb:$REGION:\${ACCOUNT}:table/StudyTracker/index/ByDeck"]}]}
EOF
ROLE_ARN=$(aws iam create-role --role-name study-history-api \\
  --assume-role-policy-document file://trust.json --query Role.Arn --output text)
aws iam attach-role-policy --role-name study-history-api \\
  --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole
aws iam put-role-policy --role-name study-history-api \\
  --policy-name study-tracker-read --policy-document file://read.json
\`\`\`

6. **The function.** The Node.js 24 runtime includes the AWS SDK for JavaScript v3, \`paginateQuery\` included, so the zip holds one file. A new role takes a few seconds before Lambda can use it, hence the pause. The first line finds the role again, in case this is a new terminal.

\`\`\`sh
ROLE_ARN=$(aws iam get-role --role-name study-history-api --query Role.Arn --output text)
zip function.zip index.mjs
sleep 10
aws lambda create-function --function-name study-history-api \\
  --runtime nodejs24.x --handler index.handler --role "$ROLE_ARN" \\
  --zip-file fileb://function.zip --timeout 10 \\
  --environment "Variables={TABLE_NAME=StudyTracker}" > /dev/null
aws lambda wait function-active-v2 --function-name study-history-api
\`\`\`

7. **Ask the function.** Without an API in front of it, you send it the event API Gateway would, with Ana's claims already checked, using \`aws lambda invoke\`. (\`--cli-binary-format raw-in-base64-out\` lets version 2 of the command line send the JSON as it is.)

\`\`\`sh
cat > sessions.json <<'EOF'
{"version":"2.0","routeKey":"GET /sessions","rawPath":"/sessions","requestContext":{"authorizer":{"jwt":{"claims":{"sub":"ana"}}}}}
EOF
aws lambda invoke --function-name study-history-api --cli-binary-format raw-in-base64-out \\
  --payload file://sessions.json page1.json > /dev/null
cat page1.json
\`\`\`

Ten sessions and a \`next\` token. Send the token back for page 2:

\`\`\`sh
NEXT=$(node -e "console.log(JSON.parse(JSON.parse(require('fs').readFileSync('page1.json', 'utf8')).body).next)")
cat > page2-event.json <<EOF
{"version":"2.0","routeKey":"GET /sessions","rawPath":"/sessions","queryStringParameters":{"next":"$NEXT"},"requestContext":{"authorizer":{"jwt":{"claims":{"sub":"ana"}}}}}
EOF
aws lambda invoke --function-name study-history-api --cli-binary-format raw-in-base64-out \\
  --payload file://page2-event.json page2.json > /dev/null
cat page2.json
\`\`\`

The deck's learners for the last seven days, and this month's summary:

\`\`\`sh
SINCE=$(node -e "console.log(new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10))")
MONTH=$(node -e "console.log(new Date().toISOString().slice(0, 7))")
cat > learners.json <<EOF
{"version":"2.0","routeKey":"GET /decks/{deckId}/learners","pathParameters":{"deckId":"aws-basics"},"queryStringParameters":{"since":"$SINCE"},"requestContext":{"authorizer":{"jwt":{"claims":{"sub":"ana"}}}}}
EOF
cat > summary.json <<EOF
{"version":"2.0","routeKey":"GET /summary","queryStringParameters":{"month":"$MONTH"},"requestContext":{"authorizer":{"jwt":{"claims":{"sub":"ana"}}}}}
EOF
aws lambda invoke --function-name study-history-api --cli-binary-format raw-in-base64-out \\
  --payload file://learners.json learners-out.json > /dev/null
aws lambda invoke --function-name study-history-api --cli-binary-format raw-in-base64-out \\
  --payload file://summary.json summary-out.json > /dev/null
cat learners-out.json summary-out.json
\`\`\`

If an answer has \`"errorType"\` in it instead of a \`statusCode\`, the function failed: \`aws logs tail /aws/lambda/study-history-api --since 10m\` shows why. If the log shows an access error for \`index/ByDeck\`, the role is missing the index's ARN.

8. **Try a token that isn't yours.** Make one that points at a progress item instead of a session, send it, and look for the 400:

\`\`\`sh
BAD=$(node -e "console.log(Buffer.from(JSON.stringify({ sk: 'PROGRESS#aws-basics' })).toString('base64url'))")
cat > bad-event.json <<EOF
{"version":"2.0","routeKey":"GET /sessions","rawPath":"/sessions","queryStringParameters":{"next":"$BAD"},"requestContext":{"authorizer":{"jwt":{"claims":{"sub":"ana"}}}}}
EOF
aws lambda invoke --function-name study-history-api --cli-binary-format raw-in-base64-out \\
  --payload file://bad-event.json bad.json > /dev/null
cat bad.json
\`\`\`

(Change one letter of a real token instead, and you'll often get a 200 with Ana's own sessions, starting somewhere else: the edited token still decodes to one of her session keys. That's the harmless case the practice step described.)

9. **Push to GitHub.** Commit \`index.mjs\` and \`seed.mjs\`. The JSON files are generated: leave them out, or delete them.

To put these routes behind the sign-in API from Tutorial 4, add them to that API with the same JWT authorizer, as you did for \`GET /progress\`.

**Cost:** at the time of writing, Lambda stays within its free amount at this size, and on-demand DynamoDB charges per million reads and writes, so a few dozen items, their index entries and some queries cost a fraction of a cent. The table and index storage is a few kilobytes.

**Clean up** when you're done. These commands need no variables, so they work from a new terminal too:

\`\`\`sh
aws lambda delete-function --function-name study-history-api
aws iam delete-role-policy --role-name study-history-api --policy-name study-tracker-read
aws iam detach-role-policy --role-name study-history-api \\
  --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole
aws iam delete-role --role-name study-history-api
aws dynamodb delete-table --table-name StudyTracker > /dev/null
aws logs delete-log-group --log-group-name /aws/lambda/study-history-api
\`\`\`

Deleting the table deletes its index with it. The files in \`~/aws-study-projects/javascript/study-history\` stay on your computer: delete the generated JSON with \`rm -f ~/aws-study-projects/javascript/study-history/*.json ~/aws-study-projects/javascript/study-history/function.zip\` if you like.`,
      checklist: [
        'The table and its ByDeck index are ACTIVE, and the sample data is written (every file printed `{}`)',
        'The Query and the Scan gave the same Count, and I saw the difference in ScannedCount',
        'The function answered page 1 with a `next` token, and page 2 with the sessions after it',
        'A tampered token got a 400',
        'The learners count and the month summary came back',
        'I cleaned up (or kept it, knowing what it costs)',
      ],
    },
  ],
};

export default tutorial;
