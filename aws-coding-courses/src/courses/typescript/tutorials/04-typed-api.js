// Tutorial 4: the study tracker's API in TypeScript, with types that hold
// from the page to the table: typed events, a checked body, failures as data,
// a generic repository, and one file of types the page and the function share.
// The TypeScript the learner edits lives in ./typed-api/ as real .ts files
// (imported as text), so the starters and answers stay readable.
//
// The same app as tutorial 3 and JavaScript tutorial 4: the StudyProgress
// table (userId + deckId), an HTTP API with a JWT authorizer, and one function.
// Progress here is { index, known, review }: the JavaScript course calls the
// last list `unknown`, which would read badly next to TypeScript's `unknown`.
import HANDLER_STARTER from './typed-api/typed-handler.start.ts?raw';
import HANDLER_SOLUTION from './typed-api/typed-handler.ts?raw';
import VALIDATE_STARTER from './typed-api/validate.start.ts?raw';
import VALIDATE_SOLUTION from './typed-api/validate.ts?raw';
import RESULTS_STARTER from './typed-api/results.start.ts?raw';
import RESULTS_SOLUTION from './typed-api/results.ts?raw';
import REPOSITORY_STARTER from './typed-api/repository.start.ts?raw';
import REPOSITORY_SOLUTION from './typed-api/repository.ts?raw';
import API_TYPES from './typed-api/api-types.ts?raw';
import WHOLE_STARTER from './typed-api/whole.start.ts?raw';
import WHOLE_SOLUTION from './typed-api/whole.ts?raw';
import CLIENT from './typed-api/client.ts?raw';
import END_TO_END from './typed-api/end-to-end.ts?raw';
import GATEWAY from './typed-api/gateway.ts?raw';
import RENAMED_TYPES from './typed-api/rename.api-types.ts?raw';
import RENAMED_HANDLER from './typed-api/rename.handler.ts?raw';
import RENAMED_CLIENT from './typed-api/rename.client.ts?raw';
import RENAMED_END_TO_END from './typed-api/rename.end-to-end.ts?raw';
import OLD_ITEMS_STARTER from './typed-api/old-items.start.ts?raw';
import OLD_ITEMS_SOLUTION from './typed-api/old-items.ts?raw';
import STACK from './typed-api/study-api-stack.ts?raw';
import TRY_IT from './typed-api/try-it.ts?raw';

// repository.ts without its "Try it" part: the class the later steps import
export const REPOSITORY_CLASS = `${REPOSITORY_SOLUTION.split('\n// --- Try it')[0]}\n`;

// ---------------------------------------------------------------------------
// The practice account: three saved decks (written before the rename, so they
// say `index`) and a second table that proves the repository is generic.
// ---------------------------------------------------------------------------

const ANA = 'f81a2c3e-7b54-4d0a-9c61-3e5d2b8a1f07';
const BEN = '2c9e4b71-0d3f-4a86-b5e2-9a17c6d40e58';
const CARLA = '9d3b6f20-41c7-4e8a-a2d5-6c0e7f1b8a34';

const ITEMS = [
  { userId: ANA, deckId: 'aws-basics', index: 3, known: ['s3', 'lambda'], review: ['iam-role'], updatedAt: '2026-11-20T18:02:11.000Z' },
  { userId: ANA, deckId: 'exam-traps', index: 1, known: ['dlq'], review: [], updatedAt: '2026-11-21T07:45:40.000Z' },
  { userId: BEN, deckId: 'aws-basics', index: 6, known: ['s3', 'ec2'], review: [], updatedAt: '2026-11-21T21:13:05.000Z' },
];

const AWS = {
  account: '111122223333',
  region: 'us-east-1',
  dynamodb: {
    StudyProgress: { key: ['userId', 'deckId'], types: { userId: 'S', deckId: 'S' }, items: ITEMS },
    Decks: { key: ['deckId'], types: { deckId: 'S' }, items: [{ deckId: 'aws-basics', title: 'AWS basics', cards: 7 }] },
  },
};

const account = () => ({ env: { TABLE_NAME: 'StudyProgress' }, aws: JSON.parse(JSON.stringify(AWS)) });

// What API Gateway (an HTTP API, payload format 2.0) hands the function
const apiEvent = ({ method, path, routeKey, pathParameters, body, sub = ANA }) => ({
  version: '2.0',
  routeKey,
  rawPath: path,
  rawQueryString: '',
  headers: { 'content-type': 'application/json', host: 'abc123.execute-api.us-east-1.amazonaws.com', 'user-agent': 'Mozilla/5.0' },
  requestContext: {
    accountId: AWS.account,
    apiId: 'abc123',
    authorizer: { jwt: { claims: { sub, token_use: 'access', iss: 'https://cognito-idp.us-east-1.amazonaws.com/us-east-1_EXAMPLE' }, scopes: null } },
    domainName: 'abc123.execute-api.us-east-1.amazonaws.com',
    domainPrefix: 'abc123',
    http: { method, path, protocol: 'HTTP/1.1', sourceIp: '203.0.113.20', userAgent: 'Mozilla/5.0' },
    requestId: 'JKJaXmPLvHcESHA=',
    routeKey,
    stage: '$default',
    time: '28/Nov/2026:18:02:11 +0000',
    timeEpoch: Date.UTC(2026, 10, 28, 18, 2, 11),
  },
  ...(pathParameters ? { pathParameters } : {}),
  ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  isBase64Encoded: false,
});

const SAMPLE = { index: 4, known: ['s3', 'lambda', 'ec2'], review: ['iam-role'] };
const PUT_EVENT = apiEvent({
  method: 'PUT', path: '/progress/aws-basics', routeKey: 'PUT /progress/{deckId}', pathParameters: { deckId: 'aws-basics' }, body: SAMPLE,
});

// ---------------------------------------------------------------------------
// Checks
// ---------------------------------------------------------------------------

// The page keeps the practice account between runs, so every probe judges the
// learner's code on a fresh copy of the account and then puts theirs back.
// (A wrong run that saved something must not spoil the right run after it.)
const probeHead = (aws = AWS) => `const ANA = '${ANA}'; const BEN = '${BEN}'; const CARLA = '${CARLA}';
const __mine = JSON.parse(JSON.stringify(practice.state.dynamodb || {}));
const fresh = () => practice.resetAws(${JSON.stringify(aws)});
const back = () => { practice.state.dynamodb = __mine; };
const table = () => practice.aws().dynamodb.StudyProgress || [];
const row = (userId, deckId) => table().find((i) => i.userId === userId && i.deckId === deckId) || null;
const call = async ({ sub = ANA, ...opts }) => {
  let res;
  try {
    res = await mod.handler(practice.apiEvent({ ...opts, claims: { sub, token_use: 'access' } }), practice.context());
  } catch (e) {
    return { status: 'crash', error: ((e && e.name) || 'Error') + ': ' + ((e && e.message) || e) };
  }
  let body = null;
  try { body = JSON.parse(res.body); } catch { /* not JSON */ }
  return { status: res ? res.statusCode : undefined, body };
};
const put = (deckId, body, sub) => call({ method: 'PUT', path: '/progress/' + deckId, routeKey: 'PUT /progress/{deckId}', pathParameters: { deckId }, body, sub });
const getOne = (deckId, sub) => call({ method: 'GET', path: '/progress/' + deckId, routeKey: 'GET /progress/{deckId}', pathParameters: { deckId }, sub });
const list = (sub) => call({ method: 'GET', path: '/progress', routeKey: 'GET /progress', sub });
`;

const PROBE_HEAD = probeHead();

const handlerProbe = (body) => `${PROBE_HEAD}
if (typeof mod.handler !== 'function') return { noHandler: true };
fresh();
try {
${body}
} finally { back(); }`;

const clientProbe = (body, aws = AWS) => `${probeHead(aws)}
if (!mod.api || typeof mod.scoreLine !== 'function') return { wrongFile: true };
fresh();
try {
${body}
} finally { back(); }`;

const typeErrors = (diagnostics) => {
  if (!diagnostics?.length) return null;
  const n = diagnostics.length;
  const severalFiles = new Set(diagnostics.map((d) => d.file)).size > 1;
  const where = diagnostics.slice(0, 6).map((d) => (severalFiles && d.file ? `${d.file} line ${d.line}` : `line ${d.line}`)).join(', ');
  return `TypeScript still reports ${n} error${n === 1 ? '' : 's'} (${where}${n > 6 ? ', …' : ''}). The console shows what each one says. Fix ${n === 1 ? 'it' : 'them'} and run again.`;
};

// The code of a file with its comments, strings and regular expressions
// blanked out. Line breaks stay, so a position still gives the right line.
export const bareCode = (source = '') => {
  const blank = (text) => text.replace(/[^\n]/g, ' ');
  const n = source.length;
  const open = []; // one entry per template literal we are inside a \${ } of: its { } depth
  let out = '';
  let last = ''; // the last character of code that wasn't a space
  let i = 0;
  // Text of a template literal from i, up to its closing backtick or the next \${
  const template = () => {
    let j = i;
    while (j < n && source[j] !== '`' && !(source[j] === '$' && source[j + 1] === '{')) j += source[j] === '\\' ? 2 : 1;
    j = Math.min(j, n);
    out += blank(source.slice(i, j));
    if (source[j] === '`') { out += '`'; i = j + 1; last = '`'; } else if (j < n) { out += '${'; i = j + 2; open.push(0); last = '{'; } else i = n;
  };
  while (i < n) {
    const c = source[i];
    const next = source[i + 1];
    if (c === '/' && (next === '/' || next === '*')) {
      const end = next === '/' ? source.indexOf('\n', i) : source.indexOf('*/', i + 2);
      const j = end === -1 ? n : end + (next === '/' ? 0 : 2);
      out += blank(source.slice(i, j));
      i = j;
    } else if (c === '\'' || c === '"') {
      let j = i + 1;
      while (j < n && source[j] !== c && source[j] !== '\n') j += source[j] === '\\' ? 2 : 1;
      j = Math.min(j, n);
      out += c + blank(source.slice(i + 1, j));
      if (source[j] === c) { out += c; j += 1; }
      i = j;
      last = c;
    } else if (c === '`') {
      out += '`';
      i += 1;
      template();
    } else if (c === '/' && (last === '' || '(,=:[!&|?{};+-*%<>~^'.includes(last))) {
      // A regular expression (a slash where a value is expected), up to its closing slash
      let j = i + 1;
      let inClass = false;
      while (j < n && source[j] !== '\n' && (inClass || source[j] !== '/')) {
        if (source[j] === '\\') j += 1; else if (source[j] === '[') inClass = true; else if (source[j] === ']') inClass = false;
        j += 1;
      }
      j = Math.min(j + 1, n);
      out += blank(source.slice(i, j));
      i = j;
      last = '/';
    } else {
      if (open.length && c === '{') open[open.length - 1] += 1;
      if (open.length && c === '}') {
        if (open[open.length - 1] === 0) { open.pop(); out += '}'; i += 1; template(); continue; }
        open[open.length - 1] -= 1;
      }
      out += c;
      if (!/\s/.test(c)) last = c;
      i += 1;
    }
  }
  return out;
};

