"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/ui";

export interface ContentsItem {
  id: string;
  label: string;
  /** Second level, indented. */
  sub?: boolean;
}

/** The parts of a long page: a list beside it on wide screens, a fold above the text below that. */
export function Contents({ items }: { items: ContentsItem[] }) {
  const [active, setActive] = useState<string>();
  const fold = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const headings = items.flatMap((i) => document.getElementById(i.id) ?? []);
    // The part being read is the last heading above the upper third of the screen.
    const update = () => {
      const line = window.innerHeight / 3;
      setActive(headings.findLast((h) => h.getClientRects().length > 0 && h.getBoundingClientRect().top < line)?.id);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });

    // A link to a heading inside a folded part opens it first. Not every browser does this itself.
    const reveal = () => {
      const target = document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
      const details = target?.closest("details");
      if (!target || !details || details.open) return;
      details.open = true;
      target.scrollIntoView();
    };
    reveal();
    window.addEventListener("hashchange", reveal);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("hashchange", reveal);
    };
  }, [items]);

  const links = (
    <ul>
      {items.map((i) => (
        <li key={i.id}>
          <a
            href={`#${i.id}`}
            aria-current={active === i.id ? "location" : undefined}
            onClick={() => {
              if (fold.current) fold.current.open = false;
            }}
            className={cn(
              "flex min-h-11 items-center rounded-control py-1 pr-2.5 text-table lg:min-h-8",
              i.sub ? "pl-6 text-fg-muted" : "pl-2.5",
              active === i.id ? "bg-wash-strong font-bold text-fg" : "hover:bg-wash hover:text-fg",
            )}
          >
            {i.label}
          </a>
        </li>
      ))}
    </ul>
  );

  return (
    <>
      <nav
        aria-label="On this page"
        className="sticky top-[calc(var(--topbar-h)+1.5rem)] mt-9 -ml-2.5 hidden max-h-[calc(100dvh-var(--topbar-h)-3rem)] self-start overflow-y-auto lg:block"
      >
        {links}
      </nav>
      <details ref={fold} className="group/toc mt-6 border-y border-line-strong lg:hidden">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between font-bold [&::-webkit-details-marker]:hidden">
          On this page
          <ChevronDown className="size-5 text-fg-muted transition-transform group-open/toc:rotate-180" aria-hidden />
        </summary>
        <nav aria-label="On this page" className="-mx-2.5 pb-3">
          {links}
        </nav>
      </details>
    </>
  );
}
