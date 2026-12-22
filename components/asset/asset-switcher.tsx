"use client";

import * as Popover from "@radix-ui/react-popover";
import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import { useState } from "react";
import { Mark } from "@/components/risk/mark";
import { sectionHref, SECTIONS, type SectionRatings } from "@/lib/sections";
import { cn } from "@/lib/ui";
import { AssetLogo } from "./asset-logo";

export interface SwitcherAsset {
  slug: string;
  ticker: string;
  value: string | null;
  ratings: SectionRatings;
}

/** Opens the page you are on for another asset. On a risk, each asset shows its rating for that same risk. */
export function AssetSwitcher({ slug, assets }: { slug: string; assets: SwitcherAsset[] }) {
  const [open, setOpen] = useState(false);
  const active = useSelectedLayoutSegment();
  const section = SECTIONS.find((s) => s.segment === active);
  const category = section?.category;
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger className="inline-flex h-10 items-center gap-2 rounded-control border border-line-strong px-3 text-table whitespace-nowrap hover:border-fg-subtle">
        Switch asset
        <ChevronDown className="size-4 text-fg-muted" aria-hidden />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={4}
          collisionPadding={12}
          className="z-50 max-h-(--radix-popover-content-available-height) w-72 max-w-[calc(100vw-1.5rem)] overflow-y-auto rounded-control border border-line-strong bg-page py-1 shadow-popover outline-none"
        >
          {section && category && (
            <p className="border-b border-line px-3 pt-1.5 pb-2 text-small text-fg-muted">{section.label}, by asset</p>
          )}
          <ul>
            {assets.map((a) => {
              const rated = category && a.ratings[category];
              const current = a.slug === slug;
              return (
                <li key={a.slug}>
                  <Link
                    href={sectionHref(a.slug, active)}
                    prefetch={false}
                    aria-current={current ? "true" : undefined}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "flex min-h-11 items-center gap-3 px-3 py-1.5",
                      current ? "bg-wash-strong" : "hover:bg-wash",
                    )}
                  >
                    <AssetLogo slug={a.slug} ticker={a.ticker} size={24} />
                    <span className={cn("min-w-0 flex-1 truncate text-table", current && "font-bold")}>{a.ticker}</span>
                    {rated ? (
                      <>
                        <Mark rating={rated.rating} size={15} />
                        <span className="sr-only">{rated.word}</span>
                      </>
                    ) : (
                      a.value && <span className="nums text-small text-fg-muted">{a.value}</span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
