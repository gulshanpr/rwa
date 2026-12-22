import { formatDuration, formatLoss, formatPct } from "./format";
import { hasMarket } from "./framework/exit";
import type { PowerRow } from "./framework/permissions";
import { CATEGORY_LABELS, CATEGORY_ORDER, type CategoryId } from "./framework/types";
import type { AssetProfile } from "./profile";
import type { Asset } from "./schema/asset";
import { listOf, plural } from "./ui";

// Sentences the pages build from the data, in words that need no background.

/** "USYC is rated red for control, transparency and pricing". */
export function verdict(profile: AssetProfile): string {
  const { asset, rating } = profile;
  const rated = CATEGORY_ORDER.filter((c) => rating.categories[c].rating !== "not-assessed");
  const withRating = (r: string) => rated.filter((c) => rating.categories[c].rating === r);
  const names = (cs: CategoryId[]) => listOf(cs.map((c) => CATEGORY_LABELS[c].toLowerCase()));
  const red = withRating("red");
  if (red.length === rated.length) return `${asset.ticker} is rated red for every risk we rate`;
  if (red.length > 0) return `${asset.ticker} is rated red for ${names(red)}`;
  const unverified = withRating("unverified");
  if (unverified.length > 0) return `No red rating, but we couldn't verify ${names(unverified)}`;
  const yellow = withRating("yellow");
  if (yellow.length > 0) return `No red rating. Weak points: ${names(yellow)}`;
  return `${asset.ticker} is rated green for every risk we rate`;
}

/** First sentence of the description, and what follows it. */
export function splitDescription(text: string): [string, string] {
  const end = text.search(/\.\s+(?=[A-Z])/);
  return end === -1 ? [text, ""] : [text.slice(0, end + 1), text.slice(end + 1).trim()];
}

/** "Up 4.1%", "Down 0.3%", "Unchanged". */
export function changeWord(change: number): string {
  const pct = formatPct(Math.abs(change), 1);
  return pct === "0%" ? "Unchanged" : `${change > 0 ? "Up" : "Down"} ${pct}`;
}

/** Business days from "T+31". */
export const settlementDays = (settlement: string): number => Number(settlement.replace("T+", ""));

export function settlementWord(settlement: string): string {
  const days = settlementDays(settlement);
  return days === 0 ? "Same day" : plural(days, "business day");
}

export const DEALING_WORDS: Record<Asset["exit"]["dealing"]["value"], string> = {
  continuous: "at any time",
  daily: "every business day",
  weekly: "once a week",
  monthly: "once a month",
  quarterly: "once a quarter",
};

/** What selling $1M on exchanges does to the price, or why it can't be done. */
export function sellOneMillion(profile: AssetProfile): { value?: string; note: string } {
  const quote = profile.measured?.dex.quotes[0];
  if (!quote) return { note: "Not measured yet" };
  if (!quote.routed || quote.slippagePct === undefined) return { value: "No buyers", note: "No exchange trades it" };
  return {
    value: `${formatLoss(quote.slippagePct)} lost`,
    note: hasMarket(profile.measured) ? "Against its price, on exchanges" : "Exchanges hold only scraps of it",
  };
}

/** Who can replace a contract's code, and what slows them down. */
export function upgradeWord(row: PowerRow | undefined): string {
  if (!row) return "Nobody: the code can't be replaced";
  const { path, delaySeconds } = row.holder;
  const who = path[path.length - 1].label;
  return `${who}, ${delaySeconds > 0 ? `after ${formatDuration(delaySeconds)}` : "with no delay"}`;
}
