# @fluentui-contrib/react-prompts

[![CI](https://github.com/milindgite0907/grid-assistant/actions/workflows/ci.yml/badge.svg)](https://github.com/milindgite0907/grid-assistant/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](../../LICENSE)
![Status: early, not published to npm](https://img.shields.io/badge/status-early%20%C2%B7%20not%20on%20npm-orange)

Row summaries and context-aware prompts for **Fluent UI v9 data grids**. Add a
**Summary** button that opens an AI-written overview of a row, and a **Prompt
sparks** menu that sends your grid's selection, filters, and sorting to your own
assistant. The components are provider-neutral: they never call an AI service or
read your data. **You own the AI call.**

![Hovering Summary on a ticket row opens a card with a short overview, highlights, and Copy, Refresh, and feedback buttons](../../docs/quickstart.png)

**Try it:**
[Step-by-step guide](https://milindgite0907.github.io/grid-assistant/) ·
[Quickstart](https://milindgite0907.github.io/grid-assistant/quickstart/) ·
[Component docs (Storybook)](https://milindgite0907.github.io/grid-assistant/storybook/) ·
[Quickstart source (one file)](../../examples/quickstart/src/App.tsx) ·
[Full reference app](../../examples/playground/README.md)

## What you get

| Component | What it does |
|---|---|
| `RowSummaryHoverCard` | A **Summary** card that opens on hover (or click) of a button in a row. Overview, highlights, Copy, Refresh, thumbs up/down. |
| `RowSummaryDialog` | The same summary in a modal popup that you open yourself. |
| `useRowSummary` | The summary state and actions, for building your own surface (side panel, inline expander). |
| `PromptSparksMenu` | A toolbar menu of guided prompts. Sends the prompt plus your grid's current context to your handler. |
| `PromptGalleryModal` | A searchable gallery of prompt templates with parameter forms. |

Each one is independent. Use only what you need.

## Install

> **Status:** early and not published to npm yet (the package is marked `private`).
> Use it from this repository, or build a tarball and install that.

```powershell
git clone https://github.com/milindgite0907/grid-assistant.git
cd grid-assistant
npm ci
npm run build --workspace=@fluentui-contrib/react-prompts
npm pack --workspace=@fluentui-contrib/react-prompts   # writes fluentui-contrib-react-prompts-0.0.1.tgz
```

Then, in your app: `npm install ./fluentui-contrib-react-prompts-0.0.1.tgz`.

See [Requirements and compatibility](#requirements-and-compatibility) for peer dependency
ranges. Render the components inside a `FluentProvider`.

## Quick start

```tsx
import { Button } from '@fluentui/react-components';
import { PromptSparksMenu, RowSummaryHoverCard } from '@fluentui-contrib/react-prompts';

// Above your grid: guided prompts that carry the grid's current context.
<PromptSparksMenu
  prompts={[{ id: 'attention', displayPrompt: 'What needs attention?', showInSparks: true }]}
  getContext={() => ({ gridId: 'tickets', selectedRowIds, filters, sorting })}
  onSubmit={async (request) => sendToYourAssistant(request)}
/>

// In a grid cell: a summary card for one row.
<RowSummaryHoverCard
  title={`Ticket ${row.id}`}
  loadSummary={(signal) => fetchSummary(row.id, signal)} // resolves { summary, highlights? }
>
  <Button size="small">Summary</Button>
</RowSummaryHoverCard>
```

`fetchSummary` and `sendToYourAssistant` are yours: call your backend, which calls your
AI. The [quickstart](../../examples/quickstart/src/App.tsx) is this snippet inside a
complete, runnable grid with a stubbed AI call. The
[full reference app](../../examples/playground/README.md) adds a real backend that works with
OpenAI, Azure AI Foundry, GitHub Models, local models, or any JSON gateway.

## Requirements and compatibility

| | Supported | Verified with |
|---|---|---|
| React | `>=18.3.1 <20` | 18.3.1 and 19.3.1 (unit and server-render tests) |
| `@fluentui/react-components` | `>=9.70.0 <10` | 9.70.0 |
| `@fluentui/react-icons` | `>=2.0.204 <3` | 2.0.x |
| Module format | ES2022 ESM only, with an `exports` map and `"sideEffects": false` | `publint` and Are The Types Wrong |
| Browsers | Modern evergreen browsers | Chromium (Playwright) |

Render the components inside a `FluentProvider`. Use a bundler (Vite, webpack, Next.js), as you
do for Fluent UI itself. CommonJS `require` is not supported. Other React and Fluent versions in
the supported ranges are expected to work, but only the versions above are tested.

The package stays small, and `npm run check:consumer` enforces it: the packed tarball must be
under 28 KiB, and all components together must bundle to under 8 KiB gzipped with React and Fluent
left external. Importing only `buildPromptMessage` or `rowSummaryToMarkdown` must add no React or
Fluent code.

## Localization

Every built-in string can be translated or reworded with `labels`. Pass only the entries you
want to change. A missing or `undefined` entry keeps the English default.

```tsx
<RowSummaryHoverCard
  title={t('ticket', { id })}
  loadSummary={(signal) => fetchSummary(id, signal)}
  labels={{
    copy: t('copy'),
    refresh: t('refresh'),
    goodSummary: t('goodSummary'),
    disclaimer: (model) => t('aiNote', { model }),
    summaryFor: (title) => t('summaryFor', { title }),
  }}
>
  <Button size="small">{t('summary')}</Button>
</RowSummaryHoverCard>

<PromptSparksMenu label={t('prompts')} prompts={prompts} onSubmit={send} labels={{ send: t('send') }} />
```

`RowSummaryHoverCard`, `RowSummaryDialog`, and `useRowSummary` take `RowSummaryLabels`.
`PromptSparksMenu` and `PromptGalleryModal` take `PromptLabels`. Both default objects are exported
(`defaultRowSummaryLabels`, `defaultPromptLabels`) so you can see every key. The menu button text is
the `label` prop. Messages from errors that your own callbacks throw are shown as written, so
localize those yourself; `failed` and `sendFailed` only apply when a rejection has no message.
Prompt text, parameter labels, and the summary itself come from you and are not translated here.

## Accessibility

- The summary card has `role="dialog"` and an accessible name from `labels.summaryFor`. Loading,
  errors, and the copy result are announced through live regions and alerts. Escape closes it, and
  Enter or Space on the trigger opens it for keyboard users.
- The feedback buttons are named, and report their state with `aria-pressed`.
- Give your trigger button an accessible name that **contains its visible text** (WCAG 2.5.3). For a
  button that shows "Summary", use `aria-label="Summary for TCK-1001"`, not "Summarize TCK-1001".
  Also name your grid's selection checkboxes; the [quickstart](../../examples/quickstart/src/App.tsx)
  shows how.
- The quickstart's browser tests run axe-core on the page, the open summary card, and the open
  Prompt sparks menu. Two exclusions are documented in the test: Fluent's hidden focus-management
  placeholders, and the `region` rule for the portaled menu.

Automated checks find only part of the problems. They do not replace testing with a screen reader,
browser zoom, high-contrast mode, and real input methods. [CONTRIBUTING](../../CONTRIBUTING.md)
lists the manual checks that are still open.

## Server rendering and Next.js

Every module that uses React state or Fluent components starts with `'use client'`, so you can
import the components from a client component in the Next.js App Router. The package entry and the
pure helpers (`buildPromptMessage`, `rowSummaryToMarkdown`) have no directive, so they also work in
Server Components. Server rendering is tested with Node's `renderToString`: no `window` or
`document` is needed, and no AI call is started. As with any Fluent UI app, the host must set up
Fluent's server-rendering styles; follow Fluent UI's server-side rendering guide.

## Prompt Sparks and Prompt Gallery

Collect a prompt, parameter values, and explicitly supplied context, then call your
application. They do not call an AI service, fetch grid data, or depend on a chat
implementation.

The gallery shows the number of matching prompts and distinguishes ready-to-use prompts from
those with parameter fields. For example, override `galleryDescription` or `promptCount` through
`labels` to localize the new copy.

```tsx
import { PromptSparksMenu } from '@fluentui-contrib/react-prompts';
import type { PromptDefinition } from '@fluentui-contrib/react-prompts';

const prompts: PromptDefinition[] = [
  {
    id: 'selection-summary',
    displayPrompt: 'Summarize the selected orders for {Audience}',
    shortPrompt: 'Summarize selection',
    showInSparks: true,
    sparksGroup: 'Orders',
    parameters: [{ name: 'Audience', label: 'Audience', required: true }],
  },
  {
    id: 'explain-filters',
    displayPrompt: 'Explain the active filters',
  },
];

// Render inside a FluentProvider. The application owns the assistant and grid state.
<PromptSparksMenu
  prompts={prompts}
  disabled={loading || isTyping}
  getContext={() => ({
    gridId: 'orders',
    selectedRowIds: Array.from(selectedItems),
    filters: { status: activeStatus },
    sorting: [{ columnId: 'amount', direction: 'descending' }],
    summaries: { selectedCount: selectedItems.size },
    parameterValues: { Audience: 'Operations team' },
  })}
  onSubmit={async (request) => {
    openChat();
    await sendToYourAssistant(request);
  }}
/>;
```

### Grid integration

Compose `PromptSparksMenu` in a `Toolbar` above a Fluent `DataGrid` or
`@fluentui-contrib/react-data-grid-react-window` grid. No new grid props or imports
inside the grid implementation are needed. See the [grid story](./stories/Grid.stories.tsx)
for controlled selection, filters, sorting, and computed summaries.

Use `triggerAppearance="link"` for a link-style trigger that still behaves as a button.
Submission errors appear in a dismissible notice, and dismissal returns focus to the trigger
when it is enabled.

`getContext()` is synchronous and is called when opening a parameter form and
again when submitting. Return current application state, not a context object
captured before the user changed their selection.

Only explicitly supplied context is included:

- Grid identifier, selected IDs, filters, sorting, and scalar summaries.
- At most **20 selected IDs** per submission. `selectedRowCount` preserves the
  supplied total (or the original array length); `selectedRowIdsTruncated` signals
  omitted IDs.
- `parameterValues` prefills declared parameters. Fresh context defaults are
  merged at submission; explicit user edits, including clearing a field, win.
- Undeclared parameter values are excluded from `request.parameters`.

The context type deliberately has no rows property. This is not a security
boundary: the application must allowlist filter/summary fields, avoid sensitive
values, and enforce authorization in its backend. To answer questions about data
not present in summaries, the assistant backend must retrieve authorized records.
For server-paginated grids, IDs and metadata do not represent the entire dataset.

### Prompt data

Each definition requires a stable, unique `id` and non-empty `displayPrompt`.
Parameter names must be unique, case-insensitively, with non-empty names/labels.
Invalid definitions throw descriptive errors rather than silently disappearing.

`showInSparks: true` places a prompt in the grouped menu. Other prompts appear in
the gallery. A blank group becomes **Other**. A parameterized Sparks item opens
its parameter form instead of sending incomplete input.

The application loads only enabled prompts and adapts storage records to the
camelCase `PromptDefinition` contract. Parse and validate stored JSON at that
boundary, surfacing failures to the user.

### Gallery behavior

`PromptGalleryModal` can also be used directly with `open`, `prompts`, `onDismiss`,
`onSubmit`, optional `getContext`, and `disabled` props. It displays the prompts
passed to it; `PromptSparksMenu` performs Sparks/gallery partitioning.

- Search matches display, short, and execute text, case-insensitively.
- Mouse hover previews after **300 ms**; keyboard focus previews immediately.
- Click, Enter, or Space selects a card. Parameter forms use a portalled Fluent
  popover, so the scrollable card grid does not clip the form.
- Required parameters must contain non-whitespace text before sending.
- Preview substitutes `{Name}`, `{{Name}}`, and `[Name]`, case-insensitively.
  Empty values display `[Label]`. Submitted text remains the raw `displayPrompt`;
  `executePrompt` is searchable metadata and is never automatically sent.
- Closing unmounts the session and clears search, parameter values, and timers.
- External busy state and pending promises prevent duplicate sends. Submission
  and context errors are displayed; failed submissions keep the dialog open.
  Return a promise from `onSubmit` so the package can track completion/failure.
- A gallery opened by the menu returns focus to its trigger after closing.

### Submission contract

```ts
{
  promptId: string;
  text: string;
  parameters: Record<string, string>;
  context?: PromptContext;
}
```

Context is kept separate from prompt parameters; it is not concatenated into an
ambiguous string. The application decides how to present answers and connect an
assistant. Optional `buildPromptMessage(text, parameters)` produces the legacy
`text\n\nParameters: Name: value` format, but does not encode grid context.
Do not parse that format for values containing commas or newlines; prefer the
structured request.

## Row summaries

Modeled on the Power Apps
[row summary](https://learn.microsoft.com/en-us/power-apps/user/record-summaries):
an inline **Summary** action shows an AI-generated paragraph and bullets, with
**Copy** (Markdown), **Refresh**, and thumbs up/down feedback. Like the other
components, these never call an AI service; you supply `loadSummary`.

Choose how the summary appears. All of them share the same options and the same
`loadSummary` contract, so you can offer a switch to your users.

| Component | Opens | Best for |
|---|---|---|
| `RowSummaryHoverCard` with `trigger="hover"` (default) | Pointer rests on the trigger, or Enter/Space | Quick peeks while scanning rows |
| `RowSummaryHoverCard` with `trigger="click"` | Click or Enter/Space only | Touch screens, or when hover would surprise users |
| `RowSummaryDialog` | You set `open` (usually from a click) | Longer summaries or a focused reading experience |
| `useRowSummary` | Your own UI | Side panels, inline expanders, or any custom surface |

```tsx
// Hover card on a focusable trigger, one cache for the whole grid.
const cache = useRef<RowSummaryCache>(new Map()).current;

<RowSummaryHoverCard
  title={`Order ${row.id}`}
  cache={cache}
  cacheKey={`orders:${row.id}`}
  loadSummary={(signal) => fetchSummary(row.id, signal)} // resolves { summary, highlights? }
  onFeedback={(value, summary) => saveFeedback(row.id, value)}
>
  <Button size="small" appearance="subtle">Summary</Button>
</RowSummaryHoverCard>

// The same summary in a modal popup.
<RowSummaryDialog open={!!row} title={`Order ${row?.id}`} onDismiss={() => setRow(undefined)}
  loadSummary={(signal) => fetchSummary(row.id, signal)} />
```

### Options

These apply to both components unless noted.

| Option | Default | Meaning |
|---|---|---|
| `loadSummary(signal)` | required | Calls your AI. Runs when the summary opens and on Refresh. `signal` aborts if it closes first. |
| `onFeedback(value, summary)` | none | Receives `'positive'` or `'negative'`. Nothing is stored for you. |
| `actions` | all on | `{ copy, refresh, feedback }` booleans to hide buttons. |
| `showHighlights` | `true` | Show the bullet points. |
| `showDisclaimer` | `true` | Show the "AI-generated" note. |
| `cache`, `cacheKey` | none | A `Map` and a key. Reopening reuses the summary instead of calling the AI again; Refresh always bypasses it. Clear the map when data changes. |
| `trigger` (card) | `'hover'` | `'hover'` or `'click'`. |
| `openDelayMs` (card) | `350` | The pointer must rest this long before the card opens, so sweeping across rows costs nothing. |
| `closeDelayMs` (card) | `300` | How long the card stays after the pointer leaves, so users can move into it. |
| `placement` (card) | `'before'` | Fluent positioning shorthand; flips when space runs out. |
| `disabled` (card) | `false` | Never open. |

The hover card's child must be a single focusable element, usually a `Button`.
Clicking it while the card is open from hover keeps the card open; Escape closes it.
Stop click and key events on the trigger from reaching a selectable grid row, as the
[playground](../../examples/playground/src/App.tsx) does.

`useRowSummary({ active, loadSummary, cache, cacheKey, onFeedback })` returns the
state (`loading`, `ready`, or `error`), `refresh`, `copy`, `rate`, and the feedback
and copy status, for custom surfaces. See the
[playground](../../examples/playground/README.md) for a provider-agnostic backend.

## Examples

| Example | Shows | Needs |
|---|---|---|
| [Guide](../../examples/guide/README.md) ([live](https://milindgite0907.github.io/grid-assistant/)) | **Start here.** Eleven steps with live demos and copy-paste code, for one feature or all of them, plus recipes for React, Power Apps code apps, PCF, and Power Pages. | Nothing. No backend, no AI account. |
| [Quickstart](../../examples/quickstart) ([live](https://milindgite0907.github.io/grid-assistant/quickstart/)) | One file: a grid with a hover-card summary and Prompt sparks. | Nothing. No backend, no AI account. |
| [Storybook](./stories) ([live](https://milindgite0907.github.io/grid-assistant/storybook/)) | Each component and its options in isolation. | Nothing. |
| [Playground](../../examples/playground/README.md) | The full flow: real backend, any AI provider, in-page setup, guided tour, feature toggles with generated code. | Node and, optionally, an AI endpoint. Runs locally. |

## Development

This standalone repository uses npm workspaces. From the repository root:

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd run lint
npm.cmd test --workspace=@fluentui-contrib/react-prompts
npm.cmd run storybook
npx.cmd playwright install chromium
npm.cmd run test:components
npm.cmd run dev
```

`build` type-checks and emits JavaScript and declarations. The examples use the local
package's source through Vite, so edits hot-reload without packing or reinstalling
tarballs. See the [root guide](../../README.md) for the repository layout and the
[playground guide](../../examples/playground/README.md) for AI setup.

## License and attribution

MIT, see [LICENSE](../../LICENSE). The component code was extracted from a local
[Fluent UI Contrib](https://github.com/microsoft/fluentui-contrib) checkout and keeps its
Microsoft copyright notice. This is an independent repository, not an official Fluent UI
Contrib release.
