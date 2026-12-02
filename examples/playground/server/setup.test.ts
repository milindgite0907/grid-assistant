import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import type { Server } from 'node:http';
import { test } from 'node:test';
import type { TestContext } from 'node:test';
import {
  connectionResultSchema, errorSchema, healthSchema, promptPreviewSchema,
} from '../shared/contracts.ts';
import { defaultFeatures, featurePresets, normalizeFeatures, parseFeatures } from '../shared/features.ts';
import { buildComponentSnippet, buildEnvSnippet } from '../shared/snippets.ts';
import { createApiServer } from './app.ts';
import { loadConfiguration } from './config.ts';

async function listen(t: TestContext, server: Server): Promise<string> {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise<void>((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
    server.closeAllConnections();
  }));
  const address = server.address();
  assert(address && typeof address !== 'string');
  return `http://127.0.0.1:${address.port}`;
}

const send = (base: string, method: string, path: string, body?: unknown): Promise<Response> => fetch(`${base}${path}`, {
  method,
  ...(body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
});
const health = async (base: string) => healthSchema.parse(await (await send(base, 'GET', '/api/health')).json());
const code = async (response: Response) => errorSchema.parse(await response.json()).error.code;

test('connecting at runtime switches the provider, then disconnecting restores the environment', async (t) => {
  const base = await listen(t, createApiServer(loadConfiguration({})));
  assert.equal((await health(base)).configured, false);
  const response = await send(base, 'PUT', '/api/connection', { provider: 'demo' });
  assert.equal(response.status, 200);
  const result = connectionResultSchema.parse(await response.json());
  assert.equal(result.health.source, 'session');
  const connected = await health(base);
  assert.equal(connected.configured, true);
  assert.equal(connected.source, 'session');
  assert.equal((await send(base, 'POST', '/api/summary', { gridId: 'tickets', rowId: 'TCK-1001' })).status, 200);
  assert.equal((await send(base, 'DELETE', '/api/connection')).status, 204);
  const restored = await health(base);
  assert.equal(restored.configured, false);
  assert.equal(restored.source, 'environment');
});

test('a runtime connection tests the provider with the key and never returns the key', async (t) => {
  let seen: { auth?: string; apiKey?: string; model?: unknown } = {};
  const provider = await listen(t, createServer((req, res) => {
    let text = '';
    req.on('data', (chunk) => { text += chunk; });
    req.on('end', () => {
      seen = { auth: req.headers.authorization, apiKey: req.headers['api-key'] as string | undefined, model: JSON.parse(text).model };
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ choices: [{ message: { content: '{"ok":true}' } }] }));
    });
  }));
  const base = await listen(t, createApiServer(loadConfiguration({})));
  const secret = 'test-only-not-a-real-key';
  const response = await send(base, 'PUT', '/api/connection', {
    provider: 'openai-compatible', baseUrl: `${provider}/v1`, model: 'deploy-1', apiKey: secret, authScheme: 'api-key',
  });
  const text = await response.text();
  assert.equal(response.status, 200);
  assert(!text.includes(secret));
  assert.equal(seen.apiKey, secret);
  assert.equal(seen.auth, undefined);
  assert.equal(seen.model, 'deploy-1');
  const after = await (await send(base, 'GET', '/api/health')).text();
  assert(!after.includes(secret));
  assert.equal(healthSchema.parse(JSON.parse(after)).model, 'deploy-1');
});

test('a failing provider is rejected and leaves the working connection in place', async (t) => {
  const provider = await listen(t, createServer((_, res) => { res.writeHead(401); res.end('private upstream detail'); }));
  const base = await listen(t, createApiServer(loadConfiguration({ AI_PROVIDER: 'demo' })));
  const response = await send(base, 'PUT', '/api/connection', {
    provider: 'openai-compatible', baseUrl: provider, model: 'm', authScheme: 'none',
  });
  const text = await response.text();
  assert.equal(response.status, 502);
  assert(!text.includes('private upstream'));
  const current = await health(base);
  assert.equal(current.provider, 'demo');
  assert.equal(current.source, 'environment');
});

