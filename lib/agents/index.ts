import { assetPageTitle } from "../cite";
import { formatUsd } from "../format";
import { CATEGORY_LABELS, CATEGORY_ORDER, FRAMEWORK_VERSION } from "../framework/types";
import { STAGE_NAMES } from "../labels";
import { getProfiles } from "../profile";
import { assetRows } from "../rows";
import { absoluteUrl, markdownPath, SITE } from "../site";
import { ASSET_TABS, assetPath, TAB_TITLES } from "../tabs";
import { assetMarkdown, assetSummary, profileDates } from "./asset";
import { changelogEntries, changelogMarkdown, methodologyMarkdown } from "./docs";
import { blocks, frontMatter, link, ratingText } from "./md";
import { ABOUT, alertsMarkdown, footer, homeMarkdown, screenerMarkdown } from "./site";

// Every public page, with its Markdown copy. The sitemap, llms.txt and the /<page>.md route all read this list.

export interface AgentPage {
  /** The canonical HTML path, e.g. "/assets/buidl/control". */
  path: string;
  title: string;
  description: string;
  /** YYYY-MM-DD: when the page's content last changed, leaving out live data. */
  lastModified?: string;
  markdown: () => Promise<string>;
}

function docPage(path: string, title: string, body: string, updated?: string): string {
  return `${blocks(
    frontMatter({ title, url: absoluteUrl(path), publisher: SITE.name, framework: FRAMEWORK_VERSION, updated }),
    body,
    footer(path, title),
  )}\n`;
}

export async function agentPages(): Promise<AgentPage[]> {
  const profiles = await getProfiles();
  const log = changelogEntries();
  const frameworkDate = log.find((e) => e.kind === "framework")?.date;
  const latestDate = log[0]?.date;

  const site: AgentPage[] = [
    {
      path: "/",
      title: `${SITE.name}: tokenized assets, risk-checked`,
      description: "Every tracked asset with its seven ratings and stage, totals, and the latest alerts.",
      lastModified: latestDate,
      markdown: homeMarkdown,
    },
    {
      path: "/screener",
      title: "Risk screener",
      description: "Every asset with its seven risk ratings, stage, flags, value and chains, in one table.",
      lastModified: latestDate,
      markdown: screenerMarkdown,
    },
    {
      path: "/alerts",
      title: "Alerts",
      description: "Onchain and filing changes to tracked contracts, newest first.",
      markdown: alertsMarkdown,
    },
    {
      path: "/methodology",
      title: "Methodology",
      description: "How the seven risk categories and Stages 0 to 2 are rated, with every threshold.",
      lastModified: frameworkDate,
      markdown: async () => docPage("/methodology", "Methodology", methodologyMarkdown(), frameworkDate),
    },
    {
      path: "/changelog",
      title: "Changelog",
      description: "Changes to the framework, scoring rules, data and site, newest first.",
      lastModified: latestDate,
      markdown: async () => docPage("/changelog", "Changelog", changelogMarkdown(), latestDate),
    },
  ];

  const assets = profiles.flatMap((p) =>
    ASSET_TABS.map((t): AgentPage => ({
      path: assetPath(p.asset.slug, t.id),
      title: assetPageTitle(p.asset.ticker, t.id === "overview" ? undefined : TAB_TITLES[t.id]),
      description: t.id === "overview" ? assetSummary(p) : `${p.asset.name}: ${TAB_TITLES[t.id]}.`,
      lastModified: profileDates(p).updatedAt,
      markdown: async () => assetMarkdown(p, t.id),
    })),
  );

  return [...site, ...assets];
}

export async function agentPage(path: string): Promise<AgentPage | undefined> {
  return (await agentPages()).find((p) => p.path === path);
}

const mdLink = (text: string, path: string) => link(text, absoluteUrl(markdownPath(path)));

