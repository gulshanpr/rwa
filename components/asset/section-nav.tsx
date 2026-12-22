"use client";

import * as Popover from "@radix-ui/react-popover";
import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import { useState } from "react";
import { Mark } from "@/components/risk/mark";
import {
  DATA_SECTIONS,
  OVERVIEW,
  RISK_SECTIONS,
  SECTIONS,
  sectionHref,
  type Section,
  type SectionRatings,
} from "@/lib/sections";
import { cn } from "@/lib/ui";

const GROUPS: { title?: string; sections: Section[] }[] = [
  { sections: [OVERVIEW] },
  { title: "The seven risks", sections: RISK_SECTIONS },
  { title: "More data", sections: DATA_SECTIONS },
];

function Links({ slug, ratings, onPick }: { slug: string; ratings: SectionRatings; onPick?: () => void }) {
  const active = useSelectedLayoutSegment();
  return GROUPS.map((g) => (
    <div key={g.title ?? "overview"} className="not-first:mt-4">
      {g.title && <p className="mb-1 px-2.5 text-small text-fg-muted">{g.title}</p>}
      <ul>
        {g.sections.map((s) => {
          const current = s.segment === active;
          const rated = s.category && ratings[s.category];
          return (
            <li key={s.label}>
              <Link
                href={sectionHref(slug, s.segment)}
                aria-current={current ? "page" : undefined}
                onClick={onPick}
                className={cn(
                  "flex min-h-11 items-center gap-2.5 rounded-control px-2.5 py-1.5 text-table lg:min-h-9",
                  current ? "bg-wash-strong font-bold" : "hover:bg-wash",
                )}
              >
                {rated && <Mark rating={rated.rating} size={15} />}
                {s.label}
                {rated && <span className="sr-only">, {rated.word}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  ));
}

/** The sections of an asset: a list beside the page on wide screens, a menu that stays in reach below that. */
export function SectionNav({ slug, ticker, ratings }: { slug: string; ticker: string; ratings: SectionRatings }) {
  const active = useSelectedLayoutSegment();
  const [open, setOpen] = useState(false);
  const current = SECTIONS.find((s) => s.segment === active) ?? OVERVIEW;
  const rated = current.category && ratings[current.category];

  return (
    <>
      <nav
        aria-label={`${ticker} sections`}
        className="sticky top-[calc(var(--topbar-h)+1.5rem)] -ml-2.5 hidden max-h-[calc(100dvh-var(--topbar-h)-3rem)] self-start overflow-y-auto lg:block"
      >
        <Links slug={slug} ratings={ratings} />
      </nav>

      <div
        data-section-switcher
        className="sticky top-(--topbar-h) z-30 -mx-4 border-y border-line-strong bg-page md:-mx-6 lg:hidden"
      >
        <Popover.Root open={open} onOpenChange={setOpen}>
          <Popover.Trigger className="flex h-12 w-full items-center gap-2.5 px-4 text-left md:px-6">
            <span className="text-small text-fg-muted">Section</span>
            {rated && <Mark rating={rated.rating} size={15} />}
            <span className="min-w-0 truncate font-bold">{current.label}</span>
            <ChevronDown
              className={cn("ml-auto size-5 shrink-0 text-fg-muted transition-transform", open && "rotate-180")}
              aria-hidden
            />
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content
              align="start"
              sideOffset={1}
              className="z-50 max-h-(--radix-popover-content-available-height) w-(--radix-popover-trigger-width) overflow-y-auto border-b border-line-strong bg-page px-1.5 py-3 shadow-popover outline-none md:px-3.5"
            >
              <nav aria-label={`${ticker} sections`}>
                <Links slug={slug} ratings={ratings} onPick={() => setOpen(false)} />
              </nav>
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      </div>
    </>
  );
}

/** At the end of every section: the one before and the one after, so the whole profile reads front to back. */
export function SectionPager({ slug, ratings }: { slug: string; ratings: SectionRatings }) {
  const active = useSelectedLayoutSegment();
  const i = SECTIONS.findIndex((s) => s.segment === active);
  const before = SECTIONS[i - 1];
  const after = SECTIONS[i + 1];
  return (
    <nav aria-label="Previous and next section" className="mt-14 grid grid-cols-2 border-t border-line-strong">
      {before && <PagerLink slug={slug} section={before} ratings={ratings} label="Previous" />}
      {after && (
        <PagerLink slug={slug} section={after} ratings={ratings} label="Next" className="col-start-2 text-right" />
      )}
    </nav>
  );
}

function PagerLink({
  slug,
  section,
  ratings,
  label,
  className,
}: {
  slug: string;
  section: Section;
  ratings: SectionRatings;
  label: string;
  className?: string;
}) {
  const rated = section.category && ratings[section.category];
  return (
    <Link href={sectionHref(slug, section.segment)} className={cn("block py-4", className)}>
      <span className="block text-small text-fg-muted">{label}</span>
      <span className="inline-flex items-center gap-2">
        {rated && <Mark rating={rated.rating} size={15} />}
        <span className="link font-bold">{section.label}</span>
        {rated && <span className="sr-only">, {rated.word}</span>}
      </span>
    </Link>
  );
}
