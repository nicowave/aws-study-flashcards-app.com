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
    // TODO 1: send a GetCommand with this.table and the key. Its answer has no Item
    //         when nothing matches. Return out.Item, stated to be an Item: `as Item | undefined`
    return undefined;
  }

  // Create the item, or replace the one with the same key
  async put(item: Item): Promise<void> {
    // TODO 2: send a PutCommand with this.table and the item
  }

  // Every item whose key attribute `name` equals `value`, sorted by the sort key.
  // (One Query answers with up to 1 MB of items: plenty for one person's decks.)
  async listBy<Name extends KeyName>(name: Name, value: Item[Name]): Promise<Item[]> {
    // TODO 3: send a QueryCommand with KeyConditionExpression '#key = :value',
    //         ExpressionAttributeNames { '#key': name } and ExpressionAttributeValues { ':value': value },
    //         and return its Items (an empty list when there are none) `as Item[]`
    return [];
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

const one = await progress.get({ userId: ANA });
console.log('aws-basics:', one ? `card ${one.index + 1}, ${one.known.length} known` : 'nothing saved');

const none = await progress.get({ userId: ANA, deckId: 'no-such-deck' });
console.log('no-such-deck:', none ? 'found?' : 'nothing saved');

const all = await progress.listBy('user', ANA);
console.log('decks:', all.map((item) => item.deckId).join(', ') || 'none');
