# Contributing

Thanks for helping. This repository holds one package, [`@fluentui-contrib/react-prompts`](packages/react-prompts),
and three examples that use it. Requires Node 22.18+ (or 24+) and npm.

```powershell
npm.cmd ci
npm.cmd run quickstart      # the one-file example, with hot reload
npm.cmd run storybook       # every component and option in isolation
npm.cmd run demo            # the full playground with an offline responder
```

## Before you open a pull request

```powershell
npm.cmd run lint
npm.cmd run format:check --workspace=@fluentui-contrib/react-prompts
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

## Package layout

```text
packages/react-prompts/
  src/            the package source (components, hooks, labels, types, helpers)
  tests/          unit and server-render tests (Jest)
  component-tests/  real-browser component tests (Playwright)
  stories/        Storybook stories, one file per group of components
  scripts/        consumer-check.mjs, which verifies the packed tarball
  RELEASE-CHECKLIST.md   what is verified for a release, and what is still open
```

Keep tests out of `src/`, so the build and the tarball never include them. `npm run format` applies
the package's Prettier settings (`singleQuote`, trailing commas, 100 columns, semicolons), and
`format:check` verifies them in CI.

## What each check protects

| Check | What it catches |
|---|---|
| `format:check` | Style drift in the package's source, tests, stories, and scripts. |
| `npm test` | Component behavior in jsdom (`packages/react-prompts/tests`), server rendering in Node (no `window`), and the playground API. |
| `npm run test:components` | The prompt menu, gallery, and summary dialog in a real browser (keyboard focus, scrolling, narrow screens). These specs live in `packages/react-prompts/component-tests`, which has its own `package.json` with `"type": "commonjs"`, because Playwright's experimental component testing cannot load them as ES modules. Keep that file. |
| `npm run test:e2e` | The guide, quickstart, and playground in a real browser, including assistant retry and saved feature settings, plus axe-core scans of the guide steps and quickstart components. |
| `npm test` (guide) | `examples/guide/tests/generate.test.ts` generates every combination of features, writes each into a scratch project, and compiles them all under strict TypeScript. If you change a file in `examples/guide/src/features`, this proves the code people copy still compiles. |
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

The package is marked `private` and is **not published to npm**. The
[release checklist](packages/react-prompts/RELEASE-CHECKLIST.md) lists what is verified and what is
still open. If that changes, first confirm
the package name and scope, review the license and attribution in [LICENSE](LICENSE) and
[vendor/README.md](vendor/README.md), complete the manual checks above, and run `npm audit` against
your approved registry. To share a build without publishing, run `npm pack` as described in the
[package README](packages/react-prompts/README.md#install).
