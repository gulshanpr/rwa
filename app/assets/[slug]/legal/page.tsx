import { notFound } from "next/navigation";
import { disclosed, Facts } from "@/components/data/facts";
import { RiskHeader } from "@/components/risk/findings";
import { Pair, Section, Sections } from "@/components/ui/section";
import { tabMetadata } from "@/lib/asset-meta";
import { getProfile, nameOf } from "@/lib/profile";

export const generateMetadata = tabMetadata("Legal claim");

/** What the Legal claim category will rate once a legal reviewer joins (framework.md §2). */
const QUESTIONS: [question: string, why: string][] = [
  ["Is the structure safe if the issuer fails?", "A regulated fund, a separate company, or the issuer's own promise."],
  ["What is the token, legally?", "A fund share, a debt note, or a claim under a contract."],
  ["Does the token prove ownership?", "Or is the official record kept somewhere else?"],
  ["Which country's courts decide?", "And would they recognize someone who only holds the token?"],
  ["Can anyone act for holders?", "An independent trustee or board."],
  ["Is it regulated?", "Both the product and the company that issues it."],
];

export default async function LegalPage({ params }: PageProps<"/assets/[slug]/legal">) {
  const { slug } = await params;
  const profile = (await getProfile(slug)) ?? notFound();
  const { asset, rating } = profile;
  const { legal } = asset;
  const entity = (s: string) => nameOf(profile, s);

  return (
    <>
      <RiskHeader result={rating.categories.legal} />
      <Sections>
        <Pair>
          <Section level={3} title="Legal structure">
            <Facts
              items={[
                { label: "Issuer", value: entity(asset.issuer) },
                disclosed("Legal form", legal.vehicleType),
                disclosed("Jurisdiction", legal.jurisdiction),
                disclosed("If the issuer fails", legal.insolvency),
              ]}
            />
          </Section>
          <Section level={3} title="Public records">
            <Facts
              items={[
                disclosed("Company ID (LEI)", legal.lei, (v) => (
                  <a
                    href={`https://search.gleif.org/#/record/${v}`}
                    target="_blank"
                    rel="noreferrer"
                    className="link font-mono text-small"
                  >
                    {v}
                  </a>
                )),
                disclosed("SEC filings", legal.secFilings, (v) => (
                  <>
                    Form {v.forms.join(", ")}
                    <span className="block text-small text-fg-muted">
                      <a
                        href={`https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=${v.cik}`}
                        target="_blank"
                        rel="noreferrer"
                        className="link"
                      >
                        CIK {v.cik}
                      </a>
                    </span>
                  </>
                )),
                disclosed("Offering document", legal.offeringDocument),
                disclosed("Audited accounts", legal.auditedFinancials),
                disclosed("Transfer agent", asset.counterparties.transferAgent, entity),
              ]}
            />
          </Section>
        </Pair>

        <Section
          level={3}
          title="What a review will answer"
          intro="We won't rate this until a qualified legal reviewer joins. Stage 1 needs the first answer, and Stage 2 needs an independent trustee."
        >
          <ol className="grid gap-x-12 md:grid-cols-2">
            {QUESTIONS.map(([question, why]) => (
              <li key={question} className="border-t border-line py-3">
                <p className="font-bold">{question}</p>
                <p className="text-table text-fg-muted">{why}</p>
              </li>
            ))}
          </ol>
        </Section>
      </Sections>
    </>
  );
}
