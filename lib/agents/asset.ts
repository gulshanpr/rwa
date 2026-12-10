import { assetPageTitle, citationText } from "../cite";
import { CHAINS, explorerAddress } from "../chains";
import { formatDuration, formatNumber, formatPct, formatUsd, formatUsdFull } from "../format";
import { RAIL_LABELS } from "../framework/counterparties";
import { hasMarket, MARKET_MAX_SLIPPAGE_PCT, MAX_SLIPPAGE_PCT, REAL_LIQUIDITY_USD } from "../framework/exit";
import { POWER_LABELS, type PowerRow } from "../framework/permissions";
import type { StageResult } from "../framework/stages";
import { bestReport, FRESHNESS_TARGET, reportTests } from "../framework/transparency";
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  CATEGORY_QUESTIONS,
  FRAMEWORK_VERSION,
  type CategoryId,
  type Tone,
} from "../framework/types";
import { GOVERNMENT_TYPES, HOLDING_LABELS } from "../framework/underlying";
import {
  ASSET_CLASSES,
  AUDITOR_TIER_LABELS,
  BRIDGE_MECHANISM_LABELS,
  CREDIT_QUALITY_LABELS,
  DATA_ORIGIN_LABELS,
  DATA_SOURCE_LABELS,
  DEALING_LABELS,
  FRESHNESS_LABELS,
  GATE_LABELS,
  GRANULARITY_LABELS,
  INVESTOR_LABELS,
  LEGAL_QUESTIONS,
  LIQUIDATOR_LABELS,
  LOSS_RECOGNITION_LABELS,
  PRICE_MODEL_LABELS,
  PRICE_WRITER_LABELS,
  PROTOCOL_LABELS,
  STAGE_NAMES,
  TOKEN_STANDARD_LABELS,
  VAULT_WRITER_LABELS,
  VERIFIABILITY_LABELS,
  WHO_CAN_REDEEM_LABELS,
} from "../labels";
import { addressLabel, nameOf, type AssetProfile } from "../profile";
import type { Role } from "../schema/asset";
import { absoluteUrl, markdownPath, repoFileUrl, SITE } from "../site";
import { collectSources, factsCheckedAt } from "../sources";
import { ASSET_TABS, assetPath, TAB_TITLES, type TabId } from "../tabs";
import { RISK_WORD } from "../ui";
import {
  blocks,
  cite,
  disclosed,
  facts,
  findingText,
  frontMatter,
  link,
  ratingText,
  table,
  withCite,
  yesNo,
} from "./md";

// The Markdown copy of an asset profile: the same facts, ratings and sources as the asset pages, for AI agents.
// /assets/<slug>.md is the whole profile in one file; /assets/<slug>/<tab>.md is one tab.

const TONE_RANK: Record<Tone, number> = { grey: 0, green: 1, yellow: 2, red: 3 };

const REQUIREMENT_STATUS = { met: "Met", unmet: "Not met", "not-assessed": "Not assessed (needs legal review)" };

const ORACLE_FRESHNESS = { "on-schedule": "on schedule", late: "late", stale: "stale", missing: "missing" };

const ROLES: { role: Role; key: "custodian" | "fundAdministrator" | "auditor" | "transferAgent"; label: string }[] = [
  { role: "custodian", key: "custodian", label: "Custodian" },
  { role: "fund-administrator", key: "fundAdministrator", label: "Fund administrator" },
  { role: "auditor", key: "auditor", label: "Auditor" },
  { role: "transfer-agent", key: "transferAgent", label: "Transfer agent" },
];

const CLASS_NOUN = {
  "us-treasuries": "a tokenized U.S. Treasuries product",
  "private-credit": "a tokenized private-credit product",
} as const;

const sentence = (s: string) => (/[.!?]$/.test(s.trim()) ? s.trim() : `${s.trim()}.`);
const code = (s: string) => `\`${s}\``;
const addressLink = (chain: keyof typeof CHAINS, address: string) => link(address, explorerAddress(chain, address));

export interface ProfileDates {
  /** Newest curated source check, YYYY-MM-DD. */
  factsCheckedAt?: string;
  /** Newest onchain permissions read, ISO time. */
  permissionsReadAt?: string;
  /** Holder and DEX measurements, ISO time. */
  measuredAt?: string;
  /** Live supply, prices, oracle age and lending markets, ISO time. */
  liveAsOf?: string;
  /** The newest of the curated, onchain and measured dates, YYYY-MM-DD. Leaves out live data, which changes every few minutes. */
  updatedAt?: string;
}

export function profileDates(p: AssetProfile): ProfileDates {
  const checked = factsCheckedAt(p.asset);
  const permissionsReadAt = p.snapshots
    .map((s) => s.discovered.timestamp)
    .sort()
    .at(-1);
  const measuredAt = p.measured?.asOf;
  const updatedAt = [checked, permissionsReadAt?.slice(0, 10), measuredAt?.slice(0, 10)]
    .filter((d): d is string => Boolean(d))
    .sort()
    .at(-1);
  return { factsCheckedAt: checked, permissionsReadAt, measuredAt, liveAsOf: p.live?.asOf, updatedAt };
}

