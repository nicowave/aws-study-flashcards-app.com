// table.test.ts: the progress table, in both copies of the stack.
import { test, describe } from 'node:test';
import { App } from 'aws-cdk-lib';
import { Template, Match } from 'aws-cdk-lib/assertions';
import { StudyStack } from './study-stack.js';

const templateFor = (stage: 'dev' | 'prod') => Template.fromStack(new StudyStack(new App(), 'Study', { stage }));

describe('the progress table', () => {
  const prod = templateFor('prod');

  test('has the keys the function reads: userId, then deckId', () => {
    prod.hasResourceProperties('AWS::DynamoDB::Table', {
      KeySchema: [
        { AttributeName: 'userId', KeyType: 'HASH' },
        { AttributeName: 'deckId', KeyType: 'RANGE' },
      ],
      AttributeDefinitions: Match.arrayWith([
        { AttributeName: 'userId', AttributeType: 'S' },
        { AttributeName: 'deckId', AttributeType: 'S' },
      ]),
    });
  });

  test('is billed per request', () => {
    prod.hasResourceProperties('AWS::DynamoDB::Table', {
      BillingMode: 'PAY_PER_REQUEST',
      ProvisionedThroughput: Match.absent(),
    });
  });

  test('is kept in prod', () => {
    prod.hasResource('AWS::DynamoDB::Table', { DeletionPolicy: 'Retain', UpdateReplacePolicy: 'Retain' });
  });

  test('is deleted with the dev stack', () => {
    templateFor('dev').hasResource('AWS::DynamoDB::Table', { DeletionPolicy: 'Delete' });
  });
});
