# Quickstart

The smallest working example of
[`@fluentui-contrib/react-prompts`](../../packages/react-prompts/README.md): a Fluent UI
grid with a hover-card **Summary** on each row and a **Prompt sparks** menu.

**No backend and no AI account.** The summary comes from a clearly labeled stub, and the
prompt menu shows the request your app would receive. It runs anywhere, including as a
static site on GitHub Pages, under `/quickstart/`. For a guided tour of every feature, see the
[step-by-step guide](../guide/README.md).

![Hovering Summary on a ticket row](../../docs/quickstart.png)

## Run it

From the repository root (Node 22.18+ or 24+):

```powershell
npm.cmd ci
npm.cmd run quickstart
```

Open **http://127.0.0.1:5188**.

## Read it

Everything is in [src/App.tsx](src/App.tsx), about 120 lines. There are three things to
connect, marked with numbered comments:

1. **Prompts:** what your users can ask.
2. **The AI call:** a stub here. Replace `summarizeTicket` with a request to your own
   backend, which calls your AI and returns `{ summary, highlights }`.
3. **The row summary:** wrap any focusable button in `RowSummaryHoverCard`.

`getContext` on the menu returns the grid's current state (here, the selection). Your
`onSubmit` receives it with the prompt.

## Next steps

- Browse every option in [Storybook](../../packages/react-prompts/stories) (`npm run storybook`).
- Run the [full reference app](../playground/README.md), which adds a real backend that works
  with OpenAI, Azure AI Foundry, GitHub Models, local models, and custom gateways.

## Tests and deploy

`npm run test:e2e --workspace=grid-assistant-quickstart` builds the site and checks both
interactions in a real browser. The Pages workflow publishes the same build; it sets
`BASE_PATH` so assets load from `/<repo>/`.
