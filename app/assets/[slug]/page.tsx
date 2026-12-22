import Link from "next/link";
import { notFound } from "next/navigation";
import { ReportCard } from "@/components/asset/report-card";
import { formatPrice } from "@/components/charts/scale";
import { TimeSeries } from "@/components/charts/time-series";
import { Address } from "@/components/data/address";
import { disclosed, Facts, type Fact } from "@/components/data/facts";
import { KeyNumbers } from "@/components/data/key-numbers";
import { Mark } from "@/components/risk/mark";
import { RatingKey } from "@/components/risk/rating-key";
import { STAGE_NAMES, Stages } from "@/components/risk/stages";
import { Pair, Section, Sections } from "@/components/ui/section";
import { RowTh, Table, Td, Th, Tr } from "@/components/ui/table";
import { CHAINS } from "@/lib/chains";
import { formatDuration, formatPct, formatUsd, formatUsdFull } from "@/lib/format";
import { bestReport } from "@/lib/framework/transparency";
import type { Tone } from "@/lib/framework/types";
import { changeOver } from "@/lib/history";
import { FRESHNESS_LABELS, INVESTOR_LABELS, PRICE_MODEL_LABELS, TOKEN_STANDARD_LABELS } from "@/lib/labels";
import {
  changeWord,
  DEALING_WORDS,
  sellOneMillion,
  settlementWord,
  splitDescription,
  upgradeWord,
  verdict,
} from "@/lib/plain";
import { getHistory, getProfile, nameOf, type AssetProfile } from "@/lib/profile";
import { plural, RISK_WORD } from "@/lib/ui";

const TONE_RANK: Record<Tone, number> = { grey: 0, green: 1, yellow: 2, red: 3 };
const FRESHNESS_WORD = {
  "on-schedule": "on schedule",
  late: "late",
  stale: "out of date",
  missing: "missing",
} as const;

function priceNote({ asset, stats }: AssetProfile): string {
  const ref = asset.pricing.reference;
  if (stats.oracle)
    return `Updated ${formatDuration(stats.oracle.ageSeconds)} ago, ${FRESHNESS_WORD[stats.oracle.freshness]}`;
  if (ref.type === "vault") return "Worked out by the contract itself";
  return ref.type === "none" ? "Not published onchain" : "Not available right now";
}