export function stageText(stage: StageResult): string {
  if (stage.stage === null) return "below Stage 0 (key facts aren't disclosed)";
  return `Stage ${stage.stage} (${STAGE_NAMES[stage.stage]})${stage.pendingLegal ? ", held back from the next stage only by checks that need a legal review" : ""}`;
}

/** One paragraph: what the asset is, its stage, all seven ratings and the top risk. Also the page description. */
export function assetSummary(p: AssetProfile): string {
  const { asset, rating } = p;
  const manager = p.entities.manager?.name ?? asset.manager;
  const platform = p.entities.platform?.name ?? asset.platform;
  const ratings = CATEGORY_ORDER.map(
    (c) => `${CATEGORY_LABELS[c]} ${ratingText(rating.categories[c]).toLowerCase()}`,
  ).join(", ");
  const top = rating.risks[0];
  return [
    `${asset.name} (${asset.ticker}) is ${CLASS_NOUN[asset.assetClass]} managed by ${manager} on ${platform}.`,
    `${SITE.name} places it at ${stageText(rating.stage)} and rates ${ratings}.`,
    top ? `Top risk: ${sentence(top.text)}` : "",
  ]
    .filter(Boolean)
    .join(" ");
}

export function assetCitation(p: AssetProfile, tab: TabId = "overview"): string {
  return citationText({
    site: SITE.name,
    title: assetPageTitle(p.asset.ticker, tab === "overview" ? undefined : TAB_TITLES[tab]),
    version: FRAMEWORK_VERSION,
    checkedThrough: profileDates(p).factsCheckedAt,
    url: absoluteUrl(assetPath(p.asset.slug, tab)),
  });
}

// Tabs

function overview(p: AssetProfile): string {
  const { asset, rating, stats, live, entities, powers } = p;
  const name = (s: string) => nameOf(p, s);
  const ref = asset.pricing.reference;
  const cp = asset.counterparties;
  const best = bestReport(asset);

  const aum =
    stats.aumUsd !== undefined && live
      ? `${formatUsd(stats.aumUsd)} (${formatUsdFull(stats.aumUsd)}), from ${link(live.aum.source.name, live.aum.source.url)} as of ${live.asOf}` +
        (stats.aumDelta30d !== undefined
          ? `; ${stats.aumDelta30d >= 0 ? "up" : "down"} ${formatPct(Math.abs(stats.aumDelta30d), 1)} over 30 days`
          : "")
      : "Not in this copy (live data unavailable)";
  const oracle = stats.oracle
    ? `${formatDuration(stats.oracle.ageSeconds)} since the last update, ${ORACLE_FRESHNESS[stats.oracle.freshness]} (expected every ${formatDuration(stats.oracle.cadenceSeconds)})`
    : ref.type === "vault"
      ? "Live: NAV computed onchain every block"
      : ref.type === "none"
        ? "No onchain price"
        : "Not in this copy (live data unavailable)";
  const singleKey =
    stats.singleKeyPowers > 0
      ? `${stats.singleKeyPowers}: a single key holds a critical power`
      : stats.singleKeyOther.length > 0
        ? `0 critical; a single key can ${[...new Set(stats.singleKeyOther)].map((x) => POWER_LABELS[x].toLowerCase()).join(", ")}`
        : "0";

  const summary = table(
    ["Fact", "Value"],
    [
      ["Name", asset.name],
      ["Ticker", asset.ticker],
      ["Asset class", ASSET_CLASSES[asset.assetClass].label],
      ["Issuer", name(asset.issuer)],
      ["Manager", entities.manager?.name ?? asset.manager],
      ["Platform", entities.platform?.name ?? asset.platform],
      [
        "Who can hold",
        `${INVESTOR_LABELS[asset.access.investorType.value]} only${cite(asset.access.investorType.source)}`,
      ],
      [
        "Transfer-restricted",
        `${yesNo(asset.access.transferRestricted.value)}${cite(asset.access.transferRestricted.source)}`,
      ],
      ["Minimum investment", disclosed(asset.access.minimumInvestment, formatUsdFull)],
      ["Token standard", TOKEN_STANDARD_LABELS[asset.tokenStandard]],
      ["Price model", PRICE_MODEL_LABELS[asset.priceModel]],
      ["Rated as", `${FRESHNESS_LABELS[asset.freshnessClass.value]}${cite(asset.freshnessClass.source)}`],
      ["Value (AUM)", aum],
      ["Stage", stageText(rating.stage)],
      ["Single-key critical powers", singleKey],
      ["Oracle age", oracle],
      [
        "Used as DeFi collateral",
        live
          ? `${formatUsd(stats.defiCollateralUsd)} in ${stats.defiMarkets} markets`
          : "Not in this copy (live data unavailable)",
      ],
      [
        "Onchain data badge",
        rating.onchainData
          ? "Yes: holdings or reserve data is published onchain (a badge, not part of any rating)"
          : "No",
      ],
    ],
  );

  const ratings = table(
    ["Category", "Rating", "Headline", "Details"],
    CATEGORY_ORDER.map((c) => {
      const r = rating.categories[c];
      return [CATEGORY_LABELS[c], ratingText(r), r.headline, absoluteUrl(assetPath(asset.slug, c))];
    }),
  );

  const risks =
    rating.risks.length === 0
      ? "No red, unverified or yellow findings."
      : rating.risks
          .map(
            (f, i) => `${i + 1}. **${findingText(f)}** · ${CATEGORY_LABELS[f.category]}: ${withCite(f.text, f.source)}`,
          )
          .join("\n");

  const stage = blocks(
    `Current: ${stageText(rating.stage)}. Stages say how much holders have to trust the issuer; each needs everything in the one before it.`,
    table(
      ["Stage", "Requirement", "Status"],
      rating.stage.requirements.map((r) => [
        `${r.stage} · ${STAGE_NAMES[r.stage]}`,
        r.text,
        REQUIREMENT_STATUS[r.status],
      ]),
    ),
  );

  const keyFacts = facts([
    ["Vehicle", disclosed(asset.legal.vehicleType)],
    ["Jurisdiction", disclosed(asset.legal.jurisdiction)],
    ["LEI", disclosed(asset.legal.lei)],
    ["Custodian", disclosed(cp.custodian, name)],
    ["Fund administrator", disclosed(cp.fundAdministrator, name)],
    ["Auditor", disclosed(cp.auditor, name)],
    ["Transfer agent", disclosed(cp.transferAgent, name)],
    ["Holdings reporting", best ? `${best.name} (${name(best.provider)})${cite(best.source)}` : "None found"],
  ]);

  const deployments = table(
    ["Chain", "Token contract", "Supply value", "Worst power held", "Upgrade path"],
    asset.deployments.map((d) => {
      const supply = live?.supply.find((s) => s.chain === d.chain);
      const rows = powers.filter((r) => r.chain === d.chain);
      const read = p.snapshots.some((s) => s.discovered.chain === d.chain);
      const upgrade = rows.find((r) => r.power === "upgrade");
      const worst = rows.map((r) => r.color).reduce<Tone>((w, t) => (TONE_RANK[t] > TONE_RANK[w] ? t : w), "grey");
      return [
        CHAINS[d.chain].name,
        addressLink(d.chain, d.token),
        supply ? formatUsd(supply.totalSupply * supply.priceUsd) : "—",
        read ? RISK_WORD[worst] : "Not read on this chain",
        !read
          ? "—"
          : upgrade
            ? `${upgrade.holder.path.map((s) => s.label).join(" → ")} · ${upgrade.checks.toLowerCase()}`
            : "Not upgradeable",
      ];
    }),
  );

  return blocks(
    summary,
    "### Ratings",
    "Seven risk categories, each green, yellow, red, unverified (a fact isn't public and could make it worse) or not assessed. There is no overall score: green in one category doesn't mean the asset is safe.",
    ratings,
    "### What can go wrong",
    "Red findings first, then facts that aren't public, then yellow.",
    risks,
    "### Stage",
    stage,
    "### Key facts and service providers",
    keyFacts,
    "### Deployments",
    deployments,
  );
}

