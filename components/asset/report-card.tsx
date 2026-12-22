import Link from "next/link";
import { Fragment } from "react";
import { countFindings } from "@/components/risk/findings";
import { Mark } from "@/components/risk/mark";
import { CATEGORY_ASKS, CATEGORY_LABELS, CATEGORY_ORDER, CATEGORY_TABS } from "@/lib/framework/types";
import type { FrameworkRating } from "@/lib/framework";
import { sectionHref } from "@/lib/sections";
import { ratingWord } from "@/lib/ui";

/** The seven risks of one asset: how each is rated and the first reason why. Every row opens its page. */
export function ReportCard({ slug, categories }: { slug: string; categories: FrameworkRating["categories"] }) {
  return (
    <ul className="border-t border-line">
      {CATEGORY_ORDER.map((c) => {
        const r = categories[c];
        const counts = countFindings(r.findings, false);
        return (
          <li key={c} className="border-b border-line">
            <Link
              href={sectionHref(slug, CATEGORY_TABS[c])}
              className="group grid grid-cols-[1.25rem_minmax(0,1fr)] gap-x-3 py-3 hover:bg-wash md:grid-cols-[1.25rem_10.5rem_minmax(0,1fr)_11.5rem] md:items-start"
            >
              <Mark rating={r.rating} size={18} className="mt-[3px]" />
              <span>
                <span className="link font-bold">{CATEGORY_LABELS[c]}</span>
                <span className="block text-small text-fg-muted">{CATEGORY_ASKS[c]}</span>
              </span>
              <span className="max-md:col-start-2 max-md:mt-1">
                <span className="sr-only">{ratingWord(r)}. </span>
                {r.headline}
              </span>
              <span className="text-small text-fg-muted max-md:col-start-2 md:mt-px md:text-right">
                {counts.map((count, i) => (
                  <Fragment key={count}>
                    {i > 0 && ", "}
                    <span className="whitespace-nowrap">{count}</span>
                  </Fragment>
                ))}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
