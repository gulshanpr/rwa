import { Mark } from "@/components/risk/mark";
import { formatDate } from "@/lib/format";
import type { Chain } from "@/lib/schema/asset";
import type { Disclosed, Source } from "@/lib/schema/sourced";
import { cn } from "@/lib/ui";
import { SourceLink } from "./source-link";

export interface Fact {
  label: React.ReactNode;
  /** Set when `label` isn't plain text. */
  key?: string;
  value: React.ReactNode;
  source?: Source;
  chain?: Chain;
}

/** What is known about something, one fact per line, each with its source. In a narrow column the label goes on top. */
export function Facts({ items, className }: { items: Fact[]; className?: string }) {
  return (
    <dl className={cn("@container border-t border-line text-table", className)}>
      {items.map((f) => (
        <div
          key={f.key ?? String(f.label)}
          className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 border-b border-line py-2.5 @min-[25rem]:grid-cols-[10.5rem_minmax(0,1fr)_auto]"
        >
          <dt className="text-fg-muted @max-[25rem]:col-span-2 @max-[25rem]:text-small">{f.label}</dt>
          <dd className="min-w-0 wrap-anywhere">{f.value}</dd>
          <dd className="empty:hidden">{f.source && <SourceLink source={f.source} chain={f.chain} />}</dd>
        </div>
      ))}
    </dl>
  );
}

/** A fact we looked for and couldn't find. It is a finding, not a gap, so it says when we looked. */
export function NotPublic({ searchedAt, note }: { searchedAt?: string; note?: string }) {
  return (
    <span className="block">
      <span className="inline-flex items-center gap-1.5">
        <Mark rating="unverified" size={14} />
        Not public
      </span>
      {(searchedAt || note) && (
        <span className="block text-small text-fg-muted">
          {searchedAt && `We looked on ${formatDate(searchedAt)}.`} {note}
        </span>
      )}
    </span>
  );
}

export function notPublic(
  item: { status: "not_public"; searchedAt: string; note?: string } | { status: "unknown"; note?: string },
) {
  return <NotPublic searchedAt={item.status === "not_public" ? item.searchedAt : undefined} note={item.note} />;
}

export function disclosed<T>(
  label: string,
  item: Disclosed<T>,
  render: (value: T) => React.ReactNode = (v) => String(v),
): Fact {
  return item.status === "public"
    ? { label, value: render(item.value), source: item.source }
    : { label, value: notPublic(item) };
}
