import { dayOf, dayTime } from "./history";
import type { Alert, AlertSeverity } from "./schema/live";
import type { RiskVisual } from "./ui";

export const SEVERITIES: AlertSeverity[] = ["critical", "high", "medium", "low"];

export const SEVERITY_LABELS: Record<AlertSeverity, string> = {
  critical: "Critical",
  high: "High",
  medium: "Medium",
  low: "Low",
};

/** What each level means for a holder. */
export const SEVERITY_MEANING: Record<AlertSeverity, string> = {
  critical: "who controls the token, or its code, changed",
  high: "a control, price or access rule changed",
  medium: "a filing, or a change for a few holders",
  low: "for information",
};

export const KIND_LABELS: Record<Alert["kind"], string> = {
  upgrade: "Code change",
  "admin-change": "Admin change",
  "role-grant": "Power granted",
  "role-revoke": "Power removed",
  "ownership-transfer": "New owner",
  pause: "Pause",
  "safe-change": "Multisig change",
  mint: "Large mint",
  burn: "Large redemption",
  freeze: "Freeze",
  seize: "Seizure",
  "service-change": "Contract swap",
  "timelock-scheduled": "Change scheduled",
  "oracle-stale": "Late price",
  "nav-drop": "Price drop",
  "compliance-change": "Access rules",
  filing: "SEC filing",
  "lei-change": "Company record",
};

const WEEK = 7 * 86_400_000;

export interface WeekOfAlerts {
  /** First day of the week, a Monday. */
  from: string;
  to: string;
  count: Record<AlertSeverity, number>;
  total: number;
}

/** Enough weeks to reach the oldest alert: a quarter at least, half a year at most. */
export function weeksToShow(alerts: Alert[], now: number): number {
  const oldest = Math.min(now, ...alerts.map((a) => Date.parse(a.publishedAt)));
  return Math.min(Math.max(Math.ceil((now - oldest) / WEEK) + 1, 13), 26);
}

/** Alerts per calendar week (Monday to Sunday, UTC), oldest first, including the quiet weeks. */
export function alertsByWeek(alerts: Alert[], weeks: number, now: number): WeekOfAlerts[] {
  const today = dayTime(dayOf(now));
  const monday = today - ((new Date(today).getUTCDay() + 6) % 7) * 86_400_000;
  const out: WeekOfAlerts[] = Array.from({ length: weeks }, (_, i) => {
    const from = monday - (weeks - 1 - i) * WEEK;
    return {
      from: dayOf(from),
      to: dayOf(from + WEEK - 86_400_000),
      count: { critical: 0, high: 0, medium: 0, low: 0 },
      total: 0,
    };
  });
  for (const a of alerts) {
    const i = Math.floor((Date.parse(a.publishedAt) - (monday - (weeks - 1) * WEEK)) / WEEK);
    const week = out[i];
    if (!week) continue;
    week.count[a.severity] += 1;
    week.total += 1;
  }
  return out;
}

/** Critical and high share the marks for red and yellow. Medium and low aren't risks in themselves. */
export const SEVERITY_MARK: Record<AlertSeverity, RiskVisual | "info"> = {
  critical: "red",
  high: "yellow",
  medium: "info",
  low: "grey",
};
