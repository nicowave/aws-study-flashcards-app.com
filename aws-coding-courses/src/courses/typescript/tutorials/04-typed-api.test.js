// Tutorial 4's checks, tried the way learners will try them: for each practice
// step, wrong answers that must not pass (with the feedback they should get)
// and right answers written in other styles than the one shown, which must pass.
// Also: answers that only silence the compiler (any, as, !, @ts-ignore), a
// console line typed after a run that still had type errors, runs on the same
// practice account one after another, as the page does (it never resets the
// account between runs), and every ```ts block of the lesson text run in the
// practice console.
import { describe, it, expect } from 'vitest';
import { nodeRunner, prepareFiles, transpile } from '../../../engine/js/nodeJs';
import tutorial, { bareCode, shortcutIn } from './04-typed-api';

const jsr = nodeRunner();
const step = (id) => tutorial.steps.find((s) => s.id === id);
const starterOf = (id, path) => step(id).files.find((f) => f.path === path).starter;
const solutionOf = (id, path) => {
  const s = step(id);
  if (typeof s.solution === 'string') return path === s.files[0].path ? s.solution : starterOf(id, path);
  return s.solution[path] ?? starterOf(id, path);
};
const swap = (text, from, to) => {
  if (!text.includes(from)) throw new Error(`"${from}" is not in the file`);
  return text.split(from).join(to);
};
// Several replacements in a row
const edit = (text, ...pairs) => pairs.reduce((t, [from, to]) => swap(t, from, to), text);

// One press of a Run button, as the page does it: every file goes to the
// compiler, the chosen file runs (as a Lambda test if it has a sample event),
// the probe runs, and the step's check gives its verdict.
const press = async (id, changed = {}, { run, reset = true, cell } = {}) => {
  const s = step(id);
  const sources = Object.fromEntries(s.files.map((f) => [f.path, changed[f.path] ?? f.starter ?? '']));
  const file = s.files.find((f) => f.path === (run || s.files[0].path));
  if (reset) await jsr.reset({ scenario: s.scenario() });
  const prepared = await prepareFiles(sources);
  const result = await jsr.run({ path: file.path, files: prepared.files, lineMaps: prepared.lineMaps, probe: s.probe, invoke: file.invoke });
  const verdict = s.check({
    result, invoke: result.invoke, aws: result.aws, web: result.web, cdk: result.cdk, probe: result.probe?.value, probeError: result.probe?.error,
    files: sources, diagnostics: prepared.diagnostics, kind: 'run', sources,
  });
  if (!cell) return { verdict, result, diagnostics: prepared.diagnostics };
  // A line typed in the console (or a Run button in the lesson text) after that run:
  // the page doesn't compile the files again, so the check gets no diagnostics
  const typed = await jsr.cell({ source: transpile(cell), files: prepared.files, probe: s.probe });
  const cellVerdict = s.check({
    result: typed, invoke: typed.invoke, aws: typed.aws, web: typed.web, cdk: typed.cdk, probe: typed.probe?.value, probeError: typed.probe?.error,
    files: sources, diagnostics: [], kind: 'cell', sources,
  });
  return { verdict, cellVerdict, result, diagnostics: prepared.diagnostics };
};

// expected: 'PASS', 'NULL' (no verdict), or a pattern the feedback must match
const expectVerdict = (name, verdict, expected, detail) => {
  const got = verdict === true ? 'PASS' : verdict === null || verdict === undefined ? 'NULL' : String(verdict);
  if (expected instanceof RegExp) {
    if (verdict === true || !expected.test(got)) throw new Error(`${name}: expected feedback like ${expected}, got: ${got}`);
  } else if (got !== expected) {
    throw new Error(`${name}: expected ${expected}, got: ${got}${detail ? `\n${detail}` : ''}`);
  }
};

const run = (id, cases) => {
  describe(`typed-api / ${id}`, () => {
    for (const [name, expected, changed, options] of cases) {
      it(`${name}`, async () => {
        const { verdict, result, diagnostics } = await press(id, typeof changed === 'function' ? changed() : changed, options);
        expectVerdict(name, verdict, expected, `${diagnostics.map((d) => d.text).join('\n')}\n${result.stderr}\n${JSON.stringify(result.probe)}`);
      });
    }
  });
};

// ---------------------------------------------------------------------------

const H = () => solutionOf('typed-handler', 'handler.ts');
const H_START = () => starterOf('typed-handler', 'handler.ts');
const H_BODY = H_START().slice(H_START().indexOf('  // The JWT authorizer'), H_START().lastIndexOf('};'));
const H_TRY = (deck, body) => `  try {
    const userId = event.requestContext.authorizer.jwt.claims.sub;
    const deckId = ${deck};
    const progress = JSON.parse(${body});
    const item = { userId, deckId, ...progress, updatedAt: new Date().toISOString() };
    await db.send(new PutCommand({ TableName: TABLE, Item: item }));
    return reply(200, item);
  } catch {
    return reply(400, { message: 'Bad request' });
  }
`;
const H_GUARDS = `  const deckId = event.pathParameters?.deckId;
  if (!deckId) return reply(400, { message: 'Which deck? The path has no deckId.' });
  if (!event.body) return reply(400, { message: 'Send the progress as JSON in the body.' });
  const progress = JSON.parse(event.body);
`;
run('typed-handler', [
  ['the answer shown', 'PASS', () => ({ 'handler.ts': H() })],
  ['the starter', /2 errors \(line 27, line 28\)/, {}],
  ['mistake: ! on both lines', /still crashes the function/, () => ({ 'handler.ts': swap(H(), H_GUARDS, '  const deckId = event.pathParameters!.deckId;\n  const progress = JSON.parse(event.body!);\n') })],
  ['mistake: "as string" on the body', /still crashes the function/, () => ({ 'handler.ts': swap(H(), H_GUARDS, '  const deckId = event.pathParameters?.deckId;\n  const progress = JSON.parse(event.body as string);\n') })],
  ['mistake: defaults instead of a 400', /was answered with 200\. It should get a 400/, () => ({ 'handler.ts': swap(H(), H_GUARDS, "  const deckId = event.pathParameters?.deckId ?? 'unknown';\n  const progress = JSON.parse(event.body ?? '{}');\n") })],
  ['mistake: a 400 with no message', /should carry a message/, () => ({ 'handler.ts': swap(H(), H_GUARDS, "  const deckId = event.pathParameters?.deckId;\n  if (!deckId) return { statusCode: 400 };\n  if (!event.body) return { statusCode: 400 };\n  const progress = JSON.parse(event.body);\n") })],
  ['an empty file', /has to export the function Lambda calls/, { 'handler.ts': '' }],
  ['mistake: throw instead of a 400', /still crashes the function \(Error: no deck\)\. A crash is a 500 for the caller/, () => ({ 'handler.ts': swap(H(), H_GUARDS, "  const deckId = event.pathParameters?.deckId;\n  if (!deckId) throw new Error('no deck');\n  if (!event.body) throw new Error('no body');\n  const progress = JSON.parse(event.body);\n") })],
  ['silenced: @ts-ignore on both lines', /still crashes the function.*line 27 has a @ts-ignore comment/, () => ({ 'handler.ts': edit(H_START(), ['  const deckId = event.pathParameters.deckId;', '  // @ts-ignore\n  const deckId = event.pathParameters.deckId;'], ['  const progress = JSON.parse(event.body);', '  // @ts-ignore\n  const progress = JSON.parse(event.body);']) })],
  ['silenced: ! twice, inside a try that turns every crash into a 400', /handler\.ts line 27 uses ! to tell the compiler/, () => ({ 'handler.ts': swap(H_START(), H_BODY, H_TRY('event.pathParameters!.deckId', 'event.body!')) })],
  ['silenced: "as" twice, inside the same try', /handler\.ts line 27 uses "as"/, () => ({ 'handler.ts': swap(H_START(), H_BODY, H_TRY('(event.pathParameters as Record<string, string>).deckId', 'event.body as string')) })],
  ['silenced: the event typed any, with real tests', /line 24 uses the type any/, () => ({ 'handler.ts': swap(H(), 'async (event: APIGatewayProxyEventV2WithJWTAuthorizer)', 'async (event: any)') })],
  ['silenced: @ts-nocheck', /line 1 has a @ts-nocheck comment/, () => ({ 'handler.ts': `// @ts-nocheck\n${swap(H_START(), '  const deckId = event.pathParameters.deckId;', "  if (!event.pathParameters || !event.pathParameters.deckId || !event.body) return reply(400, { message: 'no' });\n  const deckId = event.pathParameters.deckId;")}` })],
  ['style: one combined check, destructured', 'PASS', () => ({ 'handler.ts': swap(H(), H_GUARDS, "  const { pathParameters, body } = event;\n  const deckId = pathParameters?.deckId;\n  if (deckId === undefined || body === undefined) {\n    return reply(400, { message: 'A deck id and a body are both needed' });\n  }\n  const progress = JSON.parse(body);\n") })],
  ['style: if / else, answers built by hand', 'PASS', () => ({ 'handler.ts': swap(H(), H_GUARDS, "  const params = event.pathParameters;\n  if (!params || !params.deckId) {\n    return { statusCode: 400, body: JSON.stringify({ message: 'no deck' }) };\n  } else if (typeof event.body !== 'string') {\n    return { statusCode: 400, body: JSON.stringify({ message: 'no body' }) };\n  }\n  const deckId = params.deckId;\n  const progress = JSON.parse(event.body);\n") })],
]);

