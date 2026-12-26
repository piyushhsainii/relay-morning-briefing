import { useState } from "react";
import { Count, CountGroup } from "./count-up";
import { dateLabel, number, money, percent } from "../lib/report.mjs";

function Chart({ points, kind, label }) {
  const [index, setIndex] = useState(null);
  if (!points.length) return null;
  const active = points[index];
  const max = Math.max(...points.map((p) => Math.abs(p.value ?? 0))) || 1;

  const x = (i) =>
    points.length === 1 ? 130 : 8 + (244 * i) / (points.length - 1);
  const base = 63;
  const y = (v) => base - (v / max) * 55;
  const read = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const pos = (((e.clientX - rect.left) / rect.width) * 260 - 8) / 244;
    setIndex(Math.round(Math.min(1, Math.max(0, pos)) * (points.length - 1)));
  };
  return (
    <div
      className="spark"
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={1}
      aria-valuemax={points.length}
      aria-valuenow={(index ?? 0) + 1}
      aria-valuetext={(active ?? points[0]).text}
      onPointerMove={read}
      onPointerDown={read}
      onPointerLeave={() => setIndex(null)}
      onFocus={() => setIndex((i) => i ?? 0)}
      onBlur={() => setIndex(null)}
      onKeyDown={(e) => {
        const i = index ?? 0;
        const keys = {
          ArrowLeft: i - 1,
          ArrowRight: i + 1,
          Home: 0,
          End: points.length - 1,
        };
        if (e.key === "Escape") setIndex(null);
        if (Object.hasOwn(keys, e.key)) {
          e.preventDefault();
          setIndex(Math.max(0, Math.min(points.length - 1, keys[e.key])));
        }
      }}
    >
      <svg viewBox="0 0 260 70" preserveAspectRatio="none" aria-hidden="true">
        <path d={`M0 ${base}H260`} stroke="currentColor" opacity=".22" />
        {points.map(({ value }, i) => {
          const prev = points[i - 1]?.value;
          const current = i === index;
          if (value == null)
            return (
              <text
                key={i}
                x={x(i)}
                y={35}
                textAnchor="middle"
                fill="currentColor"
              >
                ×
              </text>
            );
          return (
            <g
              key={i}
              style={{ "--i": i }}
              stroke="currentColor"
              fill="currentColor"
              opacity={active && !current ? 0.45 : 1}
            >
              {kind === "cost" ? (
                <line
                  x1={x(i)}
                  x2={x(i)}
                  y1={base}
                  y2={y(value)}
                  strokeWidth={Math.min(13, 156 / points.length)}
                  strokeLinecap="round"
                  stroke={current ? "var(--accent)" : "currentColor"}
                />
              ) : (
                <>
                  {kind === "rate" && prev != null && (
                    <line
                      x1={x(i - 1)}
                      x2={x(i)}
                      y1={y(prev)}
                      y2={y(value)}
                      strokeWidth="1.6"
                      strokeDasharray="2 2"
                    />
                  )}
                  <line
                    x1={x(i)}
                    x2={x(i)}
                    y1={base}
                    y2={y(value)}

                    opacity={0.09}
                  />
                  <circle
                    cx={x(i)}
                    cy={y(value)}
                    r={current || i === points.length - 1 ? 4 : 1.9}
                    stroke="none"
                    fill={
                      current || i === points.length - 1
                        ? "var(--accent)"
                        : "currentColor"
                    }
                  />
                </>
              )}
            </g>
          );
        })}
      </svg>
      <small>
        {active ? (
          active.text
        ) : (
          <>
            {points[0].name}
            <span>{points.length > 1 && points.at(-1).name}</span>
          </>
        )}
      </small>
    </div>
  );
}

