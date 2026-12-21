# Changelog

This package follows [Semantic Versioning](https://semver.org/). While it is below 1.0, a
breaking change bumps the minor version and a compatible fix bumps the patch version.

## Unreleased

Early, unpublished work. Nothing here has been released to npm.

### Added

- `RowSummaryHoverCard`: a summary card that opens on hover, click, Enter, or Space.
- `useRowSummary`: the summary state and actions, for custom surfaces.
- Summary options on the card and the dialog: `actions`, `showHighlights`, `showDisclaimer`,
  `cache` and `cacheKey`.
- `labels` on every component and on `useRowSummary`. Each built-in string can be translated or
  reworded, and a missing or `undefined` entry keeps the English default. The defaults are exported
  as `defaultRowSummaryLabels` and `defaultPromptLabels`, with the `RowSummaryLabels` and
  `PromptLabels` types.
- `'use client'` on every module that uses React state or Fluent components, so the components can be
  imported from a client component in the Next.js App Router. The package entry and the pure helpers
  carry no directive.
- Unit tests for the row-summary components, and a packed-artifact check (`npm run check:consumer`).

### Changed

- The Prompt Gallery has redesigned cards, a live result count, and inline submission notices.
- Prompt Sparks has an optional link-style trigger and a dismissible submission notice.
- Row Summary dialogs keep their action buttons visible as long summaries scroll and include
  a header close button.
- **Breaking:** the build is now ES2022 ESM only. It ships an `exports` map and `"sideEffects": false`
  so bundlers can tree-shake it. CommonJS `require` is no longer supported.
- A `loadSummary` rejection whose `Error` has an empty message now shows the default failure text
  instead of an empty alert.
- Peer dependency ranges and the supported browsers are documented in the README.

### Removed

- The unused `@swc/helpers` runtime dependency.

## 0.0.1

Initial extraction of Prompt Sparks, Prompt Gallery, and the row-summary dialog from the Fluent UI
Contrib checkout.
