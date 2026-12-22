import { Check, Minus, X } from "lucide-react";
import type { Requirement, Stage, StageResult } from "@/lib/framework/stages";
import { cn } from "@/lib/ui";

export const STAGE_NAMES: Record<Stage, string> = { 0: "Disclosed", 1: "Protected", 2: "Trust-minimized" };

/** What a holder gets at each stage. */
const STAGE_MEANING: Record<Stage, string> = {
  0: "The basics are public.",
  1: "Holders are protected if the issuer fails.",
  2: "Holders don't depend on the issuer's goodwill.",
};

const STATUS: Record<Requirement["status"], { icon: React.ReactNode; word: string }> = {
  met: { icon: <Check className="size-4 text-accent" strokeWidth={2.75} aria-hidden />, word: "Met" },
  unmet: { icon: <X className="size-4 text-fg" strokeWidth={2.5} aria-hidden />, word: "Not met" },
  "not-assessed": { icon: <Minus className="size-4 text-fg-subtle" aria-hidden />, word: "Not assessed yet" },
};

/** The three stages side by side, with what each one needs and which of it is there. */
export function Stages({ result }: { result: StageResult }) {
  return (
    <ol className="grid gap-x-8 gap-y-7 md:grid-cols-3">
      {([0, 1, 2] as const).map((s) => {
        const needs = result.requirements.filter((r) => r.stage === s);
        const met = needs.filter((r) => r.status === "met").length;
        const reached = result.stage !== null && result.stage >= s;
        return (
          <li key={s} className="min-w-0">
            <h3 className="flex items-baseline justify-between gap-3 text-h3">
              <span>
                Stage {s}: {STAGE_NAMES[s]}
              </span>
              <span className="nums text-small font-normal text-fg-muted">
                {met} of {needs.length}
              </span>
            </h3>
            {/* One block per requirement, filled when it is met. */}
            <div aria-hidden className="mt-2 flex gap-0.5">
              {needs.map((r, i) => (
                <span
                  key={r.id}
                  className={cn(
                    "h-1.5 flex-1 first:rounded-l-[3px] last:rounded-r-[3px]",
                    i < met ? "bg-accent" : "bg-wash-strong",
                  )}
                />
              ))}
            </div>
            <p className="mt-2 text-small text-fg-muted">
              {STAGE_MEANING[s]}
              {reached && <strong className="text-fg"> Reached.</strong>}
            </p>
            <ul className="mt-2">
              {needs.map((r) => (
                <li key={r.id} className="flex items-start gap-2 py-1 text-table">
                  <span className="mt-[3px] shrink-0">{STATUS[r.status].icon}</span>
                  <span className={cn(r.status !== "met" && "text-fg-muted")}>
                    <span className="sr-only">{STATUS[r.status].word}: </span>
                    {r.text}
                    {r.status === "not-assessed" && " (needs a legal review)"}
                  </span>
                </li>
              ))}
            </ul>
          </li>
        );
      })}
    </ol>
  );
}
