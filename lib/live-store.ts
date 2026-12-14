import { and, desc, eq, gte, lte } from "drizzle-orm";
import { getDb, hasDatabase, schema } from "@/db/client";
import type { Asset, Chain } from "./schema/asset";
import { AlertSchema, LiveSchema, type Alert, type DefiMarket, type Live } from "./schema/live";

// Live data and alerts exist only in Postgres (the worker writes them). These read it directly, for scripts;
// pages go through the shared cache in site-live.ts. Select only the columns used: Neon bills every byte sent.

const DAY = 86_400_000;

/** The parts of an asset its live data depends on. Small, because it is part of the cache key. */
export interface LiveTarget {
  slug: string;
  chains: Chain[];
  hasOracle: boolean;
}

export const liveTarget = (asset: Asset): LiveTarget => ({
  slug: asset.slug,
  chains: asset.deployments.map((d) => d.chain),
  hasOracle: asset.pricing.reference.type === "oracle" && Boolean(asset.pricing.reference.address),
});

/** Throws when the database cannot be read. */
export async function readLive(asset: LiveTarget): Promise<Live | undefined> {
  const db = getDb();
  const s = schema;

  const supply = (
    await Promise.all(
      asset.chains.map(async (chain) => {
        const [row] = await db
          .select({
            totalSupply: s.assetsSnapshot.totalSupply,
            priceUsd: s.assetsSnapshot.priceUsd,
            source: s.assetsSnapshot.source,
            ts: s.assetsSnapshot.ts,
          })
          .from(s.assetsSnapshot)
          .where(and(eq(s.assetsSnapshot.assetSlug, asset.slug), eq(s.assetsSnapshot.chain, chain)))
          .orderBy(desc(s.assetsSnapshot.ts))
          .limit(1);
        return row?.totalSupply != null
          ? {
              chain,
              totalSupply: row.totalSupply,
              priceUsd: row.priceUsd ?? 0,
              source: row.source,
              ts: row.ts,
            }
          : undefined;
      }),
    )
  ).filter((x) => x !== undefined);
  if (supply.length === 0) return undefined;

  const aumWhere = (extra?: ReturnType<typeof lte>) =>
    and(eq(s.assetsSnapshot.assetSlug, asset.slug), eq(s.assetsSnapshot.chain, "all"), extra);
  const [aum] = await db
    .select({
      ts: s.assetsSnapshot.ts,
      aumUsd: s.assetsSnapshot.aumUsd,
      source: s.assetsSnapshot.source,
      sourceUrl: s.assetsSnapshot.sourceUrl,
    })
    .from(s.assetsSnapshot)
    .where(aumWhere())
    .orderBy(desc(s.assetsSnapshot.ts))
    .limit(1);
  const [aum30] = aum
    ? await db
        .select({ aumUsd: s.assetsSnapshot.aumUsd })
        .from(s.assetsSnapshot)
        .where(aumWhere(lte(s.assetsSnapshot.ts, new Date(aum.ts.getTime() - 30 * DAY))))
        .orderBy(desc(s.assetsSnapshot.ts))
        .limit(1)
    : [];
  const onchainAum = supply.reduce((sum, r) => sum + r.totalSupply * r.priceUsd, 0);

  const [reading] = asset.hasOracle
    ? await db
        .select({
          chain: s.oracleReading.chain,
          feed: s.oracleReading.feed,
          ts: s.oracleReading.ts,
          value: s.oracleReading.value,
          updatedAtOnchain: s.oracleReading.updatedAtOnchain,
        })
        .from(s.oracleReading)
        .where(eq(s.oracleReading.assetSlug, asset.slug))
        .orderBy(desc(s.oracleReading.ts))
        .limit(1)
    : [];

  const markets: DefiMarket[] = [];
  for (const protocol of ["morpho", "aave"] as const) {
    const [run] = await db
      .select({ value: s.cursor.value })
      .from(s.cursor)
      .where(eq(s.cursor.name, `defi:${protocol}:${asset.slug}`));
    if (!run) continue;
    const rows = await db
      .select({
        marketId: s.defiMarket.marketId,
        name: s.defiMarket.name,
        chain: s.defiMarket.chain,
        loanAsset: s.defiMarket.loanAsset,
        lltv: s.defiMarket.lltv,
        oracleAddress: s.defiMarket.oracleAddress,
        oracleType: s.defiMarket.oracleType,
        oracleDescription: s.defiMarket.oracleDescription,
        collateralUsd: s.defiMarket.collateralUsd,
        borrowUsd: s.defiMarket.borrowUsd,
        supplyUsd: s.defiMarket.supplyUsd,
        url: s.defiMarket.url,
      })
      .from(s.defiMarket)
      .where(
        and(
          eq(s.defiMarket.assetSlug, asset.slug),
          eq(s.defiMarket.protocol, protocol),
          gte(s.defiMarket.ts, new Date(run.value)),
        ),
      );
    for (const m of rows) {
      // Markets with nothing supplied or posted as collateral carry no exposure.
      if (m.collateralUsd === 0 && m.supplyUsd === 0 && m.borrowUsd === 0) continue;
      markets.push({
        marketId: m.marketId,
        protocol,
        name: m.name,
        chain: m.chain as Chain,
        loanAsset: m.loanAsset,
        lltv: m.lltv,
        oracle: {
          address: m.oracleAddress,
          type: m.oracleType as DefiMarket["oracle"]["type"],
          description: m.oracleDescription,
        },
        collateralUsd: m.collateralUsd,
        borrowUsd: m.borrowUsd,
        supplyUsd: m.supplyUsd,
        url: m.url,
      });
    }
  }

  const asOf = new Date(Math.max(...supply.map((r) => r.ts.getTime()), reading?.ts.getTime() ?? 0));
  return LiveSchema.parse({
    asset: asset.slug,
    asOf: asOf.toISOString(),
    supply: supply.map(({ ts: _ts, ...r }) => r),
    aum: aum?.aumUsd
      ? {
          usd: aum.aumUsd,
          usd30dAgo: aum30?.aumUsd ?? undefined,
          source: { name: aum.source, url: aum.sourceUrl ?? "https://defillama.com" },
        }
      : {
          usd: onchainAum,
          source: { name: "Onchain supply × price (tracked chains only)", url: "https://defillama.com" },
        },
    oracle: reading
      ? {
          chain: reading.chain,
          address: reading.feed,
          value: reading.value,
          updatedAt: reading.updatedAtOnchain.toISOString(),
        }
      : undefined,
    defiMarkets: markets,
    defiSource: { name: "Morpho API, Aave pools onchain", url: "https://app.morpho.org" },
  });
}

