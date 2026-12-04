import type * as React from 'react';
import type { CodeFile } from '../ui/CodeBlock';
import { Assembled, ConnectDemo, ContextDemo, TranslateDemo } from './demos';
import { BuildStep } from './BuildStep';
import { CompatCheck, HostsStep } from './HostsStep';
import { OverviewStep } from './OverviewStep';
import { installTerminal, providerFile } from './snippets';
import { sources } from './sources';
import { noFeatures } from '../generate';

export type Step = {
  id: string;
  title: string;
  /** One sentence: what you will have when this step is done. */
  goal: string;
  /** Things to do in the live demo. */
  tryIt?: string[];
  /** What you supply for this feature. */
  provide?: string[];
  /** Extra options worth knowing. */
  options?: string[];
  demo?: React.ReactElement;
  files?: CodeFile[];
  /** A fully custom body, for steps that are not demo plus code. */
  body?: (go: (id: string) => void) => React.ReactElement;
};

const file = (name: keyof typeof sources, note: string): CodeFile => ({
  name,
  code: sources[name],
  note,
});

export const steps: Step[] = [
  {
    id: 'start',
    title: 'Start here',
    goal: 'See what the assistant can do, and decide which parts you need.',
    body: (go) => <OverviewStep go={go} />,
  },
  {
    id: 'install',
    title: 'Install and set up',
    goal: 'Add the package to any React app and check that your React version is supported.',
    provide: [
      'React 18.3.1 or newer, and Fluent UI React 9.70 or newer. Both are peer dependencies.',
      'A FluentProvider above the components, which you probably already have.',
    ],
    demo: <CompatCheck />,
    files: [installTerminal, providerFile],
  },
  {
    id: 'context',
    title: 'Describe your grid',
    goal: 'Tell the assistant what your grid is showing: the selection, filters, and sorting. Nothing else.',
    tryIt: [
      'Tick some rows.',
      'Choose a priority in the filter.',
      'Click a column header to sort.',
      'Watch the JSON below update.',
    ],
    provide: [
      'Your grid’s selected row ids, its filters, and its sort order. Any grid can supply these.',
      'A stable name for the grid, so your backend knows which table to read.',
    ],
    options: ['Rows themselves are never sent. At most 20 selected ids are sent, with the full count.'],
    demo: <ContextDemo />,
    files: [file('gridContext.ts', 'the only grid-specific code you write')],
  },
  {
    id: 'row-summary',
    title: 'Row summary',
    goal: 'Add a Summary button to a grid cell. Hovering it opens a short AI overview of that row.',
    tryIt: [
      'Hover Summary on a row, or focus it and press Enter.',
      'Try Copy, Refresh, and the thumbs.',
      'Hover the same row again: the summary is remembered. Refresh asks again.',
    ],
    provide: [
      'A function that returns { summary, highlights } for a row: your backend call (step 8).',
      'A title that names the row, for example “Ticket TCK-1002”.',
    ],
    options: [
      'Prefer a click, for touch screens? Pass trigger="click" to RowSummaryHoverCard.',
      'Prefer a modal? Use RowSummaryDialog, or useRowSummary to build your own surface.',
      'Hide buttons or bullets with actions, showHighlights, and showDisclaimer.',
    ],
    demo: (
      <Assembled
        features={{ ...noFeatures, summary: true }}
      />
    ),
    files: [file('RowSummaryButton.tsx', 'put this component inside any grid cell')],
  },
  {
    id: 'answers',
    title: 'Answers and a question box',
    goal: 'Show the assistant’s answers in one place, and let people type their own question.',
    tryIt: ['Type a question and press Ask.', 'Select some rows first, then ask again.'],
    provide: ['A function that sends a prompt to your backend and returns the answer text (step 8).'],
    options: [
      'The prompt menu and gallery send their questions here too.',
      'Each question is independent. Earlier turns are shown but not sent as history.',
    ],
    demo: <Assembled features={{ ...noFeatures, askBox: true }} />,
    files: [
      file('useAssistant.ts', 'keeps the conversation and calls your backend'),
      file('AskPanel.tsx', 'answers, and an optional question box'),
    ],
  },
  {
    id: 'sparks',
    title: 'Prompt sparks',
    goal: 'Add a toolbar menu of quick questions. Each one is sent with the grid’s current context.',
    tryIt: [
      'Select a row, then open Prompt sparks and choose “Summarize selection”.',
      'Filter to High, then choose “Explain this view”.',
    ],
    provide: [
      'The list of prompts. Edit the array in the file.',
      'The answers panel from the previous step, or your own way to show answers.',
    ],
    options: ['Add prompts without showInSparks and the menu gets a “Prompt Gallery…” item automatically.'],
    demo: <Assembled features={{ ...noFeatures, sparks: true }} />,
    files: [file('GridPromptSparks.tsx', 'the menu, with example prompts')],
  },
  {
    id: 'gallery',
    title: 'Prompt gallery',
    goal: 'Add a searchable gallery of prompts, including ones that ask the user for input first.',
    tryIt: [
      'Open Prompt gallery and search for “audience”.',
      'Choose “Summarize the current view for {Audience}”, then fill in the form.',
    ],
    provide: ['The prompts, with parameters such as {Audience}. Edit the array in the file.'],
    demo: <Assembled features={{ ...noFeatures, gallery: true }} />,
    files: [file('PromptGalleryButton.tsx', 'a button and the gallery, with example prompts')],
  },
  {
    id: 'connect',
    title: 'Connect your AI',
    goal: 'Replace the demo stand-in with your own backend. This is the one file that talks to a service.',
    tryIt: [
      'Hover a row’s Summary, then ask a question.',
      'Read the JSON below: your backend receives and returns exactly this.',
    ],
    provide: [
      'POST /summary: receives { gridId, rowId }, returns { summary, highlights }.',
      'POST /chat: receives the prompt and its context, returns { answer }.',
      'The model call, the AI key, and authorization all live on your server, never in the browser.',
    ],
    options: [
      'Treat context as a claim. Recompute totals from your own data and check who may see those rows.',
      'The playground example in this repository is a complete backend you can read: OpenAI, Azure AI Foundry, GitHub Models, local models, or a custom gateway.',
    ],
    demo: <ConnectDemo />,
    files: [file('ai.ts', 'point API at your backend')],
  },
  {
    id: 'translate',
    title: 'Translate or reword',
    goal: 'Change any text the components show, in any language, without touching their code.',
    tryIt: ['Switch the toggle, then hover a Summary and open the prompt menu and gallery.'],
    provide: ['Only the strings you want to change. Anything you leave out keeps its English default.'],
    options: [
      'Text from errors your own code throws is shown as written, so translate that yourself.',
      'The prompts themselves are yours, so write them in the language you want.',
    ],
    demo: <TranslateDemo />,
    files: [file('labels.ts', 'pass these as the labels prop')],
  },
  {
    id: 'hosts',
    title: 'Run it in your host',
    goal: 'Use it in a plain React app, a Power Apps code app, a PCF component, or Power Pages.',
    body: () => <HostsStep />,
  },
  {
    id: 'build',
    title: 'Build yours',
    goal: 'Tick the features you want and get exactly the files for them, ready to copy.',
    body: () => <BuildStep />,
  },
];
