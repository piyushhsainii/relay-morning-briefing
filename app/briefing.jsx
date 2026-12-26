"use client";
import { useState, useRef, useMemo } from "react";
import {
  ArrowUpRight,
  CalendarDays,
  ChevronDown,
  Database,
  Layers,
  ArrowRight,
  Search,
  X,
  TrendingUp,
} from "lucide-react";
import {
  report,
  number,
  money,
  percent,
  title,
  dateLabel,
  metrics,
} from "../lib/report.mjs";
import { Plot, Mini, Matrix } from "./charts";

function Breakdown({ groups, inspect }) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("rate");
  const [asc, setAsc] = useState(false);
  const visible = groups
    .filter((g) => g.name.includes(query.trim().toLowerCase()))
    .sort((a, b) => {
      if (a[sort] == null) return b[sort] == null ? 0 : 1;
      if (b[sort] == null) return -1;
      return (
        (asc ? 1 : -1) *
        (sort === "name" ? a.name.localeCompare(b.name) : a[sort] - b[sort])
      );
    });
  const fields = {
    name: "Service",
    requests: "Requests",
    rate: "Error rate",
    latency: "Latest p95",
    cost: "Cost",
  };
  return (
    <section>
      <div className="line">
        <h2>Service breakdown</h2>
        <label className="control">
          <Search size={16} />
          <input
            type="search"
            aria-label="Search services"
            placeholder="Search services"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      </div>
      <div className="record headings">
        {Object.entries(fields).map(([k, v]) => (
          <button
            key={k}
            onClick={() => {
              setAsc(sort === k ? !asc : k === "name");
              setSort(k);
            }}
          >
            {v}
            {sort === k ? (asc ? " ↑" : " ↓") : ""}
          </button>
        ))}
      </div>
      {visible.map((g) => (
        <button className="record" key={g.name} onClick={() => inspect(g.name)}>
          <strong>{g.name} ↗</strong>
          {Object.keys(fields)
            .slice(1)
            .map((k) => (
              <span key={k}>
                <small>{fields[k]}</small>
                {metrics[k][1](g[k])}
                {k === "cost" && g.partial ? "*" : ""}
              </span>
            ))}
        </button>
      ))}
      {!visible.length && (
        <p>
          No matching services.{" "}
          <button onClick={() => setQuery("")}>Clear search</button>
        </p>
      )}
    </section>
  );
}
function Info({ notes, close }) {
  return (
    <>
      <div className="line">
        <h2>Data notes</h2>
        <button aria-label="Close" onClick={close}>
          <X />
        </button>
      </div>
      <h3>How we flag changes</h3>
      <p>
        We compare the last two equal periods within your dates, up to seven
        days each. We skip incomplete windows. An error rate must rise by at
        least 25% and 0.25 percentage points. Median daily p95 must rise by at
        least 30% and 100 ms. Either triggers a flag.
      </p>
      <p>
        Error rate is total errors divided by requests. Peak p95 is the highest
        reported service p95 each day. Partial costs omit unknown values.
      </p>
      <h3>Full dataset</h3>
      {notes.map((n) => (
        <p key={n}>{n}</p>
      ))}
    </>
  );
}

