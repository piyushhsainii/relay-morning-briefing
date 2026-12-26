import { summary, change } from "../usage.mjs";
export const number = (n) => (n == null ? "—" : n.toLocaleString("en-US"));
export const percent = (n) => (n == null ? "—" : n.toFixed(2) + "%");
export const money = (n) =>
  n == null
    ? "—"
    : n.toLocaleString("en-US", { style: "currency", currency: "USD" });
export const dateLabel = (d) =>
  new Date(d + "T12:00Z").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
export const title = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const metrics = {
  rate: ["Error rate", percent],
  latency: ["Peak p95", (v) => (v == null ? "—" : number(v) + " ms")],
  requests: ["Requests", number],
  cost: ["Cost", money],
};

function median(values) {
  if (!values.length || values.includes(null)) return null;
  const a = values.slice().sort((x, y) => x - y);
  return (a[Math.floor(a.length / 2)] + a[Math.floor((a.length - 1) / 2)]) / 2;
}
function analyze(name, rows, dates) {
  const index = new Map(rows.map((r) => [r.date, r]));
  const series = dates.map((d) => index.get(d));
  const trend = change(rows, dates);
  const window = trend?.days || 0;
  const latencies = series.map((r) => r?.p95_ms ?? null);
  const previous = window
    ? median(latencies.slice(-2 * window, -window))
    : null;
  const recent = window ? median(latencies.slice(-window)) : null;
  return {
    name,
    ...summary(rows),
    requests: rows.length ? summary(rows).requests : null,
    series,
    trend,
    previous,
    recent,
    latency: latencies.at(-1),
    partial: series.some((r) => r?.cost_usd == null),
  };
}
export function report(rows, dates, names) {
  const selected = rows.filter(
    (r) => names.includes(r.service) && dates.includes(r.date),
  );
  const groups = names.map((n) =>
    analyze(
      n,
      selected.filter((r) => r.service === n),
      dates,
    ),
  );
  const comparisons = groups
    .filter((g) => g.trend)
    .sort((a, b) => b.trend.delta - a.trend.delta);
  const comparison = {
    compared: comparisons.length,
    higher: comparisons.filter((g) => g.trend.delta > 0).length,
  };
  const daily = dates.map((date, i) => {
    const records = groups.map((g) => g.series[i]).filter(Boolean);
    const values = records.map((r) => r.p95_ms).filter((v) => v != null);
    const latency = values.length ? Math.max(...values) : null;
    return {
      date,
      ...summary(records),
      requests: records.length ? summary(records).requests : null,
      latency,
      latencyServices:
        latency == null
          ? []
          : records.filter((r) => r.p95_ms === latency).map((r) => r.service),
      missingLatency: values.length < names.length,
      partial: records.length < names.length,
      missingCost: records.some((r) => r.cost_usd == null),
    };
  });
  return {
    groups,
    // Show the largest increase, or the largest decline if no rate rose.
    observation: comparison.higher ? comparisons[0] : comparisons.at(-1),
    comparisons,
    daily,
    comparison,
    total: summary(selected),
    count: selected.length,
    partial: groups.some((g) => g.partial),
  };
}
