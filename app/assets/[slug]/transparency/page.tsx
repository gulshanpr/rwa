import { notFound } from "next/navigation";
import { Ladder } from "@/components/charts/ladder";
import { Address } from "@/components/data/address";
import { disclosed, Facts } from "@/components/data/facts";
import { SourceLink } from "@/components/data/source-link";
import { Findings, RiskHeader } from "@/components/risk/findings";
import { Mark } from "@/components/risk/mark";
import { Section, Sections } from "@/components/ui/section";
import { RowTh, Table, Td, Th, Tr } from "@/components/ui/table";
import { tabMetadata } from "@/lib/asset-meta";
import { bestReport, FRESHNESS_TARGET, PROFILE_LABELS, reportTests } from "@/lib/framework/transparency";
import { getProfile, nameOf } from "@/lib/profile";
import type { Frequency, Report } from "@/lib/schema/asset";
import { plural } from "@/lib/ui";

export const generateMetadata = tabMetadata("Transparency");

const SOURCE_LABELS: Record<Report["dataSource"], string> = {
  issuer: "The issuer",
  "fund-administrator": "Administrator",
  custodian: "Custodian",
  independent: "Independent firm",
};
const DETAIL_LABELS: Record<Report["granularity"], string> = {
  nav: "One total",
  "asset-class": "By asset type",
  position: "Every position",
};
const CHECK_LABELS: Record<Report["verifiability"], string> = {
  "self-reported": "Issuer's word",
  attestation: "Third-party check",
  audit: "Audit",
  cryptographic: "Cryptographic proof",
};
const FREQUENCY_LABELS: Record<Frequency, string> = {
  unstated: "Not stated",
  annual: "Yearly",
  quarterly: "Quarterly",
  monthly: "Monthly",
  weekly: "Weekly",
  daily: "Daily",
  realtime: "Live",
};

const at = <K extends string>(labels: Record<K, string>, key: K) => (Object.keys(labels) as K[]).indexOf(key);

/** Whether a report passes one test, as a mark in front of its value. */
function Tested({ ok, bad = "yellow", children }: { ok: boolean; bad?: "yellow" | "red"; children: React.ReactNode }) {
  return (
    <span className="flex items-start gap-1.5">
      <Mark rating={ok ? "green" : bad} size={14} className="mt-1" />
      <span>
        <span className="sr-only">{ok ? "Good enough: " : "Not good enough: "}</span>
        {children}
      </span>
    </span>
  );
}

