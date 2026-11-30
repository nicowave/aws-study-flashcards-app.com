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

// TODO 1: a batch of three where the middle body is 'not json'.
// Only that record's messageId is in batchItemFailures.

// TODO 2: make the first call to send() throw, with a batch of two streak.reached events.
// Only the first record is reported, and send() was still called for the second.
