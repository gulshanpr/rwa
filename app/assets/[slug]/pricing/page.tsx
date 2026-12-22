import { notFound } from "next/navigation";
import { Gauge } from "@/components/charts/gauge";
import { formatPrice } from "@/components/charts/scale";
import { TimeSeries } from "@/components/charts/time-series";
import { Address } from "@/components/data/address";
import { disclosed, Facts, NotPublic, type Fact } from "@/components/data/facts";
import { Findings, RiskHeader } from "@/components/risk/findings";
import { Mark } from "@/components/risk/mark";
import { More, Pair, Section, Sections } from "@/components/ui/section";
import { RowTh, Table, Td, Th, Tr } from "@/components/ui/table";
import { tabMetadata } from "@/lib/asset-meta";
import { CHAINS } from "@/lib/chains";
import { formatDateTime, formatDuration, formatUsd } from "@/lib/format";
import { changeOver } from "@/lib/history";
import { PRICE_MODEL_LABELS, PROTOCOL_LABELS } from "@/lib/labels";
import { PRICE_USED, splitMarkets } from "@/lib/lending";
import { changeWord } from "@/lib/plain";
import { getHistory, getProfile, nameOf } from "@/lib/profile";
import type { DefiMarket } from "@/lib/schema/live";
import { plural } from "@/lib/ui";

export const generateMetadata = tabMetadata("Pricing");

const WRITER_LABELS = {
  eoa: "One person or program, with a single key",
  "issuer-multisig": "The issuer, through a multisig",
  "single-provider": "One data provider",
  "oracle-network": "An independent oracle network",
} as const;

const VAULT_WRITER_LABELS = {
  eoa: "A single key can write it down or back up",
  "issuer-multisig": "The issuer's multisig can write it down or back up",
  governance: "Only delayed governance votes can write it down",
  none: "Nobody. It follows the contract's own accounts",
} as const;

const LOSS_LABELS = {
  immediate: "At once",
  "next-nav": "At the next price update",
  delayed: "Later than they happen",
} as const;

const ORIGIN_LABELS = {
  issuer: "The issuer itself",
  "fund-administrator": "The fund administrator",
  custodian: "The custodian",
} as const;

const FRESHNESS_WORD = {
  "on-schedule": "On schedule",
  late: "Late",
  stale: "Out of date",
  missing: "Missing",
} as const;

