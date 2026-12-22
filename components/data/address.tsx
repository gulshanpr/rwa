import { Check, Copy } from "lucide-react";
import { explorerAddress } from "@/lib/chains";
import { shortAddress } from "@/lib/format";
import type { Chain } from "@/lib/schema/asset";
import { cn } from "@/lib/ui";

export type AddressKind = "eoa" | "signer" | "safe" | "timelock" | "proxy-admin" | "contract" | "contract-unknown";

/** What the address is called, the address itself (opens the block explorer), and a copy button. */
export function Address({
  address,
  chain,
  kind = "contract",
  name,
  className,
}: {
  address: string;
  chain: Chain;
  kind?: AddressKind;
  name?: React.ReactNode;
  className?: string;
}) {
  const short = shortAddress(address);
  return (
    <span className={cn("inline-flex max-w-full flex-wrap items-baseline gap-x-2", className)}>
      {name && <span className="min-w-0 wrap-anywhere">{name}</span>}
      <span className="inline-flex items-center gap-1 whitespace-nowrap">
        <a
          href={explorerAddress(chain, address)}
          target="_blank"
          rel="noreferrer"
          title={address}
          aria-label={`${short} on the block explorer`}
          className="font-mono text-small text-fg-muted underline decoration-line-strong underline-offset-3 hover:text-accent hover:decoration-current"
        >
          {short}
        </a>
        <button
          type="button"
          data-copy={address}
          data-chain={chain}
          data-kind={kind}
          aria-label={`Copy address ${short}`}
          className="group/copy relative inline-flex size-5 items-center justify-center text-fg-subtle before:absolute before:-inset-1 hover:text-accent"
        >
          <Copy className="size-3.5 group-data-copied/copy:hidden" aria-hidden />
          <Check className="hidden size-4 text-accent group-data-copied/copy:block" aria-hidden />
        </button>
      </span>
    </span>
  );
}
