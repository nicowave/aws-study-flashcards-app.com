// retention.test.ts: what each copy of the stack does with people's data.
// Written before the fix: run it, and watch it fail first.
import { test } from 'node:test';
import { App } from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { StudyStack } from './study-stack.js';

// One app per template: a new copy of the stack, for dev or for prod
const templateFor = (stage: 'dev' | 'prod') => Template.fromStack(new StudyStack(new App(), 'Study', { stage }));

const KEPT = { DeletionPolicy: 'Retain', UpdateReplacePolicy: 'Retain' };
const REMOVED = { DeletionPolicy: 'Delete', UpdateReplacePolicy: 'Delete' };
const HOLDS_DATA = ['AWS::DynamoDB::Table', 'AWS::S3::Bucket', 'AWS::Cognito::UserPool'];

for (const type of HOLDS_DATA) {
  test(`prod keeps its ${type}`, () => {
    templateFor('prod').hasResource(type, KEPT);
  });

  test(`dev removes its ${type} with the stack`, () => {
    templateFor('dev').hasResource(type, REMOVED);
  });
}