function LatencyRanking({ data: { groups, daily }, inspect }) {
  const single = groups.length === 1;
  const readings = daily.map((d) => d.latency).filter((v) => v != null);
  if (!readings.length) return <small>No p95 readings available</small>;
  const rows = single
    ? [
        { name: "Latest", latency: daily.at(-1).latency },
        ...(daily.length === 1
          ? []
          : [
              { name: "High", latency: Math.max(...readings) },
              { name: "Low", latency: Math.min(...readings) },
            ]),
      ]
    : groups
        .filter((g) => g.latency != null)
        .sort((a, b) => b.latency - a.latency)
        .slice(0, 3);
  const max = Math.max(...rows.map((r) => r.latency)) || 1;
  const Row = single || !inspect ? "div" : "button";
  return (
    <div
      className="latency-rank"
      role="group"
      aria-label={
        single
          ? "Daily p95 within the selected dates"
          : "Highest p95 readings on the final day"
      }
    >
      {rows.map(({ name, latency }, i) => (
        <Row
          key={name}
          onClick={single || !inspect ? undefined : () => inspect(name)}
          title={single || !inspect ? undefined : "Filter to " + name}
        >
          <span>{name}</span>
          <span className="meter" aria-hidden>
            {latency != null && (
              <i style={{ width: (100 * latency) / max + "%", "--i": i }} />
            )}
          </span>
          <span>{latency == null ? "—" : number(latency) + " ms"}</span>
        </Row>
      ))}
    </div>
  );
}

function Ring({ points, days }) {
  const [index, setIndex] = useState(null);
  if (!points.length) return null;
  const point = points[index];
  const step = 100 / points.length;
  return (
    <div className="ring">
      <svg
        viewBox="0 0 100 100"
        role="slider"
        tabIndex={0}
        aria-label="Service error rate changes in percentage points"
        aria-valuemin={1}
        aria-valuemax={points.length}
        aria-valuenow={(index ?? 0) + 1}
        aria-valuetext={(point ?? points[0]).text}
        onFocus={() => setIndex((i) => i ?? 0)}
        onBlur={() => setIndex(null)}
        onPointerLeave={() => setIndex(null)}
        onKeyDown={(e) => {
          const next = {
            ArrowRight: 1,
            ArrowUp: 1,
            ArrowLeft: -1,
            ArrowDown: -1,
          }[e.key];
          if (next) {
            e.preventDefault();
            setIndex(((index ?? 0) + points.length + next) % points.length);
          }
          if (e.key === "Home") setIndex(0);
          if (e.key === "End") setIndex(points.length - 1);
          if (e.key === "Escape") setIndex(null);
        }}
      >
        {points.map((p, i) => (
          <circle
            key={p.name}
            cx="50"
            cy="50"
            r="38"
            pathLength="100"
            transform={`rotate(${-90 + (360 * i) / points.length} 50 50)`}
            fill="none"
            stroke={p.value > 0 ? "var(--accent)" : "var(--stone)"}
            strokeDasharray={
              points.length === 1 ? "100 0" : step - 1.4 + " 100"
            }
            strokeWidth={index === i ? 22 : 17}
            opacity={point && index !== i ? 0.48 : 1}
            onPointerEnter={() => setIndex(i)}
            onClick={() => setIndex(i)}
          />
        ))}
      </svg>
      {point && (
        <div role="tooltip">
          <b>{point.text}</b>
          <small>
            {points.filter((p) => p.value > 0).length} of {points.length} higher
            · {days}d vs prior {days}d
          </small>
        </div>
      )}
    </div>
  );
}