function categoryHead(p: AssetProfile, c: CategoryId): string {
  const r = p.rating.categories[c];
  return blocks(
    `*${CATEGORY_QUESTIONS[c]}*`,
    `**Rating: ${ratingText(r)}.** ${r.headline}`,
    r.findings.length > 0 &&
      blocks("### Checks", r.findings.map((f) => `- **${findingText(f)}:** ${withCite(f.text, f.source)}`).join("\n")),
    r.context.length > 0 &&
      blocks("### Context (doesn't change the rating)", r.context.map((x) => `- ${x}`).join("\n")),
  );
}

function underlying(p: AssetProfile): string {
  const u = p.asset.underlying;
  const h = u.holdings;
  const tr = u.trackRecord;
  const holdings =
    h.status !== "public"
      ? disclosed(h)
      : blocks(
          h.value.basis === "mandate"
            ? `Only the investment mandate is published, not a dated holdings report${cite(h.source)}.`
            : `Holdings report as of ${h.value.asOf}${cite(h.source)}.`,
          table(
            ["Holding", "Type", "Share"],
            h.value.items.map((i) => [
              i.label ?? HOLDING_LABELS[i.type],
              `${HOLDING_LABELS[i.type]}${GOVERNMENT_TYPES.includes(i.type) ? " (government or cash)" : ""}`,
              `${i.pct}%`,
            ]),
          ),
        );
  return blocks(
    categoryHead(p, "underlying"),
    "### What backs the token",
    holdings,
    "### Maturity and credit",
    facts([
      ["Weighted average maturity", disclosed(u.wamDays, (v) => `${v} days`)],
      ["Credit quality", u.creditQuality && disclosed(u.creditQuality, (v) => CREDIT_QUALITY_LABELS[v])],
      ["Senior and secured", u.securedPct && disclosed(u.securedPct, (v) => `${v}%`)],
      ["Largest borrower", u.largestObligorPct && disclosed(u.largestObligorPct, (v) => `${v}% of the pool`)],
      ["Borrowers", u.obligors && disclosed(u.obligors)],
    ]),
    "### Track record",
    facts([
      ["History since", `${tr.value.since}${cite(tr.source)}`],
      ["Losses to holders", tr.value.losses.length === 0 ? "None found" : `${tr.value.losses.length} recorded`],
    ]),
    tr.value.losses
      .map((l) => `- ${l.date}: ${l.what}${l.lossPct !== undefined ? ` (${l.lossPct}%)` : ""}${cite(l.source)}`)
      .join("\n"),
  );
}

