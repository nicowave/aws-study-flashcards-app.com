// consumer.ts: the function Lambda calls with batches from the queue
import type { SQSEvent, SQSBatchResponse } from 'aws-lambda';
import { type StudyEvent } from './events.js';
import { recordDeck, recordStreak, forgetUser } from './stats.js';

const handle = async (event: StudyEvent): Promise<void> => {
  switch (event.type) {
    case 'deck.completed':
      await recordDeck(event.userId, event.deckId, event.score);
      return;
    case 'streak.reached':
      await recordStreak(event.userId, event.days);
      return;
    default: {
      // Every kind in the catalogue has a case above, so nothing is left for here
      const forgotten: never = event;
      throw new Error(`No case for ${JSON.stringify(forgotten)}`);
    }
  }
};

export const handler = async (event: SQSEvent): Promise<SQSBatchResponse> => {
  for (const record of event.Records) {
    const studyEvent = JSON.parse(record.body) as StudyEvent;
    await handle(studyEvent);
  }
  return { batchItemFailures: [] };
};
