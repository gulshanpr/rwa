"use client";

import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import Link from "next/link";
import posthog from "posthog-js";
import { useMemo, useState } from "react";
import { AssetLogo } from "@/components/asset/asset-logo";
import { ChartTooltip } from "@/components/charts/chart-tooltip";
import { SourceMarker } from "@/components/data/source-marker";
import { RiskDot } from "@/components/risk/risk-dot";
import { Segmented } from "@/components/ui/segmented";
import { Tag } from "@/components/ui/tag";
import { formatDate, formatUsd } from "@/lib/format";
import type { Finding } from "@/lib/framework/types";
import { ASSET_CLASSES, DEALING_LABELS, shortEntityName, WHO_CAN_REDEEM_LABELS } from "@/lib/labels";
import type { RedemptionRow } from "@/lib/rows";
import type { AssetClass } from "@/lib/schema/asset";
import type { Disclosed } from "@/lib/schema/sourced";
import { cn, type RiskVisual } from "@/lib/ui";

type Exit = RedemptionRow["exit"];
type Facility = Exit["instant"][number];

type Gates = Extract<Exit["redemption"]["gatesOrSuspension"], { status: "public" }>["value"];

const GATE_LABELS: Record<Gates, string> = {
  none: "None",
  "stated-limits": "Stated limits",
  "issuer-discretion": "Issuer discretion",
};

const TONE: Record<Finding["color"], RiskVisual> = {
  green: "green",
  yellow: "yellow",
  red: "red",
  unknown: "unverified",
};

const days = (v: number) => (v === 0 ? "None" : `${v} day${v === 1 ? "" : "s"}`);

/** A term the issuer doesn't publish. Hover for when we searched and why it's missing. */
function Missing({ item }: { item: Exclude<Disclosed<unknown>, { status: "public" }> }) {
  const notPublic = item.status === "not_public";
  return (
    <ChartTooltip
      content={
        <>
          <p className="font-medium">{notPublic ? "Not in any public document" : "Not checked yet"}</p>
          {item.note && <p className="mt-1 text-fg-muted">{item.note}</p>}
          {notPublic && <p className="mt-1.5 text-label text-fg-subtle">Searched {formatDate(item.searchedAt)}</p>}
        </>
      }
    >
      <button
        type="button"
        className="cursor-help whitespace-nowrap text-fg-subtle underline decoration-dotted underline-offset-2 focus-visible:outline-2 focus-visible:outline-accent"
      >
        {notPublic ? "Not public" : "Unknown"}
      </button>
    </ChartTooltip>
  );
}

/** A dot only for terms the Exit rating marks yellow or red: green would mark nearly every cell. */
function Flagged({ color, children }: { color?: Finding["color"]; children: React.ReactNode }) {
  return (
    <span>
      {(color === "yellow" || color === "red") && <RiskDot color={color} className="mr-1.5 align-middle" />}
      {children}
    </span>
  );
}

function Term<T>({
  item,
  render,
  check,
}: {
  item: Disclosed<T>;
  render: (value: T) => React.ReactNode;
  check?: Finding["color"];
}) {
  if (item.status !== "public") return <Missing item={item} />;
  return (
    <Flagged color={check}>
      {render(item.value)}
      <SourceMarker source={item.source} />
    </Flagged>
  );
}

function SettlementCell({ row }: { row: RedemptionRow }) {
  const r = row.exit.redemption;
  if (!r.available.value)
    return (
      <span className="whitespace-nowrap text-fg-muted">
        No redemption
        <SourceMarker source={r.available.source} />
      </span>
    );
  if (r.settlement.status !== "public") return <Missing item={r.settlement} />;
  const check = row.checks.settlement;
  return (
    <span className="whitespace-nowrap">
      <Tag variant={check ? `risk-${TONE[check]}` : "neutral"} className="tnum font-medium">
        {r.settlement.value}
      </Tag>
      <SourceMarker source={r.settlement.source} />
    </span>
  );
}

