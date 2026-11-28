// repository.ts: reads and writes one DynamoDB table, with types.
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, PutCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';

// One client for the whole function, made when the file loads
export const db = DynamoDBDocumentClient.from(new DynamoDBClient({}));

// Item:    what one item in the table looks like.
// KeyName: which of its properties make up the primary key.
export class Repository<Item extends object, KeyName extends keyof Item & string> {
  private readonly db: DynamoDBDocumentClient;
  private readonly table: string;

  constructor(client: DynamoDBDocumentClient, table: string) {
    this.db = client;
    this.table = table;
  }

  // One item by its whole key, or undefined when there is none
  async get(key: Pick<Item, KeyName>): Promise<Item | undefined> {
    const out = await this.db.send(new GetCommand({ TableName: this.table, Key: key }));
    // Here and in listBy, this file takes the table's word for it: `as` checks nothing when the code runs
    return out.Item as Item | undefined;
  }

  // Create the item, or replace the one with the same key
  async put(item: Item): Promise<void> {
    await this.db.send(new PutCommand({ TableName: this.table, Item: item }));
  }

  // Every item whose key attribute `name` equals `value`, sorted by the sort key.
  // (One Query answers with up to 1 MB of items: plenty for one person's decks.)
  async listBy<Name extends KeyName>(name: Name, value: Item[Name]): Promise<Item[]> {
    const out = await this.db.send(new QueryCommand({
      TableName: this.table,
      KeyConditionExpression: '#key = :value',
      ExpressionAttributeNames: { '#key': name },
      ExpressionAttributeValues: { ':value': value },
    }));
    return (out.Items ?? []) as Item[];
  }
}

// --- Try it on the study tracker's table ---

interface ProgressItem {
  userId: string;
  deckId: string;
  index: number;
  known: string[];
  review: string[];
  updatedAt: string;
}

const progress = new Repository<ProgressItem, 'userId' | 'deckId'>(db, 'StudyProgress');
const ANA = 'f81a2c3e-7b54-4d0a-9c61-3e5d2b8a1f07';

const one = await progress.get({ userId: ANA, deckId: 'aws-basics' });
console.log('aws-basics:', one ? `card ${one.index + 1}, ${one.known.length} known` : 'nothing saved');

const none = await progress.get({ userId: ANA, deckId: 'no-such-deck' });
console.log('no-such-deck:', none ? 'found?' : 'nothing saved');

const all = await progress.listBy('userId', ANA);
console.log('decks:', all.map((item) => item.deckId).join(', ') || 'none');