function legal(p: AssetProfile): string {
  const { asset } = p;
  const l = asset.legal;
  const name = (s: string) => nameOf(p, s);
  return blocks(
    categoryHead(p, "legal"),
    `Until a qualified legal reviewer joins, ${SITE.name} lists the public records so readers can check them. This category will check:`,
    LEGAL_QUESTIONS.map((q) => `- ${q}`).join("\n"),
    "Bankruptcy remoteness (Stage 1) and an independent trustee (Stage 2) depend on this review.",
    "### Legal structure",
    facts([
      ["Issuer", name(asset.issuer)],
      ["Vehicle", disclosed(l.vehicleType)],
      ["Jurisdiction", disclosed(l.jurisdiction)],
      ["If the issuer fails", disclosed(l.insolvency)],
    ]),
    "### Public records",
    facts([
      ["LEI", disclosed(l.lei)],
      ["SEC filings", disclosed(l.secFilings, (v) => `CIK ${v.cik}, Form ${v.forms.join(", ")}`)],
      ["Offering document", disclosed(l.offeringDocument)],
      ["Audited financials", disclosed(l.auditedFinancials)],
      ["Transfer agent", disclosed(asset.counterparties.transferAgent, name)],
    ]),
  );
}

function counterparties(p: AssetProfile): string {
  const cp = p.asset.counterparties;
  const name = (s: string) => nameOf(p, s);
  const providers = table(
    ["Role", "Firm", "Independent of issuer", "Regulated, or auditor tier"],
    ROLES.map(({ role, key, label }) => {
      const item = cp[key];
      const entity = item.status === "public" ? p.entityInfo[item.value] : undefined;
      const recorded = item.status === "public" ? "Not recorded" : "—";
      const independent =
        item.status !== "public" ? "—" : cp.affiliated.value.includes(role) ? "No: the issuer's group" : "Yes";
      const regulated =
        role === "auditor"
          ? entity?.auditorTier
            ? `${AUDITOR_TIER_LABELS[entity.auditorTier.value]}${cite(entity.auditorTier.source)}`
            : recorded
          : entity?.regulated
            ? `${entity.regulated.value ? `Yes${entity.regulator ? `, ${entity.regulator}` : ""}` : "No"}${cite(entity.regulated.source)}`
            : recorded;
      return [label, disclosed(item, name), independent, regulated];
    }),
  );
  const others = [
    ...cp.operators.map((o) => `- ${o.role}: ${o.name}${cite(o.source)}`),
    ...cp.dependencies.map((d) => `- Dependency, ${d.name}: ${d.what}${cite(d.source)}`),
  ];
  return blocks(
    categoryHead(p, "counterparties"),
    "### Service providers",
    "Who holds, values, audits and registers the assets, and whether they answer to a regulator.",
    providers,
    `Roles filled by the issuer, the manager or their group: ${cp.affiliated.value.length === 0 ? "none" : cp.affiliated.value.join(", ")}${cite(cp.affiliated.source)}.`,
    "### Settlement rails",
    `How subscription and redemption money moves (one rail is a single point of failure): ${cp.settlementRails.value.map((r) => RAIL_LABELS[r]).join(", ")}${cite(cp.settlementRails.source)}.`,
    "### Other parties holders depend on",
    others.length === 0 ? "None recorded." : others.join("\n"),
  );
}

