export const SITE = {
  name: "RWABeat",
  tagline: "Independent risk profiles",
  description: "Independent, open-source risk profiles for tokenized real-world assets. Every fact sourced.",
  /** Public origin, no trailing slash. Canonical URLs, the sitemap and the Markdown copies are built on it. */
  url: (process.env.NEXT_PUBLIC_SITE_URL || process.env.SITE_URL || "https://rwabeat.fyi").replace(/\/+$/, ""),
  repoUrl: "https://github.com/gulshanpr/rwa",
  disclaimer:
    "RWABeat provides information for educational purposes only. It is not investment, legal, tax, or financial advice, and it is not a credit rating. Data may be incomplete or wrong; always verify with the linked primary sources. Each risk category describes one kind of risk and does not indicate overall safety.",
};

export function repoFileUrl(path: string): string {
  return `${SITE.repoUrl}/blob/main/${path}`;
}

export function repoNewIssueUrl(title: string): string {
  return `${SITE.repoUrl}/issues/new?title=${encodeURIComponent(title)}`;
}

/** "/assets/buidl" → "https://rwabeat.fyi/assets/buidl". */
export function absoluteUrl(path: string): string {
  return path === "/" ? `${SITE.url}/` : `${SITE.url}${path}`;
}

/** The Markdown copy of a page, for AI agents: "/assets/buidl" → "/assets/buidl.md", "/" → "/index.md". */
export function markdownPath(path: string): string {
  return path === "/" ? "/index.md" : `${path}.md`;
}
