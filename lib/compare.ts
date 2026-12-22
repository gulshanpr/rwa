import { CHAINS } from "./chains";
import { formatDuration, formatLoss, formatPct, formatUsd } from "./format";
import { CATEGORY_ORDER, type CategoryId, type Rating } from "./framework/types";
import { assetClassFromPath } from "./labels";
import { TINY_MARKET_USD } from "./lending";
import type { AssetRow } from "./rows";
import type { AssetClass, Chain } from "./schema/asset";
import { plural } from "./ui";

// What /screener compares, and how its filters and order are written in the address.

type MetricId = "value" | "trend" | "stage" | "solo" | "age" | "redeem" | "loss" | "top10" | "collateral";

export interface Metric {
  id: MetricId;
  /** Column heading. */
  label: string;
  /** The same on its own, for the menu on phones. */
  menu: string;
  /** What is measured, in a sentence or two. */
  help: string;
  /** The part of the asset's profile that explains the number. */
  segment: string | null;
  /** How it is drawn: against the largest value, against 100%, as a line, or as text alone. */
  draw: "bar" | "share" | "line" | "text";
  /** null: unknown. */
  value: (r: AssetRow) => number | null;
  /** Where it sorts, when that differs from `value`. */
  order?: (r: AssetRow) => number | null;
  text: (r: AssetRow) => string;
}

/** Change over the period of the small line, from its first point to its last. */
const trendChange = (r: AssetRow): number | null =>
  r.trend.length > 1 && r.trend[0] > 0 ? r.trend[r.trend.length - 1] / r.trend[0] - 1 : null;

const signed = (change: number): string => `${change > 0 ? "+" : change < 0 ? "−" : ""}${formatPct(Math.abs(change))}`;

export const METRICS: Metric[] = [
  {
    id: "value",
    label: "Value",
    menu: "Value",
    help: "What all its tokens are worth together.",
    segment: null,
    draw: "bar",
    value: (r) => r.aumUsd,
    text: (r) => (r.aumUsd === null ? "Not available" : formatUsd(r.aumUsd)),
  },
  {
    id: "trend",
    label: "Last 90 days",
    menu: "Growth in the last 90 days",
    help: "How that value moved in the last 90 days. Each line has its own scale.",
    segment: null,
    draw: "line",
    value: trendChange,
    text: (r) => {
      const change = trendChange(r);
      return change === null ? "Not available" : signed(change);
    },
  },
  {
    id: "stage",
    label: "Stage",
    menu: "Stage",
    help: "How little you have to trust the issuer, from Stage 0 to Stage 2. None means the basics aren't public.",
    segment: null,
    draw: "text",
    value: (r) => r.stage,
    order: (r) => r.stage ?? -1,
    text: (r) => (r.stage === null ? "None" : `Stage ${r.stage}`),
  },
  {
    id: "solo",
    label: "Accounts that can act alone",
    menu: "Accounts that can act alone",
    help: "Accounts where one key is enough to create, take or freeze tokens, or to change the contract.",
    segment: "control",
    draw: "bar",
    value: (r) => r.soloAccounts,
    text: (r) => (r.soloAccounts === 0 ? "None" : String(r.soloAccounts)),
  },
  {
    id: "age",
    label: "Age of the price",
    menu: "Age of the price",
    help: "Time since the price onchain was last updated. Some contracts work the price out themselves, so it is always current.",
    segment: "pricing",
    draw: "bar",
    value: (r) => r.priceAgeSeconds,
    order: (r) => r.priceAgeSeconds ?? (r.pricedByContract ? 0 : null),
    text: (r) =>
      r.priceAgeSeconds !== null
        ? formatDuration(r.priceAgeSeconds)
        : r.pricedByContract
          ? "Always current"
          : r.aumUsd === null
            ? "Not available"
            : "None onchain",
  },
  {
    id: "redeem",
    label: "Time to redeem",
    menu: "Time to redeem",
    help: "Business days until the issuer pays you back, once it accepts your request.",
    segment: "exit",
    draw: "bar",
    value: (r) => r.redeemDays,
    text: (r) => (r.redeemDays === null ? "Not public" : r.redeemDays === 0 ? "Same day" : plural(r.redeemDays, "day")),
  },
  {
    id: "loss",
    label: "Lost when selling $1M",
    menu: "Loss when selling $1M",
    help: "What you would lose by selling $1M of it on exchanges at once, instead of redeeming it.",
    segment: "exit",
    draw: "share",
    value: (r) => r.sellLossPct,
    order: (r) => r.sellLossPct ?? (r.noMarket ? 101 : null),
    text: (r) => (r.sellLossPct !== null ? formatLoss(r.sellLossPct) : r.noMarket ? "No buyers" : "Not measured"),
  },
  {
    id: "top10",
    label: "Held by top 10 wallets",
    menu: "Share held by the top 10 wallets",
    help: "The share of all tokens in the 10 largest wallets. If one of them leaves, there may be little left for the rest.",
    segment: "exit",
    draw: "share",
    value: (r) => r.top10Pct,
    text: (r) => (r.top10Pct === null ? "Not measured" : `${r.top10Pct}%`),
  },
  {
    id: "collateral",
    label: "Used as collateral",
    menu: "Value used as collateral",
    help: "The value put up in lending markets so its owners can borrow against it.",
    segment: "defi",
    draw: "bar",
    value: (r) => r.defiCollateralUsd,
    text: (r) =>
      r.defiCollateralUsd === null
        ? "Not available"
        : r.defiCollateralUsd === 0
          ? "None"
          : r.defiCollateralUsd < TINY_MARKET_USD
            ? "Under $1K"
            : formatUsd(r.defiCollateralUsd),
  },
];