/** "$50.0M/day cap · $0 available · 1% fee": the limits that decide whether the facility helps. */
function facilityLimits(f: Facility): string {
  const parts = [
    f.dailyCapUsd.status === "public" ? `${formatUsd(f.dailyCapUsd.value)}/day cap` : null,
    f.fundedUsd.status === "public" ? `${formatUsd(f.fundedUsd.value)} available` : null,
    f.feeBps ? `${f.feeBps / 100}% fee` : null,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(" · ") : "Limits not public";
}

function InstantCell({ facilities }: { facilities: Facility[] }) {
  if (facilities.length === 0) return <span className="text-fg-subtle">None</span>;
  const [first, ...rest] = facilities;
  return (
    <span className="flex min-w-0 items-center gap-1.5">
      <span className="min-w-0">
        <span className="block max-w-48 truncate" title={first.label}>
          {first.label}
        </span>
        <span className="block text-label font-normal text-fg-subtle">{facilityLimits(first)}</span>
      </span>
      {rest.length > 0 && (
        <ChartTooltip
          content={
            <ul className="space-y-2">
              {facilities.map((f) => (
                <li key={f.label}>
                  <p className="font-medium">{f.label}</p>
                  <p className="text-fg-muted">{facilityLimits(f)}</p>
                </li>
              ))}
            </ul>
          }
        >
          <button
            type="button"
            aria-label={`All instant exits: ${facilities.map((f) => f.label).join(", ")}`}
            className="shrink-0 rounded-control border border-line px-1.5 py-0.5 text-label text-fg-muted hover:border-line-strong hover:text-fg"
          >
            +{rest.length}
          </button>
        </ChartTooltip>
      )}
    </span>
  );
}

function AssetCell({ row }: { row: RedemptionRow }) {
  return (
    <Link href={`/assets/${row.slug}/exit`} title={row.name} className="group flex min-w-40 items-center gap-3">
      <AssetLogo slug={row.slug} ticker={row.ticker} size={28} />
      <span className="min-w-0">
        <span className="block font-semibold text-fg group-hover:text-accent">{row.ticker}</span>
        <span className="block text-label font-normal whitespace-nowrap text-fg-subtle">
          {shortEntityName(row.manager)} · {ASSET_CLASSES[row.assetClass].short}
        </span>
      </span>
    </Link>
  );
}

const COLUMNS = [
  { id: "asset", label: "Asset", sort: "asset" },
  {
    id: "settlement",
    label: "Settlement",
    sort: "settlement",
    title: "Business days from the dealing date (T) until cash reaches the holder",
  },
  { id: "dealing", label: "Dealing", sort: "dealing", title: "How often redemptions are processed" },
  { id: "notice", label: "Notice", sort: "notice", title: "Days of notice needed before the dealing date" },
  { id: "lockup", label: "Lock-up", sort: "lockup", title: "How long new money must stay before it can be redeemed" },
  { id: "gates", label: "Gates", title: "Whether redemptions can be limited or suspended" },
  { id: "cap", label: "Daily cap", title: "Most that can be redeemed in one day, across all holders" },
  {
    id: "instant",
    label: "Instant exit",
    title: "Facilities that pay out at once, ahead of the fund's own redemption",
  },
  { id: "minimum", label: "Minimum", title: "Smallest redemption accepted" },
  { id: "fee", label: "Fee", title: "Fee on a standard redemption" },
  { id: "who", label: "Who can redeem" },
  { id: "reviewed", label: "Checked", sort: "reviewed", title: "When these terms were last checked against a source" },
] as const;

type ColumnId = (typeof COLUMNS)[number]["id"];
type SortKey = Extract<(typeof COLUMNS)[number], { sort: string }>["sort"];

const LABELS = Object.fromEntries(COLUMNS.map((c) => [c.id, c.label])) as Record<ColumnId, string>;

function cells(row: RedemptionRow): Record<ColumnId, React.ReactNode> {
  const x = row.exit;
  return {
    asset: <AssetCell row={row} />,
    settlement: <SettlementCell row={row} />,
    dealing: (
      <Flagged color={row.checks.dealing}>
        {DEALING_LABELS[x.dealing.value]}
        <SourceMarker source={x.dealing.source} />
      </Flagged>
    ),
    notice: <Term item={x.noticeDays} render={days} check={row.checks.notice} />,
    lockup: <Term item={x.lockupDays} render={days} check={row.checks.lockup} />,
    gates: <Term item={x.redemption.gatesOrSuspension} render={(v) => GATE_LABELS[v]} check={row.checks.gates} />,
    cap: <Term item={x.dailyCapUsd} render={(v) => (v === null ? "None" : formatUsd(v))} check={row.checks.cap} />,
    instant: <InstantCell facilities={x.instant} />,
    minimum: <Term item={x.minimumUsd} render={(v) => (v === 0 ? "None" : formatUsd(v))} />,
    fee: <Term item={x.feeBps} render={(v) => `${v / 100}%`} />,
    who: (
      <span>
        {WHO_CAN_REDEEM_LABELS[x.redemption.whoCanRedeem.value]}
        <SourceMarker source={x.redemption.whoCanRedeem.source} />
      </span>
    ),
    reviewed: row.reviewedAt ? (
      <span className="whitespace-nowrap text-fg-muted">{formatDate(row.reviewedAt)}</span>
    ) : (
      <span className="text-fg-subtle">—</span>
    ),
  };
}

const DEALING_RANK: Record<Exit["dealing"]["value"], number> = {
  continuous: 0,
  daily: 1,
  weekly: 2,
  monthly: 3,
  quarterly: 4,
};
const publicValue = (d: Disclosed<number>) => (d.status === "public" ? d.value : null);

/** null sorts last in either direction: an unknown term is never the fastest or the slowest. */
const SORT_VALUE: Record<SortKey, (r: RedemptionRow) => number | string | null> = {
  asset: (r) => r.ticker.toLowerCase(),
  settlement: (r) => r.settlementDays,
  dealing: (r) => (r.exit.redemption.available.value ? DEALING_RANK[r.exit.dealing.value] : null),
  notice: (r) => publicValue(r.exit.noticeDays),
  lockup: (r) => publicValue(r.exit.lockupDays),
  reviewed: (r) => r.reviewedAt,
};

interface Sort {
  key: SortKey;
  desc: boolean;
}

const DEFAULT_SORT: Sort = { key: "settlement", desc: false };

function compare(a: RedemptionRow, b: RedemptionRow, { key, desc }: Sort): number {
  const x = SORT_VALUE[key](a);
  const y = SORT_VALUE[key](b);
  if (x !== y) {
    if (x === null) return 1;
    if (y === null) return -1;
    const c = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y));
    return desc ? -c : c;
  }
  // Ties, and the many T+0 funds, keep the largest first.
  return (b.aumUsd ?? -1) - (a.aumUsd ?? -1);
}

