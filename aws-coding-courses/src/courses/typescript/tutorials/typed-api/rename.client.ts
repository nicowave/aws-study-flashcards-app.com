// client.ts: how the page talks to the API. It shares api-types.ts with the function.
import type { SavedProgress, ProgressInput, ErrorBody, Result } from './api-types.js';

// The part of fetch() this file uses, so a test can pass in a stand-in
export type Send = (url: string, init: { method: string; headers: Record<string, string>; body?: string }) =>
  Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>;

// What a call can fail with: an error the function answered with, or anything
// else (API Gateway's own answers, such as a 401 for a missing token)
export type CallError = ErrorBody | { code: 'unexpected'; message: string };

function isErrorBody(value: unknown): value is ErrorBody {
  if (typeof value !== 'object' || value === null) return false;
  const body: Partial<Record<keyof ErrorBody, unknown>> = value;
  return typeof body.code === 'string' && typeof body.message === 'string';
}

export function createClient(baseUrl: string, token: string, send: Send = fetch) {
  const root = baseUrl.replace(/\/$/, '');

  async function call<T>(method: string, path: string, body?: unknown): Promise<Result<T, CallError>> {
    const res = await send(`${root}${path}`, {
      method,
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data: unknown = await res.json().catch(() => undefined);
    // The page takes its own API's word for the shape of a success: this `as` is
    // the only place it does. Both sides were compiled against api-types.ts.
    if (res.ok) return { ok: true, value: data as T };
    if (isErrorBody(data)) return { ok: false, error: data };
    return { ok: false, error: { code: 'unexpected', message: `The API answered ${res.status}` } };
  }

  return {
    listProgress: () => call<SavedProgress[]>('GET', '/progress'),
    getProgress: (deckId: string) => call<SavedProgress>('GET', `/progress/${encodeURIComponent(deckId)}`),
    saveProgress: (deckId: string, progress: ProgressInput) =>
      call<SavedProgress>('PUT', `/progress/${encodeURIComponent(deckId)}`, progress),
  };
}

// The line under the card: "card 4 · 2 known · 1 to review"
export function scoreLine(saved: SavedProgress): string {
  return `card ${saved.position + 1} · ${saved.known.length} known · ${saved.review.length} to review`;
}
