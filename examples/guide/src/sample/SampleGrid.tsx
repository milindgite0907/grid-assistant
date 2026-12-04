import * as React from 'react';
import {
  Button,
  DataGrid,
  DataGridBody,
  DataGridCell,
  DataGridHeader,
  DataGridHeaderCell,
  DataGridRow,
  Field,
  Select,
  createTableColumn,
} from '@fluentui/react-components';
import type { TableColumnId, TableRowId } from '@fluentui/react-components';
import type { GridState } from '../features/gridContext';
import { priorities, tickets } from './data';
import type { Ticket } from './data';

type Sort = { sortColumn: TableColumnId | undefined; sortDirection: 'ascending' | 'descending' };

/** The state of the demo grid. In your app this is your own grid's selection, filter, and sort state. */
export function useSampleGrid() {
  const [selected, setSelected] = React.useState<Set<TableRowId>>(new Set());
  const [priority, setPriority] = React.useState('');
  const [sort, setSort] = React.useState<Sort>({
    sortColumn: undefined,
    sortDirection: 'ascending',
  });
  const rows = React.useMemo(
    () => (priority ? tickets.filter((ticket) => ticket.priority === priority) : tickets),
    [priority],
  );
  const grid: GridState = {
    gridId: 'tickets',
    selectedRowIds: Array.from(selected).map(String),
    filters: priority ? { priority } : {},
    sorting: sort.sortColumn
      ? [{ columnId: String(sort.sortColumn), direction: sort.sortDirection }]
      : [],
  };
  return { rows, selected, setSelected, priority, setPriority, sort, setSort, grid };
}

export type SampleGridState = ReturnType<typeof useSampleGrid>;

type Props = {
  state: SampleGridState;
  /** Adds a "Summary" column. Return the row's action, for example <RowSummaryButton />. */
  renderAction?: (ticket: Ticket) => React.ReactNode;
  /** Shown above the grid, beside the filter. */
  toolbar?: React.ReactNode;
};

export function SampleGrid({ state, renderAction, toolbar }: Props) {
  const columns = React.useMemo(
    () => [
      createTableColumn<Ticket>({
        columnId: 'id',
        compare: (a, b) => a.id.localeCompare(b.id),
        renderHeaderCell: () => 'Ticket',
        renderCell: (ticket) => ticket.id,
      }),
      createTableColumn<Ticket>({
        columnId: 'subject',
        compare: (a, b) => a.subject.localeCompare(b.subject),
        renderHeaderCell: () => 'Subject',
        renderCell: (ticket) => ticket.subject,
      }),
      createTableColumn<Ticket>({
        columnId: 'priority',
        compare: (a, b) => priorities.indexOf(a.priority) - priorities.indexOf(b.priority),
        renderHeaderCell: () => 'Priority',
        renderCell: (ticket) => ticket.priority,
      }),
      createTableColumn<Ticket>({
        columnId: 'hoursLeft',
        compare: (a, b) => a.hoursLeft - b.hoursLeft,
        renderHeaderCell: () => 'SLA hours left',
        renderCell: (ticket) => ticket.hoursLeft,
      }),
      ...(renderAction
        ? [
            createTableColumn<Ticket>({
              columnId: 'summary',
              renderHeaderCell: () => 'Summary',
              renderCell: renderAction,
            }),
          ]
        : []),
    ],
    [renderAction],
  );

  return (
    <div className="sample-grid">
      <div className="sample-toolbar">
        <Field label="Priority">
          <Select value={state.priority} onChange={(event) => state.setPriority(event.target.value)}>
            <option value="">All</option>
            {priorities.map((priority) => (
              <option key={priority}>{priority}</option>
            ))}
          </Select>
        </Field>
        {toolbar}
        <Button
          appearance="subtle"
          disabled={!state.selected.size}
          onClick={() => state.setSelected(new Set())}
        >
          Clear selection
        </Button>
      </div>
      <DataGrid
        aria-label="Support tickets"
        items={state.rows}
        columns={columns}
        getRowId={(ticket: Ticket) => ticket.id}
        selectionMode="multiselect"
        selectedItems={state.selected}
        onSelectionChange={(_, data) => state.setSelected(new Set(data.selectedItems))}
        sortable
        sortState={state.sort}
        onSortChange={(_, next) => state.setSort(next)}
      >
        <DataGridHeader>
          <DataGridRow selectionCell={{ checkboxIndicator: { 'aria-label': 'Select all tickets' } }}>
            {({ renderHeaderCell }) => <DataGridHeaderCell>{renderHeaderCell()}</DataGridHeaderCell>}
          </DataGridRow>
        </DataGridHeader>
        <DataGridBody<Ticket>>
          {({ item, rowId }) => (
            <DataGridRow<Ticket>
              key={rowId}
              selectionCell={{ checkboxIndicator: { 'aria-label': `Select ${item.id}` } }}
            >
              {({ renderCell }) => <DataGridCell>{renderCell(item)}</DataGridCell>}
            </DataGridRow>
          )}
        </DataGridBody>
      </DataGrid>
    </div>
  );
}