// ---------------------------------------------------------------------------

const V = () => solutionOf('validate', 'handler.ts');
const V_START = () => starterOf('validate', 'handler.ts');
const V_GUARD = `  if (typeof value !== 'object' || value === null) return false;
  const body: Unchecked<ProgressInput> = value;
  return typeof body.index === 'number' && Number.isInteger(body.index) && body.index >= 0
    && isStringArray(body.known)
    && isStringArray(body.review);
`;
const V_SUB = "  if (typeof userId !== 'string') return reply(401, { message: 'Sign in first.' });\n";
const V_ITEM = `  const item: ProgressItem = {
    userId,
    deckId,
    index: body.index,
    known: body.known,
    review: body.review,
    updatedAt: new Date().toISOString(),
  };
`;
const V_READ = `  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined; // not JSON at all
  }
`;
run('validate', [
  ['the answer shown', 'PASS', () => ({ 'handler.ts': V() })],
  ['the starter', /1 error \(line 70\)/, {}],
  ['only the type error fixed', /text that is not JSON crashed the function/, () => ({ 'handler.ts': swap(V_START(), '  const deckId = event.pathParameters?.deckId;\n', `${V_SUB}  const deckId = event.pathParameters?.deckId;\n`) })],
  ['mistake: userId as string', /"as string" doesn't make it text/, () => ({ 'handler.ts': edit(V(), [V_SUB, ''], ['    userId,\n    deckId,', '    userId: userId as string,\n    deckId,']) })],
  ['mistake: String(userId)', /12345 was answered with 200/, () => ({ 'handler.ts': edit(V(), [V_SUB, ''], ['    userId,\n    deckId,', '    userId: String(userId),\n    deckId,']) })],
  ['mistake: the spread kept, after userId', /saved under Ben's ID/, () => ({ 'handler.ts': swap(V(), V_ITEM, '  const item: ProgressItem = { userId, deckId, ...body, updatedAt: new Date().toISOString() };\n') })],
  ['mistake: the spread kept, before userId', /fields the request made up: plan/, () => ({ 'handler.ts': swap(V(), V_ITEM, '  const item: ProgressItem = { ...body, userId, deckId, updatedAt: new Date().toISOString() };\n') })],
  ['mistake: the spread last', /saved under Ben's ID|chose its own updatedAt/, () => ({ 'handler.ts': swap(V(), V_ITEM, '  const item: ProgressItem = { userId, deckId, updatedAt: new Date().toISOString(), ...body };\n') })],
  ['mistake: JSON.parse not caught', /text that is not JSON crashed the function/, () => ({ 'handler.ts': swap(V(), V_READ, "  return JSON.parse(text ?? 'null');\n") })],
  ['mistake: any number is a fine index', /an index of -1 was answered with 200/, () => ({ 'handler.ts': swap(V(), "typeof body.index === 'number' && Number.isInteger(body.index) && body.index >= 0", "typeof body.index === 'number'") })],
  ['mistake: whole numbers, negative too', /an index of -1/, () => ({ 'handler.ts': swap(V(), ' && body.index >= 0', '') })],
  ['mistake: lists of anything', /numbers in the known list/, () => ({ 'handler.ts': swap(V(), '    && isStringArray(body.known)\n', '    && Array.isArray(body.known)\n') })],
  ['mistake: review not checked', /no review list/, () => ({ 'handler.ts': swap(V(), '    && isStringArray(body.known)\n    && isStringArray(body.review);', '    && isStringArray(body.known);') })],
  ['mistake: null not ruled out (a type error)', /TypeScript still reports/, () => ({ 'handler.ts': swap(V(), "  if (typeof value !== 'object' || value === null) return false;", "  if (typeof value !== 'object') return false;") })],
  ['mistake: index 0 refused', /index of 0 \(the first card\) and two empty lists was answered with 400/, () => ({ 'handler.ts': swap(V(), 'body.index >= 0', 'body.index > 0') })],
  ['mistake: a guard that lists the bad bodies it has seen', /a number in the review list was answered with 200/, () => ({ 'handler.ts': swap(V(), V_GUARD, "  const v = value as Record<string, unknown>;\n  if (!v || typeof v !== 'object') return false;\n  if (v.index === '3' || v.index === -1 || v.index === 2.5 || v.known === 's3' || !v.review) return false;\n  if (Array.isArray(v.known) && v.known[0] === 1) return false;\n  return true;\n") })],
  ['mistake: extra fields refused', /Extra fields in the body are no reason to refuse it/, () => ({ 'handler.ts': swap(V(), '  const body: Unchecked<ProgressInput> = value;\n', '  if (Object.keys(value).length !== 3) return false;\n  const body: Unchecked<ProgressInput> = value;\n') })],
  ['silenced: any in the guard', /line 56 uses the type any/, () => ({ 'handler.ts': swap(V(), V_GUARD, "  const body: any = value;\n  return body !== null && typeof body === 'object' && Number.isInteger(body.index) && body.index >= 0 && isStringArray(body.known) && isStringArray(body.review);\n") })],
  ['silenced: @ts-ignore over userId, tested through a copy', /has a @ts-ignore comment/, () => ({ 'handler.ts': edit(V(), [V_SUB, "  const subIsText = typeof userId === 'string';\n  if (!subIsText) return reply(401, { message: 'no' });\n"], ['  const item: ProgressItem = {\n    userId,', '  const item: ProgressItem = {\n    // @ts-ignore\n    userId,']) })],
  ['silenced: "as string", next to a real test of the claim', /line 75 uses "as"/, () => ({ 'handler.ts': edit(V(), [V_SUB, "  if (typeof event.requestContext.authorizer.jwt.claims.sub !== 'string') return reply(401, { message: 'no' });\n"], ['  const item: ProgressItem = {\n    userId,', '  const item: ProgressItem = {\n    userId: userId as string,']) })],
  ['an empty file', /has to export the function Lambda calls/, { 'handler.ts': '' }],
  ['style: the guard from tutorial 1, with a cast to Record', 'PASS', () => ({ 'handler.ts': swap(V(), V_GUARD, `  if (typeof value !== 'object' || value === null) return false;
  const saved = value as Record<string, unknown>;
  if (typeof saved.index !== 'number' || !Number.isInteger(saved.index) || saved.index < 0) return false;
  return isStringArray(saved.known) && isStringArray(saved.review);
`) })],
  ['style: narrowing with "in"', 'PASS', () => ({ 'handler.ts': swap(V(), V_GUARD, `  if (!value || typeof value !== 'object') return false;
  if (!('index' in value) || !('known' in value) || !('review' in value)) return false;
  const { index, known, review } = value;
  return Number.isInteger(index) && typeof index === 'number' && index >= 0 && isStringArray(known) && isStringArray(review);
`) })],
  ['style: destructured item, other messages, try/catch with a name', 'PASS', () => ({ 'handler.ts': edit(V(),
    [V_READ, "  try {\n    return JSON.parse(text ?? '');\n  } catch (err) {\n    return undefined;\n  }\n"],
    [V_ITEM, "  const { index, known, review } = body;\n  const item: ProgressItem = { userId, deckId, index, known, review, updatedAt: new Date().toISOString() };\n"],
    [V_SUB, "  if (typeof userId !== 'string') {\n    return reply(401, { message: 'That token has no user in it' });\n  }\n"]) })],
]);

// ---------------------------------------------------------------------------

const R = () => solutionOf('result-type', 'handler.ts');
const R_START = () => starterOf('result-type', 'handler.ts');
const R_CHECKS = `  if (typeof index !== 'number' || !Number.isInteger(index) || index < 0) {
    return fail({ kind: 'invalid_input', field: 'index', problem: 'must be a whole number, 0 or more' });
  }
  if (!isStringArray(known)) return fail({ kind: 'invalid_input', field: 'known', problem: 'must be a list of card ids' });
  if (!isStringArray(review)) return fail({ kind: 'invalid_input', field: 'review', problem: 'must be a list of card ids' });
`;
const R_CASE = "    case 'invalid_input': return { status: 422, message: `${failure.field} ${failure.problem}` };\n";
const R_TODO2 = "    // TODO 2: 'invalid_input' is a 422, with a message that names the field and the problem\n";
run('result-type', [
  ['the answer shown', 'PASS', () => ({ 'handler.ts': R() })],
  ['the starter', /1 error.*mentions never/, {}],
  ['only the case added', /wrong index was answered with 400 and the code invalid_json/, () => ({ 'handler.ts': swap(R_START(), R_TODO2, R_CASE) })],
  ['only the fields reported', /mentions never/, () => ({ 'handler.ts': swap(R(), R_CASE, '') })],
  ['mistake: invalid_input as a 400', /answered with 422, not 400/, () => ({ 'handler.ts': swap(R(), 'status: 422', 'status: 400') })],
  ['mistake: the message has no field', /should name the field in its message/, () => ({ 'handler.ts': swap(R(), 'message: `${failure.field} ${failure.problem}`', 'message: failure.problem') })],
  ['mistake: known checked before index', /in the order index, known, review/, () => ({ 'handler.ts': swap(R(), R_CHECKS, `  if (!isStringArray(known)) return fail({ kind: 'invalid_input', field: 'known', problem: 'must be a list of card ids' });
  if (typeof index !== 'number' || !Number.isInteger(index) || index < 0) {
    return fail({ kind: 'invalid_input', field: 'index', problem: 'must be a whole number, 0 or more' });
  }
  if (!isStringArray(review)) return fail({ kind: 'invalid_input', field: 'review', problem: 'must be a list of card ids' });
`) })],
  ['mistake: every wrong field blamed on index', /wrong known should name the field/, () => ({ 'handler.ts': swap(R(), R_CHECKS, `  if (typeof index !== 'number' || !Number.isInteger(index) || index < 0 || !isStringArray(known) || !isStringArray(review)) {
    return fail({ kind: 'invalid_input', field: 'index', problem: 'must be a whole number, 0 or more' });
  }
`) })],
  ['mistake: one failure whose message lists all three fields', /should each get a message of their own/, () => ({ 'handler.ts': swap(R(), R_CHECKS, `  if (typeof index !== 'number' || !Number.isInteger(index) || index < 0 || !isStringArray(known) || !isStringArray(review)) {
    return fail({ kind: 'invalid_input', field: 'index', problem: '(or known, or review) is wrong' });
  }
`) })],
  ['mistake: any number is a fine index', /index of -1 was answered with 200\. An index is a whole number/, () => ({ 'handler.ts': swap(R(), "if (typeof index !== 'number' || !Number.isInteger(index) || index < 0) {", "if (typeof index !== 'number') {") })],
  ['mistake: fractions are a fine index', /index of 2\.5 was answered with 200/, () => ({ 'handler.ts': swap(R(), ' || !Number.isInteger(index) || index < 0) {', ' || index < 0) {') })],
  ['silenced: @ts-ignore over the never line', /answered with 422, not undefined/, () => ({ 'handler.ts': edit(R(), [R_CASE, ''], ['      const unhandled: never = failure;', '      // @ts-ignore\n      const unhandled: never = failure;']) })],
  ['silenced: the body read through any', /line 81 uses the type any/, () => ({ 'handler.ts': swap(R(), 'const { index, known, review }: Unchecked<ProgressInput> = body;', 'const { index, known, review } = body as any;') })],
  ['style: a message that starts with a capital letter', 'PASS', () => ({ 'handler.ts': swap(R(), 'message: `${failure.field} ${failure.problem}`', 'message: `${failure.field[0].toUpperCase()}${failure.field.slice(1)} ${failure.problem}`') })],
  ['style: a table of tests in a loop', 'PASS', () => ({ 'handler.ts': swap(R(), R_CHECKS, `  const tests: Array<[keyof ProgressInput, boolean, string]> = [
    ['index', typeof index === 'number' && Number.isInteger(index) && index >= 0, 'has to be a whole number from 0 up'],
    ['known', isStringArray(known), 'has to be a list of strings'],
    ['review', isStringArray(review), 'has to be a list of strings'],
  ];
  for (const [field, good, problem] of tests) {
    if (!good) return fail({ kind: 'invalid_input', field, problem });
  }
  if (typeof index !== 'number' || !isStringArray(known) || !isStringArray(review)) return fail({ kind: 'invalid_json' });
`) })],
  ['style: a helper for the failure, another message format, a block case', 'PASS', () => ({ 'handler.ts': edit(R(),
    [R_CHECKS, `  const wrong = (field: keyof ProgressInput, problem: string) => fail({ kind: 'invalid_input', field, problem });
  if (typeof index !== 'number') return wrong('index', 'has to be a number');
  if (!Number.isInteger(index) || index < 0) return wrong('index', 'has to be a whole number, zero or more');
  if (!isStringArray(known)) return wrong('known', 'has to be a list of card ids');
  if (!isStringArray(review)) return wrong('review', 'has to be a list of card ids');
`],
    [R_CASE, "    case 'invalid_input': {\n      const { field, problem } = failure;\n      return { status: 422, message: `The field \"${field}\" ${problem}.` };\n    }\n"]) })],
]);

// ---------------------------------------------------------------------------

const P = () => solutionOf('repository', 'repository.ts');
const P_START = () => starterOf('repository', 'repository.ts');
const P_QUERY = `    const out = await this.db.send(new QueryCommand({
      TableName: this.table,
      KeyConditionExpression: '#key = :value',
      ExpressionAttributeNames: { '#key': name },
      ExpressionAttributeValues: { ':value': value },
    }));
    return (out.Items ?? []) as Item[];
`;
const P_GET = `    const out = await this.db.send(new GetCommand({ TableName: this.table, Key: key }));
    // Here and in listBy, this file takes the table's word for it: \`as\` checks nothing when the code runs
    return out.Item as Item | undefined;
`;
const P_CALLS = [["progress.get({ userId: ANA });", "progress.get({ userId: ANA, deckId: 'aws-basics' });"], ["progress.listBy('user', ANA);", "progress.listBy('userId', ANA);"]];
run('repository', [
  ['the answer shown', 'PASS', () => ({ 'repository.ts': P() })],
  ['the starter', /2 errors/, {}],
  ['the class finished, the two calls not', /TypeScript still reports 2 errors/, () => ({ 'repository.ts': edit(P(), ...P_CALLS.map(([wrong, right]) => [right, wrong])) })],
  ['the two calls corrected, the class not', /get\(\) found nothing for a key that is in the table/, () => ({ 'repository.ts': edit(P_START(), ...P_CALLS) })],
  ['mistake: put() forgotten', /put\(\) should save the whole item/, () => ({ 'repository.ts': swap(P(), '    await this.db.send(new PutCommand({ TableName: this.table, Item: item }));\n', '') })],
  ['mistake: the table name typed in', /Decks table \(its key is just deckId\), failed/, () => ({ 'repository.ts': swap(P(), 'new GetCommand({ TableName: this.table, Key: key })', "new GetCommand({ TableName: 'StudyProgress', Key: key })") })],
  ['mistake: a Scan with a filter', /read the whole table with a Scan/, () => ({ 'repository.ts': edit(P(),
    ['import { DynamoDBDocumentClient, GetCommand, PutCommand, QueryCommand }', 'import { DynamoDBDocumentClient, GetCommand, PutCommand, ScanCommand }'],
    [P_QUERY, "    const out = await this.db.send(new ScanCommand({ TableName: this.table }));\n    return ((out.Items ?? []) as Item[]).filter((item) => item[name] === value);\n"]) })],
  // DynamoDB itself refuses a Query on the sort key alone (ValidationException: Query condition
  // missed key schema element: userId): the run stops with that error, so the check stays quiet
  ['mistake: listBy asks for the wrong attribute', 'NULL', () => ({ 'repository.ts': swap(P(), "ExpressionAttributeNames: { '#key': name },", "ExpressionAttributeNames: { '#key': 'deckId' },") })],
  ['mistake: null for a missing item', /should return undefined when no item has that key/, () => ({ 'repository.ts': swap(P(), '    return out.Item as Item | undefined;', '    return (out.Item ?? null) as Item | undefined;') })],
  ['mistake: put() without await', /Without the await, put\(\) says it is done before anything is saved/, () => ({ 'repository.ts': swap(P(), '    await this.db.send(new PutCommand(', '    this.db.send(new PutCommand(') })],
  ['mistake: listBy always asks for userId', /listBy\('deckId', 'aws-basics'\) on the Decks table|Decks table \(its key is just deckId\), failed/, () => ({ 'repository.ts': swap(P(), "ExpressionAttributeNames: { '#key': name },", "ExpressionAttributeNames: { '#key': 'userId' },") })],
  ['mistake: the program printed by hand, the class untouched', /get\(\) found nothing/, () => ({ 'repository.ts': `${P_START().slice(0, P_START().indexOf('const one = await'))}console.log('aws-basics: card 4, 2 known');\nconsole.log('no-such-deck: nothing saved');\nconsole.log('decks: aws-basics, exam-traps');\n` })],
  ['silenced: "as any" on the two wrong calls', /stopped with an error the compiler would have caught.*line 58 uses the type any/, () => ({ 'repository.ts': edit(P(), ["progress.get({ userId: ANA, deckId: 'aws-basics' });", 'progress.get({ userId: ANA } as any);'], ["progress.listBy('userId', ANA);", "progress.listBy('user' as any, ANA);"]) })],
  ['silenced: @ts-ignore over the two wrong calls', /stopped with an error the compiler would have caught.*@ts-ignore comment/, () => ({ 'repository.ts': edit(P(), ["const one = await progress.get({ userId: ANA, deckId: 'aws-basics' });", '// @ts-ignore\nconst one = await progress.get({ userId: ANA });'], ["const all = await progress.listBy('userId', ANA);", "// @ts-ignore\nconst all = await progress.listBy('user', ANA);"]) })],
  ['silenced: get() returns "as any"', /line 23 uses the type any/, () => ({ 'repository.ts': swap(P(), 'return out.Item as Item | undefined;', 'return out.Item as any;') })],
  ['style: parameter properties, the query built first', 'PASS', () => ({ 'repository.ts': edit(P(),
    [`  private readonly db: DynamoDBDocumentClient;\n  private readonly table: string;\n\n  constructor(client: DynamoDBDocumentClient, table: string) {\n    this.db = client;\n    this.table = table;\n  }\n`, '  constructor(private readonly db: DynamoDBDocumentClient, private readonly table: string) {}\n'],
    [P_QUERY, "    const input = {\n      TableName: this.table,\n      KeyConditionExpression: '#n = :v',\n      ExpressionAttributeNames: { '#n': name },\n      ExpressionAttributeValues: { ':v': value },\n    };\n    const { Items } = await this.db.send(new QueryCommand(input));\n    if (!Items) return [];\n    return Items as Item[];\n"]) })],
  ['style: destructured answers, the name written into the expression', 'PASS', () => ({ 'repository.ts': edit(P(),
    [P_GET, "    const { Item: found } = await this.db.send(new GetCommand({ Key: { ...key }, TableName: this.table }));\n    return found as Item | undefined;\n"],
    [P_QUERY, "    const { Items = [] } = await this.db.send(new QueryCommand({\n      TableName: this.table,\n      KeyConditionExpression: `${name} = :v`,\n      ExpressionAttributeValues: { ':v': value },\n    }));\n    return Items as Item[];\n"]) })],
]);

// ---------------------------------------------------------------------------

const W = () => solutionOf('whole-api', 'handler.ts');
const W_START = () => starterOf('whole-api', 'handler.ts');
const W_TO_SAVED = 'const toSaved = ({ userId, ...saved }: ProgressItem): SavedProgress => saved;';
const W_GET = `  'GET /progress/{deckId}': async (event, userId) => {
    const deckId = deckOf(event);
    if (!deckId.ok) return deckId;
    const item = await progress.get({ userId, deckId: deckId.value });
    return item ? ok(toSaved(item)) : fail({ kind: 'not_found', what: 'progress in that deck' });
  },
`;
const W_TODO2 = W_START().slice(W_START().indexOf('  // TODO 2:'), W_START().indexOf("  'PUT /progress/{deckId}'") - 1);
const W_TAIL = W().slice(W().indexOf('const isRouteKey'));
const W_START_TAIL = W_START().slice(W_START().indexOf('export const handler'));
const W_LOOKUP = (lookup) => `export const handler = async (event: Event): Promise<APIGatewayProxyStructuredResultV2> => {
  const userId = signedInUser(event);
${lookup}
  const missing: Result<never, Failure> = fail({ kind: 'not_found', what: 'route' });
  const result = !userId.ok ? userId : route ? await route(event, userId.value) : missing;

  if (result.ok) return reply(200, result.value);
  const { status, body } = explain(result.error);
  return reply(status, body);
};
`;
run('whole-api', [
  ['the answer shown', 'PASS', () => ({ 'handler.ts': W() })],
  ['the starter', /1 error \(line 10\d\)/, {}],
  ['only the route added', /still carry each item's userId/, () => ({ 'handler.ts': swap(W_START(), W_TODO2, W_GET) })],
  ['the route and toSaved, "as RouteKey" kept', /DELETE \/progress\) crashed the function/, () => ({ 'handler.ts': swap(W(), W_TAIL, W_START_TAIL) })],
  ['mistake: "as RouteKey" with a check for undefined', /still says "as RouteKey"/, () => ({ 'handler.ts': swap(W(), W_TAIL, `export const handler = async (event: Event): Promise<APIGatewayProxyStructuredResultV2> => {
  const userId = signedInUser(event);
  const route = routes[event.routeKey as RouteKey];
  const missing: Result<never, Failure> = fail({ kind: 'not_found', what: 'route' });
  const result = !userId.ok ? userId : route ? await route(event, userId.value) : missing;

  if (result.ok) return reply(200, result.value);
  const { status, body } = explain(result.error);
  return reply(status, body);
};
`) })],
  ['mistake: the item answered without toSaved', /answers with the item's userId/, () => ({ 'handler.ts': swap(W(), 'return item ? ok(toSaved(item)) :', 'return item ? ok(item) :') })],
  ['mistake: a missing deck answered with 200', /TypeScript still reports|not_found failure \(404\)/, () => ({ 'handler.ts': swap(W(), "return item ? ok(toSaved(item)) : fail({ kind: 'not_found', what: 'progress in that deck' });", 'return ok(toSaved(item!));') })],
  ['the answer, but api-types.ts was the file run', /Test with the sample event/, () => ({ 'handler.ts': W() }), { run: 'api-types.ts' }],
  ['handler.ts emptied', /has to export the function Lambda calls/, { 'handler.ts': '' }],
  ['silenced: "as keyof typeof routes" with a test for undefined', /line 131 uses "as"/, () => ({ 'handler.ts': swap(W(), W_TAIL, W_LOOKUP('  const route = routes[event.routeKey as keyof typeof routes];')) })],
  ['silenced: "as RouteKey" behind another name', /line 132 uses "as"/, () => ({ 'handler.ts': swap(W(), W_TAIL, `type K = RouteKey;\n${W_LOOKUP('  const route = routes[event.routeKey as K];')}`) })],
  ['silenced: toSaved with two casts and a delete', /line 97 uses "as"/, () => ({ 'handler.ts': swap(W(), W_TO_SAVED, 'const toSaved = (item: ProgressItem): SavedProgress => { const copy = { ...item } as Partial<ProgressItem>; delete copy.userId; return copy as SavedProgress; };') })],
  ['mistake: another route answered as bad JSON', /should be a not_found failure \(404\)\. It was answered with 400/, () => ({ 'handler.ts': swap(W(), "return fail({ kind: 'not_found', what: 'route' });", "return fail({ kind: 'invalid_json' });") })],
  ['mistake: the deck looked up for a fixed user', /Ben asked for a deck that only Ana has progress in/, () => ({ 'handler.ts': swap(W(), 'const item = await progress.get({ userId, deckId: deckId.value });', "const item = (await progress.listBy('userId', 'f81a2c3e-7b54-4d0a-9c61-3e5d2b8a1f07')).find((i) => i.deckId === deckId.value);") })],
  ['style: the route found with Object.entries, no guard and no cast', 'PASS', () => ({ 'handler.ts': swap(W(), W_TAIL, W_LOOKUP('  const route: Route | undefined = Object.entries(routes).find(([key]) => key === event.routeKey)?.[1];')) })],
  ['style: fields named one by one, "in" for the guard, no helper function', 'PASS', () => ({ 'handler.ts': edit(W(),
    [W_TO_SAVED, 'const toSaved = (item: ProgressItem): SavedProgress => {\n  const { deckId, index, known, review, updatedAt } = item;\n  return { deckId, index, known, review, updatedAt };\n};'],
    [W_TAIL, `function isRouteKey(key: string): key is RouteKey {
  return key in routes;
}

export const handler = async (event: Event): Promise<APIGatewayProxyStructuredResultV2> => {
  const userId = signedInUser(event);
  let result: Result<SavedProgress | SavedProgress[], Failure>;
  if (!userId.ok) {
    result = userId;
  } else if (isRouteKey(event.routeKey)) {
    result = await routes[event.routeKey](event, userId.value);
  } else {
    result = fail({ kind: 'not_found', what: 'route' });
  }

  if (result.ok) return reply(200, result.value);
  const { status, body } = explain(result.error);
  return reply(status, body);
};
`]) })],
]);

// ---------------------------------------------------------------------------

const renamed = (...paths) => Object.fromEntries(paths.map((p) => [p, solutionOf('rename', p)]));
const ALL_RENAMED = ['end-to-end.ts', 'api-types.ts', 'handler.ts', 'client.ts'];
run('rename', [
  ['the answer shown', 'PASS', () => renamed(...ALL_RENAMED)],
  ['the starter', /It all works, with index\. Now make the change/, {}],
  ['only api-types.ts renamed', /found 5 places.*end-to-end\.ts \(line 10\), client\.ts \(line 45\), handler\.ts \(lines 70, 73, 78\)/, () => renamed('api-types.ts')],
  ['the function fixed, the page not', /found 2 places.*end-to-end\.ts.*client\.ts/, () => renamed('api-types.ts', 'handler.ts')],
  ['everything but the test', /found 1 place that no longer agrees.*end-to-end\.ts \(line 10\)/, () => renamed('api-types.ts', 'handler.ts', 'client.ts')],
  ['the answer, but client.ts was the file run', /Run end-to-end\.ts/, () => renamed(...ALL_RENAMED), { run: 'client.ts' }],
  ['the starter, with api-types.ts run', /Run end-to-end\.ts/, {}, { run: 'api-types.ts' }],
  ['end-to-end.ts without its last line', /end-to-end\.ts has lost its last line/, () => ({ ...renamed(...ALL_RENAMED), 'end-to-end.ts': solutionOf('rename', 'end-to-end.ts').split('// Keep this line')[0] })],
  ['silenced: the contract renamed, @ts-ignore on every error', /end-to-end\.ts line 10 has a @ts-ignore comment/, () => ({
    'api-types.ts': solutionOf('rename', 'api-types.ts'),
    'end-to-end.ts': swap(starterOf('rename', 'end-to-end.ts'), "const saved = await api.saveProgress('aws-basics', { index: 3,", "// @ts-ignore\nconst saved = await api.saveProgress('aws-basics', { index: 3,"),
    'client.ts': swap(starterOf('rename', 'client.ts'), '  return `card ${saved.index + 1}', '  // @ts-ignore\n  return `card ${saved.index + 1}'),
    'handler.ts': edit(starterOf('rename', 'handler.ts'), ['  const { index, known, review }: Unchecked<ProgressInput> = body;', '  // @ts-ignore\n  const { index, known, review }: Unchecked<ProgressInput> = body;'], ["    return fail({ kind: 'invalid_input', field: 'index',", "    // @ts-ignore\n    return fail({ kind: 'invalid_input', field: 'index',"], ['  return ok({ index, known, review });', '  // @ts-ignore\n  return ok({ index, known, review });']),
  })],
  ['silenced: position read through any, in the client and the function', /client\.ts line 45 uses the type any/, () => ({
    ...renamed('api-types.ts', 'end-to-end.ts'),
    'client.ts': swap(starterOf('rename', 'client.ts'), 'saved.index + 1', '(saved as any).position + 1'),
    'handler.ts': edit(starterOf('rename', 'handler.ts'), ['  const { index, known, review }: Unchecked<ProgressInput> = body;', '  const { position: index, known, review } = body as any;'], ["field: 'index', problem", "field: 'position', problem"], ['  return ok({ index, known, review });', '  return ok({ position: index, known, review });']),
  })],
  ['mistake: the card number without its + 1', /for position 2 it returned "card 2/, () => ({ ...renamed(...ALL_RENAMED), 'client.ts': swap(solutionOf('rename', 'client.ts'), 'saved.position + 1', 'saved.position') })],
  ['mistake: the test changed to another position', /it saves position 3/, () => ({ ...renamed(...ALL_RENAMED), 'end-to-end.ts': swap(solutionOf('rename', 'end-to-end.ts'), 'position: 3', 'position: 4') })],
  ['style: the least typing: position taken out under the old name', 'PASS', () => ({
    ...renamed('api-types.ts', 'end-to-end.ts', 'client.ts'),
    'handler.ts': edit(starterOf('rename', 'handler.ts'), ['  const { index, known, review }: Unchecked<ProgressInput> = body;', '  const { position: index, known, review }: Unchecked<ProgressInput> = body;'], ["field: 'index', problem", "field: 'position', problem"], ['  return ok({ index, known, review });', '  return ok({ position: index, known, review });']),
  })],
  ['style: other variable names in the function and the client', 'PASS', () => ({
    ...renamed(...ALL_RENAMED),
    'handler.ts': edit(solutionOf('rename', 'handler.ts'),
      ['const { position, known, review }: Unchecked<ProgressInput> = body;', 'const unchecked: Unchecked<ProgressInput> = body;\n  const at = unchecked.position;\n  const { known, review } = unchecked;'],
      ["if (typeof position !== 'number' || !Number.isInteger(position) || position < 0) {", "if (typeof at !== 'number' || !Number.isInteger(at) || at < 0) {"],
      ['return ok({ position, known, review });', 'return ok({ position: at, known, review });']),
    'client.ts': swap(solutionOf('rename', 'client.ts'), 'return `card ${saved.position + 1} · ${saved.known.length} known · ${saved.review.length} to review`;', 'const { position, known, review } = saved;\n  return `card ${position + 1} · ${known.length} known · ${review.length} to review`;'),
  })],
]);

// ---------------------------------------------------------------------------

const O = () => solutionOf('old-data', 'handler.ts');
const O_START = () => starterOf('old-data', 'handler.ts');
const O_TYPE = `interface StoredItem extends Omit<ProgressItem, 'position'> {
  position?: number; // saved since the rename
  index?: number; // saved before it
}
`;
const O_START_TO_SAVED = 'const toSaved = ({ userId, ...saved }: ProgressItem): SavedProgress => saved;';
const O_TO_SAVED = `const toSaved = ({ userId, index, position, ...rest }: StoredItem): SavedProgress => ({
  ...rest,
  position: position ?? index ?? 0,
});`;
run('old-data', [
  ['the answer shown', 'PASS', () => ({ 'handler.ts': O() })],
  ['the starter (no type errors at all)', /exam-traps was saved before the rename, and still comes back without a position\. The compiler said nothing/, {}],
  ['only the type corrected', /TypeScript still reports 2 errors/, () => ({ 'handler.ts': swap(O(), O_TO_SAVED, 'const toSaved = ({ userId, ...saved }: ProgressItem): SavedProgress => saved;') })],
  ['mistake: the old index ignored', /saved with index 1, so its position should be that number, not 0/, () => ({ 'handler.ts': swap(O(), 'position: position ?? index ?? 0,', 'position: position ?? 0,') })],
  ['mistake: the old index sent along', /still carries the old index next to position/, () => ({ 'handler.ts': swap(O(), O_TO_SAVED, 'const toSaved = ({ userId, ...saved }: StoredItem): SavedProgress => ({ ...saved, position: saved.position ?? saved.index ?? 0 });') })],
  ['mistake: the userId sent along', /still carries the userId/, () => ({ 'handler.ts': swap(O(), O_TO_SAVED, 'const toSaved = ({ index, position, ...rest }: StoredItem): SavedProgress => ({ ...rest, position: position ?? index ?? 0 });') })],
  ['the answer, but handler.ts was the file run', /Run end-to-end\.ts/, () => ({ 'handler.ts': O() }), { run: 'handler.ts' }],
  ['mistake: a position for each deck of this run, by name', /kms-keys \(another old item, which the check added\) was saved with index 5/, () => ({ 'handler.ts': swap(O_START(), O_START_TO_SAVED, "const toSaved = ({ userId, ...saved }: ProgressItem): SavedProgress => {\n  const fixed: Record<string, number> = { 'exam-traps': 1, 'aws-basics': 3 };\n  const { deckId, known, review, updatedAt } = saved;\n  return { deckId, known, review, updatedAt, position: saved.position ?? fixed[deckId] ?? 0 };\n};") })],
  ['mistake: new progress saved under the old name', /New progress should still be saved and answered with position/, () => ({ 'handler.ts': swap(O(), '    const item: ProgressItem = { userId, deckId: deckId.value, ...input.value, updatedAt: new Date().toISOString() };', '    const item = { userId, deckId: deckId.value, known: input.value.known, review: input.value.review, index: input.value.position, updatedAt: new Date().toISOString() };') })],
  ['silenced: no StoredItem, the old index read through any', /line 104 uses the type any/, () => ({ 'handler.ts': swap(O_START(), O_START_TO_SAVED, 'const toSaved = ({ userId, ...saved }: ProgressItem): SavedProgress => {\n  const { index, ...rest } = saved as any;\n  return { ...rest, position: saved.position ?? index ?? 0 };\n};') })],
  ['silenced: no StoredItem, the old index read through a cast', /line 104 uses "as"/, () => ({ 'handler.ts': swap(O_START(), O_START_TO_SAVED, 'const toSaved = ({ userId, ...saved }: ProgressItem): SavedProgress => {\n  const { index, ...rest } = saved as SavedProgress & { index?: number };\n  return { ...rest, position: saved.position ?? index ?? 0 };\n};') })],
  ['silenced: index! in place of a number for when both are missing', /line 106 uses ! to tell the compiler/, () => ({ 'handler.ts': swap(O(), 'position: position ?? index ?? 0,', 'position: position ?? index!,') })],
  ['style: ProgressItem itself made honest, no StoredItem', 'PASS', () => ({ 'handler.ts': edit(O_START(), ['interface ProgressItem extends SavedProgress {\n  userId: string;\n}', "interface ProgressItem extends Omit<SavedProgress, 'position'> {\n  userId: string;\n  position?: number;\n  index?: number;\n}"], [O_START_TO_SAVED, "function toSaved(item: ProgressItem): SavedProgress {\n  const { deckId, known, review, updatedAt } = item;\n  const position = typeof item.position === 'number' ? item.position : typeof item.index === 'number' ? item.index : 0;\n  return { deckId, position, known, review, updatedAt };\n}"]) })],
  ['style: the old name found with "in", no cast', 'PASS', () => ({ 'handler.ts': swap(O_START(), O_START_TO_SAVED, "const toSaved = ({ userId, ...saved }: ProgressItem): SavedProgress => {\n  if ('index' in saved && typeof saved.index === 'number') {\n    const { deckId, known, review, updatedAt } = saved;\n    return { deckId, known, review, updatedAt, position: saved.index };\n  }\n  return saved;\n};") })],
  ['style: an intersection type, a helper, fields named one by one', 'PASS', () => ({ 'handler.ts': edit(O(),
    [O_TYPE, "type StoredItem = Omit<ProgressItem, 'position'> & { position?: number; index?: number };\nconst positionOf = (item: StoredItem): number => (item.position !== undefined ? item.position : item.index !== undefined ? item.index : 0);\n"],
    [O_TO_SAVED, 'const toSaved = (item: StoredItem): SavedProgress => ({\n  deckId: item.deckId, position: positionOf(item), known: item.known, review: item.review, updatedAt: item.updatedAt,\n});']) })],
]);

// ---------------------------------------------------------------------------
// A line typed in the console (and the Run buttons in the lesson text) runs
// without compiling the files again, so the check gets no diagnostics. Code
// that behaves but still has type errors must not pass that way.
// ---------------------------------------------------------------------------

describe('typed-api: a console line after a run with type errors', () => {
  const sneak = (id, changed, line = '1 + 1') => it(`${id}: type errors, the right behaviour, then a console line`, async () => {
    const { verdict, cellVerdict, diagnostics } = await press(id, changed(), { cell: line });
    expect(diagnostics.length).toBeGreaterThan(0);
    expectVerdict(`${id} (the run)`, verdict, /TypeScript still reports|The compiler found/);
    expectVerdict(`${id} (the console line)`, cellVerdict, 'NULL');
  });

  sneak('typed-handler', () => ({ 'handler.ts': swap(H_START(), '  const deckId = event.pathParameters.deckId;', "  const complete = Boolean(event.pathParameters && event.pathParameters.deckId) && Boolean(event.body);\n  if (!complete) return reply(400, { message: 'no' });\n  const deckId = event.pathParameters.deckId;") }));
  sneak('validate', () => ({ 'handler.ts': `${V()}\nexport const oops: number = 'text';\n` }), 'Number.isInteger(4)');
  sneak('result-type', () => ({ 'handler.ts': `${R()}\nexport const oops: number = 'text';\n` }));
  sneak('repository', () => ({ 'repository.ts': swap(P(), "progress.listBy('userId', ANA);", "progress.listBy('userId', ANA, 1);") }));
  sneak('whole-api', () => ({ 'handler.ts': W(), 'api-types.ts': `${starterOf('whole-api', 'api-types.ts')}\nexport const oops: number = 'text';\n` }), "Object.hasOwn({ tea: 2 }, 'tea')");
  // Renamed everywhere but in the contract: it runs, and every line disagrees with api-types.ts
  sneak('rename', () => renamed('end-to-end.ts', 'handler.ts', 'client.ts'));
  sneak('old-data', () => ({ 'handler.ts': swap(O(), 'position: position ?? index ?? 0,', 'position: position || index,') }));

  it('a console line after the answer changes nothing', async () => {
    const { verdict, cellVerdict } = await press('validate', { 'handler.ts': V() }, { cell: 'Number.isInteger(4)' });
    expectVerdict('the run', verdict, 'PASS');
    expectVerdict('the console line', cellVerdict, 'NULL');
  });
});

// ---------------------------------------------------------------------------
// The scanner behind "none of them silenced": it must find a shortcut in code
// and never in a comment, a string, a template literal or a regular expression.
// ---------------------------------------------------------------------------

describe('typed-api: finding what silences the compiler', () => {
  const found = (source, options) => shortcutIn({ 'a.ts': source }, ['a.ts'], options);

  it('blanks comments, strings, template text and regular expressions, and keeps the lines', () => {
    const source = "const a = 'it is any!'; // any! as string\nconst b = `x ${a!} any!`; /* as any */\nconst c = /any!\\/[/]/.test(a);\n";
    const bare = bareCode(source);
    expect(bare.split('\n').length).toBe(source.split('\n').length);
    expect(bare.length).toBe(source.length);
    expect(bare).toContain('${a!}');
    expect(bare.replace('${a!}', '')).not.toMatch(/any|!|\bas\b/);
  });

  it('finds each shortcut, with its line', () => {
    expect(found('const a = 1;\n// @ts-ignore\nconst b: string = a;')).toMatch(/^a\.ts line 2 has a @ts-ignore comment/);
    expect(found('/* @ts-expect-error */ const b: string = 1;')).toMatch(/@ts-expect-error/);
    expect(found('// @ts-nocheck\n')).toMatch(/@ts-nocheck/);
    expect(found('const a = 1;\nconst b = JSON.parse(text) as any;')).toMatch(/^a\.ts line 2 uses the type any/);
    expect(found('function f(x: any) {}')).toMatch(/line 1 uses the type any/);
    expect(found('const list: Array<any> = [];')).toMatch(/uses the type any/);
    expect(found('const list: any[] = [];')).toMatch(/uses the type any/);
    expect(found('\n\nconst d = event.pathParameters!.deckId;')).toMatch(/^a\.ts line 3 uses !/);
    expect(found('JSON.parse(event.body!)')).toMatch(/uses !/);
    expect(found('const x = items[0]!;')).toMatch(/uses !/);
    expect(found('const s = `card ${saved.position! + 1}`;')).toMatch(/uses !/);
  });

  it('leaves ordinary code alone', () => {
    for (const source of [
      "if (!deckId) return reply(400, { message: 'Which deck? None!' });",
      'if (a !== b && !c) run();',
      'if (a!==b) run();',
      "const ok = !list.some((x) => x != null) || !(a && b);",
      "const text = 'any value will do, as long as it is there!';",
      'const text = `any ${kind} will do!`;',
      "const first = await Promise.any(tasks); // any of them, as soon as one is done!",
      '/** Takes any item. */\nconst many = 1; const company = 2;',
      "const safe = /^[a-z!]+ as any$/.test(name);",
      "import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';",
      "const half = total / 2; const rest = total / 4; // not a regular expression",
    ]) expect(found(source, { casts: { 'a.ts': true } }), source).toBeNull();
  });

  it('refuses an "as" only where a step says so', () => {
    const cast = 'const body = JSON.parse(text) as Progress;';
    expect(found(cast)).toBeNull();
    expect(found(cast, { casts: { 'a.ts': true } })).toMatch(/^a\.ts line 1 uses "as"/);
    expect(found("const roles = ['a', 'b'] as const;", { casts: { 'a.ts': true } })).toBeNull();
    expect(found("import { handler as main } from './handler.js';\nexport { main as handler };", { casts: { 'a.ts': true } })).toBeNull();
    // Opening an unchecked object up for reading is allowed where a pattern says so
    const allowed = { casts: { 'a.ts': /^(Record|Partial|Unchecked|\{)/ } };
    expect(found('const saved = value as Record<string, unknown>;', allowed)).toBeNull();
    expect(found('const saved = value as { index?: unknown };', allowed)).toBeNull();
    expect(found('const id = sub as string;', allowed)).toMatch(/uses "as"/);
    expect(found('const item = { ...body } as ProgressItem;', allowed)).toMatch(/uses "as"/);
  });

  it('finds nothing in the files the steps start from, or in the answers', () => {
    for (const s of tutorial.steps.filter((x) => x.kind === 'try')) {
      const shown = s.files.filter((f) => !f.hidden);
      const answers = typeof s.solution === 'string' ? { [s.files[0].path]: s.solution } : s.solution;
      for (const f of shown) {
        // (the whole-api starter has the "as RouteKey" its third TODO is about: the check names that one itself)
        expect(shortcutIn({ [f.path]: f.starter }, [f.path]), `${s.id} / ${f.path}`).toBeNull();
        expect(shortcutIn({ [f.path]: answers[f.path] ?? f.starter }, [f.path]), `${s.id} / ${f.path} (answer)`).toBeNull();
      }
    }
  });
});

// ---------------------------------------------------------------------------
// The page keeps the practice account between runs. A wrong run that saved
// something must not spoil the right run after it.
// ---------------------------------------------------------------------------

describe('typed-api: several runs on the same practice account', () => {
  const twice = (id, wrong, right) => it(`${id}: a wrong run, then the answer`, async () => {
    const first = await press(id, wrong());
    expect(first.verdict).not.toBe(true);
    const second = await press(id, right(), { reset: false });
    expectVerdict(id, second.verdict, 'PASS', JSON.stringify(second.result.probe));
    const third = await press(id, right(), { reset: false });
    expectVerdict(id, third.verdict, 'PASS');
  });

  twice('typed-handler', () => ({ 'handler.ts': swap(H(), H_GUARDS, "  const deckId = event.pathParameters?.deckId ?? 'unknown';\n  const progress = JSON.parse(event.body ?? '{}');\n") }), () => ({ 'handler.ts': H() }));
  twice('validate', () => ({ 'handler.ts': swap(V(), V_ITEM, '  const item: ProgressItem = { userId, deckId, ...body, updatedAt: new Date().toISOString() };\n') }), () => ({ 'handler.ts': V() }));
  twice('result-type', () => ({}), () => ({ 'handler.ts': R() }));
  twice('repository', () => ({ 'repository.ts': swap(P(), 'new GetCommand({ TableName: this.table, Key: key })', "new GetCommand({ TableName: 'StudyProgress', Key: key })") }), () => ({ 'repository.ts': P() }));
  twice('whole-api', () => ({ 'handler.ts': swap(W_START(), W_TODO2, W_GET) }), () => ({ 'handler.ts': W() }));
  twice('rename', () => ({}), () => renamed(...ALL_RENAMED));
  twice('old-data', () => ({}), () => ({ 'handler.ts': O() }));

  it('leaves the learner\'s own table as their runs made it', async () => {
    const s = step('validate');
    const { result } = await press('validate', { 'handler.ts': V() });
    // Only the sample event's write is there: nothing the check tried
    const decks = result.aws.dynamodb.StudyProgress.map((i) => `${i.userId.slice(0, 4)}/${i.deckId}`).sort();
    expect(decks).toEqual(['2c9e/aws-basics', 'f81a/aws-basics', 'f81a/exam-traps']);
    expect(result.aws.dynamodb.StudyProgress.find((i) => i.deckId === 'aws-basics' && i.userId.startsWith('f81a')).index).toBe(s.files[0].invoke.event.body ? 4 : 3);
  });
});

// ---------------------------------------------------------------------------
// The story the steps tell: each one starts where the one before ended.
// ---------------------------------------------------------------------------

describe('typed-api: the steps follow on from each other', () => {
  it('rename starts from the whole API as it was finished', () => {
    expect(starterOf('rename', 'handler.ts')).toBe(solutionOf('whole-api', 'handler.ts'));
    expect(starterOf('rename', 'api-types.ts')).toBe(starterOf('whole-api', 'api-types.ts'));
  });

  it('old-data starts from the renamed files, with only comments added to the function', () => {
    for (const path of ['end-to-end.ts', 'api-types.ts', 'client.ts']) expect(starterOf('old-data', path)).toBe(solutionOf('rename', path));
    const code = (text) => text.split('\n').filter((line) => !/^\s*\/\//.test(line)).join('\n');
    expect(code(starterOf('old-data', 'handler.ts'))).toBe(code(solutionOf('rename', 'handler.ts')));
  });

  it('the end-to-end run shows "card NaN" after the rename and a real card after the last step', async () => {
    const after = await press('rename', renamed(...ALL_RENAMED));
    expect(after.result.stdout).toContain('exam-traps: card NaN · 1 known · 0 to review');
    const fixed = await press('old-data', { 'handler.ts': O() });
    expect(fixed.result.stdout).toContain('exam-traps: card 2 · 1 known · 0 to review');
    expect(fixed.result.stdout).not.toContain('NaN');
  });

  it('the lesson shows the contract as the practice file has it', () => {
    const file = starterOf('whole-api', 'api-types.ts');
    const shown = step('shared-types').body.split('```api-types.ts\n')[1].split('\n```')[0];
    expect(file).toContain(shown);
    const stored = step('old-data').body.match(/"deckId": "exam-traps", "index": (\d+)/);
    expect(Number(stored[1])).toBe(step('old-data').scenario().aws.dynamodb.StudyProgress.items.find((i) => i.deckId === 'exam-traps').index);
  });

  it('the Build step prints the stack, and the stack synthesizes in the practice runner', async () => {
    const build = step('build');
    const stack = build.body.split('```lib/study-api-stack.ts\n')[1].split('\n```')[0];
    await jsr.reset({ scenario: {} });
    const files = { 'app.ts': "import { App } from 'aws-cdk-lib';\nimport { StudyApiStack } from './lib/study-api-stack.js';\nconst app = new App();\nnew StudyApiStack(app, 'StudyApiStack');\napp.synth();\n", 'lib/study-api-stack.ts': stack };
    const prepared = await prepareFiles(files);
    expect(prepared.diagnostics.map((d) => d.text)).toEqual([]);
    const result = await jsr.run({ path: 'app.ts', files: prepared.files, lineMaps: prepared.lineMaps });
    expect(result.error).toBeNull();
    const template = result.cdk.stacks.StudyApiStack;
    const routes = Object.values(template.Resources).filter((r) => r.Type === 'AWS::ApiGatewayV2::Route').map((r) => `${r.Properties.RouteKey} ${r.Properties.AuthorizationType}`).sort();
    expect(routes).toEqual(['GET /progress JWT', 'GET /progress/{deckId} JWT', 'PUT /progress/{deckId} JWT']);
    expect(Object.keys(template.Outputs).sort()).toEqual(['ApiUrl', 'TableName', 'UserPoolClientId', 'UserPoolId']);
  });
});

// ---------------------------------------------------------------------------
// The ```ts blocks in the lesson text have a Run button: each must run in the
// practice console without an error.
// ---------------------------------------------------------------------------

describe('typed-api: the code in the lesson text runs', () => {
  const blocksOf = (text = '') => [...text.matchAll(/```ts\n([\s\S]*?)\n```/g)].map((m) => m[1]);
  const expected = {
    'the-incident': ["'card NaN'"],
    'unknown-body': ["userId: 'someone-else'"],
    validate: ['[ true, false, false ]'],
    'errors-as-data': ["{ ok: true, value: 5 }", "{ ok: false, error: '7 is odd' }"],
    'shared-types': ["{ deckId: 'aws-basics', index: 3 }"],
    'whole-api': ['[ true, false ]'],
  };

  for (const s of tutorial.steps.filter((x) => x.body && blocksOf(x.body).length)) {
    it(`${s.id}: ${blocksOf(s.body).length} block(s)`, async () => {
      // A Run button needs a practice console that takes TypeScript
      expect(s.runtime).toBe('node');
      expect(s.lang === 'ts' || (s.files || []).some((f) => f.path.endsWith('.ts'))).toBe(true);
      expect(s.scenario).toBeTruthy();
      await jsr.reset({ scenario: s.scenario() });
      let out = '';
      for (const block of blocksOf(s.body)) {
        const result = await jsr.cell({ source: transpile(block), files: {} });
        expect(result.error, `${block}\n${result.stderr}`).toBeNull();
        out += result.stdout;
      }
      for (const text of expected[s.id] || []) expect(out).toContain(text);
      expect(Object.keys(expected)).toContain(s.id);
    });
  }
});

describe('typed-api: a Query on the sort key alone', () => {
  it('stops with the error DynamoDB gives, which the lesson text promises', async () => {
    const { result } = await press('repository', { 'repository.ts': swap(solutionOf('repository', 'repository.ts'), "ExpressionAttributeNames: { '#key': name },", "ExpressionAttributeNames: { '#key': 'deckId' },") });
    expect(result.stderr).toContain('ValidationException: Query condition missed key schema element: userId');
  });
});
