# SignalScope

SignalScope investigates business performance from the monthly plan down to individual records. Northstar Systems and its records are fictional. This independent interview project contains no employer or interviewer's business data.

Start with [the three-minute walkthrough](docs/DEMO.md). See [architecture and calculation rules](docs/ARCHITECTURE.md) and [verification and limitations](docs/VERIFICATION.md).

## Run the full application

Use Node.js 24 and npm. No separate database installation, API key or external services are required. Run these commands from the directory containing package.json.

```sh
npm ci
cp .env.example .env
npm run build
npm start
```

Open [localhost on port 3000](http://127.0.0.1:3000). On Windows, copy .env.example to .env in the file manager instead of using cp. The supplied .env.example uses loopback. With no .env, the server listens on all interfaces for the managed Cloud preview. Keep it behind trusted access. It has no application login.

The server applies db/001.sql, opens db/signalscope.sqlite, and seeds Northstar on first access. Use **Settings → Reset demo workspace** to regenerate it. A reset preserves an imported demo in a separate archive. Use the organization selector to open **My workspace** for your own tests. The demo and empty workspace use different record sets. No real files are bundled. The database is intentionally excluded from the source archive.

For development use `npm run dev`. It serves the React client and API together. For a build served by Node, use `npm run build` again after changing the client.

## Browser-only options

The private hosted demo and standalone HTML build use the same React UI and calculation modules with IndexedDB. They have no server database or external AI access. Records stay in the current browser profile and origin. Each person starts with a fresh seed. Download generated reports or exports before clearing browser storage. The standalone HTML file contains only code, fonts and a synthetic generator. Sending a copy of the file does not send records stored by the browser.

```sh
npm run offline
npm run samples
npm run test:offline
```

The standalone build is offline/index.html. Open it in a modern browser that permits local file storage. If local files are blocked, run `python3 -m http.server 4179 --bind 127.0.0.1 --directory offline` and visit http://127.0.0.1:4179. This serves only the generated artifact. The separate `npm run site` command produces a browser-only static distribution in dist. Rebuild the normal client before starting the Node application if you have run that command.

## Import files

1. Download an Excel template from **Template Library** or use a UTF-8 CSV. The Data Dictionary identifies required columns. Teal workbook headers are required. Only populated business sheets are ingested. CSV bundles must be extracted first.
2. Select the department and check the detected table for each sheet. Upload the relevant CSV for each table separately, or use one XLSX for an atomic multi-table import. Save mappings to reuse them when the same headers recur.
3. Review the matched destinations and sample values. Resolve review items, missing IDs and invalid values. Download the issue CSV for an annotated copy. Blocking rows cannot enter the workspace. Warnings are retained. The final confirmation accepts only valid rows.
4. Append skips existing IDs. Update replaces matched rows in full and inserts new IDs. Replace removes the selected month only from tables represented by valid rows. It requires a batch without rejected rows. Check the impact, then commit.
5. The results page recalculates the selected period. **Data Imports** shows the import log and offers undo for the latest outstanding batch. Undo later batches first.

Enter money in EUR. Both 1234.56 and 1.234,56 are accepted. Supply dates as ISO dates or DD.MM.YYYY and reporting months as YYYY-MM. Probability, adoption and qualification targets use fractions or percentages such as 0.3 or 30%. Use stable unique IDs. Customers use a customer ID and reporting period pair. Supply monthly plans once per allocation.

## Optional model review

Configure OPENAI_API_KEY only in the server environment and optionally set OPENAI_MODEL to a compatible structured-output chat model. Restart the server. An explicit one-time consent dialog precedes each request for evidence classification or ambiguous header suggestions. Normal analysis remains local. The **Integrations** page reports the configured mode. A configured key is not a successful model call. No live model or data connector is required for the interview.

## Commands

| Command | Purpose |
| --- | --- |
| npm run check | TypeScript check |
| npm test | Business logic, ingestion, persistence and fallback tests |
| npm run build | Type check and build the full client |
| npm run e2e | Chromium scenarios against an isolated in-memory SQLite server on port 3177 |
| npm run samples | Generate samples, department workbooks, CSV equivalents and example management reports |
| npm run offline | Bundle a standalone browser application |
| npm run test:offline | Exercise the bundled file without network access after generating samples |

Playwright uses /usr/bin/chromium if present. Otherwise install its browser with `npx playwright install chromium`. The end-to-end suite expects a current production build. Shell variable assignments in the test server configuration and site build use POSIX syntax. Use Linux, macOS or WSL.

## Project map

- **src** contains the React navigation, overview, explorer, investigation and task views, ingestion wizard, reports and storage adapter.
- **shared** contains the deterministic generator, record contracts, analytical engine, file validation, templates and report writers.
- **server** contains the API, optional model adapter and SQLite repository.
- **db**, **scripts** and **tests** contain the migration, artifact builders and verification suites.
- **licenses** contains the Inter and Liberation Sans redistribution notices.
