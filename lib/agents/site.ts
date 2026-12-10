import { CHAINS } from "../chains";
import { formatPct, formatUsd } from "../format";
import { CATEGORY_LABELS, CATEGORY_ORDER, FRAMEWORK_VERSION } from "../framework/types";
import { ASSET_CLASSES, STAGE_NAMES } from "../labels";
import { getAlerts } from "../live-store";
import { getProfiles } from "../profile";
import { assetRows, type AssetRow } from "../rows";
import type { Alert } from "../schema/live";
import { absoluteUrl, markdownPath, SITE } from "../site";
import { assetPath } from "../tabs";
import { blocks, facts, frontMatter, link, ratingText, table } from "./md";

// Markdown copies of the home page, screener and alerts feed.

/** What RWABeat is, in one paragraph. Opens the home page copy and llms.txt. */
export const ABOUT = `${SITE.name} publishes independent, open-source risk profiles of tokenized real-world assets (RWAs): tokenized U.S. Treasury funds and private credit on EVM chains. Each asset is rated in seven risk categories (${CATEGORY_ORDER.map((c) => CATEGORY_LABELS[c]).join(", ")}), each green, yellow, red, or unverified when a fact isn't public, and placed on a Stage from 0 to 2 that says how much holders have to trust the issuer. Every fact links to a primary source and the date it was checked, admin powers are read directly from the chain, and no issuer pays for a listing or a rating.`;

const stageCell = (stage: AssetRow["stage"]) =>
  stage === null ? "Below Stage 0" : `Stage ${stage} (${STAGE_NAMES[stage]})`;

/** Every asset with its seven ratings. `extended` adds the screener's extra columns. */
export function assetTable(rows: AssetRow[], extended = false): string {
  return table(
    [
      "Asset",
      "Class",
      "Value",
      "Stage",
      ...CATEGORY_ORDER.map((c) => CATEGORY_LABELS[c]),
      ...(extended ? ["Flags", "Single-key critical powers", "DeFi collateral", "Chains"] : []),
      "Top risk",
    ],
    rows.map((r) => [
      `${link(`${r.ticker}`, absoluteUrl(assetPath(r.slug)))} (${r.name})`,
      r.assetClassLabel,
      r.aumUsd !== null ? formatUsd(r.aumUsd) : "—",
      stageCell(r.stage),
      ...CATEGORY_ORDER.map((c) => ratingText(r.categories[c])),
      ...(extended
        ? [
            r.flags.map((f) => f.label).join("; ") || "None",
            String(r.singleKeyPowers),
            formatUsd(r.defiCollateralUsd),
            r.chains.map((c) => CHAINS[c].name).join(", "),
          ]
        : []),
      r.topRisk ?? "None",
    ]),
  );
}

function alertLine(a: Alert, ticker: string): string {
  const where =
    a.chain && a.txHash
      ? ` ${link("Transaction", `${CHAINS[a.chain].explorer}/tx/${a.txHash}`)}`
      : a.url
        ? ` ${link("Source", a.url)}`
        : "";
  return `- ${a.publishedAt} · **${a.severity}** · ${link(ticker, absoluteUrl(assetPath(a.asset, "history")))}: ${a.title}. ${a.consequence}${where}`;
}

function header(path: string, title: string, extra: Record<string, string | undefined> = {}): string {
  return frontMatter({ title, url: absoluteUrl(path), publisher: SITE.name, framework: FRAMEWORK_VERSION, ...extra });
}

/** A ready-made citation and the disclaimer, closing every site-level copy. */
export function footer(path: string, title: string): string {
  return blocks(
    "## How to cite",
    `${SITE.name}, "${title}", framework ${FRAMEWORK_VERSION}. ${absoluteUrl(path)}`,
    `More: ${link("all pages for AI agents", absoluteUrl("/llms.txt"))} · ${link("methodology", absoluteUrl(markdownPath("/methodology")))} · ${link("open data and code", SITE.repoUrl)}`,
    `*${SITE.disclaimer}*`,
  );
}

