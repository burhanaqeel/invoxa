# Invoxa

A single-user invoicing app built with React, TypeScript and Vite. Run with Node 24 and a current browser.

```sh
npm ci
npm run dev
```

Run `npm run build` to type-check and create the static site in `dist`. Serve it on localhost or over HTTPS. The PDF renderer and bundled fonts are loaded on demand.

## Workflow

- The interface follows your system theme until you choose Light or Dark in the sidebar or use the mobile header switch. The preference is saved across tabs and visits. The invoice preview and exported pages stay white in both themes.
- Set a business profile, currency, template and default payment terms in Settings. Each saved invoice retains a snapshot of its details.
- The workspace starts empty. Add clients and products directly or save them through invoices. Changes in the directories do not change old invoices.
- Save incomplete work with Save draft. Select Unpaid or Paid to finalize a draft. An unpaid balance past the due date appears as Overdue. Marking a record Paid settles the full total.
- Summary cards use the selected issue-date period and currency. Outstanding includes overdue balances. Paid includes partial payments. Table filters are independent of the summary.
- Item discounts are percentages. The overall discount is allocated across discounted line amounts before item tax. Shipping is untaxed. Rounding uses half-up at currency precision. Line totals include both discounts and tax.
- Storage is local to this browser and origin. There is no account, server sync or automatic backup. Clearing site data removes records. Download PDFs and export CSV regularly. CSV is a summary, not a restorable database backup.

## Verification

```sh
npm test
npx playwright install chromium
npm run smoke
node smoke.mjs chromium light
```

The smoke test builds the app and runs Chromium in a fresh profile against a temporary local preview server. It verifies the directory workflow, empty states, A4 output for all five templates, validation, saved branding, invoice management, filters, CSV export, workspace migration, multi-page preview and responsive widths. To run the same suite in other engines, install them with `npx playwright install firefox webkit` and run `node smoke.mjs firefox` and `node smoke.mjs webkit` after building.

