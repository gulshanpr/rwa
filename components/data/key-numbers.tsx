import Link from "next/link";
import { cn } from "@/lib/ui";

export interface KeyNumber {
  label: string;
  /** Missing when it isn't known. Never "$0" for something we couldn't read. */
  value?: string;
  note?: string;
  /** The page that explains it. */
  href?: string;
}

/** The numbers worth knowing first, in a plain grid: what it is, how much, and what that means. */
export function KeyNumbers({ items, className }: { items: KeyNumber[]; className?: string }) {
  return (
    <dl className={cn("grid grid-cols-2 gap-x-6 md:grid-cols-4 md:gap-x-8", className)}>
      {items.map((n) => (
        <div key={n.label} className="relative flex flex-col border-t border-line pt-2.5 pb-5">
          <dt className="text-small text-fg-muted">
            {n.href ? (
              <Link
                href={n.href}
                className="underline decoration-line-strong underline-offset-3 after:absolute after:inset-0 hover:text-accent hover:decoration-current"
              >
                {n.label}
              </Link>
            ) : (
              n.label
            )}
          </dt>
          <dd className="mt-1 text-[22px] leading-[28px] font-bold">{n.value ?? "Not known"}</dd>
          {n.note && <dd className="mt-0.5 text-small text-fg-muted">{n.note}</dd>}
        </div>
      ))}
    </dl>
  );
}
