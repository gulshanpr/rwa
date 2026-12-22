// Daily history of an asset's numbers, for charts. Types and helpers only, so client components can use them.

/** How far back charts go. */
export const HISTORY_DAYS = 180;

/** One value per UTC day ("2026-10-05"), oldest first. */
export type DayPoint = [day: string, value: number];
/** Collateral posted and money borrowed against the token across lending markets, per UTC day. */
export type LendingDay = [day: string, collateralUsd: number, borrowUsd: number];

export interface AssetHistory {
  /** Total value in USD. */
  value: DayPoint[];
  /** Price per token in USD, as lending markets and dashboards read it. */
  price: DayPoint[];
  lending: LendingDay[];
}

const DAY_MS = 86_400_000;

export const dayOf = (time: number): string => new Date(time).toISOString().slice(0, 10);
export const dayTime = (day: string): number => Date.parse(`${day}T00:00:00Z`);

/** The last value on or before `days` days before the series' own last day. */
export function valueDaysAgo(points: DayPoint[], days: number): number | undefined {
  const last = points.at(-1);
  if (!last) return undefined;
  const cutoff = dayOf(dayTime(last[0]) - days * DAY_MS);
  return points.findLast(([day]) => day <= cutoff)?.[1];
}

/** Relative change over the last `days` days; undefined when the history doesn't go back that far. */
export function changeOver(points: DayPoint[], days: number): number | undefined {
  const before = valueDaysAgo(points, days);
  const last = points.at(-1);
  return before && last ? last[1] / before - 1 : undefined;
}

/** Ends a series at the number shown next to it, which is newer than the last daily point. */
export function endingAt(points: DayPoint[], day: string, value: number): DayPoint[] {
  return [...points.filter(([d]) => d < day), [day, value]];
}

/** Every `step`th value counting back from the last, for sparklines. */
export function thin(points: DayPoint[], days: number, step: number): number[] {
  const recent = points.slice(-days - 1);
  return recent.filter((_, i) => (recent.length - 1 - i) % step === 0).map(([, v]) => v);
}

/**
 * Sums several series day by day. A day counts only when every series has a value for it, so a gap in one
 * asset doesn't show up as a drop in the total.
 */
export function sumByDay(series: DayPoint[][]): DayPoint[] {
  const present = series.filter((s) => s.length > 0);
  const totals = new Map<string, { sum: number; n: number }>();
  for (const s of present) {
    for (const [day, value] of s) {
      const t = totals.get(day) ?? { sum: 0, n: 0 };
      t.sum += value;
      t.n += 1;
      totals.set(day, t);
    }
  }
  return [...totals]
    .filter(([, t]) => t.n === present.length)
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([day, t]) => [day, t.sum]);
}
