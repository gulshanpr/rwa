"use client";

import { useEffect, useState } from "react";
import { Segmented } from "@/components/ui/segmented";

/**
 * One panel per chain, one shown at a time. A link to an account (`#addr-0x…`, as search makes them) switches to
 * its chain, unfolds whatever it sits in and scrolls to it.
 */
export function ChainPanels({ chains }: { chains: { id: string; label: string; panel: React.ReactNode }[] }) {
  const [current, setCurrent] = useState(chains[0]?.id);

  useEffect(() => {
    const reveal = () => {
      const target = document.getElementById(window.location.hash.slice(1));
      const panel = target?.closest<HTMLElement>("[data-chain]");
      if (!target || !panel?.dataset.chain) return;
      setCurrent(panel.dataset.chain);
      for (let d = target.closest("details"); d; d = d.parentElement?.closest("details") ?? null) d.open = true;
      requestAnimationFrame(() => target.scrollIntoView({ block: "center" }));
    };
    reveal();
    window.addEventListener("hashchange", reveal);
    return () => window.removeEventListener("hashchange", reveal);
  }, []);

  return (
    <>
      {chains.length > 1 && (
        <div className="-mx-4 mb-5 scroll-x px-4 md:mx-0 md:px-0">
          <Segmented
            label="Chain"
            value={current}
            onChange={setCurrent}
            options={chains.map((c) => ({ value: c.id, label: c.label }))}
          />
        </div>
      )}
      {chains.map((c) => (
        <div key={c.id} data-chain={c.id} hidden={c.id !== current}>
          {c.panel}
        </div>
      ))}
    </>
  );
}
