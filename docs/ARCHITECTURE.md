# Architecture and analytical contracts

## Execution and storage

React and TypeScript render the application. The same domain modules run in the full app, standalone demo, tests and example file builder. SVG draws the waterfall and sparklines. All fonts, icons and client dependencies are bundled.

The standard server uses Express and Node's SQLite driver. The versioned migration creates workspaces, records, definitions and departments. Workspaces store revisioned JSON metadata including decisions, evidence IDs, tasks, event history, saved views, learned exact-match rules, mappings and import logs. Rows live in a separate table keyed by workspace and a stable composite identity. A department, table and ID identify a row, with the month also included for retention snapshots. The selected reporting period and active workspace are browser preferences.

A write begins an immediate SQLite transaction and checks the caller's revision. Metadata-only changes avoid rewriting business rows. A data change replaces the workspace row set in the same transaction. Constraint failures roll back. Each import stores changed IDs and prior rows for reverse-order undo. The browser-only adapter uses an IndexedDB read/write transaction, checks the revision, and persists the whole workspace. It never writes to the server API.

| Route | Responsibility |
| --- | --- |
| GET /api/workspaces | Workspace names and key availability |
| GET /api/state/:id | Read or initialize demo and empty workspaces |
| PUT /api/state/:id | Validate and persist a changed snapshot or metadata |
| POST /api/reset | Archive a demo with imports and create a fresh seed |
| POST /api/analyze/:id | Load cited records by ID, classify excerpts after consent, verify output |
| POST /api/mapping | Suggest destinations for unresolved headers after consent |

The server limits request size, accepts writes with a custom same-origin request header and JSON content, and never puts provider credentials in client code. It is a trusted single-user application. It has no multi-tenant identity boundary.

## Ingestion

ExcelJS creates and reads real XLSX files. Papa Parse handles UTF-8 delimited text and fflate writes CSV bundles. The importer bounds the archive and worksheets, inspects XLSX directory metadata, rejects macro and external-link parts, and disallows formula cells. It does not evaluate formulas. Generated exports escape potentially executable cell prefixes. Text is rendered as React text.

Field matching uses canonical spelling, normalization, aliases and then human review. Saved mappings are scoped by department and sheet shape. The optional model receives unresolved column names and the schema, never sample cells for mapping. All model suggestions still need review.

Validation checks type, date chronology, required fields, categorical values, currencies, stage order, references, duplicate IDs and plan coverage. Custom market, product, segment and vertical names trigger review warnings so new companies can add categories. Sales plans and finance budgets are separate records. Uploaded file names are retained as source labels. Example sheets are excluded.

## Four analytical functions

1. **Performance analysis** computes comparable department KPIs, deviations, growth and grouped contributions. The explorer ranks siblings by adverse variance, switching to delayed exposure where sales targets cannot be allocated. Users can change dimension order or follow a different branch. The business scope of each metric stays visible.
2. **Evidence analysis** extracts reasons from source text and assigns categories with local rules or explicit reviewer corrections. Optional model requests send at most 60 IDs and up to 1,000 characters of notes per record. The system prompt treats these as untrusted input. Structured JSON and Zod enforce output shape. The verifier retains only known categories, in-scope IDs and exact substrings. The model cannot invoke tools, calculate KPIs or mutate records.
3. **Dependency verification** uses explicit opportunity and ticket references and named dependencies. A blocked feature in the same market, product and month can generate a separately labeled inferred link. Shared exposure is not added across overlapping paths. Direct links are evidence of an association, not proof of cause.
4. **Briefing generation** formats deterministic findings, sources, comparisons and next steps into the web preview, PDF, Excel and CSV. CSV contains underlying rows. The Excel report adds narrative tables and source records. Reports use the report screen's period and market, with department or investigation scope where selected.

## Calculation details

| Measure | Rule |
| --- | --- |
| Revenue | Sum EUR Deal_Value for won opportunities. Targets are counted once at plan grain. |
| Variance | Actual minus target. Percentage variance uses target as denominator. |
| Net share | Child variance divided by parent variance. Offsetting gains can have negative shares. |
| Gross loss share | Negative child variance magnitude divided by the sum of all negative magnitudes. |
| Delayed exposure | Face value of unique open deals with a delay reason or an overdue expected close. |
| Weighted pipeline | Sum of deal value multiplied by known probability for open deals. |
| Revenue at risk | Probability-weighted value of the delayed subset with known probabilities. |
| Conversion | Distinct won deals divided by decided deals. History-based stage conversion counts distinct IDs entering the next stage. |
| Marketing and product | Total qualifying outcomes divided by total eligible volume. Targets are weighted by eligible volume. |
| Processing and costs | Lower is better. Achievement uses target divided by actual. |
| Support | Tickets meeting their SLA divided by measured tickets. The workspace objective is 95%. |
| Anomalies | A descriptive flag beyond two historical population standard deviations with at least four historical observations. |

The default month is the latest complete UTC month at seed creation. Monthly plans are not prorated for partial ranges. Missing or partial plan coverage suppresses a comparison. Zero denominators produce no percentage. A range-based scoring helper is tested, though none of the seven baseline department KPIs uses a range. Records with fewer than five observations are flagged for caution. A correction can optionally be reused for the same delay reason. It does not train a model.
