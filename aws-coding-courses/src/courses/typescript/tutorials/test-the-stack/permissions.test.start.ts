// permissions.test.ts: who may do what, in the prod stack.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { App } from 'aws-cdk-lib';
import { Template, Match } from 'aws-cdk-lib/assertions';
import { StudyStack } from './study-stack.js';

const template = Template.fromStack(new StudyStack(new App(), 'Study', { stage: 'prod' }));
// The table's logical ID, so a test can say "this table" and not "any table"
const tableId = template.getResourceId('AWS::DynamoDB::Table');

// TODO 1: the function's policy has exactly one statement: it allows
//         dynamodb:GetItem, dynamodb:Query and dynamodb:PutItem, on this table only

// TODO 2: there are three routes, and every one of them has AuthorizationType JWT

// TODO 3: the function's environment variables are exactly TABLE_NAME
//         (the table's name) and STAGE ('prod'): settings, and no secrets