/** `summary`: one row per power, for the whole-profile copy. The Control tab's own copy lists every holder. */
function control(p: AssetProfile, summary: boolean): string {
  const { asset, powers } = p;
  const c = asset.control;
  const criticality = (r: PowerRow) =>
    r.criticality === "unclassified" ? "Unclassified" : r.criticality === "critical" ? "Critical" : "High";
  const status = (r: PowerRow) => (r.color === "grey" ? "Needs review" : RISK_WORD[r.color]);
  const holder = (r: PowerRow) => {
    const direct = r.holder.path[0];
    const label = addressLabel(p, direct.address);
    return `${label && !label.includes(direct.label) ? `${label} (${direct.label})` : (label ?? direct.label)} ${code(direct.address)}`;
  };
  const count = (rows: PowerRow[], key: (r: PowerRow) => string) => String(new Set(rows.map(key)).size);
  const audits =
    c.audits.length === 0
      ? "No smart contract audit is published."
      : [...c.audits]
          .sort((a, b) => b.date.localeCompare(a.date))
          .map((a) => `- ${a.date}: ${a.auditor}, ${a.scope}${cite(a.source)}`)
          .join("\n");
  const chains = p.snapshots.map((snapshot) => {
    const d = snapshot.discovered;
    const chain = CHAINS[d.chain].name;
    const onChain = powers.filter((x) => x.chain === d.chain);
    const read = `Read at block ${formatNumber(d.block)} (${d.timestamp}) with discovery tool ${snapshot.meta.toolVersion}. Raw snapshot: ${link(snapshot.path, repoFileUrl(snapshot.path))}.`;
    const group = (key: (r: PowerRow) => string) => {
      const groups = new Map<string, PowerRow[]>();
      for (const r of onChain) groups.set(key(r), [...(groups.get(key(r)) ?? []), r]);
      return [...groups.values()];
    };

    if (summary) {
      // analyzePowers lists each power's weakest holder first.
      const byPower = group((r) => r.power);
      return blocks(
        `### Powers on ${chain}`,
        "One row per power: how many accounts hold it and the weakest of them, followed through proxy admins, timelocks and controlling contracts to the account that signs. Status rates the weakest holder.",
        byPower.length === 0
          ? "No privileged powers found."
          : table(
              ["Power", "Criticality", "Holders", "Weakest holder", "Checks", "Status", "Contracts"],
              byPower.map((rows) => [
                POWER_LABELS[rows[0].power],
                criticality(rows[0]),
                count(rows, (r) => r.holder.address.toLowerCase()),
                holder(rows[0]),
                rows[0].checks,
                status(rows[0]),
                count(rows, (r) => r.contract.toLowerCase()),
              ]),
            ),
        `${read} Every holder, contract and function: ${absoluteUrl(markdownPath(assetPath(asset.slug, "control")))}`,
      );
    }

    // One row per power and holder: a key that can upgrade twelve contracts is one fact, with twelve contracts.
    const groups = group((r) => [r.power, r.holder.address.toLowerCase(), r.checks, r.color].join("|"));
    return blocks(
      `### Contracts on ${chain}`,
      table(
        ["Contract", "Role", "Address", "Source verified"],
        Object.entries(d.contracts).map(([address, x]) => [
          x.name,
          x.role,
          addressLink(d.chain, address),
          yesNo(x.verified),
        ]),
      ),
      `### Powers on ${chain}`,
      "Every privileged power found onchain, followed through proxy admins, timelocks and controlling contracts down to the account that signs. Status rates how the power is held.",
      groups.length === 0
        ? "No privileged powers found."
        : table(
            ["Power", "Criticality", "Held by", "Then", "Checks", "Status", "Contracts", "Found via"],
            groups.map((rows) => [
              POWER_LABELS[rows[0].power],
              criticality(rows[0]),
              holder(rows[0]),
              rows[0].holder.path
                .slice(1)
                .map((s) => s.label)
                .join(" → ") || "—",
              rows[0].checks,
              status(rows[0]),
              [...new Set(rows.map((x) => x.contractName))].join(", "),
              [...new Set(rows.map((x) => x.via))].map(code).join("; "),
            ]),
          ),
      read,
    );
  });
  return blocks(
    categoryHead(p, "control"),
    "### Audits and bug bounty",
    audits,
    c.bugBounty.status === "public"
      ? `Bug bounty on ${c.bugBounty.value.platform}, up to $${formatNumber(c.bugBounty.value.maxUsd)}${cite(c.bugBounty.source)}.`
      : "No public bug bounty found.",
    "### Governance",
    facts([
      ["Admin powers documented by the issuer", `${yesNo(c.powersDocumented.value)}${cite(c.powersDocumented.source)}`],
      ["Multisig signers named or shown independent", disclosed(c.signersIndependent, yesNo)],
    ]),
    "### Chains and bridges",
    "Holders on a bridged chain also depend on the bridge.",
    c.chains
      .map(
        (ch) =>
          `- ${ch.chain}: ${BRIDGE_MECHANISM_LABELS[ch.mechanism]}${ch.provider ? ` (${ch.provider})` : ""}${cite(ch.source)}`,
      )
      .join("\n"),
    ...chains,
    "For regulated securities, freeze and force-transfer powers are often legally required. Control rates who holds them and what checks exist, not whether they exist. A single key holding a critical power or freeze is red; a multisig with no timelock is yellow.",
  );
}

function transparency(p: AssetProfile): string {
  const { asset } = p;
  const t = asset.transparency;
  const cls = asset.freshnessClass.value;
  const best = bestReport(asset);
  const mark = (ok: boolean, text: string) => `${text} (${ok ? "passes" : "fails"})`;
  return blocks(
    categoryHead(p, "transparency"),
    "### Reports",
    `Rated as ${FRESHNESS_LABELS[cls].toLowerCase()}, so data must be updated at least ${FRESHNESS_TARGET[cls]}${cls === "private-credit" ? ", with defaults reported as they happen" : ""}. The best report counts.`,
    t.reports.length === 0
      ? "No public reports found."
      : table(
          ["Report", "Provider", "Data comes from", "Detail", "Updated", "Verifiable", "Onchain", "Counts"],
          t.reports.map((r) => {
            const tests = reportTests(r, cls);
            return [
              `${r.name}${cite(r.source)}`,
              nameOf(p, r.provider),
              mark(tests.independent, DATA_SOURCE_LABELS[r.dataSource]),
              mark(tests.position, GRANULARITY_LABELS[r.granularity]),
              mark(tests.fresh, r.frequency),
              mark(tests.verified, VERIFIABILITY_LABELS[r.verifiability]),
              r.feed ? addressLink(r.feed.chain, r.feed.address) : yesNo(r.onchain),
              r === best ? "Yes" : "",
            ];
          }),
        ),
    "Onchain data is a separate badge, not part of the rating: public data that lives offchain is still transparent to a person.",
    "### Event reporting",
    cls === "private-credit" || t.eventReporting.status === "public"
      ? facts([["Defaults reported as they happen", disclosed(t.eventReporting, yesNo)]])
      : "Only checked for private credit.",
    "### Kept private for a reason",
    "Shown as context, never as a penalty.",
    t.constraints.length === 0
      ? "None recorded."
      : t.constraints.map((c) => `- ${c.what}: ${c.reason}. Shared with ${c.sharedWith}.${cite(c.source)}`).join("\n"),
  );
}

