"use client";

import { ArrowDown, ArrowUp, ChevronDown, ChevronsUpDown } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import posthog from "posthog-js";
import { useState } from "react";
import { AssetLogo } from "@/components/asset/asset-logo";
import { Sparkline } from "@/components/charts/sparkline";
import { Segmented } from "@/components/ui/segmented";
import { Select } from "@/components/ui/select";
import { CHAINS } from "@/lib/chains";
import {
  applyView,
  CHECKS,
  firstDir,
  METRICS,
  RATING_FILTERS,
  readView,
  type CheckId,
  type Metric,
  type View,
} from "@/lib/compare";
import { CATEGORY_LABELS, CATEGORY_ORDER } from "@/lib/framework/types";
import { ASSET_CLASSES } from "@/lib/labels";
import type { AssetRow } from "@/lib/rows";
import { sectionHref } from "@/lib/sections";
import type { AssetClass, Chain } from "@/lib/schema/asset";
import { setParams } from "@/lib/set-params";
import { cn, plural } from "@/lib/ui";

/** The comparison as the address asks for it, so a filtered or sorted view can be shared. Needs <Suspense>. */
export function CompareFromUrl({ rows }: { rows: AssetRow[] }) {
  return <Compare rows={rows} view={readView(useSearchParams())} />;
}

const filterChanged = (filter_type: string, filter_value: string, more?: { enabled: boolean }) =>
  posthog.capture("screener_filter_changed", { filter_type, filter_value, ...more });

function sortBy(view: View, sort: View["sort"]) {
  const dir = view.sort === sort ? (view.dir === "asc" ? "desc" : "asc") : firstDir(sort);
  setParams({ sort: sort === "value" ? null : sort, dir: dir === firstDir(sort) ? null : dir });
  posthog.capture("screener_sort_changed", { sort_column: sort });
}

export function Compare({ rows, view }: { rows: AssetRow[]; view: View }) {
  // A number nobody has is not worth a column.
  const metrics = METRICS.filter((m) => rows.some((r) => m.value(r) !== null));
  const shown = applyView(rows, view);
  const sorted = metrics.find((m) => m.id === view.sort);

  return (
    <>
      <Filters rows={rows} view={view} shown={shown.length} />
      {shown.length === 0 ? (
        <div className="border-y border-line py-12 text-center">
          <p className="font-bold">No asset matches all of these filters.</p>
          <button type="button" onClick={clearFilters} className="link mt-1 min-h-11">
            Clear the filters
          </button>
        </div>
      ) : (
        <>
          <WideTable rows={shown} all={rows} metrics={metrics} view={view} />
          <Ranked rows={shown} all={rows} metrics={metrics} metric={sorted ?? metrics[0]} view={view} />
        </>
      )}
      <Meanings metrics={metrics} />
    </>
  );
}

function clearFilters() {
  setParams({ class: null, chain: null, rating: null, risk: null, show: null });
  posthog.capture("screener_filters_cleared");
}

