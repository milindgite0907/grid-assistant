import type { PromptDefinition } from '@fluentui-contrib/react-prompts';
import type { DatasetMeta, GridRow } from '../shared/contracts.ts';

export type Dataset = { meta: DatasetMeta; rows: GridRow[]; prompts: PromptDefinition[] };

/** Prompts that make sense for any grid, worded from the dataset's own vocabulary. */
function standardPrompts(meta: DatasetMeta): PromptDefinition[] {
  const { recordName, recordPlural } = meta;
  return [
    {
      id: 'selection-summary',
      displayPrompt: `Summarize the selected ${recordPlural} using only the supplied selection summaries.`,
      shortPrompt: 'Summarize selection',
      showInSparks: true,
      sparksGroup: 'Selection',
    },
    {
      id: 'filter-summary',
      displayPrompt: 'Explain the active filters, sort order, and filtered totals.',
      shortPrompt: 'Explain this view',
      showInSparks: true,
      sparksGroup: 'Current view',
    },
    {
      id: 'attention',
      displayPrompt: `What needs attention in this ${recordName} view?`,
      shortPrompt: 'What needs attention?',
      showInSparks: true,
      sparksGroup: 'Current view',
    },
    {
      id: 'audience-summary',
      displayPrompt: `Summarize the current ${recordName} view for {Audience}.`,
      shortPrompt: 'Audience summary',
      executePrompt: 'Create a tailored business summary of the filtered grid aggregates.',
      parameters: [{ name: 'Audience', label: 'Audience', placeholder: 'For example, Operations team', required: true }],
    },
    {
      id: 'selection-compare',
      displayPrompt: 'Compare the included selection totals with the filtered view totals.',
    },
    {
      id: 'follow-up',
      displayPrompt: 'Suggest follow-up actions for {Team} using only the current view summaries.',
      parameters: [
        { name: 'Team', label: 'Team', required: true },
        { name: 'Focus', label: 'Optional focus', placeholder: 'For example, items close to a deadline' },
      ],
    },
  ];
}

// --- Support tickets: the default, a realistic service-desk queue -----------------

type Ticket = [subject: string, customer: string, priority: string, status: string, owner: string, ageDays: number, slaHoursLeft: number];
const tickets: Ticket[] = [
  ['Cannot sign in after password reset', 'Contoso', 'High', 'In progress', 'Priya Nair', 2, 10],
  ['Invoice shows duplicate charge', 'Fabrikam', 'High', 'Escalated', 'Marcus Lee', 6, -14],
  ['Export to CSV times out', 'Northwind', 'Medium', 'Waiting on customer', 'Elena Rossi', 9, 40],
  ['API returns 500 on bulk upload', 'Adventure Works', 'Critical', 'Escalated', 'Sam Okafor', 3, -5],
  ['Request to add SSO for new tenant', 'Woodgrove', 'Low', 'New', 'Unassigned', 1, 70],
  ['Dashboard widgets not loading', 'Tailspin', 'Medium', 'In progress', 'Priya Nair', 4, 22],
  ['Mobile app crashes on launch (iOS 18)', 'Contoso', 'Critical', 'In progress', 'Marcus Lee', 1, 3],
  ['Update billing contact details', 'Fabrikam', 'Low', 'Resolved', 'Elena Rossi', 5, 0],
  ['Scheduled report emails not delivered', 'Northwind', 'High', 'New', 'Unassigned', 2, 6],
  ['Role permissions reset after upgrade', 'Adventure Works', 'High', 'In progress', 'Sam Okafor', 5, -2],
  ['Data retention policy clarification', 'Woodgrove', 'Low', 'Waiting on customer', 'Priya Nair', 12, 60],
  ['Webhook retries exhausted', 'Tailspin', 'Medium', 'Escalated', 'Marcus Lee', 8, -20],
  ['Slow search in large workspaces', 'Contoso', 'Medium', 'In progress', 'Elena Rossi', 7, 18],
  ['Single sign-on loop in Safari', 'Fabrikam', 'High', 'Resolved', 'Sam Okafor', 4, 0],
  ['Audit log missing entries for May', 'Northwind', 'Critical', 'Escalated', 'Priya Nair', 2, -8],
  ['Cannot invite external collaborators', 'Adventure Works', 'Medium', 'New', 'Unassigned', 1, 30],
  ['Translation errors in German UI', 'Woodgrove', 'Low', 'In progress', 'Elena Rossi', 10, 48],
  ['Payment method update fails', 'Tailspin', 'High', 'Waiting on customer', 'Marcus Lee', 3, 12],
  ['Feature request: dark mode for portal', 'Contoso', 'Low', 'New', 'Sam Okafor', 14, 90],
  ['Bulk delete removed wrong records', 'Fabrikam', 'Critical', 'In progress', 'Priya Nair', 1, 2],
  ['Password policy documentation unclear', 'Northwind', 'Low', 'Resolved', 'Elena Rossi', 6, 0],
  ['Timezone mismatch in exported reports', 'Adventure Works', 'Medium', 'In progress', 'Sam Okafor', 5, 15],
  ['Service desk email connector offline', 'Woodgrove', 'High', 'Escalated', 'Marcus Lee', 4, -11],
  ['Add custom field to invoices', 'Tailspin', 'Medium', 'Waiting on customer', 'Priya Nair', 11, 35],
  ['Two-factor codes delayed', 'Contoso', 'High', 'New', 'Unassigned', 0, 7],
  ['Excel import drops leading zeros', 'Fabrikam', 'Medium', 'Resolved', 'Elena Rossi', 8, 0],
  ['Unable to download archived attachments', 'Northwind', 'Medium', 'In progress', 'Sam Okafor', 3, 20],
  ['Quarterly business review scheduling', 'Adventure Works', 'Low', 'Waiting on customer', 'Marcus Lee', 9, 55],
  ['Data sync paused for EU tenant', 'Woodgrove', 'Critical', 'In progress', 'Priya Nair', 1, 4],
  ['Browser extension blocks login popup', 'Tailspin', 'Low', 'New', 'Elena Rossi', 2, 64],
];

