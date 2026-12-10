"use client";

import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import { Card } from "@/components/ui/card";
import { assetPageTitle, citationText } from "@/lib/cite";
import { formatDate, formatDateTime } from "@/lib/format";
import { markdownPath } from "@/lib/site";
import { assetPath, TAB_TITLES, type TabId } from "@/lib/tabs";

/**
 * Foot of every asset tab: a ready-made citation for the tab being read, the dates behind it, and links to the
 * Markdown copies AI agents read. A client component only to know the tab; the server renders it in full.
 */
export function CitePage({
  slug,
  ticker,
  site,
  origin,
  version,
  factsCheckedAt,
  permissionsReadAt,
  liveAsOf,
}: {
  slug: string;
  ticker: string;
  site: string;
  /** Passed from the server so the citation matches the canonical URL. */
  origin: string;
  version: string;
  factsCheckedAt?: string;
  permissionsReadAt?: string;
  liveAsOf?: string;
}) {
  const tab = (useSelectedLayoutSegment() ?? "overview") as TabId;
  const path = assetPath(slug, tab);
  const citation = citationText({
    site,
    title: assetPageTitle(ticker, tab === "overview" ? undefined : TAB_TITLES[tab]),
    version,
    checkedThrough: factsCheckedAt && formatDate(factsCheckedAt),
    url: `${origin}${path}`,
  });

  return (
    <Card
      title="Cite this page"
      description="Every fact links to its primary source. Quote the canonical URL below."
      className="mt-4"
    >
      <p className="rounded-control bg-subtle px-3 py-2.5 font-mono text-[12px] leading-5 break-words text-fg select-all">
        {citation}
      </p>
      <dl className="mt-3 grid gap-x-6 gap-y-2 text-small sm:grid-cols-2 xl:grid-cols-4">
        {factsCheckedAt && (
          <Item label="Facts last checked">
            <time dateTime={factsCheckedAt}>{formatDate(factsCheckedAt)}</time>
          </Item>
        )}
        {permissionsReadAt && (
          <Item label="Permissions read from chain">
            <time dateTime={permissionsReadAt}>{formatDate(permissionsReadAt)}</time>
          </Item>
        )}
        {liveAsOf && (
          <Item label="Live data">
            <time dateTime={liveAsOf}>{formatDateTime(liveAsOf)}</time>
          </Item>
        )}
        <Item label="Framework">
          {version} ·{" "}
          <Link href="/methodology" className="text-accent hover:underline">
            Methodology
          </Link>
        </Item>
      </dl>
      {/* Plain links: these are text files, not pages the router can render. */}
      <p className="mt-3 text-small text-fg-muted">
        For AI agents:{" "}
        <a href={markdownPath(path)} className="text-accent hover:underline">
          this page as Markdown
        </a>{" "}
        ·{" "}
        <a href={markdownPath(assetPath(slug))} className="text-accent hover:underline">
          full profile as Markdown
        </a>{" "}
        ·{" "}
        <a href="/llms.txt" className="text-accent hover:underline">
          llms.txt
        </a>
      </p>
    </Card>
  );
}

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-label font-normal text-fg-subtle">{label}</dt>
      <dd className="text-fg">{children}</dd>
    </div>
  );
}
