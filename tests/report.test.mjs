import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { clean, summary } from "../usage.mjs";
import { report } from "../lib/report.mjs";

const { rows, notes } = clean(
  JSON.parse(readFileSync(new URL("../service-usage.json", import.meta.url))),
);
const dates = [...new Set(rows.map((r) => r.date))];
const names = [...new Set(rows.map((r) => r.service))];
test("conflicting payments entry and duplicate removed without inventing gateway data", () => {
  assert.equal(rows.length, 239);
  assert.equal(notes.length, 6);
  assert.equal(rows.filter((r) => r.date === "2026-10-19").length, 7);
  assert.equal(names.length, 8);
  assert.equal(rows.filter((r) => r.p95_ms === null).length, 2);
  assert.equal(rows.filter((r) => r.cost_usd === null).length, 1);
});
test("rates use traffic weights and missing spend is unknown", () => {
  const totals = summary([
    { requests: 900, errors: 0, cost_usd: null },
    { requests: 100, errors: 10, cost_usd: null },
  ]);
  assert.equal(totals.rate, 1);
  assert.equal(totals.cost, null);
});
test("Search has the largest error-rate increase", () => {
  const { comparisons, total } = report(rows, dates, names);
  assert.equal(total.requests, 44229319);
  assert.equal(total.cost, 16713.25);
  assert.equal(comparisons[0].name, "search");
  assert.equal(comparisons[0].recent, 1102);
});
test("incomplete periods are excluded", () => {
  assert.equal(report(rows, dates, ["web-gateway"]).comparisons.length, 0);
  assert.equal(report(rows, dates.slice(-1), names).comparison.compared, 0);
});
test("even a one-request difference counts and equal rates do not", () => {
  const sample = dates.slice(0, 2).map((date, i) => ({
    date,
    service: "example",
    requests: 100000,
    errors: 100 + i,
    p95_ms: 30,
    cost_usd: 1,
  }));
  const result = () =>
    report(sample, dates.slice(0, 2), ["example"]).comparison;
  assert.deepEqual(result(), { higher: 1, compared: 1 });
  sample[1].errors = 100;
  assert.deepEqual(result(), { higher: 0, compared: 1 });
});

test("observations follow the service and date selection", () => {
  const full = report(rows, dates, names).observation;
  assert.equal(full.name, "search");
  assert.equal(full.trend.delta.toFixed(2), "1.85");
  const reports = report(rows, dates, ["reports"]).observation;
  assert.equal(reports.name, "reports");
  assert.ok(reports.trend.delta < 0);
  assert.equal(report(rows, dates.slice(-7), names).observation.trend.days, 3);
  assert.equal(report(rows, dates.slice(-1), names).observation, undefined);
  assert.equal(report(rows, dates, ["web-gateway"]).observation, undefined);
});
test("daily maximum follows service and date filters, without backfilling missing p95", () => {
  const last = report(rows, dates, names).daily.at(-1);
  assert.equal(last.latency, 1389);
  assert.deepEqual(last.latencyServices, ["search"]);
  assert.equal(report(rows, dates, ["reports"]).daily.at(-1).latency, 1022);
  const missing = report(rows, dates.slice(0, 15), ["auth-api"]).daily.at(-1);
  assert.equal(missing.latency, null);
  assert.deepEqual(missing.latencyServices, []);
  assert.ok(
    report(rows, dates.slice(0, 15), names).daily.at(-1).missingLatency,
  );
});
