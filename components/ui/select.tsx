"use client";

import * as Popover from "@radix-ui/react-popover";
import { Check, ChevronDown } from "lucide-react";
import { useId, useRef, useState } from "react";
import { cn } from "@/lib/ui";

/**
 * Single-choice dropdown. A native <select> opens as an OS menu laid over the control (on macOS it jumps to
 * line the current option up with the trigger), so this always opens below the trigger and stays on screen.
 */
export function Select<T extends string>({
  label,
  value,
  options,
  onChange,
  className,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const typed = useRef({ text: "", at: 0 });
  const id = useId();
  const current = options.find((o) => o.value === value);

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const items = [...e.currentTarget.querySelectorAll<HTMLButtonElement>("[role=option]")];
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    const to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: items.length - 1 }[e.key];
    if (to !== undefined) {
      e.preventDefault();
      items[(to + items.length) % items.length]?.focus();
      return;
    }
    // Typing jumps to the option that starts with it, as in a native list.
    if (e.key.length !== 1 || e.key === " " || e.metaKey || e.ctrlKey || e.altKey) return;
    const now = e.timeStamp;
    const text = (now - typed.current.at < 800 ? typed.current.text : "") + e.key.toLowerCase();
    typed.current = { text, at: now };
    items.find((el) => el.textContent?.toLowerCase().startsWith(text))?.focus();
  };

  return (
    <div className={cn("min-w-0", className)}>
      <span id={`${id}-label`} className="mb-1 block text-small text-fg-muted">
        {label}
      </span>
      <Popover.Root open={open} onOpenChange={setOpen}>
        <Popover.Trigger
          id={`${id}-trigger`}
          aria-labelledby={`${id}-label ${id}-trigger`}
          aria-haspopup="listbox"
          className="flex h-10 w-full min-w-0 items-center justify-between gap-2 rounded-control border border-line-strong bg-page px-3 text-table hover:border-fg-subtle"
        >
          <span className="truncate">{current?.label}</span>
          <ChevronDown className="size-4 shrink-0 text-fg-muted" aria-hidden />
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            align="start"
            sideOffset={4}
            collisionPadding={12}
            onOpenAutoFocus={(e) => {
              e.preventDefault();
              listRef.current?.querySelector<HTMLElement>("[aria-selected=true]")?.focus();
            }}
            className="z-50 flex max-h-[min(22rem,var(--radix-popover-content-available-height))] max-w-[calc(100vw-1.5rem)] min-w-(--radix-popover-trigger-width) flex-col rounded-control border border-line-strong bg-page shadow-popover"
          >
            <div
              ref={listRef}
              role="listbox"
              aria-labelledby={`${id}-label`}
              onKeyDown={onKeyDown}
              className="overflow-y-auto py-1"
            >
              {options.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  role="option"
                  aria-selected={o.value === value}
                  onClick={() => {
                    onChange(o.value);
                    setOpen(false);
                  }}
                  className="flex min-h-10 w-full items-center justify-between gap-3 px-3 py-1.5 text-left text-table hover:bg-wash focus-visible:bg-accent-wash focus-visible:outline-none"
                >
                  {o.label}
                  <Check className={cn("size-4 shrink-0 text-accent", o.value !== value && "invisible")} aria-hidden />
                </button>
              ))}
            </div>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}
