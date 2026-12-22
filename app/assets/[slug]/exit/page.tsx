import { notFound } from "next/navigation";
import { BarList } from "@/components/charts/bar-list";
import { Gauge } from "@/components/charts/gauge";
import { Ladder } from "@/components/charts/ladder";
import { SellBars } from "@/components/charts/sell-bars";
import { Address } from "@/components/data/address";
import { disclosed, Facts } from "@/components/data/facts";
import { SourceLink } from "@/components/data/source-link";
import { Findings, RiskHeader } from "@/components/risk/findings";
import { Pair, Section, Sections } from "@/components/ui/section";
import { RowTh, Table, Td, Th, Tr } from "@/components/ui/table";
import { tabMetadata } from "@/lib/asset-meta";
import { CHAINS } from "@/lib/chains";
import { formatDate, formatLoss, formatUsd, formatUsdFull } from "@/lib/format";
import {
  exitLiquidity,
  hasMarket,
  MAX_NOTICE_DAYS,
  MAX_SETTLEMENT_DAYS,
  MAX_SLIPPAGE_PCT,
  REAL_LIQUIDITY_USD,
} from "@/lib/framework/exit";
import { CONTRACT_NAMES, WHO_CAN_REDEEM_LABELS } from "@/lib/labels";
import { DEALING_WORDS, settlementDays, settlementWord } from "@/lib/plain";
import { getProfile } from "@/lib/profile";
import type { Asset } from "@/lib/schema/asset";
import type { Measured } from "@/lib/schema/measured";
import type { Disclosed } from "@/lib/schema/sourced";
import { plural } from "@/lib/ui";

export const generateMetadata = tabMetadata("Exit");

const GATE_LABELS = {
  none: "No. There is no right to suspend them",
  "stated-limits": "Yes, but only in stated cases",
  "issuer-discretion": "Yes, whenever the issuer decides",
} as const;

const LIQUIDATOR_LABELS = {
  anyone: "Yes, anyone",
  allowlisted: "Only approved wallets",
  none: "No",
} as const;

type Dealing = Asset["exit"]["dealing"]["value"];
/** Worst first. */
const DEALING_STEPS: Dealing[] = ["quarterly", "monthly", "weekly", "daily", "continuous"];
const DEALING_NAMES: Record<Dealing, string> = {
  quarterly: "Quarterly",
  monthly: "Monthly",
  weekly: "Weekly",
  daily: "Daily",
  continuous: "Any time",
};

const short = (usd: number) => formatUsd(usd).replace(".0M", "M");

/** What the exchange quotes add up to, as a heading. */
function sellHeadline(measured: Measured): string {
  const { quotes } = measured.dex;
  if (quotes.every((q) => !q.routed)) return "No exchange trades it";
  const good = quotes.filter((q) => q.routed && (q.slippagePct ?? 100) <= MAX_SLIPPAGE_PCT);
  const best = good.at(-1);
  if (!hasMarket(measured) || !best)
    return `Selling ${short(quotes[0].sizeUsd)} on exchanges loses ${formatLoss(quotes[0].slippagePct ?? 100)}`;
  const next = quotes.find((q) => q.sizeUsd > best.sizeUsd);
  return next
    ? `Exchanges can take ${short(best.sizeUsd)}, but not ${short(next.sizeUsd)}`
    : `Exchanges can take ${short(best.sizeUsd)}`;
}

function Amount({ item }: { item: Disclosed<number> }) {
  if (item.status !== "public") return <span className="text-fg-muted">Not public</span>;
  return (
    <>
      {formatUsd(item.value)} <SourceLink source={item.source} />
    </>
  );
}

