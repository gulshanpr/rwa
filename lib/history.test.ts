import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeAll, describe, expect, test } from "bun:test";
import { schema, type Db } from "@/db/client";
import { changeOver, endingAt, sumByDay, thin, valueDaysAgo, type DayPoint } from "./history";
import { readHistory } from "./history-store";

describe("history helpers", () => {
  const points: DayPoint[] = [
    ["2026-10-01", 100],
    ["2026-10-02", 110],
    ["2026-10-04", 121],
  ];

  test("valueDaysAgo takes the last value on or before that day", () => {
    expect(valueDaysAgo(points, 0)).toBe(121);
    expect(valueDaysAgo(points, 1)).toBe(110);
    expect(valueDaysAgo(points, 3)).toBe(100);
    expect(valueDaysAgo(points, 4)).toBeUndefined();
  });

  test("changeOver is unknown when history is too short, not zero", () => {
    expect(changeOver(points, 3)).toBeCloseTo(0.21);
    expect(changeOver(points, 30)).toBeUndefined();
    expect(changeOver([], 1)).toBeUndefined();
  });

  test("sumByDay skips days one series is missing", () => {
    const other: DayPoint[] = [
      ["2026-10-01", 1],
      ["2026-10-04", 2],
    ];
    expect(sumByDay([points, other, []])).toEqual([
      ["2026-10-01", 101],
      ["2026-10-04", 123],
    ]);
  });

  test("endingAt replaces a point from the same day; thin always keeps the last value", () => {
    expect(endingAt(points, "2026-10-04", 130).at(-1)).toEqual(["2026-10-04", 130]);
    expect(endingAt(points, "2026-10-05", 130)).toHaveLength(4);
    expect(thin(points, 90, 2)).toEqual([100, 121]);
  });
});

describe("history from Postgres", () => {
  let db: Db;
  const now = new Date("2026-10-10T12:00:00Z");
  const snap = (
    assetSlug: string,
    chain: string,
    ts: string,
    v: { supply?: number; price?: number; aum?: number },
  ) => ({
    assetSlug,
    chain,
    ts: new Date(ts),
    totalSupply: v.supply,
    priceUsd: v.price,
    aumUsd: v.aum,
    source: "test",
  });
  const market = (marketId: string, ts: string, collateralUsd: number, borrowUsd: number) => ({
    assetSlug: "one",
    marketId,
    protocol: "morpho",
    chain: "ethereum",
    name: marketId,
    collateralAsset: "ONE",
    loanAsset: "USDC",
    lltv: 0.8,
    oracleAddress: "0x",
    oracleType: "nav-feed",
    oracleDescription: "",
    url: "https://example.com",
    collateralUsd,
    borrowUsd,
    supplyUsd: 0,
    ts: new Date(ts),
  });

  beforeAll(async () => {
    const pg = drizzle(new PGlite(), { schema });
    await migrate(pg, { migrationsFolder: "db/migrations" });
    db = pg as unknown as Db;
    await db.insert(schema.assetsSnapshot).values([
      // "one" lives on two chains and no source reports a fund total, so value is supply × price.
      snap("one", "ethereum", "2026-10-07T10:00:00Z", { supply: 90, price: 1 }),
      snap("one", "ethereum", "2026-10-08T01:00:00Z", { supply: 100, price: 1 }),
      snap("one", "ethereum", "2026-10-08T23:00:00Z", { supply: 100, price: 1.1 }),
      snap("one", "base", "2026-10-08T23:00:00Z", { supply: 10, price: 9 }),
      snap("one", "ethereum", "2026-10-09T12:00:00Z", { supply: 100, price: 1.2 }),
      snap("one", "base", "2026-10-09T12:00:00Z", { supply: 20, price: 9 }),
      // "two" has a fund total, which wins over supply × price.
      snap("two", "ethereum", "2026-10-09T12:00:00Z", { supply: 1, price: 5 }),
      snap("two", "all", "2026-10-09T06:00:00Z", { aum: 700 }),
      snap("two", "all", "2026-10-09T18:00:00Z", { aum: 750 }),
      // Older than the window.
      snap("two", "all", "2026-01-01T00:00:00Z", { aum: 1 }),
    ]);
    await db
      .insert(schema.defiMarket)
      .values([
        market("a", "2026-10-09T01:00:00Z", 5, 1),
        market("a", "2026-10-09T02:00:00Z", 50, 10),
        market("b", "2026-10-09T02:00:00Z", 7, 3),
      ]);
  });

  test("one row per day: the last reading, the reference price, and only days with every chain", async () => {
    const targets = [
      { slug: "one", chains: ["ethereum" as const, "base" as const], hasOracle: true },
      { slug: "two", chains: ["ethereum" as const], hasOracle: true },
      { slug: "three", chains: ["ethereum" as const], hasOracle: false },
    ];
    const h = await readHistory(db, targets, now);
    expect(h.one.value.map(([d]) => d)).toEqual(["2026-10-08", "2026-10-09"]);
    expect(h.one.value[0][1]).toBeCloseTo(100 * 1.1 + 10 * 9);
    expect(h.one.price).toEqual([
      ["2026-10-07", 1],
      ["2026-10-08", 1.1],
      ["2026-10-09", 1.2],
    ]);
    expect(h.one.lending).toEqual([["2026-10-09", 57, 13]]);
    expect(h.two.value).toEqual([["2026-10-09", 750]]);
    expect(h.three).toEqual({ value: [], price: [], lending: [] });
  });
});
