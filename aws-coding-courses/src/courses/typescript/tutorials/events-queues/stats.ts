// stats.ts: what the consumer does with each event, in the StudyStats table
// (userId + item). Given: you don't need to change it.
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, UpdateCommand, PutCommand, QueryCommand, DeleteCommand } from '@aws-sdk/lib-dynamodb';

const db = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const TABLE = process.env.STATS_TABLE ?? 'StudyStats';

// The best score per deck: a second, lower score for the same deck changes nothing
export const recordDeck = async (userId: string, deckId: string, score: number): Promise<void> => {
  await db.send(new UpdateCommand({
    TableName: TABLE,
    Key: { userId, item: `deck#${deckId}` },
    UpdateExpression: 'SET best = :score',
    ConditionExpression: 'attribute_not_exists(best) OR best < :score',
    ExpressionAttributeValues: { ':score': score },
  })).catch((err: unknown) => {
    if (err instanceof Error && err.name === 'ConditionalCheckFailedException') return; // (already as good or better)
    throw err;
  });
};

export const recordStreak = async (userId: string, days: number): Promise<void> => {
  await db.send(new PutCommand({ TableName: TABLE, Item: { userId, item: 'streak', days } }));
};

// Everything the table keeps about one person
export const forgetUser = async (userId: string): Promise<void> => {
  const { Items = [] } = await db.send(new QueryCommand({
    TableName: TABLE,
    KeyConditionExpression: 'userId = :u',
    ExpressionAttributeValues: { ':u': userId },
  }));
  for (const item of Items) {
    await db.send(new DeleteCommand({ TableName: TABLE, Key: { userId, item: item.item } }));
  }
};
