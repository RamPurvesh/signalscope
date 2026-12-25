# Verification and limitations

## Reconciliation

The delivered sample pack uses November 2026. A fresh seed in a future month anchors to that installation's latest complete month. The values and business scenario are deterministic for a given anchor. Generated timestamps and relative action due dates use the current clock.

The seed contains 3,478 opportunities, 754 support tickets, 1,440 operational cases, 96 campaigns, 138 product entries, 96 finance transactions and 96 requisitions. Targets, stage transitions, budgets and customer snapshots bring the total to 14,254 rows.

| Sales vertical | Plan | Closed won | Variance | Net shortfall share |
| --- | ---: | ---: | ---: | ---: |
| Enterprise Sales | €400,000 | €420,000 | +€20,000 | −20% |
| SME Sales | €250,000 | €245,000 | −€5,000 | 5% |
| Channel Partnerships | €250,000 | €130,000 | −€120,000 | 120% |
| Account Management | €100,000 | €105,000 | +€5,000 | −5% |
| Total | €1,000,000 | €900,000 | −€100,000 | 100% |

Italy contributes €90,000 of the channel gap, Spain €25,000 and Austria €5,000. Germany meets its channel plan. The 30 delayed Italian deals have €184,000 face value. Their reasons divide into 12 documentation, 8 compatibility, 6 compliance and 4 sandbox cases. The update closes 15 of them and adds €90,000 to actuals. Exposure falls to €94,000. The leading channel shortfall moves to Spain.

## Automated checks completed

- Eleven domain tests passed. They cover deterministic seeding, reconciliation, weighted and inverse scoring, range scoring, zeros, absent and partial plans, evidence references, alternate datasets, stage chronology, European file formats, templates from all seven departments, duplicates, append, update, replace, rollback, unsafe formulas, unsupported AI output, offline fallback, stale revisions and SQL transaction rollback.
- Six Chromium scenarios passed against a production build and isolated SQLite database. They cover all 13 primary pages, period presets and a custom range, command search, filters, table sorting, drill-down, saved views, evidence, dependency paths, reviewer decisions, owners, action creation and status, Kanban, Excel and CSV ingestion, rejected-row export, refresh, undo, demo reset and report downloads. The scenarios check browser exceptions and error-level console messages. They are representative journeys, not exhaustive tests of every possible button state.
- A separate disconnected Chromium scenario passed for the standalone HTML bundle, including recovery upload, reload, PDF download, reset and access to archived imports. Managed Chromium blocked direct file URLs. Playwright fulfilled the HTML from memory at a local origin with network access disabled.
- Screenshots were captured across the primary pages and detailed flows. Overview checks ran at widths 390, 1024, 1280, 1440 and 1920. Wide tables scroll inside their panels at narrow widths. The dashboard department table fit at 1280, 1440 and 1920. The sample PDF was rendered and reviewed across two A4 pages. The sample Excel report was read back with its source sheet.
- Node 24, npm clean installation, TypeScript, Vite production build and npm audit were checked. The audit returned zero known vulnerabilities at verification time. ExcelJS uses overrides for its unzipper and uuid dependencies.
- The private browser-only Site received a successful deployment status. The managed Sites preview relay could not start, so an interactive hosted-origin check remains unverified. Local Chromium tests and the disconnected bundle check were independent of that relay.
- No live provider credentials were supplied. The local analysis path, schema rejection, unsupported citations and service failure were tested. Live model accuracy, provider latency, semantic mapping output and external CRM or ERP synchronization were not verified.

## Operating limits and next steps

This is a working interview and evaluation application for one trusted operator. It is not approved for multi-user production or sensitive business data.

- Add identity, tenant authorization, role controls, encryption and backup policy before opening the Node service to untrusted clients. Business validation runs in the client. A production backend should independently revalidate the complete domain contract. The event history is operational history, not a tamper-proof audit ledger.
- The browser demo uses origin-specific storage. It does not sync across devices, and clearing site storage removes local records. The Node application reads whole workspace snapshots and rewrites business rows on import. The server request limit is 30 MB. Browser storage and available memory may constrain smaller batches. Large imports need streaming, staged server-side checks and incremental aggregation.
- Guardrails include an 8 MB input limit, declared XLSX expansion cap, restricted sheet dimensions and formula rejection. These are not a malware scanner. For public ingestion, isolate the parser, add independent resource limits and a file-scanning service.
- EUR only. Custom layouts still require stable identifiers, sufficient business fields and human confirmation. XLSX is the atomic multi-table route. Roles, owner suggestions, thresholds, stage order and KPIs are predefined. Blank cells on an updated row replace prior values. Undo applies in reverse import order. Historical import logs retain up to 100 issue messages per batch.
- Aggregation uses the stored reporting cohort. Open snapshots may remain in historical months even after separate later opportunities arrive. Sub-month filters use the chosen record date or the first day for month-only records. Monthly targets do not apply to a partial month. Time comparisons use equal calendar blocks for full months and equal days otherwise.
- The tree expands a focused path with sibling comparison and a table alternative. The maximum initial sibling list is 20. Automated selection is a deterministic ranking within the chosen hierarchy. A sparse or incomplete plan can obscure the true biggest driver. Historical stage conversion depends on chronological event coverage.
- Investigation categories are recalculated from data. Decisions are keyed by issue type, period and subject. Activity and task links use the issue family ID. Use the activity history to look up past decisions when a finding falls out of the selected period. Detailed dependency matching is strongest on the sales side. Further work could support a general relationship registry and explicit evidence versioning.
- Suggested owners and follow-up dates are prompts for review. A recurring association or observed improvement does not identify a causal effect. Reviewers should verify individual notes and the comparability of samples. AI classifications are optional suggestions. Reviewer corrections can create exact-match rules. They do not train a model.
