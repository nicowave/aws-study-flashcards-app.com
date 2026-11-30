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
  // TODO 1: one call to send(), a PutCommand, whose Item has ANA's userId and the deck 'aws-basics'
});

// TODO 2: a body that isn't JSON ('not json') gets a 400 with the code 'invalid_json', and nothing is sent

// TODO 3: a body with known: 's3' (text, not a list) gets a 422 whose message names 'known', and nothing is sent