// Every practice step here asks for zero type errors, and there are ways to
// get there without fixing anything: any, a // @ts-ignore comment, a ! after a
// value, an "as" that names the type one hopes for. An answer that uses one
// hasn't convinced the compiler, so the checks turn it down and say where.
// `casts` says, per file, which "as" to refuse: true for all of them, or a
// pattern for the types an "as" may name (the rest are refused).
export const shortcutIn = (files, paths, { casts = {} } = {}) => {
  for (const path of paths) {
    const raw = files?.[path] ?? '';
    const code = bareCode(raw);
    const where = (index) => `${path} line ${raw.slice(0, index).split('\n').length}`;
    const directive = /\/[/*]\s*(@ts-(?:ignore|expect-error|nocheck))\b/.exec(raw);
    if (directive) return `${where(directive.index)} has a ${directive[1]} comment. That hides what the compiler found instead of fixing it. Take the comment out, then fix the error it was covering.`;
    const any = /(^|[^.\w$])any\b(?!\s*\()/.exec(code);
    if (any) return `${where(any.index + any[1].length)} uses the type any, which switches checking off for everything that value touches. Give the value its real type, or unknown and a test that narrows it.`;
    const sure = /[\w$)\]]!(?!=)/.exec(code);
    if (sure) return `${where(sure.index)} uses ! to tell the compiler that a value is there. Nothing checks that when the code runs. Test the value with an if, and the compiler follows.`;
    const allowed = casts[path];
    if (allowed) {
      // (import and re-export lines only: an exported function's body is code like any other)
      const noImports = code.replace(/^[ \t]*(?:import|export)\b[^;]*?\bfrom\s*['"][^'"\n]*['"]\s*;?|^[ \t]*export\s*\{[^}]*\}\s*;?/gm, blankAs);
      const cast = /\bas\s+(?!const\b)([\w$]+|[{(['"`<])/g;
      for (let m = cast.exec(noImports); m; m = cast.exec(noImports)) {
        if (allowed === true || !allowed.test(m[1])) return `${where(m.index)} uses "as" to tell the compiler what a value is. An "as" checks nothing when the code runs. Narrow the value with a test, or give it a type that is true.`;
      }
    }
  }
  return null;
};
const blankAs = (statement) => statement.replace(/\bas\b/g, '  ');

const NO_HANDLER = 'handler.ts has to export the function Lambda calls: export const handler = async (event) => { … }. Put that line back (Start over brings the starter back).';

const crashed = (r) => r?.status === 'crash';
const ITEM_FIELDS = ['deckId', 'index', 'known', 'review', 'updatedAt', 'userId'];
const fieldsOf = (item) => Object.keys(item || {}).sort().join(',');
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// --- Step: typed-handler ---

const HANDLER_PROBE = handlerProbe(`  const good = await put('probe-deck', { index: 2, known: ['s3'], review: [] }, CARLA);
  const saved = row(CARLA, 'probe-deck');
  const noBody = await put('probe-deck', undefined);
  const noDeck = await call({ method: 'PUT', path: '/progress', routeKey: 'PUT /progress', body: { index: 2, known: [], review: [] } });
  return { good, saved, noBody, noDeck, rows: table().length };`);

const checkHandler = ({ diagnostics, result, probe, files, kind }) => {
  if (kind !== 'run') return null; // a console line isn't compiled with the file: only a run is judged
  const types = typeErrors(diagnostics);
  if (types) return types;
  if (result?.error || !probe) return null;
  if (probe.noHandler) return NO_HANDLER;
  const shortcut = shortcutIn(files, ['handler.ts'], { casts: { 'handler.ts': true } });
  if (probe.good.status !== 200 || probe.saved?.index !== 2) return 'A good request should still be saved and answered with 200, as before.';
  for (const [r, what] of [[probe.noDeck, 'no deckId in its path'], [probe.noBody, 'no body']]) {
    if (crashed(r)) return `The type errors are gone, but a request with ${what} still crashes the function (${r.error}). ${shortcut || 'A crash is a 500 for the caller. Test for the missing value with an if, and return the 400 before the value is used.'}`;
    if (r.status !== 400) return `A request with ${what} was answered with ${r.status}. It should get a 400, and nothing should be saved.`;
    if (typeof r.body?.message !== 'string' || !r.body.message) return `The 400 for a request with ${what} should carry a message that says what is missing: reply(400, { message: … }).`;
  }
  if (probe.rows !== ITEMS.length + 1) return 'A request that got a 400 was saved anyway. Return the 400 before the PutCommand.';
  return shortcut || true;
};

// --- Step: validate ---

const BAD_BODIES = {
  'text that is not JSON': '{"index": 3, known: [',
  'the JSON text "hello"': '"hello"',
  'the JSON value null': 'null',
  'an index that is the text "3"': { index: '3', known: [], review: [] },
  'an index of -1': { index: -1, known: [], review: [] },
  'an index of 2.5': { index: 2.5, known: [], review: [] },
  'known as one text instead of a list': { index: 1, known: 's3', review: [] },
  'numbers in the known list': { index: 1, known: [1, 2], review: [] },
  'no review list': { index: 1, known: ['s3'] },
  'a number in the review list': { index: 1, known: [], review: ['s3', 7] },
  'an index that is null': { index: null, known: [], review: [] },
  'a JSON list instead of an object': [1, ['s3'], []],
};

const VALIDATE_PROBE = handlerProbe(`  const good = await put('probe-good', { index: 2, known: ['s3'], review: [] }, CARLA);
  const saved = row(CARLA, 'probe-good');
  const first = await put('probe-first', { index: 0, known: [], review: [] }, CARLA);
  const firstSaved = row(CARLA, 'probe-first');
  const sneaky = await put('probe-deck', { index: 1, known: ['s3'], review: [], userId: BEN, plan: 'pro', updatedAt: '1999-01-01T00:00:00.000Z' }, CARLA);
  const stored = table().filter((i) => i.deckId === 'probe-deck');
  const bad = {};
  const bodies = ${JSON.stringify(BAD_BODIES)};
  let n = 0;
  for (const [name, body] of Object.entries(bodies)) { n += 1; bad[name] = await put('bad-' + n, body); }
  const empty = await put('bad-empty', undefined);
  const numberSub = await put('probe-sub', { index: 0, known: [], review: [] }, 12345);
  return { good, saved, first, firstSaved, sneaky, stored, bad, empty, numberSub, rows: table().map((i) => i.deckId) };`);

const checkValidate = ({ diagnostics, result, probe, files, kind }) => {
  if (kind !== 'run') return null;
  const types = typeErrors(diagnostics);
  if (types) return types;
  if (result?.error || !probe) return null;
  if (probe.noHandler) return NO_HANDLER;
  if (crashed(probe.good)) return `A good request crashed the function: ${probe.good.error}.`;
  if (probe.good.status !== 200 || probe.saved?.index !== 2) return 'Good progress should still be saved and answered with 200.';
  if (crashed(probe.first)) return `Progress with an index of 0 and two empty lists crashed the function: ${probe.first.error}.`;
  if (probe.first.status !== 200 || probe.firstSaved?.index !== 0) return `Progress with an index of 0 (the first card) and two empty lists was answered with ${probe.first.status}. That is real progress: 0 is a whole number, and an empty list is a list of strings.`;
  // TODO 1 and 2: what isn't progress gets a 400
  for (const [name, r] of [...Object.entries(probe.bad), ['no body at all', probe.empty]]) {
    if (crashed(r)) return `A request with ${name} crashed the function (${r.error}). A crash is a 500 for the caller: it should be a 400.`;
    if (r.status !== 400) return `A request with ${name} was answered with ${r.status}. Only real progress should get past isProgressInput: everything else gets a 400.`;
  }
  if (probe.rows.some((deckId) => deckId.startsWith('bad-'))) return 'A request that got a 400 was saved anyway. Return the 400 before the PutCommand.';
  // TODO 4: only the checked fields are saved
  const [stored] = probe.stored;
  if (crashed(probe.sneaky)) return `A request with extra fields in its body crashed the function: ${probe.sneaky.error}.`;
  if (probe.sneaky.status !== 200 || !stored) return 'Extra fields in the body are no reason to refuse it: save the three checked fields and leave the rest out.';
  if (probe.stored.length > 1 || stored.userId !== CARLA) return 'A request from Carla was saved under Ben\'s ID, because its body had a userId of its own. The user comes from the token only: copy just the checked fields from the body (TODO 4).';
  if (stored.updatedAt === '1999-01-01T00:00:00.000Z') return 'The request chose its own updatedAt (1999). The function sets that field: copy only index, known and review from the body (TODO 4).';
  if (fieldsOf(stored) !== ITEM_FIELDS.join(',')) return `The saved item has fields the request made up: ${Object.keys(stored).filter((k) => !ITEM_FIELDS.includes(k)).join(', ')}. The guard checks three fields and says nothing about extra ones, so copy those three by name (TODO 4).`;
  // TODO 3: the claim is checked, not asserted
  if (crashed(probe.numberSub)) return `A token whose sub is a number crashed the function (${probe.numberSub.error}). Telling the compiler "as string" doesn't make it text. Test it with typeof, and answer 401 when it isn't.`;
  if (probe.numberSub.status !== 401) return `A token whose sub is the number 12345 was answered with ${probe.numberSub.status}. A user ID is text: when the claim is anything else, answer 401 and save nothing.`;
  if (probe.rows.includes('probe-sub')) return 'The 401 is right, but the progress was saved anyway. Return before the PutCommand.';
  // An "as" may open an unchecked object up for reading (Tutorial 1's way), not name the type one hopes for
  return shortcutIn(files, ['handler.ts'], { casts: { 'handler.ts': /^(Record|Partial|Unchecked|\{)/ } }) || true;
};

// --- Step: result-type ---

const FIELD_CASES = {
  index: { index: 'three', known: [], review: [] },
  known: { index: 1, known: 's3', review: [] },
  review: { index: 1, known: [], review: [7] },
};

const RESULTS_PROBE = handlerProbe(`  const good = await put('probe-deck', { index: 2, known: ['s3'], review: [] }, CARLA);
  const saved = row(CARLA, 'probe-deck');
  const fields = {};
  const cases = ${JSON.stringify(FIELD_CASES)};
  for (const [name, body] of Object.entries(cases)) fields[name] = await put('bad-' + name, body);
  const negative = await put('bad-negative', { index: -1, known: [], review: [] });
  const fraction = await put('bad-fraction', { index: 2.5, known: [], review: [] });
  const all = await put('bad-all', { index: -1, known: 5, review: null });
  const notJson = await put('bad-json', '{"index": 3, known: [');
  const badDeck = await put('Bad Deck!', { index: 1, known: [], review: [] });
  const numberSub = await put('bad-sub', { index: 0, known: [], review: [] }, 12345);
  return { good, saved, fields, negative, fraction, all, notJson, badDeck, numberSub, rows: table().map((i) => i.deckId) };`);

const names = (field, message) => new RegExp(`\\b${field}\\b`, 'i').test(message || '');

const checkResults = ({ diagnostics, result, probe, files, kind }) => {
  if (kind !== 'run') return null;
  const types = typeErrors(diagnostics);
  if (types) return diagnostics.some((d) => /never/.test(d.message)) ? `${types} The line that mentions never names a kind of failure that has no case yet.` : types;
  if (result?.error || !probe) return null;
  if (probe.noHandler) return NO_HANDLER;
  if (probe.good.status !== 200 || probe.saved?.index !== 2) return 'Good progress should still be saved and answered with 200.';
  for (const field of ['index', 'known', 'review']) {
    const r = probe.fields[field];
    if (crashed(r)) return `A body with a wrong ${field} crashed the function: ${r.error}.`;
    if (r.body?.code !== 'invalid_input') return `A body with a wrong ${field} was answered with ${r.status} and the code ${r.body?.code}. It is valid JSON, so the failure is invalid_input, with the field and the problem (TODO 1).`;
    if (r.status !== 422) return `An invalid_input failure should be answered with 422, not ${r.status} (TODO 2).`;
    if (!names(field, r.body?.message)) return `The 422 for a wrong ${field} should name the field in its message. It says: "${r.body?.message}".`;
  }
  if (new Set(['index', 'known', 'review'].map((field) => probe.fields[field].body.message)).size < 3) return `A wrong index, a wrong known and a wrong review should each get a message of their own. Two of them got the same one: "${probe.fields.known.body.message}". Each failure names the one field that is wrong.`;
  for (const [value, r] of [['-1', probe.negative], ['2.5', probe.fraction]]) {
    if (crashed(r)) return `A body with an index of ${value} crashed the function: ${r.error}.`;
    if (r.body?.code !== 'invalid_input' || !names('index', r.body?.message)) return `A body with an index of ${value} was answered with ${r.status}${r.body?.code ? ` and the code ${r.body.code}` : ''}. An index is a whole number, 0 or more: keep all three tests on it, and report the field index.`;
  }
  if (probe.all.body?.code !== 'invalid_input' || !names('index', probe.all.body?.message)) return 'When several fields are wrong, report the first one, in the order index, known, review.';
  if (probe.notJson.status !== 400 || probe.notJson.body?.code !== 'invalid_json') return 'Text that isn\'t JSON should still be an invalid_json failure, answered with 400.';
  if (probe.badDeck.status !== 404 || probe.numberSub.status !== 401) return 'Keep the other failures as they were: 404 for a deck that can\'t exist, 401 for a token without a text sub.';
  if (probe.rows.some((deckId) => deckId.startsWith('bad-') || deckId === 'Bad Deck!')) return 'A request that failed was saved anyway.';
  return shortcutIn(files, ['handler.ts'], { casts: { 'handler.ts': true } }) || true;
};

// --- Step: repository ---

const REPOSITORY_PROBE = `${PROBE_HEAD}
if (typeof mod.Repository !== 'function' || !mod.db) return { missing: true };
fresh();
try {
  const progress = new mod.Repository(mod.db, 'StudyProgress');
  const decks = new mod.Repository(mod.db, 'Decks');
  const one = await progress.get({ userId: ANA, deckId: 'exam-traps' });
  const none = await progress.get({ userId: ANA, deckId: 'no-such-deck' });
  const made = { deckId: 'probe-deck', title: 'Probe', cards: 3 };
  let deck; let deckList; let other = null; let putBack = null;
  try {
    deck = await decks.get({ deckId: 'aws-basics' });
    await decks.put(made);
    // Read straight away: a put() that doesn't wait for its command hasn't saved anything yet
    putBack = (practice.aws().dynamodb.Decks || []).find((d) => d.deckId === 'probe-deck') || null;
    deckList = await decks.listBy('deckId', 'aws-basics');
  } catch (e) { other = ((e && e.name) || 'Error') + ': ' + ((e && e.message) || e); }
  const anas = await progress.listBy('userId', ANA);
  const bens = await progress.listBy('userId', BEN);
  const nobody = await progress.listBy('userId', 'nobody');
  const ids = (items) => (Array.isArray(items) ? items.map((i) => i && i.deckId) : items === undefined ? 'undefined' : items);
  return {
    one: one === undefined ? 'undefined' : one, none: none === undefined ? 'undefined' : none, deck: deck === undefined ? 'undefined' : deck,
    made, putBack, other, deckList: ids(deckList), anas: ids(anas), bens: ids(bens), nobody: ids(nobody), commands: practice.aws().calls.map((c) => c.command),
  };
} catch (e) {
  return { crashed: ((e && e.name) || 'Error') + ': ' + ((e && e.message) || e) };
} finally { back(); }`;

const checkRepository = ({ diagnostics, result, probe, files, kind }) => {
  if (kind !== 'run') return null;
  const types = typeErrors(diagnostics);
  if (types) return types;
  // The two "as" in the class are the promises it has to make; anything else that silences the compiler isn't
  const shortcut = shortcutIn(files, ['repository.ts']);
  if (result?.error) return shortcut ? `The program stopped with an error the compiler would have caught (the console shows it). ${shortcut}` : null;
  if (!probe) return null;
  if (probe.missing) return 'Keep the two exports: export class Repository and export const db. The function imports both.';
  if (probe.crashed) return `Using the repository on a fresh table failed: ${probe.crashed}.`;
  if (probe.one === 'undefined' || probe.one === null) return 'get() found nothing for a key that is in the table. Send a GetCommand with the table and the key, and return the Item from its answer (TODO 1).';
  if (probe.one.deckId !== 'exam-traps' || probe.one.index !== 1) return 'get() should return the whole item with that key.';
  if (probe.none !== 'undefined') return 'get() should return undefined when no item has that key: the answer to a GetCommand has no Item then.';
  if (probe.other || probe.deck?.title !== 'AWS basics') return `A second repository, over the Decks table (its key is just deckId), ${probe.other ? `failed (${probe.other})` : 'didn\'t find the aws-basics deck'}. Use the table and the key the repository was given, nothing fixed.`;
  if (!same(probe.putBack, probe.made)) return 'put() should save the whole item with a PutCommand, and wait for it: await this.db.send(…). Without the await, put() says it is done before anything is saved (TODO 2).';
  if (probe.commands.includes('ScanCommand')) return 'listBy() read the whole table with a Scan. Ask DynamoDB for the one partition with a QueryCommand, so it reads only those items.';
  if (!same(probe.anas, ['aws-basics', 'exam-traps'])) return `listBy('userId', …) should return that person's items, sorted by deck: it returned ${JSON.stringify(probe.anas)} for Ana (TODO 3).`;
  if (!same(probe.bens, ['aws-basics']) || !same(probe.nobody, [])) return 'listBy() should return only the items whose key attribute has that value, and an empty list when there are none.';
  if (!same(probe.deckList, ['aws-basics'])) return `listBy('deckId', 'aws-basics') on the Decks table should find that one deck: it returned ${JSON.stringify(probe.deckList)}. The expression has to use the name it was given ('#key': name), not a fixed attribute.`;
  const want = ['aws-basics: card 4, 2 known', 'no-such-deck: nothing saved', 'decks: aws-basics, exam-traps'];
  const missing = want.find((line) => !result.stdout.includes(line));
  if (missing) return `The class works. The program under it should now print "${missing}".`;
  return shortcut || true;
};

// --- Step: whole-api ---

const WHOLE_PROBE = handlerProbe(`  const anaList = await list(ANA);
  const benList = await list(BEN);
  const one = await getOne('exam-traps', ANA);
  const missing = await getOne('no-such-deck', ANA);
  const notMine = await getOne('exam-traps', BEN);
  const saved = await put('probe-deck', { index: 2, known: ['s3'], review: ['ec2'] }, CARLA);
  const stored = row(CARLA, 'probe-deck');
  const unknownRoute = await call({ method: 'DELETE', path: '/progress', routeKey: 'DELETE /progress' });
  const badField = await put('bad-field', { index: 1, known: 's3', review: [] });
  const numberSub = await list(12345);
  return { anaList, benList, one, missing, notMine, saved, stored, unknownRoute, badField, numberSub };`);

const checkWhole = ({ diagnostics, result, probe, files, invoke, kind }) => {
  if (kind !== 'run') return null;
  const types = typeErrors(diagnostics);
  if (types) return types;
  if (result?.error || !probe) return null;
  // No handler in what was run: handler.ts lost its export, or the other editor's button was pressed
  if (probe.noHandler) return invoke ? NO_HANDLER : 'No type errors. To try the function, use the first editor\'s button: Test with the sample event.';
  const { anaList, benList, one, missing, notMine, saved, stored, unknownRoute } = probe;
  const ids = (r) => (Array.isArray(r.body) ? r.body.map((d) => d.deckId) : null);
  if (crashed(anaList)) return `GET /progress crashed the function: ${anaList.error}.`;
  if (anaList.status !== 200 || !same(ids(anaList), ['aws-basics', 'exam-traps']) || !same(ids(benList), ['aws-basics'])) return 'GET /progress should answer 200 with the caller\'s own decks, as it did.';
  if (anaList.body.some((d) => 'userId' in d) || 'userId' in (saved.body || {})) return 'The answers still carry each item\'s userId. The compiler allows it, because a ProgressItem has everything a SavedProgress has. Build the answer without it (TODO 1).';
  if (crashed(one)) return `GET /progress/{deckId} crashed the function (${one.error}). The route needs its entry in routes (TODO 2).`;
  if (one.status !== 200 || one.body?.deckId !== 'exam-traps' || one.body?.index !== 1) return `GET /progress/exam-traps should answer 200 with Ana's progress in that deck. It answered ${one.status}.`;
  if ('userId' in one.body) return 'GET /progress/{deckId} answers with the item\'s userId. Pass the item through toSaved, like the other routes.';
  if (missing.status !== 404 || missing.body?.code !== 'not_found') return `A deck with no saved progress should be a not_found failure (404). It was answered with ${missing.status}.`;
  if (notMine.status !== 404) return 'Ben asked for a deck that only Ana has progress in, and didn\'t get a 404. Look the item up with the caller\'s userId and the deck.';
  if (crashed(unknownRoute)) return `A request for a route that isn't in routes (DELETE /progress) crashed the function: ${unknownRoute.error} (TODO 3).`;
  if (unknownRoute.status !== 404 || unknownRoute.body?.code !== 'not_found') return `A route that isn't in routes (DELETE /progress) should be a not_found failure (404). It was answered with ${unknownRoute.status}.`;
  if (/\bas\s+RouteKey\b/.test(bareCode(files?.['handler.ts']))) return 'It works, but handler.ts still says "as RouteKey": a promise the compiler can\'t check. A type guard (key is RouteKey) proves it instead (TODO 3).';
  if (saved.status !== 200 || stored?.userId !== CARLA || fieldsOf(stored) !== ITEM_FIELDS.join(',')) return 'PUT /progress/{deckId} should still save the item under the caller\'s ID and answer 200.';
  if (probe.badField.status !== 422 || probe.numberSub.status !== 401) return 'Keep the failures as they were: 422 for a wrong field, 401 for a token without a text sub.';
  return shortcutIn(files, ['handler.ts', 'api-types.ts'], { casts: { 'handler.ts': true } }) || true;
};

// --- Step: rename ---

const RENAME_PROBE = clientProbe(`  const saved = await mod.api.saveProgress('probe-deck', { position: 5, known: ['s3'], review: [] });
  const stored = row(ANA, 'probe-deck');
  const fetched = await mod.api.getProgress('probe-deck');
  let line;
  try { line = mod.scoreLine({ deckId: 'x', position: 2, known: ['a'], review: [], updatedAt: 'now' }); } catch (e) { line = 'crashed: ' + e.message; }
  return { saved, stored, fetched, line };`);

// end-to-end.ts ends with the export the checks use. Without it, say so (pressing another file's button looks the same).
const END_TO_END_EXPORT = /export\s*\{[^}]*\bapi\b[^}]*\bscoreLine\b|export\s*\{[^}]*\bscoreLine\b[^}]*\bapi\b/;
const notEndToEnd = (files, then) => (END_TO_END_EXPORT.test(bareCode(files?.['end-to-end.ts']))
  ? `No type errors. Now press Run end-to-end.ts (the first editor) ${then}.`
  : 'end-to-end.ts has lost its last line, which the check needs: export { api, handler, createClient, scoreLine };');

const checkRename = ({ diagnostics, result, probe, files, kind }) => {
  if (kind !== 'run') return null;
  if (diagnostics?.length) {
    const byFile = {};
    for (const d of diagnostics) (byFile[d.file] = byFile[d.file] || []).push(d.line);
    const where = Object.entries(byFile).map(([file, lines]) => `${file} (line${lines.length === 1 ? '' : 's'} ${[...new Set(lines)].join(', ')})`).join(', ');
    return `The compiler found ${diagnostics.length} place${diagnostics.length === 1 ? '' : 's'} that no longer agree${diagnostics.length === 1 ? 's' : ''} with api-types.ts: ${where}. That list is the whole job: fix each line and run again.`;
  }
  if (result?.error || !probe) return null;
  if (probe.wrongFile) return notEndToEnd(files, 'to try the page and the function together');
  const { saved, stored, fetched, line } = probe;
  const shortcut = shortcutIn(files, ['end-to-end.ts', 'api-types.ts', 'client.ts', 'handler.ts'], { casts: { 'end-to-end.ts': true, 'handler.ts': true } });
  if (shortcut) return shortcut;
  if (!saved.ok && /\bindex\b/.test(saved.error?.message || '')) return 'It all works, with index. Now make the change: in api-types.ts, rename index to position in SavedProgress. Then run again and follow the compiler.';
  if (!saved.ok) return `The API refused progress sent with position (${saved.error?.code}: ${saved.error?.message}).`;
  if (saved.value?.position !== 5 || 'index' in saved.value) return 'The API accepted position but didn\'t answer with it. The answer should have position, and no index.';
  if (stored?.position !== 5 || 'index' in stored) return 'The item in the table should be saved with position, not index.';
  if (!fetched.ok || fetched.value?.position !== 5) return 'GET /progress/{deckId} should answer with the position that was just saved.';
  if (line !== 'card 3 · 1 known · 0 to review') return `scoreLine() in client.ts should read position: for position 2 it returned "${line}".`;
  if (!result.stdout.includes('saved: card 4 · 2 known · 1 to review')) return 'end-to-end.ts should print "saved: card 4 · 2 known · 1 to review": it saves position 3.';
  return true;
};

// --- Step: old-data ---

// The check's copy of the table has one more item from before the rename, in a
// deck the learner's own runs never touch: a fix has to work for any old item.
const OLDER = { userId: ANA, deckId: 'kms-keys', index: 5, known: ['cmk'], review: ['grant', 'alias'], updatedAt: '2026-11-19T09:30:00.000Z' };
const OLD_DATA_AWS = { ...AWS, dynamodb: { ...AWS.dynamodb, StudyProgress: { ...AWS.dynamodb.StudyProgress, items: [...ITEMS, OLDER] } } };
const ANAS_OLD = [...ITEMS, OLDER].filter((i) => i.userId === ANA);

const OLD_DATA_PROBE = clientProbe(`  const listed = await mod.api.listProgress();
  const old = await mod.api.getProgress('exam-traps');
  const saved = await mod.api.saveProgress('probe-deck', { position: 6, known: [], review: ['s3'] });
  const stored = row(ANA, 'probe-deck');
  return { listed, old, saved, stored };`, OLD_DATA_AWS);

const checkOldData = ({ diagnostics, result, probe, files, kind }) => {
  if (kind !== 'run') return null;
  const types = typeErrors(diagnostics);
  if (types) return types;
  if (result?.error || !probe) return null;
  if (probe.wrongFile) return notEndToEnd(files, 'to see what the page gets');
  const { listed, old, saved, stored } = probe;
  if (!listed.ok || !Array.isArray(listed.value) || listed.value.length !== ANAS_OLD.length) return 'GET /progress should still answer with all of Ana\'s decks.';
  const decks = [...listed.value].sort((a, b) => (a.deckId === 'exam-traps' ? -1 : b.deckId === 'exam-traps' ? 1 : 0));
  const was = (deckId) => ANAS_OLD.find((i) => i.deckId === deckId)?.index;
  const named = (deckId) => (deckId === OLDER.deckId ? `${deckId} (another old item, which the check added)` : deckId);
  const lost = decks.find((d) => typeof d.position !== 'number');
  if (lost) return `${named(lost.deckId)} was saved before the rename, and still comes back without a position. The compiler said nothing, because the repository still claims that every item is a ProgressItem. Describe what the table really holds (TODO 1), then follow the errors.`;
  const wrong = decks.find((d) => d.position !== was(d.deckId));
  if (wrong) return `${named(wrong.deckId)} was saved with index ${was(wrong.deckId)}, so its position should be that number, not ${wrong.position}.`;
  const leaky = decks.find((d) => 'index' in d || 'userId' in d);
  if (leaky) return `The answer for ${named(leaky.deckId)} still carries ${'index' in leaky ? 'the old index next to position' : 'the userId'}. SavedProgress has no such field, and a type never removes one: leave it out when you build the answer.`;
  if (!old.ok || old.value?.position !== 1 || 'index' in old.value) return 'GET /progress/exam-traps should answer with position 1 (its old index), and no index.';
  if (!saved.ok || saved.value?.position !== 6 || stored?.position !== 6 || 'index' in (stored || {})) return 'New progress should still be saved and answered with position, and without an index.';
  if (!result.stdout.includes('exam-traps: card 2 · 1 known · 0 to review')) return 'The API is right. end-to-end.ts should now print "exam-traps: card 2 · 1 known · 0 to review".';
  return shortcutIn(files, ['handler.ts', 'end-to-end.ts'], { casts: { 'handler.ts': true, 'end-to-end.ts': true } }) || true;
};

// ---------------------------------------------------------------------------
// The tutorial
// ---------------------------------------------------------------------------

const tutorial = {
  slug: 'typed-api',
  number: 4,
  title: 'A typed API, end to end',
  situation: 'Someone renamed one field in the study tracker\'s page: `index` became `position`. The API went on answering with `index`. Nothing crashed and nothing was logged: for a week every deck said "card NaN" and started over at the first card. You rebuild the API in TypeScript so the page, the function and the table share one set of types, and the next rename is a list of compiler errors instead of a week of wrong answers.',
  level: 'Advanced',
  hours: 7,
  free: false,
  skills: ['typed Lambda handlers', 'unknown and type guards', 'Result types', 'exhaustive switch', 'generic classes', 'keyof and indexed access types', 'Pick, Omit, Partial, Record', 'shared types'],
  aws: ['AWS Lambda', 'Amazon API Gateway', 'Amazon DynamoDB', 'Amazon Cognito', 'AWS CDK'],
  overview: 'You\'ll write the study tracker\'s Lambda function in TypeScript, one border at a time: types for the event API Gateway sends, a request body that is checked before it gets a type, failures as data that the compiler can count, and a small generic repository over DynamoDB. Then you\'ll put the shapes the page and the function agree on in one shared file, rename a field, and watch the compiler list every line on both sides. Last, you\'ll meet the one border it can\'t see: data that was saved before the rename.',
  steps: [
    {
      id: 'the-incident',
      kind: 'read',
      runtime: 'node',
      lang: 'ts',
      title: 'A rename nobody saw',
      minutes: 8,
      body: `The study tracker has three parts, and data crosses a border between each pair:

\`\`\`text
page (browser)  ── JSON ──▶  function (Lambda)  ── items ──▶  table (DynamoDB)
\`\`\`

Last month someone tidied the page's code and renamed one field. \`index\`, the card a person has reached in a deck, became \`position\`. The function wasn't changed: it went on answering with \`index\`. Run what the page did next:

\`\`\`ts
const saved = JSON.parse('{ "deckId": "aws-basics", "index": 3 }');
\`card \${saved.position + 1}\`
\`\`\`

No error. In JavaScript, reading a field that isn't there gives \`undefined\`, and \`undefined + 1\` is \`NaN\` ("not a number"). Every deck showed "card NaN" and started over at the first card. It took a week of confused messages before anyone connected them to a one-word change.

### Why TypeScript didn't catch it

The page was already TypeScript: you converted it in Tutorial 1. But look how the function's answer got into the page: through \`JSON.parse\`. Its result has the type \`any\`, the type that switches checking off. The page's types described what the page *hoped* to receive. Nothing connected them to what the function really sent.

The same is true at every border:

| Border | What arrives | What the compiler knows about it |
|---|---|---|
| Page → function | the request body, as text | nothing |
| Function ↔ table | items, written by any version of the code | nothing |
| Function → page | the response body, as text | nothing |

Types are removed when TypeScript is compiled. When the code runs there is only JavaScript, and data from outside is whatever it is.

### The plan

**End to end** means from one end of that path to the other. You'll rebuild the function in TypeScript, one border at a time:

1. **The event**: types for what Amazon API Gateway hands the function.
2. **The body**: treat it as unknown, check it, and only then give it a type.
3. **Failures**: every way a request can fail, as data the compiler can count.
4. **The table**: a small typed layer over Amazon DynamoDB.
5. **The contract**: one file of types that the page and the function both import.

Then you'll make the same rename again. This time the compiler lists every line that has to change, on both sides, before anything is deployed. And you'll meet the one border it can't see.`,
      scenario: account,
    },
    {
      id: 'typed-events',
      kind: 'read',
      title: 'What API Gateway hands your function',
      minutes: 10,
      body: `When a request arrives, API Gateway turns it into one JavaScript object, the **event**, and calls your function with it. The study tracker's API is an **HTTP API** (API Gateway's simpler, cheaper kind of API, the one Tutorial 3 deployed). A request to save progress arrives like this, with most fields left out:

\`\`\`json
{
  "version": "2.0",
  "routeKey": "PUT /progress/{deckId}",
  "rawPath": "/progress/aws-basics",
  "headers": { "content-type": "application/json" },
  "requestContext": {
    "authorizer": { "jwt": { "claims": { "sub": "f81a2c3e-…" }, "scopes": null } }
  },
  "pathParameters": { "deckId": "aws-basics" },
  "body": "{\\"index\\":4,\\"known\\":[\\"s3\\",\\"lambda\\"],\\"review\\":[\\"iam-role\\"]}",
  "isBase64Encoded": false
}
\`\`\`

- \`version\` is the **payload format version**: \`2.0\` is the current shape of this object.
- \`routeKey\` is the method and the path of the route, as written in the CDK stack.
- \`claims\` is what the sign-in token said, after the API's **JWT authorizer** checked it (a JWT, JSON Web Token, is the signed token Amazon Cognito gives a person who signs in). \`sub\`, short for subject, is the person's ID.
- \`body\` is **text**. API Gateway doesn't parse it for you.

### Types for the event

Nobody should type that shape out by hand. The package \`@types/aws-lambda\` describes the events of the AWS services that can call a function. It contains only types, so you install it as a development dependency and import from it with \`import type\`, an import that can only bring in types and that the compiler removes completely:

\`\`\`text
import type { APIGatewayProxyEventV2WithJWTAuthorizer, APIGatewayProxyStructuredResultV2 } from 'aws-lambda';
\`\`\`

| Type | What it describes |
|---|---|
| \`APIGatewayProxyEventV2WithJWTAuthorizer\` | the event of an HTTP API route (format 2.0) that has a JWT authorizer |
| \`APIGatewayProxyStructuredResultV2\` | the answer: \`statusCode\`, \`headers\` and \`body\`, which is text again |

> The import says \`'aws-lambda'\`, and the package you install is \`@types/aws-lambda\`. There is also an unrelated package called \`aws-lambda\`. You don't need it.

### What the types know that you might forget

Two lines of the event type:

\`\`\`text
pathParameters?: { [name: string]: string | undefined };
body?: string;
\`\`\`

Both end in \`?\`, "may be missing". The first type reads: an object with any number of properties, whatever their names, each one a \`string\` or \`undefined\`. A route with no \`{…}\` in its path has no \`pathParameters\`, and a request can arrive without a body. One event type serves every route, so it can promise neither. The JavaScript version of the function read \`event.pathParameters.deckId\` and never asked.

The type of the answer catches a mistake too. With format 2.0, a function that returns an object without a \`statusCode\` isn't an error for API Gateway: it answers 200 and sends the whole object as the body. So \`return { status: 404 }\`, with one wrong word, tells every caller "200 OK". Typed, that line doesn't compile: \`'status' does not exist in type 'APIGatewayProxyStructuredResultV2'\`.`,
    },
    {
      id: 'typed-handler',
      kind: 'try',
      runtime: 'node',
      title: 'A typed handler, and what it finds',
      minutes: 15,
      body: `\`handler.ts\` is the function that saves progress, moved over from JavaScript with one change: the event and the answer have types.

\`\`\`text
export const handler = async (event: APIGatewayProxyEventV2WithJWTAuthorizer): Promise<APIGatewayProxyStructuredResultV2> => {
\`\`\`

Read it as: \`handler\` takes one event of that type, and promises an answer of that type. It's the function Lambda calls: the one the file exports under the name the stack was given (\`index.handler\` in Tutorial 3).

Press **Test with the sample event**. The function works, and the compiler has found two lines that only work because nothing is missing from the sample event. Without a body, the function would crash. A crash is a **500** for the caller ("something broke on our side"), when the honest answer is a **400** ("your request is wrong").

Look at \`env('TABLE_NAME')\` too. \`process.env.TABLE_NAME\` has the type \`string | undefined\`, so a small function checks it once, when the file loads, and the rest of the code gets a plain \`string\`.

> **No shortcuts.** There are ways to make an error go away without fixing anything: a \`!\` after a value ("trust me, it's there"), an \`as string\`, the type \`any\`, or a \`// @ts-ignore\` comment above the line. Each one silences the compiler and leaves the crash where it was. The practice steps in this tutorial turn those answers down, and say which line.`,
      task: 'Fix both type errors, so that a request with no `deckId` in its path, or with no body, gets a **400** with a `message` instead of crashing the function. Good requests are still saved and answered with 200. **Zero type errors**, and none of them silenced: no `!`, `as`, `any` or `// @ts-ignore`.',
      hint: 'Each error names a value that may be `undefined`. Read the deck with optional chaining, `event.pathParameters?.deckId`, then test it: `if (!deckId) return reply(400, { message: \'…\' });`. After that `if`, TypeScript knows `deckId` is a `string`. The body needs the same kind of test, before `JSON.parse` reads it.',
      solution: HANDLER_SOLUTION,
      files: [{ path: 'handler.ts', starter: HANDLER_STARTER, invoke: { event: PUT_EVENT, timeout: 10 } }],
      scenario: account,
      probe: HANDLER_PROBE,
      check: checkHandler,
      success: 'Two crashes became two clear answers, and you found them without sending a single bad request. The compiler stayed silent about a third problem, though. In an editor, hover over `progress`: its type is `any`. That\'s next.',
    },
    {
      id: 'unknown-body',
      kind: 'read',
      runtime: 'node',
      lang: 'ts',
      title: 'The body is a stranger',
      minutes: 12,
      body: `The handler compiles now, and this line is why it still can't be trusted:

\`\`\`text
const progress = JSON.parse(event.body);   // progress: any
\`\`\`

\`JSON.parse\` can return anything, so its type is **\`any\`**: "don't check this". And \`any\` spreads. The item built from it is unchecked, and so is everything the item touches. Run what the function does with a hostile body:

\`\`\`ts
const body = JSON.parse('{ "index": "four", "known": "s3", "userId": "someone-else", "plan": "pro" }');
const item = { userId: 'ana', deckId: 'aws-basics', ...body, updatedAt: 'now' };
item
\`\`\`

\`index\` is text, \`known\` isn't a list, and because \`...body\` comes after \`userId\`, the request's own \`userId\` replaced the real one. The request chose whose progress to overwrite.

### \`unknown\`: checked before use

You met **\`unknown\`** in Tutorial 1. It also accepts any value, but lets you do nothing with it until you've narrowed it. A function that returns \`unknown\` makes every caller check:

\`\`\`text
function readJson(text: string | undefined): unknown { … }

const body = readJson(event.body);
body.index     // error TS18046: 'body' is of type 'unknown'.
\`\`\`

A **type guard** does the checking. Say \`ProgressInput\` is an interface for what the page should send: \`{ index: number; known: string[]; review: string[] }\`. Its guard is a function whose return type is \`value is ProgressInput\`. Where it returns \`true\`, the compiler treats the value as a \`ProgressInput\` from then on.

### Reading the properties of an unknown object

Inside the guard there's a practical problem. After \`typeof value === 'object' && value !== null\`, the type is \`object\`, and \`value.index\` is still an error: an \`object\` isn't known to have an \`index\`. Three small tools build a type that says "it may have these properties, and I know nothing about their values". In the table, \`T\` stands for any type:

| Piece | Means | For \`ProgressInput\` |
|---|---|---|
| \`keyof T\` | the names of T's properties, as a union | \`'index' \\| 'known' \\| 'review'\` |
| \`Record<Keys, Type>\` | an object whose keys are \`Keys\`, each holding a \`Type\` | each of the three: \`unknown\` |
| \`Partial<T>\` | T with every property optional | each of the three may be missing |

\`\`\`text
type Unchecked<T> = Partial<Record<keyof T, unknown>>;

const body: Unchecked<ProgressInput> = value;   // { index?: unknown; known?: unknown; review?: unknown }
typeof body.index === 'number'                    // allowed, and it narrows body.index
\`\`\`

\`Unchecked<T>\` is **generic**, like the \`collect\` helper in Tutorial 2: it works for any type, and follows that type when a field is added.

### Copy what you checked, and nothing else

The guard proves that three properties are right. It says nothing about extra ones: an object with a \`plan\` or a \`userId\` on top still passes. So after the guard, build the item from the checked properties **by name**. A spread (\`...body\`) copies everything that arrived.

### One more stranger: the claims

\`claims.sub\` has the type \`string | number | boolean | string[]\`, because a token's claims can be any of those. A user ID is text. Don't tell the compiler so with \`as string\`: test it with \`typeof\`, and answer **401** ("we don't know who you are") when it isn't.`,
      scenario: account,
    },
    {
      id: 'validate',
      kind: 'try',
      runtime: 'node',
      title: 'Check the body before you trust it',
      minutes: 25,
      body: `\`handler.ts\` now has two interfaces. \`ProgressInput\` is what the page sends. \`ProgressItem\` is what the table keeps: \`extends ProgressInput\` means "everything in ProgressInput, and these three too".

Press **Test with the sample event** before you change anything. Now that the item has a type, the compiler can check the line that builds it, and it has found something about \`userId\`.

\`Number.isInteger\` is \`true\` only for whole numbers:

\`\`\`ts
[Number.isInteger(4), Number.isInteger(2.5), Number.isInteger('4')]
\`\`\``,
      task: 'Finish the four TODOs. Text that isn\'t JSON, and JSON that isn\'t progress (`index` a whole number of 0 or more, `known` and `review` lists of strings), get a **400**. A token whose `sub` isn\'t text gets a **401**. The saved item holds the six fields of `ProgressItem`: anything else the request sent is left out, not refused. **Zero type errors**, and none of them silenced: no `any`, `!`, `// @ts-ignore` or `as string`.',
      hint: 'TODO 1: put the `JSON.parse` inside `try { … } catch { return undefined; }`. TODO 2: start with `if (typeof value !== \'object\' || value === null) return false;`, then `const body: Unchecked<ProgressInput> = value;` lets you test each property: `typeof body.index === \'number\'`, `Number.isInteger(body.index)`, `body.index >= 0`, and `isStringArray` for the two lists. TODO 3: an `if` on `typeof userId` that returns a 401, before the item is built. TODO 4: name the three fields (`index: body.index`, and so on) where `...body` was.',
      solution: VALIDATE_SOLUTION,
      files: [{ path: 'handler.ts', starter: VALIDATE_STARTER, invoke: { event: PUT_EVENT, timeout: 10 } }],
      scenario: account,
      probe: VALIDATE_PROBE,
      check: checkValidate,
      success: 'The tests sent broken JSON, text where a number belongs, numbers in a list of ids, and a request carrying its own `userId`, its own date and a made-up `plan`. All were turned away or ignored, and the table holds exactly the six fields you named. Past the guard, the compiler knows `body` is a `ProgressInput`, because you proved it.',
    },
    {
      id: 'errors-as-data',
      kind: 'read',
      runtime: 'node',
      lang: 'ts',
      title: 'Failures as data: the Result type',
      minutes: 12,
      body: `The handler answers a bad request with \`return reply(400, …)\`. That works while everything happens inside the handler. Real functions are split into helpers, and a \`return\` inside a helper only leaves the helper: it can't end the handler. The usual way out is to \`throw\`:

\`\`\`text
function parseProgress(text: string | undefined): ProgressInput {
  …
  throw new Error('index must be a whole number');
}
\`\`\`

That first line says the function returns a \`ProgressInput\`. It doesn't say that it can fail, or how. The compiler never checks that a thrown error is caught, and inside \`catch (err)\` the error is \`unknown\`: you're back to guessing.

### Put the failure in the return type

A **Result** is a value that is either a success or a failure, and says which:

\`\`\`ts
type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };

function half(n: number): Result<number, string> {
  return n % 2 === 0 ? { ok: true, value: n / 2 } : { ok: false, error: \`\${n} is odd\` };
}
[half(10), half(7)]
\`\`\`

It's a discriminated union, like the commands in Tutorial 2, told apart by \`ok\`. \`T\` and \`E\` are type parameters: the type of the value and the type of the error. The compiler now insists that a caller looks before using it:

\`\`\`text
const r = half(10);
r.value            // error: 'value' doesn't exist on the failure shape
if (r.ok) r.value  // fine: inside the if, r is the success shape
\`\`\`

### Every failure, listed

For \`E\`, the API uses a union of its own, one shape per way a request can fail:

\`\`\`text
type Failure =
  | { kind: 'unauthorized' }
  | { kind: 'not_found'; what: string }
  | { kind: 'invalid_json' }
  | { kind: 'invalid_input'; field: keyof ProgressInput; problem: string };
\`\`\`

\`field: keyof ProgressInput\` means a failure can only name a field that exists: \`'index'\`, \`'known'\` or \`'review'\`. A typo there is a compile error.

One function, \`explain\`, turns a failure into a status code, with a \`switch\` that must handle every kind (the \`never\` line from Tutorial 2):

| Kind | Status | Tells the caller |
|---|---|---|
| \`unauthorized\` | 401 | we don't know who you are |
| \`not_found\` | 404 | there's no such thing here |
| \`invalid_json\` | 400 | the body isn't a JSON object |
| \`invalid_input\` | 422 | it is JSON, but a field has a wrong value |

Add a fifth kind next year, and \`explain\` stops compiling until someone decides its status. No failure can slip through as a 500 by accident.

### Passing a failure along

A helper's failure is already a valid Result for its caller, so handing it up takes one line:

\`\`\`text
const input = parseProgress(event.body);
if (!input.ok) return input;      // the failure goes up, unchanged
input.value                        // from here on: a checked ProgressInput
\`\`\`

> **When to still throw.** For things no request causes and no caller can fix: a missing environment variable, a bug. Let those crash, so they show up in the logs as errors. A Result is for the failures you expect.`,
      scenario: account,
    },
    {
      id: 'result-type',
      kind: 'try',
      runtime: 'node',
      title: 'Say which field is wrong',
      minutes: 20,
      body: `\`handler.ts\` has been rearranged around \`Result\`. Read it from the bottom up:

- \`handler\` calls \`saveProgress\`, then answers 200 with the value, or lets \`explain\` turn the failure into a status and a message.
- \`saveProgress\` asks three questions in a row: who is this (\`signedInUser\`), which deck (\`deckOf\`), what progress (\`parseProgress\`). Each returns a Result, and the first failure is handed straight up.
- \`ok(value)\` and \`fail(error)\` build the two shapes. \`fail\` returns a \`Result<never, Failure>\`: a failure holds no value, and \`never\`, the type that has no values, fits wherever a value type is expected. So one \`fail\` works for every kind of Result.

Two TODOs are left, and the compiler has already found one of them: press **Test with the sample event**.`,
      task: 'Make `parseProgress` say **which** field is wrong: an `invalid_input` failure with the `field` and the `problem`, checking `index`, then `known`, then `review`. Then give `invalid_input` its case in `explain`: status **422**, with a message that names the field. **Zero type errors**, and none of them silenced: no `any`, `as`, `!` or `// @ts-ignore`.',
      hint: 'TODO 1: split the one `if` into three, in the order `index`, `known`, `review`. The first keeps all three tests on `index` and returns `fail({ kind: \'invalid_input\', field: \'index\', problem: \'must be a whole number, 0 or more\' })`; the other two test with `isStringArray`. TODO 2: a `case \'invalid_input\':` like the three above it. Inside that case, `failure.field` and `failure.problem` exist: build the message from them.',
      solution: RESULTS_SOLUTION,
      files: [{ path: 'handler.ts', starter: RESULTS_STARTER, invoke: { event: PUT_EVENT, timeout: 10 } }],
      scenario: account,
      probe: RESULTS_PROBE,
      check: checkResults,
      success: 'Send `{"index": 2, "known": "s3"}` now and the answer is a 422 that says `known must be a list of card ids`: whoever is debugging the page will know what to fix. And the `never` line is quiet again, which means every kind of failure has a status.',
    },
    {
      id: 'generic-repository',
      kind: 'read',
      title: 'A typed door to the table',
      minutes: 15,
      body: `The handler talks to DynamoDB through the document client (\`DynamoDBDocumentClient\`, the part of the SDK that takes and returns plain JavaScript objects). Its types are loose: an item is "an object with any properties". They have to be. A DynamoDB table fixes only its key attributes. Everything else is whatever each item was written with.

So these all compile, and all go wrong when they run:

\`\`\`text
new GetCommand({ TableName: TABLE, Key: { userId } })                 // half the key: DynamoDB refuses
new GetCommand({ TableName: TABLE, Key: { user: userId, deckId } })   // a wrong name: refused too
const out = await db.send(…);  out.Item?.indx                         // a typo: undefined
\`\`\`

A **repository** is a small class that stands between your code and one table. It is the only place that knows the table's name and builds commands. Give it types, and those three mistakes stop compiling.

### Two type parameters

\`\`\`text
class Repository<Item extends object, KeyName extends keyof Item & string> { … }

const progress = new Repository<ProgressItem, 'userId' | 'deckId'>(db, 'StudyProgress');
\`\`\`

- \`Item\` is what one item looks like. \`extends object\` is a **constraint**: any type will do, as long as it's an object type.
- \`KeyName\` says which of the item's properties make up the **primary key**: the partition key, and the sort key when the table has one. Its constraint, \`keyof Item & string\`, means "the name of one of Item's properties, and a \`string\`" (\`&\` between two types means both at once). Write \`'user'\` there and the line doesn't compile: a \`ProgressItem\` has no \`user\`.

### What each method promises

| Method | Its types | In plain words |
|---|---|---|
| \`get(key)\` | \`key: Pick<Item, KeyName>\`, returns \`Item \\| undefined\` | the whole key and nothing more; maybe nothing is found |
| \`put(item)\` | \`item: Item\` | a complete item |
| \`listBy(name, value)\` | \`name: Name\`, \`value: Item[Name]\` | a key attribute, and a value of that attribute's type |

\`listBy\` has a type parameter of its own, \`Name extends KeyName\`: the one key attribute a call names. Two new pieces:

- **\`Pick<Type, Keys>\`** builds a type from just the named properties. For the progress table, \`Pick<Item, KeyName>\` is \`{ userId: string; deckId: string }\`. Leave \`deckId\` out and the compiler names the missing property.
- **\`Item[Name]\`** is an **indexed access type**: "the type of the property called \`Name\`". \`ProgressItem['userId']\` is \`string\`, so \`listBy('userId', 42)\` is an error.

### The honest part

Inside the class, the compiler has to take two lines on trust: this one in \`get\`, and one like it in \`listBy\`.

\`\`\`text
return out.Item as Item | undefined;
\`\`\`

**\`as\`** is a type assertion: "treat this value as that type". It checks nothing when the code runs. DynamoDB returned whatever is stored, and you are stating that it matches \`Item\`. Keep such statements in one file, at the border, with a comment. You'll come back to this one in the last practice step.

Two limits of a design this small. Types can't tell the partition key from the sort key: \`listBy('deckId', …)\` compiles, and DynamoDB refuses it, because a Query needs the partition key. And one Query reads at most 1 MB of items; past that, its answer carries a \`LastEvaluatedKey\` to continue from. One person's decks are far smaller.`,
    },
    {
      id: 'repository',
      kind: 'try',
      runtime: 'node',
      title: 'A repository for any table',
      minutes: 20,
      body: `\`repository.ts\` has the class with its types in place, and three TODOs where the commands go. Under the class, a teammate has started using it on the study tracker's table, and made two mistakes. Press **Run repository.ts** and read what the compiler says about each one: neither would ever reach DynamoDB.

The document client's three commands, as a reminder:

| Command | Send it | The answer has |
|---|---|---|
| \`GetCommand\` | \`TableName\`, \`Key\` | \`Item\`, or no \`Item\` at all when nothing matches |
| \`PutCommand\` | \`TableName\`, \`Item\` | nothing you need here |
| \`QueryCommand\` | \`TableName\`, \`KeyConditionExpression\`, names and values | \`Items\`, sorted by the sort key |

In an expression, \`#key\` and \`:value\` are placeholders: \`ExpressionAttributeNames\` says which attribute \`#key\` stands for, and \`ExpressionAttributeValues\` gives \`:value\` its value.

The class keeps its client and its table name in two properties marked \`private readonly\`: only the class's own methods can use them, and nothing can assign them again after the constructor.`,
      task: 'Finish `get`, `put` and `listBy` with a `GetCommand`, a `PutCommand` and a `QueryCommand`. Then correct the two calls the compiler rejects, so the program prints Ana\'s progress in `aws-basics`, `nothing saved` for a deck that doesn\'t exist, and her two decks. **Zero type errors**, and none of them silenced: no `any`, `!` or `// @ts-ignore` (the two `as` the comments ask for are the class\'s own promises).',
      hint: 'TODO 1: `const out = await this.db.send(new GetCommand({ TableName: this.table, Key: key }));`, then return `out.Item` with the `as` from the comment. TODO 2 has the same shape, with a `PutCommand` and `Item: item`: don\'t forget the `await`. TODO 3: a `QueryCommand` with the three settings from the comment; `out.Items ?? []` covers an answer with no items. The two calls under the class: read each error. One key is incomplete, and one attribute name isn\'t a key of the table.',
      solution: REPOSITORY_SOLUTION,
      files: [{ path: 'repository.ts', starter: REPOSITORY_STARTER, runLabel: 'Run repository.ts', command: 'npx tsx repository.ts' }],
      scenario: account,
      probe: REPOSITORY_PROBE,
      check: checkRepository,
      success: 'Three methods, and the class never mentions progress, decks or a table name: the tests also used it on a second table with a different key. From now on, the rest of the function can\'t send half a key, misspell an attribute, or forget that `get` may find nothing.',
    },
    {
      id: 'shared-types',
      kind: 'read',
      runtime: 'node',
      lang: 'ts',
      title: 'One file both sides import',
      minutes: 12,
      body: `The function now knows exactly what it accepts and what it answers. The page still doesn't: it has its own idea of those shapes, typed by hand. That gap is where the "card NaN" week came from.

Close it with one file that holds the shapes both sides agree on, and nothing else:

\`\`\`api-types.ts
/** One person's progress in one deck, the way the API answers. */
export interface SavedProgress {
  deckId: string;
  index: number; // where they are in the deck
  known: string[]; // ids of the cards they knew
  review: string[]; // ids of the cards to see again
  updatedAt: string; // when it was saved, set by the function
}

/** What the page sends to save progress: everything the function doesn't fill in itself. */
export type ProgressInput = Omit<SavedProgress, 'deckId' | 'updatedAt'>;
\`\`\`

The page and the function both write \`import type { SavedProgress, ProgressInput } from './api-types.js'\`. The file contains only types, so it compiles to nothing: sharing it adds no code to either side. It is the **contract** of the API, written once. (The file also holds the error codes, the shape of an error's body, and \`Result\`.)

### Derive, don't repeat

**\`Omit<Type, Keys>\`** is the opposite of \`Pick\`: the type without the named properties. \`ProgressInput\` isn't typed out a second time. It is *defined as* "SavedProgress without \`deckId\` and \`updatedAt\`". Rename or add a field in \`SavedProgress\`, and the input follows without anyone remembering to update it. The function's own item builds on the contract the same way:

\`\`\`text
interface ProgressItem extends SavedProgress { userId: string; }   // what the table keeps
\`\`\`

### A list of routes with none missing

The function serves three routes. Name them in a union, and \`Record\` gives an object the "you forgot one" check that \`never\` gives a \`switch\`:

\`\`\`text
type RouteKey = 'GET /progress' | 'GET /progress/{deckId}' | 'PUT /progress/{deckId}';
const routes: Record<RouteKey, Route> = { … };   // one entry for each RouteKey, or it doesn't compile
\`\`\`

### What a type doesn't do

A type says what a value has **at least**. It never removes anything. A \`ProgressItem\` has everything a \`SavedProgress\` has, so this compiles, and sends every person's \`userId\` to the browser:

\`\`\`text
const toSaved = (item: ProgressItem): SavedProgress => item;
\`\`\`

(The compiler does refuse an extra property in one place: an object written out between \`{ }\` right where the type is expected, like \`return { status: 404 }\` earlier. There an unknown name is nearly always a typo. A value that already exists, like \`item\`, passes with everything it carries.)

To really drop a field, build a new object without it. In the first line below, \`userId\` takes that one property out, and \`...saved\` (a **rest pattern**) collects all the others in a new object:

\`\`\`ts
const item = { userId: 'f81a2c3e', deckId: 'aws-basics', index: 3 };
const { userId, ...saved } = item;
saved
\`\`\`

### The page's side

The page gets a small **client**: \`createClient(baseUrl, token)\` returns an object with \`listProgress()\`, \`getProgress(deckId)\` and \`saveProgress(deckId, progress)\`. Each returns a \`Result\` that holds a \`SavedProgress\`, or the error the API answered with. The page never touches \`fetch\` or \`JSON.parse\` directly again, so there's no \`any\` left for a rename to hide in.`,
      scenario: account,
    },
    {
      id: 'whole-api',
      kind: 'try',
      runtime: 'node',
      title: 'The whole API',
      minutes: 30,
      body: `Here is the whole function. \`handler.ts\` imports its contract from \`api-types.ts\`, the second editor, and uses the repository you just wrote (it's in the project, not shown): \`progress.get({ userId, deckId })\`, \`progress.put(item)\` and \`progress.listBy('userId', userId)\`.

Read \`routes\` first: one entry per route, each returning a Result. The handler turns that Result into a response in one place.

Three TODOs. The compiler points at one of them. The other two compile with no complaint at all, which is the lesson of this step:

- **TODO 1** sends every \`userId\` to the browser. The types allow it.
- **TODO 3** has an \`as\`, and the function crashes on any route that isn't in \`routes\`. API Gateway only passes on the routes the stack lists, so that happens on the day someone adds a route to the stack and forgets the function.

\`Object.hasOwn(object, key)\` is \`true\` when the object has a property of its own with that name:

\`\`\`ts
const prices = { tea: 2, coffee: 3 };
[Object.hasOwn(prices, 'tea'), Object.hasOwn(prices, 'water')]
\`\`\``,
      task: 'Finish the three TODOs: answers never include a `userId`; `GET /progress/{deckId}` answers with that deck\'s progress, or with a `not_found` failure when there is none; and a route that isn\'t in `routes` gets a `not_found` failure instead of a crash, with a type guard where `as RouteKey` was. **Zero type errors**, and none of them silenced: no `any`, `as`, `!` or `// @ts-ignore`.',
      hint: 'TODO 1: a rest pattern in the parameter does it: `({ userId, ...saved }: ProgressItem)`. TODO 2: the route starts like the PUT route under it (`deckOf(event)`, and hand a failure up), then `await progress.get({ userId, deckId: deckId.value })`, and `ok(toSaved(item))` or `fail({ kind: \'not_found\', … })` depending on what came back. TODO 3: `const isRouteKey = (key: string): key is RouteKey => Object.hasOwn(routes, key);`. Test `event.routeKey` with it and return the failure before `routes[event.routeKey]` is used. The early returns are easiest in a function of their own that returns a Result, called by the handler.',
      solution: { 'handler.ts': WHOLE_SOLUTION },
      files: [
        { path: 'handler.ts', starter: WHOLE_STARTER, invoke: { event: PUT_EVENT, timeout: 10 } },
        { path: 'api-types.ts', starter: API_TYPES },
        { path: 'repository.ts', starter: REPOSITORY_CLASS, hidden: true },
      ],
      scenario: account,
      probe: WHOLE_PROBE,
      check: checkWhole,
      success: 'Three routes, four kinds of failure, one place that builds responses, and not one `as` or `any` in the handler. Two of the three bugs you fixed compiled cleanly: types catch a great deal, and they still don\'t replace reading what your code sends.',
    },
    {
      id: 'rename',
      kind: 'try',
      runtime: 'node',
      title: 'The rename, again',
      minutes: 20,
      body: `Everything is in place to repeat last month's rename, properly this time. Four files are open:

- \`end-to-end.ts\` joins the page's client to the function through a pretend API Gateway, with no network. It saves progress as Ana, lists her decks, and asks for a deck that isn't there: the kind of test a pipeline can run on every push.
- \`api-types.ts\` is the contract.
- \`client.ts\` is the page's side.
- \`handler.ts\` is the function, as you left it.

Press **Run end-to-end.ts**. Everything works, with \`index\`.

Now do what the page's developer wanted. In \`api-types.ts\`, and only there, rename \`index\` to \`position\` in \`SavedProgress\`. Run again. Nothing has been deployed and nothing is broken for anyone, and the console lists every line, on both sides, that still says \`index\`.`,
      task: 'Rename `index` to `position` in `SavedProgress` (in `api-types.ts`), then follow the compiler through `end-to-end.ts`, `client.ts` and `handler.ts` until there are **zero type errors** and the first line printed is `saved: card 4 · 2 known · 1 to review` again. The API must accept `position`, save it, and answer with it. Fix each line the compiler names: no `any`, `!`, `// @ts-ignore` or new `as`.',
      hint: 'In `api-types.ts`: `position: number;`. Run, and the console names each line. `end-to-end.ts` sends the field and `client.ts` reads it: one word each. In `handler.ts` the three errors are all inside `parseProgress`: the name taken out of the body, the `field` of the failure, and the object given to `ok`.',
      solution: { 'end-to-end.ts': RENAMED_END_TO_END, 'api-types.ts': RENAMED_TYPES, 'client.ts': RENAMED_CLIENT, 'handler.ts': RENAMED_HANDLER },
      files: [
        { path: 'end-to-end.ts', starter: END_TO_END, runLabel: 'Run end-to-end.ts', command: 'npx tsx end-to-end.ts' },
        { path: 'api-types.ts', starter: API_TYPES },
        { path: 'client.ts', starter: CLIENT },
        { path: 'handler.ts', starter: WHOLE_SOLUTION }, // the long one last, next to the console
        { path: 'repository.ts', starter: REPOSITORY_CLASS, hidden: true },
        { path: 'gateway.ts', starter: GATEWAY, hidden: true },
      ],
      scenario: account,
      probe: RENAME_PROBE,
      check: checkRename,
      success: 'One word changed in the contract, the compiler named five lines in three files, and nothing was deployed in between. Last month the same change took a week to notice. Now read the output once more: `exam-traps: card NaN`. Zero type errors, and a wrong answer on the screen. One border is left.',
    },
    {
      id: 'old-data',
      kind: 'try',
      runtime: 'node',
      title: 'The border the compiler can\'t see',
      minutes: 20,
      body: `"card NaN" is back, with zero type errors. Press **Run end-to-end.ts** to see it.

\`aws-basics\` is right, because this run has just saved it, with \`position\`. Ana's \`exam-traps\` progress was saved last week, when the field was still called \`index\`, and the table still holds it that way:

\`\`\`json
{ "userId": "f81a2c3e-…", "deckId": "exam-traps", "index": 1, "known": ["dlq"], "review": [], "updatedAt": "2026-11-21T07:45:40.000Z" }
\`\`\`

Renaming a field in your code doesn't rename it in items that were already written. And the compiler couldn't warn you, because of a line it takes on trust: \`return out.Item as Item | undefined\` in the repository. You stated that every item is a \`ProgressItem\`. For last week's items that's no longer true.

The types weren't wrong about the code. They were wrong about the **data**. So correct the type first: describe what the table really holds, and the compiler goes back to work.

\`\`\`text
interface StoredItem extends Omit<ProgressItem, 'position'> {
  position?: number;   // saved since the rename
  index?: number;      // saved before it
}
\`\`\`

\`Omit\` takes the required \`position\` out, and the two optional properties tell the truth: an item has one or the other. Make the repository hold \`StoredItem\`s and \`toSaved\` stops compiling, because it can no longer promise a \`position\` it might not have. That's the place for the fix: every item leaves the function with a \`position\`, whichever name it was saved under.`,
      task: 'Do TODO 1 and TODO 2 in `handler.ts`: the repository holds `StoredItem`s, and `toSaved` always answers with a `position` (the item\'s own, or its old `index`), and never with an `index` or a `userId`. Every deck in the list should show a real card number. **Zero type errors**, and none of them silenced: no `any`, `as`, `!` or `// @ts-ignore`.',
      hint: 'TODO 1: add the `StoredItem` interface from the text above, and write `StoredItem` where the repository says `ProgressItem`. TODO 2: `toSaved` now takes a `StoredItem`. Take `index` and `position` out of it together with `userId` (`{ userId, index, position, ...rest }`), and build the answer from `rest` plus one `position`. `a ?? b` gives `b` when `a` is missing, and the compiler wants a number even when both are.',
      solution: { 'handler.ts': OLD_ITEMS_SOLUTION },
      files: [
        { path: 'end-to-end.ts', starter: RENAMED_END_TO_END, runLabel: 'Run end-to-end.ts', command: 'npx tsx end-to-end.ts' },
        { path: 'handler.ts', starter: OLD_ITEMS_STARTER },
        { path: 'api-types.ts', starter: RENAMED_TYPES, hidden: true },
        { path: 'client.ts', starter: RENAMED_CLIENT, hidden: true },
        { path: 'repository.ts', starter: REPOSITORY_CLASS, hidden: true },
        { path: 'gateway.ts', starter: GATEWAY, hidden: true },
      ],
      scenario: account,
      probe: OLD_DATA_PROBE,
      check: checkOldData,
      success: '`exam-traps: card 2`. Old items are read correctly, new ones are written with the new name, and the page never learns there were two. The other way to finish a rename is a script that rewrites every old item once, and until it has run the code has to read both names anyway. That\'s this whole tutorial in one line: types hold from the browser to the database when the type at each border tells the truth about what can arrive.',
    },
    {
      id: 'exam-tips',
      kind: 'read',
      title: 'For the exam: API Gateway, Lambda and DynamoDB',
      minutes: 8,
      body: `The AWS Certified Developer – Associate exam asks about the parts this function is made of. Remember:

- **Lambda proxy integration.** API Gateway hands the function the whole request as one event, and expects \`statusCode\`, \`headers\` and \`body\` (text) back. For HTTP APIs, **payload format 2.0** is the current shape: \`routeKey\`, \`rawPath\`, \`pathParameters\`, \`queryStringParameters\`, lower-case \`headers\`, and \`body\` as text with \`isBase64Encoded\`. Format 1.0 is the older shape, with \`httpMethod\`, \`resource\` and \`multiValueHeaders\`.
- **A missing \`statusCode\` isn't an error.** With format 2.0, a function that returns valid JSON without one gets a 200, with that JSON as the body.
- **JWT authorizers** (HTTP APIs) check the token before the function runs: its signature, its issuer (\`iss\`), its audience (\`aud\`, or \`client_id\` when there's no \`aud\`), its expiry (\`exp\`), and the route's scopes if it has any. A token that fails gets **401**. A valid token without a required scope gets **403**. The claims reach the function inside the event, at \`requestContext.authorizer.jwt.claims\`.
- **The authorizer proves who is calling, not that the request makes sense.** Validating the body is still the function's job.
- **Lambda doesn't run TypeScript.** It's turned into JavaScript first, with esbuild (which the CDK's \`NodejsFunction\` and AWS SAM use) or with \`tsc\`. esbuild doesn't check types, so a pipeline runs \`tsc --noEmit\` as well.
- **Create clients outside the handler.** Code outside the handler runs once, when Lambda starts an execution environment, and later invocations reuse what it made. Don't keep one user's data there.
- **Settings come from environment variables**, like \`TABLE_NAME\`: no table names or bucket names in the code.
- **DynamoDB \`GetItem\`** needs the whole primary key, and returns no \`Item\` when nothing matches. That isn't an error.
- **DynamoDB \`Query\`** needs the partition key. Its items come back sorted by the sort key (\`ScanIndexForward: false\` reverses the order). One call reads at most 1 MB, then answers with a \`LastEvaluatedKey\`. A \`FilterExpression\` is applied after the items are read, so it doesn't reduce what the Query costs.
- **Read consistency.** Reads are eventually consistent by default. \`ConsistentRead: true\` asks for a strongly consistent read, which costs twice as much.
- **DynamoDB fixes only the key attributes.** Two items in one table can have different attributes, which is why data written by older code has to be handled in code.`,
    },
    {
      id: 'quiz',
      kind: 'quiz',
      title: 'Check yourself',
      minutes: 6,
      questions: [
        { q: 'A function reads JSON that came from outside the program. Which return type makes every caller check the value before using it?', options: ['`any`', '`unknown`', '`object`', '`never`'], answer: 1, explain: '`any` switches checking off. `unknown` accepts any value too, but nothing can be done with it until it has been narrowed, for example by a type guard.' },
        { q: '`const toSaved = (item: ProgressItem): SavedProgress => item;` compiles. A `ProgressItem` also has a `userId`. What does the browser receive?', options: ['The item without its `userId`', 'A compile error stops it', '`undefined`', 'The whole item, `userId` included'], answer: 3, explain: 'A type says what a value has at least; it never removes a property. To drop one, build a new object: `({ userId, ...saved }) => saved`.' },
        { q: 'Why does `event.pathParameters.deckId` fail to compile in a typed handler?', options: ['`pathParameters` is optional in the event type: a route without `{…}` in its path has none', 'Path parameters are always numbers', 'The event is read-only', '`deckId` must be declared in the CDK stack first'], answer: 0, explain: 'One event type serves every route, so it can\'t promise path parameters. Read it with `?.` and answer 400 when the value is missing.' },
        { q: 'What is `Omit<SavedProgress, \'deckId\' | \'updatedAt\'>`?', options: ['A type with only `deckId` and `updatedAt`', '`SavedProgress` with those two made optional', '`SavedProgress` without `deckId` and `updatedAt`', 'A function that deletes the two properties'], answer: 2, explain: '`Omit` builds the type without the named properties. `Pick` is the opposite: only the named ones. Both follow the original type when it changes.' },
        { q: 'A new kind is added to the `Failure` union, and nobody touches `explain`, whose `switch` ends with `const unhandled: never = failure;`. What happens?', options: ['The new kind is answered with a 500', 'The new kind is answered with a 200', 'Nothing, until a request fails that way', 'The code stops compiling until the new kind has a case'], answer: 3, explain: 'With a kind unhandled, `failure` is no longer `never` in the default branch, so that line is a type error. The forgotten case is found at compile time.' },
        { q: 'After the rename there are zero type errors, yet a deck saved last week shows "card NaN". Why didn\'t the compiler notice?', options: ['It only checks the page, not the function', 'The item came from the table through `as Item`: an assertion the compiler trusts, and the old item still has `index`', 'DynamoDB renames fields a few hours after a deploy', '`NaN` is a valid `number`, so nothing is wrong'], answer: 1, explain: 'Types describe the code. Data that was already stored keeps the shape it was written with. Describe what the table can really hold (`position?` and `index?`) and convert at the border.' },
        { q: 'A `GetCommand` asks DynamoDB for a key that no item has. What comes back?', options: ['An answer with no `Item`', 'A `ResourceNotFoundException`', 'An `Item` that is `null`', 'An empty list'], answer: 0, explain: 'No matching item isn\'t an error: the answer just has no `Item`. That\'s why the repository\'s `get` returns `Item | undefined`.' },
      ],
    },
    {
      id: 'cards',
      kind: 'cards',
      title: 'Flashcards',
      minutes: 5,
      cards: [
        { id: 'ts4-event', front: 'The type of the event for an HTTP API route with a JWT authorizer', back: '`APIGatewayProxyEventV2WithJWTAuthorizer`, from `import type { … } from \'aws-lambda\'` (the package `@types/aws-lambda`)', tags: ['lambda', 'api-gateway'], difficulty: 'medium' },
        { id: 'ts4-unknown', front: 'The safe type for JSON that came from outside', back: '`unknown`: any value fits, and nothing can be done with it until it has been narrowed', hint: 'not any', tags: ['typescript'], difficulty: 'easy' },
        { id: 'ts4-unchecked', front: 'Read the properties of an object nobody has checked yet', back: '`Partial<Record<keyof T, unknown>>`: T\'s property names, each optional, each `unknown`', tags: ['typescript'], difficulty: 'hard' },
        { id: 'ts4-result', front: 'A return type that says "this can fail, and here is how"', back: '`type Result<T, E> = { ok: true; value: T } | { ok: false; error: E }`: check `ok` before reading `value`', tags: ['typescript'], difficulty: 'medium' },
        { id: 'ts4-pick', front: 'A type with only some of another type\'s properties', back: '`Pick<Type, \'a\' | \'b\'>`', tags: ['typescript'], difficulty: 'easy' },
        { id: 'ts4-omit', front: 'A type without some of another type\'s properties', back: '`Omit<Type, \'a\' | \'b\'>`', tags: ['typescript'], difficulty: 'easy' },
        { id: 'ts4-record', front: 'Make the compiler insist on one entry for every member of a union', back: '`const routes: Record<RouteKey, Route> = { … }`: a missing key is a compile error', tags: ['typescript'], difficulty: 'medium' },
        { id: 'ts4-indexed', front: 'The type of one property of another type', back: 'An indexed access type: `ProgressItem[\'userId\']` is `string`', tags: ['typescript'], difficulty: 'medium' },
        { id: 'ts4-as', front: 'What does `value as Item` check when the code runs?', back: 'Nothing. It\'s a statement to the compiler. Keep it at a border, in one place, and check or convert the data there.', tags: ['typescript'], difficulty: 'medium' },
        { id: 'ts4-getitem', front: 'What a DynamoDB `GetItem` answers when no item has that key', back: 'An answer with no `Item`. It isn\'t an error.', tags: ['dynamodb', 'exam'], difficulty: 'easy' },
      ],
    },
    {
      id: 'build',
      kind: 'build',
      title: 'Build it for real',
      minutes: 75,
      body: `Deploy the typed API to your own AWS account, call it from your terminal with the typed client, then break the contract on purpose and watch the build refuse. You need Node.js 24 or newer and the AWS command line signed in (*Start here*: that sign-in has every permission the deploy needs). If you did Tutorial 3's Build step and kept the \`CDKToolkit\` stack, the account is already bootstrapped for the CDK.

1. **A CDK project, with the function's packages.** The folder's name becomes the stack's name, so call it \`study-api\`:

\`\`\`sh
mkdir -p ~/aws-study-projects/typescript/study-api
cd ~/aws-study-projects/typescript/study-api
npx aws-cdk@latest init app --language typescript
npm install @aws-sdk/client-dynamodb @aws-sdk/lib-dynamodb
npm install --save-dev @types/aws-lambda esbuild
\`\`\`

\`esbuild\` is the tool the CDK uses to turn \`handler.ts\`, and every file it imports, into one JavaScript file for Lambda. Without it installed here, the CDK would need Docker to do the same job.

2. **The code.** Make a folder \`src\` in the project and save five files in it. Four come from your practice steps (your own version, or the one under **Show an answer**):

| File | From the step |
|---|---|
| \`src/api-types.ts\` | *The rename, again* |
| \`src/client.ts\` | *The rename, again* |
| \`src/repository.ts\` | *A repository for any table*: the imports and the class, without the "Try it" part below them |
| \`src/handler.ts\` | *The border the compiler can't see* |

The fifth is new. It calls the deployed API the way the page would:

\`\`\`src/try-it.ts
${TRY_IT.trim()}
\`\`\`

3. **The stack.** Replace everything in \`lib/study-api-stack.ts\` with this. It's Tutorial 3's stack with three changes: \`NodejsFunction\` builds the function from TypeScript, \`/progress/{deckId}\` also answers GET, and the table has no fixed name, so it can live next to Tutorial 3's.

\`\`\`lib/study-api-stack.ts
${STACK.trim()}
\`\`\`

Three notes on that file:

- **The runtime.** Lambda supports each Node.js version for a limited time. Read on 2026-11-30: Node.js 24, which this course uses, until April 30, 2028, the newer Node.js 26 until April 30, 2029, and Node.js 22 until May 30, 2027. Older tutorials and answers online still say \`nodejs18.x\` or \`nodejs20.x\`, which are no longer in Lambda's list of supported runtimes. Check that list (*Lambda runtimes* in the AWS documentation) before you copy a runtime from anywhere, this page included.
- **The AWS SDK.** With a runtime named like this, \`NodejsFunction\` leaves the AWS SDK out of the file it builds, and the function uses the copy Lambda provides. Adding \`bundling: { bundleAwsSDK: true }\` packs your own version in, which is what AWS recommends for production.
- **Permissions.** \`grantReadWriteData\` allows every kind of read and write on this one table, and nothing else in the account. The function uses three of them. For the tightest permissions, replace that line with \`table.grant(fn, 'dynamodb:GetItem', 'dynamodb:PutItem', 'dynamodb:Query');\`.

4. **Check the types, then deploy.**

\`\`\`sh
npx tsc
npx cdk deploy
\`\`\`

\`npx tsc\` prints nothing when there are no errors (the project is set up to check only, without writing JavaScript). If \`cdk deploy\` says the account isn't bootstrapped, run \`npx cdk bootstrap\` once and deploy again. Answer \`y\` when it lists the new permissions. It ends by printing the outputs.

5. **Sign up a test user and get a token.** The same commands as in Tutorial 3:

\`\`\`sh
out() { aws cloudformation describe-stacks --stack-name StudyApiStack --query "Stacks[0].Outputs[?OutputKey=='$1'].OutputValue" --output text; }
API=$(out ApiUrl); POOL=$(out UserPoolId); CLIENT=$(out UserPoolClientId)

aws cognito-idp sign-up --client-id "$CLIENT" --username you@example.com --password 'Practice-Pass1!'
aws cognito-idp admin-confirm-sign-up --user-pool-id "$POOL" --username you@example.com
TOKEN=$(aws cognito-idp initiate-auth --client-id "$CLIENT" --auth-flow USER_PASSWORD_AUTH \\
  --auth-parameters 'USERNAME=you@example.com,PASSWORD=Practice-Pass1!' \\
  --query AuthenticationResult.AccessToken --output text)
\`\`\`

6. **Call it with the typed client:**

\`\`\`sh
API_URL="$API" TOKEN="$TOKEN" npx tsx src/try-it.ts
\`\`\`

\`\`\`console
saved: card 4 · 2 known · 1 to review
aws-basics: card 4 · 2 known · 1 to review
no-such-deck: not_found (There is no such progress in that deck.)
\`\`\`

Then send what the client's types would never let you send, and read the function's answer:

\`\`\`sh
curl -s -X PUT "\${API}progress/aws-basics" -H "Authorization: Bearer $TOKEN" \\
  -H "content-type: application/json" -d '{"position": 2, "known": "s3", "review": []}'
\`\`\`

\`\`\`console
{"code":"invalid_input","message":"known must be a list of card ids"}
\`\`\`

7. **Break the contract on purpose.** In \`src/api-types.ts\`, rename \`known\` to \`knew\`, save, and run \`npx tsc\`. It lists lines in \`handler.ts\`, \`client.ts\` and \`try-it.ts\`. Now try \`npx cdk deploy\`: a project made by \`cdk init\` runs \`tsc\` before every deploy (open \`cdk.json\`: its \`app\` line starts with \`npx tsc &&\`), so the deploy stops there, and the broken contract never reaches AWS. Put \`known\` back, and check with \`npx tsc\` that the errors are gone: \`cdk destroy\` runs it too.

8. **Clean up.** The table and the user pool are set to be removed with the stack:

\`\`\`sh
npx cdk destroy
\`\`\`

The function's log group, where its \`console.log\` lines and errors went, is kept when the stack is deleted. Find it:

\`\`\`sh
aws logs describe-log-groups --log-group-name-prefix /aws/lambda/StudyApiStack --query "logGroups[].logGroupName" --output text
\`\`\`

Then delete it, with the name that printed in place of the one below (the CDK adds a code to its end, shown here as \`...\`):

\`\`\`sh
aws logs delete-log-group --log-group-name /aws/lambda/StudyApiStack-ApiFunction...
\`\`\`

That leaves only the \`CDKToolkit\` stack from \`cdk bootstrap\`. Keep it if you'll use the CDK again (its bucket costs fractions of a cent). To remove it too, empty its bucket and delete the stack in the CloudFormation console.

**Cost:** close to nothing. Lambda's free amount is 1 million requests a month. An HTTP API costs $1.00 per million requests in us-east-1, so a hundred test calls cost a hundredth of a cent. Cognito's first 10,000 monthly active users are free. A handful of small items in an on-demand DynamoDB table and a few lines of logs cost a fraction of a cent.`,
      checklist: [
        '`npx tsc` reports no errors',
        '`npx cdk deploy` created the stack and printed its outputs',
        '`try-it.ts` saved and listed progress through the typed client',
        'A wrong field got a 422 that names the field',
        'With a field renamed in api-types.ts, `npx tsc` listed errors on both sides and the deploy stopped',
        'I ran `npx cdk destroy` and deleted the log group',
      ],
    },
  ],
};

export default tutorial;
