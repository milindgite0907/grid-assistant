import { Button } from '@fluentui/react-components';
import { SparkleRegular } from '@fluentui/react-icons';
import { RowSummaryHoverCard } from '@fluentui-contrib/react-prompts';
import type {
  RowSummary,
  RowSummaryCache,
  RowSummaryLabels,
} from '@fluentui-contrib/react-prompts';

// Remembers summaries, so hovering a row again does not call the AI again. Refresh always asks again.
// Call summaryCache.clear() when your data changes.
export const summaryCache: RowSummaryCache = new Map();

type Props = {
  /** Names the row, for example "Ticket TCK-1002". It titles the card and names the button. */
  title: string;
  /** Calls YOUR backend (see ai.ts) and resolves { summary, highlights }. */
  loadSummary: (signal: AbortSignal) => Promise<RowSummary>;
  /** Optional: translate or reword the card's text. */
  labels?: Partial<RowSummaryLabels>;
};

/** Put this inside any grid cell. Hover it, or focus it and press Enter, to open the summary. */
export function RowSummaryButton({ title, loadSummary, labels }: Props) {
  return (
    <RowSummaryHoverCard
      title={title}
      loadSummary={loadSummary}
      labels={labels}
      cache={summaryCache}
      cacheKey={title}
    >
      <Button
        size="small"
        appearance="subtle"
        icon={<SparkleRegular />}
        // The name must contain the visible text "Summary" (WCAG 2.5.3).
        aria-label={`Summary for ${title}`}
        // Using the button must not also select the row.
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => event.stopPropagation()}
      >
        Summary
      </Button>
    </RowSummaryHoverCard>
  );
}
