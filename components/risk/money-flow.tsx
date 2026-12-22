import { ArrowRight } from "lucide-react";
import type { Rating } from "@/lib/framework/types";
import { Mark } from "./mark";

export interface FlowStep {
  /** What happens here, from the holder's side: "The custodian holds the assets". */
  what: string;
  who: React.ReactNode;
  rating?: Rating;
}

/** The path a holder's money takes, left to right, or top to bottom on a phone. */
export function MoneyFlow({ steps }: { steps: FlowStep[] }) {
  return (
    <ol className="grid gap-y-2 md:grid-flow-col md:auto-cols-fr md:gap-x-9">
      {steps.map((s, i) => (
        <li key={s.what} className="relative flex flex-col bg-wash px-4 py-3.5">
          <span className="text-small text-fg-muted">{s.what}</span>
          <span className="mt-1 flex items-start gap-2 font-bold wrap-anywhere">
            {s.rating && <Mark rating={s.rating} className="mt-[5px]" />}
            <span className="min-w-0">{s.who}</span>
          </span>
          {i < steps.length - 1 && (
            <ArrowRight
              aria-hidden
              className="absolute top-1/2 -right-[27px] hidden size-[18px] -translate-y-1/2 text-fg-subtle md:block"
            />
          )}
        </li>
      ))}
    </ol>
  );
}