/** The cards show every term but the asset, settlement (in the card header) and the long ones (full width). */
const CARD_FIELDS: ColumnId[] = ["dealing", "notice", "lockup", "gates", "cap", "minimum", "fee", "reviewed"];
const CARD_WIDE: ColumnId[] = ["instant", "who"];

export function RedemptionTable({ rows }: { rows: RedemptionRow[] }) {
  const [assetClass, setAssetClass] = useState<AssetClass | "all">("all");
  const [sort, setSort] = useState<Sort>(DEFAULT_SORT);

  const data = useMemo(
    () => rows.filter((r) => assetClass === "all" || r.assetClass === assetClass).sort((a, b) => compare(a, b, sort)),
    [rows, assetClass, sort],
  );

  const changeSort = (key: SortKey) => {
    const next = { key, desc: sort.key === key ? !sort.desc : false };
    setSort(next);
    posthog.capture("redemptions_sort_changed", { sort_column: key, desc: next.desc });
  };

  const isDefault = sort.key === DEFAULT_SORT.key && sort.desc === DEFAULT_SORT.desc;
  const order = isDefault
    ? "fastest settlement first"
    : `sorted by ${LABELS[sort.key].toLowerCase()}${sort.desc ? ", descending" : ""}`;

  return (
    <div className="rounded-card border border-line bg-surface shadow-card">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line p-3 md:p-4">
        <Segmented
          label="Asset class"
          value={assetClass}
          onChange={(c) => {
            setAssetClass(c);
            posthog.capture("redemptions_filter_changed", { filter_type: "asset_class", filter_value: c });
          }}
          options={[
            { value: "all", label: "All" },
            { value: "us-treasuries", label: "Treasuries" },
            { value: "private-credit", label: "Credit" },
          ]}
        />
        <p className="ml-auto text-small text-fg-muted">
          <span className="tnum font-medium text-fg">
            {data.length === rows.length ? data.length : `${data.length} of ${rows.length}`}
          </span>{" "}
          {rows.length === 1 ? "asset" : "assets"} · {order}
        </p>
      </div>

      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-separate border-spacing-0 text-small">
          <thead>
            <tr>
              {COLUMNS.map((col) => {
                const sortable = "sort" in col;
                const active = sortable && sort.key === col.sort;
                return (
                  <th
                    key={col.id}
                    scope="col"
                    title={"title" in col ? col.title : undefined}
                    aria-sort={active ? (sort.desc ? "descending" : "ascending") : undefined}
                    className={cn(
                      "sticky top-0 border-b border-line bg-subtle px-3 py-2 text-left text-label whitespace-nowrap text-fg-muted first:pl-4 last:pr-4",
                      col.id === "asset" && "left-0 z-10",
                    )}
                  >
                    {sortable ? (
                      <button
                        type="button"
                        onClick={() => changeSort(col.sort)}
                        className="inline-flex items-center gap-1 hover:text-fg"
                      >
                        {col.label}
                        {active ? (
                          sort.desc ? (
                            <ArrowDown className="size-3" />
                          ) : (
                            <ArrowUp className="size-3" />
                          )
                        ) : (
                          <ChevronsUpDown className="size-3 text-fg-subtle" />
                        )}
                      </button>
                    ) : (
                      col.label
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {data.map((row) => {
              const c = cells(row);
              return (
                <tr key={row.slug} className="group/row transition-colors hover:bg-page">
                  {COLUMNS.map((col) => (
                    <td
                      key={col.id}
                      className={cn(
                        // Cells stay on one line in the table; the phone cards below let them wrap.
                        "border-b border-line px-3 py-2.5 align-middle whitespace-nowrap first:pl-4 last:pr-4 group-last/row:border-b-0",
                        col.id === "asset" &&
                          "sticky left-0 z-[1] bg-surface transition-colors group-hover/row:bg-page",
                      )}
                    >
                      {c[col.id]}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ul className="divide-y divide-line md:hidden">
        {data.map((row) => {
          const c = cells(row);
          return (
            <li key={row.slug} className="px-3 py-4">
              <div className="flex items-center justify-between gap-3">
                {c.asset}
                <div className="shrink-0 text-right">
                  <p className="text-label font-normal text-fg-subtle">Settlement</p>
                  <div className="mt-0.5 text-small">{c.settlement}</div>
                </div>
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5">
                {CARD_FIELDS.map((id) => (
                  <div key={id} className="min-w-0">
                    <dt className="text-label font-normal text-fg-subtle">{LABELS[id]}</dt>
                    <dd className="mt-0.5 text-small text-fg">{c[id]}</dd>
                  </div>
                ))}
                {CARD_WIDE.map((id) => (
                  <div key={id} className="col-span-2 min-w-0">
                    <dt className="text-label font-normal text-fg-subtle">{LABELS[id]}</dt>
                    <dd className="mt-0.5 text-small text-fg">{c[id]}</dd>
                  </div>
                ))}
              </dl>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
