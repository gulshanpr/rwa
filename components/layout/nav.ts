/** The whole site, in four links. Everything else hangs off an asset. */
export const NAV = [
  { label: "Assets", href: "/", under: ["/assets"] },
  { label: "Compare", href: "/screener", under: [] },
  { label: "Alerts", href: "/alerts", under: [] },
  { label: "How we rate", href: "/methodology", under: [] },
] as const;

export function isCurrent(pathname: string, item: (typeof NAV)[number]): boolean {
  if (pathname === item.href) return true;
  return [item.href === "/" ? null : item.href, ...item.under].some((p) => p !== null && pathname.startsWith(`${p}/`));
}
