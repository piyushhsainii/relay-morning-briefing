# Relay — Morning briefing

Relay helps operations leads decide which service to investigate first. It shows 30 days of error rates, latency and spending across eight services.

**[Open the dashboard](https://relay-morning-briefing.vercel.app)** · [View the API](https://relay-morning-briefing.vercel.app/api/usage) · [Source data](service-usage.json)

## Run locally

With Node.js 22.14+ and npm, run this from the repository root.

```sh
node run.mjs
```

The first run installs dependencies. Open the URL printed in the terminal. No API keys or database required.

## What to look for

**Search** had the largest rise in error rate, from **0.84%** on October 17–23 to **2.70%** on October 24–30. It also had the highest p95 latency on October 30 at **1,389 ms**.

[![Relay dashboard showing the Search error-rate increase, service breakdown and daily heatmap](docs/dashboard.png)](https://relay-morning-briefing.vercel.app)

Filter by service or date to update all three metrics. Search narrows the table only. On mobile, drag across a service’s heatmap to see daily values.

| Metric | Calculation |
| --- | --- |
| Error rate | Total errors divided by total requests |
| Highest p95 latency | Highest reported service p95 on the final selected date |
| Reported cost | Sum of available charges in USD. An asterisk marks a partial total. |

[Observations](lib/report.mjs) compare the two most recent equal periods, up to seven days each. Services with missing days in either period are skipped.

## Data handling

The Next.js [API](app/api/usage/route.js) serves **239 of 241 records** and includes [cleanup notes](usage.mjs).

- Lowercased service names and removed one duplicate payments record.
- Kept the first of two conflicting payments entries on October 19. The missing web-gateway record stays missing.
- Left two missing p95 readings blank and kept the other measurements.
- Excluded a negative Search charge pending confirmation that it was a credit.

## Tests

```sh
node --test tests/report.test.mjs
```

Seven tests cover cleanup, calculations, filters and incomplete data.

## What I’d change next

I’d let operators compare conflicting records side by side and choose the correct entry. Today, the result depends on which row appears first.
