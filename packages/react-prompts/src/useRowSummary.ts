'use client';

import * as React from 'react';
import { defaultRowSummaryLabels, resolveLabels } from './labels.js';
import type { RowSummaryLabels } from './labels.js';
import { rowSummaryToMarkdown } from './rowSummary.js';
import type { RowSummary, RowSummaryCache, RowSummaryFeedback } from './types.js';

export type RowSummaryState =
  | { status: 'loading' }
  | { status: 'ready'; summary: RowSummary }
  | { status: 'error'; message: string };

export type RowSummaryModel = {
  state: RowSummaryState;
  summary?: RowSummary;
  feedback?: RowSummaryFeedback;
  copyStatus: string;
  /** The built-in text with your `labels` applied, for custom surfaces. */
  labels: RowSummaryLabels;
  refresh: () => void;
  copy: () => Promise<void>;
  rate: (value: RowSummaryFeedback) => void;
};

type Input = {
  /** Loads while true and aborts when it turns false. */
  active: boolean;
  loadSummary: (signal: AbortSignal) => Promise<RowSummary>;
  onFeedback?: (feedback: RowSummaryFeedback, summary: RowSummary) => void;
  cache?: RowSummaryCache;
  cacheKey?: string;
  labels?: Partial<RowSummaryLabels>;
};

export function useRowSummary({
  active,
  loadSummary,
  onFeedback,
  cache,
  cacheKey,
  labels: overrides,
}: Input): RowSummaryModel {
  const labels = resolveLabels(defaultRowSummaryLabels, overrides);
  const [state, setState] = React.useState<RowSummaryState>({ status: 'loading' });
  const [attempt, setAttempt] = React.useState(0);
  const [feedback, setFeedback] = React.useState<RowSummaryFeedback>();
  const [copyStatus, setCopyStatus] = React.useState('');
  const loadRef = React.useRef(loadSummary);
  loadRef.current = loadSummary;
  const labelsRef = React.useRef(labels);
  labelsRef.current = labels;
  const bypassCache = React.useRef(false);

  React.useEffect(() => {
    if (!active) return undefined;
    setFeedback(undefined);
    setCopyStatus('');
    const cached =
      !bypassCache.current && cache && cacheKey !== undefined ? cache.get(cacheKey) : undefined;
    bypassCache.current = false;
    if (cached) {
      setState({ status: 'ready', summary: cached });
      return undefined;
    }
    const controller = new AbortController();
    setState({ status: 'loading' });
    loadRef.current(controller.signal).then(
      (summary) => {
        if (controller.signal.aborted) return;
        if (cache && cacheKey !== undefined) cache.set(cacheKey, summary);
        setState({ status: 'ready', summary });
      },
      (error: unknown) => {
        if (controller.signal.aborted) return;
        setState({
          status: 'error',
          message:
            error instanceof Error && error.message ? error.message : labelsRef.current.failed,
        });
      },
    );
    return () => controller.abort();
  }, [active, attempt, cache, cacheKey]);

  const summary = state.status === 'ready' ? state.summary : undefined;
  return {
    state,
    summary,
    feedback,
    copyStatus,
    labels,
    refresh: () => {
      bypassCache.current = true;
      setAttempt((value) => value + 1);
    },
    copy: async () => {
      if (!summary) return;
      try {
        await navigator.clipboard.writeText(rowSummaryToMarkdown(summary));
        setCopyStatus(labels.copied);
      } catch {
        setCopyStatus(labels.copyUnavailable);
      }
    },
    rate: (value) => {
      if (!summary || feedback) return;
      setFeedback(value);
      onFeedback?.(value, summary);
    },
  };
}