function pricing(p: AssetProfile): string {
  const { asset, live, stats } = p;
  const pr = asset.pricing;
  const ref = pr.reference;
  const name = (s: string) => nameOf(p, s);
  const reference =
    ref.type === "none"
      ? `No onchain price reference found (searched ${ref.searchedAt}${ref.note ? `; ${ref.note}` : ""}).`
      : ref.type === "vault"
        ? facts([
            [
              "Current value",
              live?.supply[0] ? formatUsdFull(live.supply[0].priceUsd) : "Not in this copy (live data unavailable)",
            ],
            ["Price model", PRICE_MODEL_LABELS[asset.priceModel]],
            ["Computed by", `${name(ref.provider)}${cite(ref.source)}`],
            ["Vault contract", addressLink(ref.chain, ref.address)],
            ["Method", code(ref.method)],
            ["Who can change it", VAULT_WRITER_LABELS[ref.writer]],
            ["Data comes from", DATA_ORIGIN_LABELS[ref.dataOrigin]],
            ["Expected cadence", "Every block (accrues continuously)"],
            ["History onchain", yesNo(ref.historyOnchain)],
          ])
        : facts([
            [
              "Current value",
              live?.oracle ? formatUsdFull(live.oracle.value) : "Not in this copy (live data unavailable)",
            ],
            ["Price model", PRICE_MODEL_LABELS[asset.priceModel]],
            ["Provider", `${name(ref.provider)}${cite(ref.source)}`],
            ["Feed contract", ref.address ? addressLink(ref.chain, ref.address) : "Not recorded yet"],
            ["Who writes it", PRICE_WRITER_LABELS[ref.writer]],
            ["Data comes from", DATA_ORIGIN_LABELS[ref.dataOrigin]],
            [
              "Expected cadence",
              `Every ${formatDuration(ref.cadenceSeconds)}${ref.businessDaysOnly ? ", business days only" : ""}`,
            ],
            ["History onchain", yesNo(ref.historyOnchain)],
          ]);
  const age =
    stats.oracle && live?.oracle
      ? `${formatDuration(stats.oracle.ageSeconds)} since the last onchain update (${live.oracle.updatedAt}), measured at ${live.asOf}: ${ORACLE_FRESHNESS[stats.oracle.freshness]} against an expected cadence of ${formatDuration(stats.oracle.cadenceSeconds)}.`
      : ref.type === "oracle"
        ? "Not in this copy (live data unavailable)."
        : "No onchain oracle to measure.";
  const markets = live?.defiMarkets ?? [];
  return blocks(
    categoryHead(p, "pricing"),
    facts([
      [
        "Staleness visible to consumers",
        ref.type === "oracle"
          ? `${yesNo(pr.stalenessDetectable.value)}${cite(pr.stalenessDetectable.source)}`
          : undefined,
      ],
      [
        "Write-downs reach the price",
        `${LOSS_RECOGNITION_LABELS[pr.lossRecognition.value]}${cite(pr.lossRecognition.source)}`,
      ],
      [
        "Largest discount to NAV",
        pr.secondaryDiscount && disclosed(pr.secondaryDiscount, (v) => `${v.maxPct}% (${v.window})`),
      ],
    ]),
    "### Onchain price reference",
    reference,
    "### Oracle age",
    age,
    markets.length > 0 &&
      blocks(
        `### How DeFi markets price ${asset.ticker}`,
        "A lending market that hardcodes $1 won't notice if the NAV drops.",
        table(
          ["Market", "Oracle", "Pricing method"],
          markets.map((m) => [
            `${PROTOCOL_LABELS[m.protocol]} · ${m.name}`,
            addressLink(m.chain, m.oracle.address),
            `${m.oracle.description}${m.oracle.type === "fixed" ? " (hardcoded)" : ""}`,
          ]),
        ),
      ),
  );
}

