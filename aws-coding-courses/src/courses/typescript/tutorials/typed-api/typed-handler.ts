// handler.ts: saves one person's progress in one deck (PUT /progress/{deckId}).
// This is the JavaScript version with one change: the event and the answer have types.
import type { APIGatewayProxyEventV2WithJWTAuthorizer, APIGatewayProxyStructuredResultV2 } from 'aws-lambda';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';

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

export const handler = async (event: APIGatewayProxyEventV2WithJWTAuthorizer): Promise<APIGatewayProxyStructuredResultV2> => {
  // The JWT authorizer already checked the token: the user is whoever it says
  const userId = event.requestContext.authorizer.jwt.claims.sub;
  const deckId = event.pathParameters?.deckId;
  if (!deckId) return reply(400, { message: 'Which deck? The path has no deckId.' });
  if (!event.body) return reply(400, { message: 'Send the progress as JSON in the body.' });
  const progress = JSON.parse(event.body);

  const item = { userId, deckId, ...progress, updatedAt: new Date().toISOString() };
  await db.send(new PutCommand({ TableName: TABLE, Item: item }));
  return reply(200, item);
};
