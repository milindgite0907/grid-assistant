import * as React from 'react';
import { Badge, Button, Field, Input, Select, Spinner } from '@fluentui/react-components';
import { api, postJson } from '../api';
import { connectionResultSchema } from '../../shared/contracts';
import type { ConnectionRequest, Health } from '../../shared/contracts';
import { buildEnvSnippet } from '../../shared/snippets';
import { CodeBlock } from './CodeBlock';

type AuthScheme = NonNullable<ConnectionRequest['authScheme']>;
type Preset = {
  id: string;
  label: string;
  provider: ConnectionRequest['provider'];
  baseUrl: string;
  baseUrlHint: string;
  modelHint: string;
  authScheme: AuthScheme;
  help: string;
};

const presets: Preset[] = [
  {
    id: 'openai', label: 'OpenAI', provider: 'openai-compatible', baseUrl: 'https://api.openai.com/v1',
    baseUrlHint: 'https://api.openai.com/v1', modelHint: 'A chat model your key can use, for example gpt-4o-mini', authScheme: 'bearer',
    help: 'Paste your OpenAI API key and a model name.',
  },
  {
    id: 'foundry', label: 'Azure AI Foundry / Azure OpenAI', provider: 'openai-compatible', baseUrl: '',
    baseUrlHint: 'https://<resource>.openai.azure.com/openai/v1', modelHint: 'Your deployment name', authScheme: 'api-key',
    help: 'Use the resource endpoint ending in /openai/v1, the deployment name as the model, and the resource key.',
  },
  {
    id: 'github', label: 'GitHub Models', provider: 'openai-compatible', baseUrl: 'https://models.github.ai/inference',
    baseUrlHint: 'https://models.github.ai/inference', modelHint: 'For example openai/gpt-4o-mini', authScheme: 'bearer',
    help: 'Use a GitHub token with access to GitHub Models as the key.',
  },
  {
    id: 'local', label: 'Local model (Ollama, LM Studio)', provider: 'openai-compatible', baseUrl: 'http://127.0.0.1:11434/v1',
    baseUrlHint: 'http://127.0.0.1:11434/v1', modelHint: 'The model you have loaded', authScheme: 'none',
    help: 'No key needed. Loopback addresses may use http.',
  },
  {
    id: 'gateway', label: 'Copilot or custom gateway (JSON)', provider: 'json-http', baseUrl: '',
    baseUrlHint: 'https://your-gateway.example/summarize', modelHint: 'Passed to your gateway as "model"', authScheme: 'bearer',
    help: 'The backend POSTs { task, model, maxTokens, messages, responseSchema } and expects the JSON answer back.',
  },
  {
    id: 'demo', label: 'Offline demo (no model)', provider: 'demo', baseUrl: '', baseUrlHint: '', modelHint: '', authScheme: 'none',
    help: 'A rule-based responder that needs no account. It restates the supplied context.',
  },
];

type Outcome = { kind: 'success' | 'error'; message: string };

