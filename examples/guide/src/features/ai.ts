import type { PromptSubmission, RowSummary } from '@fluentui-contrib/react-prompts';

// Where YOUR backend lives. It holds the AI key and makes the model call. Never put a key in the browser.
const API = '/api';

async function postJson<T>(path: string, body: unknown, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`${API}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });
  // Throw a readable message. The summary card and the prompt menu show it to the user.
  if (!response.ok) throw new Error(`The assistant is unavailable (HTTP ${response.status}).`);
  return (await response.json()) as T;
}

/**
 * Row summary. Send ids, not the row: your backend loads the row, builds the prompt, calls the model,
 * and answers { summary: string, highlights?: string[] }.
 */
export function fetchSummary(gridId: string, rowId: string, signal: AbortSignal): Promise<RowSummary> {
  return postJson<RowSummary>('/summary', { gridId, rowId }, signal);
}

/**
 * Questions from the prompt menu, the gallery, and the ask box. `request.context` holds the selection,
 * filters, and sorting. Treat it as a claim: your backend should recompute totals from its own data
 * and check that the user may see those rows. It answers { answer: string }.
 */
export async function askAssistant(request: PromptSubmission): Promise<string> {
  const { answer } = await postJson<{ answer: string }>('/chat', request);
  return answer;
}