export default async function TransparencyPage({ params }: PageProps<"/assets/[slug]/transparency">) {
  const { slug } = await params;
  const profile = (await getProfile(slug)) ?? notFound();
  const { asset, rating } = profile;
  const t = asset.transparency;
  const cls = asset.freshnessClass.value;
  const best = bestReport(asset);
  const tests = best && reportTests(best, cls);

  return (
    <>
      <RiskHeader result={rating.categories.transparency} />
      <Sections>
        <Findings result={rating.categories.transparency} />

        {best && tests && (
          <Section
            level={3}
            title="How good is the best report?"
            intro={
              <>
                We rate one report, the best public one: <strong className="text-fg">{best.name}</strong>, by{" "}
                {nameOf(profile, best.provider)}. <SourceLink source={best.source} />
              </>
            }
          >
            <div className="-mt-4 grid gap-x-12 md:grid-cols-2">
              <Ladder
                question="Who supplies the numbers?"
                steps={["The issuer", "Someone else"]}
                reached={tests.independent ? 1 : 0}
                needed={1}
                color={tests.independent ? "green" : "yellow"}
                note={tests.independent ? `Here: ${SOURCE_LABELS[best.dataSource].toLowerCase()}.` : undefined}
              />
              <Ladder
                question="Can it be checked?"
                steps={Object.values(CHECK_LABELS)}
                reached={at(CHECK_LABELS, best.verifiability)}
                needed={1}
                color={tests.verified ? "green" : "red"}
              />
              <Ladder
                question="How detailed is it?"
                steps={Object.values(DETAIL_LABELS)}
                reached={at(DETAIL_LABELS, best.granularity)}
                needed={2}
                color={tests.position ? "green" : "yellow"}
              />
              <Ladder
                question="How often is it updated?"
                steps={Object.values(FREQUENCY_LABELS)}
                reached={at(FREQUENCY_LABELS, best.frequency)}
                needed={at(FREQUENCY_LABELS, FRESHNESS_TARGET[cls])}
                color={tests.fresh ? "green" : "yellow"}
                note={`For ${PROFILE_LABELS[cls]}, ${FREQUENCY_LABELS[FRESHNESS_TARGET[cls]].toLowerCase()} is enough.`}
              />
            </div>
          </Section>
        )}

        <Section
          level={3}
          title={t.reports.length === 0 ? "No public reports found" : `${plural(t.reports.length, "public report")}`}
        >
          {t.reports.length > 0 && (
            <Table label={`Public reports on ${asset.ticker}`}>
              <thead>
                <tr>
                  <Th>Report</Th>
                  <Th>Numbers from</Th>
                  <Th>Detail</Th>
                  <Th>Updated</Th>
                  <Th>Checked by</Th>
                  <Th>Onchain</Th>
                </tr>
              </thead>
              <tbody>
                {t.reports.map((r) => {
                  const ok = reportTests(r, cls);
                  return (
                    <Tr key={r.name}>
                      <RowTh className="md:min-w-40">
                        <span className="font-bold">{r.name}</span> <SourceLink source={r.source} />
                        <span className="block text-small text-fg-muted">
                          {nameOf(profile, r.provider)}
                          {r === best && t.reports.length > 1 && ". The one we rate"}
                        </span>
                      </RowTh>
                      <Td label="Numbers from">
                        <Tested ok={ok.independent}>{SOURCE_LABELS[r.dataSource]}</Tested>
                      </Td>
                      <Td label="Detail">
                        <Tested ok={ok.position}>{DETAIL_LABELS[r.granularity]}</Tested>
                      </Td>
                      <Td label="Updated">
                        <Tested ok={ok.fresh}>{FREQUENCY_LABELS[r.frequency]}</Tested>
                      </Td>
                      <Td label="Checked by">
                        <Tested ok={ok.verified} bad="red">
                          {CHECK_LABELS[r.verifiability]}
                        </Tested>
                      </Td>
                      <Td label="Onchain">
                        {r.feed ? <Address address={r.feed.address} chain={r.feed.chain} /> : r.onchain ? "Yes" : "No"}
                      </Td>
                    </Tr>
                  );
                })}
              </tbody>
            </Table>
          )}
          <p className="mt-3 max-w-[68ch] text-small text-fg-muted">
            Data published onchain helps software, but it doesn&apos;t change this rating: a person can check a public
            file just as well. The four questions are adapted from Chronicle Labs, &quot;The Transparency Gap in Onchain
            Finance&quot; (Oct 2026).
          </p>
        </Section>

        {(cls === "private-credit" || t.eventReporting.status === "public") && (
          <Section
            level={3}
            title="When a loan goes bad"
            intro="Private credit has to report defaults as they happen, not in the next periodic report."
          >
            <Facts
              items={[
                disclosed("Reported as it happens", t.eventReporting, (v) =>
                  v ? "Yes" : "No, only in the next report",
                ),
              ]}
            />
          </Section>
        )}

        {t.constraints.length > 0 && (
          <Section level={3} title="Kept private for a reason" intro="This never counts against an asset.">
            <Facts
              items={t.constraints.map((c) => ({
                label: c.what,
                value: (
                  <>
                    {c.reason}. <span className="text-fg-muted">Shared with {c.sharedWith}.</span>
                  </>
                ),
                source: c.source,
              }))}
            />
          </Section>
        )}
      </Sections>
    </>
  );
}
