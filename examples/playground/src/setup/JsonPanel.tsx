import * as React from 'react';
import { Button, Field, Select, Spinner } from '@fluentui/react-components';
import { api, postJson } from '../api';
import { promptPreviewSchema } from '../../shared/contracts';
import type { DatasetMeta, GridRow, Health, PromptPreview } from '../../shared/contracts';
import { CodeBlock } from './CodeBlock';

type Props = {
  meta?: DatasetMeta;
  rows: readonly GridRow[];
  health?: Health;
  fetchSummary: (rowId: string, signal: AbortSignal) => Promise<unknown>;
};

const pretty = (value: unknown): string => JSON.stringify(value, null, 2);

/** Shows the three JSON documents behind a row summary: request, generated prompt, and model response. */
export function JsonPanel({ meta, rows, health, fetchSummary }: Props): React.ReactElement {
  const choices = rows.slice(0, 50);
  const [rowId, setRowId] = React.useState('');
  const selected = choices.find((row) => String(row.id) === rowId) ?? choices[0];
  const selectedId = selected ? String(selected.id) : '';
  const [prompt, setPrompt] = React.useState<PromptPreview>();
  const [promptError, setPromptError] = React.useState('');
  const [response, setResponse] = React.useState<{ json: string; latencyMs: number }>();
  const [responseError, setResponseError] = React.useState('');
  const [running, setRunning] = React.useState(false);

  React.useEffect(() => {
    if (!meta || !selectedId) return undefined;
    const abort = new AbortController();
    setPrompt(undefined);
    setPromptError('');
    setResponse(undefined);
    setResponseError('');
    api('/api/summary/preview', promptPreviewSchema, postJson({ gridId: meta.id, rowId: selectedId }, abort.signal)).then(
      (result) => { if (!abort.signal.aborted) setPrompt(result); },
      (error: unknown) => { if (!abort.signal.aborted) setPromptError(error instanceof Error ? error.message : 'Unable to build the prompt.'); },
    );
    return () => abort.abort();
  }, [meta, selectedId]);

  const run = async (): Promise<void> => {
    setRunning(true);
    setResponse(undefined);
    setResponseError('');
    const startedAt = Date.now();
    try {
      const result = await fetchSummary(selectedId, new AbortController().signal);
      setResponse({ json: pretty(result), latencyMs: Date.now() - startedAt });
    } catch (error) {
      setResponseError(error instanceof Error ? error.message : 'The request failed.');
    } finally {
      setRunning(false);
    }
  };

  if (!meta) return <p className="setup-help">Load a grid to inspect its JSON.</p>;
  return (
    <section className="setup-section" aria-labelledby="json-title">
      <h3 id="json-title">JSON in, JSON out</h3>
      <p className="setup-lead">
        Every provider receives the same JSON prompt and returns the same JSON shape. The prompt is generated from the row's
        context. It is not read from a template, config file, or setting.
      </p>
      <Field label="Row">
        <Select value={selectedId} onChange={(event) => setRowId(event.target.value)}>
          {choices.map((row) => <option key={String(row.id)} value={String(row.id)}>{String(row.id)} · {String(row[meta.titleColumn] ?? '')}</option>)}
        </Select>
      </Field>
      <h4>1. Request from the browser</h4>
      <CodeBlock label="POST /api/summary" testId="json-request" code={pretty({ gridId: meta.id, rowId: selectedId })} />
      <h4>2. Prompt the server builds from the row</h4>
      {promptError && <p role="alert" className="setup-outcome error">{promptError}</p>}
      {prompt ? <CodeBlock label="Generated prompt" testId="json-prompt" code={pretty(prompt)} /> : !promptError && <Spinner size="tiny" label="Building prompt" />}
      <h4>3. Response from your model</h4>
      <div className="setup-actions">
        <Button appearance="primary" disabled={running || !health?.configured} onClick={() => void run()}>
          {running ? 'Waiting for the model…' : 'Send to the model'}
        </Button>
        {!health?.configured && <span className="setup-help">Connect a model first.</span>}
      </div>
      {responseError && <p role="alert" className="setup-outcome error">{responseError}</p>}
      {response && <CodeBlock label={`Response · ${response.latencyMs} ms`} testId="json-response" code={response.json} />}
    </section>
  );
}
