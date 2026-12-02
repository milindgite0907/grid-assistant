# Contributing

Thanks for helping. This repository holds one package, [`@fluentui-contrib/react-prompts`](packages/react-prompts),
and two examples that use it. Requires Node 22.18+ (or 24+) and npm.

```powershell
npm.cmd ci
npm.cmd run quickstart      # the one-file example, with hot reload
npm.cmd run storybook       # every component and option in isolation
npm.cmd run demo            # the full playground with an offline responder
```

## Before you open a pull request

```powershell
npm.cmd run lint
npm.cmd run build
npm.cmd test
npx.cmd playwright install chromium
npm.cmd run test:e2e
npm.cmd run test:components
npm.cmd run check:package --workspace=@fluentui-contrib/react-prompts
npm.cmd run check:consumer --workspace=@fluentui-contrib/react-prompts
```

CI runs the same commands, except `test:components`, which is run locally for now. Stop any running
`dev` or `demo` server first, because the browser tests start their own on the same ports.

## What each check protects

| Check | What it catches |
|---|---|
| `npm test` | Component behavior in jsdom, server rendering in Node (no `window`), and the playground API. |
| `npm run test:components` | The prompt menu and gallery in a real browser (focus, scrolling, narrow screens). These specs live in `packages/react-prompts/component-tests`, which has its own `package.json` with `"type": "commonjs"`, because Playwright's experimental component testing cannot load them as ES modules. Keep that file. |
| `npm run test:e2e` | The quickstart and the playground in a real browser, including axe-core accessibility scans of the page, the open summary card, and the open Prompt sparks menu. |
| `check:package` | `publint` and Are The Types Wrong (ESM-only profile): a broken `exports` map, missing types, or a module format that bundlers cannot resolve. |
| `check:consumer` | Packs the real tarball, unpacks it into an isolated app, type-checks and bundles that app, and verifies the public exports, the `'use client'` boundaries, tree-shaking, and the size budgets. It also proves the types are enforced, by requiring a deliberately wrong prop to fail. |

If `check:consumer` fails on size, find out why before raising a budget. The budgets are in
[`scripts/consumer-check.mjs`](packages/react-prompts/scripts/consumer-check.mjs).

## Rules the package relies on

- **Relative imports end in `.js`** (for example `from './types.js'`). The build is strict Node ESM.
  Tests are the exception and import without the extension.
- **`'use client'` goes on a module that uses React state, effects, or Fluent components.** Keep it
  off the package entry and off the pure helpers, so the helpers keep working in Server Components.
- **Strings the user sees live in [`labels.ts`](packages/react-prompts/src/labels.ts).** Do not
  hardcode English in a component. Add the key to the type and to the defaults, and cover it in a test.
- **The package never calls an AI service or reads grid data.** The application supplies those.
- **The playground backend is local-only.** Do not add real credentials, and never commit `.env`.

## Manual accessibility checks that are still open

Automated scans are necessary but not sufficient. The following have **not** been done yet, and
nobody should mark them complete without doing them:

- A screen reader (NVDA with Chrome or Edge, and VoiceOver with Safari) on the summary card, the
  Prompt sparks menu, and the gallery.
- Keyboard-only use with visible focus, and focus returning to the trigger after the card or a dialog closes.
- Browser zoom at 200% and 400%, OS text scaling, and forced-colors (high contrast) mode.
- A real touch device, including the click trigger for the summary card.

## Changes and releases

Record user-visible changes in [`packages/react-prompts/CHANGELOG.md`](packages/react-prompts/CHANGELOG.md).
While the version is below 1.0, a breaking change bumps the minor version and a compatible fix bumps
the patch version.

The package is marked `private` and is **not published to npm**. If that changes, first confirm
the package name and scope, review the license and attribution in [LICENSE](LICENSE) and
[vendor/README.md](vendor/README.md), complete the manual checks above, and run `npm audit` against
your approved registry. To share a build without publishing, run `npm pack` as described in the
[package README](packages/react-prompts/README.md#install).
