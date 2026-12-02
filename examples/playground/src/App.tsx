import * as React from 'react';
import {
  Badge, Button, Field, FluentProvider, Input, Select, Spinner, Textarea,
  createTableColumn, webLightTheme,
} from '@fluentui/react-components';
import type { TableColumnDefinition, TableRowId } from '@fluentui/react-components';
import {
  DataGrid, DataGridBody, DataGridCell, DataGridHeader, DataGridHeaderCell, DataGridRow,
} from '@fluentui-contrib/react-data-grid-react-window';
import type { DataGridProps, RowRenderer } from '@fluentui-contrib/react-data-grid-react-window';
import { PromptSparksMenu, RowSummaryDialog, RowSummaryHoverCard } from '@fluentui-contrib/react-prompts';
import { SettingsRegular, SparkleRegular } from '@fluentui/react-icons';
import type { PromptContext, PromptSubmission, RowSummaryCache } from '@fluentui-contrib/react-prompts';
import { z } from 'zod';
import {
  chatRequestSchema, chatResponseSchema, datasetListSchema, datasetResponseSchema,
  healthSchema, rowSummaryResponseSchema,
} from '../shared/contracts';
import type { ChatRequest, ChatResponse, DatasetMeta, DatasetResponse, GridColumn, GridFilters, GridRow, Health } from '../shared/contracts';
import { defaultFeatures, parseFeatures } from '../shared/features';
import type { Features } from '../shared/features';
import { filterRows, isNumeric } from '../shared/grid';
import { api, postJson } from './api';
import { SetupDrawer } from './setup/SetupDrawer';
import type { SetupTab } from './setup/SetupDrawer';
import { Walkthrough } from './setup/Walkthrough';
import type { TourStep } from './setup/Walkthrough';
import './App.css';

const PANEL_KEY = 'grid-assistant:assistant-open';
const FEATURES_KEY = 'grid-assistant:features';
const readFeatures = (): Features => {
  try {
    const raw = window.localStorage.getItem(FEATURES_KEY);
    return raw ? parseFeatures(JSON.parse(raw)) : defaultFeatures;
  } catch { return defaultFeatures; }
};
const writeFeatures = (features: Features): void => {
  try { window.localStorage.setItem(FEATURES_KEY, JSON.stringify(features)); } catch { /* The preference is optional. */ }
};
const readPanelPreference = (): boolean => {
  try { return window.localStorage.getItem(PANEL_KEY) === 'true'; } catch { return false; }
};
const writePanelPreference = (open: boolean): void => {
  try { window.localStorage.setItem(PANEL_KEY, String(open)); } catch { /* The preference is optional. */ }
};

const toneColor = { danger: 'danger', warning: 'warning', success: 'success', informative: 'informative' } as const;
const capitalize = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

function formatValue(column: GridColumn, value: string | number | null): React.ReactNode {
  if (value === null || value === undefined) return '—';
  if (typeof value === 'number') {
    return column.type === 'currency'
      ? new Intl.NumberFormat('en-US', { style: 'currency', currency: column.unit ?? 'USD', maximumFractionDigits: 0 }).format(value)
      : value.toLocaleString('en-US');
  }
  const tone = column.tones?.[value];
  if (column.type === 'choice' && tone) return <Badge appearance="tint" color={toneColor[tone]}>{value}</Badge>;
  return column.id === 'id' ? <span className="record-id">{value}</span> : value;
}

// Nulls (for example, no SLA clock on a resolved ticket) sort after real values.
function compareFor(column: GridColumn): (a: GridRow, b: GridRow) => number {
  if (isNumeric(column.type)) {
    const read = (row: GridRow) => typeof row[column.id] === 'number' ? row[column.id] as number : Number.POSITIVE_INFINITY;
    return (a, b) => read(a) === read(b) ? 0 : read(a) < read(b) ? -1 : 1;
  }
  return (a, b) => String(a[column.id] ?? '').localeCompare(String(b[column.id] ?? ''));
}

