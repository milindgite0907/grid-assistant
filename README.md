# Grid Assistant

[![CI](https://github.com/milindgite0907/grid-assistant/actions/workflows/ci.yml/badge.svg)](https://github.com/milindgite0907/grid-assistant/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![Status: early](https://img.shields.io/badge/status-early-orange)

AI row summaries and prompt components for Fluent UI v9 data grids. Click
**Summary** on a grid row, get a short AI-written overview with highlights, then
copy it, refresh it, or rate it, like the
[row summaries in Power Apps model-driven apps](https://learn.microsoft.com/en-us/power-apps/user/record-summaries).

![A hover card summarizing a support ticket, opened from the Summary action](docs/row-summary.png)

**Try it, no install:**
[Step-by-step guide](https://milindgite0907.github.io/grid-assistant/) ·
[Quickstart](https://milindgite0907.github.io/grid-assistant/quickstart/) ·
[Component docs (Storybook)](https://milindgite0907.github.io/grid-assistant/storybook/)

- **Works with any AI model.** The backend sends a JSON prompt and expects JSON
  back, so OpenAI, Azure AI Foundry, GitHub Models, local models (Ollama, LM
  Studio, vLLM), or your own Copilot-style gateway all plug in through settings.
- **Prompts come from context, not config.** The server builds each prompt from
  the table, column metadata, the record, and computed facts about related
  records. No prompt text lives in a config file, environment variable, or the
  browser.
- **Use only what you need.** Row summaries, prompt sparks, the gallery, the
  assistant panel, and the context inspector are independent components. Switch
  any of them on or off, save your choices, and the playground shows the matching
  React code.
- **You own the AI call.** The components never call an AI service or read your
  data. They take your selection, filters, and sorting and hand them to your code.

> **Status:** early and not published to npm. This repository is the package, its
> docs, and working examples. See the [package page](packages/react-prompts/README.md)
> for install steps and the full API.

## Pick your starting point

| | What it shows | Needs | Run it |
|---|---|---|---|
| [**Guide**](examples/guide/README.md) ([live](https://milindgite0907.github.io/grid-assistant/)) | **Start here.** Eleven steps, each with a live demo and copy-paste code. Use one feature or all of them, then tick what you want and copy exactly those files. Covers React, code apps, PCF, and Power Pages. | Nothing | `npm run guide` |
| [**Quickstart**](examples/quickstart/README.md) ([live](https://milindgite0907.github.io/grid-assistant/quickstart/)) | One file: a grid with a hover-card summary and Prompt sparks. Stubbed AI. | Nothing | `npm run quickstart` |
| [**Storybook**](packages/react-prompts/stories) ([live](https://milindgite0907.github.io/grid-assistant/storybook/)) | Every component and option in isolation. | Nothing | `npm run storybook` |
| [**Playground**](examples/playground/README.md) | The full flow: a real backend, any AI provider, in-page setup, guided tour, feature toggles with generated code. | Node; an AI endpoint is optional | `npm run demo` |

Start with the guide. Use the quickstart for the smallest possible example, and move to the
playground when you want to connect a real model or see how the backend builds prompts.

## Run the guide

Requires Node **22.18+** (or Node 24+) and npm. From this repository's root:

```powershell
npm.cmd ci
npm.cmd run guide
```

Open **http://127.0.0.1:5189** and work through the steps. There is no backend and no AI account.
The host recipes (Power Apps code apps, PCF, Power Pages) come from Microsoft's documentation and have
not been run inside those hosts.

## Run the quickstart

Requires Node **22.18+** (or Node 24+) and npm. From this repository's root:

```powershell
npm.cmd ci
npm.cmd run quickstart
```

Open **http://127.0.0.1:5188**, hover **Summary** on a row, and open **Prompt
sparks**. There is no backend and no AI account: the summary is a labeled stub. The
whole integration is in [examples/quickstart/src/App.tsx](examples/quickstart/src/App.tsx).

![Hovering Summary on a ticket row](docs/quickstart.png)

On macOS or Linux, use `npm` instead of `npm.cmd`.

## Run the full playground (no AI account needed)

```powershell
npm.cmd ci
npm.cmd run demo
```

Open **http://127.0.0.1:5187**. The page opens with a **Guided tour** that takes
you from connecting a model to copying the code:

![The guided tour above the support-tickets grid](docs/tour.png)

Demo mode uses a clearly labeled local rule-based responder (`demo-rules`)
instead of a model, so it works offline. It restates the supplied context, so
use a real provider to judge summary quality. The API runs at
**http://127.0.0.1:3017**. Both bind to loopback only; stop with Ctrl+C.

### Connect your model, then switch features on or off

Open **Setup** in the page header. No code changes and no restart:

| Tab | What it does |
|---|---|
| **Connection** | Pick OpenAI, Azure AI Foundry, GitHub Models, a local model, a Copilot or custom gateway, or the offline demo. Enter the endpoint, model, and key, then **Test and connect**. The backend makes a real call first, so a wrong key is caught before it replaces a working connection. |
| **Features** | Configure row summaries, sparks, the gallery, the assistant, and the inspector. **Save changes** applies and remembers your choices; **Cancel** discards your edits, and **Reset defaults** stages defaults for review. |
| **Code** | The React code for the saved feature settings, ready to copy. |
| **JSON** | For any row: the request, the JSON prompt the server builds from that row's context, and the model's JSON response. |

![Connection tab with the local demo responder and runtime connections disabled](docs/setup-connection.png)
![Features tab with staged edits and Save changes controls](docs/setup-features.png)

A key entered in Setup is held in the backend's memory only. It is never written
to disk, never sent back to the browser, and is gone when the backend restarts.
Set `AI_RUNTIME_CONNECTION=off` to disable the form on a shared machine.

Prefer a file? Copy `examples/playground/.env.example` to
`examples/playground/.env`, set the provider, then run `npm.cmd run dev`. The
[playground guide](examples/playground/README.md) has the provider table (OpenAI, Azure
AI Foundry, GitHub Models, local models, custom gateways), the JSON contract, and the
privacy notes. Never commit `.env`.

### Try the assistant and prompt components

- Open **Assistant** for starter questions and Markdown replies. **Retry** resends
  the last failed question with its original grid context, while new questions use
  the current view. **Clear conversation** also clears its last-request details
  from the context inspector.
- Open **Prompt sparks → Prompt Gallery…** to search prompts, see the result
  count, and distinguish ready-to-use prompts from those that need parameters.
- For the row-summary dialog, choose **Popup** under **Setup → Features**, save,
  then select a row's **Summary** button. Long summaries scroll while the close
  and action buttons stay visible.

The [package guide](packages/react-prompts/README.md) shows how to reuse the
prompt and row-summary components, including the optional link-style Sparks
trigger. The assistant and Setup UI are part of the playground, not the package.

## How a row summary works

```text
Summary click -> POST /api/summary { gridId, rowId }
  -> server builds context (table, columns, record, related facts)
  -> prompt generated from that context -> provider adapter (JSON in)
  -> provider replies { summary, highlights } (JSON out) -> validated -> hover card, click card, or popup
```

Row summaries send that one record's field values to your provider. Review its
data policy before connecting real business data.

## Repository layout

- [packages/react-prompts](packages/react-prompts): the package. Editable component
  source, unit tests, browser component tests, and Storybook.
- [examples/guide](examples/guide): the step-by-step guide, backend-free. Live demos with
  copy-paste code, a builder, and host recipes. Published as the live site.
- [examples/quickstart](examples/quickstart): the one-file, backend-free example. Published
  under `/quickstart/`.
- [examples/playground](examples/playground): the full reference app. React grid
  integration, local API, fictional support-ticket and order data, shared contracts, and
  end-to-end tests.
- [vendor](vendor): the MIT-licensed virtualized Fluent grid dependency snapshot used
  by the playground.

The examples are npm workspace consumers of the local package. Their Vite alias loads
the package's TypeScript source directly, so component edits hot-reload with
`npm.cmd run quickstart` or `npm.cmd run dev`. No Contrib checkout, Nx, Yarn,
package-refresh script, or personal filesystem path is required.

## Development

See [CONTRIBUTING.md](CONTRIBUTING.md) for the rules and what each check protects.

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd run lint
npm.cmd test
npx.cmd playwright install chromium
npm.cmd run test:components
npm.cmd run test:e2e
npm.cmd run check:package --workspace=@fluentui-contrib/react-prompts
npm.cmd run check:consumer --workspace=@fluentui-contrib/react-prompts
```

- `build` emits the package's JavaScript/declarations and builds the guide, quickstart, and playground.
- `test` runs the package's Jest tests (including server rendering), the playground's Node API tests,
  and the guide's generator test, which type-checks every combination of copyable code.
- `test:components` runs the component's real-browser Chromium tests.
- `test:e2e` runs the guide, quickstart, and playground browser tests, including accessibility scans;
  each starts and stops its own servers, so stop `dev` first.
- `check:package` runs `publint` and Are The Types Wrong against the package.
- `check:consumer` packs the real tarball, installs it in an isolated app, and verifies types,
  exports, tree-shaking, and size budgets.
- `npm.cmd run storybook` opens the component docs on **http://127.0.0.1:6006**, without
  calling an AI provider.
- `npm.cmd run dev` runs the playground with your `.env`; without a provider, grid
  selection, filtering, sorting, prompt sparks, and the gallery still work and AI actions
  report an explicit configuration error.

The lockfile pins versions and integrity hashes without machine-specific registry
URLs. npm uses your configured registry (the public npm registry by default). Never
commit credentials.

The playground backend is for local development, not authenticated production
hosting. Read its guide before connecting real business data or exposing it.

### Publishing the live demo

The [Pages workflow](.github/workflows/pages.yml) builds the guide, the quickstart, and Storybook on
every push to `main` and publishes them to GitHub Pages: the guide at the site root, the quickstart
under `/quickstart/`, and Storybook under `/storybook/`. In the repository settings, set **Pages →
Source** to **GitHub Actions** once. The playground needs a backend, so it runs locally only.

## Attribution and license

The component and grid dependency were extracted from the local
[Fluent UI Contrib](https://github.com/microsoft/fluentui-contrib) development
checkout, including local component additions. This repository starts with a
fresh history; it does not claim that those additions were released upstream.
The public exports are named `@fluentui-contrib/react-prompts` for compatibility; this is
an independent repository, not an official package release, and the packages are marked
private to prevent accidental npm publication.
Existing Microsoft copyright and MIT terms are retained in [LICENSE](LICENSE).
See [vendor/README.md](vendor/README.md) for the bundled dependency's provenance.
