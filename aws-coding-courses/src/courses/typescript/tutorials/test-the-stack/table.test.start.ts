// table.test.ts: the progress table, in both copies of the stack.
import { test, describe } from 'node:test';
import { App } from 'aws-cdk-lib';
import { Template, Match } from 'aws-cdk-lib/assertions';
import { StudyStack } from './study-stack.js';

const templateFor = (stage: 'dev' | 'prod') => Template.fromStack(new StudyStack(new App(), 'Study', { stage }));

describe('the progress table', () => {
  const prod = templateFor('prod');

  // TODO 1: its keys: partition key userId, sort key deckId, both strings

  // TODO 2: it's billed per request

  // TODO 3: prod keeps it when the stack is deleted or the table replaced

  // TODO 4: dev deletes it with the stack
});
