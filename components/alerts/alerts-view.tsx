"use client";

import { useSearchParams } from "next/navigation";
import posthog from "posthog-js";
import { useState } from "react";
import { Section } from "@/components/ui/section";
import { Select } from "@/components/ui/select";
import { alertsByWeek, KIND_LABELS, SEVERITIES, SEVERITY_LABELS, weeksToShow } from "@/lib/alerts";
import { CHAINS } from "@/lib/chains";
import type { Alert } from "@/lib/schema/live";
import { setParams } from "@/lib/set-params";
import { listOf, plural } from "@/lib/ui";
import { AlertItem } from "./alert-list";
import { AssetBars } from "./asset-bars";
import { WeeklyChart } from "./weekly-chart";

const PAGE = 20;
const FILTERS = ["asset", "kind", "severity", "chain"] as const;
type Filter = (typeof FILTERS)[number];
type Filters = Partial<Record<Filter, string>>;

const monthOf = (iso: string) =>
  new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(iso));

/** Alerts by `key`, in the order the keys first appear. */
function groupBy(alerts: Alert[], key: (a: Alert) => string): [string, Alert[]][] {
  const groups = new Map<string, Alert[]>();
  for (const a of alerts) groups.set(key(a), [...(groups.get(key(a)) ?? []), a]);
  return [...groups];
}

interface Props {
  alerts: Alert[];
  /** Ticker per asset slug. */
  tickers: Record<string, string>;
  /** When the page was made. The weeks are counted from it, so the server and the browser draw the same ones. */
  now: number;
}

/** Filters live in the address, so a filtered list can be shared. Needs <Suspense>. */
export function AlertsFromUrl(props: Props) {
  const params = useSearchParams();
  const filters: Filters = {};
  for (const f of FILTERS) {
    const value = params.get(f);
    // A value no alert has would show an empty list with no way to see why.
    if (value && props.alerts.some((a) => a[f] === value)) filters[f] = value;
  }
  return <AlertsView {...props} filters={filters} />;
}

