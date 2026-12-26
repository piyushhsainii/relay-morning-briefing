import { useState } from "react";
import { metrics, dateLabel, percent } from "../lib/report.mjs";

export function Plot({ values, dates, metric, hero = false }) {
  const [cursor, setCursor] = useState(null);
  const high = Math.max(0, ...values.filter((v) => v != null));
  const peak = values.indexOf(high);
  const current = cursor ?? (hero ? peak : values.length - 1);
  const format = metrics[metric][1];
  const i = Math.min(values.length - 1, Math.max(0, current));
  return (
    <div className={hero ? "plot inverse" : "plot"}>
      <div className="line">
        <strong>{hero ? metrics[metric][0] : "Daily readings"}</strong>
        <span>
          {dateLabel(dates[i])} · {format(values[i])}
        </span>
      </div>
      <div className="stems" onMouseLeave={() => setCursor(null)}>
        {values.map((v, j) => (
          <button
            key={dates[j]}
            className={j === i ? "active" : ""}
            aria-label={dateLabel(dates[j]) + " " + format(v)}
            onFocus={() => setCursor(j)}
            onBlur={() => setCursor(null)}
            onPointerEnter={() => setCursor(j)}
            onClick={() => setCursor(j)}
          >
            {v != null ? (
              <i style={{ height: 4 + (83 * v) / (high || 1) + "%" }} />
            ) : (
              <em>–</em>
            )}
          </button>
        ))}
      </div>
      <div className="axis">
        {dates.map(
          (d, j) =>
            [0, Math.floor((dates.length - 1) / 2), dates.length - 1].includes(
              j,
            ) && <span key={d}>{dateLabel(d)}</span>,
        )}
      </div>
    </div>
  );
}

export function Mini({ values, bars = false }) {
  const high = Math.max(...values, 0) || 1;
  return (
    <div aria-hidden className={bars ? "mini bars" : "mini"}>
      {values.map((v, i) => (
        <i
          key={i}
          style={{
            height: v == null ? 0 : 6 + (90 * v) / high + "%",
            visibility: v == null ? "hidden" : "visible",
          }}
        />
      ))}
    </div>
  );
}

export function Matrix({ groups, dates, inspect }) {
  const [read, setRead] = useState(null);
  return (
    <section className="matrix">
      <div className="line">
        <h2>Error rate by service</h2>
        <small>{read || "Daily error rate"}</small>
      </div>
      <div className="scroll">
        <div style={{ minWidth: 130 + dates.length * 16 }}>
          {groups.map((g) => (
            <div className="heat" key={g.name}>
              <button onClick={() => inspect(g.name)}>{g.name}</button>
              {g.series.map((r, j) => {
                const value = r?.requests
                  ? (100 * r.errors) / r.requests
                  : null;
                const label =
                  g.name + " · " + dateLabel(dates[j]) + " · " + percent(value);
                return (
                  <button
                    key={dates[j]}
                    aria-label={label}
                    onPointerEnter={() => setRead(label)}
                    onFocus={() => setRead(label)}
                    onClick={() => setRead(label)}
                    style={{
                      background:
                        value == null
                          ? "transparent"
                          : value >= 2
                            ? "#1c1c1a"
                            : value >= 1
                              ? "#656460"
                              : value >= 0.5
                                ? "#afaeaa"
                                : "#deddd9",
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
        {["< 0.5%", "0.5–1%", "1–2%", "≥ 2%", "× Missing"].map((v, i) => (
          <span key={v}>
            <i
              style={{
                background: ["#deddd9", "#afaeaa", "#656460", "#1c1c1a"][i],
              }}
            />
            {v}
          </span>
        ))}
      </div>
    </section>
  );
}