// A compare function without parameters keeps this action column unsortable.
const summaryColumn = (render: (row: GridRow) => React.ReactNode): TableColumnDefinition<GridRow> => createTableColumn<GridRow>({
  columnId: 'summary', compare: () => 0,
  renderHeaderCell: () => <span className="visually-hidden">Summary</span>,
  renderCell: render,
});

const renderRowWith = (cellStyle: (columnId: string) => React.CSSProperties): RowRenderer<GridRow> => ({ item, rowId }, style) => (
  <DataGridRow<GridRow>
    key={rowId} style={style}
    selectionCell={{ checkboxIndicator: { 'aria-label': `Select ${String(item.id)}` } }}
  >
    {({ columnId, renderCell }) => <DataGridCell style={cellStyle(String(columnId))}>{renderCell(item)}</DataGridCell>}
  </DataGridRow>
);

// The title column absorbs spare width; every other column keeps a fixed width.
function columnWidth(meta: DatasetMeta, columnId: string): number {
  const column = meta.columns.find((entry) => entry.id === columnId);
  if (!column) return 110;
  if (column.id === 'id') return 90;
  if (column.id === meta.titleColumn) return 260;
  return column.type === 'choice' ? 130 : column.type === 'text' ? 130 : 110;
}

// Empty values remove the key so the sent filters only contain active ones.
function withFilter(filters: GridFilters, key: string, value: string): GridFilters {
  const next = { ...filters };
  if (value) next[key] = value; else delete next[key];
  return next;
}

type Turn = {
  id: number;
  request: ChatRequest;
  response?: ChatResponse;
  error?: string;
};

type SortState = NonNullable<DataGridProps['sortState']>;

