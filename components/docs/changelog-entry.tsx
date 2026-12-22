import { formatDate } from "@/lib/format";

const KINDS = {
  framework: "Rules",
  data: "Data",
  alerts: "Alerts",
  site: "Site",
} as const;

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** One dated change. Children are the Markdown list of what it did. */
export function ChangelogEntry({
  date,
  kind,
  version,
  title,
  children,
}: {
  /** YYYY-MM-DD */
  date: string;
  kind: keyof typeof KINDS;
  version?: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="grid grid-cols-[minmax(0,1fr)] gap-x-12 border-t border-line-strong py-5 lg:grid-cols-[9rem_minmax(0,1fr)]">
      <p className="mb-1! text-small text-fg-muted lg:pt-1">
        <time dateTime={date}>{formatDate(date)}</time>
        <span className="lg:block">
          <span className="lg:hidden">, </span>
          {KINDS[kind]}
          {version && ` ${version}`}
        </span>
      </p>
      <div className="max-w-[44rem] min-w-0 [&>ul]:mb-0!">
        <h2 id={slug(title)} className="m-0! mb-1! border-0! p-0!">
          {title}
        </h2>
        {children}
      </div>
    </section>
  );
}
