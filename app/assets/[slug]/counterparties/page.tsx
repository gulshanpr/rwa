import { notFound } from "next/navigation";
import { Facts, notPublic, type Fact } from "@/components/data/facts";
import { SourceLink } from "@/components/data/source-link";
import { Findings, RiskHeader } from "@/components/risk/findings";
import { Mark } from "@/components/risk/mark";
import { MoneyFlow } from "@/components/risk/money-flow";
import { Section, Sections } from "@/components/ui/section";
import { RowTh, Table, Td, Th, Tr } from "@/components/ui/table";
import { tabMetadata } from "@/lib/asset-meta";
import { RAIL_LABELS } from "@/lib/framework/counterparties";
import type { Finding, Rating } from "@/lib/framework/types";
import { getProfile, nameOf } from "@/lib/profile";
import type { Role } from "@/lib/schema/asset";
import { findingVisual, listOf } from "@/lib/ui";

export const generateMetadata = tabMetadata("Counterparties");

type RoleKey = "custodian" | "fundAdministrator" | "auditor" | "transferAgent";
const ROLES: { role: Role; key: RoleKey; label: string; does: string }[] = [
  { role: "custodian", key: "custodian", label: "Custodian", does: "Holds the assets" },
  {
    role: "fund-administrator",
    key: "fundAdministrator",
    label: "Administrator",
    does: "Works out what they are worth",
  },
  { role: "auditor", key: "auditor", label: "Auditor", does: "Checks the accounts" },
  { role: "transfer-agent", key: "transferAgent", label: "Transfer agent", does: "Keeps the list of owners" },
];

const TIER_LABELS = {
  "big-four": "Big Four firm",
  "pcaob-registered": "Registered with the US audit regulator",
  "global-network": "Major international network",
  other: "Small firm",
} as const;

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export default async function CounterpartiesPage({ params }: PageProps<"/assets/[slug]/counterparties">) {
  const { slug } = await params;
  const profile = (await getProfile(slug)) ?? notFound();
  const { asset, rating } = profile;
  const cp = asset.counterparties;
  const result = rating.categories.counterparties;
  const finding = (id: string): Finding | undefined => result.findings.find((f) => f.id === `counterparties.${id}`);
  const mark = (id: string): Rating | undefined => {
    const f = finding(id);
    return f && (findingVisual(f) as Rating);
  };
  const rails = cp.settlementRails.value.map((r) => RAIL_LABELS[r]);

  const others: Fact[] = [
    ...cp.dependencies.map((d) => ({
      key: `dependency-${d.name}`,
      label: (
        <span className="inline-flex items-center gap-1.5">
          <Mark rating="yellow" size={14} />
          {d.name}
        </span>
      ),
      value: d.what,
      source: d.source,
    })),
    ...cp.operators.map((o) => ({
      key: `${o.role}-${o.name}`,
      label: capitalize(o.role),
      value: o.name,
      source: o.source,
    })),
  ];

  return (
    <>
      <RiskHeader result={result} />
      <Sections>
        <Findings result={result} />

        <Section
          level={3}
          title="Where your money goes"
          intro="Each company on the way could fail, even if the asset is fine."
        >
          <MoneyFlow
            steps={[
              { what: "You pay by", who: capitalize(listOf(rails)), rating: mark("rails") },
              { what: "The issuer takes it in", who: nameOf(profile, asset.issuer) },
              { what: "The manager invests it", who: nameOf(profile, asset.manager) },
              {
                what: "The custodian holds the assets",
                who: cp.custodian.status === "public" ? nameOf(profile, cp.custodian.value) : "Not public",
                rating: mark("custodian"),
              },
            ]}
          />
          <p className="mt-3 text-small text-fg-muted">
            Money comes back the same way.{" "}
            {rails.length === 1 ? "There is only one way to pay, so it is a single point of failure." : ""}{" "}
            <SourceLink source={cp.settlementRails.source} />
          </p>
        </Section>

        <Section
          level={3}
          title="Who does what"
          intro="The best case is a separate, regulated firm in every role. A firm in the issuer's own group is checking itself."
        >
          <Table label={`Service providers of ${asset.ticker}`}>
            <thead>
              <tr>
                <Th>Role</Th>
                <Th>Firm</Th>
                <Th>Independent of the issuer</Th>
                <Th>Regulated</Th>
              </tr>
            </thead>
            <tbody>
              {ROLES.map(({ role, key, label, does }) => {
                const item = cp[key];
                const isPublic = item.status === "public";
                const entity = isPublic ? profile.entityInfo[item.value] : undefined;
                const tier = entity?.auditorTier;
                const own = cp.affiliated.value.includes(role);
                const rated = mark(role);
                return (
                  <Tr key={role}>
                    <RowTh className="md:min-w-44">
                      <span className="flex items-start gap-2">
                        {rated ? (
                          <Mark rating={rated} className="mt-[3px]" />
                        ) : (
                          <Mark rating="grey" className="mt-[3px]" />
                        )}
                        <span>
                          <span className="block font-bold">{label}</span>
                          <span className="block text-small text-fg-muted">{does}</span>
                        </span>
                      </span>
                    </RowTh>
                    <Td label="Firm" className="max-md:col-span-2 md:min-w-48">
                      {isPublic ? (
                        <>
                          {nameOf(profile, item.value)} <SourceLink source={item.source} />
                        </>
                      ) : (
                        notPublic(item)
                      )}
                    </Td>
                    <Td label="Independent of the issuer" className="md:min-w-36">
                      {!isPublic ? (
                        <span className="text-fg-muted">Can&apos;t tell</span>
                      ) : own ? (
                        <strong>No, same group</strong>
                      ) : (
                        "Yes"
                      )}
                    </Td>
                    <Td label="Regulated" className="md:min-w-44">
                      {!isPublic ? (
                        <span className="text-fg-muted">Can&apos;t tell</span>
                      ) : role === "auditor" ? (
                        tier ? (
                          <>
                            {TIER_LABELS[tier.value]} <SourceLink source={tier.source} />
                          </>
                        ) : (
                          <span className="text-fg-muted">Not recorded</span>
                        )
                      ) : entity?.regulated ? (
                        <>
                          {entity.regulated.value ? `Yes${entity.regulator ? `, ${entity.regulator}` : ""}` : "No"}{" "}
                          <SourceLink source={entity.regulated.source} />
                        </>
                      ) : (
                        <span className="text-fg-muted">Not recorded</span>
                      )}
                    </Td>
                  </Tr>
                );
              })}
            </tbody>
          </Table>
        </Section>

        {others.length > 0 && (
          <Section
            level={3}
            title="Others it depends on"
            intro={cp.dependencies.length > 0 ? "A triangle means the product can't run without them." : undefined}
          >
            <Facts items={others} />
          </Section>
        )}
      </Sections>
    </>
  );
}