export default async function ExitPage({ params }: PageProps<"/assets/[slug]/exit">) {
  const { slug } = await params;
  const profile = (await getProfile(slug)) ?? notFound();
  const { asset, rating, measured } = profile;
  const x = asset.exit;
  const r = x.redemption;
  const dealing = x.dealing.value;
  const holders = measured?.holders;
  const { instantUsd } = exitLiquidity(asset, measured);

  return (
    <>
      <RiskHeader result={rating.categories.exit} />
      <Sections>
        <Findings result={rating.categories.exit} />

        <Pair>
          <Section
            level={3}
            title={
              !r.available.value
                ? "The issuer doesn't redeem"
                : r.settlement.status === "public"
                  ? `Cash from the issuer: ${settlementWord(r.settlement.value).toLowerCase()}`
                  : "Nobody says how long cash takes"
            }
            intro="Redeeming means handing the token back to the issuer for money. The colors are our rule."
          >
            <div className="-mt-4">
              {r.settlement.status === "public" && (
                <Gauge
                  label="Wait after redeeming"
                  display={settlementWord(r.settlement.value)}
                  value={settlementDays(r.settlement.value)}
                  zones={[
                    { to: 1, color: "green" },
                    { to: MAX_SETTLEMENT_DAYS, color: "yellow" },
                    { to: MAX_SETTLEMENT_DAYS * 2, color: "red" },
                  ]}
                  limits={[
                    { at: 1, text: "1 day" },
                    { at: MAX_SETTLEMENT_DAYS, text: `${MAX_SETTLEMENT_DAYS} days` },
                    { at: MAX_SETTLEMENT_DAYS * 2, text: "10 or more" },
                  ]}
                  rule={`Red above ${MAX_SETTLEMENT_DAYS} business days.`}
                  source={<SourceLink source={r.settlement.source} />}
                />
              )}
              {x.noticeDays.status === "public" && (
                <Gauge
                  label="Notice to give first"
                  display={x.noticeDays.value === 0 ? "None" : plural(x.noticeDays.value, "day")}
                  value={x.noticeDays.value}
                  zones={[
                    { to: 0.5, color: "green" },
                    { to: MAX_NOTICE_DAYS, color: "yellow" },
                    { to: MAX_NOTICE_DAYS * 2, color: "red" },
                  ]}
                  limits={[
                    { at: 0, text: "None" },
                    { at: MAX_NOTICE_DAYS, text: `${MAX_NOTICE_DAYS} days` },
                    { at: MAX_NOTICE_DAYS * 2, text: "14 or more" },
                  ]}
                  rule={`Red above ${MAX_NOTICE_DAYS} days.`}
                  source={<SourceLink source={x.noticeDays.source} />}
                />
              )}
              <Ladder
                question="How often you can redeem"
                steps={DEALING_STEPS.map((d) => DEALING_NAMES[d])}
                reached={DEALING_STEPS.indexOf(dealing)}
                needed={DEALING_STEPS.indexOf("daily")}
                color={
                  dealing === "quarterly" || dealing === "monthly" ? "red" : dealing === "weekly" ? "yellow" : "green"
                }
              />
            </div>
          </Section>

          <Section level={3} title="The terms">
            <Facts
              items={[
                {
                  label: "Does the issuer redeem?",
                  value: r.available.value ? `Yes, ${DEALING_WORDS[dealing]}` : "No",
                  source: r.available.source,
                },
                {
                  label: "Who can redeem",
                  value: WHO_CAN_REDEEM_LABELS[r.whoCanRedeem.value],
                  source: r.whoCanRedeem.source,
                },
                disclosed("Can redemptions be suspended?", r.gatesOrSuspension, (v) => GATE_LABELS[v]),
                ...(r.settlement.status === "public" ? [] : [disclosed("Wait after redeeming", r.settlement)]),
                ...(x.noticeDays.status === "public" ? [] : [disclosed("Notice to give first", x.noticeDays)]),
                disclosed("Locked in after buying", x.lockupDays, (v) => (v === 0 ? "No" : `For ${plural(v, "day")}`)),
                disclosed("Limit per day", x.dailyCapUsd, (v) => (v === null ? "None" : formatUsd(v))),
                disclosed("Smallest redemption", x.minimumUsd, (v) => (v === 0 ? "None" : formatUsdFull(v))),
                disclosed("Fee", x.feeBps, (v) => (v === 0 ? "None" : `${v / 100}%`)),
                {
                  label: "Can a lender take it over?",
                  value: LIQUIDATOR_LABELS[x.liquidators.value],
                  source: x.liquidators.source,
                },
              ]}
            />
          </Section>
        </Pair>

        <Section
          level={3}
          title={measured ? sellHeadline(measured) : "Selling on exchanges isn't measured yet"}
          intro={
            measured && (
              <>
                What a sale into USDC would bring in, quoted on {formatDate(measured.asOf)} through{" "}
                <a href={measured.dex.source} target="_blank" rel="noreferrer" className="link">
                  KyberSwap
                </a>
                , against a price of {formatUsdFull(measured.dex.navUsd)}. We count it as a way out when{" "}
                {short(REAL_LIQUIDITY_USD)} sells within {MAX_SLIPPAGE_PCT}%.
              </>
            )
          }
        >
          {measured && <SellBars quotes={measured.dex.quotes} />}
        </Section>

        <Section
          level={3}
          title={
            x.instant.length === 0
              ? "No instant redemption"
              : instantUsd !== undefined
                ? `Instant redemption can pay ${formatUsd(instantUsd)}`
                : "There is an instant redemption"
          }
          intro={
            x.instant.length === 0
              ? "We found no contract that swaps the token for cash on the spot."
              : "A contract that swaps the token for cash on the spot, as long as someone keeps it funded."
          }
        >
          {x.instant.length > 0 && (
            <Table label="Instant redemption contracts">
              <thead>
                <tr>
                  <Th>Where</Th>
                  <Th>Contract</Th>
                  <Th align="right">Could pay when checked</Th>
                  <Th align="right">Limit per day</Th>
                  <Th align="right">Fee</Th>
                </tr>
              </thead>
              <tbody>
                {x.instant.map((f) => (
                  <Tr key={f.label}>
                    <RowTh className="font-bold md:min-w-44">{f.label}</RowTh>
                    <Td label="Contract">
                      {f.address && f.chain ? <Address address={f.address} chain={f.chain} /> : "Not recorded"}
                    </Td>
                    <Td label="Could pay when checked" align="right">
                      <Amount item={f.fundedUsd} />
                    </Td>
                    <Td label="Limit per day" align="right">
                      <Amount item={f.dailyCapUsd} />
                    </Td>
                    <Td label="Fee" align="right">
                      {f.feeBps === undefined ? "Not known" : f.feeBps === 0 ? "None" : `${f.feeBps / 100}%`}
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          )}
        </Section>

        <Section
          level={3}
          title={holders ? `The 10 largest wallets hold ${holders.top10Pct}%` : "Holders aren't measured yet"}
          intro={
            holders && (
              <>
                Of the tokens on {CHAINS[holders.chain].name}
                {holders.count && `, among ${plural(holders.count, "holder")}`}. When a few hold most of it, few others
                are there to buy.{" "}
                <a href={holders.source} target="_blank" rel="noreferrer" className="link">
                  Full list
                </a>
              </>
            )
          }
        >
          {holders && (
            <BarList
              label={`Largest holders of ${asset.ticker}`}
              max={100}
              items={holders.top.map((h) => ({
                key: h.address,
                label: (
                  <Address
                    address={h.address}
                    chain={holders.chain}
                    kind={h.isContract ? "contract" : "eoa"}
                    name={h.name ? (CONTRACT_NAMES[h.name] ?? h.name) : h.isContract ? "Contract" : "Wallet"}
                  />
                ),
                value: h.pct,
                display: h.pct < 0.01 ? "under 0.01%" : `${h.pct}%`,
              }))}
            />
          )}
        </Section>
      </Sections>
    </>
  );
}
