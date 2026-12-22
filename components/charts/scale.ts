import { formatNumber, formatUsd } from "@/lib/format";

/** Named, because functions can't be passed from a server component to a client chart. */
export type ValueFormat = "usd" | "price" | "count";

export function formatPrice(v: number): string {
  // Four decimals for prices near $1, where a month's change is in the third. One that stays at $1 needs none.
  const digits = v === 1 || v >= 100 ? 2 : 4;
  return `$${v.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
}

export function formatValue(v: number, format: ValueFormat): string {
  return format === "usd" ? formatUsd(v) : format === "price" ? formatPrice(v) : formatNumber(v);
}

/** Shorter than a value, for axes: "$2B", "$1.14". */
export function formatTick(v: number, step: number, format: ValueFormat): string {
  if (format === "count") return formatNumber(v);
  if (format === "price") {
    const digits = Math.max(0, Math.min(4, Math.ceil(-Math.log10(step) - 1e-9)));
    return `$${v.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
  }
  if (v === 0) return "$0";
  const [div, unit] = v >= 1e9 ? [1e9, "B"] : v >= 1e6 ? [1e6, "M"] : v >= 1e3 ? [1e3, "K"] : [1, ""];
  return `$${Number((v / div).toFixed(2))}${unit}`;
}

/** Round axis steps covering min to max, about `count` of them. */
export function ticks(min: number, max: number, count = 4): number[] {
  if (!(max > min)) {
    // A flat series still needs an axis around it.
    const pad = Math.abs(max) * 0.01 || 1;
    return ticks(min - pad, max + pad, 2);
  }
  const raw = (max - min) / count;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= raw - 1e-12 * power) ?? raw;
  const out: number[] = [];
  const first = Math.floor(min / step + 1e-9);
  const last = Math.ceil(max / step - 1e-9);
  for (let i = first; i <= last; i++) out.push(Number((i * step).toPrecision(12)));
  return out;
}
