import Link from "next/link";
import { AlertItem } from "@/components/alerts/alert-list";
import { BarList } from "@/components/charts/bar-list";
import { TimeSeries } from "@/components/charts/time-series";
import { RatingKey } from "@/components/risk/rating-key";
import { RiskMatrix } from "@/components/risk/risk-matrix";
import { PageTitle, Section } from "@/components/ui/section";
import { formatPct, formatUsd } from "@/lib/format";
import { CATEGORY_LABELS, CATEGORY_ORDER } from "@/lib/framework/types";
import { sumByDay, valueDaysAgo } from "@/lib/history";
import { ASSET_CLASSES } from "@/lib/labels";
import { assetRows, categoryTallies, valueBy, valueHistoryByClass, type CategoryTally } from "@/lib/rows";
import { getSiteAlerts } from "@/lib/site-live";
import { listOf, plural } from "@/lib/ui";

export const revalidate = 300;

/** The table's takeaway: the risk most assets fail. */
function takeaway(tallies: CategoryTally[], assets: number): string {
  const most = Math.max(...tallies.map((t) => t.count.red));
  if (most === 0) return "No asset has a red rating";
  const worst = tallies.filter((t) => t.count.red === most).map((t) => t.label);
  const names = listOf(worst.map((l, i) => (i === 0 ? l : l.toLowerCase())));
  return `${names} ${worst.length === 1 ? "is" : "are"} rated red for ${most === assets ? `all ${assets} assets` : `${most} of ${assets} assets`}`;
}

function inMonth(change: number | undefined): string {
  if (change === undefined) return "";
  const pct = formatPct(Math.abs(change), 1);
  return pct === "0%" ? ", unchanged in 30 days" : `, ${change > 0 ? "up" : "down"} ${pct} in 30 days`;
}

export default async function HomePage() {
  const [rows, alerts, byClass] = await Promise.all([assetRows(), getSiteAlerts(), valueHistoryByClass()]);
  const tallies = categoryTallies(rows);
  const tickers = new Map(rows.map((r) => [r.slug, r.ticker]));
  const unrated = CATEGORY_ORDER.filter((c) => !tallies.some((t) => t.category === c));
  const total = rows.reduce((s, r) => s + (r.aumUsd ?? 0), 0);
  const month = byClass && valueDaysAgo(sumByDay(byClass.map((s) => s.points)), 30);
  const change = month ? total / month - 1 : undefined;
  const platforms = valueBy(rows, (r) => r.platform);

  return (
    <>
      <PageTitle title="How risky are tokenized real-world assets?">
        We check {plural(rows.length, "tokenized fund and loan pool", "tokenized funds and loan pools")}
        {total > 0 && `, holding ${formatUsd(total)},`} against seven kinds of risk. Every fact links to its source.
      </PageTitle>

      <Section
        title={takeaway(tallies, rows.length)}
        intro="Each mark is one risk of one asset, rated on its own. Pick a mark to see what is behind it."
      >
        <RatingKey ratings={["green", "yellow", "red", "unverified"]} className="mb-6 lg:mb-7" />
        <RiskMatrix rows={rows} tallies={tallies} />
        {unrated.length > 0 && (
          <p className="mt-5 max-w-[68ch] text-small text-fg-muted">
            {listOf(unrated.map((c) => CATEGORY_LABELS[c]))} is the seventh risk. We don&apos;t rate it yet, because it
            needs a legal reviewer.{" "}
            {rows.some((r) => tallies.some((t) => r.categories[t.category].floor === "yellow")) && (
              <span className="max-lg:hidden">A question mark on yellow has a known weakness too. </span>
            )}
            Green doesn&apos;t mean safe: each rating covers one kind of risk.{" "}
            <Link href="/methodology" className="link">
              How we rate
            </Link>
          </p>
        )}
      </Section>

      <div className="mt-14 grid gap-x-12 gap-y-14 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <Section
          title={total > 0 ? `${formatUsd(total)} tracked${inMonth(change)}` : "Value tracked"}
          intro="What all the tokens we track are worth, by type of asset."
        >
          {byClass ? (
            <TimeSeries
              label="Value of all tracked assets by type"
              format="usd"
              mode="stacked"
              height={260}
              series={byClass.map((s) => ({ label: ASSET_CLASSES[s.assetClass].label, points: s.points }))}
            />
          ) : (
            <p className="text-table text-fg-muted">Value history isn&apos;t available right now.</p>
          )}
        </Section>

        <Section
          title="Latest changes"
          aside={
            <Link href="/alerts" className="link mt-0.5 text-table">
              All alerts
            </Link>
          }
          intro="Changes to the contracts, their owners and their filings."
        >
          {alerts === undefined ? (
            <p className="text-table text-fg-muted">Alerts aren&apos;t available right now.</p>
          ) : alerts.length === 0 ? (
            <p className="text-table text-fg-muted">No changes recorded yet.</p>
          ) : (
            <ul className="divide-y divide-line">
              {alerts.slice(0, 5).map((a) => (
                <li key={a.id} className="py-2.5 first:pt-0">
                  <AlertItem alert={a} ticker={tickers.get(a.asset)} brief />
                </li>
              ))}
            </ul>
          )}
        </Section>

        {total > 0 && (
          <Section title="Value rated red" intro="The share of all tracked value in assets with a red rating, by risk.">
            <BarList
              label="Share of value rated red, by risk"
              max={1}
              tone="red"
              items={[...tallies]
                .sort((a, b) => (b.redValueShare ?? 0) - (a.redValueShare ?? 0))
                .map((t) => ({
                  label: t.label,
                  value: t.redValueShare ?? 0,
                  display: formatPct(t.redValueShare ?? 0, 0),
                  tip:
                    t.redTickers.length > 0
                      ? `${plural(t.redTickers.length, "asset")} rated red for ${t.label.toLowerCase()}\n${listOf(t.redTickers)}`
                      : undefined,
                }))}
            />
          </Section>
        )}

        {total > 0 && (
          <Section title="Value by platform" intro="Who issued the tokens.">
            <BarList
              label="Value by platform"
              items={platforms.map((p) => ({
                label: p.label,
                value: p.value,
                display: formatUsd(p.value),
                tip: `${p.label}\n${listOf(p.tickers)}: ${formatPct(p.value / total, 0)} of tracked value`,
              }))}
            />
          </Section>
        )}
      </div>
    </>
  );
}