test('invalid connection settings are explained and the form can be locked', async (t) => {
  const base = await listen(t, createApiServer(loadConfiguration({})));
  for (const body of [
    { provider: 'openai-compatible', baseUrl: 'http://example.com/v1', model: 'm', apiKey: 'k' },
    { provider: 'openai-compatible', baseUrl: 'https://example.com/v1', apiKey: 'k' },
    { provider: 'openai-compatible', baseUrl: 'https://example.com/v1', model: 'm' },
    { provider: 'carrier-pigeon' },
    { provider: 'demo', extra: true },
  ]) {
    const response = await send(base, 'PUT', '/api/connection', body);
    assert.equal(response.status, 400, JSON.stringify(body));
    assert(['INVALID_CONNECTION', 'INVALID_REQUEST'].includes(await code(response)));
  }
  const locked = await listen(t, createApiServer(loadConfiguration({}), { runtimeConnection: false }));
  assert.equal((await health(locked)).canConnect, false);
  const response = await send(locked, 'PUT', '/api/connection', { provider: 'demo' });
  assert.equal(response.status, 403);
  assert.equal(await code(response), 'CONNECTION_LOCKED');
  assert.equal((await health(locked)).configured, false);
});

test('the prompt preview shows what the server generates from a row without calling a provider', async (t) => {
  const base = await listen(t, createApiServer(loadConfiguration({})));
  const response = await send(base, 'POST', '/api/summary/preview', { gridId: 'tickets', rowId: 'TCK-1001' });
  assert.equal(response.status, 200);
  const prompt = promptPreviewSchema.parse(await response.json());
  assert.equal(prompt.task, 'row-summary');
  assert(prompt.messages[1].content.includes('TCK-1001'));
  assert.equal((await send(base, 'POST', '/api/summary/preview', { gridId: 'tickets', rowId: 'nope' })).status, 404);
  assert.equal((await send(base, 'POST', '/api/summary/preview', { rowId: 'x' })).status, 400);
});

test('saved feature settings fall back safely and keep sparks tied to the assistant', () => {
  assert.deepEqual(parseFeatures(undefined), defaultFeatures);
  assert.deepEqual(parseFeatures({ rowSummary: { enabled: 'yes' } }), defaultFeatures);
  const noAssistant = normalizeFeatures({ ...defaultFeatures, assistant: false });
  assert.equal(noAssistant.promptSparks, false);
  assert.equal(noAssistant.promptGallery, false);
  for (const preset of featurePresets) assert.deepEqual(normalizeFeatures(preset.features), preset.features);
});

test('generated code contains only the features that are switched on', () => {
  const all = buildComponentSnippet(defaultFeatures, 'tickets', 'ticket');
  assert.match(all, /RowSummaryHoverCard/);
  assert.match(all, /PromptSparksMenu/);
  assert.match(all, /cacheKey=\{`tickets:\$\{row\.id\}`\}/);
  assert.doesNotMatch(all, /RowSummaryDialog/);

  const dialog = buildComponentSnippet({ ...defaultFeatures, rowSummary: { ...defaultFeatures.rowSummary, mode: 'dialog' } });
  assert.match(dialog, /RowSummaryDialog/);
  assert.doesNotMatch(dialog, /RowSummaryHoverCard/);

  const trimmed = buildComponentSnippet({
    ...defaultFeatures, promptSparks: false, assistant: false, inspector: false,
    rowSummary: { ...defaultFeatures.rowSummary, mode: 'click', copy: false, highlights: false, cache: false },
  });
  assert.match(trimmed, /trigger="click"/);
  assert.match(trimmed, /actions=\{\{ copy: false, refresh: true, feedback: true \}\}/);
  assert.match(trimmed, /showHighlights=\{false\}/);
  assert.doesNotMatch(trimmed, /PromptSparksMenu|cache=|JSON\.stringify\(getContext/);

  const none = buildComponentSnippet({
    ...defaultFeatures, promptSparks: false, assistant: false, inspector: false,
    rowSummary: { ...defaultFeatures.rowSummary, enabled: false },
  });
  assert.match(none, /Every feature is off/);
});

test('the .env snippet uses a placeholder key and the chosen provider', () => {
  const env = buildEnvSnippet({ provider: 'openai-compatible', baseUrl: 'https://x.example/v1', model: 'm', authScheme: 'api-key' });
  assert.match(env, /AI_AUTH_SCHEME=api-key/);
  assert.match(env, /OPENAI_API_KEY=your-key/);
  assert.equal(buildEnvSnippet({ provider: 'demo', baseUrl: '', model: '', authScheme: 'none' }), 'AI_PROVIDER=demo');
  assert.doesNotMatch(buildEnvSnippet({ provider: 'openai-compatible', baseUrl: '', model: '', authScheme: 'none' }), /API_KEY/);
});
