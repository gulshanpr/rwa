import fs from "node:fs";
import path from "node:path";
import { CATEGORY_LABELS, CATEGORY_ORDER, CATEGORY_QUESTIONS, type CategoryId } from "../framework/types";
import { absoluteUrl } from "../site";
import { RATING_STATES, RISK_WORD } from "../ui";

// The methodology and changelog are MDX with a few layout components. These turn them into plain Markdown
// for AI agents. A component this file doesn't know fails the test in docs.test.ts, so the copy can't drift.

const read = (rel: string) => fs.readFileSync(path.join(/*turbopackIgnore: true*/ process.cwd(), rel), "utf8");

export const METHODOLOGY_FILE = "app/methodology/page.mdx";
export const CHANGELOG_FILE = "app/changelog/page.mdx";

const attr = (tag: string, name: string) =>
  tag
    .match(new RegExp(`${name}=(?:"([^"]*)"|\\{([^}]*)\\})`))
    ?.slice(1)
    .find((v) => v !== undefined);

/** "Underlying Asset" → "underlying-asset", the id the methodology heading gets. */
const anchor = (id: CategoryId) => CATEGORY_LABELS[id].toLowerCase().replace(/[^a-z0-9]+/g, "-");

const KINDS: Record<string, string> = { framework: "Framework", data: "Data", alerts: "Alerts", site: "Site" };

export function mdxToMarkdown(source: string, pagePath: string): string {
  let md = source
    // Page metadata export.
    .replace(/^export const metadata = [^\n]*\n/m, "")
    // UI-only hints.
    .replace(/<ExpandAll>[\s\S]*?<\/ExpandAll>\n?/g, "")
    .replace(/<Callout title="([^"]+)"[^>]*>\n?([\s\S]*?)\n?<\/Callout>/g, (_, title: string, body: string) =>
      body
        .trim()
        .split("\n")
        .map((line, i) => `> ${i === 0 ? `**${title}:** ` : ""}${line}`.trimEnd())
        .join("\n"),
    )
    .replace(/<\/?Steps>\n?/g, "")
    .replace(/<Step ([^>]*)>([\s\S]*?)<\/Step>/g, (_, a: string, body: string) => {
      const title = attr(a, "title");
      const href = attr(a, "href");
      return `${attr(a, "n")}. **${href ? `[${title}](${href})` : title}.** ${body.trim()}`;
    })
    .replace(/<RiskGrid \/>/g, () =>
      [
        ...CATEGORY_ORDER.map(
          (id) =>
            `- **[${CATEGORY_LABELS[id]}](#${anchor(id)})**${id === "legal" ? " (not assessed yet)" : ""}: ${CATEGORY_QUESTIONS[id]}`,
        ),
        "- **[Stages 0 to 2](#stages)**: across all seven, how much do you have to trust the issuer?",
      ].join("\n"),
    )
    .replace(/<RatingStates \/>/g, () =>
      RATING_STATES.map((s) => `- **${RISK_WORD[s.rating]}:** ${s.meaning}`).join("\n"),
    )
    .replace(
      /<Category id="(\w+)">/g,
      (_, id: CategoryId) => `### ${CATEGORY_LABELS[id]}\n\n*${CATEGORY_QUESTIONS[id]}*`,
    )
    .replace(/<\/Category>\n?/g, "")
    .replace(/<\/?Rules>\n?/g, "")
    .replace(
      /<Rule tone="(\w+)">([\s\S]*?)<\/Rule>/g,
      (_, tone: "green" | "yellow" | "red", body: string) => `- **${RISK_WORD[tone]}:** ${body.trim()}`,
    )
    .replace(/<StageStep ([^>]*)>/g, (_, a: string) => `### Stage ${attr(a, "stage")} · ${attr(a, "name")}`)
    .replace(/<\/StageStep>\n?/g, "")
    .replace(/<Severity level="(\w+)" \/>/g, (_, level: string) => level[0].toUpperCase() + level.slice(1))
    .replace(/<\/?Principles>\n?/g, "")
    .replace(
      /<Principle ([^>]*)>([\s\S]*?)<\/Principle>/g,
      (_, a: string, body: string) => `${attr(a, "n")}. **${attr(a, "title")}** ${body.trim()}`,
    )
    .replace(/<ChangelogEntry ([^>]*)>/g, (_, a: string) => {
      const version = attr(a, "version");
      return `## ${attr(a, "title")}\n\n*${attr(a, "date")} · ${KINDS[attr(a, "kind") ?? ""] ?? attr(a, "kind")}${version ? ` ${version}` : ""}*`;
    })
    .replace(/<\/ChangelogEntry>\n?/g, "");

  // Site links become absolute, so the copy works out of context; anchors point at the page they're on.
  md = md
    .replace(/\]\(#([^)]+)\)/g, (_, hash: string) => `](${absoluteUrl(pagePath)}#${hash})`)
    .replace(/\]\((\/[^)]*)\)/g, (_, href: string) => `](${absoluteUrl(href)})`);

  // Indented lines inside the components above.
  md = md.replace(/^ {2}(?=[-\d*])/gm, "");
  return `${md.replace(/\n{3,}/g, "\n\n").trim()}\n`;
}

export function methodologyMarkdown(): string {
  return mdxToMarkdown(read(METHODOLOGY_FILE), "/methodology");
}

export function changelogMarkdown(): string {
  return mdxToMarkdown(read(CHANGELOG_FILE), "/changelog");
}

export interface ChangelogEntry {
  date: string;
  kind: string;
  version?: string;
  title: string;
}

/** Newest first, as the file lists them. */
export function changelogEntries(source = read(CHANGELOG_FILE)): ChangelogEntry[] {
  return [...source.matchAll(/<ChangelogEntry ([^>]*)>/g)].map(([, a]) => ({
    date: attr(a, "date") ?? "",
    kind: attr(a, "kind") ?? "",
    version: attr(a, "version"),
    title: attr(a, "title") ?? "",
  }));
}
