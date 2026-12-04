# Integration guide

A step-by-step, live guide to adding the grid assistant to **your own grid**: in any React app, a
Power Apps code app, a PCF component, or a Power Pages site.

**No backend and no AI account.** Answers come from a clearly labeled stand-in, so you can see the
whole flow. Each step has a live demo and the exact code to copy.

## Run it

From the repository root (Node 22.18+ or 24+):

```powershell
npm.cmd ci
npm.cmd run guide
```

Open **http://127.0.0.1:5189**. Each step has its own link, for example `#/row-summary`.

## The steps

| # | Step | You get |
|---|---|---|
| 1 | Start here | What each feature does and what you provide |
| 2 | Install and set up | Install commands, the provider, and a live React-version check |
| 3 | Describe your grid | `gridContext.ts`: the only grid-specific code you write |
| 4 | Row summary | A Summary button for any grid cell |
| 5 | Answers and a question box | The conversation panel and an optional question box |
| 6 | Prompt sparks | A toolbar menu of quick questions |
| 7 | Prompt gallery | A searchable gallery, including prompts that ask for input |
| 8 | Connect your AI | `ai.ts` and the real JSON your backend receives and returns |
| 9 | Translate or reword | Every built-in string, in any language |
| 10 | Run it in your host | Recipes for React, code apps, PCF, and Power Pages |
| 11 | Build yours | Tick the features you want and copy exactly the files for them |

Every feature works on its own. Use one, or all of them.

## How it stays honest

- **The code you copy is the code that runs.** The guide imports the files in
  [`src/features`](src/features) as text (`?raw`) and also renders them, so the code on screen cannot
  drift from the demo.
- **The generated files are type-checked.** [`tests/generate.test.ts`](tests/generate.test.ts)
  generates every combination of features, writes each into a scratch project, and compiles them all
  with the TypeScript compiler under strict settings. Run it with `npm test --workspace=grid-assistant-guide`.
- **Copy is tested.** The browser tests check that Copy puts exactly the displayed code on the
  clipboard, that the builder offers exactly the files a selection needs, and that every step passes
  axe-core accessibility checks.

## Folder layout

```text
src/
  features/   the copy-paste modules, one per feature. These are the product
  sample/     demo-only: sample tickets, a grid, and a stand-in for your backend
  steps/      the steps, their demos, and the host recipes
  ui/         the code block with Copy, the step view, and routing
  generate.ts builds the wiring file for the Build step
tests/
  generate.test.ts   type-checks every generated combination
  guide.spec.ts      browser tests, including accessibility
```

To use a feature, copy its file from `src/features`. To change what the demo shows, edit `src/sample`.

## About the hosts

The host recipes come from Microsoft's documentation and from this package's requirements (React
18.3.1 or newer, Fluent UI 9.70 or newer). **They have not been run inside a PCF, code app, or Power
Pages host.** One finding matters: Microsoft's PCF platform libraries are React 16.14.0 (17.0.2 is
loaded in model-driven apps) and Fluent 9 up to 9.46.2, which are below this package's minimums, so a
PCF control must be a standard control that bundles its own React. The guide says so.

## Tests

```powershell
npm.cmd test --workspace=grid-assistant-guide          # generator and type-check test
npm.cmd run test:e2e --workspace=grid-assistant-guide  # browser tests (builds the site first)
```

The GitHub Pages workflow publishes this guide at the site root, the quickstart under `/quickstart/`,
and Storybook under `/storybook/`.
