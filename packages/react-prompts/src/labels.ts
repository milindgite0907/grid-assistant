/** Every user-facing string in the row-summary components. Pass a partial map as `labels` to translate or reword. */
export type RowSummaryLabels = {
  generating: string;
  /** Shown when `loadSummary` rejects without an error message. */
  failed: string;
  /** The AI note under a summary. `model` is the model name when the provider reported one. */
  disclaimer: (model?: string) => string;
  copy: string;
  copied: string;
  copyUnavailable: string;
  refresh: string;
  goodSummary: string;
  poorSummary: string;
  close: string;
  /** The accessible name of the card or dialog. */
  summaryFor: (title: string) => string;
};

/** Every user-facing string in the prompt menu and gallery. The menu button text is the `label` prop. */
export type PromptLabels = {
  galleryMenuItem: string;
  galleryTitle: string;
  searchPrompts: string;
  promptPreview: string;
  previewHint: string;
  availablePrompts: string;
  noResults: string;
  parameterSummary: (parameters: number, required: number) => string;
  ready: string;
  parametersDialog: string;
  send: string;
  close: string;
  /** Shown when `onSubmit` rejects without an error message. */
  sendFailed: string;
  /** Shown when `getContext` throws without an error message. */
  contextFailed: string;
  galleryDescription?: string;
  promptCount?: (count: number) => string;
  promptErrorTitle?: string;
  dismissError?: string;
};

export const defaultRowSummaryLabels: RowSummaryLabels = {
  generating: 'Generating summary',
  failed: 'The summary could not be generated.',
  disclaimer: (model) => `AI-generated${model ? ` by ${model}` : ''}. Verify important details.`,
  copy: 'Copy',
  copied: 'Summary copied as Markdown.',
  copyUnavailable: 'Copy is unavailable in this browser context.',
  refresh: 'Refresh',
  goodSummary: 'Good summary',
  poorSummary: 'Poor summary',
  close: 'Close',
  summaryFor: (title) => `Summary: ${title}`,
};

export const defaultPromptLabels: Required<PromptLabels> = {
  galleryMenuItem: 'Prompt Gallery...',
  galleryTitle: 'Prompt Gallery',
  searchPrompts: 'Search prompts',
  promptPreview: 'Prompt preview',
  previewHint: 'Focus or hover over a prompt to preview it.',
  availablePrompts: 'Available prompts',
  noResults: 'No prompts found matching your search.',
  parameterSummary: (parameters, required) => `${parameters} parameter(s), ${required} required`,
  ready: 'Ready to use',
  parametersDialog: 'Prompt parameters',
  send: 'Send Prompt',
  close: 'Close',
  sendFailed: 'Unable to send prompt.',
  contextFailed: 'Unable to read prompt context.',
  galleryDescription: 'Choose a starting point or fill in the prompt parameters.',
  promptCount: (count) => `${count} ${count === 1 ? 'prompt' : 'prompts'}`,
  promptErrorTitle: 'Prompt needs attention',
  dismissError: 'Dismiss message',
};

/** Overrides win, but an `undefined` entry keeps the default, so a partial translation table is safe. */
export function resolveLabels<T extends object>(defaults: T, overrides?: Partial<T>): T {
  const resolved = { ...defaults };
  for (const key of Object.keys(overrides ?? {}) as (keyof T)[]) {
    const value = overrides?.[key];
    if (value !== undefined) resolved[key] = value as T[keyof T];
  }
  return resolved;
}
