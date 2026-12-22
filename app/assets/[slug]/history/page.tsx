import { notFound } from "next/navigation";
import { AlertItem } from "@/components/alerts/alert-list";
import { WeeklyChart } from "@/components/alerts/weekly-chart";
import { Section, Sections } from "@/components/ui/section";
import { alertsByWeek, weeksToShow } from "@/lib/alerts";
import { tabMetadata } from "@/lib/asset-meta";
import { CHAINS } from "@/lib/chains";
import { formatDate, formatNumber } from "@/lib/format";
import { getProfile } from "@/lib/profile";
import type { Alert } from "@/lib/schema/live";
import { repoFileUrl } from "@/lib/site";
import { plural } from "@/lib/ui";

export const generateMetadata = tabMetadata("History");

type Entry =
  | { id: string; at: string; alert: Alert }
  | { id: string; at: string; snapshot: { chain: string; block: number; url: string } };

export default async function HistoryPage({ params }: PageProps<"/assets/[slug]/history">) {
  const { slug } = await params;
  const profile = (await getProfile(slug)) ?? notFound();
  const { asset, alerts } = profile;
  const now = Date.now();

  const entries: Entry[] = [
    ...(alerts ?? []).map((alert) => ({ id: alert.id, at: alert.publishedAt, alert })),
    ...profile.snapshots.map((s) => ({
      id: `read-${s.discovered.chain}-${s.discovered.block}`,
      at: s.discovered.timestamp,
      snapshot: { chain: CHAINS[s.discovered.chain].name, block: s.discovered.block, url: repoFileUrl(s.path) },
    })),
  ].sort((a, b) => b.at.localeCompare(a.at));

  return (
    <>
      <header className="mb-8">
        <h2 className="text-title">History</h2>
        <p className="mt-1.5 max-w-[60ch] text-[18px] leading-[27px] text-fg-muted">
          What changed at {asset.ticker}, and when we last read its contracts.
        </p>
      </header>
      <Sections>
        <Section
          level={3}
          title={
            alerts === undefined
              ? "Alerts aren't available right now"
              : alerts.length === 0
                ? "No changes recorded yet"
                : `${plural(alerts.length, "change")} recorded`
          }
          intro={
            alerts && alerts.length > 0 ? "Each block is one change. Pick a week to see what happened." : undefined
          }
        >
          {alerts && alerts.length > 0 && (
            <WeeklyChart
              label={`Changes at ${asset.ticker} by week`}
              weeks={alertsByWeek(alerts, weeksToShow(alerts, now), now)}
            />
          )}
        </Section>
        <Section level={3} title="Newest first">
          <ul className="divide-y divide-line border-y border-line">
            {entries.map((e) => (
              <li key={e.id} className="py-4">
                {"alert" in e ? (
                  <AlertItem alert={e.alert} />
                ) : (
                  <div className="flex items-start gap-3">
                    <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden className="mt-[5px] shrink-0">
                      <path
                        d="M3 8.5 6.5 12 13 4.5"
                        fill="none"
                        stroke="var(--blue)"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <div>
                      <h3 className="font-bold">We read its contracts on {e.snapshot.chain}</h3>
                      <p className="text-table text-fg-muted">
                        The control rating uses this reading. Anything that changes after it raises an alert.
                      </p>
                      <p className="mt-0.5 flex flex-wrap gap-x-3 text-small text-fg-muted">
                        <span>{formatDate(e.at)}</span>
                        <span>Block {formatNumber(e.snapshot.block)}</span>
                        <a href={e.snapshot.url} target="_blank" rel="noreferrer" className="link">
                          Raw data on GitHub
                        </a>
                      </p>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </Section>
      </Sections>
    </>
  );
}
