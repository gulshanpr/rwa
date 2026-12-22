import { explorerTx } from "@/lib/chains";
import { formatDate } from "@/lib/format";
import type { Chain } from "@/lib/schema/asset";
import type { Source } from "@/lib/schema/sourced";
import { cn } from "@/lib/ui";

const host = (url: string) => new URL(url).hostname.replace(/^www\./, "");

/** The evidence for the fact it stands next to. One click opens it; hovering says where it leads. */
export function SourceLink({
  source,
  chain = "ethereum",
  className,
}: {
  source: Source;
  chain?: Chain;
  className?: string;
}) {
  const href = source.url ?? (source.tx ? explorerTx(chain, source.tx) : undefined);
  if (!href) return null;
  const where = source.url ? host(source.url) : "Transaction";
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label={`Source: ${where}`}
      data-tip={[where, `Checked ${formatDate(source.checkedAt)}`, source.note].filter(Boolean).join("\n")}
      className={cn(
        "text-small whitespace-nowrap text-fg-subtle underline decoration-line-strong underline-offset-3 hover:text-accent hover:decoration-current",
        className,
      )}
    >
      Source
    </a>
  );
}
