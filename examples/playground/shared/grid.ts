import type { Aggregates, DatasetMeta, GridFilters, GridRow } from './contracts.ts';

export const isNumeric = (type: string): boolean => type === 'number' || type === 'currency';

export function allowedFilterKeys(meta: DatasetMeta): string[] {
  return ['search', ...meta.columns.filter((column) => column.type === 'choice' && column.filterable).map((column) => column.id)];
}

/** The one filtering rule shared by the browser grid and the server's verified context. */
export function filterRows(meta: DatasetMeta, rows: readonly GridRow[], filters: GridFilters): GridRow[] {
  const search = filters.search?.trim().toLowerCase();
  const textColumns = meta.columns.filter((column) => column.type === 'text');
  const choiceFilters = meta.columns.filter((column) => column.type === 'choice' && column.filterable && filters[column.id]);
  return rows.filter((row) =>
    (!search || textColumns.some((column) => String(row[column.id] ?? '').toLowerCase().includes(search)))
    && choiceFilters.every((column) => row[column.id] === filters[column.id]));
}

export function aggregate(meta: DatasetMeta, rows: readonly GridRow[]): Aggregates {
  const measures: Aggregates['measures'] = {};
  const counts: Aggregates['counts'] = {};
  for (const column of meta.columns) {
    if (isNumeric(column.type)) {
      const values = rows.map((row) => row[column.id]).filter((value): value is number => typeof value === 'number');
      const sum = values.reduce((total, value) => total + value, 0);
      measures[column.id] = {
        sum: round(sum),
        average: values.length ? round(sum / values.length) : 0,
        min: values.length ? Math.min(...values) : 0,
        max: values.length ? Math.max(...values) : 0,
      };
    } else if (column.type === 'choice') {
      const tally: Record<string, number> = {};
      for (const row of rows) {
        const value = row[column.id];
        if (typeof value === 'string') tally[value] = (tally[value] ?? 0) + 1;
      }
      counts[column.id] = tally;
    }
  }
  return { rowCount: rows.length, measures, counts };
}

const round = (value: number): number => Math.round(value * 10) / 10;
