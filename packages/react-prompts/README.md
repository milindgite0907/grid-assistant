# @fluentui-contrib/react-prompts

Reusable Prompt Sparks and Prompt Gallery components for React and Fluent UI v9.
They collect a prompt, parameter values, and explicitly supplied context, then
call your application. They do not call an AI service, fetch grid data, or depend
on a chat implementation.

## Usage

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

`build` type-checks and emits JavaScript and declarations. The playground example
uses the local package's source through Vite, so edits hot-reload without packing
or reinstalling tarballs. See the [root guide](../../README.md) for the repository
layout and the [example guide](../../examples/playground/README.md) for AI setup.
