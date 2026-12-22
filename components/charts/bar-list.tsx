import Link from "next/link";
import { cn } from "@/lib/ui";

export interface BarItem {
  /** Needed when the label isn't plain text, or repeats. */
  key?: string;
  label: React.ReactNode;
  /** Under the label, in small type. */
  sub?: string;
  value: number;
  /** The value as text, always shown at the end of the bar. */
  display: string;
  href?: string;
  /** More about this bar, on hover and focus. The first line is its title. */
  tip?: string;
}

/** Amounts compared by length, largest first by convention. Bars start at the same zero line. */
export function BarList({
  label,
  items,
  max,
  tone = "blue",
  className,
}: {
  label: string;
  items: BarItem[];
  /** What a full-width bar stands for. Defaults to the largest value; pass 1 or 100 for shares of a whole. */
  max?: number;
  tone?: "blue" | "red";
  className?: string;
}) {
  const full = max ?? Math.max(...items.map((i) => i.value), 0);
  return (
    <ul
      aria-label={label}
      className={cn(
        "grid grid-cols-[fit-content(50%)_minmax(0,1fr)_auto] gap-x-3 sm:grid-cols-[fit-content(45%)_minmax(0,1fr)_auto] sm:gap-x-4",
        className,
      )}
    >
      {items.map((item) => (
        <li key={item.key ?? String(item.label)} className="col-span-3 grid grid-cols-subgrid">
          <div
            data-tip={item.tip}
            // Focusable only when hovering would reveal something more.
            tabIndex={item.tip && !item.href ? 0 : undefined}
            className="relative col-span-3 grid min-h-9 grid-cols-subgrid items-center py-1 hover:bg-wash"
          >
            <span className="min-w-0 text-table">
              {item.href ? (
                <Link href={item.href} className="link after:absolute after:inset-0">
                  {item.label}
                </Link>
              ) : (
                item.label
              )}
              {item.sub && <span className="block text-caption text-fg-muted">{item.sub}</span>}
            </span>
            <span aria-hidden className="h-3.5">
              <span
                className={cn("block h-full rounded-r-[4px]", tone === "red" ? "bg-risk-red" : "bg-series-1")}
                style={{ width: full > 0 && item.value > 0 ? `max(2px, ${(item.value / full) * 100}%)` : 0 }}
              />
            </span>
            <span className="nums text-right text-table">{item.display}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}
