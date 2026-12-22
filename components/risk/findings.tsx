import Link from "next/link";
import { Address, type AddressKind } from "@/components/data/address";
import { SourceLink } from "@/components/data/source-link";
import { More, Section } from "@/components/ui/section";
import { CHAINS } from "@/lib/chains";
import { CATEGORY_LABELS, CATEGORY_QUESTIONS, type CategoryResult, type Finding } from "@/lib/framework/types";
import { categoryAnchor } from "@/lib/sections";
import { findingVisual, listOf, plural, RISK_WORD } from "@/lib/ui";
import { Mark, RatingTag } from "./mark";

/** Longer lists fold after this many, worst first. */
const SHOWN = 8;

/** "2 problems", "1 unknown", "3 weaknesses". */
export function countFindings(findings: Finding[], passed = true): string[] {
  const n = (color: Finding["color"]) => findings.filter((f) => f.color === color).length;
  const parts = [
    n("red") > 0 && plural(n("red"), "problem"),
    n("unknown") > 0 && plural(n("unknown"), "unknown"),
    n("yellow") > 0 && plural(n("yellow"), "weakness", "weaknesses"),
    passed && n("green") > 0 && `${plural(n("green"), "check")} passed`,
  ];
  return parts.filter((p) => p !== false);
}

/** Top of every risk page: which risk, how it is rated, and the question it answers. */
export function RiskHeader({ result }: { result: CategoryResult }) {
  // A red, yellow or unverified headline repeats the first finding, which is right below.
  const headline = result.findings.some((f) => f.text === result.headline) ? undefined : result.headline;
  return (
    <header className="mb-8">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h2 className="text-title">{CATEGORY_LABELS[result.category]}</h2>
        <RatingTag result={result} />
      </div>
      <p className="mt-1.5 max-w-[60ch] text-[18px] leading-[27px] text-fg-muted">
        {CATEGORY_QUESTIONS[result.category]}
      </p>
      {headline && <p className="mt-3 max-w-[60ch] text-[18px] leading-[27px]">{headline}</p>}
    </header>
  );
}

/** Every check behind a rating, worst first, each with its evidence. */
export function Findings({
  result,
  holderName,
}: {
  result: CategoryResult;
  /** Curated name of an address, for findings about an account. */
  holderName?: (address: string) => string | undefined;
}) {
  const { findings } = result;
  const allPassed = findings.length > 0 && findings.every((f) => f.color === "green");
  const rest = findings.length > SHOWN + 1 ? findings.slice(SHOWN) : [];
  const first = rest.length > 0 ? findings.slice(0, SHOWN) : findings;
  return (
    <Section
      level={3}
      title={allPassed ? `All ${plural(findings.length, "check")} passed` : listOf(countFindings(findings))}
      aside={
        <Link href={`/methodology#${categoryAnchor(result.category)}`} className="link mt-0.5 text-table">
          How we rate this
        </Link>
      }
    >
      <FindingList findings={first} holderName={holderName} />
      {rest.length > 0 && (
        <More label={`Show ${rest.length} more: ${listOf(countFindings(rest))}`}>
          <FindingList findings={rest} holderName={holderName} />
        </More>
      )}
    </Section>
  );
}

function FindingList({
  findings,
  holderName,
}: {
  findings: Finding[];
  holderName?: (address: string) => string | undefined;
}) {
  return (
    <ul className="border-t border-line first:-mt-1 first:border-t-0">
      {findings.map((f) => (
        <li key={f.id} className="flex items-start gap-3 border-b border-line py-2.5">
          <Mark rating={findingVisual(f)} className="mt-1" />
          <div className="min-w-0 flex-1">
            <p>
              <span className="sr-only">{f.color === "unknown" ? "Not public" : RISK_WORD[f.color]}: </span>
              {f.text}
            </p>
            <Holders finding={f} holderName={holderName} />
          </div>
          {f.source && <SourceLink source={f.source} className="mt-[3px]" />}
        </li>
      ))}
    </ul>
  );
}

/** Who a finding is about: the account when there is one, otherwise how many. The table below lists them all. */
function Holders({ finding, holderName }: { finding: Finding; holderName?: (address: string) => string | undefined }) {
  const { holders } = finding;
  if (!holders?.length) return null;
  const chains = [...new Set(holders.map((h) => h.chain))];
  const addresses = new Set(holders.map((h) => h.address.toLowerCase()));
  if (addresses.size === 1) {
    const [h] = holders;
    return (
      <Address
        address={h.address}
        chain={h.chain}
        kind={h.kind as AddressKind}
        name={holderName?.(h.address) ?? h.label}
        className="text-small text-fg-muted"
      />
    );
  }
  return (
    <p className="text-small text-fg-muted">
      {plural(addresses.size, "account")} on{" "}
      {chains.length > 3 ? `${chains.length} chains` : listOf(chains.map((c) => CHAINS[c].name))}
    </p>
  );
}
