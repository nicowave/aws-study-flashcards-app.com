// handler.ts: saves one person's progress in one deck (PUT /progress/{deckId}).
import type { APIGatewayProxyEventV2WithJWTAuthorizer, APIGatewayProxyStructuredResultV2 } from 'aws-lambda';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';

type Event = APIGatewayProxyEventV2WithJWTAuthorizer;

// What the page sends: where the person is in the deck, the ids of the cards
// they knew, and the ids of the cards to review
interface ProgressInput {
  index: number;
  known: string[];
  review: string[];
}

// What the table keeps: the same, plus whose it is, which deck, and when
interface ProgressItem extends ProgressInput {
  userId: string;
  deckId: string;
  updatedAt: string;
}

// The same property names as T, each one optional and not checked yet
type Unchecked<T> = Partial<Record<keyof T, unknown>>;

// Either a value, or an error: check `ok` to find out which
type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };

// Every way a request can fail, as data
type Failure =
  | { kind: 'unauthorized' }
  | { kind: 'not_found'; what: string }
  | { kind: 'invalid_json' }
  | { kind: 'invalid_input'; field: keyof ProgressInput; problem: string };

const ok = <T>(value: T): Result<T, Failure> => ({ ok: true, value });
const fail = (error: Failure): Result<never, Failure> => ({ ok: false, error });

const db = DynamoDBDocumentClient.from(new DynamoDBClient({}));

// A setting the function can't work without: stop when it loads, with a clear message
function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`The environment variable ${name} is not set`);
  return value;
}
const TABLE = env('TABLE_NAME');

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
  const { index, known, review }: Unchecked<ProgressInput> = body;

  if (typeof index !== 'number' || !Number.isInteger(index) || index < 0) {
    return fail({ kind: 'invalid_input', field: 'index', problem: 'must be a whole number, 0 or more' });
  }
  if (!isStringArray(known)) return fail({ kind: 'invalid_input', field: 'known', problem: 'must be a list of card ids' });
  if (!isStringArray(review)) return fail({ kind: 'invalid_input', field: 'review', problem: 'must be a list of card ids' });
  // A new object with the checked fields only: anything else in the body stays out
  return ok({ index, known, review });
}

// The status code and the message for each kind of failure
function explain(failure: Failure): { status: number; message: string } {
  switch (failure.kind) {
    case 'unauthorized': return { status: 401, message: 'Sign in first.' };
    case 'not_found': return { status: 404, message: `There is no such ${failure.what}.` };
    case 'invalid_json': return { status: 400, message: 'The body must be a JSON object.' };
    case 'invalid_input': return { status: 422, message: `${failure.field} ${failure.problem}` };
    default: {
      const unhandled: never = failure;
      return unhandled;
    }
  }
}

async function saveProgress(event: Event): Promise<Result<ProgressItem, Failure>> {
  const userId = signedInUser(event);
  if (!userId.ok) return userId;
  const deckId = deckOf(event);
  if (!deckId.ok) return deckId;
  const input = parseProgress(event.body);
  if (!input.ok) return input;

  const item: ProgressItem = { userId: userId.value, deckId: deckId.value, ...input.value, updatedAt: new Date().toISOString() };
  await db.send(new PutCommand({ TableName: TABLE, Item: item }));
  return ok(item);
}

export const handler = async (event: Event): Promise<APIGatewayProxyStructuredResultV2> => {
  const result = await saveProgress(event);
  if (result.ok) return reply(200, result.value);
  const { status, message } = explain(result.error);
  return reply(status, { code: result.error.kind, message });
};