function Playground(): React.ReactElement {
  const [datasetList, setDatasetList] = React.useState<z.infer<typeof datasetListSchema>>([]);
  const [datasetId, setDatasetId] = React.useState('');
  const [data, setData] = React.useState<DatasetResponse>();
  const [health, setHealth] = React.useState<Health>();
  const [loadError, setLoadError] = React.useState('');
  const [loading, setLoading] = React.useState(true);
  const [reload, setReload] = React.useState(0);
  const [filters, setFilters] = React.useState<GridFilters>({});
  const [selectedItems, setSelectedItems] = React.useState<Set<TableRowId>>(new Set());
  const [sortState, setSortState] = React.useState<SortState>({ sortColumn: undefined, sortDirection: 'ascending' });
  const [assistantOpen, setAssistantOpen] = React.useState(readPanelPreference);
  const [question, setQuestion] = React.useState('');
  const [turns, setTurns] = React.useState<Turn[]>([]);
  const [busy, setBusy] = React.useState(false);
  const [summaryRow, setSummaryRow] = React.useState<GridRow>();
  const [features, setFeaturesState] = React.useState<Features>(readFeatures);
  const [setupOpen, setSetupOpen] = React.useState(false);
  const [setupTab, setSetupTab] = React.useState<SetupTab>('connection');
  const [tour, setTour] = React.useState<Record<string, boolean>>({});
  const markDone = React.useCallback((id: string) => setTour((current) => current[id] ? current : { ...current, [id]: true }), []);
  const setFeatures = (next: Features): void => {
    writeFeatures(next);
    setFeaturesState(next);
    markDone('features');
    if (!next.rowSummary.enabled) setSummaryRow(undefined);
  };
  const summaryCache = React.useRef<RowSummaryCache>(new Map()).current;
  const [submissionError, setSubmissionError] = React.useState('');
  const submitting = React.useRef(false);
  const sequence = React.useRef(0);
  const controller = React.useRef<AbortController>();

  const meta = data?.meta;
  const rows = React.useMemo(() => data?.rows ?? [], [data]);
  const fetchSummary = React.useCallback((rowId: GridRow['id'], signal: AbortSignal) =>
    api('/api/summary', rowSummaryResponseSchema, postJson({ gridId: meta?.id, rowId }, signal)), [meta?.id]);
  const rowTitle = React.useCallback((row: GridRow): string => meta
    ? `${capitalize(meta.recordName)} ${String(row.id)} · ${String(row[meta.titleColumn] ?? '')}` : 'Summary', [meta]);
  const summary = features.rowSummary;
  const summaryOptions = React.useMemo(() => ({
    actions: { copy: summary.copy, refresh: summary.refresh, feedback: summary.feedback },
    showHighlights: summary.highlights,
    showDisclaimer: summary.disclaimer,
    cache: summary.cache ? summaryCache : undefined,
  }), [summary.copy, summary.refresh, summary.feedback, summary.highlights, summary.disclaimer, summary.cache, summaryCache]);
  const columns = React.useMemo(() => meta ? [
    ...meta.columns.map((column) => createTableColumn<GridRow>({
      columnId: column.id, compare: compareFor(column),
      renderHeaderCell: () => column.label, renderCell: (row) => formatValue(column, row[column.id]),
    })),
    ...(summary.enabled ? [summaryColumn((row) => {
      // Keep the row from toggling selection when the summary button is used.
      const button = (
        <Button size="small" appearance="subtle" icon={<SparkleRegular />} aria-label={`Summary for ${String(row.id)}`}
          onClick={(event) => { event.stopPropagation(); if (summary.mode === 'dialog') setSummaryRow(row); }}
          onKeyDown={(event) => event.stopPropagation()}>Summary</Button>
      );
      return summary.mode === 'dialog' ? button : (
        <RowSummaryHoverCard title={rowTitle(row)} trigger={summary.mode} {...summaryOptions}
          cacheKey={`${meta.id}:${String(row.id)}`}
          loadSummary={(signal) => { markDone('summary'); return fetchSummary(row.id, signal); }}>
          {button}
        </RowSummaryHoverCard>
      );
    })] : []),
  ] : [], [meta, summary, summaryOptions, fetchSummary, rowTitle, markDone]);
  const cellStyle = React.useCallback((columnId: string): React.CSSProperties => {
    if (!meta) return {};
    const width = columnWidth(meta, columnId);
    return columnId === meta.titleColumn
      ? { flex: `1 1 ${width}px`, minWidth: width }
      : { flex: `0 0 ${width}px`, minWidth: width };
  }, [meta]);
  const renderRow = React.useMemo(() => renderRowWith(cellStyle), [cellStyle]);
  const gridMinWidth = meta ? 48 + [...meta.columns.map((column) => column.id), ...(summary.enabled ? ['summary'] : [])]
    .reduce((total, columnId) => total + columnWidth(meta, columnId), 0) : 0;

  React.useEffect(() => {
    const abort = new AbortController();
    setLoading(true);
    setLoadError('');
    summaryCache.clear();
    void (async () => {
      const [list, status] = await Promise.all([
        api('/api/datasets', datasetListSchema, { signal: abort.signal }),
        api('/api/health', healthSchema, { signal: abort.signal }),
      ]);
      const id = datasetId || list[0]?.id;
      if (!id) throw new Error('The backend did not offer any datasets.');
      const loaded = await api(`/api/datasets/${encodeURIComponent(id)}`, datasetResponseSchema, { signal: abort.signal });
      if (abort.signal.aborted) return;
      setDatasetList(list);
      setData(loaded);
      setSortState({ sortColumn: loaded.meta.defaultSort.columnId, sortDirection: loaded.meta.defaultSort.direction });
      setHealth(status);
    })().catch((error: unknown) => {
      if (!abort.signal.aborted) setLoadError(error instanceof Error ? error.message : 'Unable to load the playground.');
    }).finally(() => {
      if (!abort.signal.aborted) setLoading(false);
    });
    return () => abort.abort();
  }, [reload, datasetId, summaryCache]);

  React.useEffect(() => () => controller.current?.abort(), []);

  const switchDataset = (id: string): void => {
    controller.current?.abort();
    setData(undefined);
    setFilters({});
    setSelectedItems(new Set());
    setTurns([]);
    setQuestion('');
    setSubmissionError('');
    setSummaryRow(undefined);
    setDatasetId(id);
  };

  const toggleAssistant = (): void => {
    writePanelPreference(!assistantOpen);
    setAssistantOpen(!assistantOpen);
  };

  const refreshHealth = (): void => {
    void api('/api/health', healthSchema).then(setHealth).catch(() => { /* The notice keeps its last known state. */ });
  };
  const openSetup = (tab: SetupTab): void => {
    setSetupTab(tab);
    setSetupOpen(true);
    if (tab === 'code' || tab === 'json') markDone('code');
  };

  const visibleRows = React.useMemo(() => meta ? filterRows(meta, rows, filters) : [], [meta, rows, filters]);
  const attentionInView = meta
    ? visibleRows.filter((row) => row[meta.attention.columnId] === meta.attention.value).length : 0;
  const getContext = (): PromptContext => ({
    gridId: meta?.id ?? '',
    selectedRowIds: Array.from(selectedItems).slice(0, 20).map(String),
    selectedRowCount: selectedItems.size,
    selectedRowIdsTruncated: selectedItems.size > 20,
    filters: { ...filters },
    sorting: sortState.sortColumn === undefined ? [] : [{
      columnId: String(sortState.sortColumn), direction: sortState.sortDirection,
    }],
    summaries: {
      filteredCount: visibleRows.length, selectedCount: selectedItems.size, attentionInView,
      ...(meta ? { attentionRule: `${meta.attention.columnId} = ${meta.attention.value}` } : {}),
    },
  });

  const submit = async (submission: PromptSubmission): Promise<void> => {
    if (submitting.current) throw new Error('An assistant request is already in progress.');
    submitting.current = true;
    setBusy(true);
    setSubmissionError('');
    setAssistantOpen(true);
    const id = ++sequence.current;
    try {
      const request = chatRequestSchema.parse(submission);
      markDone(request.promptId === 'custom' ? 'ask' : 'prompt');
      setTurns((current) => [...current, { id, request }]);
      controller.current = new AbortController();
      const response = await api('/api/chat', chatResponseSchema, postJson(request, controller.current.signal));
      setTurns((current) => current.map((turn) => turn.id === id ? { ...turn, response } : turn));
    } catch (error) {
      const message = error instanceof z.ZodError
        ? 'The prompt context is invalid. Reload the page and retry.'
        : error instanceof Error ? error.message : 'The assistant request failed.';
      setSubmissionError(message);
      setTurns((current) => current.map((turn) => turn.id === id ? { ...turn, error: message } : turn));
      throw new Error(message);
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  };

  const latest = turns[turns.length - 1];
  const filterColumns = meta?.columns.filter((column) => column.type === 'choice' && column.filterable) ?? [];
  const ready = !loading && !loadError && !!meta;
  const plural = meta?.recordPlural ?? 'rows';
  const showAssistant = features.assistant && assistantOpen;
  const tourSteps: TourStep[] = [
    {
      id: 'connect', title: 'Connect a model', done: !!health?.configured,
      description: 'Enter your OpenAI, Foundry, local, or gateway connection, or use the offline demo. No code changes.',
      action: { label: 'Open setup', run: () => openSetup('connection') },
    },
    {
      id: 'summary', title: 'Summarize a row', done: !!tour.summary, unavailable: !summary.enabled,
      description: summary.mode === 'hover'
        ? 'Rest the pointer on a row’s Summary button. Try Copy, Refresh, and the thumbs.'
        : 'Use a row’s Summary button. Try Copy, Refresh, and the thumbs.',
    },
    {
      id: 'prompt', title: 'Run a prompt spark', done: !!tour.prompt, unavailable: !features.promptSparks,
      description: 'Select a few rows, apply a filter, then pick a prompt from Prompt sparks. It carries that context.',
    },
    {
      id: 'ask', title: 'Ask your grid a question', done: !!tour.ask, unavailable: !features.assistant,
      description: 'Open the Assistant and ask something free-form. Each question gets fresh, verified context.',
      action: { label: 'Open assistant', run: () => { writePanelPreference(true); setAssistantOpen(true); } },
    },
    {
      id: 'inspector', title: 'Inspect what is sent', done: !!tour.inspector, unavailable: !features.inspector,
      description: 'Expand the inspector under the grid to see the IDs, filters, and verified totals that leave the browser.',
    },
    {
      id: 'features', title: 'Turn features on or off', done: !!tour.features,
      description: 'Use only what you need: switch capabilities and options and watch the grid change.',
      action: { label: 'Open features', run: () => openSetup('features') },
    },
    {
      id: 'code', title: 'Copy the code and inspect the JSON', done: !!tour.code,
      description: 'See the exact React code for your choices, and the JSON prompt and response behind a summary.',
      action: { label: 'Open code', run: () => openSetup('code') },
    },
  ];
  return (
    <div className="lab-shell">
      <header className="masthead">
        <div className="brand-mark" aria-hidden="true">P</div>
        <div><p className="eyebrow">FLUENT UI CONTRIB / LOCAL PLAYGROUND</p><h1>Grid Prompt Lab</h1></div>
        <div className="masthead-actions">
          {datasetList.length > 1 && (
            <Select aria-label="Dataset" value={meta?.id ?? datasetId} disabled={loading}
              onChange={(event) => switchDataset(event.target.value)}>
              {datasetList.map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}
            </Select>
          )}
          {features.assistant && (
            <Button appearance={assistantOpen ? 'primary' : 'outline'} icon={<SparkleRegular />}
              aria-pressed={assistantOpen} onClick={toggleAssistant}>Assistant</Button>
          )}
          <Button appearance="outline" icon={<SettingsRegular />} onClick={() => openSetup(health?.configured ? 'features' : 'connection')}>Setup</Button>
          <Badge appearance="tint" color={health?.configured ? 'success' : 'warning'}>
            {health?.configured ? 'Provider configured' : 'Provider setup needed'}
          </Badge>
        </div>
      </header>
      <p className="intro">Add context-aware assistance to any grid: summaries, guided prompts, and questions that know your current view.</p>

      {loading && <Spinner label="Loading grid and prompt library" />}
      {loadError && <div role="alert" className="notice error">{loadError} <Button onClick={() => setReload((value) => value + 1)}>Retry</Button></div>}
      {!loading && !loadError && health && (
        <div className={`notice ${health.configured ? 'connected' : ''}`}>
          <strong>{health.configured ? `Connected to ${health.providerHost} / ${health.model}` : 'Your grid is ready. Connect an AI provider to get answers.'}</strong>
          <span>{health.provider === 'demo'
            ? 'Demo mode: answers come from a local rule-based responder, not an AI model. Open Setup to connect a real one.'
            : health.configured
              ? 'Requests use your configured endpoint. Each question is independent.'
              : 'Open Setup to enter your connection, or set it in the backend .env file.'}</span>
          <div className="notice-actions">
            <Button size="small" appearance="primary" onClick={() => openSetup('connection')}>{health.configured ? 'Change connection' : 'Connect a model'}</Button>
            <Button size="small" onClick={refreshHealth}>Refresh connection</Button>
          </div>
        </div>
      )}
      {!loading && !loadError && <Walkthrough steps={tourSteps} />}

      {ready && (
        <main className={`workspace${showAssistant ? ' with-assistant' : ''}`}>
          <section className="grid-workspace" aria-labelledby="grid-title">
            <div className="metrics">
              <div className="metric"><span>{capitalize(plural)} in view</span><strong>{visibleRows.length}<small> / {rows.length}</small></strong></div>
              <div className="metric"><span>{meta.attention.label} in view</span><strong>{attentionInView}</strong></div>
              <div className="metric accent"><span>Selected {plural}</span><strong>{selectedItems.size}</strong></div>
            </div>
            <div className="panel grid-panel">
              <div className="panel-heading">
                <div><p className="eyebrow">WORKING DATASET</p><h2 id="grid-title">{meta.name}</h2></div>
                {features.promptSparks && (
                  <PromptSparksMenu prompts={features.promptGallery ? data.prompts : data.prompts.filter((prompt) => prompt.showInSparks)}
                    getContext={getContext} onSubmit={submit} disabled={busy} label="Prompt sparks" />
                )}
              </div>
              <div className="filter-bar">
                <Field label="Search">
                  <Input value={filters.search ?? ''} placeholder={`Find ${plural}`}
                    onChange={(_, change) => setFilters((current) => withFilter(current, 'search', change.value))} />
                </Field>
                {filterColumns.map((column) => (
                  <Field label={column.label} key={column.id}>
                    <Select value={filters[column.id] ?? ''}
                      onChange={(event) => setFilters((current) => withFilter(current, column.id, event.target.value))}>
                      <option value="">All</option>
                      {Array.from(new Set(rows.map((row) => row[column.id]).filter((value): value is string => typeof value === 'string')))
                        .map((value) => <option key={value}>{value}</option>)}
                    </Select>
                  </Field>
                ))}
                <Button appearance="subtle" onClick={() => setFilters({})}>Reset filters</Button>
              </div>
              <div className="grid-scroll">
                <DataGrid aria-label={meta.name} items={visibleRows} columns={columns}
                  getRowId={(row: GridRow) => String(row.id)} selectionMode="multiselect"
                  selectedItems={selectedItems} onSelectionChange={(_, change) => setSelectedItems(new Set(change.selectedItems))}
                  sortable sortState={sortState} onSortChange={(_, next) => setSortState(next)}
                  style={{ minWidth: gridMinWidth }}>
                  <DataGridHeader>
                    <DataGridRow selectionCell={{ checkboxIndicator: { 'aria-label': `Select all visible ${plural}` } }}>
                      {({ columnId, renderHeaderCell }) => <DataGridHeaderCell style={cellStyle(String(columnId))}>{renderHeaderCell()}</DataGridHeaderCell>}
                    </DataGridRow>
                  </DataGridHeader>
                  <DataGridBody<GridRow> itemSize={52} height={364}>{renderRow}</DataGridBody>
                </DataGrid>
                {!visibleRows.length && <p className="empty-grid">No {plural} match these filters.</p>}
              </div>
              <div className="grid-footer">
                <span>{selectedItems.size} selected across all filters</span>
                <Button size="small" appearance="subtle" disabled={!selectedItems.size} onClick={() => setSelectedItems(new Set())}>Clear selection</Button>
              </div>
            </div>
            {features.inspector && (
              <details className="panel inspector" onToggle={(event) => { if (event.currentTarget.open) markDone('inspector'); }}>
              <summary>Context inspector <span>IDs + summaries, never raw rows</span></summary>
              <p>Current browser context. The backend recomputes aggregates from its own dataset. Only the first 20 selected IDs are sent.</p>
              <pre data-testid="current-context">{JSON.stringify(getContext(), null, 2)}</pre>
              {latest && <>
                <h3>Last submitted request</h3>
                <pre data-testid="last-request">{JSON.stringify(latest.request, null, 2)}</pre>
                {latest.response && <><h3>Verified context sent to the provider</h3><pre>{JSON.stringify(latest.response.context, null, 2)}</pre></>}
              </>}
              </details>
            )}
            <p className="footnote">{rows.length} fictional {plural} · Actual Fluent UI Contrib components · Backend-owned provider credentials</p>
          </section>

          {showAssistant && (
            <aside className="panel assistant-panel" aria-labelledby="assistant-title">
              <div className="panel-heading">
                <div><p className="eyebrow">CONTEXT-AWARE WORKSPACE</p><h2 id="assistant-title">Ask your grid</h2></div>
                <Button appearance="subtle" size="small" onClick={toggleAssistant}>Hide</Button>
              </div>
              <div className="context-strip"><span className="context-dot" />{meta.name} context attached <span>{selectedItems.size} selected</span></div>
              <div className="conversation" aria-live="polite" aria-busy={busy}>
                {!turns.length && <div className="assistant-empty">
                  <span className="empty-sparkle" aria-hidden="true">✦</span>
                  <h3>Start with a little context</h3>
                  <p>Select {plural} or adjust a filter, then choose a prompt spark or ask a question below.</p>
                  <div className="suggestions">
                    {[`Summarize the current ${meta.recordName} view.`, 'What needs attention in this view?'].map((text) =>
                      <Button key={text} appearance="outline" onClick={() => setQuestion(text)}>{text}</Button>)}
                  </div>
                </div>}
                {turns.map((turn) => <article className="turn" key={turn.id}>
                  <div className="question"><span>YOU</span><p>{turn.request.text}</p>
                    {Object.keys(turn.request.parameters).length > 0 && <p className="parameters">{Object.entries(turn.request.parameters).map(([name, value]) => `${name}: ${value}`).join(' · ')}</p>}
                    <small>{turn.request.context.selectedRowCount ?? 0} selected · context captured at send time</small>
                  </div>
                  {turn.response && <div className="answer"><span>ASSISTANT · {turn.response.model}</span><p>{turn.response.answer}</p>
                    {turn.response.warning && <p className="warning">{turn.response.warning}</p>}
                  </div>}
                  {turn.error && <div className="answer error"><span>REQUEST FAILED</span><p>{turn.error}</p></div>}
                  {!turn.error && !turn.response && <Spinner size="small" label="Waiting for your AI provider" />}
                </article>)}
              </div>
              <form className="composer" onSubmit={(event) => {
                event.preventDefault();
                void submit({ promptId: 'custom', text: question.trim(), parameters: {}, context: getContext() })
                  .then(() => setQuestion('')).catch(() => { /* The submission error is displayed below and in the conversation. */ });
              }}>
                <Field label="Your question">
                  <Textarea value={question} disabled={busy} onChange={(_, value) => setQuestion(value.value)} resize="vertical"
                    placeholder={`What can you tell me about these ${plural}?`} maxLength={4000} />
                </Field>
                {submissionError && <p role="alert" className="composer-error">{submissionError}</p>}
                <div className="composer-footer"><span>New context with every question</span>
                  <Button type="submit" appearance="primary" disabled={!question.trim() || busy}>{busy ? 'Asking…' : 'Ask assistant'}</Button>
                </div>
                <p className="privacy-note">Sends the question, selected IDs, filters, sorting, and server-verified aggregates to your configured provider. No conversation history or raw rows.</p>
              </form>
            </aside>
          )}
        </main>
      )}
      <RowSummaryDialog
        open={!!summaryRow && !!meta && summary.enabled && summary.mode === 'dialog'}
        title={summaryRow ? rowTitle(summaryRow) : 'Summary'}
        onDismiss={() => setSummaryRow(undefined)}
        {...summaryOptions}
        cacheKey={summaryRow && meta ? `${meta.id}:${String(summaryRow.id)}` : undefined}
        loadSummary={(signal) => { markDone('summary'); return fetchSummary(summaryRow?.id ?? '', signal); }}
      />
      <SetupDrawer
        open={setupOpen} tab={setupTab} onClose={() => setSetupOpen(false)}
        onTabChange={(tab) => { setSetupTab(tab); if (tab === 'code' || tab === 'json') markDone('code'); }}
        health={health} onConnectionChanged={refreshHealth}
        features={features} onFeaturesChange={setFeatures}
        meta={meta} rows={visibleRows} fetchSummary={(rowId, signal) => fetchSummary(rowId, signal)}
      />
    </div>
  );
}

export default function App(): React.ReactElement {
  return <FluentProvider theme={webLightTheme}><Playground /></FluentProvider>;
}
