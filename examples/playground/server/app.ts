import { createServer } from 'node:http';
import type { IncomingMessage, Server, ServerResponse } from 'node:http';
import { randomUUID } from 'node:crypto';
import { chatRequestSchema, connectionRequestSchema, rowSummaryRequestSchema } from '../shared/contracts.ts';
import type { AiConfig, Configuration } from './config.ts';
import { loadConfiguration } from './config.ts';
import { datasets } from './data.ts';
import { ApiError } from './errors.ts';
import { buildAssistantContext, buildSummaryContext, requireDataset, validatePrompt } from './context.ts';
import { askAssistant } from './assistant.ts';
import { buildRowSummaryPrompt, summarizeRow } from './summary.ts';
import { runJsonPrompt } from './provider.ts';

function json(response: ServerResponse, status: number, body: unknown): void {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  response.end(JSON.stringify(body));
}

async function readJson(request: IncomingMessage): Promise<unknown> {
  if (request.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    throw new ApiError(415, 'JSON_REQUIRED', 'Send the request as application/json.');
  }
  let size = 0;
  const chunks: Buffer[] = [];
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    const buffer: Buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.length;
    if (size > 65_536) {
      request.resume();
      throw new ApiError(413, 'REQUEST_TOO_LARGE', 'Requests are limited to 64 KiB.');
    }
    chunks.push(buffer);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new ApiError(400, 'INVALID_JSON', 'The request body is not valid JSON.');
  }
}

export type ApiOptions = {
  /** Lets the Setup panel connect a provider at runtime. Turn off for shared or hosted use. */
  runtimeConnection?: boolean;
};

const connectionProbe = {
  task: 'connection-test',
  messages: [
    { role: 'system' as const, content: 'Reply with a single JSON object only, no prose: {"ok": true}.' },
    { role: 'user' as const, content: 'ping' },
  ],
  responseSchema: { type: 'object', properties: { ok: { type: 'boolean' } } },
};

