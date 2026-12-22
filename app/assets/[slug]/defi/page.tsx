import Link from "next/link";
import { notFound } from "next/navigation";
import { TimeSeries } from "@/components/charts/time-series";
import { KeyNumbers } from "@/components/data/key-numbers";
import { Mark } from "@/components/risk/mark";
import { More, Section, Sections } from "@/components/ui/section";
import { RowTh, Table, Td, Th, Tr } from "@/components/ui/table";
import { tabMetadata } from "@/lib/asset-meta";
import { CHAINS } from "@/lib/chains";
import { formatDateTime, formatPct, formatUsd } from "@/lib/format";
import type { DayPoint } from "@/lib/history";
import { PROTOCOL_LABELS } from "@/lib/labels";
import { PRICE_USED, splitMarkets, TINY_MARKET_USD } from "@/lib/lending";
import { getHistory, getProfile } from "@/lib/profile";
import type { DefiMarket } from "@/lib/schema/live";
import { plural } from "@/lib/ui";

export const generateMetadata = tabMetadata("Lending markets");

export default async function LendingPage({ params }: PageProps<"/assets/[slug]/defi">) {
  const { slug } = await params;
  const profile = (await getProfile(slug)) ?? notFound();
  const { asset, live, stats } = profile;
  const history = await getHistory(profile);
  const markets = live?.defiMarkets ?? [];
  const { real, tiny } = splitMarkets(markets);
  const { defiCollateralUsd: collateral = 0, defiBorrowUsd: borrowed = 0 } = stats;
  const lending = history?.lending ?? [];
  const pick = (i: 1 | 2): DayPoint[] => lending.map((d) => [d[0], d[i]]);

  return (
    <>
      <header className="mb-8">
        <h2 className="text-title">Lending markets</h2>
        <p className="mt-1.5 max-w-[60ch] text-[18px] leading-[27px] text-fg-muted">
          Where people borrow money against {asset.ticker}, and what their lenders are exposed to.
        </p>
      </header>

      {!live ? (
        <Section
          level={3}
          title="Not available right now"
          intro="We couldn't read the lending markets. Try again later."
        />
      ) : markets.length === 0 ? (
        <Section
          level={3}
          title="No lending market takes it"
          intro={`None of the Morpho or Aave markets we track accept ${asset.ticker} as collateral.`}
        />
      ) : (
        <Sections>
          <Section
            level={3}
            title={
              real.length === 0
                ? `${plural(markets.length, "market")}, but almost no money in them`
                : `${formatUsd(borrowed)} borrowed against ${formatUsd(collateral)} of ${asset.ticker}`
            }
          >
            <KeyNumbers
              items={[
                { label: "Put up as collateral", value: formatUsd(collateral) },
                { label: "Borrowed against it", value: formatUsd(borrowed) },
                {
                  label: "Share of all tokens",
                  value: stats.aumUsd ? formatPct(collateral / stats.aumUsd) : undefined,
                  note: "Used as collateral",
                },
                {
                  label: "Markets",
                  value: String(markets.length),
                  note:
                    tiny.length > 0
                      ? `${tiny.length} with under ${formatUsd(TINY_MARKET_USD).replace(".0", "")} in them`
                      : undefined,
                },
              ]}
            />
          </Section>

          {real.length > 0 && lending.length > 1 && (
            <Section
              level={3}
              title="Collateral and loans over time"
              intro="When the two lines get close, a small price drop is enough to leave lenders short."
            >
              <TimeSeries
                label={`Collateral and loans in ${asset.ticker} lending markets`}
                format="usd"
                mode="lines"
                series={[
                  { label: "Collateral", points: pick(1) },
                  { label: "Borrowed", points: pick(2) },
                ]}
              />
            </Section>
          )}

          <Section
            level={3}
            title="Every market"
            intro={
              <>
                The most you can borrow is a share of what you put up. Some markets always count the token as $1, which{" "}
                <Link href={`/assets/${slug}/pricing`} className="link">
                  hides a price drop
                </Link>
                .
              </>
            }
          >
            {real.length > 0 && <Markets markets={real} ticker={asset.ticker} />}
            {tiny.length > 0 &&
              (real.length > 0 ? (
                <More label={`Show ${plural(tiny.length, "nearly empty market")}`}>
                  <Markets markets={tiny} ticker={asset.ticker} />
                </More>
              ) : (
                <Markets markets={tiny} ticker={asset.ticker} />
              ))}
            <p className="mt-3 text-small text-fg-muted">
              From{" "}
              <a href={live.defiSource.url} target="_blank" rel="noreferrer" className="link">
                {live.defiSource.name}
              </a>
              , read {formatDateTime(live.asOf)}.
            </p>
          </Section>
        </Sections>
      )}
    </>
  );
}

function Markets({ markets, ticker }: { markets: DefiMarket[]; ticker: string }) {
  return (
    <Table label={`Markets that lend against ${ticker}`}>
      <thead>
        <tr>
          <Th>Market</Th>
          <Th>You borrow</Th>
          <Th align="right">Most you can borrow</Th>
          <Th>Price it uses</Th>
          <Th align="right">Collateral</Th>
          <Th align="right">Borrowed</Th>
          <Th align="right">Lenders&apos; money in use</Th>
        </tr>
      </thead>
      <tbody>
        {markets.map((m) => (
          <Tr key={m.marketId}>
            <RowTh className="md:min-w-40">
              <a href={m.url} target="_blank" rel="noreferrer" className="link font-bold">
                {m.name}
              </a>
              <span className="block text-small text-fg-muted">
                {PROTOCOL_LABELS[m.protocol]} on {CHAINS[m.chain].name}
              </span>
            </RowTh>
            <Td label="You borrow">{m.loanAsset}</Td>
            <Td label="Most you can borrow" align="right">
              {formatPct(m.lltv)}
            </Td>
            <Td label="Price it uses" className="max-md:col-span-2 md:min-w-36">
              {PRICE_USED[m.oracle.type]}
              {m.oracle.type === "fixed" && <Mark rating="yellow" size={14} className="ml-1.5 inline align-[-2px]" />}
            </Td>
            <Td label="Collateral" align="right">
              {formatUsd(m.collateralUsd)}
            </Td>
            <Td label="Borrowed" align="right">
              {formatUsd(m.borrowUsd)}
            </Td>
            <Td label="Lenders' money in use" align="right">
              {m.supplyUsd > 0 ? formatPct(m.borrowUsd / m.supplyUsd, 0) : "Nothing"}
            </Td>
          </Tr>
        ))}
      </tbody>
    </Table>
  );
}
