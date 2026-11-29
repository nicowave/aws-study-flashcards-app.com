// api-types.ts: everything the page and the function agree on.
// Only types live here, so this file compiles to nothing:
// sharing it adds zero bytes to the page or to the function.

/** One person's progress in one deck, the way the API answers. */
export interface SavedProgress {
  deckId: string;
  position: number; // where they are in the deck
  known: string[]; // ids of the cards they knew
  review: string[]; // ids of the cards to see again
  updatedAt: string; // when it was saved, set by the function
}

/** What the page sends to save progress: everything the function doesn't fill in itself. */
export type ProgressInput = Omit<SavedProgress, 'deckId' | 'updatedAt'>;

/** Every way a request can fail. */
export type ErrorCode = 'unauthorized' | 'not_found' | 'invalid_json' | 'invalid_input';

/** The body of every answer that isn't a success. */
export interface ErrorBody {
  code: ErrorCode;
  message: string;
}

/** Either a value, or an error: check `ok` to find out which. */
export type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };
