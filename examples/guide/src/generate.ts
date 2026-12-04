/** Which parts of the assistant the reader wants. Each one works on its own. */
export type Features = {
  summary: boolean;
  sparks: boolean;
  gallery: boolean;
  /** The free-text question box. Answers from the prompt menu and gallery are shown either way. */
  askBox: boolean;
  translate: boolean;
};

export const sourceNames = [
  'gridContext.ts',
  'RowSummaryButton.tsx',
  'GridPromptSparks.tsx',
  'PromptGalleryButton.tsx',
  'useAssistant.ts',
  'AskPanel.tsx',
  'ai.ts',
  'labels.ts',
] as const;
export type SourceName = (typeof sourceNames)[number];
export type Sources = Record<SourceName, string>;

export type GeneratedFile = { name: string; code: string; note: string };

export const noFeatures: Features = {
  summary: false,
  sparks: false,
  gallery: false,
  askBox: false,
  translate: false,
};

/** True when any feature that sends a prompt is on. They all share one conversation. */
export const usesAssistant = (f: Features): boolean => f.sparks || f.gallery || f.askBox;

/**
 * The files to copy for a selection. The feature files are the exact files the guide's own steps run,
 * so they cannot drift. Only the wiring file, AssistantGrid.tsx, is generated.
 */
export function generateFiles(f: Features, sources: Sources): GeneratedFile[] {
  const assistant = usesAssistant(f);
  if (!f.summary && !assistant) return [];

  const files: GeneratedFile[] = [
    {
      name: 'AssistantGrid.tsx',
      code: wiring(f),
      note: 'wires your choices into a Fluent grid. Adapt it to your own grid',
    },
  ];
  const add = (name: SourceName, note: string) => files.push({ name, code: sources[name], note });
  if (f.summary) add('RowSummaryButton.tsx', 'the Summary button and its card. Put it in a grid cell');
  if (f.sparks) add('GridPromptSparks.tsx', 'the Prompt sparks menu. Edit the prompts');
  if (f.gallery) add('PromptGalleryButton.tsx', 'the prompt gallery, with forms. Edit the prompts');
  if (assistant) {
    add('AskPanel.tsx', f.askBox ? 'answers and the question box' : 'answers panel');
    add('useAssistant.ts', 'keeps the conversation and calls your backend');
    add('gridContext.ts', 'describes your grid: selection, filters, sorting');
  }
  add('ai.ts', 'the only file that talks to your backend. Point it at your API');
  if (f.translate) add('labels.ts', 'translated text. Edit the strings');
  return files;
}

