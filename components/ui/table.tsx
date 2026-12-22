import { cn } from "@/lib/ui";

type Align = "left" | "right" | "center";
const ALIGN: Record<Align, string> = { left: "text-left", right: "nums md:text-right", center: "md:text-center" };

/**
 * Rules and space, no box. On a phone, where the columns don't fit, each row becomes a record: its name, then every
 * value under the name of its column (`label` on Td). In between, a table that is too wide scrolls inside itself.
 */
export function Table({
  children,
  label,
  className,
}: {
  children: React.ReactNode;
  /** What the table lists, for screen readers. */
  label: string;
  className?: string;
}) {
  return (
    <div className={cn("md:scroll-x", className)}>
      <table
        aria-label={label}
        className="w-full border-collapse text-table max-md:block max-md:border-t max-md:border-line max-md:[&>tbody]:block max-md:[&>thead]:hidden"
      >
        {children}
      </table>
    </div>
  );
}

export function Th({
  children,
  align = "left",
  className,
  ...rest
}: { align?: Align; className?: string } & Omit<React.ComponentProps<"th">, "align">) {
  return (
    <th
      scope="col"
      className={cn(
        "border-b border-line-strong py-2 pr-4 align-bottom text-small font-normal text-fg-muted last:pr-0",
        ALIGN[align],
        className,
      )}
      {...rest}
    >
      {children}
    </th>
  );
}

export function Td({
  children,
  label,
  align = "left",
  className,
  ...rest
}: {
  /** The name of its column, shown above the value on phones. */
  label: string;
  align?: Align;
  className?: string;
} & Omit<React.ComponentProps<"td">, "align">) {
  return (
    <td
      className={cn(
        "align-top wrap-break-word max-md:min-w-0 max-md:text-left md:border-b md:border-line md:py-2.5 md:pr-4 md:last:pr-0",
        ALIGN[align],
        className,
      )}
      {...rest}
    >
      <span className="block text-small text-fg-muted md:hidden">{label}</span>
      {children}
    </td>
  );
}

/** The cell that names its row. */
export function RowTh({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <th
      scope="row"
      className={cn(
        "text-left align-top font-normal wrap-break-word max-md:col-span-2 max-md:min-w-0 md:border-b md:border-line md:py-2.5 md:pr-4",
        className,
      )}
    >
      {children}
    </th>
  );
}

export function Tr({ children, className, id }: { children: React.ReactNode; className?: string; id?: string }) {
  return (
    <tr
      id={id}
      className={cn(
        "target:bg-accent-wash max-md:grid max-md:grid-cols-2 max-md:gap-x-6 max-md:gap-y-2.5 max-md:border-b max-md:border-line max-md:py-3.5",
        className,
      )}
    >
      {children}
    </tr>
  );
}
