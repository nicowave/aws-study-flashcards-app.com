// events.ts: the one list of events the study tracker sends through its queue.
// The producer and the consumer both import this file, so a change here is
// checked on both sides before anything is deployed.

// What a field holds, written as text so the list can be checked when the code runs too
type FieldKind = 'string' | 'number';

export const CATALOGUE = {
  'deck.completed': { userId: 'string', deckId: 'string', score: 'number' },
  'streak.reached': { userId: 'string', days: 'number' },
  'account.deleted': { userId: 'string' },
} as const satisfies Record<string, Record<string, FieldKind>>;

// The types come from the catalogue, so they can't drift apart from it
export type EventType = keyof typeof CATALOGUE;
type FieldType<K> = K extends 'string' ? string : number;
type EventOf<T extends EventType> = { type: T } & { -readonly [F in keyof (typeof CATALOGUE)[T]]: FieldType<(typeof CATALOGUE)[T][F]> };
export type StudyEvent = { [T in EventType]: EventOf<T> }[EventType];

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

// Checks a value from outside (a message body) against the catalogue
export const isStudyEvent = (value: unknown): value is StudyEvent => {
  if (!isRecord(value)) return false;
  const entry = Object.entries(CATALOGUE).find(([type]) => type === value.type);
  if (!entry) return false;
  return Object.entries(entry[1]).every(([field, kind]) => typeof value[field] === kind);
};

export const parseEvent = (body: string): StudyEvent | null => {
  try {
    const value: unknown = JSON.parse(body);
    return isStudyEvent(value) ? value : null;
  } catch {
    return null;
  }
};

// --- Try it ---
const examples: StudyEvent[] = [
  { type: 'deck.completed', userId: 'ana', deckId: 'aws-basics', score: 9 },
  { type: 'streak.reached', userId: 'ana', days: 7 },
  { type: 'account.deleted', userId: 'ben' },
];
for (const event of examples) console.log(event.type, isStudyEvent(event));
console.log(parseEvent('{"type":"streak.reached","userId":"ana","days":"seven"}'));
