import type { z } from 'zod';
import { errorSchema } from '../shared/contracts';

export async function api<T>(path: string, schema: z.ZodType<T>, init?: RequestInit): Promise<T> {
  const response = await fetch(path, init);
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new Error(`The API returned a non-JSON response (HTTP ${response.status}). Check that the backend is running.`);
  }
  if (!response.ok) {
    const failure = errorSchema.safeParse(body);
    throw new Error(failure.success ? failure.data.error.message : `API request failed (HTTP ${response.status}).`);
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) throw new Error('The API response did not match the expected contract. Check the backend version.');
  return parsed.data;
}

export const postJson = (body: unknown, signal?: AbortSignal, method = 'POST'): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
  signal,
});