function Filters({ rows, view, shown }: { rows: AssetRow[]; view: View; shown: number }) {
  const more = (view.chain === "all" ? 0 : 1) + (view.rating === "any" ? 0 : 1) + view.checks.length;
  const [open, setOpen] = useState(more > 0);
  const chains = [...new Set(rows.flatMap((r) => r.chains))];
  // Only offer what would leave some assets in and some out.
  const checks = CHECKS.filter(
    (c) => view.checks.includes(c.id) || (rows.some((r) => c.test(r)) && rows.some((r) => !c.test(r))),
  );
  const toggle = (id: CheckId) => {
    const enabled = !view.checks.includes(id);
    const next = enabled ? [...view.checks, id] : view.checks.filter((c) => c !== id);
    setParams({ show: next.length > 0 ? next.join(",") : null });
    filterChanged("quick_filter", id, { enabled });
  };

  return (
    <div className="mb-6">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <Segmented
          label="Type of asset"
          value={view.assetClass}
          onChange={(value: AssetClass | "all") => {
            setParams({ class: value === "all" ? null : ASSET_CLASSES[value].path });
            filterChanged("asset_class", value);
          }}
          options={[
            { value: "all", label: "All" },
            ...(Object.keys(ASSET_CLASSES) as AssetClass[]).map((c) => ({ value: c, label: ASSET_CLASSES[c].short })),
          ]}
        />
        <button
          type="button"
          aria-expanded={open}
          aria-controls="compare-filters"
          onClick={() => setOpen(!open)}
          className="inline-flex h-10 items-center gap-1.5 rounded-control border border-line-strong px-3 text-table hover:border-fg-subtle"
        >
          More filters
          {more > 0 && <span className="nums">({more} on)</span>}
          <ChevronDown className={cn("size-4 text-fg-muted transition-transform", open && "rotate-180")} aria-hidden />
        </button>
        <p aria-live="polite" className="text-table text-fg-muted">
          {shown === rows.length ? plural(rows.length, "asset") : `${shown} of ${plural(rows.length, "asset")}`}
        </p>
        {(more > 0 || view.assetClass !== "all") && (
          <button type="button" onClick={clearFilters} className="link min-h-10 text-table">
            Clear the filters
          </button>
        )}
      </div>

      <div id="compare-filters" hidden={!open} className="mt-4 bg-wash px-4 pt-3 pb-4">
        <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
          <Select
            label="Chain"
            value={view.chain}
            className="w-full sm:w-44"
            options={[
              { value: "all" as Chain | "all", label: "Any chain" },
              ...chains.map((c) => ({ value: c, label: CHAINS[c].name })),
            ]}
            onChange={(value) => {
              setParams({ chain: value === "all" ? null : value });
              filterChanged("chain", value);
            }}
          />
          <Select
            label="Rating"
            value={view.rating}
            className="w-full sm:w-44"
            options={RATING_FILTERS}
            onChange={(value) => {
              setParams({ rating: value === "any" ? null : value });
              filterChanged("rating", value);
            }}
          />
          {view.rating !== "any" && (
            <Select
              label="For which risk"
              value={view.risk}
              className="w-full sm:w-44"
              options={CATEGORY_ORDER.filter((c) => rows.some((r) => r.categories[c].rating !== "not-assessed")).map(
                (c) => ({ value: c, label: CATEGORY_LABELS[c] }),
              )}
              onChange={(value) => {
                setParams({ risk: value });
                filterChanged("risk_category", value);
              }}
            />
          )}
          {checks.length > 0 && (
            <fieldset className="flex min-h-10 flex-wrap items-center gap-x-5">
              <legend className="sr-only">Only show assets where</legend>
              {checks.map((c) => (
                <label key={c.id} className="flex min-h-10 cursor-pointer items-center gap-2 text-table">
                  <input
                    type="checkbox"
                    checked={view.checks.includes(c.id)}
                    onChange={() => toggle(c.id)}
                    className="size-4 accent-(--blue)"
                  />
                  {c.label}
                </label>
              ))}
            </fieldset>
          )}
        </div>
      </div>
    </div>
  );
}

/** A length to compare by. Shares are drawn inside the whole they are part of. */
function Bar({ metric, row, all, className }: { metric: Metric; row: AssetRow; all: AssetRow[]; className?: string }) {
  const value = metric.value(row);
  const full = metric.draw === "share" ? 100 : Math.max(...all.map((r) => metric.value(r) ?? 0));
  if (metric.draw === "text" || metric.draw === "line" || value === null) return null;
  return (
    <span
      aria-hidden
      className={cn("block overflow-hidden rounded-r-[3px]", metric.draw === "share" && "bg-wash-strong", className)}
    >
      <span
        className="block h-full rounded-r-[3px] bg-series-1"
        style={{ width: value > 0 && full > 0 ? `max(2px, ${(value / full) * 100}%)` : 0 }}
      />
    </span>
  );
}

/** A column heading that sorts. The arrow stays on the line of the last word. */
function SortButton({
  id,
  label,
  view,
  tip,
}: {
  id: View["sort"];
  label: string;
  view: View;
  /** What the column measures, on hover and focus. */
  tip?: string;
}) {
  const on = view.sort === id;
  const Icon = !on ? ChevronsUpDown : view.dir === "asc" ? ArrowUp : ArrowDown;
  const words = label.split(" ");
  const last = words.pop();
  return (
    <button
      type="button"
      onClick={() => sortBy(view, id)}
      data-tip={tip}
      className={cn("text-left text-small leading-[18px] hover:underline", on && "font-bold")}
    >
      {words.join(" ")}{" "}
      <span className="whitespace-nowrap">
        {last}
        <Icon className={cn("ml-1 inline size-3.5 align-[-2px]", !on && "text-fg-subtle")} aria-hidden />
      </span>
    </button>
  );
}

