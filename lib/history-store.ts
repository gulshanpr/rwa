import { and, asc, desc, gte, sql } from "drizzle-orm";
import { schema, type Db } from "@/db/client";
import { HISTORY_DAYS, type AssetHistory } from "./history";
import type { LiveTarget } from "./live-store";

/**
 * Daily history for every asset, in two queries. The worker writes supply hourly and lending markets hourly;
 * Postgres reduces that to one row per asset and day, because Neon bills every byte sent.
 * Throws when the database cannot be read.
 */
export async function readHistory(
  db: Db,
  assets: LiveTarget[],
  now: Date = new Date(),
): Promise<Record<string, AssetHistory>> {
  const out: Record<string, AssetHistory> = Object.fromEntries(
    assets.map((a) => [a.slug, { value: [], price: [], lending: [] }]),
  );
  if (assets.length === 0) return out;
  const since = new Date(now.getTime() - HISTORY_DAYS * 86_400_000);

  const s = schema.assetsSnapshot;
  const day = sql<string>`to_char(${s.ts} at time zone 'UTC', 'YYYY-MM-DD')`;
  const last = db
    .selectDistinctOn([s.assetSlug, s.chain, day], {
      assetSlug: s.assetSlug,
      chain: s.chain,
      day: day.as("day"),
      totalSupply: s.totalSupply,
      priceUsd: s.priceUsd,
      aumUsd: s.aumUsd,
    })
    .from(s)
    .where(gte(s.ts, since))
    .orderBy(s.assetSlug, s.chain, day, desc(s.ts))
    .as("last_of_day");
  // The price on the asset's first chain: other chains can carry a market price instead of the reference one.
  const priced = sql.join(
    assets.map((a) => sql`(${a.slug}, ${a.chains[0]})`),
    sql`, `,
  );
  const onchain = sql`${last.chain} <> 'all'`;
  const values = await db
    .select({
      assetSlug: last.assetSlug,
      day: last.day,
      fundUsd: sql<number | null>`max(${last.aumUsd}) filter (where ${last.chain} = 'all')`,
      onchainUsd: sql<number | null>`sum(${last.totalSupply} * ${last.priceUsd}) filter (where ${onchain})`,
      chains: sql<number>`(count(*) filter (where ${onchain}))::int`,
      priceUsd: sql<
        number | null
      >`max(${last.priceUsd}) filter (where (${last.assetSlug}, ${last.chain}) in (${priced}))`,
    })
    .from(last)
    .groupBy(last.assetSlug, last.day)
    .orderBy(asc(last.day));

  // Same rule as the headline value (readLive): the fund total when a source reports one, else supply × price.
  const hasFundTotal = new Set(values.filter((r) => r.fundUsd != null).map((r) => r.assetSlug));
  const chainCount = new Map(assets.map((a) => [a.slug, a.chains.length]));
  for (const r of values) {
    const h = out[r.assetSlug];
    if (!h) continue;
    // Days before every chain was tracked would show a false jump in value.
    const usd = hasFundTotal.has(r.assetSlug)
      ? r.fundUsd
      : r.chains === chainCount.get(r.assetSlug)
        ? r.onchainUsd
        : null;
    if (usd != null) h.value.push([r.day, usd]);
    if (r.priceUsd != null) h.price.push([r.day, r.priceUsd]);
  }

  const m = schema.defiMarket;
  const marketDay = sql<string>`to_char(${m.ts} at time zone 'UTC', 'YYYY-MM-DD')`;
  const lastMarket = db
    .selectDistinctOn([m.assetSlug, m.marketId, marketDay], {
      assetSlug: m.assetSlug,
      marketId: m.marketId,
      day: marketDay.as("day"),
      collateralUsd: m.collateralUsd,
      borrowUsd: m.borrowUsd,
    })
    .from(m)
    .where(and(gte(m.ts, since)))
    .orderBy(m.assetSlug, m.marketId, marketDay, desc(m.ts))
    .as("last_market_of_day");
  const lending = await db
    .select({
      assetSlug: lastMarket.assetSlug,
      day: lastMarket.day,
      collateralUsd: sql<number>`sum(${lastMarket.collateralUsd})`,
      borrowUsd: sql<number>`sum(${lastMarket.borrowUsd})`,
    })
    .from(lastMarket)
    .groupBy(lastMarket.assetSlug, lastMarket.day)
    .orderBy(asc(lastMarket.day));
  for (const r of lending) out[r.assetSlug]?.lending.push([r.day, r.collateralUsd, r.borrowUsd]);

  return out;
}
