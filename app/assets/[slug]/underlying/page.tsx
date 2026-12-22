import { notFound } from "next/navigation";
import { BarList } from "@/components/charts/bar-list";
import { Gauge } from "@/components/charts/gauge";
import { disclosed, Facts, NotPublic, type Fact } from "@/components/data/facts";
import { SourceLink } from "@/components/data/source-link";
import { Findings, RiskHeader } from "@/components/risk/findings";
import { Pair, Section, Sections } from "@/components/ui/section";
import { tabMetadata } from "@/lib/asset-meta";
import { formatDate, secondsBetween } from "@/lib/format";
import {
  GOVERNMENT_MIN_PCT,
  GOVERNMENT_TYPES,
  governmentPct,
  HOLDING_LABELS,
  LOSS_LOOKBACK_YEARS,
  MAX_OBLIGOR_PCT,
  MIN_HISTORY_MONTHS,
  MIN_OBLIGORS,
  SHORT_DATED_DAYS,
} from "@/lib/framework/underlying";
import { getProfile } from "@/lib/profile";
import { plural } from "@/lib/ui";

export const generateMetadata = tabMetadata("Underlying asset");

const QUALITY_LABELS = {
  "investment-grade": "Investment grade",
  "high-yield": "High yield",
  unrated: "Unrated",
} as const;

const round = (n: number) => Math.round(n * 10) / 10;

/** "2 years 3 months", from a start date to the day the page was made. */
function sinceWord(months: number): string {
  const years = Math.floor(months / 12);
  const rest = months % 12;
  if (years === 0) return plural(rest, "month");
  return rest === 0 ? plural(years, "year") : `${plural(years, "year")}, ${plural(rest, "month")}`;
}

