// handler.ts: the study tracker's API. One function, three routes:
//   GET /progress            -> this person's saved decks
//   GET /progress/{deckId}   -> their progress in one deck
//   PUT /progress/{deckId}   -> save their progress in one deck
import type { APIGatewayProxyEventV2WithJWTAuthorizer, APIGatewayProxyStructuredResultV2 } from 'aws-lambda';
import type { SavedProgress, ProgressInput, ErrorBody, Result } from './api-types.js';
import { Repository, db } from './repository.js';

type Event = APIGatewayProxyEventV2WithJWTAuthorizer;

// What the table keeps: what the API answers with, plus whose it is
interface ProgressItem extends SavedProgress {
  userId: string;
}

// The same property names as T, each one optional and not checked yet
type Unchecked<T> = Partial<Record<keyof T, unknown>>;

// Every way a request can fail, as data. Each kind is one of the API's error codes.
type Failure =
  | { kind: 'unauthorized' }
  | { kind: 'not_found'; what: string }
  | { kind: 'invalid_json' }
  | { kind: 'invalid_input'; field: keyof ProgressInput; problem: string };

const ok = <T>(value: T): Result<T, Failure> => ({ ok: true, value });
const fail = (error: Failure): Result<never, Failure> => ({ ok: false, error });

// A setting the function can't work without: stop when it loads, with a clear message
function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`The environment variable ${name} is not set`);
  return value;
}

// TODO 1: ProgressItem describes the items this code writes. The table also holds
//         items written before the rename, with `index` and no `position`.
//         Describe what is really there, as an interface StoredItem (see the text
//         above the editors), and make this a repository of StoredItems.
const progress = new Repository<ProgressItem, 'userId' | 'deckId'>(db, env('TABLE_NAME'));

// Every answer goes back through API Gateway as JSON text
const reply = (statusCode: number, body: unknown): APIGatewayProxyStructuredResultV2 => ({
  statusCode,
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
});

// Who is calling, from the token the authorizer checked
function signedInUser(event: Event): Result<string, Failure> {
  const sub = event.requestContext.authorizer.jwt.claims.sub;
  return typeof sub === 'string' ? ok(sub) : fail({ kind: 'unauthorized' });
}

// Which deck, from the path: lowercase letters, digits and dashes
function deckOf(event: Event): Result<string, Failure> {
  const deckId = event.pathParameters?.deckId;
  return deckId && /^[a-z0-9-]{1,64}$/.test(deckId) ? ok(deckId) : fail({ kind: 'not_found', what: 'deck' });
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

// The body's text as a checked ProgressInput, or the reason it isn't one
function parseProgress(text: string | undefined): Result<ProgressInput, Failure> {
  let body: unknown;
  try {
    body = JSON.parse(text ?? '');
  } catch {
    return fail({ kind: 'invalid_json' });
  }
  if (typeof body !== 'object' || body === null || Array.isArray(body)) return fail({ kind: 'invalid_json' });
  const { position, known, review }: Unchecked<ProgressInput> = body;

  if (typeof position !== 'number' || !Number.isInteger(position) || position < 0) {
    return fail({ kind: 'invalid_input', field: 'position', problem: 'must be a whole number, 0 or more' });
  }
  if (!isStringArray(known)) return fail({ kind: 'invalid_input', field: 'known', problem: 'must be a list of card ids' });
  if (!isStringArray(review)) return fail({ kind: 'invalid_input', field: 'review', problem: 'must be a list of card ids' });
  // A new object with the checked fields only: anything else in the body stays out
  return ok({ position, known, review });
}

// The status code and the body for each kind of failure
function explain(failure: Failure): { status: number; body: ErrorBody } {
  const answer = (status: number, message: string) => ({ status, body: { code: failure.kind, message } });
  switch (failure.kind) {
    case 'unauthorized': return answer(401, 'Sign in first.');
    case 'not_found': return answer(404, `There is no such ${failure.what}.`);
    case 'invalid_json': return answer(400, 'The body must be a JSON object.');
    case 'invalid_input': return answer(422, `${failure.field} ${failure.problem}`);
    default: {
      const unhandled: never = failure;
      return unhandled;
    }
  }
}

// What the API answers with: the item without the userId (the caller knows who they are)
// TODO 2: take a StoredItem, and always answer with a position: the item's own,
//         or its old index when it has no position. Never answer with an index.
const toSaved = ({ userId, ...saved }: ProgressItem): SavedProgress => saved;

// --- The routes ---

type RouteKey = 'GET /progress' | 'GET /progress/{deckId}' | 'PUT /progress/{deckId}';
type Route = (event: Event, userId: string) => Promise<Result<SavedProgress | SavedProgress[], Failure>>;

// One entry for every RouteKey: leave one out and this object doesn't compile
const routes: Record<RouteKey, Route> = {
  'GET /progress': async (event, userId) => {
    const items = await progress.listBy('userId', userId);
    return ok(items.map(toSaved));
  },

  'GET /progress/{deckId}': async (event, userId) => {
    const deckId = deckOf(event);
    if (!deckId.ok) return deckId;
    const item = await progress.get({ userId, deckId: deckId.value });
    return item ? ok(toSaved(item)) : fail({ kind: 'not_found', what: 'progress in that deck' });
  },

  'PUT /progress/{deckId}': async (event, userId) => {
    const deckId = deckOf(event);
    if (!deckId.ok) return deckId;
    const input = parseProgress(event.body);
    if (!input.ok) return input;
    const item: ProgressItem = { userId, deckId: deckId.value, ...input.value, updatedAt: new Date().toISOString() };
    await progress.put(item);
    return ok(toSaved(item));
  },
};

const isRouteKey = (key: string): key is RouteKey => Object.hasOwn(routes, key);

async function answer(event: Event): Promise<Result<SavedProgress | SavedProgress[], Failure>> {
  const userId = signedInUser(event);
  if (!userId.ok) return userId;
  if (!isRouteKey(event.routeKey)) return fail({ kind: 'not_found', what: 'route' });
  return routes[event.routeKey](event, userId.value);
}

export const handler = async (event: Event): Promise<APIGatewayProxyStructuredResultV2> => {
  const result = await answer(event);
  if (result.ok) return reply(200, result.value);
  const { status, body } = explain(result.error);
  return reply(status, body);
};
