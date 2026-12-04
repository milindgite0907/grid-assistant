import * as React from 'react';
import { Button } from '@fluentui/react-components';
import type { JSXElement } from '@fluentui/react-components';
import { RowSummaryDialog, RowSummaryHoverCard } from '../src';
import type { RowSummary } from '../src';

// A stand-in for your AI call, so these stories run without a backend or account.
const loadSummary = (signal: AbortSignal): Promise<RowSummary> =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(
      () =>
        resolve({
          model: 'story stub (no AI model)',
          summary: 'Order 100 for Contoso is open with an amount of $120.',
          highlights: ['Below the average order of $237.', 'Contoso has 1 open order.'],
        }),
      400,
    );
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(new Error('Aborted'));
    });
  });

/** Hover the button, or focus it and press Enter. The card also stays open while the pointer is over it. */
export function HoverCard(): JSXElement {
  return (
    <RowSummaryHoverCard title="Order 100" loadSummary={loadSummary}>
      <Button>Summary (hover me)</Button>
    </RowSummaryHoverCard>
  );
}

/** For touch screens, or when hover would surprise users. */
export function ClickCard(): JSXElement {
  return (
    <RowSummaryHoverCard title="Order 100" trigger="click" loadSummary={loadSummary}>
      <Button>Summary (click me)</Button>
    </RowSummaryHoverCard>
  );
}

/** A modal popup. You decide when it is open. */
export function Dialog(): JSXElement {
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open summary</Button>
      <RowSummaryDialog
        open={open}
        title="Order 100"
        loadSummary={loadSummary}
        onDismiss={() => setOpen(false)}
      />
    </>
  );
}

/** Every built-in string can be translated with `labels`. Missing entries keep the English default. */
export function Translated(): JSXElement {
  return (
    <RowSummaryHoverCard
      title="Commande 100"
      loadSummary={loadSummary}
      labels={{
        copy: 'Copier',
        refresh: 'Actualiser',
        goodSummary: 'Bon résumé',
        poorSummary: 'Mauvais résumé',
        generating: 'Génération du résumé',
        disclaimer: (model) =>
          `Généré par IA${model ? ` (${model})` : ''}. Vérifiez les informations importantes.`,
        summaryFor: (title) => `Résumé : ${title}`,
      }}
    >
      <Button>Résumé (survolez-moi)</Button>
    </RowSummaryHoverCard>
  );
}

/** Hide buttons or the bullet points. These options apply to the card and the dialog. */
export function Minimal(): JSXElement {
  return (
    <RowSummaryHoverCard
      title="Order 100"
      loadSummary={loadSummary}
      showHighlights={false}
      showDisclaimer={false}
      actions={{ refresh: false, feedback: false }}
    >
      <Button>Summary (copy only)</Button>
    </RowSummaryHoverCard>
  );
}