function wiring(f: Features): string {
  const assistant = usesAssistant(f);
  const rowLabels = f.translate && f.summary ? ' labels={rowSummaryLabels}' : '';
  const promptLabelProp = f.translate && (f.sparks || f.gallery) ? ' labels={promptLabels}' : '';

  const imports = [
    "import * as React from 'react';",
    "import {",
    '  DataGrid,',
    '  DataGridBody,',
    '  DataGridCell,',
    '  DataGridHeader,',
    '  DataGridHeaderCell,',
    '  DataGridRow,',
    '  createTableColumn,',
    "} from '@fluentui/react-components';",
    "import type { TableRowId } from '@fluentui/react-components';",
  ];
  const aiNames = [f.summary ? 'fetchSummary' : '', assistant ? 'askAssistant' : ''].filter(Boolean);
  imports.push(`import { ${aiNames.join(', ')} } from './ai';`);
  if (f.summary) imports.push("import { RowSummaryButton } from './RowSummaryButton';");
  if (f.sparks) imports.push("import { GridPromptSparks } from './GridPromptSparks';");
  if (f.gallery) imports.push("import { PromptGalleryButton } from './PromptGalleryButton';");
  if (assistant) {
    imports.push("import { AskPanel } from './AskPanel';");
    imports.push("import { useAssistant } from './useAssistant';");
    imports.push("import type { GridState } from './gridContext';");
  }
  const labelNames = [
    f.translate && f.summary ? 'rowSummaryLabels' : '',
    f.translate && (f.sparks || f.gallery) ? 'promptLabels' : '',
  ].filter(Boolean);
  if (labelNames.length) imports.push(`import { ${labelNames.join(', ')} } from './labels';`);

  const body: string[] = [
    '',
    '// Replace this with the shape of your own rows.',
    'type Row = { id: string; name: string };',
    '',
    "// A stable name for this grid, so your backend knows which table to read.",
    "const GRID_ID = 'my-grid';",
    '',
    'export function AssistantGrid({ rows }: { rows: Row[] }) {',
    '  const [selected, setSelected] = React.useState<Set<TableRowId>>(new Set());',
  ];
  if (assistant) {
    body.push(
      '',
      '  // Fill this from YOUR grid. Filters and sorting are optional, but they make answers better.',
      '  const grid: GridState = {',
      '    gridId: GRID_ID,',
      '    selectedRowIds: Array.from(selected).map(String),',
      '    filters: {},',
      '    sorting: [],',
      '  };',
      '  const { turns, busy, send } = useAssistant(askAssistant);',
    );
  }
  body.push(
    '',
    '  const columns = React.useMemo(',
    '    () => [',
    '      createTableColumn<Row>({',
    "        columnId: 'name',",
    "        renderHeaderCell: () => 'Name',",
    '        renderCell: (row) => row.name,',
    '      }),',
  );
  if (f.summary) {
    body.push(
      '      createTableColumn<Row>({',
      "        columnId: 'summary',",
      "        renderHeaderCell: () => 'Summary',",
      '        renderCell: (row) => (',
      '          <RowSummaryButton',
      '            title={`Row ${row.id}`}',
      '            loadSummary={(signal) => fetchSummary(GRID_ID, row.id, signal)}',
      ...(rowLabels ? [`           ${rowLabels}`] : []),
      '          />',
      '        ),',
      '      }),',
    );
  }
  body.push('    ],', '    [],', '  );', '', '  return (', '    <>');
  if (f.sparks || f.gallery) {
    body.push('      <div style={{ display: \'flex\', gap: 8, marginBottom: 8 }}>');
    if (f.sparks) {
      body.push(
        `        <GridPromptSparks grid={grid} onAsk={send} disabled={busy}${promptLabelProp} />`,
      );
    }
    if (f.gallery) {
      body.push(
        `        <PromptGalleryButton grid={grid} onAsk={send} disabled={busy}${promptLabelProp} />`,
      );
    }
    body.push('      </div>');
  }
  body.push(
    '      <DataGrid',
    '        items={rows}',
    '        columns={columns}',
    '        getRowId={(row: Row) => row.id}',
    '        selectionMode="multiselect"',
    '        selectedItems={selected}',
    '        onSelectionChange={(_, data) => setSelected(new Set(data.selectedItems))}',
    '      >',
    '        <DataGridHeader>',
    '          <DataGridRow selectionCell={{ checkboxIndicator: { \'aria-label\': \'Select all rows\' } }}>',
    '            {({ renderHeaderCell }) => <DataGridHeaderCell>{renderHeaderCell()}</DataGridHeaderCell>}',
    '          </DataGridRow>',
    '        </DataGridHeader>',
    '        <DataGridBody<Row>>',
    '          {({ item, rowId }) => (',
    '            <DataGridRow<Row>',
    '              key={rowId}',
    '              selectionCell={{ checkboxIndicator: { \'aria-label\': `Select ${item.id}` } }}',
    '            >',
    '              {({ renderCell }) => <DataGridCell>{renderCell(item)}</DataGridCell>}',
    '            </DataGridRow>',
    '          )}',
    '        </DataGridBody>',
    '      </DataGrid>',
  );
  if (assistant) {
    body.push(
      `      <AskPanel grid={grid} turns={turns} busy={busy} send={send}${f.askBox ? '' : ' showQuestionBox={false}'} />`,
    );
  }
  body.push('    </>', '  );', '}', '');
  return [...imports, ...body].join('\n');
}
