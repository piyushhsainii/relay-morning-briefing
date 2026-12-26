"use client";
import Summary from "./summary";
import Filters from "./filters";
import { useState, useRef, useMemo, useSyncExternalStore } from "react";
import {
  Search,
  X,
  FileChartColumn,
  Images,
  CreditCard,
  Bell,
  KeyRound,
  BookOpen,
  Globe,
  Server,
  Layers,
  Activity,
  Percent,
  Timer,
  Wallet,
} from "lucide-react";
import { report, metrics } from "../lib/report.mjs";
import { Matrix, RateLine, ServiceHeatmap, heatMaximum } from "./charts";

import { Count, CountGroup } from "./count-up";
const columnIcons = {
  name: Layers,
  requests: Activity,
  rate: Percent,
  latency: Timer,
  cost: Wallet,
};
const icons = {
  search: Search,
  reports: FileChartColumn,
  "media-resize": Images,
  "payments-api": CreditCard,
  notifications: Bell,
  "auth-api": KeyRound,
  ledger: BookOpen,
  "web-gateway": Globe,
};
function ServiceName({ name, selected }) {
  const Icon = icons[name] || Server;
  return (
    <strong className={selected ? "sorted" : ""}>
      <Icon aria-hidden size={18} strokeWidth={1.7} />
      {name}
    </strong>
  );
}
const mobileQuery = "(max-width: 760px)";
function subscribeViewport(update) {
  const media = window.matchMedia(mobileQuery);
  media.addEventListener("change", update);
  return () => media.removeEventListener("change", update);
}
function Breakdown({ dates, groups, inspect, service, names, setService }) {
  const maxRate = useMemo(() => heatMaximum(groups), [groups]);
  const Row = inspect ? "button" : "div";
  const [expanded, setExpanded] = useState(false);
  const trigger = useRef(null);
  const closeSearch = () => {
    setQuery("");
    setExpanded(false);
    trigger.current.focus();
  };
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
    <section id="services">
      <div className="line breakdown-toolbar" data-searching={expanded}>
        <h2>Service breakdown</h2>
        <Filters compact {...{ names, service, setService }} />
        <div
          className="table-search"
          data-expanded={expanded}
          onKeyDown={(e) => {
            if (e.key === "Escape") closeSearch();
          }}
        >
          <button
            ref={trigger}
            aria-label={expanded ? "Close search" : "Search services"}
            aria-expanded={expanded}
            onClick={() => (expanded ? closeSearch() : setExpanded(true))}
          >
            {expanded ? <X size={17} /> : <Search size={18} />}
          </button>
          {expanded && (
            <input
              autoFocus
              type="search"
              aria-label="Search services"
              placeholder="Search services"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          )}
        </div>
      </div>
      <div className="record headings">
        {Object.entries(fields).map(([k, v]) => {
          const Icon = columnIcons[k];
          const nextAscending = sort === k ? !asc : k === "name";
          return (
            <button
              key={k}
              title={`Sort by ${v}, ${nextAscending ? "ascending" : "descending"}`}
              aria-pressed={sort === k}
              aria-label={
                v + (sort === k ? (asc ? ", ascending" : ", descending") : "")
              }
              onClick={() => {
                setAsc(nextAscending);
                setSort(k);
              }}
            >
              <Icon size={16} strokeWidth={1.8} aria-hidden />
              <span>{v}</span>
            </button>
          );
        })}
      </div>
      <CountGroup>
        {visible.map((g) => (
          <Row
            className="record"
            key={g.name}
            aria-pressed={inspect ? service === g.name : undefined}
            title={
              !inspect
                ? undefined
                : service === g.name
                  ? "Show all services"
                  : "Filter to " + g.name
            }
            onClick={
              inspect
                ? () => inspect(service === g.name ? "" : g.name)
                : undefined
            }
          >
            <ServiceName name={g.name} selected={sort === "name"} />
            {Object.keys(fields)
              .slice(1)
              .map((k) => (
                <span key={k} className={sort === k ? "sorted" : ""}>
                  <small>{fields[k]}</small>
                  {inspect && k === "rate" && <RateLine group={g} />}
                  <Count
                    value={g[k]}
                    format={metrics[k][1]}
                    precision={k === "cost" || k === "rate" ? 2 : 0}
                  />
                  {k === "cost" && g.partial ? "*" : ""}
                </span>
              ))}
            {!inspect && (
              <ServiceHeatmap
                key={dates.join()}
                dates={dates}
                group={g}
                maxRate={maxRate}
              />
            )}
          </Row>
        ))}
      </CountGroup>
      {!visible.length && (
        <p>
          No matching services.{" "}
          <button onClick={() => setQuery("")}>Clear search</button>
        </p>
      )}
    </section>
  );
}
export default function Briefing({ rows }) {
  const all = useMemo(() => [...new Set(rows.map((r) => r.date))], [rows]);
  const names = useMemo(
    () => [...new Set(rows.map((r) => r.service))].sort(),
    [rows],
  );
  const [service, setService] = useState("");
  const [range, setRange] = useState([all[0], all.at(-1)]);

  const dates = useMemo(
    () => all.filter((d) => d >= range[0] && d <= range[1]),
    [all, range],
  );
  const data = useMemo(
    () => report(rows, dates, service ? [service] : names),
    [rows, dates, service, names],
  );
  const { groups } = data;
  const mobile = useSyncExternalStore(
    subscribeViewport,
    () => window.matchMedia(mobileQuery).matches,
    () => true,
  );
  const inspect = mobile
    ? undefined
    : (name) => {
        setService(name);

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
          <div className="context">
            <span>
              {groups.length} {groups.length === 1 ? "service" : "services"} ·{" "}
              {dates.length} {dates.length === 1 ? "day" : "days"}
            </span>
            <time dateTime={range[1]}>
              Through{" "}
              {new Date(range[1] + "T12:00Z").toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
                timeZone: "UTC",
              })}
            </time>
          </div>
        </nav>
      </header>
      <main>
        <div className="line intro">
          <h1>Morning briefing</h1>
          <Filters {...{ all, range, setRange, service, setService, names }} />
        </div>
        <Summary
          key={"summary-" + service + range.join()}
          data={data}
          inspect={inspect}
        />
        <Breakdown
          key={service}
          dates={dates}
          groups={groups}
          inspect={inspect}
          names={names}
          setService={setService}
          service={service}
        />
        {!mobile && !service && (
          <Matrix key={range.join()} {...{ groups, dates, inspect }} />
        )}
      </main>
    </>
  );
}