export default async function OverviewPage({ params }: PageProps<"/assets/[slug]">) {
  const { slug } = await params;
  const profile = (await getProfile(slug)) ?? notFound();
  const { asset, rating, powers, live, stats, measured } = profile;
  const history = await getHistory(profile);
  const { legal, counterparties: cp, access, exit } = asset;
  const entity = (s: string) => nameOf(profile, s);
  const best = bestReport(asset);
  const [summary, details] = splitDescription(asset.description);
  const stage = rating.stage.stage;
  const sell = sellOneMillion(profile);
  const settlement = exit.redemption.settlement;
  const page = (segment: string) => `/assets/${slug}/${segment}`;

  const month = history && changeOver(history.value, 30);
  const priceMonth = history && changeOver(history.price, 30);
  const pricePegged = asset.priceModel === "stable-nav";

  const holding: Fact[] = [
    { label: "Who can hold it", value: INVESTOR_LABELS[access.investorType.value], source: access.investorType.source },
    disclosed("Minimum investment", access.minimumInvestment, formatUsdFull),
    {
      label: "Transfers",
      value: access.transferRestricted.value ? "Only between approved wallets" : "To any wallet",
      source: access.transferRestricted.source,
    },
    { label: "How it pays", value: PRICE_MODEL_LABELS[asset.priceModel] },
    { label: "Token type", value: TOKEN_STANDARD_LABELS[asset.tokenStandard] },
    {
      label: "Rated as",
      value: FRESHNESS_LABELS[asset.freshnessClass.value],
      source: asset.freshnessClass.source,
    },
    {
      label: "Holdings data onchain",
      value: rating.onchainData ? "Yes. This doesn't change any rating" : "No",
    },
  ];
  const people: Fact[] = [
    { label: "Issuer", value: entity(asset.issuer) },
    disclosed("Legal form", legal.vehicleType),
    disclosed("Jurisdiction", legal.jurisdiction),
    disclosed("Company ID (LEI)", legal.lei, (v) => (
      <a
        href={`https://search.gleif.org/#/record/${v}`}
        target="_blank"
        rel="noreferrer"
        className="link font-mono text-small"
      >
        {v}
      </a>
    )),
    { label: "Manager", value: entity(asset.manager) },
    { label: "Platform", value: entity(asset.platform) },
    disclosed("Custodian", cp.custodian, entity),
    disclosed("Administrator", cp.fundAdministrator, entity),
    disclosed("Auditor", cp.auditor, entity),
    disclosed("Transfer agent", cp.transferAgent, entity),
    best
      ? { label: "Best holdings report", value: best.name, source: best.source }
      : { label: "Best holdings report", value: "None found" },
  ];

  return (
    <Sections>
      <Section title={verdict(profile)} intro={summary}>
        <ReportCard slug={slug} categories={rating.categories} />
        <RatingKey ratings={["green", "yellow", "red", "unverified", "not-assessed"]} className="mt-4" />
      </Section>

      <Section title="Key numbers">
        <KeyNumbers
          items={[
            {
              label: "Total value",
              value: stats.aumUsd === undefined ? undefined : formatUsd(stats.aumUsd),
              note:
                stats.aumUsd === undefined
                  ? "Not available right now"
                  : month !== undefined
                    ? `${changeWord(month)} in 30 days`
                    : undefined,
            },
            {
              label: "Price of one token",
              value: stats.priceUsd === undefined ? undefined : formatPrice(stats.priceUsd),
              note: priceNote(profile),
              href: page("pricing"),
            },
            {
              label: "Time to get cash",
              value: settlement.status === "public" ? settlementWord(settlement.value) : "Not public",
              note: exit.redemption.available.value
                ? `Redeemed ${DEALING_WORDS[exit.dealing.value]}`
                : "The issuer doesn't redeem",
              href: page("exit"),
            },
            { label: "Selling $1M at once", ...sell, href: page("exit") },
            {
              label: "Accounts that can act alone",
              value: String(stats.soloAccounts),
              note: "Each holds a power over the token",
              href: page("control"),
            },
            {
              label: "Held by the top 10",
              value: measured?.holders && `${measured.holders.top10Pct}%`,
              note: measured?.holders ? `Of the tokens on ${CHAINS[measured.holders.chain].name}` : "Not measured yet",
              href: page("exit"),
            },
            {
              label: "Used as loan collateral",
              value: stats.defiCollateralUsd === undefined ? undefined : formatUsd(stats.defiCollateralUsd),
              note:
                stats.defiMarkets === undefined
                  ? "Not available right now"
                  : stats.defiMarkets === 0
                    ? "No market we track takes it"
                    : `In ${plural(stats.defiMarkets, "lending market")}`,
              href: page("defi"),
            },
            {
              label: "Stage",
              value: stage === null ? "None" : `${stage} of 2`,
              note: stage === null ? "Key facts aren't disclosed" : STAGE_NAMES[stage],
              href: "#stage",
            },
          ]}
        />
      </Section>

      {history && (
        <div className={pricePegged ? undefined : "contents"}>
          {pricePegged ? (
            <Section title="Total value" intro="The price stays at $1. Yield is paid out as new tokens.">
              <TimeSeries
                label={`Total value of ${asset.ticker}`}
                format="usd"
                series={[{ label: "Value", points: history.value }]}
              />
            </Section>
          ) : (
            <Pair>
              <Section title="Total value" intro={month === undefined ? undefined : `${changeWord(month)} in 30 days.`}>
                <TimeSeries
                  label={`Total value of ${asset.ticker}`}
                  format="usd"
                  series={[{ label: "Value", points: history.value }]}
                />
              </Section>
              <Section
                title="Price"
                intro={priceMonth === undefined ? undefined : `${changeWord(priceMonth)} in 30 days.`}
              >
                <TimeSeries
                  label={`Price of ${asset.ticker}`}
                  format="price"
                  mode="line"
                  series={[{ label: "Price", points: history.price }]}
                />
              </Section>
            </Pair>
          )}
        </div>
      )}

      <Section
        id="stage"
        title={stage === null ? "Not at Stage 0 yet" : `Stage ${stage}: ${STAGE_NAMES[stage].toLowerCase()}`}
        intro={
          <>
            Stages say how much you have to trust the issuer. Each one needs everything in the one before it.
            {rating.stage.pendingLegal && " The next stage is held back only by legal checks we haven't made."}
          </>
        }
        aside={
          <Link href="/methodology#stages" className="link mt-0.5 text-table">
            About stages
          </Link>
        }
      >
        <Stages result={rating.stage} />
      </Section>

      <Pair>
        <Section title="Buying and holding" intro={details || undefined}>
          <Facts items={holding} />
        </Section>
        <Section title="Who is behind it">
          <Facts items={people} />
        </Section>
      </Pair>

      <Section
        title={`On ${plural(asset.deployments.length, "chain")}`}
        intro="Each chain has its own contract, and its own people who can change it."
      >
        <Table label={`Chains ${asset.ticker} is on`}>
          <thead>
            <tr>
              <Th>Chain</Th>
              <Th>Token contract</Th>
              <Th align="right">Value</Th>
              <Th>Worst control rating</Th>
              <Th>Who can replace the code</Th>
            </tr>
          </thead>
          <tbody>
            {asset.deployments.map((d) => {
              const supply = live?.supply.find((s) => s.chain === d.chain);
              const rows = powers.filter((r) => r.chain === d.chain);
              const color = rows
                .map((r) => r.color)
                .reduce<Tone>((w, t) => (TONE_RANK[t] > TONE_RANK[w] ? t : w), "grey");
              return (
                <Tr key={d.chain}>
                  <RowTh className="font-bold whitespace-nowrap">{CHAINS[d.chain].name}</RowTh>
                  <Td label="Token contract">
                    <Address address={d.token} chain={d.chain} />
                  </Td>
                  <Td label="Value" align="right">
                    {supply ? formatUsd(supply.totalSupply * supply.priceUsd) : "Not known"}
                  </Td>
                  <Td label="Worst control rating">
                    <span className="inline-flex items-center gap-1.5">
                      <Mark rating={color} size={15} />
                      {RISK_WORD[color]}
                    </span>
                  </Td>
                  <Td label="Who can replace the code" className="md:min-w-52">
                    {upgradeWord(rows.find((r) => r.power === "upgrade"))}
                  </Td>
                </Tr>
              );
            })}
          </tbody>
        </Table>
        {live && (
          <p className="mt-3 text-small text-fg-muted">
            Value from{" "}
            <a href={live.aum.source.url} target="_blank" rel="noreferrer" className="link">
              {live.aum.source.name}
            </a>
            {live.supply.length > 1 && stats.aumUsd !== undefined && (
              <>
                .{" "}
                {
                  CHAINS[
                    [...live.supply].sort((a, b) => b.totalSupply * b.priceUsd - a.totalSupply * a.priceUsd)[0].chain
                  ].name
                }{" "}
                holds{" "}
                {formatPct(
                  Math.max(...live.supply.map((s) => s.totalSupply * s.priceUsd)) /
                    live.supply.reduce((t, s) => t + s.totalSupply * s.priceUsd, 0),
                  0,
                )}{" "}
                of it
              </>
            )}
            .
          </p>
        )}
      </Section>
    </Sections>
  );
}
