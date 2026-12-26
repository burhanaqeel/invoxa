# Invoxa

Create invoices, preview A4 PDFs, and track payments in your browser. Invoxa is a single-user app built with React and TypeScript. It runs without an account, a database server, or API keys.

**[Try the live demo](https://burhanaqeel.github.io/invoxa/)**. Your invoices are saved in your own browser and are not uploaded.

![React](https://img.shields.io/badge/React-20232A?style=flat&logo=react&logoColor=61DAFB) ![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat&logo=typescript&logoColor=white) ![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat&logo=vite&logoColor=white) [![License: ISC](https://img.shields.io/badge/license-ISC-blue?style=flat)](LICENSE) [![Tests](https://github.com/burhanaqeel/invoxa/actions/workflows/tests.yml/badge.svg)](https://github.com/burhanaqeel/invoxa/actions/workflows/tests.yml)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/dashboard-dark.png">
  <img src="docs/images/dashboard-light.png" alt="Invoxa dashboard with totals for invoiced, paid, outstanding and overdue amounts above a searchable invoice list">
</picture>

*The screenshots use fictional billing details. A new workspace starts empty.*

## Quick start

Install [Node.js 24](https://nodejs.org/en/download) with npm and use a current browser.

```sh
git clone https://github.com/burhanaqeel/invoxa.git
cd invoxa
npm ci
npm run dev
```

Open the local URL printed by Vite, usually [http://localhost:5173](http://localhost:5173).

> [!IMPORTANT]
> Invoxa saves records in your browser’s local storage. Use the same browser profile and URL to return to your workspace. Changing the hostname or port opens a separate workspace. Clearing site data deletes saved records. Keep copies of important PDFs. CSV exports contain summaries and cannot restore the workspace.

## Invoice editor

1. In **Settings**, add your business details and logo. Choose a default currency, template, and payment terms.
2. Select **New invoice**. Enter a client, add products or services, and adjust quantities, discounts, tax rates, and shipping.
3. Choose **Modern**, **Minimal**, **Corporate**, **Elegant**, or **Creative**. The preview renders the same A4 document you can print or download.
4. Choose **Save draft** to finish later, or **Save invoice** to keep the completed record. Record partial payments under **Amount paid** or use **Mark paid** to settle the balance.

<details>
<summary>See the editor and live PDF preview</summary>

![Dark-mode invoice editor beside a white A4 preview with two line items and the balance due](docs/images/editor.png)

</details>

## Managing invoices

- **Dashboard:** Review totals by issue date and currency. Paid includes partial payments, outstanding includes overdue balances, and drafts are excluded. Currencies stay separate.
- **Invoices:** Search by client or invoice number, filter by date or status, and edit, duplicate, or delete records. Select rows to export a subset, or export all matching invoices.
- **Clients and products:** Reuse billing details, prices, and tax rates. Directory edits leave saved invoices unchanged.

### How totals work

Invoxa applies each line’s discount, distributes the overall discount across the remaining amounts, and then calculates each line’s tax. Shipping is added afterward. Amounts use decimal arithmetic and round half up to the currency’s precision.

For example, a $500 invoice with a 10% overall discount and 10% tax comes to $495 before shipping. Add $10 shipping and subtract a $100 payment, and **$405 remains due**.

## Development

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm test` | Run calculation, validation, and data migration tests |
| `npm run build` | Type-check the app and build the static site in `dist/` |
| `npm run preview` | Serve the latest build locally |
| `npm run smoke` | Build and run the Chromium browser tests |
| `npm run format` | Format the source and tests with Prettier |

Install Chromium once with `npx playwright install chromium` before running the browser tests. See [CONTRIBUTING.md](CONTRIBUTING.md) for the full browser and theme matrix.

To self-host, serve the contents of `dist/` at the root of an HTTPS origin. For a subfolder, build with `npm run build -- --base=/folder/`. The app generates PDFs on the device. Hosting the site does not sync invoices between browsers or provide backups.

## Built with

React, TypeScript and Vite, with pdfmake for PDF output, PDF.js for previews and decimal.js for money math. Browser tests use Playwright.

## Contributing

[Report a bug or suggest a feature](https://github.com/burhanaqeel/invoxa/issues/new/choose), or read the [contribution guide](CONTRIBUTING.md) to get started. Please use fictional invoice details in public reports and screenshots.

## License

ISC. See [LICENSE](LICENSE).
