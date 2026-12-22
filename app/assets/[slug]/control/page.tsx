import { notFound } from "next/navigation";
import { Address, type AddressKind } from "@/components/data/address";
import { Facts, type Fact } from "@/components/data/facts";
import { SourceLink } from "@/components/data/source-link";
import { ChainPanels } from "@/components/permissions/chain-panels";
import { ContractMap } from "@/components/permissions/contract-map";
import { PowerMatrix, type MatrixAccount } from "@/components/permissions/power-matrix";
import { Findings, RiskHeader } from "@/components/risk/findings";
import { Mark } from "@/components/risk/mark";
import { More, Pair, Section, Sections } from "@/components/ui/section";
import { RowTh, Table, Td, Th, Tr } from "@/components/ui/table";
import { tabMetadata } from "@/lib/asset-meta";
import { CHAINS } from "@/lib/chains";
import { formatDate, formatNumber } from "@/lib/format";
import { AUDIT_MAX_AGE_MONTHS, chainNames } from "@/lib/framework/control";
import { buildControlGraph, type AccountRow } from "@/lib/graph";
import { groupByHolder } from "@/lib/power-groups";
import { addressLabel, getProfile, type AssetProfile } from "@/lib/profile";
import type { Chain } from "@/lib/schema/asset";
import { repoFileUrl } from "@/lib/site";
import { listOf, plural } from "@/lib/ui";

export const generateMetadata = tabMetadata("Control");

const MECHANISM = {
  native: "Issued there directly",
  "native+bridge": "Issued there, and a bridge can create more",
  bridged: "A copy made by a bridge",
} as const;

/** What the marks in the table mean here, where they rate one account's hold on one power. */
const KEY = [
  { mark: "red", text: "one key is enough for something serious" },
  { mark: "yellow", text: "something stands in the way, but not much" },
  { mark: "green", text: "several people and a waiting period" },
  { mark: "grey", text: "we haven't reviewed it yet" },
] as const;

/** Generic names read as part of a sentence: "controlled by a single key". */
const inSentence = (label: string) =>
  label
    .replace(/^Single key$/, "a single key")
    .replace(/^Unknown contract$/, "an unknown contract")
    .replace(/^Upgrade admin contract$/, "an upgrade admin contract")
    .replace(/^Timelock/, "a timelock")
    .replace(/^(?=\d+-of-\d+ multisig$)/, "a ");

function accountsOn(profile: AssetProfile, chain: Chain): MatrixAccount[] {
  return groupByHolder(profile.powers.filter((r) => r.chain === chain)).map((g) => {
    const [direct, ...path] = g.holder.path;
    const name = addressLabel(profile, g.address);
    // Who must agree already says "one key" or "2 of 5 signers"; only other kinds of account need naming.
    const plain = direct.kind === "eoa" || direct.kind === "safe";
    return {
      address: g.address,
      kind: direct.kind as AddressKind,
      name: name ?? direct.label,
      what: !plain && name && !name.includes(direct.label) ? direct.label : undefined,
      through:
        path.length > 0
          ? path.map((s) => addressLabel(profile, s.address) ?? inSentence(s.label)).join(", then ")
          : undefined,
      agree: g.agree,
      powers: g.powers.map(({ power, color, contracts }) => ({ power, color, contracts })),
    };
  });
}

