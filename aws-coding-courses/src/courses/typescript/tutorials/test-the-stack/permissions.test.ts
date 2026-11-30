// permissions.test.ts: who may do what, in the prod stack.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { App } from 'aws-cdk-lib';
import { Template, Match } from 'aws-cdk-lib/assertions';
import { StudyStack } from './study-stack.js';

const template = Template.fromStack(new StudyStack(new App(), 'Study', { stage: 'prod' }));
// The table's logical ID, so a test can say "this table" and not "any table"
const tableId = template.getResourceId('AWS::DynamoDB::Table');

test('the function may do three things, to the progress table only', () => {
  template.hasResourceProperties('AWS::IAM::Policy', {
    PolicyDocument: {
      Statement: [
        {
          Effect: 'Allow',
          Action: ['dynamodb:GetItem', 'dynamodb:Query', 'dynamodb:PutItem'],
          Resource: [{ 'Fn::GetAtt': [tableId, 'Arn'] }],
        },
      ],
    },
  });
});

test('every route asks for a signed-in user', () => {
  const routes = template.findResources('AWS::ApiGatewayV2::Route');
  assert.equal(Object.keys(routes).length, 3);
  for (const route of Object.values(routes)) {
    assert.equal(route.Properties.AuthorizationType, 'JWT', `${route.Properties.RouteKey} is open to anyone`);
  }
});

test('the function gets settings, not secrets', () => {
  template.hasResourceProperties('AWS::Lambda::Function', {
    Environment: {
      Variables: Match.objectEquals({ TABLE_NAME: { Ref: tableId }, STAGE: 'prod' }),
    },
  });
});
