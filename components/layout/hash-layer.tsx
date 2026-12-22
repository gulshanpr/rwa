"use client";

import { useEffect } from "react";
import { goToHash } from "@/lib/go-to-hash";

/** Follows every plain link to a part of the same page (`#exit`), so that Back works afterwards. */
export function HashLayer() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[href^="#"]') : null;
      if (!link) return;
      e.preventDefault();
      goToHash(link.hash);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);
  return null;
}
