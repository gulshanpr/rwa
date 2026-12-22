import Link from "next/link";
import { AssetLogo } from "@/components/asset/asset-logo";
import { formatUsd } from "@/lib/format";
import { CATEGORY_ASKS, CATEGORY_LABELS, CATEGORY_TABS, type CategoryId } from "@/lib/framework/types";
import { ASSET_CLASSES } from "@/lib/labels";
import type { AssetRow, CategoryTally } from "@/lib/rows";
import type { AssetClass } from "@/lib/schema/asset";
import { cn, RISK_WASH, ratingWord } from "@/lib/ui";
import { Mark } from "./mark";

const groupsOf = (rows: AssetRow[]) =>
  (Object.keys(ASSET_CLASSES) as AssetClass[])
    .map((id) => ({ id, ...ASSET_CLASSES[id], rows: rows.filter((r) => r.assetClass === id) }))
    .filter((g) => g.rows.length > 0);

/** An unverified cell takes the color of the worst thing we could confirm. */
const washOf = (r: AssetRow, c: CategoryId) => {
  const { rating, floor } = r.categories[c];
  return RISK_WASH[rating === "unverified" && floor === "yellow" ? "yellow" : rating];
};

/**
 * Every asset against every risk. Each mark opens the page that explains it. Below lg there isn't room for the
 * columns, so each asset becomes a block with its marks named.
 */
export function RiskMatrix({ rows, tallies }: { rows: AssetRow[]; tallies: CategoryTally[] }) {
  const categories = tallies.map((t) => t.category);
  const groups = groupsOf(rows);
  // Without live data no value is known, and a column of dashes says nothing.
  const values = rows.some((r) => r.aumUsd !== null);
  return (
    <>
      <table className="hidden w-full table-fixed border-collapse lg:table">
        <caption className="sr-only">Risk ratings of every asset we track</caption>
        <thead>
          <tr className="align-top text-left">
            <th scope="col" className="pb-3 text-small font-normal text-fg-muted">
              Asset
            </th>
            {values && (
              <th scope="col" className="w-24 pr-5 pb-3 text-right text-small font-normal text-fg-muted">
                Value
              </th>
            )}
            {categories.map((c) => (
              <th key={c} scope="col" className="w-[6.25rem] pb-3 text-center font-normal xl:w-[8rem] xl:px-1">
                <span className="block text-small font-bold">{CATEGORY_LABELS[c]}</span>
                <span className="mt-0.5 block text-caption text-fg-muted">{CATEGORY_ASKS[c]}</span>
              </th>
            ))}
          </tr>
        </thead>
        {groups.map((g) => (
          <tbody key={g.id}>
            <tr>
              <th
                scope="rowgroup"
                colSpan={(values ? 2 : 1) + categories.length}
                className="border-b border-line-strong pt-5 pb-2 text-left"
              >
                <span className="text-h3">{g.label}</span>
                <span className="ml-3 text-small font-normal text-fg-muted">{g.plain}</span>
              </th>
            </tr>
            {g.rows.map((r) => (
              <tr key={r.slug} className="group/row">
                <th scope="row" className="border-b border-line py-0 pr-4 text-left font-normal">
                  <Link href={`/assets/${r.slug}`} className="flex items-center gap-3 py-2">
                    <AssetLogo slug={r.slug} ticker={r.ticker} size={32} />
                    <span className="min-w-0">
                      <span className="quiet-link block truncate leading-[22px] font-bold">{r.ticker}</span>
                      <span className="block truncate text-caption text-fg-muted">{r.name}</span>
                    </span>
                  </Link>
                </th>
                {values && (
                  <td className="nums border-b border-line pr-5 text-right text-table">
                    {r.aumUsd === null ? <span className="text-fg-muted">Not known</span> : formatUsd(r.aumUsd)}
                  </td>
                )}
                {categories.map((c) => {
                  const cell = r.categories[c];
                  return (
                    <td key={c} className="p-px">
                      <Link
                        href={`/assets/${r.slug}/${CATEGORY_TABS[c]}`}
                        prefetch={false}
                        aria-label={`${r.ticker}, ${CATEGORY_LABELS[c]}: ${ratingWord(cell)}`}
                        data-tip={`${CATEGORY_LABELS[c]}: ${ratingWord(cell)}\n${cell.headline}`}
                        className={cn(
                          "flex h-[3.25rem] items-center justify-center outline-offset-0 hover:shadow-[inset_0_0_0_2px_var(--ink)]",
                          washOf(r, c),
                        )}
                      >
                        <Mark rating={cell.rating} size={18} />
                      </Link>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        ))}
        <tfoot>
          <tr>
            <th
              scope="row"
              colSpan={values ? 2 : 1}
              className="pt-3 pr-5 text-right text-small font-normal text-fg-muted"
            >
              Assets rated red
            </th>
            {tallies.map((t) => (
              <td key={t.category} className="nums pt-3 text-center text-small">
                <strong>{t.count.red}</strong> of {rows.length}
              </td>
            ))}
          </tr>
        </tfoot>
      </table>

      <div className="space-y-8 lg:hidden">
        {groups.map((g) => (
          <section key={g.id} aria-label={g.label}>
            <h3 className="text-h3">{g.label}</h3>
            <p className="text-small text-fg-muted">{g.plain}</p>
            <ul className="mt-2 border-t border-line-strong md:grid md:grid-cols-2 md:gap-x-8">
              {g.rows.map((r) => (
                <li key={r.slug} className="border-b border-line py-4">
                  <Link href={`/assets/${r.slug}`} className="flex items-center gap-3">
                    <AssetLogo slug={r.slug} ticker={r.ticker} size={36} />
                    <span className="min-w-0 flex-1">
                      <span className="link block truncate font-bold">{r.ticker}</span>
                      <span className="block truncate text-caption text-fg-muted">{r.name}</span>
                    </span>
                    {r.aumUsd !== null && <span className="text-table">{formatUsd(r.aumUsd)}</span>}
                  </Link>
                  <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-0.5">
                    {categories.map((c) => (
                      <li key={c}>
                        <Link
                          href={`/assets/${r.slug}/${CATEGORY_TABS[c]}`}
                          prefetch={false}
                          className="flex min-h-9 items-center gap-2 text-table"
                        >
                          <Mark rating={r.categories[c].rating} />
                          <span className="quiet-link truncate">{CATEGORY_LABELS[c]}</span>
                          <span className="sr-only">: {ratingWord(r.categories[c])}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
