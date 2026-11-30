// bucket.test.ts: what must stay true of the exports bucket.
import { test } from 'node:test';
import { App } from 'aws-cdk-lib';
import { Template, Match } from 'aws-cdk-lib/assertions';
import { StudyStack } from './study-stack.js';

// Build the stack, and read the template it synthesizes. Nothing is deployed.
const app = new App();
const stack = new StudyStack(app, 'Study');
const template = Template.fromStack(stack);

test('the stack has one bucket', () => {
  template.resourceCountIs('AWS::S3::Bucket', 1);
});

// TODO 1: a test that the bucket blocks all four kinds of public access

// TODO 2: a test that the bucket is encrypted with S3 managed keys (AES256)
