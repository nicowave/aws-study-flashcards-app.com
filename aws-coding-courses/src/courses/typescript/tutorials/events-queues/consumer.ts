// consumer.ts: the function Lambda calls with batches from the queue
import type { SQSEvent, SQSBatchResponse, SQSBatchItemFailure } from 'aws-lambda';
import { parseEvent, type StudyEvent } from './events.js';
import { recordDeck, recordStreak, forgetUser } from './stats.js';

const handle = async (event: StudyEvent): Promise<void> => {
  switch (event.type) {
    case 'deck.completed':
      await recordDeck(event.userId, event.deckId, event.score);
      return;
    case 'streak.reached':
      await recordStreak(event.userId, event.days);
      return;
    case 'account.deleted':
      await forgetUser(event.userId);
      return;
    default: {
      // Every kind in the catalogue has a case above, so nothing is left for here
      const forgotten: never = event;
      throw new Error(`No case for ${JSON.stringify(forgotten)}`);
    }
  }
};

export const handler = async (event: SQSEvent): Promise<SQSBatchResponse> => {
  const batchItemFailures: SQSBatchItemFailure[] = [];
  for (const record of event.Records) {
    const studyEvent = parseEvent(record.body);
    if (!studyEvent) {
      console.error(`Not an event from the catalogue: ${record.messageId}`);
      batchItemFailures.push({ itemIdentifier: record.messageId });
      continue;
    }
    try {
      await handle(studyEvent);
    } catch (err) {
      console.error(`${studyEvent.type} failed: ${err instanceof Error ? err.message : String(err)}`);
      batchItemFailures.push({ itemIdentifier: record.messageId });
    }
  }
  return { batchItemFailures };
};
