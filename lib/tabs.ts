// Asset page tabs, shared by the tab bar, page metadata, the sitemap and the Markdown copies.
// No server imports: the tab bar is a client component.

/** In display order: the overview, the seven risk categories, then supporting data. */
export const ASSET_TABS = [
  { id: "overview", label: "Overview", title: "Overview" },
  { id: "underlying", label: "Underlying", title: "Underlying Asset" },
  { id: "legal", label: "Legal", title: "Legal Claim" },
  { id: "counterparties", label: "Counterparties", title: "Counterparties" },
  { id: "control", label: "Control", title: "Control" },
  { id: "transparency", label: "Transparency", title: "Transparency" },
  { id: "pricing", label: "Pricing", title: "Pricing" },
  { id: "exit", label: "Exit", title: "Exit" },
  { id: "defi", label: "DeFi exposure", title: "DeFi exposure" },
  { id: "history", label: "History", title: "History" },
  { id: "sources", label: "Sources", title: "Sources" },
] as const;

export type TabId = (typeof ASSET_TABS)[number]["id"];

export const TAB_TITLES = Object.fromEntries(ASSET_TABS.map((t) => [t.id, t.title])) as Record<TabId, string>;

export function assetPath(slug: string, tab: TabId = "overview"): string {
  return tab === "overview" ? `/assets/${slug}` : `/assets/${slug}/${tab}`;
}