/** All the numbers of all the assets. A heading sorts by its column; a number opens what is behind it. */
function WideTable({ rows, all, metrics, view }: { rows: AssetRow[]; all: AssetRow[]; metrics: Metric[]; view: View }) {
  const ariaSort = (id: View["sort"]) =>
    view.sort === id ? (view.dir === "asc" ? "ascending" : "descending") : undefined;
  // The two that matter least on their own wait for a wider screen.
  const wide = (m: Metric) => (m.id === "trend" || m.id === "stage") && "max-xl:hidden";

  return (
    <table aria-label="Numbers of every asset" className="hidden w-full table-fixed border-collapse lg:table">
      <thead>
        <tr className="align-bottom">
          <th scope="col" aria-sort={ariaSort("asset")} className="w-44 pr-3 pb-2.5 text-left font-normal xl:w-48">
            <SortButton id="asset" label="Asset" view={view} />
          </th>
          {metrics.map((m) => (
            <th
              key={m.id}
              scope="col"
              aria-sort={ariaSort(m.id)}
              className={cn("px-2.5 pb-2.5 text-left font-normal", m.id === "stage" && "xl:w-20", wide(m))}
            >
              <SortButton id={m.id} label={m.label} view={view} tip={`${m.menu}\n${m.help}`} />
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.slug} className="border-t border-line last:border-b">
            <th scope="row" className="pr-3 text-left font-normal">
              <Link href={`/assets/${r.slug}`} className="flex h-15 items-center gap-3">
                <AssetLogo slug={r.slug} ticker={r.ticker} size={32} />
                <span className="min-w-0">
                  <span className="quiet-link block truncate leading-[22px] font-bold">{r.ticker}</span>
                  <span className="block truncate text-caption text-fg-muted">{ASSET_CLASSES[r.assetClass].short}</span>
                </span>
              </Link>
            </th>
            {metrics.map((m) => {
              const known = (m.order ?? m.value)(r) !== null && m.text(r) !== "None";
              return (
                <td key={m.id} className={cn("h-px p-0", view.sort === m.id && "bg-wash", wide(m))}>
                  <Link
                    href={sectionHref(r.slug, m.segment) + (m.id === "stage" ? "#stage" : "")}
                    prefetch={false}
                    aria-label={`${r.ticker}, ${m.menu}: ${m.text(r)}`}
                    className="block h-full px-2.5 pt-2.5 outline-offset-[-2px] hover:shadow-[inset_0_0_0_2px_var(--ink)]"
                  >
                    <span className="flex items-center gap-1.5">
                      <span className={cn("nums text-table leading-5", !known && "text-fg-muted")}>{m.text(r)}</span>
                      {m.id === "age" && r.priceLate && <span className="text-small font-bold">Late</span>}
                    </span>
                    {m.draw === "line" ? (
                      <Sparkline values={r.trend} width={84} height={20} />
                    ) : (
                      <Bar metric={m} row={r} all={all} className="mt-1.5 h-1.5" />
                    )}
                  </Link>
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Below lg nine columns don't fit, so it is one number at a time, for every asset. */
function Ranked({
  rows,
  all,
  metrics,
  metric,
  view,
}: {
  rows: AssetRow[];
  all: AssetRow[];
  metrics: Metric[];
  metric: Metric;
  view: View;
}) {
  return (
    <div className="lg:hidden">
      <div className="flex flex-wrap items-end gap-x-4 gap-y-2">
        <Select
          label="Compare by"
          value={metric.id}
          className="w-full sm:w-80"
          options={metrics.map((m) => ({ value: m.id, label: m.menu }))}
          onChange={(id) => {
            if (id !== view.sort) sortBy(view, id);
          }}
        />
        <button
          type="button"
          onClick={() => sortBy(view, metric.id)}
          className="link inline-flex min-h-10 items-center text-table"
        >
          {view.dir === "desc" ? "Show the smallest first" : "Show the largest first"}
        </button>
      </div>
      <p className="mt-2 max-w-[68ch] text-table text-fg-muted">{metric.help}</p>
      <ul className="mt-4 border-t border-line-strong">
        {rows.map((r) => (
          <li key={r.slug} className="border-b border-line">
            <Link
              href={sectionHref(r.slug, metric.segment) + (metric.id === "stage" ? "#stage" : "")}
              prefetch={false}
              className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 py-3"
            >
              <AssetLogo slug={r.slug} ticker={r.ticker} size={28} />
              <span className="min-w-0">
                <span className="quiet-link block truncate leading-[22px] font-bold">{r.ticker}</span>
                <span className="block truncate text-caption text-fg-muted">{ASSET_CLASSES[r.assetClass].short}</span>
              </span>
              <span className="nums flex items-center gap-2 text-right">
                {metric.draw === "line" && <Sparkline values={r.trend} />}
                {metric.id === "age" && r.priceLate && <span className="text-small">Late</span>}
                <span className={cn(metric.value(r) === null ? "text-table text-fg-muted" : "font-bold")}>
                  {metric.text(r)}
                </span>
              </span>
              <Bar metric={metric} row={r} all={all} className="col-span-3 h-2" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Meanings({ metrics }: { metrics: Metric[] }) {
  return (
    <details
      className="group/how mt-8"
      onToggle={(e) => {
        if (e.currentTarget.open) posthog.capture("screener_help_opened");
      }}
    >
      <summary className="link flex min-h-11 w-fit cursor-pointer list-none items-center gap-1.5 text-table [&::-webkit-details-marker]:hidden">
        What the numbers mean
        <ChevronDown className="size-4 transition-transform group-open/how:rotate-180" aria-hidden />
      </summary>
      <dl className="mt-1 grid gap-x-12 border-t border-line md:grid-cols-2">
        {metrics.map((m) => (
          <div key={m.id} className="border-b border-line py-3">
            <dt className="font-bold">{m.menu}</dt>
            <dd className="text-table text-fg-muted">{m.help}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
