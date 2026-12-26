export function clean(raw) {
  const rows = [],
    notes = [],
    seen = new Set();
  for (const row of raw) {
    const key = [row.date, row.service.toLowerCase(), row.region].join("/");
    const label = row.date + " · " + row.service;
    if (seen.has(key)) {
      notes.push(
        label +
          (rows.some((r) => JSON.stringify(r) === JSON.stringify(row))
            ? " — exact duplicate removed."
            : " — conflicting entry excluded. Kept the first record."),
      );
      continue;
    }
    seen.add(key);
    const copy = { ...row, service: row.service.toLowerCase() };
    if (copy.cost_usd < 0) {
      notes.push(
        label +
          " — negative cost ($" +
          row.cost_usd +
          ") excluded pending confirmation of a credit.",
      );
      copy.cost_usd = null;
    }
    if (copy.p95_ms == null) notes.push(label + " — missing p95 left blank.");
    rows.push(copy);
  }
  const services = new Set(rows.map((r) => r.service));
  for (const date of new Set(rows.map((r) => r.date))) {
    for (const name of services) {
      if (!rows.some((r) => r.date === date && r.service === name))
        notes.push(
          date + " · " + name + " — no record. No traffic or cost estimated.",
        );
    }
  }
  return { rows: rows.sort((a, b) => a.date.localeCompare(b.date)), notes };
}

export function summary(rows) {
  const sum = (field) => rows.reduce((n, r) => n + r[field], 0);
  const requests = sum("requests"),
    errors = sum("errors");
  const costs = rows.filter((r) => r.cost_usd != null);
  const cents = costs.reduce((n, r) => n + Math.round(r.cost_usd * 100), 0);
  return {
    requests,
    errors,
    rate: requests ? (errors / requests) * 100 : null,
    cost: costs.length ? cents / 100 : null,
  };
}

export function change(rows, dates) {
  const days = Math.min(7, Math.floor(dates.length / 2));
  if (!days) return;
  const period = (range) => rows.filter((r) => range.includes(r.date));
  const current = period(dates.slice(-days));
  const previous = period(dates.slice(-2 * days, -days));
  if (current.length !== days || previous.length !== days) return;
  const before = summary(previous).rate,
    after = summary(current).rate;
  if (before == null || after == null) return;
  return { days, before, after, delta: after - before };
}
