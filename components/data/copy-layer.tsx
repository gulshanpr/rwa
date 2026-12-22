"use client";

import posthog from "posthog-js";
import { useEffect, useState } from "react";

/** One handler for every copy button on the page, so addresses can stay server-rendered. */
export function CopyLayer() {
  const [said, setSaid] = useState("");

  useEffect(() => {
    const onClick = async (e: MouseEvent) => {
      const button = e.target instanceof Element ? e.target.closest<HTMLElement>("[data-copy]") : null;
      if (!button?.dataset.copy) return;
      await navigator.clipboard.writeText(button.dataset.copy);
      posthog.capture("address_copied", { chain: button.dataset.chain, address_kind: button.dataset.kind });
      button.dataset.copied = "";
      setSaid("Address copied");
      setTimeout(() => {
        delete button.dataset.copied;
        setSaid("");
      }, 1500);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return (
    <span role="status" className="sr-only">
      {said}
    </span>
  );
}
