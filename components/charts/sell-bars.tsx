import { formatLoss, formatUsd } from "@/lib/format";
import type { Measured } from "@/lib/schema/measured";

/** What a sale brings in, as the filled part of what the tokens are worth. The empty part is the loss. */
export function SellBars({ quotes }: { quotes: Measured["dex"]["quotes"] }) {
  return (
    <table className="w-full border-collapse text-table">
      <caption className="sr-only">What selling on exchanges brings in, by size</caption>
      <thead className="text-small text-fg-muted">
        <tr>
          <th scope="col" className="pr-4 pb-2 text-left font-normal whitespace-nowrap">
            You sell
          </th>
          <th scope="col" className="hidden w-full pb-2 text-left font-normal sm:table-cell">
            <span className="sr-only">Share of its worth</span>
          </th>
          <th scope="col" className="pb-2 pl-4 text-right font-normal whitespace-nowrap">
            You get
          </th>
          <th scope="col" className="pb-2 pl-6 text-right font-normal">
            Lost
          </th>
        </tr>
      </thead>
      <tbody>
        {quotes.map((q) => {
          const out = q.routed ? q.outUsd : undefined;
          return (
            <tr key={q.sizeUsd} className="border-t border-line">
              <th scope="row" className="nums py-3 pr-4 text-left font-bold whitespace-nowrap">
                {formatUsd(q.sizeUsd).replace(".0M", "M")}
              </th>
              <td className="hidden sm:table-cell" aria-hidden>
                <span className="block h-3.5 overflow-hidden rounded-r-[4px] bg-wash-strong">
                  <span
                    className="block h-full rounded-r-[4px] bg-series-1"
                    style={{ width: out ? `max(2px, ${(out / q.sizeUsd) * 100}%)` : 0 }}
                  />
                </span>
              </td>
              <td className="nums pl-4 text-right whitespace-nowrap">
                {out === undefined ? "No buyers" : formatUsd(out)}
              </td>
              <td className="nums pl-6 text-right whitespace-nowrap">
                {out === undefined || q.slippagePct === undefined ? (
                  <span className="text-fg-muted">Can&apos;t sell</span>
                ) : (
                  formatLoss(q.slippagePct)
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
