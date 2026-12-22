import { expect, test } from "bun:test";
import { loadAssets } from "./data";
import { getSiteCatalog } from "./catalog";
import { analyzePowers } from "./framework/permissions";
import { rateControl } from "./framework/control";
import { groupByHolder } from "./power-groups";

const catalog = await getSiteCatalog();
const discoveredFor = (slug: string) => (catalog.snapshots.get(slug) ?? []).map((s) => s.discovered);

test("every permission lands in exactly one holder group, and no holder repeats", () => {
  for (const { slug } of loadAssets()) {
    for (const d of discoveredFor(slug)) {
      const rows = analyzePowers([d]);
      const groups = groupByHolder(rows);
      expect(groups.reduce((n, g) => n + g.grantCount, 0)).toBe(rows.length);
      expect(new Set(groups.map((g) => g.address.toLowerCase())).size).toBe(groups.length);
    }
  }
});

test("red holders come first", () => {
  const colors = groupByHolder(analyzePowers(discoveredFor("buidl"))).map((g) => g.color);
  expect(colors[0]).toBe("red");
  expect(colors.lastIndexOf("red")).toBe(colors.filter((c) => c === "red").length - 1);
});

test("findings about powers carry an onchain source and name who holds them", () => {
  for (const asset of loadAssets()) {
    const { findings } = rateControl(asset, discoveredFor(asset.slug), new Date());
    for (const f of findings.filter((x) => /single-key|multisig|timelock|safe-module/.test(x.id))) {
      expect(f.source?.url).toContain("/address/0x");
      expect(f.holders?.length).toBeGreaterThan(0);
    }
  }
});
