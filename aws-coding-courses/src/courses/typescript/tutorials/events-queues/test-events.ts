// test-events.ts: SQS events for tests, shaped like the ones Lambda sends
import type { SQSEvent, SQSRecord } from 'aws-lambda';
import type { StudyEvent } from './events.js';

let count = 0;

// One record per body: a StudyEvent is sent as JSON, text as it is (to test bodies that aren't events)
export const recordOf = (body: StudyEvent | string): SQSRecord => {
  count += 1;
  return {
    messageId: `0000000${count}-test-4000-8000-message`,
    receiptHandle: `AQEB-test-handle-${count}`,
    body: typeof body === 'string' ? body : JSON.stringify(body),
    attributes: { ApproximateReceiveCount: '1', SentTimestamp: '1764500000000', SenderId: 'AIDAEXAMPLEUSERID1234', ApproximateFirstReceiveTimestamp: '1764500000001' },
    messageAttributes: {},
    md5OfBody: '',
    eventSource: 'aws:sqs',
    eventSourceARN: 'arn:aws:sqs:us-east-1:111122223333:study-events',
    awsRegion: 'us-east-1',
  };
};

export const sqsEventOf = (...bodies: (StudyEvent | string)[]): SQSEvent => ({ Records: bodies.map(recordOf) });
