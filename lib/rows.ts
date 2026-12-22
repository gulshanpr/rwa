import { CATEGORY_LABELS, CATEGORY_ORDER, type CategoryId, type Color, type Rating } from "./framework";
import type { Stage } from "./framework/stages";
import { endingAt, sumByDay, thin, type DayPoint } from "./history";
import { ASSET_CLASSES, getProfiles, type AssetProfile, type Flag } from "./profile";
import type { Asset, AssetClass, Chain } from "./schema/asset";
import { getSiteHistory } from "./site-live";

export interface CategoryCell {
  rating: Rating;
  floor?: Color;
  headline: string;
}

/** One asset in a list or comparison. null: not known, or not public. It never stands for zero. */
export interface AssetRow {
  slug: string;
  ticker: string;
  name: string;
  manager: string;
  platform: string;
  assetClass: AssetClass;
  assetClassLabel: string;
  investorType: Asset["access"]["investorType"]["value"];
  aumUsd: number | null;
  change30d: number | null;
  /** Value over the last 90 days, one point every three days. Empty without history. */
  trend: number[];
  chains: Chain[];
  categories: Record<CategoryId, CategoryCell>;
  /** null: below Stage 0. */
  stage: Stage | null;
  onchainData: boolean;
  flags: Flag[];
  /** Accounts that can use a critical or high power alone. */
  soloAccounts: number;
  /** null for tokens priced by their own contract: there is no feed that can go stale. */
  priceAgeSeconds: number | null;
  priceLate: boolean;
  pricedByContract: boolean;
  /** Days until a redemption pays out, once accepted. */
  redeemDays: number | null;
  /** Percent lost selling $1M on exchanges right now. */
  sellLossPct: number | null;
  /** No exchange would take a $1M sell at all. */
  noMarket: boolean;
  top10Pct: number | null;
  defiCollateralUsd: number | null;
}

/** The quote every asset is compared on. */
const COMPARE_SELL_USD = 1_000_000;

function toRow(p: AssetProfile, history: DayPoint[] | undefined): AssetRow {
  const { rating, asset, stats, measured, live } = p;
  const quote = measured?.dex.quotes.find((q) => q.sizeUsd === COMPARE_SELL_USD);
  const settlement = asset.exit.redemption.settlement;
  const value = history && live ? endingAt(history, live.asOf.slice(0, 10), live.aum.usd) : history;
  return {
    slug: asset.slug,
    ticker: asset.ticker,
    name: asset.name,
    manager: p.entities.manager?.name ?? asset.manager,
    platform: p.entities.platform?.name ?? asset.platform,
    assetClass: asset.assetClass,
    assetClassLabel: ASSET_CLASSES[asset.assetClass].label,
    investorType: asset.access.investorType.value,
    aumUsd: stats.aumUsd ?? null,
    change30d: stats.aumDelta30d ?? null,
    trend: value ? thin(value, 90, 3) : [],
    chains: asset.deployments.map((d) => d.chain),
    categories: Object.fromEntries(
      CATEGORY_ORDER.map((c) => {
        const r = rating.categories[c];
        return [c, { rating: r.rating, ...(r.floor ? { floor: r.floor } : {}), headline: r.headline }];
      }),
    ) as AssetRow["categories"],
    stage: rating.stage.stage,
    onchainData: rating.onchainData,
    flags: p.flags,
    soloAccounts: stats.soloAccounts,
    priceAgeSeconds: stats.oracle?.ageSeconds ?? null,
    priceLate: stats.oracle ? stats.oracle.freshness !== "on-schedule" : false,
    pricedByContract: asset.pricing.reference.type === "vault",
    redeemDays: settlement.status === "public" ? Number(settlement.value.replace("T+", "")) : null,
    sellLossPct: quote?.routed ? (quote.slippagePct ?? null) : null,
    noMarket: quote ? !quote.routed : false,
    top10Pct: measured?.holders?.top10Pct ?? null,
    defiCollateralUsd: stats.defiCollateralUsd ?? null,
  };
}

export async function assetRows(): Promise<AssetRow[]> {
  const [profiles, history] = await Promise.all([getProfiles(), getSiteHistory()]);
  return profiles.map((p) => toRow(p, history?.[p.asset.slug]?.value));
}

export interface CategoryTally {
  category: CategoryId;
  label: string;
  /** Assets with each rating. */
  count: Record<Rating, number>;
  /** Share of tracked value rated red, 0 to 1; undefined without live values. */
  redValueShare?: number;
  /** Assets rated red, largest first. */
  redTickers: string[];
}

/** How the ratings in each category are spread, by number of assets and by value. Skips unassessed categories. */
export function categoryTallies(rows: AssetRow[]): CategoryTally[] {
  const total = rows.reduce((s, r) => s + (r.aumUsd ?? 0), 0);
  return CATEGORY_ORDER.filter((c) => rows.some((r) => r.categories[c].rating !== "not-assessed")).map((category) => {
    const count: Record<Rating, number> = { green: 0, yellow: 0, red: 0, unverified: 0, "not-assessed": 0 };
    for (const r of rows) count[r.categories[category].rating] += 1;
    const red = rows.filter((r) => r.categories[category].rating === "red");
    return {
      category,
      label: CATEGORY_LABELS[category],
      count,
      redValueShare: total > 0 ? red.reduce((s, r) => s + (r.aumUsd ?? 0), 0) / total : undefined,
      redTickers: red.map((r) => r.ticker),
    };
  });
}

export interface Share {
  label: string;
  value: number;
  tickers: string[];
}

/** Tracked value grouped by `key`, largest first. */
export function valueBy(rows: AssetRow[], key: (r: AssetRow) => string): Share[] {
  const groups = new Map<string, Share>();
  for (const r of rows) {
    const label = key(r);
    const g = groups.get(label) ?? { label, value: 0, tickers: [] };
    g.value += r.aumUsd ?? 0;
    g.tickers.push(r.ticker);
    groups.set(label, g);
  }
  return [...groups.values()].sort((a, b) => b.value - a.value);
}

/** Total tracked value per day for each asset class, ending at today's values. */
export async function valueHistoryByClass(): Promise<{ assetClass: AssetClass; points: DayPoint[] }[] | undefined> {
  const [profiles, history] = await Promise.all([getProfiles(), getSiteHistory()]);
  if (!history) return undefined;
  const series = (Object.keys(ASSET_CLASSES) as AssetClass[]).map((assetClass) => ({
    assetClass,
    points: sumByDay(
      profiles
        .filter((p) => p.asset.assetClass === assetClass)
        .flatMap((p) => {
          const h = history[p.asset.slug]?.value;
          if (!h || !p.live) return [];
          return [endingAt(h, p.live.asOf.slice(0, 10), p.live.aum.usd)];
        }),
    ),
  }));
  // Stacked series need the same days.
  const shared = new Set(
    series[0].points.map(([d]) => d).filter((d) => series.every((s) => s.points.some(([x]) => x === d))),
  );
  const out = series.map((s) => ({ ...s, points: s.points.filter(([d]) => shared.has(d)) }));
  return out.every((s) => s.points.length > 1) ? out : undefined;
}
