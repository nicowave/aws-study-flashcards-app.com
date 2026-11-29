// end-to-end.ts: the page's client and the function, joined by a pretend API Gateway
// (gateway.ts, not shown). No network and no real AWS account: a test for every push.
import { handler } from './handler.js';
import { createClient, scoreLine } from './client.js';
import { gateway } from './gateway.js';

const ANA = 'f81a2c3e-7b54-4d0a-9c61-3e5d2b8a1f07';
const api = createClient('https://api.example.com', 'a-test-token', gateway(handler, ANA));

const saved = await api.saveProgress('aws-basics', { position: 3, known: ['s3', 'lambda'], review: ['iam-role'] });
console.log(saved.ok ? `saved: ${scoreLine(saved.value)}` : `not saved: ${saved.error.code} (${saved.error.message})`);

const all = await api.listProgress();
if (all.ok) for (const deck of all.value) console.log(`${deck.deckId}: ${scoreLine(deck)}`);

const missing = await api.getProgress('no-such-deck');
console.log(missing.ok ? 'found?' : `no-such-deck: ${missing.error.code} (${missing.error.message})`);

// Keep this line: the check under the editors uses what it exports.
export { api, handler, createClient, scoreLine };
