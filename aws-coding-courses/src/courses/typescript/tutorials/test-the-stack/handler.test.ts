// handler.test.ts: the API's PUT route, tested without AWS.
import { test, beforeEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';
import { handler } from './handler.js';
import { putProgress, ANA } from './test-events.js';

// Every document client's send() is replaced with this stand-in: nothing reaches
// DynamoDB, and the tests can ask what the handler tried to send
const send = mock.method(DynamoDBDocumentClient.prototype, 'send', async () => ({}));
beforeEach(() => send.mock.resetCalls()); // each test counts its own calls

test('good progress is saved for the signed-in person', async () => {
  const res = await handler(putProgress('aws-basics', JSON.stringify({ position: 4, known: ['s3'], review: [] })));
  assert.equal(res.statusCode, 200);
  assert.equal(send.mock.callCount(), 1);
  const command = send.mock.calls[0].arguments[0];
  assert.ok(command instanceof PutCommand);
  assert.equal(command.input.Item?.userId, ANA);
  assert.equal(command.input.Item?.deckId, 'aws-basics');
});

test('a body that is not JSON gets a 400, and nothing is saved', async () => {
  const res = await handler(putProgress('aws-basics', 'not json'));
  assert.equal(res.statusCode, 400);
  assert.equal(JSON.parse(res.body ?? '').code, 'invalid_json');
  assert.equal(send.mock.callCount(), 0);
});

test('a field of the wrong kind gets a 422 that names it, and nothing is saved', async () => {
  const res = await handler(putProgress('aws-basics', JSON.stringify({ position: 4, known: 's3', review: [] })));
  assert.equal(res.statusCode, 422);
  assert.match(JSON.parse(res.body ?? '').message, /known/);
  assert.equal(send.mock.callCount(), 0);
});