export default async function ControlPage({ params }: PageProps<"/assets/[slug]/control">) {
  const { slug } = await params;
  const profile = (await getProfile(slug)) ?? notFound();
  const { asset, rating, stats, snapshots } = profile;
  const c = asset.control;
  const result = rating.categories.control;
  const unreviewed = profile.powers.filter((r) => r.criticality === "unclassified").length;
  const solo = stats.soloAccounts;
  const chains = c.chains.map((x) => ({ ...x, names: chainNames(x.chain) }));

  // Search links to an address by id. An address on several chains gets it once, on the first.
  const seen = new Set<string>();
  const idFor = (address: string) => {
    const key = address.toLowerCase();
    if (seen.has(key)) return undefined;
    seen.add(key);
    return `addr-${key}`;
  };

  const facts: Fact[] = [
    {
      label: "Transfers",
      value: asset.access.transferRestricted.value ? "Only between approved wallets" : "To any wallet",
      source: asset.access.transferRestricted.source,
    },
    {
      label: "Powers explained",
      value: c.powersDocumented.value ? "Yes, the issuer says which it has" : "No, they are only visible onchain",
      source: c.powersDocumented.source,
    },
    {
      label: "Reward for finding bugs",
      value:
        c.bugBounty.status === "public"
          ? `Up to $${formatNumber(c.bugBounty.value.maxUsd)}, on ${c.bugBounty.value.platform}`
          : "None found",
      source: c.bugBounty.status === "public" ? c.bugBounty.source : undefined,
    },
  ];

  return (
    <>
      <RiskHeader result={result} />
      <Sections>
        <Findings result={result} holderName={(address) => addressLabel(profile, address)} />

        <Section
          level={3}
          title={
            snapshots.length === 0
              ? "Nobody has read its powers yet"
              : solo === 0
                ? "No account can act alone"
                : `${plural(solo, "account")} can act alone`
          }
          intro={
            snapshots.length === 0 ? undefined : (
              <>
                Who can do what to the token, weakest account first. A single key is one person or program. A multisig
                needs several people to agree.
              </>
            )
          }
        >
          {snapshots.length > 0 && (
            <>
              <ul className="mb-5 flex flex-wrap gap-x-5 gap-y-1.5 text-small text-fg-muted">
                {KEY.map((k) => (
                  <li key={k.mark} className="inline-flex items-center gap-1.5">
                    <Mark rating={k.mark} size={15} />
                    {k.text}
                  </li>
                ))}
              </ul>
              <ChainPanels
                chains={snapshots.map((s) => {
                  const { chain, block, timestamp } = s.discovered;
                  const graph = buildControlGraph(profile, chain);
                  return {
                    id: chain,
                    label: CHAINS[chain].name,
                    panel: (
                      <>
                        <PowerMatrix
                          accounts={accountsOn(profile, chain)}
                          chain={chain}
                          label={`Who can do what to ${asset.ticker} on ${CHAINS[chain].name}`}
                        />
                        <ContractMap nodes={graph.nodes} edges={graph.edges} />
                        <More label={`List all ${graph.accounts.length} contracts and accounts`}>
                          <Accounts rows={graph.accounts} chain={chain} idFor={idFor} />
                        </More>
                        <p className="mt-2 text-small text-fg-muted">
                          Read from {CHAINS[chain].name} on {formatDate(timestamp)}, at block {formatNumber(block)},
                          with version {s.meta.toolVersion} of our tool.{" "}
                          <a href={repoFileUrl(s.path)} target="_blank" rel="noreferrer" className="link">
                            Raw data on GitHub
                          </a>
                        </p>
                      </>
                    ),
                  };
                })}
              />
              <p className="mt-4 max-w-[68ch] text-small text-fg-muted">
                For regulated securities, the law often requires a way to freeze tokens or take them back. We rate who
                holds those powers and what checks them, not that they exist.
                {unreviewed > 0 &&
                  ` We haven't reviewed ${plural(unreviewed, "more function")} yet, and ${unreviewed === 1 ? "it doesn't" : "they don't"} change the rating.`}
              </p>
            </>
          )}
        </Section>

        <Pair>
          <Section
            level={3}
            title={c.audits.length === 0 ? "No code audit is published" : plural(c.audits.length, "code audit")}
            intro={`An independent firm reads the code and looks for mistakes. We count audits from the last ${AUDIT_MAX_AGE_MONTHS / 12} years.`}
          >
            {c.audits.length > 0 && (
              <Facts
                items={[...c.audits]
                  .sort((a, b) => b.date.localeCompare(a.date))
                  .map((a) => ({
                    key: `${a.auditor}-${a.date}-${a.scope}`,
                    label: formatDate(a.date),
                    value: (
                      <>
                        {a.auditor}
                        <span className="block text-small text-fg-muted">{a.scope}</span>
                      </>
                    ),
                    source: a.source,
                  }))}
              />
            )}
          </Section>
          <div className="grid content-start gap-y-12">
            <Section
              level={3}
              title={`On ${plural(new Set(chains.flatMap((x) => x.names)).size, "chain")}`}
              intro={
                c.chains.some((x) => x.mechanism !== "native")
                  ? "Where a bridge is involved, holders depend on the bridge too."
                  : "No bridge is involved."
              }
            >
              <Facts
                items={chains.map((x) => ({
                  label: x.names.join(", "),
                  value: (
                    <>
                      {MECHANISM[x.mechanism]}
                      {x.provider && <span className="block text-small text-fg-muted">{x.provider}</span>}
                    </>
                  ),
                  source: x.source,
                }))}
              />
            </Section>
            <Section level={3} title="Rules and rewards">
              <Facts items={facts} />
            </Section>
          </div>
        </Pair>
      </Sections>
    </>
  );
}

/** Every contract and account found on a chain, including the ones that hold no power themselves. */
function Accounts({
  rows,
  chain,
  idFor,
}: {
  rows: AccountRow[];
  chain: Chain;
  idFor: (address: string) => string | undefined;
}) {
  return (
    <Table label={`Contracts and accounts on ${CHAINS[chain].name}`}>
      <thead>
        <tr>
          <Th>Contract or account</Th>
          <Th>What it is</Th>
          <Th>Powers</Th>
          <Th>Signers</Th>
        </tr>
      </thead>
      <tbody>
        {rows.map((a) => (
          <Tr key={a.address} id={idFor(a.address)}>
            <RowTh className="md:min-w-52">
              <Address address={a.address} chain={chain} kind={a.kind} name={a.label} />
            </RowTh>
            <Td label="What it is" className="text-fg-muted md:min-w-48">
              {a.detail}
            </Td>
            <Td label="Powers" className="text-fg-muted md:min-w-48">
              {a.powers.length > 0 ? listOf([...new Set(a.powers)].map((p) => p.toLowerCase())) : "None"}
            </Td>
            <Td label="Signers" className="md:min-w-40">
              {a.signers.length > 0 ? (
                <details>
                  <summary className="link w-fit cursor-pointer list-none max-md:flex max-md:min-h-11 max-md:items-center [&::-webkit-details-marker]:hidden">
                    {plural(a.signers.length, "signer")}
                  </summary>
                  <ul className="mt-1 space-y-1">
                    {a.signers.map((s) => (
                      <li key={s}>
                        <Address address={s} chain={chain} kind="signer" />
                      </li>
                    ))}
                  </ul>
                </details>
              ) : (
                <span className="text-fg-muted">{a.kind === "contract" ? "None" : "One"}</span>
              )}
            </Td>
          </Tr>
        ))}
      </tbody>
    </Table>
  );
}
