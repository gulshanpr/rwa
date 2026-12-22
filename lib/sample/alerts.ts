import type { Alert } from "@/lib/schema/live";
import { sampleId } from "./flag";

// Made-up alerts, worded the way the worker words real ones. None of these happened, so none carries a
// transaction or a source link, and the site labels each one "Sample".

type Entry = [daysAgo: number, alert: Omit<Alert, "id" | "publishedAt" | "url" | "txHash" | "block" | "contract">];

const ENTRIES: Entry[] = [
  [
    0.15,
    {
      asset: "jtrsy",
      severity: "high",
      kind: "oracle-stale",
      title: "JTRSY onchain price hasn't updated in 25h",
      consequence: "The price feed normally updates every 24h. Lending markets that read it may misprice JTRSY.",
      chain: "ethereum",
    },
  ],
  [
    0.9,
    {
      asset: "usyc",
      severity: "critical",
      kind: "role-grant",
      title: "USYC granted MINTER_ROLE to a new address",
      consequence: "A new address holds a privileged role.",
      chain: "ethereum",
    },
  ],
  [
    2.4,
    {
      asset: "ustb",
      severity: "medium",
      kind: "filing",
      title: "USTB filed SEC Form D/A",
      consequence: "Check it for changes to the offering, size, or service providers.",
    },
  ],
  [
    4.1,
    {
      asset: "syrupusdc",
      severity: "medium",
      kind: "compliance-change",
      title: "syrupUSDC pool: lender allowlist changed",
      consequence: "Specific addresses were added to or removed from the allowlist.",
      chain: "ethereum",
    },
  ],
  [
    5.7,
    {
      asset: "mf-one",
      severity: "high",
      kind: "safe-change",
      title: "mF-ONE admin multisig: a signer was added",
      consequence: "The set of people who can approve this multisig's actions changed.",
      chain: "ethereum",
    },
  ],
  [
    8.3,
    {
      asset: "buidl",
      severity: "medium",
      kind: "freeze",
      title: "BUIDL: tokens locked in one wallet",
      consequence: "Part of one wallet's balance can no longer move.",
      chain: "ethereum",
    },
  ],
  [
    10.6,
    {
      asset: "jaaa",
      severity: "high",
      kind: "role-revoke",
      title: "JAAA token: an admin address was removed",
      consequence: "An address lost its `auth` access to this contract.",
      chain: "base",
    },
  ],
  [
    13.2,
    {
      asset: "falconx",
      severity: "medium",
      kind: "role-grant",
      title: "AA_FalconXUSDC: a borrower was approved",
      consequence: "Pool funds can only be lent to approved borrowers.",
      chain: "ethereum",
    },
  ],
  [
    16.5,
    {
      asset: "ousg",
      severity: "low",
      kind: "mint",
      title: "OUSG: a large mint, over 5% of supply",
      consequence: "New tokens were issued against new deposits. Check that the reported holdings grew too.",
      chain: "ethereum",
    },
  ],
  [
    19.4,
    {
      asset: "buidl",
      severity: "high",
      kind: "role-revoke",
      title: "BUIDL: Issuer role removed from one address",
      consequence: "An address lost a DS Protocol role.",
      chain: "ethereum",
    },
  ],
  [
    22.8,
    {
      asset: "jtrsy",
      severity: "critical",
      kind: "role-grant",
      title: "JTRSY pool: a pool manager was added",
      consequence:
        "Pool managers can set the share price, mint, burn and move shares, and change the pool's other managers.",
      chain: "ethereum",
    },
  ],
  [
    26.1,
    {
      asset: "acred",
      severity: "medium",
      kind: "filing",
      title: "ACRED filed SEC Form D",
      consequence: "Check it for changes to the offering, size, or service providers.",
    },
  ],
  [
    29.7,
    {
      asset: "usyc",
      severity: "low",
      kind: "burn",
      title: "USYC: a large redemption, over 5% of supply",
      consequence: "Tokens were destroyed in exchange for a payout. Large exits can come before others.",
      chain: "bsc",
    },
  ],
  [
    33.5,
    {
      asset: "syrupusdc",
      severity: "high",
      kind: "timelock-scheduled",
      title: "Maple governor timelock: a change is scheduled",
      consequence: "A governance change is queued and will execute after the timelock delay.",
      chain: "ethereum",
    },
  ],
  [
    37.2,
    {
      asset: "mf-one",
      severity: "medium",
      kind: "compliance-change",
      title: "mF-ONE: the allowlist changed",
      consequence: "Specific addresses were added to or removed from the allowlist.",
      chain: "ethereum",
    },
  ],
  [
    41.9,
    {
      asset: "ustb",
      severity: "high",
      kind: "safe-change",
      title: "USTB admin multisig: approval threshold changed",
      consequence: "A different number of signers is now needed to act.",
      chain: "ethereum",
    },
  ],
  [
    45.3,
    {
      asset: "jaaa",
      severity: "medium",
      kind: "lei-change",
      title: "JAAA legal entity record changed",
      consequence: "The fund's LEI record at GLEIF changed.",
    },
  ],
  [
    49.8,
    {
      asset: "acred",
      severity: "high",
      kind: "oracle-stale",
      title: "ACRED onchain price hasn't updated in 4d 2h",
      consequence: "The price feed normally updates every 24h. Lending markets that read it may misprice ACRED.",
      chain: "ethereum",
    },
  ],
  [
    54.6,
    {
      asset: "ousg",
      severity: "critical",
      kind: "upgrade",
      title: "OUSG code replaced",
      consequence: "The contract now runs different code. Every power and rule can change with it.",
      chain: "ethereum",
    },
  ],
  [
    58.4,
    {
      asset: "buidl",
      severity: "low",
      kind: "lei-change",
      title: "BUIDL legal entity record was renewed",
      consequence: "The fund's LEI record at GLEIF changed.",
    },
  ],
  [
    63.0,
    {
      asset: "falconx",
      severity: "high",
      kind: "pause",
      title: "AA_FalconXUSDC unpaused",
      consequence: "Transfers are allowed again.",
      chain: "ethereum",
    },
  ],
  [
    63.4,
    {
      asset: "falconx",
      severity: "high",
      kind: "pause",
      title: "AA_FalconXUSDC paused",
      consequence: "Transfers are stopped until it is unpaused.",
      chain: "ethereum",
    },
  ],
  [
    68.9,
    {
      asset: "syrupusdc",
      severity: "medium",
      kind: "role-grant",
      title: "Maple: a strategy contract was registered",
      consequence: "Registered instances include bots that can move pool funds into strategies or process redemptions.",
      chain: "ethereum",
    },
  ],
  [
    74.2,
    {
      asset: "usyc",
      severity: "medium",
      kind: "freeze",
      title: "USYC: an investor was fully locked",
      consequence: "One investor can no longer move any tokens.",
      chain: "ethereum",
    },
  ],
  [
    80.5,
    {
      asset: "ousg",
      severity: "medium",
      kind: "filing",
      title: "OUSG filed SEC Form D/A",
      consequence: "Check it for changes to the offering, size, or service providers.",
    },
  ],
  [
    86.7,
    {
      asset: "mf-one",
      severity: "critical",
      kind: "admin-change",
      title: "mF-ONE upgrade admin changed",
      consequence: "A different key can now replace this contract's code.",
      chain: "ethereum",
    },
  ],
];

/** Newest first, like the real feed. */
export function sampleAlerts(now: Date): Alert[] {
  return ENTRIES.map(([daysAgo, alert], i) => ({
    ...alert,
    id: sampleId(`${alert.asset}-${i}`),
    publishedAt: new Date(now.getTime() - daysAgo * 86_400_000).toISOString(),
  }));
}
