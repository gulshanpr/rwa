import { Mark } from "@/components/risk/mark";
import { SEVERITY_MARK } from "@/lib/alerts";
import type { AlertSeverity } from "@/lib/schema/live";

export function SeverityMark({ severity, size = 15 }: { severity: AlertSeverity; size?: number }) {
  const mark = SEVERITY_MARK[severity];
  if (mark !== "info") return <Mark rating={mark} size={size} />;
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} aria-hidden className="shrink-0">
      <circle cx="8" cy="8" r="5" fill="var(--ink-subtle)" />
    </svg>
  );
}

/** Fill of a block or bar that stands for alerts, in charts whose key shows the marks. */
export const SEVERITY_FILL: Record<AlertSeverity, string> = {
  critical: "bg-risk-red",
  high: "bg-risk-yellow",
  medium: "bg-fg-subtle",
  low: "bg-line-strong",
};
