import { beforeAll, describe, expect, test } from "bun:test";
import fs from "node:fs";
import { CATEGORY_LABELS, CATEGORY_ORDER, FRAMEWORK_VERSION } from "../framework/types";
import { getProfiles, type AssetProfile } from "../profile";
import { absoluteUrl, markdownPath } from "../site";
import { ASSET_TABS, assetPath } from "../tabs";
import { agentPages, llmsTxt } from "./index";
import { assetMarkdown } from "./asset";
import { CHANGELOG_FILE, changelogEntries, changelogMarkdown, METHODOLOGY_FILE, methodologyMarkdown } from "./docs";

// The Markdown copies AI agents read must say what the pages say: no leftover components, every source kept.

const BROKEN = /undefined|NaN|\[object Object\]/;

let profiles: AssetProfile[];

beforeAll(async () => {
  // Files only: no live data or alerts, and no network.
  process.env.DATABASE_URL = "";
  profiles = await getProfiles();
});

describe("docs", () => {
  test("FRAMEWORK_VERSION is the changelog's latest framework version", () => {
    const latest = changelogEntries(fs.readFileSync(CHANGELOG_FILE, "utf8")).find((e) => e.version);
    expect(latest?.version).toBe(FRAMEWORK_VERSION);
  });

  test.each([
    ["methodology", METHODOLOGY_FILE, methodologyMarkdown],
    ["changelog", CHANGELOG_FILE, changelogMarkdown],
  ])("%s converts every MDX component", (_, file, convert) => {
    const md = convert();
    // A component the converter doesn't know would leave a tag behind: teach docs.ts about it.
    expect(md).not.toMatch(/<\/?[A-Z][A-Za-z]*[\s/>]/);
    expect(md).not.toMatch(/^(import|export) /m);
    expect(md).not.toMatch(BROKEN);
    // Site links are absolute, so the copy works on its own.
    expect(md).not.toMatch(/\]\((\/|#)/);
    expect(fs.readFileSync(file, "utf8").length).toBeGreaterThan(0);
  });

  test("methodology keeps every category's rules", () => {
    const md = methodologyMarkdown();
    for (const c of CATEGORY_ORDER) expect(md).toContain(`### ${CATEGORY_LABELS[c]}`);
    expect(md).toMatch(/- \*\*Red:\*\* /);
    expect(md).toContain("### Stage 2 · Trust-minimized");
  });
});

describe("asset profiles", () => {
  test("every tab renders without broken values", () => {
    for (const p of profiles) {
      for (const t of ASSET_TABS) {
        const md = assetMarkdown(p, t.id);
        expect(md, `${p.asset.slug}/${t.id}`).not.toMatch(BROKEN);
        expect(md).toContain(`url: "${absoluteUrl(assetPath(p.asset.slug, t.id))}"`);
        expect(md).toContain("## How to cite");
      }
    }
  });

  test("the full profile cites every curated source URL", () => {
    for (const p of profiles) {
      const md = assetMarkdown(p);
      const urls = new Set<string>();
      const visit = (v: unknown) => {
        if (!v || typeof v !== "object") return;
        const o = v as Record<string, unknown>;
        if (typeof o.checkedAt === "string" && typeof o.url === "string") urls.add(o.url);
        Object.values(o).forEach(visit);
      };
      visit(p.asset);
      // Links escape spaces and parentheses, so compare against the same form.
      for (const url of urls)
        expect(md, `${p.asset.slug}: ${url}`).toContain(
          url.replace(/ /g, "%20").replace(/\(/g, "%28").replace(/\)/g, "%29"),
        );
    }
  });

  test("the full profile states every category rating", () => {
    for (const p of profiles) {
      const md = assetMarkdown(p);
      for (const c of CATEGORY_ORDER) expect(md).toContain(`## ${CATEGORY_LABELS[c]}: `);
    }
  });
});

describe("index", () => {
  test("every page has a Markdown copy and llms.txt links every asset", async () => {
    const pages = await agentPages();
    expect(pages.length).toBe(5 + profiles.length * ASSET_TABS.length);
    expect(new Set(pages.map((p) => p.path)).size).toBe(pages.length);
    const index = await llmsTxt();
    for (const p of profiles) expect(index).toContain(absoluteUrl(markdownPath(assetPath(p.asset.slug))));
    expect(index).not.toMatch(BROKEN);
  });
});
