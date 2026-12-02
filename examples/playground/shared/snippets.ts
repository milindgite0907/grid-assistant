import type { Features } from './features.ts';

export type ConnectionSettings = {
  provider: 'openai-compatible' | 'json-http' | 'demo';
  baseUrl: string;
  model: string;
  authScheme: 'bearer' | 'api-key' | 'none';
};

/** The backend settings, as a .env file. The key is always a placeholder. */
export function buildEnvSnippet(settings: ConnectionSettings): string {
  if (settings.provider === 'demo') return 'AI_PROVIDER=demo';
  return [
    `AI_PROVIDER=${settings.provider}`,
    `AI_AUTH_SCHEME=${settings.authScheme}`,
    `OPENAI_BASE_URL=${settings.baseUrl || 'https://your-endpoint/v1'}`,
    `OPENAI_MODEL=${settings.model || 'your-model-or-deployment'}`,
    ...(settings.authScheme === 'none' ? [] : ['OPENAI_API_KEY=your-key']),
  ].join('\n');
}

const quote = (text: string): string => `'${text.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;

/** React code for only the features that are switched on. */
export function buildComponentSnippet(features: Features, gridId = 'orders', recordName = 'order'): string {
  const summary = features.rowSummary;
  const sparks = features.promptSparks;
  const cardMode = summary.enabled && summary.mode !== 'dialog';
  const dialogMode = summary.enabled && summary.mode === 'dialog';
  if (!summary.enabled && !sparks && !features.assistant && !features.inspector) {
    return '// Every feature is off. Turn one on in the Features tab to see its code.';
  }

  const imports = [
    ...(sparks ? ['PromptSparksMenu'] : []),
    ...(cardMode ? ['RowSummaryHoverCard'] : []),
    ...(dialogMode ? ['RowSummaryDialog'] : []),
  ];
  const lines: string[] = [];
  if (imports.length) lines.push(`import { ${imports.join(', ')} } from '@fluentui-contrib/react-prompts';`);
  if (summary.enabled && summary.cache) lines.push("import type { RowSummaryCache } from '@fluentui-contrib/react-prompts';");
  if (cardMode) lines.push("import { Button } from '@fluentui/react-components';");

  if (summary.enabled) {
    lines.push(
      '',
      '// Your backend builds the prompt from the row, calls any AI model,',
      '// and returns JSON: { summary: string, highlights: string[] }.',
      'const fetchSummary = (rowId: string, signal: AbortSignal) =>',
      "  fetch('/api/summary', {",
      "    method: 'POST', headers: { 'Content-Type': 'application/json' }, signal,",
      `    body: JSON.stringify({ gridId: ${quote(gridId)}, rowId }),`,
      '  }).then((response) => response.json());',
    );
    if (summary.cache) lines.push('', '// Reopening a summary reuses this instead of calling the AI again.', 'const cache: RowSummaryCache = new Map();');

    const ref = cardMode ? 'row' : 'row!';
    const options = [
      ...(summary.cache ? ['    cache={cache}', `    cacheKey={\`${gridId}:\${${ref}.id}\`}`] : []),
      ...(!summary.copy || !summary.refresh || !summary.feedback
        ? [`    actions={{ copy: ${summary.copy}, refresh: ${summary.refresh}, feedback: ${summary.feedback} }}`] : []),
      ...(!summary.highlights ? ['    showHighlights={false}'] : []),
      ...(!summary.disclaimer ? ['    showDisclaimer={false}'] : []),
      ...(summary.feedback ? [`    onFeedback={(value, summary) => saveFeedback(${ref}.id, value)}`] : []),
    ];
    if (cardMode) {
      lines.push(
        '',
        '// In a grid column: a focusable trigger that opens the summary.',
        'renderCell: (row) => (',
        '  <RowSummaryHoverCard',
        `    title={\`${recordName[0].toUpperCase()}${recordName.slice(1)} \${row.id}\`}`,
        ...(summary.mode === 'click' ? ['    trigger="click"'] : []),
        '    loadSummary={(signal) => fetchSummary(row.id, signal)}',
        ...options,
        '  >',
        '    <Button size="small" appearance="subtle">Summary</Button>',
        '  </RowSummaryHoverCard>',
        ')',
      );
    } else {
      lines.push(
        '',
        '// Render once, outside the grid. Set `row` when the user clicks Summary.',
        '<RowSummaryDialog',
        '  open={!!row}',
        `  title={\`${recordName[0].toUpperCase()}${recordName.slice(1)} \${row?.id}\`}`,
        '  onDismiss={() => setRow(undefined)}',
        '  loadSummary={(signal) => fetchSummary(row!.id, signal)}',
        ...options.map((option) => option.slice(2)),
        '/>',
      );
    }
  }

  if (sparks) {
    lines.push(
      '',
      '// Header action: guided prompts that carry the current grid context.',
      '<PromptSparksMenu',
      '  prompts={prompts}',
      '  getContext={() => ({ gridId, selectedRowIds, filters, sorting })}',
      '  onSubmit={(request) => sendToYourAssistant(request)}',
      '/>',
    );
    if (!features.promptGallery) lines.push('// Gallery off: pass only prompts with showInSparks: true.');
    else lines.push('// Prompts without showInSparks open in the built-in gallery.');
  }
  if (features.assistant) {
    lines.push(
      '',
      '// Assistant panel: your own chat UI. POST the submitted request to your backend:',
      '// { promptId, text, parameters, context } -> { answer }',
    );
  }
  if (features.inspector) {
    lines.push('', '// Context inspector: show exactly what leaves the browser.', '<pre>{JSON.stringify(getContext(), null, 2)}</pre>');
  }
  return lines.join('\n');
}
