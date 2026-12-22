"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

interface Tip {
  title: string;
  lines: string[];
  /** Center of the trigger, and its top and bottom edges, in viewport pixels. */
  x: number;
  top: number;
  bottom: number;
}

const MARGIN = 8;

function read(el: Element): Tip {
  const [title, ...lines] = (el.getAttribute("data-tip") ?? "").split("\n");
  const r = el.getBoundingClientRect();
  return { title, lines, x: r.left + r.width / 2, top: r.top, bottom: r.bottom };
}

/**
 * One tooltip for the whole page. Any element with `data-tip` shows it on hover, keyboard focus or touch, so
 * charts and tables can stay server-rendered. The first line is the title. Everything a tip says must also be
 * readable without it: in the element's own label, or next to it.
 */
export function TipLayer() {
  const [tip, setTip] = useState<Tip | null>(null);
  const [place, setPlace] = useState<{ left: number; top: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let trigger: Element | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const show = (el: Element) => {
      clearTimeout(timer);
      if (trigger === el) return;
      trigger = el;
      setTip(read(el));
    };
    const hide = () => {
      clearTimeout(timer);
      if (!trigger) return;
      trigger = null;
      setTip(null);
    };
    const find = (t: EventTarget | null) => (t instanceof Element ? t.closest("[data-tip]") : null);

    const onOver = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      // Moving onto the tooltip itself keeps it open, so long text can be read or selected.
      if (e.target instanceof Node && box.current?.contains(e.target)) return clearTimeout(timer);
      const el = find(e.target);
      if (el) show(el);
      else if (trigger) {
        clearTimeout(timer);
        timer = setTimeout(hide, 100);
      }
    };
    const onFocus = (e: FocusEvent) => {
      const el = find(e.target);
      if (el && e.target instanceof Element && e.target.matches(":focus-visible")) show(el);
      else hide();
    };
    const onTouch = (e: PointerEvent) => {
      if (e.pointerType !== "touch") return;
      const el = find(e.target);
      // A tap on a link follows it; on anything else it toggles the tip.
      if (el && el !== trigger && !el.closest("a[href]")) show(el);
      else hide();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") hide();
    };

    document.addEventListener("pointerover", onOver);
    document.addEventListener("pointerdown", onTouch);
    document.addEventListener("focusin", onFocus);
    document.addEventListener("focusout", hide);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", hide, { capture: true, passive: true });
    window.addEventListener("resize", hide);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("pointerover", onOver);
      document.removeEventListener("pointerdown", onTouch);
      document.removeEventListener("focusin", onFocus);
      document.removeEventListener("focusout", hide);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", hide, { capture: true });
      window.removeEventListener("resize", hide);
    };
  }, []);

  // Measured before paint: above the trigger when there is room, and never off the side of the screen.
  useLayoutEffect(() => {
    const el = box.current;
    if (!tip || !el) return setPlace(null);
    const { width, height } = el.getBoundingClientRect();
    const left = Math.min(Math.max(tip.x - width / 2, MARGIN), document.documentElement.clientWidth - width - MARGIN);
    const above = tip.top - height - MARGIN;
    setPlace({ left, top: above >= MARGIN ? above : tip.bottom + MARGIN });
  }, [tip]);

  if (!tip) return null;
  return (
    <div
      ref={box}
      aria-hidden
      style={place ?? { left: 0, top: 0, visibility: "hidden" }}
      className="fixed z-50 w-max max-w-[min(20rem,calc(100vw-1rem))] rounded-control bg-band px-3 py-2 text-small text-white shadow-popover"
    >
      <p className={tip.lines.length > 0 ? "font-bold" : undefined}>{tip.title}</p>
      {tip.lines.map((l) => (
        <p key={l} className="nums text-band-muted">
          {l}
        </p>
      ))}
    </div>
  );
}