function Observation({ data, inspect }) {
  const { observation, groups, daily } = data;
  if (!observation)
    return (
      <article className="insight">
        <h3>Observations</h3>
        <strong>No comparison</strong>
        <p>
          {daily.length === 1
            ? "Select at least two days to compare error rates."
            : "The selected dates lack complete request data for both periods."}
        </p>
      </article>
    );
  const {
    name,
    trend: { before, after, delta, days },
  } = observation;
  const periods = [daily.slice(-2 * days, -days), daily.slice(-days)];
  const max = Math.max(before, after) || 1;
  const amount = Math.abs(delta);
  const precision = amount
    ? Math.min(8, Math.max(2, 1 - Math.floor(Math.log10(amount))))
    : 2;
  const change = amount.toFixed(precision);

  const single = groups.length === 1;
  const heading = single
    ? "Observations"
    : delta > 0
      ? "Largest error rate increase"
      : delta < 0
        ? "Largest error rate decrease"
        : "No change in error rates";
  return (
    <article className="insight" data-up={delta > 0}>
      <h3>{heading}</h3>
      <strong>
        {single || !inspect ? (
          name
        ) : (
          <button title={"Filter to " + name} onClick={() => inspect(name)}>
            {name}
          </button>
        )}
      </strong>
      <p className="delta">
        {delta === 0 ? (
          "Error rate unchanged"
        ) : (
          <>
            <em className={delta > 0 ? "up" : ""}>
              {delta > 0 ? "+" : "−"}
              {change}
            </em>{" "}
            percentage points
          </>
        )}
      </p>
      <div className="periods">
        {periods.map((period, i) => {
          const rate = i ? after : before;
          return (
            <div key={period[0].date}>
              <div className="line">
                <span>
                  {dateLabel(period[0].date)}
                  {days > 1 && " – " + dateLabel(period.at(-1).date)}
                </span>
                <span>{rate.toFixed(precision)}%</span>
              </div>
              <div className="track">
                <div style={{ width: (100 * rate) / max + "%" }} />
              </div>
            </div>
          );
        })}
      </div>
    </article>
  );
}

export default function Summary({ data, inspect }) {
  const { daily, total, comparisons, partial, count } = data;
  const days = comparisons[0]?.trend.days;
  const latest = daily.at(-1);
  const latencyLabel = (d) => d.latencyServices.join(", ") || "No reading";

  const series = (field, format) =>
    daily.map((d) => {
      const name = dateLabel(d.date);
      const missing = d.partial || (field === "cost" && d.missingCost);
      return {
        name,
        value: d[field],
        text:
          name +
          " · " +
          (d[field] == null
            ? "No data"
            : format(d[field]) + (missing ? " · partial" : "")),
      };
    });
  const changes = comparisons.map(({ name, trend }) => ({
    name,
    value: trend.delta,
    text:
      name +
      " · " +
      (trend.delta > 0 ? "+" : "") +
      Number(trend.delta.toPrecision(3)) +
      " pp",
  }));
  return (
    <CountGroup className="kpis">
      <article className="error-card">
        <h3>Error rate</h3>
        <Ring points={changes} days={days} />
        <strong>
          <Count value={total.rate} format={percent} precision={2} />
        </strong>
        <p>
          {count
            ? number(total.errors) +
              " errors in " +
              number(total.requests) +
              " requests"
            : "No requests reported"}
        </p>
        <Chart
          kind="rate"
          label="Daily error rate"
          points={series("rate", percent)}
        />
      </article>
      <article>
        <h3>Highest p95 latency</h3>
        <strong>
          <Count value={latest.latency} format={number} />
          {latest.latency != null && <span className="unit"> ms</span>}
        </strong>
        <p>
          {latencyLabel(latest)} · {dateLabel(latest.date)}
          {latest.latency != null && latest.missingLatency ? " · partial" : ""}
        </p>
        <LatencyRanking data={data} inspect={inspect} />
      </article>
      <article>
        <h3>Reported cost</h3>
        <strong>
          <Count value={total.cost} format={money} precision={2} />
        </strong>
        <p>{partial ? "Partial coverage · USD" : "Total spend · USD"}</p>
        <Chart
          kind="cost"
          label="Daily reported cost"
          points={series("cost", money)}
        />
      </article>
      <Observation data={data} inspect={inspect} />
    </CountGroup>
  );
}