export function AlertsView({ alerts, tickers, now, filters = {} }: Props & { filters?: Filters }) {
  const active = FILTERS.filter((f) => filters[f]);
  const shown = alerts.filter((a) => active.every((f) => a[f] === filters[f]));

  // Changing a filter starts the list from the top again.
  const key = active.map((f) => `${f}=${filters[f]}`).join("&");
  const [read, setRead] = useState({ key, pages: 1 });
  const pages = read.key === key ? read.pages : 1;
  const listed = shown.slice(0, pages * PAGE);

  const ticker = (slug: string) => tickers[slug] ?? slug.toUpperCase();
  const options = <T extends string>(filter: Filter, any: string, name: (value: T) => string) => {
    const values = [...new Set(alerts.flatMap((a) => (a[filter] ? [a[filter] as T] : [])))];
    return [
      { value: "", label: any },
      ...values.map((value) => ({ value, label: name(value) })).sort((a, b) => a.label.localeCompare(b.label)),
    ];
  };
  const pick = (filter: Filter) => (value: string) => {
    setParams({ [filter]: value || null });
    posthog.capture("alerts_filter_changed", { filter_type: filter, ...(value ? {} : { action: "cleared" }) });
  };
  const clear = () => {
    setParams(Object.fromEntries(FILTERS.map((f) => [f, null])));
    posthog.capture("alerts_filter_changed", { filter_type: "all", action: "cleared" });
  };

  const weeks = weeksToShow(alerts, now);
  const critical = shown.filter((a) => a.severity === "critical");
  const perAsset = groupBy(shown, (a) => a.asset)
    .map(([slug, list]) => ({
      slug,
      ticker: ticker(slug),
      total: list.length,
      count: Object.fromEntries(SEVERITIES.map((s) => [s, list.filter((a) => a.severity === s).length])) as Record<
        Alert["severity"],
        number
      >,
    }))
    .sort((a, b) => b.count.critical - a.count.critical || b.total - a.total || a.ticker.localeCompare(b.ticker));
  const hit = [...new Set(critical.map((a) => ticker(a.asset)))].sort((a, b) => a.localeCompare(b));
  const months = groupBy(listed, (a) => monthOf(a.publishedAt));

  return (
    <>
      <div className="mb-9 grid grid-cols-2 items-end gap-x-4 gap-y-3 md:flex md:flex-wrap">
        <Select
          label="Asset"
          className="md:w-44"
          value={filters.asset ?? ""}
          options={options("asset", "All assets", ticker)}
          onChange={pick("asset")}
        />
        <Select
          label="What changed"
          className="md:w-44"
          value={filters.kind ?? ""}
          options={options<Alert["kind"]>("kind", "Anything", (k) => KIND_LABELS[k])}
          onChange={pick("kind")}
        />
        <Select
          label="How serious"
          className="md:w-36"
          value={filters.severity ?? ""}
          options={[
            { value: "", label: "Any level" },
            ...SEVERITIES.filter((s) => alerts.some((a) => a.severity === s)).map((s) => ({
              value: s as string,
              label: SEVERITY_LABELS[s],
            })),
          ]}
          onChange={pick("severity")}
        />
        <Select
          label="Chain"
          className="md:w-36"
          value={filters.chain ?? ""}
          options={options<NonNullable<Alert["chain"]>>("chain", "Any chain", (c) => CHAINS[c].name)}
          onChange={pick("chain")}
        />
        <p aria-live="polite" className="flex min-h-10 items-center text-table text-fg-muted">
          {shown.length === alerts.length
            ? plural(alerts.length, "change")
            : `${shown.length} of ${plural(alerts.length, "change")}`}
        </p>
        {active.length > 0 && (
          <button type="button" onClick={clear} className="link min-h-10 w-fit text-table">
            Clear the filters
          </button>
        )}
      </div>

      {shown.length === 0 ? (
        <div className="border-y border-line py-12 text-center">
          <p className="font-bold">No change matches all of these filters.</p>
          <button type="button" onClick={clear} className="link mt-1 min-h-11">
            Clear the filters
          </button>
        </div>
      ) : (
        <>
          <div className="grid gap-x-12 gap-y-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
            <Section
              title={
                filters.severity
                  ? plural(shown.length, `${filters.severity} change`)
                  : `${plural(shown.length, "change")}${critical.length > 0 ? `, ${critical.length} of them critical` : ""}`
              }
              intro="By week. Each block is one change."
            >
              <WeeklyChart label="Changes by week" weeks={alertsByWeek(shown, weeks, now)} explain />
            </Section>
            <Section
              title={
                hit.length === 0
                  ? "Changes by asset"
                  : `Critical changes at ${hit.length > 4 ? plural(hit.length, "asset") : listOf(hit)}`
              }
              intro="By asset. Pick one for its history."
            >
              <AssetBars items={perAsset} />
            </Section>
          </div>

          <div className="mt-14 border-t-2 border-fg">
            {months.map(([month, list]) => (
              <section
                key={month}
                className="grid grid-cols-[minmax(0,1fr)] gap-x-12 border-b border-line-strong pt-4 last:border-line lg:grid-cols-[11rem_minmax(0,1fr)] lg:pt-0"
              >
                <h2 className="self-start text-h2 lg:sticky lg:top-(--topbar-h) lg:py-4">{month}</h2>
                <ul className="divide-y divide-line">
                  {list.map((a) => (
                    <li key={a.id} className="py-4">
                      <AlertItem alert={a} ticker={ticker(a.asset)} />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
          {listed.length < shown.length && (
            <button
              type="button"
              onClick={() => {
                setRead({ key, pages: pages + 1 });
                posthog.capture("alerts_page_changed", { page: pages + 1 });
              }}
              className="mt-6 h-11 rounded-control border border-line-strong px-5 text-table hover:border-fg-subtle"
            >
              Show {Math.min(PAGE, shown.length - listed.length)} older changes
            </button>
          )}
        </>
      )}
    </>
  );
}