export async function homeMarkdown(): Promise<string> {
  const [profiles, rows, alerts] = await Promise.all([getProfiles(), assetRows(), getAlerts()]);
  const tickers = new Map(profiles.map((p) => [p.asset.slug, p.asset.ticker]));
  const total = rows.reduce((s, r) => s + (r.aumUsd ?? 0), 0);
  const share = (v: number) => (total ? ` (${formatPct(v / total, 0)} of value)` : "");
  const singleKey = rows.filter((r) => r.singleKeyPowers > 0).reduce((s, r) => s + (r.aumUsd ?? 0), 0);
  const staged = rows.filter((r) => r.stage !== null).reduce((s, r) => s + (r.aumUsd ?? 0), 0);
  const weekAgo = Date.now() - 7 * 86400 * 1000;
  const liveAsOf = profiles
    .map((p) => p.live?.asOf)
    .filter((t): t is string => Boolean(t))
    .sort()
    .at(-1);
  const classes = Object.entries(ASSET_CLASSES)
    .map(([id, c]) => ({ label: c.short.toLowerCase(), n: rows.filter((r) => r.assetClass === id).length }))
    .filter((c) => c.n > 0)
    .map((c) => `${c.n} ${c.label}`)
    .join(", ");
  const title = `${SITE.name}: tokenized assets, risk-checked`;

  return `${blocks(
    header("/", title, { live_data_as_of: liveAsOf }),
    `# ${title}`,
    `> ${SITE.description}`,
    ABOUT,
    "## At a glance",
    facts([
      ["Value tracked", `${formatUsd(total)} across ${rows.length} assets (${classes})`],
      ["Held by assets where a single key has a critical power", `${formatUsd(singleKey)}${share(singleKey)}`],
      ["At Stage 0 or above", `${formatUsd(staged)}${share(staged)}`],
      ["Alerts in the last 7 days", String(alerts.filter((a) => new Date(a.publishedAt).getTime() >= weekAgo).length)],
      ["Live data as of", liveAsOf ?? "Not in this copy"],
    ]),
    "## Assets",
    "Largest value first. Each ticker links to the asset's full profile; add `.md` to the link for its Markdown copy. The order isn't a risk ranking.",
    assetTable(rows),
    "## Latest alerts",
    alerts.length === 0
      ? "No alerts in this copy."
      : alerts
          .slice(0, 5)
          .map((a) => alertLine(a, tickers.get(a.asset) ?? a.asset.toUpperCase()))
          .join("\n"),
    "## Pages",
    [
      `- ${link("Risk screener", absoluteUrl("/screener"))}: every asset with ratings, stage and flags`,
      `- ${link("Alerts", absoluteUrl("/alerts"))}: onchain and filing changes to tracked contracts`,
      `- ${link("Methodology", absoluteUrl("/methodology"))}: how every rating is made`,
      `- ${link("Changelog", absoluteUrl("/changelog"))}: changes to the framework and data`,
    ].join("\n"),
    footer("/", title),
  )}\n`;
}

export async function screenerMarkdown(): Promise<string> {
  const rows = await assetRows();
  const title = "Risk screener";
  return `${blocks(
    header("/screener", title),
    `# ${title}`,
    "Every tracked asset with its seven risk ratings, stage and key flags, largest value first. The order isn't a risk ranking.",
    "Ratings: green (no known problem), yellow (a weakness worth knowing about), red (a serious problem: it can cause a loss or stop holders getting out), unverified (a fact isn't public and could make things worse; shown with the worst color confirmed), not assessed (Legal Claim, until a legal reviewer joins). Stage: how much holders have to trust the issuer, from Stage 0 (Disclosed) to Stage 2 (Trust-minimized). Flags are onchain warnings, not ratings.",
    assetTable(rows, true),
    footer("/screener", title),
  )}\n`;
}

export async function alertsMarkdown(): Promise<string> {
  const [profiles, alerts] = await Promise.all([getProfiles(), getAlerts()]);
  const tickers = new Map(profiles.map((p) => [p.asset.slug, p.asset.ticker]));
  const title = "Alerts";
  const shown = alerts.slice(0, 200);
  return `${blocks(
    header("/alerts", title, { newest_alert: alerts[0]?.publishedAt }),
    `# ${title}`,
    "Onchain changes to tracked contracts: upgrades, admin and role changes, Safe signer changes, pauses, large mints and burns, and stale oracles. Also new SEC filings and LEI changes. Newest first.",
    alerts.length === 0
      ? "No alerts in this copy."
      : blocks(
          alerts.length > shown.length ? `The newest ${shown.length} of ${alerts.length}.` : "",
          shown.map((a) => alertLine(a, tickers.get(a.asset) ?? a.asset.toUpperCase())).join("\n"),
        ),
    footer("/alerts", title),
  )}\n`;
}
