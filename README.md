# Relay — Morning briefing

Use Node 22.14+ with npm. In this directory run `node run.mjs`. It installs locked dependencies on first run and starts Next.js on loopback. Open the URL printed in the terminal. No keys or database required.

Run `node --test tests/report.test.mjs` for analytics checks. For production after installing dependencies, use `node node_modules/next/dist/bin/next build --webpack` followed by `node node_modules/next/dist/bin/next start`.

## Reading the dashboard

The full 30 days open by default. The headline compares the latest seven days with the previous seven, shortening both windows equally for selections under 14 days. Inspect a service to filter everything. Search only narrows the breakdown. Tap a daily mark for its value.

## Implementation

The App Router page and GET /api/usage share lib/data.js. Both are prerendered from the supplied snapshot to avoid a client request on first load. Rebuild after replacing the JSON. The API returns normalized rows and cleanup notes. Client-side filtering and comparisons in lib/report.mjs run over 239 records. No external monitoring service is involved.

- usage.mjs keeps the first record per date, normalized service and region. The Oct 12 payments duplicate is dropped. Oct 19 Payments-API conflicts with an existing payments record. We exclude that row without guessing that it belongs to the absent web-gateway.
- Two unknown p95 readings stay null. The negative Search charge on Oct 9 may be a credit. It is excluded from reported spend pending confirmation. Valid fields remain usable. Cost sums use integer cents.
- Traffic-weighted error rate is errors divided by requests. Missing days are excluded from totals and block comparisons. The daily peak is the maximum reported service p95. A global percentile cannot be recovered from these aggregates.
- Each service has one region in this sample. Error rate must rise by at least 25% relative and 0.25 percentage points absolute. The median of daily p95 readings must rise by at least 30% and 100 ms for a latency flag. Either qualifies. Missing latency suppresses only that comparison. Services triggering both rank first, then by error rate increase.
- These are screening thresholds. I would replace them with service-specific objectives agreed with operations and validate against incident history before alerting anyone.

The design board and theme.css document the Paper & Ink visual system.
