import type { Aggregates } from '../shared/contracts.ts';
import type { JsonPrompt } from './provider.ts';

type Column = { id: string; label: string; type: string; unit?: string };
type Facts = { label: string; facts: Record<string, unknown> };

const number = (value: unknown): number | undefined => typeof value === 'number' ? value : undefined;
const formatNumber = (column: Column, value: unknown): string => {
  if (value === null || value === undefined) return 'not set';
  const text = typeof value === 'number' ? value.toLocaleString('en-US') : String(value);
  const unitShown = !column.unit || column.label.toLowerCase().includes(column.unit.toLowerCase());
  return typeof value === 'number' && !unitShown ? `${text} ${column.unit}` : text;
};

/**
 * Deterministic stand-in for a model, used only by AI_PROVIDER=demo. It restates the
 * supplied context and never contacts a service.
 */
export function demoOutput(prompt: JsonPrompt): unknown {
  if (prompt.task === 'connection-test') return { ok: true };
  const content = prompt.messages.find((message) => message.role === 'user')?.content ?? '{}';
  let user: object = {};
  try { user = JSON.parse(content); } catch { /* Non-JSON input produces an empty summary. */ }
  return prompt.task === 'chat' ? demoChat(user) : demoSummary(user);
}

type SummaryInput = {
  columns?: Column[];
  record?: { id?: string; values?: Record<string, unknown> };
  related?: Facts[];
};

function demoSummary(input: SummaryInput) {
  const columns = input.columns ?? [];
  const values = input.record?.values ?? {};
  const related = input.related ?? [];
  const overall = related[related.length - 1]?.facts ?? {};
  const highlights: string[] = [];

  for (const column of columns.filter((entry) => entry.type === 'number' || entry.type === 'currency')) {
    const value = number(values[column.id]);
    const average = number(overall[`average:${column.id}`]);
    if (value === undefined || !average) continue;
    highlights.push(`${column.label} is ${formatNumber(column, value)}, ${value === average ? 'equal to' : value > average ? 'above' : 'below'} the overall average of ${formatNumber(column, average)}.`);
  }
  for (const group of related.slice(0, -1)) {
    highlights.push(`${String(group.facts.rowCount)} ${group.label}; ${String(group.facts.attentionCount)} flagged for attention.`);
  }
  const text = columns
    .filter((column) => column.id !== 'id')
    .map((column) => `${column.label}: ${formatNumber(column, values[column.id])}`).join('; ');
  return {
    summary: `${String(input.record?.id)}: ${text}.`,
    highlights: highlights.slice(0, 5),
  };
}

type ChatInput = {
  columns?: Column[];
  context?: { recordPlural?: string; filtered?: Aggregates; includedSelection?: Aggregates };
};

function describe(columns: Column[], aggregates: Aggregates): string {
  const counts = columns.filter((column) => column.type === 'choice' && aggregates.counts[column.id])
    .map((column) => `${column.label}: ${Object.entries(aggregates.counts[column.id]).map(([value, count]) => `${value} ${count}`).join(', ')}`);
  const measures = columns.filter((column) => aggregates.measures[column.id])
    .map((column) => `${column.label} averages ${formatNumber(column, aggregates.measures[column.id].average)} (total ${formatNumber(column, aggregates.measures[column.id].sum)})`);
  return [...counts, ...measures].join('; ');
}

function demoChat(input: ChatInput) {
  const columns = input.columns ?? [];
  const plural = input.context?.recordPlural ?? 'rows';
  const filtered = input.context?.filtered;
  const selected = input.context?.includedSelection;
  const parts = [
    filtered ? `${filtered.rowCount} ${plural} match the current view. ${describe(columns, filtered)}.` : '',
    selected?.rowCount ? `Your selection includes ${selected.rowCount} ${plural}. ${describe(columns, selected)}.` : `No ${plural} are selected.`,
  ].filter(Boolean);
  return { answer: `Demo mode (no AI model is connected): ${parts.join(' ')} Configure a provider to answer free-form questions.` };
}
