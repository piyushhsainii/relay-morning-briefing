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
test("full report identifies both search regressions", () => {
  const { total, flagged } = report(rows, dates, names);
  assert.equal(total.requests, 44229319);
  assert.equal(total.cost, 16713.25);
  assert.deepEqual(
    flagged.map((g) => g.name),
    ["search"],
  );
  assert.ok(flagged[0].slow && flagged[0].failing);
});
test("incomplete comparisons are skipped", () => {
  assert.equal(report(rows, dates, ["web-gateway"]).groups[0].trend, undefined);
  assert.equal(report(rows, dates.slice(-1), names).flagged.length, 0);
});
