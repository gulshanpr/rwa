import type { Metadata } from "next";
import { assetSummary, profileDates, stageText } from "./agents/asset";
import { changelogEntries } from "./agents/docs";
import { ratingText } from "./agents/md";
import { CHAINS } from "./chains";
import { CATEGORY_LABELS, CATEGORY_ORDER, FRAMEWORK_VERSION } from "./framework/types";
import { ASSET_CLASSES } from "./labels";
import type { AssetProfile } from "./profile";
import type { AssetRow } from "./rows";
import { absoluteUrl, markdownPath, SITE } from "./site";
import { collectSources } from "./sources";
import { assetPath } from "./tabs";

// Metadata and schema.org JSON-LD, so search engines and AI agents know what each page is, who publishes it,
// when it changed, and where its Markdown copy lives.

/** Canonical URL, Markdown alternate and Open Graph for one page. Every page sets its own: alternates don't inherit safely. */
export function pageMetadata({
  path,
  title,
  description,
  absoluteTitle = false,
}: {
  path: string;
  title: string;
  description: string;
  /** Use `title` as-is instead of appending the site name. */
  absoluteTitle?: boolean;
}): Metadata {
  const full = absoluteTitle ? title : `${title} · ${SITE.name}`;
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path, types: { "text/markdown": markdownPath(path) } },
    openGraph: { type: "website", siteName: SITE.name, locale: "en_US", url: path, title: full, description },
    twitter: { card: "summary", title: full, description },
  };
}

const ORG_ID = `${SITE.url}/#organization`;
const WEBSITE_ID = `${SITE.url}/#website`;

export function siteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": ORG_ID,
        name: SITE.name,
        url: absoluteUrl("/"),
        logo: absoluteUrl("/apple-icon.png"),
        description: SITE.description,
        sameAs: [SITE.repoUrl],
      },
      {
        "@type": "WebSite",
        "@id": WEBSITE_ID,
        name: SITE.name,
        url: absoluteUrl("/"),
        description: SITE.description,
        inLanguage: "en",
        publisher: { "@id": ORG_ID },
      },
    ],
  };
}

function breadcrumbs(items: { name: string; path: string }[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

/** The asset profile as a Dataset: what it's about, its ratings, its sources and its Markdown copy. */
export function assetJsonLd(p: AssetProfile) {
  const { asset, rating } = p;
  const path = assetPath(asset.slug);
  const url = absoluteUrl(path);
  const cls = ASSET_CLASSES[asset.assetClass];
  const manager = p.entities.manager?.name ?? asset.manager;
  const platform = p.entities.platform?.name ?? asset.platform;
  const sources = [
    ...new Set(
      Object.values(collectSources(p, { contracts: false }))
        .flat()
        .map((s) => s?.url)
        .filter((u): u is string => Boolean(u)),
    ),
  ];
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Dataset",
        "@id": `${url}#dataset`,
        name: `${asset.ticker} risk profile: ${asset.name}`,
        description: assetSummary(p),
        url,
        identifier: asset.slug,
        keywords: [asset.ticker, asset.name, cls.label, manager, platform, "tokenized real-world assets", "RWA risk"],
        inLanguage: "en",
        isAccessibleForFree: true,
        creator: { "@id": ORG_ID },
        publisher: { "@id": ORG_ID },
        isPartOf: { "@id": WEBSITE_ID },
        dateModified: profileDates(p).updatedAt,
        version: FRAMEWORK_VERSION,
        measurementTechnique: absoluteUrl("/methodology"),
        about: {
          "@type": "FinancialProduct",
          name: asset.name,
          alternateName: asset.ticker,
          category: cls.label,
          provider: { "@type": "Organization", name: manager },
          identifier: asset.deployments.map((d) => `${CHAINS[d.chain].name}:${d.token}`),
        },
        variableMeasured: [
          ...CATEGORY_ORDER.map((c) => ({
            "@type": "PropertyValue",
            name: CATEGORY_LABELS[c],
            value: ratingText(rating.categories[c]),
            description: rating.categories[c].headline,
          })),
          { "@type": "PropertyValue", name: "Stage", value: stageText(rating.stage) },
        ],
        distribution: [
          { "@type": "DataDownload", encodingFormat: "text/markdown", contentUrl: absoluteUrl(markdownPath(path)) },
        ],
        isBasedOn: sources,
      },
      breadcrumbs([
        { name: "Home", path: "/" },
        { name: cls.short, path: `/screener?class=${cls.path}` },
        { name: asset.ticker, path },
      ]),
    ],
  };
}

export function methodologyJsonLd() {
  const log = changelogEntries();
  return {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    "@id": `${absoluteUrl("/methodology")}#article`,
    headline: `${SITE.name} methodology: rating tokenized real-world assets`,
    description: "How RWABeat rates seven risk categories and Stages 0 to 2 for tokenized real-world assets.",
    url: absoluteUrl("/methodology"),
    inLanguage: "en",
    version: FRAMEWORK_VERSION,
    dateModified: log.find((e) => e.kind === "framework")?.date,
    author: { "@id": ORG_ID },
    publisher: { "@id": ORG_ID },
    isPartOf: { "@id": WEBSITE_ID },
    encoding: { "@type": "MediaObject", encodingFormat: "text/markdown", contentUrl: absoluteUrl("/methodology.md") },
  };
}

export function screenerJsonLd(rows: AssetRow[]) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Tokenized real-world assets by risk",
    url: absoluteUrl("/screener"),
    numberOfItems: rows.length,
    itemListElement: rows.map((r, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: `${r.ticker}: ${r.name}`,
      url: absoluteUrl(assetPath(r.slug)),
    })),
  };
}
