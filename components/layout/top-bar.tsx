"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { SearchIndex } from "@/lib/profile";
import { SITE } from "@/lib/site";
import { cn } from "@/lib/ui";
import { CommandSearch } from "./command-search";
import { LogoMark } from "./logo";
import { isCurrent, NAV } from "./nav";

export function TopBar({ searchItems }: { searchItems: SearchIndex }) {
  const pathname = usePathname();
  return (
    <header className="bg-band text-white md:sticky md:top-0 md:z-40 [&_:focus-visible]:outline-white">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-x-4 px-4 md:h-(--topbar-h) md:flex-nowrap md:gap-x-7 md:px-6 lg:px-8">
        <Link href="/" className="flex h-14 shrink-0 items-center gap-2.5 md:h-full">
          <LogoMark className="size-6" gap="var(--band)" />
          <span className="text-[18px] font-bold tracking-[-0.01em]">{SITE.name}</span>
        </Link>
        <nav aria-label="Main" className="order-last -mx-1 basis-full md:order-none md:mx-0 md:h-full md:basis-auto">
          <ul className="flex h-full justify-between md:justify-start md:gap-1">
            {NAV.map((item) => {
              const current = isCurrent(pathname, item);
              return (
                <li key={item.href} className="h-full">
                  <Link
                    href={item.href}
                    aria-current={current ? "page" : undefined}
                    className={cn(
                      "flex h-11 items-center border-b-[3px] px-1 text-table transition-colors md:h-full md:border-t-[3px] md:border-t-transparent md:px-2.5 md:text-body",
                      current
                        ? "border-b-white text-white"
                        : "border-b-transparent text-band-muted hover:border-b-band-muted hover:text-white",
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="flex min-w-0 flex-1 justify-end">
          <CommandSearch items={searchItems} />
        </div>
      </div>
    </header>
  );
}
