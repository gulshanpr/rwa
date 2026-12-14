import { explorerTx } from "../chains";
import { RISK_WORD } from "../ui";
import type { CategoryResult, Finding } from "../framework/types";
import type { Chain } from "../schema/asset";
import type { Disclosed, Source } from "../schema/sourced";

// Small Markdown writers for the agent-readable copies of the site (lib/agents).

/** A URL safe inside `[text](url)`. */
function href(url: string): string {
  return url.replace(/ /g, "%20").replace(/\(/g, "%28").replace(/\)/g, "%29");
}

export function link(text: string, url: string): string {
  return `[${text.replace(/[[\]]/g, "")}](${href(url)})`;
}

/** Text for a table cell: no pipes or line breaks. */
function cell(value: unknown): string {
  const s = String(value ?? "")
    .replace(/\|/g, "\\|")
    .replace(/\s*\n\s*/g, " ")
    .trim();
  return s || "—";
}

export function table(head: string[], rows: unknown[][]): string {
  return [
    `| ${head.map(cell).join(" | ")} |`,
    `| ${head.map(() => "---").join(" | ")} |`,
    ...rows.map((r) => `| ${r.map(cell).join(" | ")} |`),
  ].join("\n");
}

/** `- **Label:** value` lines. Rows with an undefined value are left out. */
export function facts(rows: [label: string, value: string | undefined][]): string {
  return rows
    .filter((r): r is [string, string] => r[1] !== undefined)
    .map(([label, value]) => `- **${label}:** ${value}`)
    .join("\n");
}

export function sourceUrl(source: Source, chain: Chain = "ethereum"): string | undefined {
  return source.url ?? (source.tx ? explorerTx(chain, source.tx) : undefined);
}

/** " ([source](url), checked 2026-10-05)", appended to a sourced value. */
export function cite(source: Source | undefined, chain?: Chain): string {
  if (!source) return "";
  const url = sourceUrl(source, chain);
  return ` (${url ? `${link("source", url)}, ` : ""}checked ${source.checkedAt})`;
}

/** A sentence with its source before the final period: "Text ([source](url), checked …)." */
export function withCite(text: string, source: Source | undefined): string {
  const c = cite(source);
  if (!c) return text;
  const m = text.match(/^([\s\S]*?)([.!?])$/);
  return m ? `${m[1]}${c}${m[2]}` : `${text}${c}`;
}

export function disclosed<T>(item: Disclosed<T>, render: (value: T) => string = String): string {
  if (item.status === "public") return `${render(item.value)}${cite(item.source)}`;
  if (item.status === "not_public")
    return `Not public (searched ${item.searchedAt}${item.note ? `; ${item.note}` : ""})`;
  return `Not found${item.note ? ` (${item.note})` : ""}`;
}

export const yesNo = (v: boolean) => (v ? "Yes" : "No");

/** "Green", "Unverified (at least yellow)", "Not assessed". */
export function ratingText(r: Pick<CategoryResult, "rating" | "floor">): string {
  if (r.rating === "unverified" && r.floor && r.floor !== "green") return `Unverified (at least ${r.floor})`;
  return RISK_WORD[r.rating];
}

/** A finding's color as a word, so the rating survives without the colored dot. */
export function findingText(f: Finding): string {
  return f.color === "unknown" ? `Unverified (not public; could be ${f.worstCase ?? "red"})` : RISK_WORD[f.color];
}

/** YAML front matter. Values are JSON strings, which YAML reads as-is; undefined values are left out. */
export function frontMatter(fields: Record<string, string | undefined>): string {
  const lines = Object.entries(fields)
    .filter((f): f is [string, string] => f[1] !== undefined)
    .map(([k, v]) => `${k}: ${JSON.stringify(v)}`);
  return ["---", ...lines, "---"].join("\n");
}

/** Blank lines between blocks, empty blocks dropped. */
export function blocks(...parts: (string | false | undefined | null)[]): string {
  return parts
    .filter((p): p is string => Boolean(p && p.trim()))
    .map((p) => p.trim())
    .join("\n\n");
}
