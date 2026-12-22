import { ChevronRight } from "lucide-react";
import { SeverityMark } from "@/components/alerts/severity";
import { Mark } from "@/components/risk/mark";
import { STAGE_NAMES } from "@/components/risk/stages";
import { SEVERITY_LABELS } from "@/lib/alerts";
import type { Stage } from "@/lib/framework/stages";
import { CATEGORY_LABELS, CATEGORY_QUESTIONS, type CategoryId } from "@/lib/framework/types";
import type { AlertSeverity } from "@/lib/schema/live";
import { categoryAnchor } from "@/lib/sections";
import { RISK_WORD, type RiskVisual } from "@/lib/ui";

// Building blocks for app/methodology/page.mdx. The page's own list and heading styles are unlayered, so what
// differs here is marked important.

/** What we do, in order. Each step leads to the part of the page about it. */
export function Steps({ children }: { children: React.ReactNode }) {
  return <ol className="my-5! list-none! border-t border-line pl-0!">{children}</ol>;
}

export function Step({
  n,
  title,
  href,
  children,
}: {
  n: number;
  title: string;
  href: string;
  children: React.ReactNode;
}) {
  return (
    <li className="m-0! grid grid-cols-[1.75rem_minmax(0,1fr)] border-b border-line py-3">
      <span className="font-bold text-fg-muted">{n}</span>
      <span>
        <a href={href} className="font-bold">
          {title}
        </a>
        <span className="block text-table text-fg-muted">{children}</span>
      </span>
    </li>
  );
}

/** Two columns of a definition: the term, and what it means. */
function Row({ term, children }: { term: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="grid gap-x-6 border-b border-line py-2.5 sm:grid-cols-[10.5rem_minmax(0,1fr)]">
      <dt className="font-bold">{term}</dt>
      <dd className="text-table leading-6 text-fg-muted">{children}</dd>
    </div>
  );
}

const MEANINGS: { rating: RiskVisual; meaning: string }[] = [
  { rating: "green", meaning: "No known problem of this kind." },
  { rating: "yellow", meaning: "A weakness worth knowing about." },
  { rating: "red", meaning: "A serious problem: it can cause a loss, or stop holders getting out." },
  {
    rating: "unverified",
    meaning: "A fact isn't public, and it could make things worse. We show the worst color we could confirm.",
  },
  { rating: "not-assessed", meaning: "Not rated yet. Only the legal claim, until a legal reviewer joins." },
];

export function RatingMeanings() {
  return (
    <dl className="my-5 border-t border-line">
      {MEANINGS.map((m) => (
        <Row
          key={m.rating}
          term={
            <span className="inline-flex items-center gap-2">
              <Mark rating={m.rating} />
              {RISK_WORD[m.rating]}
            </span>
          }
        >
          {m.meaning}
        </Row>
      ))}
    </dl>
  );
}

/**
 * One risk's full rules, folded under its name and question. A native <details>: opened by a click, by
 * find-in-page, and by a link to its heading (Contents helps the browsers that don't).
 */
export function Category({ id, children }: { id: CategoryId; children: React.ReactNode }) {
  return (
    <details className="group/cat border-b border-line [:not(details)+&]:border-t">
      <summary className="flex cursor-pointer list-none items-start gap-2.5 py-3 hover:bg-wash [&::-webkit-details-marker]:hidden">
        <ChevronRight
          className="mt-1 size-4 shrink-0 text-fg-muted transition-transform group-open/cat:rotate-90"
          aria-hidden
        />
        <span>
          <h3 id={categoryAnchor(id)} className="m-0!">
            {CATEGORY_LABELS[id]}
          </h3>
          <span className="block text-table text-fg-muted">{CATEGORY_QUESTIONS[id]}</span>
        </span>
      </summary>
      <div className="pt-1 pb-3 sm:pl-6.5">{children}</div>
    </details>
  );
}

/** What makes a risk green, yellow or red. Always in that order. */
export function Rules({ children }: { children: React.ReactNode }) {
  return <div className="mb-5 border-t border-line">{children}</div>;
}

const COMBINE = { all: "All of these", any: "Any of these" };

export function Rule({
  tone,
  needs,
  children,
}: {
  tone: "green" | "yellow" | "red";
  /** Whether every line has to be true, or one is enough. */
  needs?: keyof typeof COMBINE;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-x-6 gap-y-1 border-b border-line py-3 sm:grid-cols-[7rem_minmax(0,1fr)] [&_li]:my-1! [&_p]:mb-0! [&_ul]:mb-0!">
      <p className="flex items-center gap-2 self-start font-bold">
        <Mark rating={tone} />
        {RISK_WORD[tone]}
      </p>
      <div className="text-table leading-6">
        {needs && <p className="text-fg-muted">{COMBINE[needs]}:</p>}
        {children}
      </div>
    </div>
  );
}

/** What a stage asks for, as a Markdown list. */
export function StageRules({ stage, children }: { stage: Stage; children: React.ReactNode }) {
  return (
    <>
      <h3>
        Stage {stage}: {STAGE_NAMES[stage]}
      </h3>
      {children}
    </>
  );
}

export function Severity({ level }: { level: AlertSeverity }) {
  return (
    <span className="inline-flex items-center gap-2 font-bold whitespace-nowrap">
      <SeverityMark severity={level} />
      {SEVERITY_LABELS[level]}
    </span>
  );
}

/** Terms the site can't avoid. */
export function Words({ children }: { children: React.ReactNode }) {
  return <dl className="my-5 border-t border-line">{children}</dl>;
}

export function Word({ term, children }: { term: string; children: React.ReactNode }) {
  return <Row term={term}>{children}</Row>;
}
