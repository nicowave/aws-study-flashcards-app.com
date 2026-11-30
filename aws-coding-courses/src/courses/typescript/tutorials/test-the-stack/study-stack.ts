// study-stack.ts: the study tracker, as the team deploys it. One stack class,
// two copies: dev (for trying things out) and prod (where people's progress lives).
import { Stack, StackProps, RemovalPolicy, CfnOutput, Duration } from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import { HttpApi, HttpMethod } from 'aws-cdk-lib/aws-apigatewayv2';
import { HttpLambdaIntegration } from 'aws-cdk-lib/aws-apigatewayv2-integrations';
import { HttpUserPoolAuthorizer } from 'aws-cdk-lib/aws-apigatewayv2-authorizers';
import * as cognito from 'aws-cdk-lib/aws-cognito';

// What every copy of the stack must be told: which one it is
export interface StudyStackProps extends StackProps {
  stage: 'dev' | 'prod';
}

export class StudyStack extends Stack {
  constructor(scope: Construct, id: string, props: StudyStackProps) {
    super(scope, id, props);

    // Prod keeps people's data when the stack is deleted or a resource replaced; dev cleans up
    const removalPolicy = props.stage === 'prod' ? RemovalPolicy.RETAIN : RemovalPolicy.DESTROY;

    // The "Download my progress" files: private, and encrypted
    const exportsBucket = new s3.Bucket(this, 'Exports', {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      removalPolicy,
    });

    const table = new dynamodb.Table(this, 'Progress', {
      partitionKey: { name: 'userId', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'deckId', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy,
    });

    const fn = new lambda.Function(this, 'ProgressFunction', {
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset('lambda'),
      timeout: Duration.seconds(10),
      environment: { TABLE_NAME: table.tableName, STAGE: props.stage },
    });
    // Only what the function does: read one item, list a person's items, save one
    table.grant(fn, 'dynamodb:GetItem', 'dynamodb:Query', 'dynamodb:PutItem');

    const pool = new cognito.UserPool(this, 'Users', {
      selfSignUpEnabled: true,
      signInAliases: { email: true },
      autoVerify: { email: true },
      removalPolicy,
    });
    const client = pool.addClient('WebClient', { generateSecret: false, authFlows: { userPassword: true, userSrp: true } });
    const authorizer = new HttpUserPoolAuthorizer('StudyAuth', pool, { userPoolClients: [client] });

    const api = new HttpApi(this, 'StudyApi');
    const integration = new HttpLambdaIntegration('Progress', fn);
    api.addRoutes({ path: '/progress', methods: [HttpMethod.GET], integration, authorizer });
    api.addRoutes({ path: '/progress/{deckId}', methods: [HttpMethod.GET, HttpMethod.PUT], integration, authorizer });

    new CfnOutput(this, 'ApiUrl', { value: api.url! });
    new CfnOutput(this, 'ExportsBucketName', { value: exportsBucket.bucketName });
  }
}
