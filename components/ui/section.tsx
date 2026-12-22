import { cn } from "@/lib/ui";

/** Page title and the sentence under it. */
export function PageTitle({ title, children }: { title: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="pt-8 pb-7 md:pt-10 md:pb-8">
      <h1 className="text-h1 text-balance">{title}</h1>
      {children && (
        <div className="mt-2 max-w-[68ch] text-[18px] leading-[28px] text-balance text-fg-muted">{children}</div>
      )}
    </div>
  );
}

/** A titled part of a page: a heavy rule, a heading, and what belongs to it. */
export function Section({
  title,
  intro,
  aside,
  id,
  level = 2,
  children,
  className,
}: {
  title: React.ReactNode;
  /** One or two sentences on what the reader is looking at. */
  intro?: React.ReactNode;
  /** Controls or a link on the title's line. */
  aside?: React.ReactNode;
  id?: string;
  /** Heading level: 3 inside a page section that has its own h2. */
  level?: 2 | 3;
  children?: React.ReactNode;
  className?: string;
}) {
  const Heading = level === 3 ? "h3" : "h2";
  return (
    <section id={id} className={cn("min-w-0 border-t-2 border-fg pt-3", className)}>
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
        <Heading className="min-w-0 text-h2 text-balance">{title}</Heading>
        {aside}
      </div>
      {intro && <div className="mt-1 max-w-[68ch] text-table text-fg-muted">{intro}</div>}
      {children && <div className="mt-4">{children}</div>}
    </section>
  );
}

/** Sections of a page, evenly spaced. */
export function Sections({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("grid grid-cols-[minmax(0,1fr)] gap-y-12", className)}>{children}</div>;
}

/** Two sections side by side when there is room. */
export function Pair({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("grid grid-cols-[minmax(0,1fr)] gap-x-10 gap-y-12 md:grid-cols-2 lg:gap-x-12", className)}>
      {children}
    </div>
  );
}

/** Folds the long tail of a list away. Opens in place; the count says what is inside. */
export function More({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    // A link to something inside opens it, in some browsers before React gets here.
    <details suppressHydrationWarning className={cn("group/more", className)}>
      <summary className="link flex min-h-11 w-fit cursor-pointer list-none items-center text-table group-open/more:hidden [&::-webkit-details-marker]:hidden">
        {label}
      </summary>
      {children}
    </details>
  );
}
