import { cn, RISK_WASH, ratingWord, type RiskVisual } from "@/lib/ui";
import type { CategoryResult } from "@/lib/framework/types";

/**
 * The rating marks. Each has its own shape as well as its color, so they can be told apart without seeing hue:
 * green circle, yellow triangle, red diamond, a ringed question mark for unverified, a dash for not assessed.
 */
export function Mark({ rating, size = 16, className }: { rating: RiskVisual; size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} aria-hidden className={cn("shrink-0", className)}>
      {SHAPES[rating]}
    </svg>
  );
}

const SHAPES: Record<RiskVisual, React.ReactNode> = {
  green: <circle cx="8" cy="8" r="6.25" fill="var(--risk-green)" />,
  yellow: (
    <path
      d="M8 2.4 14.3 13.2H1.7Z"
      fill="var(--risk-yellow)"
      stroke="var(--risk-yellow)"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
  ),
  red: (
    <path
      d="M8 1.7 14.3 8 8 14.3 1.7 8Z"
      fill="var(--risk-red)"
      stroke="var(--risk-red)"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
  ),
  unverified: (
    <>
      <circle cx="8" cy="8" r="6.4" fill="var(--page)" stroke="var(--ink-muted)" strokeWidth="1.2" />
      <path
        d="M6.1 6.5a1.95 1.95 0 1 1 2.75 1.78c-.55.25-.85.55-.85 1.12"
        fill="none"
        stroke="var(--ink)"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
      <circle cx="8" cy="11.4" r=".85" fill="var(--ink)" />
    </>
  ),
  "not-assessed": <rect x="3.5" y="7.1" width="9" height="1.8" rx=".9" fill="var(--risk-none)" />,
  grey: <circle cx="8" cy="8" r="4.6" fill="none" stroke="var(--risk-none)" strokeWidth="1.6" />,
};

/** The rating of a page or section, large enough to be the first thing read after its title. */
export function RatingTag({
  result,
  className,
}: {
  result: Pick<CategoryResult, "rating" | "floor">;
  className?: string;
}) {
  const wash = RISK_WASH[result.rating === "unverified" ? (result.floor ?? "unverified") : result.rating];
  return (
    <span
      className={cn("inline-flex items-center gap-2 rounded-control px-2.5 py-1 text-table font-bold", wash, className)}
    >
      <Mark rating={result.rating} />
      {ratingWord(result)}
    </span>
  );
}
