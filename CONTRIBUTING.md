# Contributing to Invoxa

Use [GitHub Issues](https://github.com/burhanaqeel/invoxa/issues/new/choose) for bugs and feature ideas. For a larger change, describe the workflow you want to improve before opening a pull request.

**Protect billing information.** Use fictional names, addresses, and payment details. Leave real invoices, signatures, logos, and browser storage dumps out of issues and commits.

## Local setup

Fork the repository, clone your fork, and create a branch from `main`. Use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Use a separate browser profile for manual testing so your own invoices stay separate from test records.

## Where to make changes

| Area | Files |
| --- | --- |
| Invoice calculations, dates, and validation | [model.ts](src/model.ts) |
| Directories and saved records | [catalog.ts](src/catalog.ts), [storage.ts](src/storage.ts), [Directory.tsx](src/Directory.tsx) |
| Dashboard, invoice list, and CSV export | [Dashboard.tsx](src/Dashboard.tsx) |
| Editor and settings | [Forms.tsx](src/Forms.tsx) |
| PDF layout and preview | [pdf.ts](src/pdf.ts), [Preview.tsx](src/Preview.tsx) |
| Navigation, themes, and empty states | [main.tsx](src/main.tsx), [style.css](src/style.css), [Welcome.tsx](src/Welcome.tsx) |

## Verify a change

For code changes, run the unit tests and production build. Add regression cases to [tests.mjs](tests.mjs) when changing calculations or storage. For UI changes, check narrow and wide layouts in both themes.

```sh
npm test
npm run build
```

The [browser suite](smoke.mjs) runs against the production build in an isolated browser profile. It covers the invoice lifecycle, five PDF templates, directory edits, storage migration, and responsive layouts. Install the browsers once, then run the combinations relevant to your change.

```sh
npx playwright install chromium firefox webkit
node smoke.mjs chromium light
node smoke.mjs chromium dark
node smoke.mjs firefox light
node smoke.mjs firefox dark
node smoke.mjs webkit light
node smoke.mjs webkit dark
```

For a single Chromium check, `npm run smoke` builds the app and runs the suite in dark mode.

## Open a pull request

Keep the diff focused. Describe the user-visible change, link any related issue, and list the checks you ran. Include a screenshot for visual changes and explain how existing invoices are preserved if the storage format changes. Leave generated files in `dist/` and `test-results/` out of commits.
