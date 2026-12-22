import { expect, test } from "bun:test";
import { applyView, METRICS, readView } from "./compare";
import { CATEGORY_ORDER, type Rating } from "./framework/types";
import type { AssetRow } from "./rows";

const row = (ticker: string, over: Partial<AssetRow> & { control?: Rating } = {}): AssetRow =>
  ({
    ticker,
    assetClass: "us-treasuries",
    chains: ["ethereum"],
    categories: Object.fromEntries(
      CATEGORY_ORDER.map((c) => [c, { rating: c === "control" ? (over.control ?? "red") : "green", headline: "" }]),
    ),
    aumUsd: 1,
    trend: [],
    stage: 0,
    soloAccounts: 0,
    priceAgeSeconds: null,
    pricedByContract: false,
    priceLate: false,
    redeemDays: null,
    sellLossPct: null,
    noMarket: false,
    top10Pct: null,
    defiCollateralUsd: null,
    ...over,
  }) as AssetRow;

const view = (query: string) => readView(new URLSearchParams(query));
const tickers = (rows: AssetRow[], query: string) =>
  applyView(rows, view(query))
    .map((r) => r.ticker)
    .join(" ");

test("an address with nothing or nonsense in it shows everything, largest first", () => {
  const plain = view("");
  expect(plain).toMatchObject({ assetClass: "all", chain: "all", rating: "any", sort: "value", dir: "desc" });
  expect(view("class=gold&chain=moon&rating=blue&risk=x&show=a,b&sort=luck&dir=up")).toEqual(plain);
});

test("names sort A to Z first, numbers largest first", () => {
  expect(view("sort=asset").dir).toBe("asc");
  expect(view("sort=top10").dir).toBe("desc");
  expect(view("sort=top10&dir=asc").dir).toBe("asc");
});

test("unknown values come last in both directions", () => {
  const rows = [row("A", { redeemDays: null }), row("B", { redeemDays: 7 }), row("C", { redeemDays: 0 })];
  expect(tickers(rows, "sort=redeem")).toBe("B C A");
  expect(tickers(rows, "sort=redeem&dir=asc")).toBe("C B A");
});

test("a value that isn't a number still sorts where it belongs", () => {
  const loss = [row("half", { sellLossPct: 50 }), row("noBuyers", { noMarket: true }), row("notMeasured")];
  expect(tickers(loss, "sort=loss")).toBe("noBuyers half notMeasured");
  const age = [row("noFeed"), row("byContract", { pricedByContract: true }), row("feed", { priceAgeSeconds: 60 })];
  expect(tickers(age, "sort=age")).toBe("feed byContract noFeed");
  const stage = [row("none", { stage: null }), row("one", { stage: 1 }), row("zero", { stage: 0 })];
  expect(tickers(stage, "sort=stage")).toBe("one zero none");
});

test("filters combine", () => {
  const rows = [
    row("A", { control: "red" }),
    row("B", { control: "green", chains: ["base"] }),
    row("C", { control: "unverified", assetClass: "private-credit", soloAccounts: 2 }),
  ];
  expect(tickers(rows, "rating=not-red&sort=asset")).toBe("B C");
  expect(tickers(rows, "rating=red&risk=control")).toBe("A");
  expect(tickers(rows, "rating=red&risk=exit")).toBe("");
  expect(tickers(rows, "class=private-credit&show=eoa")).toBe("C");
  expect(tickers(rows, "chain=base&rating=not-red")).toBe("B");
});

test("zero, unknown and none read differently", () => {
  const text = (id: string, over: Partial<AssetRow>) => METRICS.find((m) => m.id === id)!.text(row("A", over));
  expect(text("collateral", { defiCollateralUsd: null })).toBe("Not available");
  expect(text("collateral", { defiCollateralUsd: 0 })).toBe("None");
  expect(text("collateral", { defiCollateralUsd: 116 })).toBe("Under $1K");
  expect(text("redeem", { redeemDays: null })).toBe("Not public");
  expect(text("redeem", { redeemDays: 0 })).toBe("Same day");
});