export default async function UnderlyingPage({ params }: PageProps<"/assets/[slug]/underlying">) {
  const { slug } = await params;
  const profile = (await getProfile(slug)) ?? notFound();
  const { asset, rating } = profile;
  const u = asset.underlying;
  const { holdings, trackRecord } = u;
  const items = holdings.status === "public" ? holdings.value.items : [];
  const gov = governmentPct(items);
  // Government funds are rated on what they hold and how short-dated it is; the credit limits don't apply.
  const isGovernment = holdings.status === "public" && gov >= GOVERNMENT_MIN_PCT;
  const months = Math.floor(secondsBetween(trackRecord.value.since, new Date().toISOString()) / (86400 * 30.44));

  const facts: Fact[] = [];
  if (u.wamDays.status !== "public" || !isGovernment)
    facts.push(disclosed("Average maturity", u.wamDays, (v) => plural(v, "day")));
  if (u.creditQuality) facts.push(disclosed("Credit quality", u.creditQuality, (v) => QUALITY_LABELS[v]));
  if (u.securedPct && u.securedPct.status !== "public") facts.push(disclosed("Senior and secured", u.securedPct));
  if (u.largestObligorPct && u.largestObligorPct.status !== "public")
    facts.push(disclosed("Largest borrower", u.largestObligorPct));
  if (u.obligors && u.obligors.status !== "public") facts.push(disclosed("Number of borrowers", u.obligors));

  return (
    <>
      <RiskHeader result={rating.categories.underlying} />
      <Sections>
        <Findings result={rating.categories.underlying} />

        <Section
          level={3}
          title={
            holdings.status !== "public"
              ? "What backs the token isn't public"
              : isGovernment
                ? `${round(gov)}% government debt or cash`
                : `${round(100 - gov)}% private credit or other risk assets`
          }
          intro={
            holdings.status !== "public" ? undefined : (
              <>
                {holdings.value.basis === "mandate"
                  ? "What the fund is allowed to hold. It doesn't publish a dated holdings report. "
                  : `What the fund held on ${formatDate(holdings.value.asOf)}. `}
                <SourceLink source={holdings.source} />
              </>
            )
          }
        >
          {holdings.status === "public" ? (
            <BarList
              label={`What backs ${asset.ticker}, by share`}
              max={100}
              items={[...items]
                .sort((a, b) => b.pct - a.pct)
                .map((h, i) => {
                  const type = HOLDING_LABELS[h.type];
                  return {
                    key: `${h.type}-${i}`,
                    label: h.label ?? type,
                    sub: h.label && h.label.toLowerCase() !== type.toLowerCase() ? type : undefined,
                    value: h.pct,
                    display: `${h.pct}%`,
                    tip: `${h.label ?? type}\n${GOVERNMENT_TYPES.includes(h.type) ? "Counts as government debt or cash" : "Counts as private credit or another risk asset"}`,
                  };
                })}
            />
          ) : (
            <NotPublic
              searchedAt={holdings.status === "not_public" ? holdings.searchedAt : undefined}
              note={holdings.note}
            />
          )}
        </Section>

        <Pair>
          <Section level={3} title="Against our limits" intro="The marker is this fund. The colors are our rule.">
            <div className="-mt-4">
              {holdings.status === "public" && (
                <Gauge
                  label="Government debt and cash"
                  display={`${round(gov)}%`}
                  value={gov}
                  zones={[
                    { to: GOVERNMENT_MIN_PCT, color: "yellow" },
                    { to: 100, color: "green" },
                  ]}
                  limits={[
                    { at: 0, text: "0%" },
                    { at: GOVERNMENT_MIN_PCT, text: `${GOVERNMENT_MIN_PCT}%` },
                  ]}
                  rule={`Below ${GOVERNMENT_MIN_PCT}%, losses depend on borrowers paying back.`}
                />
              )}
              {isGovernment && u.wamDays.status === "public" && (
                <Gauge
                  label="Average time until the debt matures"
                  display={plural(u.wamDays.value, "day")}
                  value={u.wamDays.value}
                  zones={[
                    { to: SHORT_DATED_DAYS, color: "green" },
                    { to: SHORT_DATED_DAYS * 2, color: "yellow" },
                  ]}
                  limits={[
                    { at: 0, text: "0" },
                    { at: SHORT_DATED_DAYS, text: `${SHORT_DATED_DAYS} days` },
                  ]}
                  rule="Longer debt loses more value when interest rates rise."
                  source={<SourceLink source={u.wamDays.source} />}
                />
              )}
              {u.largestObligorPct?.status === "public" && (
                <Gauge
                  label="Largest borrower"
                  display={`${round(u.largestObligorPct.value)}% of the pool`}
                  value={u.largestObligorPct.value}
                  zones={[
                    { to: MAX_OBLIGOR_PCT, color: "green" },
                    { to: 100, color: "red" },
                  ]}
                  limits={[
                    { at: 0, text: "0%" },
                    { at: MAX_OBLIGOR_PCT, text: `${MAX_OBLIGOR_PCT}%` },
                    { at: 100, text: "100%" },
                  ]}
                  rule={`Red above ${MAX_OBLIGOR_PCT}%: one default would be a large loss.`}
                  source={<SourceLink source={u.largestObligorPct.source} />}
                />
              )}
              {u.obligors?.status === "public" && (
                <Gauge
                  label="Number of borrowers"
                  display={plural(u.obligors.value, "borrower")}
                  value={u.obligors.value}
                  zones={[
                    { to: MIN_OBLIGORS - 0.5, color: "red" },
                    { to: MIN_OBLIGORS * 5, color: "green" },
                  ]}
                  limits={[
                    { at: 0, text: "0" },
                    { at: MIN_OBLIGORS, text: String(MIN_OBLIGORS) },
                    { at: MIN_OBLIGORS * 5, text: `${MIN_OBLIGORS * 5} or more` },
                  ]}
                  rule={`Red below ${MIN_OBLIGORS}: too few to spread the risk.`}
                  source={<SourceLink source={u.obligors.source} />}
                />
              )}
              {u.securedPct?.status === "public" && (
                <Gauge
                  label="Loans that are senior and secured"
                  display={`${round(u.securedPct.value)}%`}
                  value={u.securedPct.value}
                  zones={[
                    { to: 50, color: "red" },
                    { to: 100, color: "green" },
                  ]}
                  limits={[
                    { at: 0, text: "0%" },
                    { at: 50, text: "50%" },
                    { at: 100, text: "100%" },
                  ]}
                  rule="Red below 50%, unless the loans are investment grade."
                  source={<SourceLink source={u.securedPct.source} />}
                />
              )}
              <Gauge
                label="Time in operation"
                display={sinceWord(months)}
                value={months}
                zones={[
                  { to: MIN_HISTORY_MONTHS, color: "red" },
                  { to: MIN_HISTORY_MONTHS * 5, color: "green" },
                ]}
                limits={[
                  { at: 0, text: "0" },
                  { at: MIN_HISTORY_MONTHS, text: "1 year" },
                  { at: MIN_HISTORY_MONTHS * 5, text: "5 years or more" },
                ]}
                rule={
                  isGovernment
                    ? "For information: government funds aren't rated on this."
                    : "Red below 1 year: too short to have been tested."
                }
                source={<SourceLink source={trackRecord.source} />}
              />
            </div>
          </Section>

          <div className="grid content-start gap-y-12">
            <Section
              level={3}
              title={
                trackRecord.value.losses.length === 0
                  ? "No losses found"
                  : `${plural(trackRecord.value.losses.length, "loss", "losses")} passed to holders`
              }
              intro={
                <>
                  Since {formatDate(trackRecord.value.since)}. A loss in the last {LOSS_LOOKBACK_YEARS} years makes a
                  credit fund red. <SourceLink source={trackRecord.source} />
                </>
              }
            >
              {trackRecord.value.losses.length > 0 && (
                <ul className="border-t border-line text-table">
                  {trackRecord.value.losses.map((l) => (
                    <li key={`${l.date}-${l.what}`} className="flex gap-4 border-b border-line py-2.5">
                      <span className="w-24 shrink-0 text-fg-muted">{formatDate(l.date)}</span>
                      <span className="min-w-0 flex-1">
                        {l.what}
                        {l.lossPct !== undefined && ` Holders lost ${l.lossPct}%.`}
                      </span>
                      <SourceLink source={l.source} />
                    </li>
                  ))}
                </ul>
              )}
            </Section>
            {facts.length > 0 && (
              <Section level={3} title="About the loans">
                <Facts items={facts} />
              </Section>
            )}
          </div>
        </Pair>
      </Sections>
    </>
  );
}