export default function Briefing({ rows, notes }) {
  const all = useMemo(() => [...new Set(rows.map((r) => r.date))], [rows]);
  const names = useMemo(
    () => [...new Set(rows.map((r) => r.service))].sort(),
    [rows],
  );
  const [service, setService] = useState("");
  const [range, setRange] = useState([all[0], all.at(-1)]);
  const [metric, setMetric] = useState("rate");
  const info = useRef(),
    picker = useRef();
  const dates = useMemo(
    () => all.filter((d) => d >= range[0] && d <= range[1]),
    [all, range],
  );
  const { groups, flagged, total, daily, partial, count } = useMemo(
    () => report(rows, dates, service ? [service] : names),
    [rows, dates, service, names],
  );
  const lead = flagged[0];
  const focus = lead || groups[0];
  const evaluated = groups.filter((g) => g.trend);
  const days = evaluated[0]?.trend.days;
  const heroKey = lead && !lead.failing ? "latency" : "rate";
  const inspect = (name) => {
    setService(name);
    setMetric("rate");
    window.scrollTo({ top: 0 });
  };
  return (
    <>
      <header>
        <nav className="line">
          <div className="brand">
            <span aria-hidden>
              <i />
              <i />
              <i />
              <i />
            </span>
            Relay
          </div>
          <button className="notes" onClick={() => info.current.showModal()}>
            <Database size={15} />
            Data notes <span>{notes.length}</span>
          </button>
        </nav>
      </header>
      <main>
        <div className="line intro">
          <h1>Morning briefing</h1>
          <div className="filters">
            <label className="control">
              <Layers size={16} />
              {service || "All services"}
              <ChevronDown size={15} />
              <select
                aria-label="Filter service"
                value={service}
                onChange={(e) => setService(e.target.value)}
              >
                <option value="">All services</option>
                {names.map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            <button
              className="control"
              onClick={() => picker.current.showModal()}
            >
              <CalendarDays size={16} />
              {dateLabel(range[0])} – {dateLabel(range[1])},{" "}
              {range[1].slice(0, 4)}
              <ChevronDown size={15} />
            </button>
          </div>
        </div>
        <section className="hero">
          <div className="story">
            <small>
              <TrendingUp size={16} />{" "}
              {lead ? "Needs attention" : "Service review"}
            </small>
            <h2>
              {lead
                ? title(lead.name) +
                  (lead.slow ? " is slowing down." : " errors are rising.")
                : evaluated.length
                  ? "No flagged increases."
                  : "Limited history."}
            </h2>
            <p>
              {lead ? (
                <>
                  {lead.failing && (
                    <>
                      The error rate rose from{" "}
                      <b>{percent(lead.trend.before)}</b> to{" "}
                      <b>{percent(lead.trend.after)}</b> over the last {days}{" "}
                      {days === 1 ? "day" : "days"} compared with the previous{" "}
                      {days}.{" "}
                    </>
                  )}
                  {lead.slow && (
                    <>
                      Median daily p95 rose from {number(lead.previous)} to{" "}
                      {number(lead.recent)} ms.
                    </>
                  )}
                </>
              ) : evaluated.length ? (
                "No measured change crossed the alert thresholds in the comparison periods."
              ) : (
                "Select more dates with complete records to compare service performance."
              )}
            </p>
            <button
              className="primary"
              onClick={() =>
                service
                  ? inspect("")
                  : lead
                    ? inspect(lead.name)
                    : document.getElementById("performance").scrollIntoView()
              }
            >
              {service
                ? "All services"
                : lead
                  ? "Inspect " + lead.name
                  : "View performance"}
              <ArrowUpRight size={16} />
            </button>
          </div>
          <div className="feature">
            <small>
              {focus.name} / {heroKey === "rate" ? "Reliability" : "Latency"}
            </small>
            <Plot
              hero
              dates={dates}
              metric={heroKey}
              values={focus.series.map((r) =>
                heroKey === "rate"
                  ? r?.requests
                    ? (100 * r.errors) / r.requests
                    : null
                  : (r?.p95_ms ?? null),
              )}
            />
          </div>
        </section>
        <div className="kpis">
          <article>
            <h3>Error rate</h3>
            <div className="line">
              <strong>{percent(total.rate)}</strong>
              <Mini values={daily.map((d) => d.rate)} />
            </div>
            <p>
              {count
                ? number(total.errors) +
                  " errors in " +
                  number(total.requests) +
                  " requests"
                : "No requests reported"}
            </p>
          </article>
          <article>
            <h3>Services degrading</h3>
            <div className="line">
              <strong>
                {evaluated.length ? flagged.length : "—"}{" "}
                <span>/ {groups.length}</span>
              </strong>
              <div className="dots">
                {groups.map((g) => (
                  <i
                    title={g.name}
                    key={g.name}
                    className={g.flagged ? "filled" : ""}
                  />
                ))}
              </div>
            </div>
            <p>
              {days
                ? days +
                  "d vs prior " +
                  days +
                  "d · " +
                  (groups.length - evaluated.length
                    ? evaluated.length + " assessed"
                    : "All assessed")
                : "Insufficient history"}
            </p>
          </article>
          <article>
            <h3>Reported cost</h3>
            <div className="line">
              <strong>{money(total.cost)}</strong>
              <Mini bars values={daily.map((d) => d.cost)} />
            </div>
            <p>{partial ? "Partial coverage · USD" : "Total spend · USD"}</p>
          </article>
        </div>
        <section id="performance">
          <div className="line">
            <h2>Performance trends</h2>
            <div className="tabs">
              {Object.entries(metrics).map(([k, [label]]) => (
                <button
                  key={k}
                  aria-pressed={metric === k}
                  onClick={() => setMetric(k)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <Plot
            key={metric + range + service}
            metric={metric}
            dates={dates}
            values={daily.map((d) => d[metric])}
          />
          <p>
            {metric === "latency"
              ? "Highest available service p95 each day. "
              : ""}
            {daily
              .filter((d) => d.partial || (metric === "cost" && d.missingCost))
              .map((d) => "Partial data on " + dateLabel(d.date) + ". ")}
          </p>
        </section>
        <section className="observations">
          <h2>Observations</h2>
          <div>
            {flagged.map((g) => (
              <p key={g.name}>
                <b>{title(g.name)}</b> ·{" "}
                {g.failing
                  ? "Error rate up " +
                    g.trend.delta.toFixed(2) +
                    " percentage points. "
                  : ""}
                {g.slow
                  ? "Median daily p95 up " +
                    number(g.recent - g.previous) +
                    " ms."
                  : ""}
              </p>
            ))}
            {count > 0 && (
              <p>
                Peak daily traffic reached{" "}
                <b>{number(Math.max(...daily.map((d) => d.requests)))}</b>{" "}
                requests on{" "}
                {dateLabel(
                  daily.reduce((a, b) => (a.requests >= b.requests ? a : b))
                    .date,
                )}
                .
              </p>
            )}
            <p>
              {count} of {dates.length * groups.length} service records
              available.{" "}
              <button onClick={() => info.current.showModal()}>
                Review data notes <ArrowRight size={14} />
              </button>
            </p>
          </div>
        </section>
        {!service && (
          <Matrix key={range.join()} {...{ groups, dates, inspect }} />
        )}
        <Breakdown key={service} groups={groups} inspect={inspect} />
        <footer>
          * Partial cost · All amounts in USD · Dates reflect the supplied
          dataset.
        </footer>
      </main>
      <dialog ref={info}>
        <Info notes={notes} close={() => info.current.close()} />
      </dialog>
      <dialog ref={picker}>
        <form
          key={range.join()}
          onSubmit={(e) => {
            e.preventDefault();
            const f = e.currentTarget;
            setRange([f.from.value, f.to.value]);
            picker.current.close();
          }}
        >
          <div className="line">
            <h2>Date range</h2>
            <button
              type="button"
              aria-label="Close"
              onClick={() => picker.current.close()}
            >
              <X />
            </button>
          </div>
          <div className="filters">
            {[7, 14, 30].map((n) => (
              <button
                className="control"
                key={n}
                type="button"
                onClick={() => {
                  setRange([all.at(-n), all.at(-1)]);
                  picker.current.close();
                }}
              >
                {n} days
              </button>
            ))}
          </div>
          {["from", "to"].map((name, i) => (
            <label key={name}>
              {title(name)}
              <input
                required
                type="date"
                name={name}
                min={all[0]}
                max={all.at(-1)}
                defaultValue={range[i]}
                onChange={(e) => {
                  const f = e.target.form;
                  f.to.setCustomValidity(
                    f.from.value > f.to.value
                      ? "End date must follow start date"
                      : "",
                  );
                }}
              />
            </label>
          ))}
          <button className="primary">Apply dates</button>
        </form>
      </dialog>
    </>
  );
}
