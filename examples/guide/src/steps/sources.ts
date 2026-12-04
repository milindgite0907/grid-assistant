import coreContext from '../features/gridContext.ts?raw';
import rowSummary from '../features/RowSummaryButton.tsx?raw';
import sparks from '../features/GridPromptSparks.tsx?raw';
import gallery from '../features/PromptGalleryButton.tsx?raw';
import assistantHook from '../features/useAssistant.ts?raw';
import askPanel from '../features/AskPanel.tsx?raw';
import ai from '../features/ai.ts?raw';
import labels from '../features/labels.ts?raw';
import type { Sources } from '../generate';

// The guide shows the exact files it runs. Vite inlines them as text, so the code on screen cannot drift
// from the code that powers the demo.
export const sources: Sources = {
  'gridContext.ts': coreContext,
  'RowSummaryButton.tsx': rowSummary,
  'GridPromptSparks.tsx': sparks,
  'PromptGalleryButton.tsx': gallery,
  'useAssistant.ts': assistantHook,
  'AskPanel.tsx': askPanel,
  'ai.ts': ai,
  'labels.ts': labels,
};
