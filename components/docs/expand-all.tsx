"use client";

import { useState } from "react";

/** Opens or closes every folded part of the article at once. */
export function ExpandAll({ id, children }: { id?: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const toggle = () => {
    const all = [...document.querySelectorAll<HTMLDetailsElement>("article details")];
    const next = all.some((d) => !d.open);
    all.forEach((d) => (d.open = next));
    setOpen(next);
  };
  return (
    <div id={id} className="mb-4 flex flex-wrap items-baseline justify-between gap-x-6">
      <p className="m-0!">{children}</p>
      <button type="button" onClick={toggle} className="link min-h-10 text-table">
        {open ? "Close them all" : "Open them all"}
      </button>
    </div>
  );
}