function exit(p: AssetProfile): string {
  const { asset, measured } = p;
  const x = asset.exit;
  const r = x.redemption;
  const holders = measured?.holders;
  const days = (v: number) => (v === 0 ? "None" : `${v} days`);
  return blocks(
    categoryHead(p, "exit"),
    "### Redemption with the issuer",
    facts([
      ["Redemption available", `${yesNo(r.available.value)}${cite(r.available.source)}`],
      ["Who can redeem", `${WHO_CAN_REDEEM_LABELS[r.whoCanRedeem.value]}${cite(r.whoCanRedeem.source)}`],
      ["Dealing", `${DEALING_LABELS[x.dealing.value]}${cite(x.dealing.source)}`],
      ["Settlement", disclosed(r.settlement)],
      ["Notice period", disclosed(x.noticeDays, days)],
      ["Lock-up", disclosed(x.lockupDays, days)],
      ["Gates or suspension", disclosed(r.gatesOrSuspension, (v) => GATE_LABELS[v])],
      ["Daily cap", disclosed(x.dailyCapUsd, (v) => (v === null ? "None" : formatUsd(v)))],
      ["Minimum", disclosed(x.minimumUsd, formatUsdFull)],
      ["Fee", disclosed(x.feeBps, (v) => `${v / 100}%`)],
    ]),
    "### Liquidators",
    "In a lending market, the real exit window is how fast a liquidator can get out.",
    facts([["Can hold the token", `${LIQUIDATOR_LABELS[x.liquidators.value]}${cite(x.liquidators.source)}`]]),
    "### Holder concentration",
    holders
      ? blocks(
          `The top 10 wallets on ${CHAINS[holders.chain].name} hold ${holders.top10Pct.toFixed(1)}% of supply${holders.count ? ` (${holders.count} holders)` : ""}, measured ${measured.asOf} (${link("source", holders.source)}).`,
          table(
            ["Wallet", "Name", "Type", "Share of supply"],
            holders.top.map((h) => [
              addressLink(holders.chain, h.address),
              h.name ?? "—",
              h.isContract ? "Contract" : "EOA",
              `${h.pct.toFixed(2)}%`,
            ]),
          ),
        )
      : "Not measured yet.",
    "### Instant exits",
    `Ways out that don't wait for redemption. Real liquidity means ${formatUsd(REAL_LIQUIDITY_USD)} out at once, within ${MAX_SLIPPAGE_PCT}% of NAV.`,
    x.instant.length === 0
      ? "Instant redemption facilities: none found."
      : table(
          ["Facility", "Contract", "Daily cap", "Can pay now", "Fee"],
          x.instant.map((f) => [
            f.label,
            f.address && f.chain ? addressLink(f.chain, f.address) : "—",
            disclosed(f.dailyCapUsd, formatUsd),
            disclosed(f.fundedUsd, formatUsd),
            f.feeBps !== undefined ? `${f.feeBps / 100}%` : "—",
          ]),
        ),
    measured
      ? blocks(
          `Selling on DEXs into USDC, quoted ${measured.asOf} at NAV ${formatUsdFull(measured.dex.navUsd)} via ${link("KyberSwap", measured.dex.source)}:`,
          table(
            ["Sell", "You get", "Loss against NAV"],
            measured.dex.quotes.map((q) => [
              formatUsd(q.sizeUsd),
              q.routed && q.outUsd !== undefined ? formatUsd(q.outUsd) : "No route",
              !q.routed || q.slippagePct === undefined
                ? "—"
                : `${q.slippagePct.toFixed(2)}%${q.slippagePct >= MARKET_MAX_SLIPPAGE_PCT ? ` (${hasMarket(measured) ? "not enough depth" : "dust pools only"})` : ""}`,
            ]),
          ),
        )
      : "DEX sells: not measured yet.",
  );
}

function defi(p: AssetProfile): string {
  const { asset, live, stats } = p;
  if (!live) return "Live lending-market data isn't in this copy (live data unavailable).";
  const markets = live.defiMarkets;
  return blocks(
    `Lending markets that accept ${asset.ticker} as collateral (Morpho, Aave including Horizon, Euler), and how each prices it.`,
    facts([
      ["Collateral supplied", formatUsd(stats.defiCollateralUsd)],
      ["Borrowed against it", formatUsd(stats.defiBorrowUsd)],
      ["Markets", String(stats.defiMarkets)],
      ["Share of supply", stats.aumUsd ? formatPct(stats.defiCollateralUsd / stats.aumUsd) : undefined],
    ]),
    markets.length === 0
      ? "Not used as collateral in any tracked market."
      : table(
          ["Market", "Chain", "Borrow", "LLTV", "Oracle", "Collateral", "Borrowed", "Utilization"],
          markets.map((m) => [
            link(`${PROTOCOL_LABELS[m.protocol]} · ${m.name}`, m.url),
            CHAINS[m.chain].name,
            m.loanAsset,
            formatPct(m.lltv),
            `${m.oracle.type === "fixed" ? "Hardcoded $1" : m.oracle.type === "nav-feed" ? "NAV feed" : "Market price"} ${addressLink(m.chain, m.oracle.address)}`,
            formatUsd(m.collateralUsd),
            formatUsd(m.borrowUsd),
            m.supplyUsd ? formatPct(m.borrowUsd / m.supplyUsd) : "—",
          ]),
        ),
    `Source: ${link(live.defiSource.name, live.defiSource.url)}, snapshot ${live.asOf}.`,
  );
}

