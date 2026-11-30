import { test, mock, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { DynamoDBDocumentClient, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { handler } from './consumer.js';
import { sqsEventOf } from './test-events.js';

// No test reaches DynamoDB: send answers {} and records every call
const send = mock.method(DynamoDBDocumentClient.prototype, 'send', async () => ({}));
beforeEach(() => send.mock.resetCalls());

test('a finished deck is recorded, and nothing is reported', async () => {
  const res = await handler(sqsEventOf({ type: 'deck.completed', userId: 'ana', deckId: 'aws-basics', score: 9 }));
  assert.deepEqual(res.batchItemFailures, []);
  assert.equal(send.mock.callCount(), 1);
  const command = send.mock.calls[0].arguments[0];
  assert.ok(command instanceof UpdateCommand);
  assert.deepEqual(command.input.Key, { userId: 'ana', item: 'deck#aws-basics' });
});

test('a body that is not an event is reported, and only that one', async () => {
  const event = sqsEventOf(
    { type: 'streak.reached', userId: 'ana', days: 7 },
    'not json',
    { type: 'account.deleted', userId: 'ben' },
  );
  const res = await handler(event);
  assert.deepEqual(res.batchItemFailures, [{ itemIdentifier: event.Records[1].messageId }]);
});

test('when DynamoDB fails for one record, that record is reported and the rest go on', async () => {
  send.mock.mockImplementationOnce(async () => { throw new Error('ProvisionedThroughputExceededException'); });
  const event = sqsEventOf(
    { type: 'streak.reached', userId: 'ana', days: 7 },
    { type: 'streak.reached', userId: 'ben', days: 3 },
  );
  const res = await handler(event);
  assert.deepEqual(res.batchItemFailures, [{ itemIdentifier: event.Records[0].messageId }]);
  assert.equal(send.mock.callCount(), 2);
});
