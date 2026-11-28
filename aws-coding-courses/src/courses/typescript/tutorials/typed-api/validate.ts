// handler.ts: saves one person's progress in one deck (PUT /progress/{deckId}).
import type { APIGatewayProxyEventV2WithJWTAuthorizer, APIGatewayProxyStructuredResultV2 } from 'aws-lambda';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';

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

// The body as a value nobody has checked: undefined when it's missing or isn't JSON
function readJson(text: string | undefined): unknown {
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return undefined; // not JSON at all
  }
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function isProgressInput(value: unknown): value is ProgressInput {
  if (typeof value !== 'object' || value === null) return false;
  const body: Unchecked<ProgressInput> = value;
  return typeof body.index === 'number' && Number.isInteger(body.index) && body.index >= 0
    && isStringArray(body.known)
    && isStringArray(body.review);
}

export const handler = async (event: APIGatewayProxyEventV2WithJWTAuthorizer): Promise<APIGatewayProxyStructuredResultV2> => {
  // A claim can be text, a number, true or false, or a list. A user id is text.
  const userId = event.requestContext.authorizer.jwt.claims.sub;
  if (typeof userId !== 'string') return reply(401, { message: 'Sign in first.' });
  const deckId = event.pathParameters?.deckId;
  if (!deckId) return reply(400, { message: 'Which deck? The path has no deckId.' });

  const body = readJson(event.body);
  if (!isProgressInput(body)) return reply(400, { message: 'Send index, known and review.' });

  // Only the fields that were checked: anything else the request sent stays out
  const item: ProgressItem = {
    userId,
    deckId,
    index: body.index,
    known: body.known,
    review: body.review,
    updatedAt: new Date().toISOString(),
  };
  await db.send(new PutCommand({ TableName: TABLE, Item: item }));
  return reply(200, item);
};
