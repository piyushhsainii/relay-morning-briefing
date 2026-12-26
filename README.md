# Relay — Morning briefing

[Open the live dashboard](https://relay-morning-briefing.vercel.app) · [View the usage API](https://relay-morning-briefing.vercel.app/api/usage)

Relay helps an operations lead decide which service to investigate first. It covers eight services from October 1–30, 2026. Built with Next.js, React and Codex using the [assignment dataset](https://hiring.id8devhub.com/datasets/service-usage.json).

## Run locally

Use Node.js 22.14 or newer with npm. From the repository root, run

```sh
node run.mjs
```

The first run downloads the locked dependencies with `npm ci`. Open the loopback URL printed in the terminal. No database, API keys or environment file needed.

## What to look for

Start with **Search**. Its error rate rose from 0.84% on October 17–23 to 2.70% on October 24–30. The increase is 1.85 percentage points using unrounded values. Search also recorded the highest p95 on October 30 at 1,389 ms.

| Metric | How to read it |
| --- | --- |
| Error rate | Total errors divided by total requests across the selection. The ring shows one segment per comparable service. Orange means its error rate rose. |
| Highest p95 latency | Highest available service p95 on the last selected date. The daily summaries cannot produce a global percentile. A missing last-day reading stays blank. |
| Reported cost | Sum of valid charges in integer cents. An asterisk marks a partial service total. |

The observation ranks error-rate changes across the last two equal periods in the selection, up to seven days each. For a seven-day selection it compares the last three days with the preceding three. Services missing a day in either period are excluded. If no rate rose, the card shows the largest decline or reports no change. These are measured differences, with no assumed alert thresholds.

Use the service and date filters to update the dashboard. Desktop rows toggle the service filter. Mobile uses the filter beside search. Search narrows just the breakdown. Desktop sparklines use each service’s own scale. The heatmap uses a shared scale, with a cross for missing data. On mobile, drag along the strip inside a service card to inspect a date.

## API and cleanup

The browser requests `GET /api/usage` and offers a retry on failure. The [route](app/api/usage/route.js) serves `{ rows, notes }` from the supplied snapshot. Next.js generates the response at build time. Rebuild after changing the data. [Cleanup](usage.mjs) runs before [filtering and comparisons](lib/report.mjs).

The 241 source records yield 239 usable records and six cleanup notes.

- Service names are lowercased. For each date, service and region, the first row wins. One exact payments duplicate on October 12 was removed.
- On October 19, `Payments-API` conflicts with an earlier payments entry. The conflicting entry was excluded. There is no confirmed `web-gateway` record for that day, so no traffic was reassigned or estimated.
- Missing p95 values for media-resize on October 5 and auth-api on October 15 stay null. Other fields remain usable.
- Search’s negative October 9 charge could be a credit. Its cost is excluded pending confirmation. The remaining reported spend totals $16,713.25.

## Verification

Run the data tests with `node --test tests/report.test.mjs`. They cover cleanup, weighted rates, comparison windows, filtering and missing latency. To verify the API manually, open `/api/usage` on the running server and compare the row count above. Filter to Reports and check that October 30 shows 1,022 ms. Reset to restore all eight services.

For a production build after installation, run `node node_modules/next/dist/bin/next build --webpack` followed by `node node_modules/next/dist/bin/next start`. Set `SITE_URL` to the public origin before building for deployment if the hosting platform does not provide a Vercel domain.

## Deployment

Vercel watches the GitHub repository’s `main` branch. Each push triggers a production build. A successful build updates [the live dashboard](https://relay-morning-briefing.vercel.app) and its API together.

## What I would change next

I would add a reconciliation view for conflicting records. An operator could inspect both October 19 entries side by side and confirm the correct service before updating the totals. The current first-row rule depends on input order.