export function ConnectionPanel({ health, onChanged }: { health?: Health; onChanged: () => void }): React.ReactElement {
  const [presetId, setPresetId] = React.useState('openai');
  const preset = presets.find((entry) => entry.id === presetId) ?? presets[0];
  const [baseUrl, setBaseUrl] = React.useState(preset.baseUrl);
  const [model, setModel] = React.useState('');
  const [authScheme, setAuthScheme] = React.useState<AuthScheme>(preset.authScheme);
  const [apiKey, setApiKey] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [outcome, setOutcome] = React.useState<Outcome>();

  const choosePreset = (id: string): void => {
    const next = presets.find((entry) => entry.id === id) ?? presets[0];
    setPresetId(next.id);
    setBaseUrl(next.baseUrl);
    setAuthScheme(next.authScheme);
    setModel('');
    setOutcome(undefined);
  };

  const connect = async (): Promise<void> => {
    setBusy(true);
    setOutcome(undefined);
    try {
      const request: ConnectionRequest = {
        provider: preset.provider, baseUrl: baseUrl || undefined, model: model || undefined,
        apiKey: apiKey || undefined, authScheme,
      };
      const result = await api('/api/connection', connectionResultSchema, postJson(request, undefined, 'PUT'));
      setApiKey('');
      setOutcome({ kind: 'success', message: `Connected. The model answered in ${result.latencyMs} ms.` });
      onChanged();
    } catch (error) {
      setOutcome({ kind: 'error', message: error instanceof Error ? error.message : 'The connection failed.' });
    } finally {
      setBusy(false);
    }
  };

  const disconnect = async (): Promise<void> => {
    setBusy(true);
    try {
      await fetch('/api/connection', { method: 'DELETE' });
      setOutcome({ kind: 'success', message: 'Disconnected. The backend is using its .env settings again.' });
      onChanged();
    } finally {
      setBusy(false);
    }
  };

  const isDemo = preset.provider === 'demo';
  return (
    <section className="setup-section" aria-labelledby="connection-title">
      <h3 id="connection-title">Connect a model</h3>
      <p className="setup-lead">
        Have access to OpenAI, Foundry, GitHub Models, a local model, or a Copilot gateway? Enter the connection and
        every feature starts using it. No code changes.
      </p>
      <div className="connection-status" data-testid="connection-status">
        <Badge appearance="tint" color={health?.configured ? 'success' : 'warning'}>
          {health?.configured ? 'Connected' : 'Not connected'}
        </Badge>
        <span>{health?.configured
          ? `${health.provider} · ${health.model} · ${health.source === 'session' ? 'entered here' : 'from .env'}`
          : 'Pick a provider below, or use the offline demo.'}</span>
        {health?.source === 'session' && <Button size="small" appearance="subtle" disabled={busy} onClick={() => void disconnect()}>Disconnect</Button>}
      </div>

      {health && !health.canConnect ? (
        <p role="note" className="setup-note">
          This backend is locked to its .env settings (AI_RUNTIME_CONNECTION=off). Set the provider there, then restart it.
        </p>
      ) : (
        <form className="setup-form" onSubmit={(event) => { event.preventDefault(); void connect(); }}>
          <Field label="Provider">
            <Select value={presetId} onChange={(event) => choosePreset(event.target.value)}>
              {presets.map((entry) => <option key={entry.id} value={entry.id}>{entry.label}</option>)}
            </Select>
          </Field>
          <p className="setup-help">{preset.help}</p>
          {!isDemo && (
            <>
              <Field label={preset.provider === 'json-http' ? 'Gateway URL' : 'Base URL'}>
                <Input value={baseUrl} placeholder={preset.baseUrlHint} onChange={(_, data) => setBaseUrl(data.value)} />
              </Field>
              <Field label={preset.id === 'foundry' ? 'Deployment name' : 'Model'}>
                <Input value={model} placeholder={preset.modelHint} onChange={(_, data) => setModel(data.value)} />
              </Field>
              <Field label="Authentication">
                <Select value={authScheme} onChange={(event) => setAuthScheme(event.target.value as AuthScheme)}>
                  <option value="bearer">Bearer token (Authorization header)</option>
                  <option value="api-key">api-key header (Azure keys)</option>
                  <option value="none">None</option>
                </Select>
              </Field>
              {authScheme !== 'none' && (
                <Field label="API key" hint="Kept in the backend's memory only. Never saved to disk, and gone when the backend restarts.">
                  <Input type="password" value={apiKey} autoComplete="off" onChange={(_, data) => setApiKey(data.value)} />
                </Field>
              )}
            </>
          )}
          <div className="setup-actions">
            <Button type="submit" appearance="primary" disabled={busy}>{busy ? 'Testing…' : isDemo ? 'Use demo' : 'Test and connect'}</Button>
            {busy && <Spinner size="tiny" />}
          </div>
          {outcome && <p role={outcome.kind === 'error' ? 'alert' : 'status'} className={`setup-outcome ${outcome.kind}`}>{outcome.message}</p>}
        </form>
      )}

      <h4>Prefer a file? Use .env</h4>
      <CodeBlock label=".env for these settings" testId="env-snippet"
        code={buildEnvSnippet({ provider: preset.provider, baseUrl, model, authScheme })} />
      <p className="setup-help">
        Save it as <code>examples/playground/.env</code> and restart the backend. Settings entered here replace it until you
        disconnect. Set <code>AI_RUNTIME_CONNECTION=off</code> to disable this form on shared machines.
      </p>
    </section>
  );
}