export default async function PricingPage({ params }: PageProps<"/assets/[slug]/pricing">) {
  const { slug } = await params;
  const profile = (await getProfile(slug)) ?? notFound();
  const { asset, rating, stats, live } = profile;
  const history = await getHistory(profile);
  const p = asset.pricing;
  const ref = p.reference;
  const age = stats.oracle;
  const pegged = asset.priceModel === "stable-nav";
  const month = history && changeOver(history.price, 30);

  const facts: Fact[] =
    ref.type === "none"
      ? []
      : [
          {
            label: ref.type === "vault" ? "Worked out by" : "Published by",
            value: nameOf(profile, ref.provider),
            source: ref.source,
          },
          {
            label: "Who can change it",
            value: ref.type === "vault" ? VAULT_WRITER_LABELS[ref.writer] : WRITER_LABELS[ref.writer],
            source: ref.source,
          },
          { label: "Numbers come from", value: ORIGIN_LABELS[ref.dataOrigin], source: ref.source },
          {
            label: "Updated",
            value:
              ref.type === "vault" ? "Every block, as interest adds up" : `Every ${formatDuration(ref.cadenceSeconds)}`,
          },
          ...(ref.type === "oracle"
            ? [
                {
                  label: "Shows its own age",
                  value: p.stalenessDetectable.value ? "Yes" : "No. Users can't tell when it is out of date",
                  source: p.stalenessDetectable.source,
                },
              ]
            : []),
          { label: "Losses show up", value: LOSS_LABELS[p.lossRecognition.value], source: p.lossRecognition.source },
          ...(p.secondaryDiscount
            ? [disclosed("Largest discount", p.secondaryDiscount, (v) => `${v.maxPct}% below its price (${v.window})`)]
            : []),
          { label: "How it pays", value: PRICE_MODEL_LABELS[asset.priceModel] },
          { label: "Past prices onchain", value: ref.historyOnchain ? "Yes" : "No" },
          ...(ref.type === "vault"
            ? [{ label: "Read with", value: <code className="font-mono text-small">{ref.method}</code> }]
            : []),
          {
            label: ref.type === "vault" ? "Vault contract" : "Price contract",
            value: ref.address ? (
              <Address address={ref.address} chain={ref.chain} name={CHAINS[ref.chain].name} />
            ) : (
              "Not recorded yet"
            ),
          },
        ];

  const { real, tiny } = splitMarkets(live?.defiMarkets ?? []);
  const fixed = real.filter((m) => m.oracle.type === "fixed");

  return (
    <>
      <RiskHeader result={rating.categories.pricing} />
      <Sections>
        <Findings result={rating.categories.pricing} />

        {ref.type === "none" ? (
          <Section level={3} title="No price is published onchain">
            <NotPublic searchedAt={ref.searchedAt} note={ref.note} />
          </Section>
        ) : (
          <Pair>
            <div className="grid content-start gap-y-12">
              <Section
                level={3}
                title={
                  stats.priceUsd === undefined ? "Price of one token" : `${formatPrice(stats.priceUsd)} for one token`
                }
                intro={
                  pegged
                    ? "Set to stay at $1. Yield is paid out as new tokens instead."
                    : month !== undefined && `${changeWord(month)} in 30 days.`
                }
              >
                {!pegged && history && (
                  <TimeSeries
                    label={`Price of ${asset.ticker}`}
                    format="price"
                    mode="line"
                    series={[{ label: "Price", points: history.price }]}
                  />
                )}
                {!history && !pegged && (
                  <p className="text-table text-fg-muted">Price history isn&apos;t available right now.</p>
                )}
              </Section>

              {age && live?.oracle && (
                <Section
                  level={3}
                  title={`Last updated ${formatDuration(age.ageSeconds)} ago`}
                  intro={`On ${formatDateTime(live.oracle.updatedAt)}, checked ${formatDateTime(live.asOf)}.`}
                >
                  <div className="-mt-4">
                    <Gauge
                      label="Age of the price"
                      display={FRESHNESS_WORD[age.freshness]}
                      value={age.scheduledAgeSeconds}
                      zones={[
                        { to: age.cadenceSeconds, color: "green" },
                        { to: age.cadenceSeconds * 3, color: "yellow" },
                        { to: age.cadenceSeconds * 4, color: "red" },
                      ]}
                      limits={[
                        { at: 0, text: "Now" },
                        { at: age.cadenceSeconds, text: formatDuration(age.cadenceSeconds) },
                        { at: age.cadenceSeconds * 3, text: formatDuration(age.cadenceSeconds * 3) },
                      ]}
                      rule={`Late after one missed update, out of date after three.${age.businessDaysOnly ? " Weekends don't count, because the fund isn't priced then." : ""}`}
                    />
                  </div>
                </Section>
              )}
            </div>

            <Section level={3} title="Where the price comes from">
              <Facts items={facts} />
            </Section>
          </Pair>
        )}

        <Section
          level={3}
          title={
            live && real.length + tiny.length === 0
              ? "No lending market we track takes it"
              : fixed.length > 0
                ? `${plural(fixed.length, "lending market")} will never notice a price drop`
                : "How lending markets price it"
          }
          intro={
            live === undefined
              ? "Not available right now."
              : fixed.length > 0
                ? "They count every token as $1, whatever it is really worth. If the price falls, their lenders take the loss."
                : undefined
          }
        >
          {real.length > 0 && <MarketPrices markets={real} ticker={asset.ticker} />}
          {tiny.length > 0 &&
            (real.length > 0 ? (
              <More label={`Show ${plural(tiny.length, "nearly empty market")}`}>
                <MarketPrices markets={tiny} ticker={asset.ticker} />
              </More>
            ) : (
              <MarketPrices markets={tiny} ticker={asset.ticker} />
            ))}
        </Section>
      </Sections>
    </>
  );
}

function MarketPrices({ markets, ticker }: { markets: DefiMarket[]; ticker: string }) {
  return (
    <Table label={`How lending markets price ${ticker}`}>
      <thead>
        <tr>
          <Th>Market</Th>
          <Th>Price it uses</Th>
          <Th>Price contract</Th>
          <Th align="right">Collateral</Th>
        </tr>
      </thead>
      <tbody>
        {markets.map((m) => (
          <Tr key={m.marketId}>
            <RowTh className="md:min-w-44">
              <span className="font-bold">{m.name}</span>
              <span className="block text-small text-fg-muted">
                {PROTOCOL_LABELS[m.protocol]} on {CHAINS[m.chain].name}
              </span>
            </RowTh>
            <Td label="Price it uses" className="max-md:col-span-2 md:min-w-52">
              {PRICE_USED[m.oracle.type]}
              {m.oracle.type === "fixed" && <Mark rating="yellow" size={14} className="ml-1.5 inline align-[-2px]" />}
              <span className="block text-small text-fg-muted">{m.oracle.description}</span>
            </Td>
            <Td label="Price contract">
              <Address address={m.oracle.address} chain={m.chain} />
            </Td>
            <Td label="Collateral" align="right">
              {formatUsd(m.collateralUsd)}
            </Td>
          </Tr>
        ))}
      </tbody>
    </Table>
  );
}
