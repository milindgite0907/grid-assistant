'use client';

import * as React from 'react';
import {
  ArrowClockwiseRegular,
  CopyRegular,
  ThumbDislikeRegular,
  ThumbLikeRegular,
} from '@fluentui/react-icons';
import { Button, Spinner } from '@fluentui/react-components';
import type { RowSummaryModel } from '../useRowSummary.js';
import type { RowSummaryActions as ActionOptions, RowSummaryOptions } from '../types.js';

type DisplayOptions = Pick<RowSummaryOptions, 'showHighlights' | 'showDisclaimer'>;

export function RowSummaryBody({
  model,
  showHighlights = true,
  showDisclaimer = true,
}: DisplayOptions & { model: RowSummaryModel }): React.ReactElement {
  const { state, summary, copyStatus, labels } = model;
  return (
    <>
      <div aria-live="polite" aria-busy={state.status === 'loading'}>
        {state.status === 'loading' && <Spinner size="small" label={labels.generating} />}
        {state.status === 'error' && <p role="alert">{state.message}</p>}
        {summary && (
          <div data-testid="row-summary">
            <p>{summary.summary}</p>
            {showHighlights && !!summary.highlights?.length && (
              <ul>
                {summary.highlights.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            )}
            {summary.warning && <p role="note">{summary.warning}</p>}
            {showDisclaimer && <small>{labels.disclaimer(summary.model)}</small>}
          </div>
        )}
      </div>
      <span role="status">{copyStatus}</span>
    </>
  );
}

export function RowSummaryButtons({
  model,
  actions,
}: {
  model: RowSummaryModel;
  actions?: ActionOptions;
}): React.ReactElement {
  const { copy = true, refresh = true, feedback = true } = actions ?? {};
  const { state, summary, labels } = model;
  return (
    <>
      {copy && (
        <Button
          appearance="subtle"
          icon={<CopyRegular />}
          disabled={!summary}
          onClick={() => void model.copy()}
        >
          {labels.copy}
        </Button>
      )}
      {refresh && (
        <Button
          appearance="subtle"
          icon={<ArrowClockwiseRegular />}
          disabled={state.status === 'loading'}
          onClick={model.refresh}
        >
          {labels.refresh}
        </Button>
      )}
      {feedback && (
        <>
          <Button
            appearance="subtle"
            icon={<ThumbLikeRegular />}
            aria-label={labels.goodSummary}
            aria-pressed={model.feedback === 'positive'}
            disabled={!summary || !!model.feedback}
            onClick={() => model.rate('positive')}
          />
          <Button
            appearance="subtle"
            icon={<ThumbDislikeRegular />}
            aria-label={labels.poorSummary}
            aria-pressed={model.feedback === 'negative'}
            disabled={!summary || !!model.feedback}
            onClick={() => model.rate('negative')}
          />
        </>
      )}
    </>
  );
}
