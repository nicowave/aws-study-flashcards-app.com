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
  // TODO 1: JSON.parse throws on text that isn't JSON. Catch that and return undefined.
  return JSON.parse(text ?? 'null');
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function isProgressInput(value: unknown): value is ProgressInput {
  // TODO 2: true only for an object (and not null) whose index is a whole number,
  //         0 or more, and whose known and review are lists of strings.
  //         Once you know it's an object: const body: Unchecked<ProgressInput> = value;
  return true;
}

export const handler = async (event: APIGatewayProxyEventV2WithJWTAuthorizer): Promise<APIGatewayProxyStructuredResultV2> => {
  const userId = event.requestContext.authorizer.jwt.claims.sub;
  const deckId = event.pathParameters?.deckId;
  if (!deckId) return reply(400, { message: 'Which deck? The path has no deckId.' });

  const body = readJson(event.body);
  if (!isProgressInput(body)) return reply(400, { message: 'Send index, known and review.' });

  // TODO 3: now that the body has a real type, the compiler can check this line,
  //         and it finds something wrong with userId. Fix the cause.
  // TODO 4: ...body copies every field the request sent, checked or not.
  //         Copy the three checked fields by name instead.
  const item: ProgressItem = { userId, deckId, ...body, updatedAt: new Date().toISOString() };
  await db.send(new PutCommand({ TableName: TABLE, Item: item }));
  return reply(200, item);
};