function history(p: AssetProfile): string {
  const items = [
    ...p.alerts.map((a) => ({
      date: a.publishedAt,
      text: `**${a.severity} alert:** ${a.title}. ${a.consequence}${
        a.chain && a.txHash
          ? ` ${link("Transaction", `${CHAINS[a.chain].explorer}/tx/${a.txHash}`)}`
          : a.url
            ? ` ${link("Source", a.url)}`
            : ""
      }`,
    })),
    ...p.snapshots.map((s) => ({
      date: s.discovered.timestamp,
      text: `**Discovery snapshot** at block ${formatNumber(s.discovered.block)} on ${CHAINS[s.discovered.chain].name}: permissions re-read from chain. ${link("Snapshot on GitHub", repoFileUrl(s.path))}`,
    })),
  ].sort((a, b) => b.date.localeCompare(a.date));
  return blocks(
    "Alerts and discovery snapshots for this asset, newest first.",
    items.length === 0 ? "Nothing recorded yet." : items.map((i) => `- ${i.date}: ${i.text}`).join("\n"),
  );
}

function sources(p: AssetProfile): string {
  // Contract addresses are listed once, in the Control tab's contract tables.
  const groups = collectSources(p, { contracts: false });
  const total = Object.values(groups).reduce((n, g) => n + (g?.length ?? 0), 0);
  return blocks(
    `${total} sources behind this profile, grouped by tab, plus the onchain contracts listed under Control. Every public curated value must have one; schema validation fails the build otherwise. Curated data: ${link(`data/assets/${p.asset.slug}.yaml`, repoFileUrl(`data/assets/${p.asset.slug}.yaml`))}.`,
    ...ASSET_TABS.filter((t) => groups[t.id]?.length).map((t) =>
      blocks(
        `### ${t.title}`,
        groups[t.id]!.map(
          (s) =>
            `- ${s.field}: ${s.url ? link(s.url.replace(/^https?:\/\/(www\.)?/, ""), s.url) : code(s.tx ?? "")}${s.note ? `. ${s.note}` : ""} (checked ${s.checkedAt ?? "unknown"})`,
        ).join("\n"),
      ),
    ),
  );
}

/** `full`: the section is part of the whole-profile copy, not its tab's own. */
const SECTIONS: Record<TabId, (p: AssetProfile, full: boolean) => string> = {
  overview,
  underlying,
  legal,
  counterparties,
  control: (p, full) => control(p, full),
  transparency,
  pricing,
  exit,
  defi,
  history,
  sources,
};

function sectionHeading(p: AssetProfile, tab: TabId): string {
  const category = CATEGORY_ORDER.find((c) => c === tab);
  return category ? `${TAB_TITLES[tab]}: ${ratingText(p.rating.categories[category])}` : TAB_TITLES[tab];
}

/**
 * The Markdown copy of one tab, or of the whole profile for the overview. `sources: false` leaves out the Sources
 * tab (every fact still cites its source inline), for llms-full.txt.
 */
export function assetMarkdown(
  p: AssetProfile,
  tab: TabId = "overview",
  opts: { frontMatter?: boolean; sources?: boolean } = {},
): string {
  const { asset } = p;
  const full = tab === "overview";
  const path = assetPath(asset.slug, tab);
  const fullUrl = absoluteUrl(markdownPath(assetPath(asset.slug)));
  const dates = profileDates(p);
  const tabs = full
    ? ASSET_TABS.filter((t) => opts.sources !== false || t.id !== "sources")
    : ASSET_TABS.filter((t) => t.id === tab);

  return `${blocks(
    opts.frontMatter !== false &&
      frontMatter({
        title: assetPageTitle(asset.ticker, full ? undefined : TAB_TITLES[tab]),
        url: absoluteUrl(path),
        publisher: SITE.name,
        framework: FRAMEWORK_VERSION,
        facts_checked_through: dates.factsCheckedAt,
        permissions_read: dates.permissionsReadAt,
        measured: dates.measuredAt,
        live_data_as_of: dates.liveAsOf,
      }),
    `# ${asset.name} (${asset.ticker}): ${full ? "risk profile" : TAB_TITLES[tab]}`,
    `> ${assetSummary(p)}`,
    full
      ? `This is the complete ${SITE.name} profile of ${asset.ticker} in one file: every tab of ${absoluteUrl(path)}. Each fact links to its primary source and the date it was checked. Ratings follow the ${link("methodology", absoluteUrl("/methodology"))}.`
      : `Markdown copy of ${absoluteUrl(path)}. The complete profile, every tab in one file: ${fullUrl}`,
    p.sample &&
      "**Sample data:** parts of this profile are illustrative seed data, and addresses other than the token contract are placeholders. Don't rely on them.",
    ...tabs.map((t) => blocks(`## ${sectionHeading(p, t.id)}`, SECTIONS[t.id](p, full))),
    "## How to cite",
    assetCitation(p, tab),
    facts([
      ["Page", absoluteUrl(path)],
      [
        "Facts last checked",
        dates.factsCheckedAt ? `${dates.factsCheckedAt} (the newest source check in the curated profile)` : undefined,
      ],
      ["Permissions read from chain", dates.permissionsReadAt],
      ["Liquidity and holders measured", dates.measuredAt],
      ["Live data as of", dates.liveAsOf ?? "Not in this copy"],
      ["Framework", `${FRAMEWORK_VERSION}, ${absoluteUrl("/methodology")}`],
      ["Open data", SITE.repoUrl],
    ]),
    `*${SITE.disclaimer}*`,
  )}\n`;
}
