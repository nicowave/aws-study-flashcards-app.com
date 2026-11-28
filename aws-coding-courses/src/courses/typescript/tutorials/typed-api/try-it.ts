// try-it.ts: calls the deployed API the way the page would, from your terminal.
//   API_URL=https://... TOKEN=eyJ... npx tsx src/try-it.ts
import { createClient, scoreLine } from './client.js';

async function main(): Promise<void> {
  const { API_URL, TOKEN } = process.env;
  if (!API_URL || !TOKEN) throw new Error('Set API_URL and TOKEN first');
  const api = createClient(API_URL, TOKEN);

  const saved = await api.saveProgress('aws-basics', { position: 3, known: ['s3', 'lambda'], review: ['iam-role'] });
  console.log(saved.ok ? `saved: ${scoreLine(saved.value)}` : `not saved: ${saved.error.code} (${saved.error.message})`);

  const all = await api.listProgress();
  if (all.ok) for (const deck of all.value) console.log(`${deck.deckId}: ${scoreLine(deck)}`);

  const missing = await api.getProgress('no-such-deck');
  console.log(missing.ok ? 'found?' : `no-such-deck: ${missing.error.code} (${missing.error.message})`);
}

main().catch((err: unknown) => {
  console.error(err);
  process.exitCode = 1;
});
