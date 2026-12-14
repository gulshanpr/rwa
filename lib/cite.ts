// How to cite a page. No server imports: the "Cite this page" card is a client component.

/** `RWABeat, "BUIDL risk profile: Control", framework v1.0, facts checked through 30 Oct 2026. https://…` */
export function citationText({
  site,
  title,
  version,
  checkedThrough,
  url,
}: {
  site: string;
  title: string;
  version: string;
  checkedThrough?: string;
  url: string;
}): string {
  return `${site}, "${title}", framework ${version}${checkedThrough ? `, facts checked through ${checkedThrough}` : ""}. ${url}`;
}

/** "BUIDL risk profile" for the overview, "BUIDL risk profile: Control" for a tab. */
export function assetPageTitle(ticker: string, tabTitle?: string): string {
  return tabTitle ? `${ticker} risk profile: ${tabTitle}` : `${ticker} risk profile`;
}
