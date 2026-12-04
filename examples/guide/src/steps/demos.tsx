import * as React from 'react';
import { Switch } from '@fluentui/react-components';
import { AskPanel } from '../features/AskPanel';
import { GridPromptSparks } from '../features/GridPromptSparks';
import { PromptGalleryButton } from '../features/PromptGalleryButton';
import { RowSummaryButton } from '../features/RowSummaryButton';
import { promptLabels, rowSummaryLabels } from '../features/labels';
import { toPromptContext } from '../features/gridContext';
import { useAssistant } from '../features/useAssistant';
import { usesAssistant } from '../generate';
import type { Features } from '../generate';
import { SampleGrid, useSampleGrid } from '../sample/SampleGrid';
import { stubAsk, stubFetchSummary } from '../sample/stubAi';
import { useTraffic } from '../sample/traffic';
import type { Ticket } from '../sample/data';

/**
 * The chosen features, running on the sample grid. It is wired the same way as the generated
 * AssistantGrid.tsx, so what you see here is what the copied code does.
 */
export function Assembled({ features }: { features: Features }) {
  const state = useSampleGrid();
  const assistant = usesAssistant(features);
  const { turns, busy, send } = useAssistant(stubAsk);
  const translate = features.translate;

  const renderAction = React.useCallback(
    (ticket: Ticket) => (
      <RowSummaryButton
        title={`Ticket ${ticket.id}`}
        loadSummary={(signal) => stubFetchSummary(state.grid.gridId, ticket.id, signal)}
        labels={translate ? rowSummaryLabels : undefined}
      />
    ),
    [state.grid.gridId, translate],
  );

  const toolbar =
    features.sparks || features.gallery ? (
      <>
        {features.sparks && (
          <GridPromptSparks
            grid={state.grid}
            onAsk={send}
            disabled={busy}
            labels={translate ? promptLabels : undefined}
          />
        )}
        {features.gallery && (
          <PromptGalleryButton
            grid={state.grid}
            onAsk={send}
            disabled={busy}
            labels={translate ? promptLabels : undefined}
          />
        )}
      </>
    ) : undefined;

  return (
    <>
      <SampleGrid
        state={state}
        renderAction={features.summary ? renderAction : undefined}
        toolbar={toolbar}
      />
      {assistant && (
        <AskPanel
          grid={state.grid}
          turns={turns}
          busy={busy}
          send={send}
          showQuestionBox={features.askBox}
        />
      )}
    </>
  );
}

export function ContextDemo() {
  const state = useSampleGrid();
  return (
    <>
      <SampleGrid state={state} />
      <p className="demo-caption">
        This is <code>toPromptContext(grid)</code>, live. It is what travels with every prompt.
      </p>
      <pre className="json" aria-label="Current grid context" data-testid="context-json">
        {JSON.stringify(toPromptContext(state.grid), null, 2)}
      </pre>
    </>
  );
}

export function TranslateDemo() {
  const [french, setFrench] = React.useState(true);
  return (
    <>
      <Switch
        checked={french}
        onChange={(_, data) => setFrench(data.checked)}
        label={french ? 'Français' : 'English (the default)'}
      />
      <Assembled
        key={String(french)}
        features={{ summary: true, sparks: true, gallery: true, askBox: false, translate: french }}
      />
    </>
  );
}

function short(value: unknown): string {
  return JSON.stringify(value, null, 2);
}

/** Shows the real JSON the stub backend received and returned, so you can build the real one. */
export function TrafficViewer() {
  const traffic = useTraffic();
  const lastSummary = [...traffic].reverse().find((entry) => entry.kind === 'summary');
  const lastChat = [...traffic].reverse().find((entry) => entry.kind === 'chat');
  const block = (title: string, entry: typeof lastSummary) => (
    <div className="traffic">
      <h4>{title}</h4>
      {entry ? (
        <>
          <p>Browser sends:</p>
          <pre className="json" data-testid={`traffic-${entry.kind}-request`}>
            {short(entry.request)}
          </pre>
          <p>Your backend answers:</p>
          <pre className="json" data-testid={`traffic-${entry.kind}-response`}>
            {short(entry.response)}
          </pre>
        </>
      ) : (
        <p className="demo-caption">Nothing yet. Try it in the grid above.</p>
      )}
    </div>
  );
  return (
    <div className="traffic-grid">
      {block('Summary request', lastSummary)}
      {block('Question request', lastChat)}
    </div>
  );
}

export function ConnectDemo() {
  return (
    <>
      <Assembled
        features={{ summary: true, sparks: true, gallery: false, askBox: true, translate: false }}
      />
      <TrafficViewer />
    </>
  );
}
