import type { AssistantContext, ChatRequest, GridRow } from '../shared/contracts.ts';
import { aggregate, allowedFilterKeys, filterRows, isNumeric } from '../shared/grid.ts';
import { findDataset } from './data.ts';
import type { Dataset } from './data.ts';
import { ApiError } from './errors.ts';
import type { RowSummaryContext, ScalarValue } from './summary.ts';

export function requireDataset(gridId: string): Dataset {
  const dataset = findDataset(gridId);
  if (!dataset) throw new ApiError(404, 'GRID_NOT_FOUND', 'Unknown grid. Reload the page to refresh the dataset list.');
  return dataset;
}

export function validatePrompt(request: ChatRequest): void {
  if (request.promptId === 'custom') {
    if (Object.keys(request.parameters).length) {
      throw new ApiError(400, 'INVALID_PARAMETERS', 'Custom questions do not accept template parameters.');
    }
    return;
  }
  const prompt = requireDataset(request.context.gridId).prompts.find((entry) => entry.id === request.promptId);
  if (!prompt || request.text !== prompt.displayPrompt) {
    throw new ApiError(400, 'INVALID_PROMPT', 'Unknown or modified saved prompt. Reload the prompt library.');
  }
  const parameters = prompt.parameters ?? [];
  if (Object.keys(request.parameters).some((name) => !parameters.some((entry) => entry.name === name))) {
    throw new ApiError(400, 'INVALID_PARAMETERS', 'The prompt contains undeclared parameters.');
  }
  if (parameters.some((entry) => entry.required && !request.parameters[entry.name]?.trim())) {
    throw new ApiError(400, 'MISSING_PARAMETER', 'Complete every required prompt parameter.');
  }
}

export function buildSummaryContext(gridId: string, rowId: string): RowSummaryContext {
  const { meta, rows } = requireDataset(gridId);
  const row = rows.find((entry) => entry.id === rowId);
  if (!row) throw new ApiError(404, 'ROW_NOT_FOUND', `That ${meta.recordName} does not exist in the local dataset.`);
  const numeric = meta.columns.filter((column) => isNumeric(column.type));
  const attentionCount = (group: readonly GridRow[]) =>
    group.filter((entry) => entry[meta.attention.columnId] === meta.attention.value).length;
  const baseFacts = (group: readonly GridRow[]): Record<string, ScalarValue> => {
    const facts: Record<string, ScalarValue> = { rowCount: group.length, attentionCount: attentionCount(group) };
    for (const column of numeric) {
      const values = group.map((entry) => entry[column.id]).filter((value): value is number => typeof value === 'number');
      if (values.length) facts[`average:${column.id}`] = Math.round((values.reduce((sum, value) => sum + value, 0) / values.length) * 10) / 10;
    }
    return facts;
  };
  const groups = meta.relatedBy.flatMap((columnId) => {
    const column = meta.columns.find((entry) => entry.id === columnId);
    const value = row[columnId];
    if (!column || value === null || value === undefined) return [];
    return [{
      label: `${meta.recordPlural} where ${column.label} is ${String(value)}`,
      facts: baseFacts(rows.filter((entry) => entry[columnId] === value)),
    }];
  });
  const overall = baseFacts(rows);
  for (const column of numeric) {
    const value = row[column.id];
    if (typeof value === 'number') {
      overall[`higher:${column.id}`] = rows.filter((entry) => typeof entry[column.id] === 'number' && (entry[column.id] as number) > value).length;
    }
  }
  return {
    table: { name: meta.name, recordName: meta.recordName, description: meta.description },
    columns: meta.columns.map(({ id, label, type, unit }) => ({ id, label, type, ...(unit ? { unit } : {}) })),
    attention: meta.attention,
    record: { id: String(row.id), values: { ...row } },
    related: [...groups, { label: `All ${meta.recordPlural}`, facts: overall }],
  };
}

export function buildAssistantContext(request: ChatRequest): AssistantContext {
  const context = request.context;
  const { meta, rows } = requireDataset(context.gridId);
  const ids = [...new Set(context.selectedRowIds)];
  if (ids.length !== context.selectedRowIds.length || ids.some((id) => !rows.some((row) => row.id === id))) {
    throw new ApiError(400, 'INVALID_SELECTION', `Selection IDs must be unique IDs from the local ${meta.recordName} dataset.`);
  }
  if (context.selectedRowCount !== undefined && context.selectedRowCount < ids.length) {
    throw new ApiError(400, 'INVALID_SELECTION', 'Selected row count cannot be smaller than the supplied selection.');
  }
  const filters = context.filters ?? {};
  const allowed = allowedFilterKeys(meta);
  if (Object.keys(filters).some((key) => !allowed.includes(key))) {
    throw new ApiError(400, 'INVALID_FILTERS', `Filters must be one of: ${allowed.join(', ')}.`);
  }
  const sorting = context.sorting ?? [];
  if (sorting.some((entry) => !meta.columns.some((column) => column.id === entry.columnId))) {
    throw new ApiError(400, 'INVALID_SORT', 'Sorting must use a column of this grid.');
  }
  const reportedSelectedCount = context.selectedRowCount ?? ids.length;
  return {
    gridId: meta.id,
    dataset: `${meta.name}: ${meta.description}`,
    recordPlural: meta.recordPlural,
    filters,
    sorting,
    selectedRowIds: ids,
    reportedSelectedCount,
    selectionTruncated: !!context.selectedRowIdsTruncated || reportedSelectedCount > ids.length,
    filtered: aggregate(meta, filterRows(meta, rows, filters)),
    includedSelection: aggregate(meta, rows.filter((row) => ids.includes(String(row.id)))),
  };
}
