import * as React from 'react';
import {
  Button, DataGrid, DataGridBody, DataGridCell, DataGridHeader, DataGridHeaderCell, DataGridRow,
  createTableColumn,
} from '@fluentui/react-components';
import type { TableRowId } from '@fluentui/react-components';
import { SparkleRegular } from '@fluentui/react-icons';
import { PromptSparksMenu, RowSummaryHoverCard } from '@fluentui-contrib/react-prompts';
import type { PromptDefinition, PromptSubmission, RowSummary } from '@fluentui-contrib/react-prompts';

type Ticket = { id: string; subject: string; customer: string; priority: string; hoursLeft: number };

const tickets: Ticket[] = [
  { id: 'TCK-1001', subject: 'Cannot sign in after password reset', customer: 'Contoso', priority: 'High', hoursLeft: 10 },
  { id: 'TCK-1002', subject: 'Invoice shows duplicate charge', customer: 'Fabrikam', priority: 'High', hoursLeft: -14 },
  { id: 'TCK-1003', subject: 'Export to CSV times out', customer: 'Northwind', priority: 'Medium', hoursLeft: 40 },
  { id: 'TCK-1004', subject: 'API returns 500 on bulk upload', customer: 'Contoso', priority: 'Critical', hoursLeft: -5 },
  { id: 'TCK-1005', subject: 'Request to add SSO for new tenant', customer: 'Woodgrove', priority: 'Low', hoursLeft: 70 },
];

// 1. Prompts: what your users can ask. `showInSparks` puts a prompt in the menu.
const prompts: PromptDefinition[] = [
  { id: 'attention', displayPrompt: 'What needs attention in these tickets?', shortPrompt: 'What needs attention?', showInSparks: true },
  { id: 'summarize-selection', displayPrompt: 'Summarize the selected tickets.', shortPrompt: 'Summarize selection', showInSparks: true },
];

// 2. The AI call. This is a STUB so the demo runs anywhere. In a real app, call your own
// backend here; it calls your AI and returns { summary, highlights }.
function summarizeTicket(ticket: Ticket, signal: AbortSignal): Promise<RowSummary> {
  const fromCustomer = tickets.filter((other) => other.customer === ticket.customer).length;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => resolve({
      model: 'stub (no AI model)',
      summary: `${ticket.id} from ${ticket.customer}: "${ticket.subject}" (${ticket.priority} priority).`,
      highlights: [
        ticket.hoursLeft < 0 ? `SLA breached by ${-ticket.hoursLeft} hours.` : `${ticket.hoursLeft} hours left on the SLA.`,
        `${ticket.customer} has ${fromCustomer} ${fromCustomer === 1 ? 'ticket' : 'tickets'} in this queue.`,
      ],
    }), 400);
    signal.addEventListener('abort', () => { clearTimeout(timer); reject(new Error('Aborted')); });
  });
}

const columns = [
  createTableColumn<Ticket>({ columnId: 'id', renderHeaderCell: () => 'Ticket', renderCell: (t) => t.id }),
  createTableColumn<Ticket>({ columnId: 'subject', renderHeaderCell: () => 'Subject', renderCell: (t) => t.subject }),
  createTableColumn<Ticket>({ columnId: 'customer', renderHeaderCell: () => 'Customer', renderCell: (t) => t.customer }),
  createTableColumn<Ticket>({ columnId: 'priority', renderHeaderCell: () => 'Priority', renderCell: (t) => t.priority }),
  createTableColumn<Ticket>({
    columnId: 'summary',
    renderHeaderCell: () => 'Summary',
    // 3. The row summary: hover (or focus and press Enter) the button to open the card.
    renderCell: (ticket) => (
      <RowSummaryHoverCard title={`Ticket ${ticket.id}`} loadSummary={(signal) => summarizeTicket(ticket, signal)}>
        <Button size="small" appearance="subtle" icon={<SparkleRegular />} aria-label={`Summary for ${ticket.id}`}
          onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()}>Summary</Button>
      </RowSummaryHoverCard>
    ),
  }),
];

export default function App(): React.ReactElement {
  const [selected, setSelected] = React.useState<Set<TableRowId>>(new Set());
  const [request, setRequest] = React.useState<PromptSubmission>();

  return (
    <main style={{ maxWidth: 900, margin: '0 auto' }}>
      <h1>Grid Assistant quickstart</h1>
      <p>
        Hover <strong>Summary</strong> on a row, or select rows and open <strong>Prompt sparks</strong>.
        No backend and no AI account: the summary is a stub, and prompts just show the request your app would receive.
      </p>

      {/* The context is what your assistant needs to know about the grid. Return the current state. */}
      <PromptSparksMenu
        label="Prompt sparks"
        prompts={prompts}
        getContext={() => ({ gridId: 'tickets', selectedRowIds: Array.from(selected).map(String), selectedRowCount: selected.size })}
        onSubmit={setRequest}
      />

      <DataGrid items={tickets} columns={columns} getRowId={(ticket: Ticket) => ticket.id}
        selectionMode="multiselect" selectedItems={selected} onSelectionChange={(_, data) => setSelected(new Set(data.selectedItems))}
        aria-label="Support tickets">
        <DataGridHeader>
          <DataGridRow selectionCell={{ checkboxIndicator: { 'aria-label': 'Select all tickets' } }}>
            {({ renderHeaderCell }) => <DataGridHeaderCell>{renderHeaderCell()}</DataGridHeaderCell>}
          </DataGridRow>
        </DataGridHeader>
        <DataGridBody<Ticket>>
          {({ item, rowId }) => (
            <DataGridRow<Ticket> key={rowId} selectionCell={{ checkboxIndicator: { 'aria-label': `Select ${item.id}` } }}>
              {({ renderCell }) => <DataGridCell>{renderCell(item)}</DataGridCell>}
            </DataGridRow>
          )}
        </DataGridBody>
      </DataGrid>

      <h2>Last prompt request</h2>
      <pre aria-label="Last prompt request">{request ? JSON.stringify(request, null, 2) : 'Nothing submitted yet.'}</pre>

      {/* These links only exist on the deployed site, where Storybook is published beside this page. */}
      {import.meta.env.PROD && (
        <p>
          <a href="../storybook/">Component docs (Storybook)</a> · <a href="../">Step-by-step guide</a> ·{' '}
          <a href="https://github.com/milindgite0907/grid-assistant">Source on GitHub</a>
        </p>
      )}
    </main>
  );
}
