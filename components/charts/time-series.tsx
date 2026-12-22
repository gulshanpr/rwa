"use client";

import { useState } from "react";
import { Segmented } from "@/components/ui/segmented";
import { formatDate } from "@/lib/format";
import { dayTime, type DayPoint } from "@/lib/history";
import { cn } from "@/lib/ui";
import { formatTick, formatValue, ticks, type ValueFormat } from "./scale";

export interface Series {
  label: string;
  points: DayPoint[];
}

const DAY = 86_400_000;
const COLORS = ["var(--blue)", "var(--sky)"] as const;
const RANGE_LABEL: Record<number, { label: string; aria: string }> = {
  30: { label: "1M", aria: "1 month" },
  90: { label: "3M", aria: "3 months" },
  180: { label: "6M", aria: "6 months" },
};
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Month starts for long ranges, weeks for a month. Keeps labels off the edges, where they'd be cut. */
function dateTicks(from: number, to: number): { at: number; label: string }[] {
  const out: { at: number; label: string }[] = [];
  if (to - from > 45 * DAY) {
    const d = new Date(from);
    for (let m = d.getUTCMonth() + 1; ; m++) {
      const t = Date.UTC(d.getUTCFullYear(), m, 1);
      if (t > to) break;
      out.push({ at: t, label: MONTHS[m % 12] });
    }
  } else {
    for (let t = to - 7 * DAY; t > from; t -= 7 * DAY) {
      const d = new Date(t);
      out.unshift({ at: t, label: `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}` });
    }
  }
  return out.filter(({ at }) => (at - from) / (to - from) > 0.04 && (at - from) / (to - from) < 0.96);
}

/**
 * Daily values over time, one or two series. Hover, touch or the arrow keys read out any day; the same numbers
 * are in a table underneath. Everything is positioned in percent, so it draws on the server at any width.
 */
