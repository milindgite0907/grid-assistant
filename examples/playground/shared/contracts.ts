import { z } from 'zod';

// A dataset descriptor is all the assistant needs to know about a grid: any table
// that can describe its columns this way works with the same server and UI code.
export const columnTypeSchema = z.enum(['text', 'number', 'currency', 'choice']);
export const toneSchema = z.enum(['danger', 'warning', 'success', 'informative']);
export const gridColumnSchema = z.object({
  id: z.string().min(1).max(64),
  label: z.string().min(1).max(64),
  type: columnTypeSchema,
  unit: z.string().max(16).optional(),
  filterable: z.boolean().optional(),
  tones: z.record(toneSchema).optional(),
});
export type GridColumn = z.infer<typeof gridColumnSchema>;

export const datasetMetaSchema = z.object({
  id: z.string().min(1).max(64),
  name: z.string(),
  description: z.string(),
  recordName: z.string(),
  recordPlural: z.string(),
  /** Column whose value titles a record, for example in the summary dialog. */
  titleColumn: z.string(),
  /** Columns whose shared values define "related records" for summaries. */
  relatedBy: z.array(z.string()),
  /** Rows with this value deserve attention; drives the metric card and prompts. */
  attention: z.object({ columnId: z.string(), value: z.string(), label: z.string() }),
  defaultSort: z.object({ columnId: z.string(), direction: z.enum(['ascending', 'descending']) }),
  columns: z.array(gridColumnSchema).min(1),
});
export type DatasetMeta = z.infer<typeof datasetMetaSchema>;

export const rowSchema = z.record(z.union([z.string(), z.number().finite(), z.null()]));
export type GridRow = z.infer<typeof rowSchema>;

const parameterSchema = z.object({
  name: z.string(),
  label: z.string(),
  placeholder: z.string().optional(),
  required: z.boolean().optional(),
});
export const promptsSchema = z.array(z.object({
  id: z.string(),
  displayPrompt: z.string(),
  shortPrompt: z.string().optional(),
  executePrompt: z.string().optional(),
  showInSparks: z.boolean().optional(),
  sparksGroup: z.string().optional(),
  parameters: z.array(parameterSchema).optional(),
  isGenerativeAI: z.boolean().optional(),
}));

export const datasetResponseSchema = z.object({
  meta: datasetMetaSchema,
  rows: z.array(rowSchema),
  prompts: promptsSchema,
});
export type DatasetResponse = z.infer<typeof datasetResponseSchema>;
export const datasetListSchema = z.array(z.object({ id: z.string(), name: z.string() }));

// Filter keys are `search` (matches text columns) or the id of a filterable choice column.
export const filtersSchema = z.record(z.string().max(120))
  .refine((value) => Object.keys(value).length <= 10, 'Too many filters');
export type GridFilters = z.infer<typeof filtersSchema>;

const sortingSchema = z.array(z.object({
  columnId: z.string().min(1).max(64),
  direction: z.enum(['ascending', 'descending']),
}).strict()).max(1);

const contextSchema = z.object({
  gridId: z.string().min(1).max(64),
  selectedRowIds: z.array(z.string().max(64)).max(20).default([]),
  selectedRowCount: z.number().int().min(0).max(1_000_000).optional(),
  selectedRowIdsTruncated: z.boolean().optional(),
  filters: filtersSchema.optional(),
  sorting: sortingSchema.optional(),
  summaries: z.record(z.union([
    z.string().max(200), z.number().finite(), z.boolean(), z.null(),
  ])).refine((value) => Object.keys(value).length <= 20, 'Too many summaries').optional(),
}).strict();

export const chatRequestSchema = z.object({
  promptId: z.string().trim().min(1).max(128),
  text: z.string().trim().min(1).max(4000),
  parameters: z.record(z.string().max(1000))
    .refine((value) => Object.keys(value).length <= 20, 'Too many parameters'),
  context: contextSchema,
}).strict();
export type ChatRequest = z.infer<typeof chatRequestSchema>;

// Generic aggregates: numeric columns get sum/average/min/max, choice columns get value counts.
export const aggregatesSchema = z.object({
  rowCount: z.number(),
  measures: z.record(z.object({ sum: z.number(), average: z.number(), min: z.number(), max: z.number() })),
  counts: z.record(z.record(z.number())),
});
export type Aggregates = z.infer<typeof aggregatesSchema>;

export const assistantContextSchema = z.object({
  gridId: z.string(),
  dataset: z.string(),
  recordPlural: z.string(),
  filters: filtersSchema,
  sorting: sortingSchema,
  selectedRowIds: z.array(z.string()),
  reportedSelectedCount: z.number(),
  selectionTruncated: z.boolean(),
  filtered: aggregatesSchema,
  includedSelection: aggregatesSchema,
});
export type AssistantContext = z.infer<typeof assistantContextSchema>;

export const healthSchema = z.object({
  status: z.literal('ok'),
  configured: z.boolean(),
  model: z.string().nullable(),
  provider: z.enum(['openai-compatible', 'json-http', 'demo']),
  providerHost: z.string().nullable(),
  missing: z.array(z.string()),
  /** Where the active connection came from: backend .env or entered in the Setup panel. */
  source: z.enum(['environment', 'session']),
  /** False when the backend disables connecting from the browser (AI_RUNTIME_CONNECTION=off). */
  canConnect: z.boolean(),
});
export type Health = z.infer<typeof healthSchema>;

export const connectionRequestSchema = z.object({
  provider: z.enum(['openai-compatible', 'json-http', 'demo']),
  baseUrl: z.string().trim().max(500).optional(),
  model: z.string().trim().max(200).optional(),
  apiKey: z.string().max(4000).optional(),
  authScheme: z.enum(['bearer', 'api-key', 'none']).default('bearer'),
}).strict();
export type ConnectionRequest = z.input<typeof connectionRequestSchema>;

export const connectionResultSchema = z.object({
  ok: z.literal(true),
  latencyMs: z.number(),
  health: healthSchema,
});
export type ConnectionResult = z.infer<typeof connectionResultSchema>;

/** The JSON prompt the server builds from a row's context, exactly as it is sent to the provider adapter. */
export const promptPreviewSchema = z.object({
  task: z.string(),
  messages: z.array(z.object({ role: z.enum(['system', 'user']), content: z.string() })),
  responseSchema: z.record(z.unknown()),
});
export type PromptPreview = z.infer<typeof promptPreviewSchema>;

export const rowSummaryRequestSchema = z.object({
  gridId: z.string().trim().min(1).max(64),
  rowId: z.string().trim().min(1).max(64),
}).strict();
export type RowSummaryRequest = z.infer<typeof rowSummaryRequestSchema>;

// What the model must return. Providers differ; this JSON shape does not.
export const rowSummaryOutputSchema = z.object({
  summary: z.string().trim().min(1).max(2000),
  highlights: z.array(z.string().trim().min(1).max(300)).max(8).default([]),
});

export const rowSummaryResponseSchema = rowSummaryOutputSchema.extend({
  id: z.string(),
  rowId: z.string(),
  model: z.string(),
  warning: z.string().optional(),
});
export type RowSummaryResponse = z.infer<typeof rowSummaryResponseSchema>;

export const chatResponseSchema = z.object({
  id: z.string(),
  answer: z.string(),
  model: z.string(),
  context: assistantContextSchema,
  warning: z.string().optional(),
});
export type ChatResponse = z.infer<typeof chatResponseSchema>;

export const errorSchema = z.object({
  error: z.object({ code: z.string(), message: z.string() }),
});
