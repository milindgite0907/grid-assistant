/** @jest-environment node */
import * as React from 'react';
import { renderToString } from 'react-dom/server';
import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { PromptGalleryModal } from '../src/components/PromptGalleryModal/PromptGalleryModal';
import { PromptSparksMenu } from '../src/components/PromptSparksMenu/PromptSparksMenu';
import { RowSummaryDialog } from '../src/components/RowSummaryDialog/RowSummaryDialog';
import { RowSummaryHoverCard } from '../src/components/RowSummaryHoverCard/RowSummaryHoverCard';
import type { PromptDefinition } from '../src/types';

// The Node environment has no window or document, like a server render.
const prompts: PromptDefinition[] = [{ id: 'a', displayPrompt: 'Ask', showInSparks: true }];

function serverRender(children: React.ReactNode): string {
  return renderToString(<FluentProvider theme={webLightTheme}>{children}</FluentProvider>);
}

describe('server rendering', () => {
  it('runs without browser globals', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  it('renders the prompt menu and its translated trigger text', () => {
    expect(serverRender(<PromptSparksMenu prompts={prompts} onSubmit={jest.fn()} />)).toContain(
      'Prompts',
    );
    expect(
      serverRender(<PromptSparksMenu label="Invites" prompts={prompts} onSubmit={jest.fn()} />),
    ).toContain('Invites');
  });

  it('renders the summary trigger and never starts an AI call on the server', () => {
    const loadSummary = jest.fn();
    const html = serverRender(
      <>
        <RowSummaryHoverCard title="Order 1" loadSummary={loadSummary}>
          <button>Summary</button>
        </RowSummaryHoverCard>
        <RowSummaryDialog
          open={false}
          title="Order 1"
          loadSummary={loadSummary}
          onDismiss={jest.fn()}
        />
        <PromptGalleryModal
          open={false}
          prompts={prompts}
          onSubmit={jest.fn()}
          onDismiss={jest.fn()}
        />
      </>,
    );
    expect(html).toContain('Summary');
    expect(loadSummary).not.toHaveBeenCalled();
  });

  it('does not call the AI even when a dialog is rendered open', () => {
    const loadSummary = jest.fn();
    serverRender(
      <RowSummaryDialog open title="Order 1" loadSummary={loadSummary} onDismiss={jest.fn()} />,
    );
    expect(loadSummary).not.toHaveBeenCalled();
  });
});