/** Live data read straight from Postgres; undefined without a database or when the read fails. For scripts. */
export async function getLive(asset: Asset): Promise<Live | undefined> {
  if (!hasDatabase()) return undefined;
  try {
    return await readLive(liveTarget(asset));
  } catch (e) {
    console.error(`live data for ${asset.slug}:`, e);
    return undefined;
  }
}

/** The 500 newest alerts. Throws when the database cannot be read. */
export async function readAlerts(): Promise<Alert[]> {
  const a = schema.alert;
  const rows = await getDb()
    .select({
      id: a.id,
      assetSlug: a.assetSlug,
      severity: a.severity,
      kind: a.kind,
      title: a.title,
      bodyMd: a.bodyMd,
      chain: a.chain,
      contract: a.contract,
      txHash: a.txHash,
      block: a.block,
      url: a.url,
      publishedAt: a.publishedAt,
    })
    .from(a)
    .orderBy(desc(a.publishedAt))
    .limit(500);
  return rows.map((r) =>
    AlertSchema.parse({
      id: r.id,
      asset: r.assetSlug,
      severity: r.severity,
      kind: r.kind,
      title: r.title,
      consequence: r.bodyMd,
      chain: r.chain ?? undefined,
      contract: r.contract ?? undefined,
      txHash: r.txHash ?? undefined,
      block: r.block ?? undefined,
      url: r.url ?? undefined,
      publishedAt: r.publishedAt.toISOString(),
    }),
  );
}
