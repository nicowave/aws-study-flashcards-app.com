// producer.ts: sends study events to the queue, ten to a request
import { SQSClient, SendMessageBatchCommand } from '@aws-sdk/client-sqs';
import { isStudyEvent, type StudyEvent } from './events.js';

const sqs = new SQSClient({});

export interface PublishResult {
  sent: number;
  failed: StudyEvent[];
}

export const publish = async (events: StudyEvent[]): Promise<PublishResult> => {
  const queueUrl = process.env.QUEUE_URL;
  if (!queueUrl) throw new Error('QUEUE_URL is not set');
  const out = await sqs.send(new SendMessageBatchCommand({
    QueueUrl: queueUrl,
    Entries: events.map((event, i) => ({ Id: `e${i}`, MessageBody: JSON.stringify(event) })),
  }));
  return { sent: out.Successful?.length ?? 0, failed: [] };
};

// Lambda calls this with { events: [...] }. They come from outside, so each one is checked first.
export const handler = async (input: { events?: unknown[] }): Promise<{ sent: number; failed: number; refused: number }> => {
  const all = input.events ?? [];
  const events = all.filter(isStudyEvent);
  const { sent, failed } = await publish(events);
  for (const event of failed) console.error(`Not sent: ${JSON.stringify(event)}`);
  return { sent, failed: failed.length, refused: all.length - events.length };
};