export function TimeSeries({
  label,
  series,
  format,
  mode = "area",
  range: initialRange = 180,
  ranges = [30, 90, 180],
  height = 220,
  className,
}: {
  /** What is plotted, for screen readers: "Value of USYC tokens". */
  label: string;
  /** For `stacked`, bottom first. Every series has the same days. */
  series: Series[];
  format: ValueFormat;
  /** area and stacked start at zero; line fits the axis to the data; step holds each value until the next. */
  mode?: "area" | "stacked" | "line" | "lines" | "step";
  range?: number;
  ranges?: number[];
  height?: number;
  className?: string;
}) {
  const [range, setRange] = useState(initialRange);
  const [at, setAt] = useState<number | null>(null);
  const [tableOpen, setTableOpen] = useState(false);

  const all = series[0]?.points ?? [];
  const end = all.length > 0 ? dayTime(all[all.length - 1][0]) : 0;
  const start = Math.max(end - range * DAY, all.length > 0 ? dayTime(all[0][0]) : 0);
  const shown = series.map((s) => ({ ...s, points: s.points.filter(([d]) => dayTime(d) >= start) }));
  const days = shown[0]?.points.map(([d]) => d) ?? [];
  if (days.length < 2)
    return <p className="py-6 text-table text-fg-muted">There isn&apos;t enough history to draw this yet.</p>;

  // Stacked series are drawn at their running total.
  const stacked = mode === "stacked";
  const tops = shown.map((s, i) =>
    s.points.map(([, v], d) => (stacked ? v + shown.slice(0, i).reduce((sum, x) => sum + x.points[d][1], 0) : v)),
  );
  const fromZero = mode === "area" || stacked || mode === "lines";
  const values = tops.flat();
  const axis = ticks(fromZero ? 0 : Math.min(...values), Math.max(...values));
  const [lo, hi] = [axis[0], axis[axis.length - 1]];
  const x = (day: string) => ((dayTime(day) - start) / (end - start)) * 100;
  const y = (v: number) => 100 - ((v - lo) / (hi - lo)) * 100;
  const line = (vs: number[]) =>
    vs
      .map((v, i) => {
        const px = x(days[i]).toFixed(3);
        const py = y(v).toFixed(3);
        if (i === 0) return `M${px} ${py}`;
        return mode === "step" ? `H${px}V${py}` : `L${px} ${py}`;
      })
      .join("");
  const area = (vs: number[], below?: number[]) => {
    const floor = below
      ? [...below].reverse().map((v, i) => `L${x(days[days.length - 1 - i]).toFixed(3)} ${y(v).toFixed(3)}`)
      : [`L100 100`, `L${x(days[0]).toFixed(3)} 100`];
    return `${line(vs)}${floor.join("")}Z`;
  };

  const last = days.length - 1;
  // The key and the tooltip list the series the way the plot ends: the top one first.
  const topFirst = shown.map((s, i) => ({ s, i })).sort((a, b) => tops[b.i][last] - tops[a.i][last]);
  const current = at === null ? null : Math.min(at, last);
  const total = (i: number) => shown.reduce((sum, s) => sum + s.points[i][1], 0);
  const readout = (i: number) =>
    `${formatDate(days[i])}: ${shown.map((s) => `${series.length > 1 ? `${s.label} ` : ""}${formatValue(s.points[i][1], format)}`).join(", ")}${stacked ? `, total ${formatValue(total(i), format)}` : ""}`;

  const pick = (e: React.PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const t = start + ((e.clientX - box.left) / box.width) * (end - start);
    let best = 0;
    days.forEach((d, i) => {
      if (Math.abs(dayTime(d) - t) < Math.abs(dayTime(days[best]) - t)) best = i;
    });
    setAt(best);
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    const i = current ?? last;
    const to = {
      ArrowLeft: i - 1,
      ArrowDown: i - 1,
      ArrowRight: i + 1,
      ArrowUp: i + 1,
      PageDown: i - 7,
      PageUp: i + 7,
      Home: 0,
      End: last,
    }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    setAt(Math.min(Math.max(to, 0), last));
  };

  const spanDays = (end - (all.length > 0 ? dayTime(all[0][0]) : 0)) / DAY;
  const offered = ranges.filter((r, i) => i === 0 || spanDays > ranges[i - 1]);
  const step = axis[1] - axis[0];

  return (
    <figure className={cn("min-w-0", className)}>
      {(series.length > 1 || offered.length > 1) && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-x-5 gap-y-2">
          {series.length > 1 ? (
            <ul className="flex flex-wrap gap-x-5 gap-y-1 text-small">
              {topFirst.map(({ s, i }) => (
                <li key={s.label} className="inline-flex items-center gap-2">
                  <span aria-hidden className="h-[3px] w-4 rounded-full" style={{ background: COLORS[i] }} />
                  {s.label}
                  <span className="text-fg-muted">{formatValue(s.points[last][1], format)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <span />
          )}
          {offered.length > 1 && (
            <Segmented
              size="sm"
              label="Period"
              value={range}
              onChange={(r) => {
                setRange(r);
                setAt(null);
              }}
              options={offered.map((r) => ({ value: r, ...RANGE_LABEL[r] }))}
            />
          )}
        </div>
      )}

      <div className="grid grid-cols-[minmax(0,1fr)_auto]">
        <div
          role="slider"
          tabIndex={0}
          aria-label={`${label}. Use the arrow keys to read each day.`}
          aria-valuemin={0}
          aria-valuemax={last}
          aria-valuenow={current ?? last}
          aria-valuetext={readout(current ?? last)}
          onKeyDown={onKeyDown}
          onFocus={(e) => e.currentTarget.matches(":focus-visible") && setAt(last)}
          onBlur={() => setAt(null)}
          onPointerDown={pick}
          onPointerMove={pick}
          onPointerLeave={() => setAt(null)}
          style={{ height }}
          className="relative cursor-crosshair touch-pan-y"
        >
          {axis.map((t) => (
            <div
              key={t}
              aria-hidden
              className={cn("absolute inset-x-0 border-t", t === lo ? "border-line-strong" : "border-line")}
              style={{ top: `${y(t)}%` }}
            />
          ))}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden
            className="absolute inset-0 size-full overflow-visible"
          >
            {tops.map((vs, i) => (
              <g key={series[i].label}>
                {mode !== "line" && mode !== "step" && mode !== "lines" && (
                  <path
                    d={area(vs, stacked && i > 0 ? tops[i - 1] : undefined)}
                    fill={COLORS[i]}
                    fillOpacity={stacked ? 0.2 : 0.1}
                  />
                )}
                <path
                  d={line(vs)}
                  fill="none"
                  stroke={COLORS[i]}
                  strokeWidth="2"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                />
              </g>
            ))}
          </svg>
          {current !== null && (
            <div aria-hidden className="pointer-events-none absolute inset-0">
              <div className="absolute inset-y-0 w-px bg-fg-subtle" style={{ left: `${x(days[current])}%` }} />
              {tops.map((vs, i) => (
                <span
                  key={series[i].label}
                  className="absolute size-2.5 -translate-1/2 rounded-full ring-2 ring-page"
                  style={{ left: `${x(days[current])}%`, top: `${y(vs[current])}%`, background: COLORS[i] }}
                />
              ))}
              <div
                className="absolute top-0 z-10 w-max rounded-control bg-band px-3 py-2 text-small text-white shadow-popover"
                style={{
                  left: `${x(days[current])}%`,
                  transform: x(days[current]) > 50 ? "translateX(calc(-100% - 12px))" : "translateX(12px)",
                }}
              >
                <p className="text-band-muted">{formatDate(days[current])}</p>
                {series.length === 1 ? (
                  <p className="font-bold">{formatValue(shown[0].points[current][1], format)}</p>
                ) : (
                  <table className="nums">
                    <tbody>
                      {topFirst.map(({ s }) => (
                        <tr key={s.label}>
                          <td className="pr-4">{s.label}</td>
                          <td className="text-right font-bold">{formatValue(s.points[current][1], format)}</td>
                        </tr>
                      ))}
                      {stacked && (
                        <tr>
                          <td className="pr-4 text-band-muted">Total</td>
                          <td className="text-right font-bold">{formatValue(total(current), format)}</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}
        </div>
        <div aria-hidden className="nums relative w-14 text-caption text-fg-subtle" style={{ height }}>
          {axis.map((t) => (
            <span key={t} className="absolute right-0 -translate-y-1/2" style={{ top: `${y(t)}%` }}>
              {formatTick(t, step, format)}
            </span>
          ))}
        </div>
        <div aria-hidden className="relative h-6 text-caption text-fg-subtle">
          {dateTicks(start, end).map((t) => (
            <span
              key={t.at}
              className="absolute top-1.5 -translate-x-1/2 whitespace-nowrap"
              style={{ left: `${((t.at - start) / (end - start)) * 100}%` }}
            >
              {t.label}
            </span>
          ))}
        </div>
      </div>

      <details className="mt-2 text-small" onToggle={(e) => setTableOpen(e.currentTarget.open)}>
        <summary className="link w-fit cursor-pointer list-none max-md:flex max-md:min-h-11 max-md:items-center [&::-webkit-details-marker]:hidden">
          {tableOpen ? "Hide the table" : "See as a table"}
        </summary>
        {tableOpen && (
          <div className="mt-2 max-h-72 overflow-auto border-y border-line" tabIndex={0}>
            <table className="nums w-full border-collapse">
              <thead className="sticky top-0 bg-page text-fg-muted">
                <tr>
                  <th scope="col" className="border-b border-line-strong py-1.5 pr-4 text-left font-normal">
                    Day
                  </th>
                  {shown.map((s) => (
                    <th
                      key={s.label}
                      scope="col"
                      className="border-b border-line-strong py-1.5 pl-4 text-right font-normal"
                    >
                      {s.label}
                    </th>
                  ))}
                  {stacked && (
                    <th scope="col" className="border-b border-line-strong py-1.5 pl-4 text-right font-normal">
                      Total
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {days
                  .map((d, i) => ({ d, i }))
                  .reverse()
                  .map(({ d, i }) => (
                    <tr key={d}>
                      <th scope="row" className="border-b border-line py-1 pr-4 text-left font-normal">
                        {formatDate(d)}
                      </th>
                      {shown.map((s) => (
                        <td key={s.label} className="border-b border-line py-1 pl-4 text-right">
                          {formatValue(s.points[i][1], format)}
                        </td>
                      ))}
                      {stacked && (
                        <td className="border-b border-line py-1 pl-4 text-right">{formatValue(total(i), format)}</td>
                      )}
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </details>
    </figure>
  );
}
