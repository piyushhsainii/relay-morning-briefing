import { useState } from "react";
import { dateLabel, percent } from "../lib/report.mjs";

export function RateLine({ group }) {
  const values = group.series.map((r) =>
    r?.requests ? (100 * r.errors) / r.requests : null,
  );
  const max = Math.max(...values, 0) || 1;
  const x = (i) =>
    values.length === 1 ? 40 : 3 + (i * 74) / (values.length - 1);
  const y = (v) => 24 - (20 * v) / max;
  return (
    <svg className="rate-line" aria-hidden="true" viewBox="0 0 80 28">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
        d={values
          .map((v, i) =>
            v == null
              ? ""
              : (values[i - 1] == null ? "M" : "L") + x(i) + " " + y(v),
          )
          .join(" ")}
      />
      {values.map(
        (v, i) =>
          v != null &&
          values[i + 1] == null && (
            <circle
              key={i}
              cx={x(i)}
              cy={y(v)}
              r="2.8"
              fill={group.trend?.delta > 0 ? "var(--accent)" : "currentColor"}
            />
          ),
      )}
    </svg>
  );
}

function dailyRate(row) {
  return row?.requests ? (100 * row.errors) / row.requests : null;
}

export function heatMaximum(groups) {
  return Math.max(0, ...groups.flatMap((g) => g.series.map(dailyRate)));
}

function heatColor(value, max) {
  return value === null
    ? "transparent"
    : "rgba(28,28,26," + (0.12 + (0.88 * value) / (max || 1)) + ")";
}

export function ServiceHeatmap({ group, dates, maxRate }) {
  const [index, setIndex] = useState(null);
  const values = group.series.map(dailyRate);
  const last = dates.length - 1;
  const active = index ?? last;
  const label = (i) =>
    dateLabel(dates[i]) +
    " · " +
    (values[i] == null ? "Missing" : percent(values[i]));
  function select(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    setIndex(
      Math.min(
        last,
        Math.max(
          0,
          Math.floor(((e.clientX - rect.left) * dates.length) / rect.width),
        ),
      ),
    );
  }
  return (
    <div className="service-heat">
      <div className="line">
        <span>Daily error rate</span>
        <span>
          {index === null && last > 0
            ? dateLabel(dates[0]) + " – " + dateLabel(dates[last])
            : label(active)}
        </span>
      </div>
      <div
        className="strip"
        role="slider"
        aria-label={group.name + " daily error rate"}
        aria-valuemin={1}
        aria-valuemax={dates.length}
        aria-valuenow={active + 1}
        aria-valuetext={label(active)}
        tabIndex={0}
        onFocus={() => setIndex((i) => i ?? last)}
        onBlur={() => setIndex(null)}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          select(e);
        }}
        onPointerMove={(e) => {
          if (e.buttons) select(e);
        }}
        onKeyDown={(e) => {
          const keys = {
            ArrowLeft: active - 1,
            ArrowDown: active - 1,
            ArrowRight: active + 1,
            ArrowUp: active + 1,
            Home: 0,
            End: last,
          };
          if (Object.hasOwn(keys, e.key)) {
            e.preventDefault();
            setIndex(Math.max(0, Math.min(last, keys[e.key])));
          }
          if (e.key === "Escape") setIndex(null);
        }}
      >
        {values.map((v, i) => (
          <span
            key={dates[i]}
            aria-hidden="true"
            data-selected={index === i}
            style={{ background: heatColor(v, maxRate) }}
          >
            {v === null ? "×" : ""}
          </span>
        ))}
      </div>
    </div>
  );
}

export function Matrix({ groups, dates, inspect }) {
  const maxRate = heatMaximum(groups);
  const [read, setRead] = useState(null);
  function show(e, row, col, label) {
    const box = e.currentTarget.getBoundingClientRect();
    const panel = e.currentTarget.closest(".matrix").getBoundingClientRect();
    const left = Math.max(
      124,
      Math.min(panel.width - 124, box.left + box.width / 2 - panel.left),
    );
    setRead({ row, col, label, left, top: box.top - panel.top - 8 });
  }
  return (
    <section
      className="matrix"
      onPointerLeave={() => setRead(null)}
      onKeyDown={(e) => {
        if (e.key === "Escape") setRead(null);
      }}
    >
      <div className="line">
        <h2>Error rate by service</h2>
        <small>Daily error rate</small>
      </div>
      {read && (
        <div className="heat-tip" style={{ left: read.left, top: read.top }}>
          {read.label}
        </div>
      )}
      <div className="scroll" onScroll={() => setRead(null)}>
        <div style={{ minWidth: 134 + dates.length * 23 }}>
          <div className="heat date-axis" aria-hidden="true">
            <span>{dateLabel(dates[0]).split(" ")[0]}</span>
            {dates.map((d, j) => (
              <span key={d} className={read?.col === j ? "lit" : ""}>
                {Number(d.slice(-2))}
              </span>
            ))}
          </div>
          {groups.map((g, i) => (
            <div className="heat" data-lit={read?.row === i} key={g.name}>
              {inspect ? (
                <button onClick={() => inspect(g.name)}>{g.name}</button>
              ) : (
                <span className="heat-name">{g.name}</span>
              )}
              {g.series.map((r, j) => {
                const value = dailyRate(r);
                const label =
                  g.name + " · " + dateLabel(dates[j]) + " · " + percent(value);
                return (
                  <button
                    key={dates[j]}
                    aria-label={label}
                    onPointerEnter={(e) => show(e, i, j, label)}
                    onFocus={(e) => show(e, i, j, label)}
                    onBlur={() => setRead(null)}
                    onClick={(e) => show(e, i, j, label)}
                    data-column={read?.col === j}
                    data-active={read?.col === j && read?.row === i}
                    style={{
                      "--i": i + j,
                      background: heatColor(value, maxRate),
                    }}
                  >
                    {value == null ? "×" : ""}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <div className="legend">
        <span>
          0%{" "}
          <i
            style={{
              width: 90,
              background: "linear-gradient(to right,#e4e4e4,#1c1c1a)",
            }}
          />{" "}
          {percent(maxRate)}
        </span>
        <span>× Missing</span>
      </div>
    </section>
  );
}
