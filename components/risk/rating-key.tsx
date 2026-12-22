import type { Rating } from "@/lib/framework/types";
import { cn, RISK_WORD } from "@/lib/ui";
import { Mark } from "./mark";

const MEANING: Record<Rating, string> = {
  green: "no known problem",
  yellow: "a weakness",
  red: "a serious problem",
  unverified: "a key fact isn't public",
  "not-assessed": "not rated yet",
};

/** What the marks mean, in the words the ratings use. Goes above anything that shows marks alone. */
export function RatingKey({ ratings, className }: { ratings: Rating[]; className?: string }) {
  return (
    <ul className={cn("flex flex-wrap gap-x-5 gap-y-1.5 text-small text-fg-muted", className)}>
      {ratings.map((r) => (
        <li key={r} className="inline-flex items-center gap-1.5">
          <Mark rating={r} size={15} />
          <span>
            <strong className="text-fg">{RISK_WORD[r]}</strong> {MEANING[r]}
          </span>
        </li>
      ))}
    </ul>
  );
}
