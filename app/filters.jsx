import { useEffect, useRef, useState } from "react";
import {
  SlidersHorizontal,
  RotateCcw,
  CalendarDays,
  Check,
  ChevronDown,
  Layers,
} from "lucide-react";
import { dateLabel } from "../lib/report.mjs";

function Calendar({ all, range, apply }) {
  const [draft, setDraft] = useState(range);
  const [start, end] = draft;
  const month = new Date(all[0] + "T00:00Z");
  const offset = (month.getUTCDay() + 6) % 7;
  const label = month.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  const selectDay = (d) => setDraft(end ? [d, null] : [start, d].sort());
  return (
    <div className="popover calendar">
      <div className="presets">
        {[7, 14, all.length].map((n) => (
          <button key={n} onClick={() => apply([all.at(-n), all.at(-1)])}>
            {n === all.length ? "All dates" : "Last " + n + "d"}
          </button>
        ))}
      </div>
      <h3>{label}</h3>
      <div className="days">
        {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((d) => (
          <small key={d}>{d}</small>
        ))}
        {all.map((d, i) => (
          <button
            key={d}
            style={i === 0 ? { gridColumnStart: offset + 1 } : undefined}
            aria-label={dateLabel(d)}
            aria-pressed={d === start || d === end}
            className={d >= start && d <= end ? "within" : ""}
            onClick={() => selectDay(d)}
          >
            {Number(d.slice(-2))}
          </button>
        ))}
        <span aria-label="October 31 unavailable">31</span>
      </div>
      <div className="line">
        <span aria-live="polite">
          {dateLabel(start)} – {end ? dateLabel(end) : "Select end"}
        </span>
        <button
          className="primary"
          disabled={!end}
          onClick={() => apply(draft)}
        >
          Apply
        </button>
      </div>
    </div>
  );
}

export default function Filters({
  compact = false,
  service,
  setService,
  names,
  range,
  setRange,
  all,
}) {
  const [open, setOpen] = useState(null);
  const root = useRef(null);
  const close = () => {
    root.current.querySelector('[aria-expanded="true"]')?.focus();
    setOpen(null);
  };
  useEffect(() => {
    if (!open) return;
    const outside = (e) => {
      if (!root.current.contains(e.target)) setOpen(null);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  const toggle = (id) => setOpen(open === id ? null : id);
  return (
    <div
      ref={root}
      className={compact ? "breakdown-filter" : "filters"}
      onKeyDown={(e) => {
        if (e.key === "Escape") close();
      }}
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget))
          setOpen(null);
      }}
    >
      {!compact &&
        (service || range[0] !== all[0] || range[1] !== all.at(-1)) && (
          <button
            className="reset"
            aria-label="Reset filters"
            title="Reset filters"
            onClick={() => {
              setOpen(null);
              setService("");
              setRange([all[0], all.at(-1)]);
              root.current.querySelector(".picker button").focus();
            }}
          >
            <RotateCcw size={16} strokeWidth={1.7} aria-hidden />
          </button>
        )}
      <div className="picker">
        <button
          className="control"
          aria-label={
            compact
              ? "Filter services" + (service ? ", " + service : "")
              : undefined
          }
          data-filtered={!!service}
          aria-expanded={open === "services"}
          onClick={() => toggle("services")}
        >
          {compact ? (
            <SlidersHorizontal size={18} />
          ) : (
            <>
              <Layers size={16} />
              {service || "All services"}
              <ChevronDown size={15} />
            </>
          )}
        </button>
        {open === "services" && (
          <div className="popover services">
            {["", ...names].map((n) => (
              <button
                key={n}
                aria-pressed={n === service}
                onClick={() => {
                  setService(n);
                  close();
                }}
              >
                {n || "All services"}
                {n === service && <Check size={15} />}
              </button>
            ))}
          </div>
        )}
      </div>
      {!compact && (
        <div className="picker">
          <button
            className="control"
            aria-expanded={open === "dates"}
            onClick={() => toggle("dates")}
          >
            <CalendarDays size={16} />
            {dateLabel(range[0])} – {dateLabel(range[1])},{" "}
            {range[1].slice(0, 4)}
            <ChevronDown size={15} />
          </button>
          {open === "dates" && (
            <Calendar
              all={all}
              range={range}
              apply={(dates) => {
                setRange(dates);
                close();
              }}
            />
          )}
        </div>
      )}
    </div>
  );
}
