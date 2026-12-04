# `@fluentui-contrib/react-prompts`: release checklist

**Status: early, private, not published.** Checked items were verified in this repository. Unchecked
items are deliberately not represented as done.

The consuming application owns authentication, authorization, data access, and every AI call. The
components never call an AI service or read grid data.

## 1. Boundary and API

- [x] Standalone package in `packages/react-prompts`, separate from both examples.
- [x] No AI calls, data fetching, seed data, or `localStorage` in the package.
- [x] Components are independent: `PromptSparksMenu`, `PromptGalleryModal`, `RowSummaryHoverCard`,
      `RowSummaryDialog`, and the `useRowSummary` hook.
- [x] Typed public surface: components, hook, helpers, and prop and label types.
- [x] Application owns `loadSummary`, `onSubmit`, `getContext`, and feedback persistence.
- [x] Summaries can be cached per row; Refresh always bypasses the cache.
- [x] Every built-in string is configurable through `labels`; a missing or `undefined` entry keeps
      the English default.
- [ ] Decide whether to reconcile `PromptSparksMenu` and `PromptGalleryModal` prop names with the
      team's other prompt components before any shared release.

## 2. Packaging and compatibility

- [x] ES2022 ESM only, built with `tsconfig.build.json` (strict `NodeNext`); CommonJS is not offered.
- [x] `exports` map, `main`, `module`, `types`, and `"sideEffects": false`.
- [x] `'use client'` on modules that use React state or Fluent components. The entry and the pure
      helpers carry no directive.
- [x] `react`, `react-dom`, and Fluent are peer dependencies; tooling is in `devDependencies`.
- [x] Tarball contains only built output, README, CHANGELOG, and LICENSE.
- [x] `publint` and Are The Types Wrong (ESM-only profile) pass.
- [x] Packed-artifact check: real tarball unpacked into an isolated app, type-checked and bundled,
      with the public exports, `'use client'` boundaries, and tree-shaking verified.
- [x] Executable budgets: tarball 28 KiB, components 8 KiB gzip with peers external, helpers 1 KiB.
- [x] Unit and server-render tests pass on React 18.3.1 (main CI job) and 19.3.1 (`react-19` job).
- [ ] Fluent versions other than 9.70.0 are tested.
- [ ] Confirm the package name and scope. `@fluentui-contrib/react-prompts` is kept for compatibility;
      this is an independent repository, not an official Fluent UI Contrib release.
- [ ] Legal review of the attribution in `LICENSE` and `vendor/README.md`.

## 3. Accessibility

- [x] axe-core scans in the quickstart's browser tests: the page, the open summary card, and the
      open Prompt sparks menu.
- [x] The summary card is a named dialog; loading, errors, and the copy result are announced.
- [x] Feedback buttons are named and report `aria-pressed`.
- [x] Documented requirement that trigger names contain their visible text (WCAG 2.5.3).
- [ ] The scans exclude Fluent's hidden focus-management placeholders and turn off the `region` rule
      for the portaled menu. Revisit if Fluent changes either.
- [ ] The Prompt Gallery dialog and its parameter form are axe-scanned.
- [ ] NVDA and VoiceOver acceptance on the summary card, menu, and gallery.
- [ ] Keyboard-only run with visible focus and focus restoration.
- [ ] 200% and 400% zoom, OS text scaling, and forced-colors mode.
- [ ] A real touch device, including the click trigger.
- [ ] Consumer-specific themes and screen-reader combinations validated by the consuming application.

## 4. Quality gates

- [x] Unit tests for summary state, caching, feedback, copy, labels, prompt validation, and
      server rendering without `window`.
- [x] Real-browser component tests for the gallery and menu.
- [x] Quickstart and playground end-to-end tests.
- [x] ESLint with React Hooks rules; Prettier check (`npm run format:check`).
- [x] CI runs lint, build, Storybook build, tests, package checks, and end-to-end tests.
- [ ] Firefox and WebKit are tested. Only Chromium is today.
- [ ] A packed, production Next.js App Router consumer (SSR styles, hydration, interaction).
- [ ] `npm audit` reviewed against the approved registry.

## 5. Documentation

- [x] README: install from a tarball, requirements and compatibility, quick start, localization,
      accessibility, server rendering, and examples.
- [x] CHANGELOG and the SemVer policy (breaking changes bump the minor version below 1.0).
- [x] CONTRIBUTING with what each check protects and the open manual checks.
- [x] Live guide, quickstart, and Storybook published with GitHub Pages.
- [x] Step-by-step guide whose copyable code is the code it runs; every feature combination of the
      generated code is type-checked.
- [x] Quickstart example in one file; full reference app with a real backend.

## 6. Release

- [ ] Decide whether this will be published to npm. It is `private` today.
- [ ] Add a guarded release workflow (tag check, prerequisite CI, provenance) before publishing.
- [ ] Confirm account and scope access, 2FA, and trusted publishing.
- [ ] Run `npm publish --dry-run` and `npm pack`, and review the tarball.
- [ ] Complete the unchecked accessibility, legal, and advisory items above.

## Run the checks

```sh
npm run lint
npm run build
npm test
npm run test:e2e
npm run test:components
npm run check --workspace=@fluentui-contrib/react-prompts
```
