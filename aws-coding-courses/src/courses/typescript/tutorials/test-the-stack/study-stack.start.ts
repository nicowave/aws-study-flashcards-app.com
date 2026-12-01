// study-stack.ts: the study tracker, as the team deploys it to production.
// (In the first version, the removal policies were copied from the practice stack.)
import { Stack, StackProps, RemovalPolicy, CfnOutput, Duration } from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import { HttpApi, HttpMethod } from 'aws-cdk-lib/aws-apigatewayv2';
import { HttpLambdaIntegration } from 'aws-cdk-lib/aws-apigatewayv2-integrations';
import { HttpUserPoolAuthorizer } from 'aws-cdk-lib/aws-apigatewayv2-authorizers';
import * as cognito from 'aws-cdk-lib/aws-cognito';

export class StudyStack extends Stack {
  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    // The "Download my progress" files: private, and encrypted
    const exportsBucket = new s3.Bucket(this, 'Exports', {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      removalPolicy: RemovalPolicy.DESTROY,
    });

    const table = new dynamodb.Table(this, 'Progress', {
      partitionKey: { name: 'userId', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'deckId', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: RemovalPolicy.DESTROY,
    });

    const fn = new lambda.Function(this, 'ProgressFunction', {
      runtime: lambda.Runtime.NODEJS_24_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset('lambda'),
      timeout: Duration.seconds(10),
      environment: { TABLE_NAME: table.tableName },
    });
    // Only what the function does: read one item, list a person's items, save one
    table.grant(fn, 'dynamodb:GetItem', 'dynamodb:Query', 'dynamodb:PutItem');

    const pool = new cognito.UserPool(this, 'Users', {
      selfSignUpEnabled: true,
      signInAliases: { email: true },
      autoVerify: { email: true },
      removalPolicy: RemovalPolicy.DESTROY,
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
