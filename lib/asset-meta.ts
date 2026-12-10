import type { Metadata } from "next";
import { assetSummary } from "./agents/asset";
import { ratingText } from "./agents/md";
import { CATEGORY_ORDER, CATEGORY_QUESTIONS } from "./framework/types";
import { getProfile, type AssetProfile } from "./profile";
import { pageMetadata } from "./seo";
import { assetPath, TAB_TITLES, type TabId } from "./tabs";

const OTHER_TABS: Partial<Record<TabId, (p: AssetProfile) => string>> = {
  defi: (p) =>
    `Lending markets that accept ${p.asset.ticker} as collateral, how each prices it, and how much is borrowed against it.`,
  history: (p) => `Alerts and onchain discovery snapshots for ${p.asset.ticker} (${p.asset.name}), newest first.`,
  sources: (p) => `Every source behind the ${p.asset.ticker} risk profile, with the date each was checked.`,
};

/** Title, description, canonical URL and Markdown alternate for one tab of an asset page. */
export function assetMetadata(p: AssetProfile, tab: TabId): Metadata {
  const { asset } = p;
  const category = CATEGORY_ORDER.find((c) => c === tab);
  const result = category && p.rating.categories[category];
  const description =
    tab === "overview"
      ? assetSummary(p)
      : result
        ? `${asset.name} (${asset.ticker}), ${TAB_TITLES[tab]}: ${ratingText(result)}. ${result.headline} ${CATEGORY_QUESTIONS[result.category]}`
        : (OTHER_TABS[tab]?.(p) ?? asset.description);
  return pageMetadata({
    path: assetPath(asset.slug, tab),
    title: tab === "overview" ? `${asset.ticker} risk profile` : `${asset.ticker} · ${TAB_TITLES[tab]}`,
    description,
  });
}

export function tabMetadata(tab: TabId) {
  return async ({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> => {
    const profile = await getProfile((await params).slug);
    return profile ? assetMetadata(profile, tab) : {};
  };
}
