import { z } from 'zod';

export const summaryModeSchema = z.enum(['hover', 'click', 'dialog']);
export type SummaryMode = z.infer<typeof summaryModeSchema>;

/**
 * Every capability is independent. Turning one off just means not rendering that
 * component, so an app can adopt a single feature or all of them.
 */
export const featuresSchema = z.object({
  rowSummary: z.object({
    enabled: z.boolean(),
    mode: summaryModeSchema,
    copy: z.boolean(),
    refresh: z.boolean(),
    feedback: z.boolean(),
    highlights: z.boolean(),
    disclaimer: z.boolean(),
    cache: z.boolean(),
  }),
  promptSparks: z.boolean(),
  promptGallery: z.boolean(),
  assistant: z.boolean(),
  inspector: z.boolean(),
});
export type Features = z.infer<typeof featuresSchema>;

export const defaultFeatures: Features = {
  rowSummary: { enabled: true, mode: 'hover', copy: true, refresh: true, feedback: true, highlights: true, disclaimer: true, cache: true },
  promptSparks: true,
  promptGallery: true,
  assistant: true,
  inspector: true,
};

export const featurePresets: { id: string; label: string; description: string; features: Features }[] = [
  { id: 'all', label: 'Everything', description: 'Row summaries, prompt sparks, gallery, assistant, and inspector.', features: defaultFeatures },
  {
    id: 'summary-only', label: 'Row summaries only', description: 'Just the Summary action on each row.',
    features: { ...defaultFeatures, promptSparks: false, promptGallery: false, assistant: false, inspector: false },
  },
  {
    id: 'assistant-only', label: 'Grid assistant only', description: 'Prompt sparks, gallery, and the assistant, without row summaries.',
    features: { ...defaultFeatures, rowSummary: { ...defaultFeatures.rowSummary, enabled: false }, inspector: false },
  },
];

/** Prompt sparks answer in the assistant panel, so they cannot be on without it. */
export function normalizeFeatures(features: Features): Features {
  return features.assistant ? features : { ...features, promptSparks: false, promptGallery: false };
}

/** Reads saved settings. Anything missing or invalid falls back to the defaults. */
export function parseFeatures(raw: unknown): Features {
  const parsed = featuresSchema.safeParse(raw);
  return parsed.success ? normalizeFeatures(parsed.data) : defaultFeatures;
}
