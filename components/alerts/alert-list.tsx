import Link from "next/link";
import { RelativeTime } from "@/components/data/relative-time";
import { KIND_LABELS, SEVERITY_LABELS } from "@/lib/alerts";
import { CHAINS, explorerTx } from "@/lib/chains";
import { isSampleId } from "@/lib/sample/flag";
import type { Alert } from "@/lib/schema/live";
import { SeverityMark } from "./severity";

/** The worker quotes function and role names in backticks. */
function withCode(text: string): React.ReactNode {
  return text.split("`").map((part, i) =>
    i % 2 === 1 ? (
      <code key={i} className="font-mono text-[0.95em]">
        {part}
      </code>
    ) : (
      part
    ),
  );
}

/** One change: how serious, what happened, and why it matters. `brief` leaves out the consequence and links. */
export function AlertItem({ alert, ticker, brief = false }: { alert: Alert; ticker?: string; brief?: boolean }) {
  const evidence =
    alert.chain && alert.txHash
      ? { label: "Transaction", href: explorerTx(alert.chain, alert.txHash) }
      : alert.url
        ? { label: "Source", href: alert.url }
        : undefined;
  return (
    <article className="flex items-start gap-3">
      <span className="mt-[5px]">
        <SeverityMark severity={alert.severity} />
        <span className="sr-only">{SEVERITY_LABELS[alert.severity]}: </span>
      </span>
      <div className="min-w-0 flex-1">
        <h3 className={brief ? "text-table" : "font-bold"}>{withCode(alert.title)}</h3>
        {!brief && <p className="max-w-[68ch] text-table text-fg-muted">{withCode(alert.consequence)}</p>}
        <p className="mt-0.5 flex flex-wrap gap-x-3 text-small text-fg-muted">
          <RelativeTime iso={alert.publishedAt} />
          {!brief && (
            <span>
              {KIND_LABELS[alert.kind]}
              {alert.chain && ` on ${CHAINS[alert.chain].name}`}
            </span>
          )}
          {ticker && (
            <Link href={`/assets/${alert.asset}`} className="link">
              {ticker}
            </Link>
          )}
          {!brief && evidence && (
            <a href={evidence.href} target="_blank" rel="noreferrer" className="link">
              {evidence.label}
            </a>
          )}
          {isSampleId(alert.id) && <span>Sample</span>}
        </p>
      </div>
    </article>
  );
}