/** The llms.txt index (llmstxt.org): what the site is, then a link to every Markdown copy worth reading. */
export async function llmsTxt(): Promise<string> {
  const [profiles, rows] = await Promise.all([getProfiles(), assetRows()]);
  const bySlug = new Map(profiles.map((p) => [p.asset.slug, p]));
  const example = absoluteUrl(markdownPath(assetPath(rows[0]?.slug ?? "<slug>")));
  const tabs = ASSET_TABS.filter((t) => t.id !== "overview")
    .map((t) => t.id)
    .join(", ");
  return `${blocks(
    `# ${SITE.name}`,
    `> ${SITE.description}`,
    ABOUT,
    [
      "Notes for AI agents:",
      "",
      `- Every page has a Markdown copy: add \`.md\` to its URL, e.g. ${example}. The home page is ${absoluteUrl("/index.md")}. Requests that send \`Accept: text/markdown\` get the Markdown copy at the normal URL.`,
      "- Cite the canonical page URL, without `.md`. Every copy ends with a ready-made citation and the dates its facts were checked.",
      "- There is no overall score. Each category describes one kind of risk: green in one category doesn't mean an asset is safe. \"Unverified\" means a fact isn't public, not that it's known to be bad.",
      `- Ratings follow framework ${FRAMEWORK_VERSION}. They're for information only, not investment, legal or tax advice, and not a credit rating.`,
    ].join("\n"),
    "## Asset profiles",
    "Each link is one asset's complete profile in a single Markdown file: all seven ratings, every finding with its source, the stage, service providers, onchain admin powers, liquidity and lending-market exposure.",
    rows
      .map((r) => {
        const p = bySlug.get(r.slug);
        const ratings = CATEGORY_ORDER.map(
          (c) => `${CATEGORY_LABELS[c]} ${ratingText(r.categories[c]).toLowerCase()}`,
        ).join(", ");
        const stage = r.stage === null ? "below Stage 0" : `Stage ${r.stage} (${STAGE_NAMES[r.stage]})`;
        const value = r.aumUsd !== null ? `, ${formatUsd(r.aumUsd)}` : "";
        return `- ${mdLink(`${r.ticker}: ${r.name}`, assetPath(r.slug))}: ${r.assetClassLabel}${value}, ${p ? `${p.entities.manager?.name ?? p.asset.manager}, ` : ""}${stage}. ${ratings}.`;
      })
      .join("\n"),
    "## Framework",
    [
      `- ${mdLink("Methodology", "/methodology")}: how the seven risk categories and Stages 0 to 2 are rated, with every threshold`,
      `- ${mdLink("Changelog", "/changelog")}: changes to the framework, scoring rules and data, newest first`,
    ].join("\n"),
    "## Overviews",
    [
      `- ${mdLink("Home", "/")}: totals, every asset's ratings in one table, the latest alerts`,
      `- ${mdLink("Risk screener", "/screener")}: every asset with ratings, stage, flags, value and chains`,
      `- ${mdLink("Alerts", "/alerts")}: onchain and filing changes to tracked contracts, newest first`,
    ].join("\n"),
    "## Optional",
    [
      `- ${link("Everything in one file", absoluteUrl("/llms-full.txt"))}: the home page, the methodology and every asset profile`,
      `- One tab of a profile: ${absoluteUrl("/assets/<slug>/<tab>.md")}, where tab is one of ${tabs}`,
      `- ${link("Source data and code", SITE.repoUrl)}: the curated facts with their sources (YAML), onchain permission snapshots (JSON) and the rating rules`,
      `- ${link("Sitemap", absoluteUrl("/sitemap.xml"))}`,
    ].join("\n"),
  )}\n`;
}

/** llms-full.txt: the home page, the methodology and every asset profile in one document. */
export async function llmsFullTxt(): Promise<string> {
  const profiles = await getProfiles();
  const home = await homeMarkdown();
  const strip = (md: string) => md.replace(/^---\n[\s\S]*?\n---\n+/, "").trim();
  const parts = [
    strip(home),
    strip(docPage("/methodology", "Methodology", methodologyMarkdown())),
    ...profiles.map((p) => assetMarkdown(p, "overview", { frontMatter: false, sources: false }).trim()),
  ];
  return `${blocks(
    `# ${SITE.name}: full text`,
    `> ${SITE.description}`,
    `Everything in one file for AI agents: the home page, the methodology, then the complete profile of each of the ${profiles.length} tracked assets. Each fact cites its source inline; every profile's full source list is at /assets/<slug>/sources.md. The index is ${absoluteUrl("/llms.txt")}. Cite the canonical page URL each section names, not this file.`,
    parts.join("\n\n---\n\n"),
  )}\n`;
}
