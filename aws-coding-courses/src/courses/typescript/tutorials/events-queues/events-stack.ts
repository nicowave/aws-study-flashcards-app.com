// events-stack.ts: the queue between the two functions, as code
import { App, Stack, StackProps, Duration, RemovalPolicy } from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as sqs from 'aws-cdk-lib/aws-sqs';
import { NodejsFunction } from 'aws-cdk-lib/aws-lambda-nodejs';
import { SqsEventSource } from 'aws-cdk-lib/aws-lambda-event-sources';

export class StudyEventsStack extends Stack {
  constructor(scope: Construct, id: string, props?: StackProps) {
    super(scope, id, props);

    const stats = new dynamodb.Table(this, 'Stats', {
      partitionKey: { name: 'userId', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'item', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      removalPolicy: RemovalPolicy.DESTROY, // practice only: deleting the stack deletes the table
    });

    // Messages that failed 5 times wait here for someone to look at them
    const deadLetters = new sqs.Queue(this, 'EventsDlq', {
      retentionPeriod: Duration.days(14),
    });

    const consumerTimeout = Duration.seconds(30);
    const queue = new sqs.Queue(this, 'Events', {
      visibilityTimeout: Duration.seconds(consumerTimeout.toSeconds() * 6),
      deadLetterQueue: { queue: deadLetters, maxReceiveCount: 5 },
    });

    const producer = new NodejsFunction(this, 'Producer', {
      entry: 'src/producer.ts',
      runtime: lambda.Runtime.NODEJS_24_X,
      environment: { QUEUE_URL: queue.queueUrl },
    });
    queue.grantSendMessages(producer);

    const consumer = new NodejsFunction(this, 'Consumer', {
      entry: 'src/consumer.ts',
      runtime: lambda.Runtime.NODEJS_24_X,
      timeout: consumerTimeout,
      environment: { STATS_TABLE: stats.tableName },
    });
    stats.grant(consumer, 'dynamodb:UpdateItem', 'dynamodb:PutItem', 'dynamodb:Query', 'dynamodb:DeleteItem');
    consumer.addEventSource(new SqsEventSource(queue, {
      batchSize: 10,
      reportBatchItemFailures: true,
    }));
  }
}

const app = new App();
new StudyEventsStack(app, 'StudyEvents');
app.synth();
