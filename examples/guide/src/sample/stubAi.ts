import type { PromptSubmission, RowSummary } from '@fluentui-contrib/react-prompts';
import { tickets } from './data';
import { recordTraffic } from './traffic';

const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(new Error('Aborted'));
    });
  });

/**
 * A STAND-IN for your backend, with the same signatures as ai.ts. It computes plain facts from the
 * demo data, so this guide runs anywhere with no server and no AI account. It is not a model.
 */
export async function stubFetchSummary(
  gridId: string,
  rowId: string,
  signal: AbortSignal,
): Promise<RowSummary> {
  await wait(450, signal);
  const ticket = tickets.find((entry) => entry.id === rowId);
  if (!ticket) throw new Error(`There is no ticket ${rowId}.`);
  const sameCustomer = tickets.filter((entry) => entry.customer === ticket.customer).length;
  const response: RowSummary = {
    model: 'demo stub (no AI model)',
    summary: `${ticket.id} from ${ticket.customer}: "${ticket.subject}" (${ticket.priority} priority).`,
    highlights: [
      ticket.hoursLeft < 0
        ? `SLA breached by ${-ticket.hoursLeft} hours.`
        : `${ticket.hoursLeft} hours left on the SLA.`,
      `${ticket.customer} has ${sameCustomer} ${sameCustomer === 1 ? 'ticket' : 'tickets'} in this queue.`,
    ],
  };
  recordTraffic({ kind: 'summary', request: { gridId, rowId }, response });
  return response;
}

export async function stubAsk(request: PromptSubmission): Promise<string> {
  await wait(500);
  const context = request.context;
  const priority = context?.filters?.priority;
  // A real backend recomputes these from its own data. The stub does the same, from the demo data.
  const inView = tickets.filter((entry) => !priority || entry.priority === priority);
  const selected = tickets.filter((entry) => context?.selectedRowIds?.includes(entry.id));
  const breached = (rows: typeof tickets) => rows.filter((entry) => entry.hoursLeft < 0).length;
  const values = Object.values(request.parameters);
  const answer =
    `Demo answer (a stub, not a model). ${inView.length} tickets are in view` +
    `${priority ? ` (priority ${String(priority)})` : ''}, ${breached(inView)} with a breached SLA. ` +
    (selected.length
      ? `Your selection has ${selected.length}, ${breached(selected)} breached.`
      : 'Nothing is selected.') +
    (values.length ? ` Parameters received: ${values.join(', ')}.` : '');
  recordTraffic({ kind: 'chat', request, response: { answer } });
  return answer;
}
