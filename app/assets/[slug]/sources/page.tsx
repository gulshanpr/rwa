import { ChevronRight } from "lucide-react";
import { notFound } from "next/navigation";
import { BarList } from "@/components/charts/bar-list";
import { Section, Sections } from "@/components/ui/section";
import { RowTh, Table, Td, Th, Tr } from "@/components/ui/table";
import { tabMetadata } from "@/lib/asset-meta";
import { formatDate } from "@/lib/format";
import { getProfile } from "@/lib/profile";
import { SECTIONS } from "@/lib/sections";
import { collectSources, type CitedSource, type TabId } from "@/lib/sources";
import { cn, plural } from "@/lib/ui";

export const generateMetadata = tabMetadata("Sources");

const TOP_SITES = 6;

const siteOf = (s: CitedSource) => (s.url ? new URL(s.url).hostname.replace(/^www\./, "") : "Transaction");

export default async function SourcesPage({ params }: PageProps<"/assets/[slug]/sources">) {
  const { slug } = await params;
  const profile = (await getProfile(slug)) ?? notFound();
  const groups = collectSources(profile);
  const sections = SECTIONS.map((s) => ({ ...s, sources: groups[(s.segment ?? "overview") as TabId] ?? [] })).filter(
    (s) => s.sources.length > 0,
  );
  const all = sections.flatMap((s) => s.sources);

  const bySite = new Map<string, number>();
  for (const s of all) bySite.set(siteOf(s), (bySite.get(siteOf(s)) ?? 0) + 1);
  const sites = [...bySite].sort((a, b) => b[1] - a[1]);
  const others = sites.slice(TOP_SITES).reduce((n, [, count]) => n + count, 0);

  return (
    <>
      <header className="mb-8">
        <h2 className="text-title">Sources</h2>
        <p className="mt-1.5 max-w-[60ch] text-[18px] leading-[27px] text-fg-muted">
          Where every fact about {profile.asset.ticker} comes from. A fact without a source can&apos;t be published
          here.
        </p>
      </header>
      <Sections>
        <Section level={3} title={`${plural(all.length, "source")} on ${plural(sites.length, "site")}`}>
          <BarList
            label="Sources by site"
            items={[
              ...sites.slice(0, TOP_SITES).map(([site, n]) => ({
                key: site,
                // Long addresses break after a dot.
                label: site.split(".").flatMap((part, i) => (i > 0 ? [".", <wbr key={part} />, part] : [part])),
                value: n,
                display: String(n),
              })),
              ...(others > 0
                ? [{ label: plural(sites.length - TOP_SITES, "other site"), value: others, display: String(others) }]
                : []),
            ]}
          />
        </Section>
        <Section
          level={3}
          title="Fact by fact"
          intro="Open a section to see where each of its facts comes from, and when we last checked."
        >
          <div className="border-t border-line-strong">
            {sections.map((s) => (
              <details key={s.label} className="group/src border-b border-line">
                <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2.5 hover:bg-wash [&::-webkit-details-marker]:hidden">
                  <ChevronRight
                    className="size-4 shrink-0 text-fg-muted transition-transform group-open/src:rotate-90"
                    aria-hidden
                  />
                  <h4 className="font-bold">{s.label}</h4>
                  <span className="ml-auto text-table text-fg-muted">{plural(s.sources.length, "source")}</span>
                </summary>
                <div className="pb-6">
                  <Sources label={`Sources for ${s.label}`} sources={s.sources} />
                </div>
              </details>
            ))}
          </div>
        </Section>
      </Sections>
    </>
  );
}

function Sources({ label, sources }: { label: string; sources: CitedSource[] }) {
  return (
    <Table label={label} className="[&_table]:table-fixed">
      <thead>
        <tr>
          <Th className="w-[26%]">Fact</Th>
          <Th className="w-[34%]">Source</Th>
          <Th>What it says</Th>
          <Th align="right" className="w-28">
            Checked
          </Th>
        </tr>
      </thead>
      <tbody>
        {sources.map((s, i) => (
          <Tr key={`${s.field}-${i}`}>
            <RowTh className="first-letter:uppercase max-md:font-bold">{s.field}</RowTh>
            <Td label="Source" className="max-md:col-span-2">
              <SourceUrl source={s} />
            </Td>
            <Td
              label="What it says"
              className={cn("text-fg-muted max-md:col-span-2 max-md:text-fg", !s.note && "max-md:hidden")}
            >
              {s.note}
            </Td>
            <Td
              label="Checked"
              align="right"
              className={cn("text-fg-muted max-md:col-span-2 max-md:text-fg", !s.checkedAt && "max-md:hidden")}
            >
              {s.checkedAt && formatDate(s.checkedAt)}
            </Td>
          </Tr>
        ))}
      </tbody>
    </Table>
  );
}

/** One line: the address without its scheme, cut off where it doesn't fit. The link and its title have all of it. */
function SourceUrl({ source: { url, tx } }: { source: CitedSource }) {
  if (!url)
    return (
      <code className="block truncate font-mono text-small" title={tx}>
        {tx}
      </code>
    );
  return (
    <a href={url} target="_blank" rel="noreferrer" title={url} className="link block truncate">
      {url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}
    </a>
  );
}
