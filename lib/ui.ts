import { clsx, type ClassValue } from "clsx";
import type { CategoryResult, Finding, Rating, Tone } from "./framework/types";

export function cn(...inputs: ClassValue[]): string {
  return clsx(inputs);
}

/** Everything that can be drawn as a risk mark: a category rating, or a tone for powers, flags and alerts. */
export type RiskVisual = Rating | Tone;

/** Background of a table cell or tag that holds a mark. Unverified takes the color it is at least. */
export const RISK_WASH: Record<RiskVisual, string> = {
  green: "bg-risk-green-wash",
  yellow: "bg-risk-yellow-wash",
  red: "bg-risk-red-wash",
  unverified: "bg-wash",
  "not-assessed": "bg-wash",
  grey: "bg-wash",
};

export const RISK_WORD: Record<RiskVisual, string> = {
  green: "Green",
  yellow: "Yellow",
  red: "Red",
  unverified: "Unverified",
  "not-assessed": "Not assessed",
  grey: "Not rated",
};

/** "Unverified, at least yellow" when we know the floor. */
export function ratingWord(r: Pick<CategoryResult, "rating" | "floor">): string {
  return r.rating === "unverified" && r.floor && r.floor !== "green"
    ? `Unverified, at least ${r.floor}`
    : RISK_WORD[r.rating];
}

export const findingVisual = (f: Pick<Finding, "color">): RiskVisual =>
  f.color === "unknown" ? "unverified" : f.color;

/** "3 assets", "1 asset". */
export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;
}

/** "a, b and c". */
export function listOf(items: string[]): string {
  return items.length < 2 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}
