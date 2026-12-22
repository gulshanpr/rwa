import type { Color } from "@/lib/framework/types";
import { cn } from "@/lib/ui";
import { Mark } from "../risk/mark";

/**
 * Steps from worst to best, and how far up this asset is. The bracket underneath spans the steps that are good
 * enough, so the gap between the filled steps and the bracket is the finding.
 */
export function Ladder({
  question,
  steps,
  reached,
  needed,
  color,
  note,
}: {
  question: string;
  /** Worst first. */
  steps: string[];
  /** Index of the step it is on. */
  reached: number;
  /** Index of the first step that is good enough. */
  needed: number;
  color: Color;
  note?: React.ReactNode;
}) {
  // With many steps, the narrow ones have no room for a name: only the step it is on and the one it needs keep theirs.
  const hide = steps.length > 5 ? "@max-[27rem]:sr-only" : steps.length > 4 && "@max-[19.5rem]:sr-only";
  return (
    <div className="@container border-b border-line py-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
        <p className="text-table">{question}</p>
        <p className="inline-flex items-center gap-2 font-bold">
          <Mark rating={color} />
          {steps[reached]}
        </p>
      </div>
      <ol
        aria-label={`Worst to best. Good enough from “${steps[needed]}”.`}
        className="mt-2.5 grid gap-x-0.5"
        style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(min-content, 1fr))` }}
      >
        {steps.map((s, i) => (
          <li key={s} className="min-w-0" aria-current={i === reached ? "step" : undefined}>
            <span
              aria-hidden
              className={cn(
                "block h-3.5",
                i === 0 && "rounded-l-[4px]",
                i === steps.length - 1 && "rounded-r-[4px]",
                i <= reached ? "bg-series-1" : "bg-wash-strong",
              )}
            />
            <span
              className={cn(
                "mt-1.5 block pr-1 text-caption leading-[16px]",
                i === reached ? "font-bold" : "text-fg-muted",
                i !== reached && i !== needed && hide,
              )}
            >
              {s}
            </span>
          </li>
        ))}
        <li
          aria-hidden
          className="mt-1.5 border-t-2 border-fg pt-1 text-caption leading-[16px] whitespace-nowrap text-fg-muted"
          style={{ gridColumn: `${needed + 1} / -1` }}
        >
          Good enough
        </li>
      </ol>
      {note && <p className="mt-1.5 text-small text-fg-muted">{note}</p>}
    </div>
  );
}
