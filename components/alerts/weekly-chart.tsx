import { SEVERITIES, SEVERITY_LABELS, SEVERITY_MEANING, type WeekOfAlerts } from "@/lib/alerts";
import { formatDate } from "@/lib/format";
import { dayTime } from "@/lib/history";
import { cn, plural } from "@/lib/ui";
import { SEVERITY_FILL, SeverityMark } from "./severity";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** Busier charts shrink their blocks to fit this. The same number is in the class below. */
const MAX_HEIGHT = 144;

/** Changes per week, one block each, the most serious at the bottom. Quiet weeks stay empty. */
export function WeeklyChart({
  label,
  weeks,
  explain = false,
}: {
  label: string;
  weeks: WeekOfAlerts[];
  /** The main chart of its page: larger, and says what each level means. */
  explain?: boolean;
}) {
  const most = Math.max(...weeks.map((w) => w.total), 1);
  const separate = MAX_HEIGHT / most >= 8;
  const present = SEVERITIES.filter((s) => weeks.some((w) => w.count[s] > 0));
  const counts = (w: WeekOfAlerts) =>
    SEVERITIES.filter((s) => w.count[s] > 0).map((s) => `${w.count[s]} ${SEVERITY_LABELS[s].toLowerCase()}`);
  return (
    <figure>
      <ul className="mb-4 flex flex-wrap gap-x-5 gap-y-1 text-small text-fg-muted">
        {present.map((s) => (
          <li key={s} className="inline-flex items-center gap-1.5">
            <SeverityMark severity={s} size={14} />
            {explain ? (
              <span>
                <strong className="text-fg">{SEVERITY_LABELS[s]}</strong> {SEVERITY_MEANING[s]}
              </span>
            ) : (
              SEVERITY_LABELS[s]
            )}
          </li>
        ))}
      </ul>
      <ol
        aria-label={label}
        className={cn(
          "grid h-[max(3rem,var(--most)*var(--block))] auto-cols-fr grid-flow-col gap-x-0.5 border-b border-line-strong sm:gap-x-1",
          "[--block:min(24px,144px/var(--most))]",
          explain && "lg:[--block:min(36px,216px/var(--most))]",
        )}
        style={{ "--most": most } as React.CSSProperties}
      >
        {weeks.map((w) => {
          const when = `${formatDate(w.from)} to ${formatDate(w.to)}`;
          return (
            <li
              key={w.from}
              data-tip={w.total > 0 ? [when, ...counts(w)].join("\n") : undefined}
              tabIndex={w.total > 0 ? 0 : undefined}
              aria-label={
                w.total > 0 ? `${when}: ${plural(w.total, "change")}, ${counts(w).join(", ")}` : `${when}: none`
              }
              className="flex min-w-0 flex-col justify-end hover:bg-wash"
            >
              {/* Drawn top down, so the most serious ends up at the bottom, on the line. */}
              {[...SEVERITIES]
                .reverse()
                .flatMap((s) =>
                  w.count[s] === 0
                    ? []
                    : separate
                      ? Array.from({ length: w.count[s] }, (_, i) => (
                          <span
                            key={`${s}-${i}`}
                            aria-hidden
                            className={cn("mt-0.5 block h-[calc(var(--block)-2px)] rounded-[2px]", SEVERITY_FILL[s])}
                          />
                        ))
                      : [
                          <span
                            key={s}
                            aria-hidden
                            className={cn("mt-0.5 block rounded-[2px]", SEVERITY_FILL[s])}
                            style={{ height: `max(1px, ${w.count[s]} * var(--block) - 2px)` }}
                          />,
                        ],
                )}
            </li>
          );
        })}
      </ol>
      <div aria-hidden className="relative h-6 text-caption text-fg-subtle">
        {weeks.map((w, i) => {
          const month = new Date(dayTime(w.from)).getUTCMonth();
          const before = i > 0 && new Date(dayTime(weeks[i - 1].from)).getUTCMonth();
          if (before === false || before === month || i > weeks.length - 2) return null;
          return (
            <span key={w.from} className="absolute top-1.5" style={{ left: `${(i / weeks.length) * 100}%` }}>
              {MONTHS[month]}
            </span>
          );
        })}
      </div>
    </figure>
  );
}
