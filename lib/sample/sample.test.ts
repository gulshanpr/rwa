import { afterEach, describe, expect, test } from "bun:test";
import { loadAssets, loadDiscovered, loadEntities, loadMeasured } from "../data";
import { rateAsset } from "../framework";
import { CATEGORY_ORDER } from "../framework/types";
import { AlertSchema, LiveSchema } from "../schema/live";
import { isSampleId, sampleAlerts, sampleHistory, sampleLive, usesSampleData } from "./index";
import { READINGS } from "./readings";

const assets = loadAssets();
const entities = loadEntities();
// Two weeks at two hours of the day: business-day feeds behave differently over a weekend.
const TIMES = Array.from({ length: 14 }, (_, d) =>
  [3, 17].map((h) => new Date(Date.UTC(2026, 11, 14 + d, h, 7))),
).flat();

describe("sample data", () => {
  test("never changes a rating: it ends at the readings the framework is tested on", () => {
    for (const asset of assets) {
      const discovered = loadDiscovered(asset).map((s) => s.discovered);
      const measured = loadMeasured(asset.slug);
      for (const now of TIMES) {
        const rate = (live: ReturnType<typeof sampleLive>) => {
          const { categories } = rateAsset({ asset, discovered, live, measured, entities, now });
          return CATEGORY_ORDER.map((c) => `${c}:${categories[c].rating}`).join(" ");
        };
        expect(`${asset.slug} ${rate(sampleLive(asset, now))}`).toBe(`${asset.slug} ${rate(READINGS[asset.slug])}`);
      }
    }
  });

  test("covers every asset with valid live data", () => {
    for (const asset of assets) {
      const live = sampleLive(asset, TIMES[0]);
      expect(() => LiveSchema.parse(live)).not.toThrow();
      expect(live!.aum.usd).toBe(READINGS[asset.slug].aum.usd);
      expect(live!.aum.source.name).toContain("sample");
      expect(live!.defiSource.name).toContain("sample");
    }
  });

  test("history is steady between renders, daily, and ends at today's numbers", () => {
    const now = TIMES[3];
    for (const { slug } of assets) {
      const h = sampleHistory(slug, now)!;
      expect(sampleHistory(slug, now)).toEqual(h);
      expect(h.value).toHaveLength(181);
      expect(h.value.at(-1)![0]).toBe("2026-12-15");
      expect(h.value.at(-1)![1]).toBeCloseTo(READINGS[slug].aum.usd, 4);
      expect(h.price.at(-1)![1]).toBeCloseTo(READINGS[slug].supply[0].priceUsd, 8);
      expect(h.value.every(([, v]) => v > 0)).toBe(true);
      for (const [, collateral, borrowed] of h.lending) expect(borrowed).toBeLessThanOrEqual(collateral);
    }
  });

  test("alerts are marked as samples and cite nothing", () => {
    const alerts = sampleAlerts(TIMES[0]);
    const slugs = new Set(assets.map((a) => a.slug));
    for (const a of alerts) {
      expect(() => AlertSchema.parse(a)).not.toThrow();
      expect(isSampleId(a.id)).toBe(true);
      expect(slugs.has(a.asset)).toBe(true);
      expect([a.txHash, a.url, a.contract, a.block]).toEqual([undefined, undefined, undefined, undefined]);
    }
    const times = alerts.map((a) => a.publishedAt);
    expect(times).toEqual([...times].sort().reverse());
    expect(new Set(alerts.map((a) => a.id)).size).toBe(alerts.length);
  });
});

describe("when sample data is on", () => {
  const env = process.env as Record<string, string | undefined>;
  const before = { NODE_ENV: env.NODE_ENV, DATABASE_URL: env.DATABASE_URL, SAMPLE_DATA: env.SAMPLE_DATA };
  const set = (values: Record<string, string | undefined>) => {
    for (const [k, v] of Object.entries(values)) {
      if (v === undefined) delete env[k];
      else env[k] = v;
    }
  };
  afterEach(() => set(before));

  test.each([
    ["development without a database", { NODE_ENV: "development" }, true],
    ["development with a database", { NODE_ENV: "development", DATABASE_URL: "postgres://x" }, false],
    ["production without a database", { NODE_ENV: "production" }, false],
    ["production, asked for", { NODE_ENV: "production", SAMPLE_DATA: "1" }, true],
    ["development, turned off", { NODE_ENV: "development", SAMPLE_DATA: "0" }, false],
    ["a database that is down, asked for", { DATABASE_URL: "postgres://x", SAMPLE_DATA: "1" }, true],
  ])("%s", (_name, values, expected) => {
    set({ NODE_ENV: "test", DATABASE_URL: undefined, SAMPLE_DATA: undefined, ...values });
    expect(usesSampleData()).toBe(expected as boolean);
  });
});
