import Link from "next/link";
import { SEVERITIES, SEVERITY_LABELS } from "@/lib/alerts";
import type { AlertSeverity } from "@/lib/schema/live";
import { cn, plural } from "@/lib/ui";
import { SEVERITY_FILL } from "./severity";

export interface AssetAlerts {
  slug: string;
  ticker: string;
  count: Record<AlertSeverity, number>;
  total: number;
}

/** Alerts per asset, each bar split by severity in the colors of the weekly chart next to it. */
export function AssetBars({ items }: { items: AssetAlerts[] }) {
  const most = Math.max(...items.map((i) => i.total));
  return (
    <ul aria-label="Changes per asset" className="grid grid-cols-[fit-content(45%)_minmax(0,1fr)_auto] gap-x-4">
      {items.map((item) => {
        const parts = SEVERITIES.filter((s) => item.count[s] > 0);
        const words = parts.map((s) => `${item.count[s]} ${SEVERITY_LABELS[s].toLowerCase()}`);
        return (
          <li
            key={item.slug}
            data-tip={[`${item.ticker}: ${plural(item.total, "change")}`, ...words].join("\n")}
            className="relative col-span-3 grid min-h-9 grid-cols-subgrid items-center py-1 hover:bg-wash"
          >
            <Link
              href={`/assets/${item.slug}/history`}
              className="link truncate text-table after:absolute after:inset-0"
            >
              {item.ticker}
              <span className="sr-only">: {words.join(", ")}</span>
            </Link>
            <span aria-hidden className="flex h-3.5 gap-0.5" style={{ width: `${(item.total / most) * 100}%` }}>
              {parts.map((s) => (
                <span
                  key={s}
                  className={cn("block h-full min-w-1 last:rounded-r-[4px]", SEVERITY_FILL[s])}
                  style={{ flexGrow: item.count[s], flexBasis: 0 }}
                />
              ))}
            </span>
            <span aria-hidden className="nums text-right text-table">
              {item.total}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