const ticketsMeta: DatasetMeta = {
  id: 'tickets',
  name: 'Support tickets',
  description: 'fictional customer support tickets; SLA hours left is negative once the SLA is breached',
  recordName: 'ticket',
  recordPlural: 'tickets',
  titleColumn: 'subject',
  relatedBy: ['customer', 'priority'],
  attention: { columnId: 'sla', value: 'Breached', label: 'SLA breached' },
  defaultSort: { columnId: 'slaHoursLeft', direction: 'ascending' },
  columns: [
    { id: 'id', label: 'Ticket', type: 'text' },
    { id: 'subject', label: 'Subject', type: 'text' },
    { id: 'customer', label: 'Customer', type: 'text' },
    {
      id: 'priority', label: 'Priority', type: 'choice', filterable: true,
      tones: { Critical: 'danger', High: 'warning', Medium: 'informative', Low: 'success' },
    },
    {
      id: 'status', label: 'Status', type: 'choice', filterable: true,
      tones: { Escalated: 'danger', 'Waiting on customer': 'warning', Resolved: 'success' },
    },
    { id: 'owner', label: 'Owner', type: 'choice', filterable: true, tones: { Unassigned: 'warning' } },
    { id: 'ageDays', label: 'Age (days)', type: 'number', unit: 'days' },
    { id: 'slaHoursLeft', label: 'SLA hours left', type: 'number', unit: 'h' },
    {
      id: 'sla', label: 'SLA', type: 'choice', filterable: true,
      tones: { Breached: 'danger', 'At risk': 'warning', Met: 'success' },
    },
  ],
};

const ticketsRows: GridRow[] = tickets.map(([subject, customer, priority, status, owner, ageDays, slaHoursLeft], index) => {
  const resolved = status === 'Resolved';
  return {
    id: `TCK-${1001 + index}`, subject, customer, priority, status, owner, ageDays,
    slaHoursLeft: resolved ? null : slaHoursLeft,
    sla: resolved ? 'Met' : slaHoursLeft < 0 ? 'Breached' : slaHoursLeft <= 8 ? 'At risk' : 'On track',
  };
});

// --- Orders: the original sample, kept to show the same assistant on a second grid -

const customers = ['Contoso', 'Fabrikam', 'Northwind', 'Adventure Works', 'Woodgrove', 'Tailspin'];
const orderStatuses = ['Open', 'Shipped', 'On hold'];
const regions = ['North America', 'Europe', 'Asia Pacific'];

const ordersMeta: DatasetMeta = {
  id: 'orders',
  name: 'Sales orders',
  description: 'fictional sales orders; amounts are in USD',
  recordName: 'order',
  recordPlural: 'orders',
  titleColumn: 'customer',
  relatedBy: ['customer', 'region'],
  attention: { columnId: 'status', value: 'On hold', label: 'On hold' },
  defaultSort: { columnId: 'customer', direction: 'ascending' },
  columns: [
    { id: 'id', label: 'Order', type: 'text' },
    { id: 'customer', label: 'Customer', type: 'text' },
    {
      id: 'status', label: 'Status', type: 'choice', filterable: true,
      tones: { 'On hold': 'warning', Shipped: 'success', Open: 'informative' },
    },
    { id: 'region', label: 'Region', type: 'choice', filterable: true },
    { id: 'amount', label: 'Amount', type: 'currency', unit: 'USD' },
  ],
};

const ordersRows: GridRow[] = Array.from({ length: 36 }, (_, index) => ({
  id: `order-${String(index + 1).padStart(3, '0')}`,
  customer: customers[index % customers.length],
  status: orderStatuses[Math.floor(index / 3) % orderStatuses.length],
  region: regions[index % regions.length],
  amount: 125 + ((index * 137) % 2400),
}));

export const datasets: readonly Dataset[] = [
  {
    meta: ticketsMeta,
    rows: ticketsRows,
    prompts: [
      ...standardPrompts(ticketsMeta),
      {
        id: 'escalation-brief',
        displayPrompt: 'Prepare an escalation brief for {Audience} covering breached and at-risk tickets.',
        shortPrompt: 'Escalation brief',
        executePrompt: 'Summarize SLA breaches and at-risk tickets from the filtered aggregates.',
        parameters: [{ name: 'Audience', label: 'Audience', placeholder: 'For example, Support leadership', required: true }],
      },
    ],
  },
  { meta: ordersMeta, rows: ordersRows, prompts: standardPrompts(ordersMeta) },
];

export const defaultDatasetId = datasets[0].meta.id;

export function findDataset(id: string): Dataset | undefined {
  return datasets.find((dataset) => dataset.meta.id === id);
}