export function createApiServer(environment: Configuration, options: ApiOptions = {}): Server {
  const canConnect = options.runtimeConnection ?? true;
  // A session connection lives only in memory. It is never written to disk or returned by any route.
  let session: Configuration | undefined;
  const active = (): Configuration => session ?? environment;
  let activeRequests = 0;
  const withSlot = async <T>(work: () => Promise<T>): Promise<T> => {
    if (activeRequests >= 2) {
      throw new ApiError(429, 'ASSISTANT_BUSY', 'The local assistant already has two active requests. Please retry.');
    }
    activeRequests += 1;
    try {
      return await work();
    } finally {
      activeRequests -= 1;
    }
  };
  const requireAi = (config: Configuration): AiConfig => {
    if (!config.ai) {
      throw new ApiError(503, 'AI_NOT_CONFIGURED', `Configure ${config.missing.join(', ')} in the backend .env file, then restart the backend.`);
    }
    return config.ai;
  };
  return createServer({ headersTimeout: 10_000, requestTimeout: 15_000 }, (request, response) => {
    const controller = new AbortController();
    response.on('close', () => controller.abort());
    void (async () => {
      const origin = request.headers.origin;
      if (origin && !['http://127.0.0.1:5187', 'http://localhost:5187'].includes(origin)) {
        throw new ApiError(403, 'ORIGIN_NOT_ALLOWED', 'This local API accepts requests only from the playground.');
      }
      const localPort = request.socket.localPort;
      if (![`127.0.0.1:${localPort}`, `localhost:${localPort}`, `[::1]:${localPort}`].includes(request.headers.host ?? '')) {
        throw new ApiError(403, 'HOST_NOT_ALLOWED', 'Use the loopback address to access this local API.');
      }
      const path = new URL(request.url ?? '/', 'http://127.0.0.1').pathname;
      if (request.method === 'GET' && path === '/api/health') {
        const configuration = active();
        json(response, 200, {
          status: 'ok',
          configured: !!configuration.ai,
          model: configuration.model,
          provider: configuration.provider,
          providerHost: configuration.providerHost,
          missing: configuration.missing,
          source: session ? 'session' : 'environment',
          canConnect,
        });
      } else if (request.method === 'PUT' && path === '/api/connection') {
        if (!canConnect) {
          throw new ApiError(403, 'CONNECTION_LOCKED', 'This backend does not accept connections from the browser. Set the provider in the backend .env file.');
        }
        const parsed = connectionRequestSchema.safeParse(await readJson(request));
        if (!parsed.success) {
          throw new ApiError(400, 'INVALID_REQUEST', parsed.error.issues.map((issue) =>
            `${issue.path.join('.') || 'request'}: ${issue.message}`).join('; '));
        }
        const { provider, baseUrl, model, apiKey, authScheme } = parsed.data;
        let candidate: Configuration;
        try {
          candidate = loadConfiguration({
            AI_PROVIDER: provider, AI_AUTH_SCHEME: authScheme,
            OPENAI_BASE_URL: baseUrl, OPENAI_MODEL: model, OPENAI_API_KEY: apiKey,
            OPENAI_TIMEOUT_MS: process.env.OPENAI_TIMEOUT_MS, OPENAI_MAX_TOKENS: process.env.OPENAI_MAX_TOKENS,
          });
        } catch (error) {
          throw new ApiError(400, 'INVALID_CONNECTION', error instanceof Error ? error.message : 'The connection settings are invalid.');
        }
        if (!candidate.ai) {
          throw new ApiError(400, 'INVALID_CONNECTION', `Provide ${candidate.missing.join(', ')}.`);
        }
        // Prove the settings work before replacing a connection that may already be good.
        const candidateAi = candidate.ai;
        const startedAt = Date.now();
        await withSlot(() => runJsonPrompt(candidateAi, connectionProbe, controller.signal));
        session = candidate;
        json(response, 200, {
          ok: true,
          latencyMs: Date.now() - startedAt,
          health: {
            status: 'ok', configured: true, model: candidate.model, provider: candidate.provider,
            providerHost: candidate.providerHost, missing: [], source: 'session', canConnect,
          },
        });
      } else if (request.method === 'DELETE' && path === '/api/connection') {
        if (!canConnect) {
          throw new ApiError(403, 'CONNECTION_LOCKED', 'This backend does not accept connections from the browser.');
        }
        session = undefined;
        response.writeHead(204, { 'Cache-Control': 'no-store' });
        response.end();
      } else if (request.method === 'GET' && path === '/api/datasets') {
        json(response, 200, datasets.map(({ meta }) => ({ id: meta.id, name: meta.name })));
      } else if (request.method === 'GET' && path.startsWith('/api/datasets/')) {
        const { meta, rows, prompts } = requireDataset(path.slice('/api/datasets/'.length));
        json(response, 200, { meta, rows, prompts });
      } else if (request.method === 'POST' && path === '/api/summary/preview') {
        const parsed = rowSummaryRequestSchema.safeParse(await readJson(request));
        if (!parsed.success) {
          throw new ApiError(400, 'INVALID_REQUEST', parsed.error.issues.map((issue) =>
            `${issue.path.join('.') || 'request'}: ${issue.message}`).join('; '));
        }
        json(response, 200, buildRowSummaryPrompt(buildSummaryContext(parsed.data.gridId, parsed.data.rowId)));
      } else if (request.method === 'POST' && path === '/api/summary') {
        const parsed = rowSummaryRequestSchema.safeParse(await readJson(request));
        if (!parsed.success) {
          throw new ApiError(400, 'INVALID_REQUEST', parsed.error.issues.map((issue) =>
            `${issue.path.join('.') || 'request'}: ${issue.message}`).join('; '));
        }
        const summaryContext = buildSummaryContext(parsed.data.gridId, parsed.data.rowId);
        const ai = requireAi(active());
        const result = await withSlot(() => summarizeRow(ai, summaryContext, controller.signal));
        if (!response.destroyed) {
          json(response, 200, { id: randomUUID(), rowId: parsed.data.rowId, ...result, model: ai.model });
        }
      } else if (request.method === 'POST' && path === '/api/chat') {
        const parsed = chatRequestSchema.safeParse(await readJson(request));
        if (!parsed.success) {
          throw new ApiError(400, 'INVALID_REQUEST', parsed.error.issues.map((issue) =>
            `${issue.path.join('.') || 'request'}: ${issue.message}`).join('; '));
        }
        validatePrompt(parsed.data);
        const context = buildAssistantContext(parsed.data);
        const ai = requireAi(active());
        const result = await withSlot(() => askAssistant(ai, parsed.data, context, controller.signal));
        if (!response.destroyed) {
          json(response, 200, { id: randomUUID(), ...result, context, model: ai.model });
        }
      } else {
        throw new ApiError(404, 'NOT_FOUND', 'API route not found.');
      }
    })().catch((error: unknown) => {
      const failure = error instanceof ApiError
        ? error
        : new ApiError(500, 'INTERNAL_ERROR', 'The backend could not complete the request.');
      console.error(`[api] ${failure.status} ${failure.code}: ${failure.message}`);
      if (!response.destroyed && !response.headersSent) {
        json(response, failure.status, { error: { code: failure.code, message: failure.message } });
      }
    });
  });
}
