import * as React from 'react';
import { rowSummaryToMarkdown } from './rowSummary';
import type { RowSummary, RowSummaryCache, RowSummaryFeedback } from './types';

export type RowSummaryState =
  | { status: 'loading' }
  | { status: 'ready'; summary: RowSummary }
  | { status: 'error'; message: string };

export type RowSummaryModel = {
  state: RowSummaryState;
  summary?: RowSummary;
  feedback?: RowSummaryFeedback;
  copyStatus: string;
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
};

export function useRowSummary({ active, loadSummary, onFeedback, cache, cacheKey }: Input): RowSummaryModel {
  const [state, setState] = React.useState<RowSummaryState>({ status: 'loading' });
  const [attempt, setAttempt] = React.useState(0);
  const [feedback, setFeedback] = React.useState<RowSummaryFeedback>();
  const [copyStatus, setCopyStatus] = React.useState('');
  const loadRef = React.useRef(loadSummary);
  loadRef.current = loadSummary;
  const bypassCache = React.useRef(false);

  React.useEffect(() => {
    if (!active) return undefined;
    setFeedback(undefined);
    setCopyStatus('');
    const cached = !bypassCache.current && cache && cacheKey !== undefined ? cache.get(cacheKey) : undefined;
    bypassCache.current = false;
    if (cached) {
      setState({ status: 'ready', summary: cached });
      return undefined;
    }
    const controller = new AbortController();
    setState({ status: 'loading' });
    loadRef.current(controller.signal).then((summary) => {
      if (controller.signal.aborted) return;
      if (cache && cacheKey !== undefined) cache.set(cacheKey, summary);
      setState({ status: 'ready', summary });
    }, (error: unknown) => {
      if (controller.signal.aborted) return;
      setState({ status: 'error', message: error instanceof Error ? error.message : 'The summary could not be generated.' });
    });
    return () => controller.abort();
  }, [active, attempt, cache, cacheKey]);

  const summary = state.status === 'ready' ? state.summary : undefined;
  return {
    state, summary, feedback, copyStatus,
    refresh: () => { bypassCache.current = true; setAttempt((value) => value + 1); },
    copy: async () => {
      if (!summary) return;
      try {
        await navigator.clipboard.writeText(rowSummaryToMarkdown(summary));
        setCopyStatus('Summary copied as Markdown.');
      } catch {
        setCopyStatus('Copy is unavailable in this browser context.');
      }
    },
    rate: (value) => {
      if (!summary || feedback) return;
      setFeedback(value);
      onFeedback?.(value, summary);
    },
  };
}
