import type * as React from 'react';
import type { PositioningShorthand } from '@fluentui/react-components';
import type { PromptLabels, RowSummaryLabels } from './labels.js';

export type PromptParameter = {
  name: string;
  label: string;
  placeholder?: string;
  required?: boolean;
};

export type PromptDefinition = {
  id: string;
  displayPrompt: string;
  shortPrompt?: string;
  executePrompt?: string;
  showInSparks?: boolean;
  sparksGroup?: string;
  parameters?: readonly PromptParameter[];
  isGenerativeAI?: boolean;
};

export type PromptContextValue =
  | string
  | number
  | boolean
  | null
  | readonly PromptContextValue[]
  | { readonly [key: string]: PromptContextValue };

/**
 * Explicitly supplied context only. The package never reads grid rows or calls
 * a data source. Selected IDs are capped at 20 when submitting.
 */
export type PromptContext = {
  gridId?: string;
  selectedRowIds?: readonly (string | number)[];
  selectedRowCount?: number;
  selectedRowIdsTruncated?: boolean;
  filters?: Readonly<Record<string, PromptContextValue>>;
  sorting?: readonly {
    columnId: string;
    direction: 'ascending' | 'descending';
  }[];
  summaries?: Readonly<Record<string, string | number | boolean | null>>;
  /** Initial values for declared parameters; user edits take precedence. */
  parameterValues?: Readonly<Record<string, string>>;
};

export type PromptSubmission = {
  promptId: string;
  text: string;
  parameters: Record<string, string>;
  context?: Omit<PromptContext, 'parameterValues'>;
};

export type PromptSubmissionOptions = {
  disabled?: boolean;
  getContext?: () => PromptContext;
  onSubmit: (request: PromptSubmission) => void | Promise<void>;
  /** Translate or reword any built-in text. Missing or `undefined` entries keep the English default. */
  labels?: Partial<PromptLabels>;
};

export type PromptSparksMenuProps = PromptSubmissionOptions & {
  prompts: readonly PromptDefinition[];
  label?: string;
  /** Visual style of the menu trigger. Both appearances behave as buttons. Default button. */
  triggerAppearance?: 'button' | 'link';
};

export type PromptGalleryModalProps = PromptSubmissionOptions & {
  open: boolean;
  prompts: readonly PromptDefinition[];
  onDismiss: () => void;
};

/** Provider-neutral summary of one row: a short paragraph plus optional bullets. */
export type RowSummary = {
  summary: string;
  highlights?: readonly string[];
  model?: string;
  warning?: string;
};

export type RowSummaryFeedback = 'positive' | 'negative';

/** Remembers summaries so reopening a card does not call the AI again. Refresh always bypasses it. */
export type RowSummaryCache = Map<string, RowSummary>;

export type RowSummaryActions = {
  /** Copy the summary as Markdown. Default true. */
  copy?: boolean;
  /** Regenerate the summary. Default true. */
  refresh?: boolean;
  /** Thumbs up/down. Needs `onFeedback` to be useful. Default true. */
  feedback?: boolean;
};

/** Options shared by every way of showing a row summary. */
export type RowSummaryOptions = {
  /** Called on open and on Refresh. The application owns the AI call; abort the request when `signal` aborts. */
  loadSummary: (signal: AbortSignal) => Promise<RowSummary>;
  onFeedback?: (feedback: RowSummaryFeedback, summary: RowSummary) => void;
  /** Which buttons to show. All are shown by default. */
  actions?: RowSummaryActions;
  /** Show the bullet points. Default true. */
  showHighlights?: boolean;
  /** Show the "AI-generated" note. Default true. */
  showDisclaimer?: boolean;
  /** Use together with `cacheKey`, for example one cache per grid and `${gridId}:${rowId}` as the key. */
  cache?: RowSummaryCache;
  cacheKey?: string;
  /** Translate or reword any built-in text. Missing or `undefined` entries keep the English default. */
  labels?: Partial<RowSummaryLabels>;
};

export type RowSummaryDialogProps = RowSummaryOptions & {
  open: boolean;
  /** Names the summarized row, for example "Order order-001". */
  title: string;
  onDismiss: () => void;
};

export type RowSummaryHoverCardProps = RowSummaryOptions & {
  /** Names the summarized row, for example "Order order-001". */
  title: string;
  /** A single focusable element, usually a Button, that the card attaches to. */
  children: React.ReactElement;
  /**
   * hover: opens when the pointer rests on the trigger, and on Enter/Space for keyboard users.
   * click: opens only on click or Enter/Space. Default hover.
   */
  trigger?: 'hover' | 'click';
  /** Pointer must rest this long before the card opens, so sweeping across rows is free. Default 350. */
  openDelayMs?: number;
  /** How long the card stays open after the pointer leaves. Default 300. */
  closeDelayMs?: number;
  /** Where the card appears relative to the trigger. It flips when space runs out. Default 'before'. */
  placement?: PositioningShorthand;
  /** Never open. Use while the row is not summarizable. */
  disabled?: boolean;
};
