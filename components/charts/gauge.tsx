import type { Color } from "@/lib/framework/types";
import { cn, RISK_WASH, RISK_WORD } from "@/lib/ui";
import { Mark } from "../risk/mark";

export interface Zone {
  /** Where this zone ends; the next one starts there. */
  to: number;
  color: Color;
}

/**
 * A measured value against the rule that rates it: the tinted zones are the rule, the needle is the asset.
 * Values past the end of the scale sit at its edge; the number is always written out.
 */
export function Gauge({
  label,
  display,
  value,
  zones,
  limits,
  rule,
  source,
  className,
}: {
  label: React.ReactNode;
  /** The value as text. */
  display: string;
  value: number;
  /** From 0 up, in order. */
  zones: Zone[];
  /** Words under the zone boundaries, e.g. "20%". */
  limits: { at: number; text: string }[];
  /** The rule in words: "Red above 20%". */
  rule: string;
  source?: React.ReactNode;
  className?: string;
}) {
  const max = zones[zones.length - 1].to;
  const pct = (n: number) => (Math.min(Math.max(n, 0), max) / max) * 100;
  const zone = zones.find((z) => value <= z.to) ?? zones[zones.length - 1];
  return (
    <div className={cn("border-b border-line py-4", className)}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
        <p className="text-table">
          {label} {source}
        </p>
        <p className="inline-flex items-center gap-2 font-bold">
          <Mark rating={zone.color} />
          {display}
          <span className="sr-only">, {RISK_WORD[zone.color].toLowerCase()}</span>
        </p>
      </div>
      <div aria-hidden className="mt-2.5">
        <div className="relative flex h-3.5 gap-0.5">
          {zones.map((z, i) => (
            <span
              key={z.to}
              className={cn("h-full first:rounded-l-[4px] last:rounded-r-[4px]", RISK_WASH[z.color])}
              style={{ width: `${pct(z.to) - pct(i === 0 ? 0 : zones[i - 1].to)}%` }}
            />
          ))}
          <span
            className="absolute -inset-y-1 w-1 -translate-x-1/2 rounded-full bg-fg ring-2 ring-page"
            style={{ left: `clamp(2px, ${pct(value)}%, calc(100% - 2px))` }}
          />
        </div>
        <div className="nums relative mt-1.5 h-[18px] text-caption text-fg-subtle">
          {limits.map((l) => {
            const at = pct(l.at);
            return (
              <span
                key={l.at}
                className={cn(
                  "absolute whitespace-nowrap",
                  at > 88 ? "-translate-x-full" : at > 8 ? "-translate-x-1/2" : "",
                )}
                style={{ left: `${at}%` }}
              >
                {l.text}
              </span>
            );
          })}
        </div>
      </div>
      <p className="mt-0.5 text-small text-fg-muted">{rule}</p>
    </div>
  );
}
