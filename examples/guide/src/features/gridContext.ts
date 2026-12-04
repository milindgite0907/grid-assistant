import type { PromptContext } from '@fluentui-contrib/react-prompts';

/**
 * The only thing the assistant needs to know about YOUR grid. Any grid can fill this in, because it
 * is just the selection, the filters, and the sort order. Rows themselves are never sent.
 */
export type GridState = {
  /** A stable name for this grid, so your backend knows which table to look at. */
  gridId: string;
  /** Ids of the selected rows. */
  selectedRowIds: string[];
  /** Active filters by name, for example { priority: 'High' }. */
  filters: Record<string, string>;
  sorting: { columnId: string; direction: 'ascending' | 'descending' }[];
};

/** Turns your grid state into the context that travels with every prompt. */
export function toPromptContext(grid: GridState): PromptContext {
  return {
    gridId: grid.gridId,
    // The package sends at most 20 ids and tells your backend how many were left out.
    selectedRowIds: grid.selectedRowIds,
    selectedRowCount: grid.selectedRowIds.length,
    filters: grid.filters,
    sorting: grid.sorting,
  };
}