export const CHECKS = [
  { id: "eoa", label: "One account can act alone", test: (r: AssetRow) => r.soloAccounts > 0 },
  { id: "staged", label: "Reached Stage 0", test: (r: AssetRow) => r.stage !== null },
  { id: "collateral", label: "Used as collateral", test: (r: AssetRow) => (r.defiCollateralUsd ?? 0) > 0 },
  { id: "stale", label: "Its price is late", test: (r: AssetRow) => r.priceLate },
] as const;

export type CheckId = (typeof CHECKS)[number]["id"];
type RatingFilter = Rating | "any" | "not-red";

export const RATING_FILTERS: { value: RatingFilter; label: string }[] = [
  { value: "any", label: "Any rating" },
  { value: "not-red", label: "Anything but red" },
  { value: "green", label: "Green" },
  { value: "yellow", label: "Yellow" },
  { value: "red", label: "Red" },
  { value: "unverified", label: "Unverified" },
];

export interface View {
  assetClass: AssetClass | "all";
  chain: Chain | "all";
  rating: RatingFilter;
  risk: CategoryId;
  checks: CheckId[];
  sort: MetricId | "asset";
  dir: "asc" | "desc";
}

/** Names go A to Z first, numbers largest first. */
export const firstDir = (sort: View["sort"]): View["dir"] => (sort === "asset" ? "asc" : "desc");

const oneOf = <T extends string>(value: string | null, allowed: readonly T[], fallback: T): T =>
  allowed.includes(value as T) ? (value as T) : fallback;

/** Reads the address. Anything it doesn't know falls back to the default. */
export function readView(params: Pick<URLSearchParams, "get">): View {
  const sort = oneOf(params.get("sort"), ["asset", ...METRICS.map((m) => m.id)] as const, "value");
  const checks = (params.get("show") ?? "").split(",");
  return {
    assetClass: assetClassFromPath(params.get("class") ?? "") ?? "all",
    chain: oneOf(params.get("chain"), ["all", ...(Object.keys(CHAINS) as Chain[])] as const, "all"),
    rating: oneOf(
      params.get("rating"),
      RATING_FILTERS.map((r) => r.value),
      "any",
    ),
    risk: oneOf(params.get("risk"), CATEGORY_ORDER, "control"),
    checks: CHECKS.filter((c) => checks.includes(c.id)).map((c) => c.id),
    sort,
    dir: oneOf(params.get("dir"), ["asc", "desc"] as const, firstDir(sort)),
  };
}

/** The rows a view shows, in its order. Unknown values always come last. */
export function applyView(rows: AssetRow[], view: View): AssetRow[] {
  const shown = rows.filter((r) => {
    const rating = r.categories[view.risk].rating;
    return (
      (view.assetClass === "all" || r.assetClass === view.assetClass) &&
      (view.chain === "all" || r.chains.includes(view.chain)) &&
      (view.rating === "any" || (view.rating === "not-red" ? rating !== "red" : rating === view.rating)) &&
      CHECKS.every((c) => !view.checks.includes(c.id) || c.test(r))
    );
  });
  const flip = view.dir === "asc" ? 1 : -1;
  if (view.sort === "asset") return shown.sort((a, b) => flip * a.ticker.localeCompare(b.ticker));
  const metric = METRICS.find((m) => m.id === view.sort)!;
  const order = metric.order ?? metric.value;
  return shown.sort((a, b) => {
    const [x, y] = [order(a), order(b)];
    if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1;
    return flip * (x - y);
  });
}
