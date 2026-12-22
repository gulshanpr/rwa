import { CHAINS, explorerAddress } from "../chains";
import { formatDelay, formatNumber } from "../format";
import type { Asset, Chain } from "../schema/asset";
import type { Discovered } from "../schema/discovered";
import type { Source } from "../schema/sourced";
import { analyzePowers, POWER_VERBS, type PowerRow, type ResolvedHolder } from "./permissions";
import { rateCategory, type CategoryResult, type Check } from "./types";

export const AUDIT_MAX_AGE_MONTHS = 24;

const multisig = (h: ResolvedHolder) => (h.safe ? `A ${h.safe.threshold}-of-${h.safe.owners} multisig` : "A multisig");

/** Curated chain lists are free text, one or several to an entry: "bsc, arc, robinhood chain". */
export function chainNames(chains: string): string[] {
  return chains.split(",").map((c) => {
    const id = c.trim();
    if (id === "xrpl") return "XRP Ledger";
    return CHAINS[id as Chain]?.name ?? id.replace(/\b[a-z]/g, (x) => x.toUpperCase());
  });
}

/** "Ethereum, Base and 5 other chains". */
function chainList(names: string[]): string {
  if (names.length > 3) return `${names.slice(0, 2).join(", ")} and ${names.length - 2} other chains`;
  return names.length < 2 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

function monthsSince(date: string, now: Date): number {
  const d = new Date(`${date}T00:00:00Z`);
  return (now.getUTCFullYear() - d.getUTCFullYear()) * 12 + (now.getUTCMonth() - d.getUTCMonth());
}

/** Discovered facts are sourced to the contract they were read from, at the block they were read. */
function onchainSource(d: Discovered, contract: string, what: string): Source {
  return {
    url: explorerAddress(d.chain, contract),
    note: `${what} at block ${formatNumber(d.block)} on ${CHAINS[d.chain].name}.`,
    checkedAt: d.timestamp.slice(0, 10),
  };
}

/** One finding per power and issue, from the weakest holder (rows come sorted that way), naming everyone it's true of. */
function powerFindings(rows: PowerRow[], discovered: Discovered[]): Check[] {
  const out = new Map<string, Check>();
  for (const r of rows) {
    const h = r.holder;
    const snapshot = discovered.find((d) => d.chain === r.chain);
    const put = (f: Check) => {
      const found = out.get(f.id) ?? {
        ...f,
        source: snapshot && onchainSource(snapshot, r.contract, `Read from ${r.contractName} (${r.via})`),
        holders: [],
      };
      // Name who decides: the key behind a contract or ProxyAdmin, not the contract in between.
      const { address, kind, label } = h.path[h.path.length - 1];
      const known = found.holders?.some(
        (x) => x.chain === r.chain && x.address.toLowerCase() === address.toLowerCase(),
      );
      if (!known) found.holders?.push({ address, chain: r.chain, kind, label });
      out.set(f.id, found);
    };
    const verb = POWER_VERBS[r.power];
    if (r.issue === "single-key" && (r.color === "red" || r.color === "yellow"))
      put({
        id: `control.single-key.${r.power}`,
        color: r.color,
        text: `A single key can ${verb}${h.delaySeconds > 0 ? ` after a ${formatDelay(h.delaySeconds)} delay` : ""}.`,
      });
    else if (r.issue === "weak-multisig")
      put({
        id: `control.weak-multisig.${r.power}`,
        color: "yellow",
        text: `${multisig(h)} can ${verb}: few signers need to agree.`,
      });
    else if (r.issue === "no-timelock")
      put({
        id: `control.no-timelock.${r.power}`,
        color: "yellow",
        text: `${multisig(h)} can ${verb} with no delay.`,
      });
    if (h.modulesEnabled && r.criticality !== "unclassified")
      put({
        id: `control.safe-module.${h.address}`,
        color: "yellow",
        text: "An add-on to the multisig can act without its signers.",
      });
  }
  return [...out.values()];
}

export function rateControl(asset: Asset, discovered: Discovered[], now: Date): CategoryResult {
  const c = asset.control;
  const findings: Check[] = [];
  const context: string[] = [];
  const add = (id: string, color: Check["color"], text: string, extra: Partial<Check> = {}) =>
    findings.push({ id: `control.${id}`, color, text, ...extra });

  if (discovered.length === 0)
    add("discovery", "unknown", "Admin powers haven't been read from the chain yet.", { worstCase: "red" });
  else {
    const rows = analyzePowers(discovered);
    const powers = powerFindings(rows, discovered);
    findings.push(...powers);
    if (powers.length === 0) add("powers", "green", "The strongest powers need several signers and a waiting period.");
    const unverified = discovered.flatMap((d) =>
      Object.entries(d.contracts)
        .filter(([, x]) => !x.verified)
        .map(([address, x]) => ({ d, address, name: x.name })),
    );
    if (unverified.length > 0)
      add(
        "unverified",
        "red",
        `${unverified.length} contract${unverified.length === 1 ? "'s" : "s'"} source isn't verified, so the powers aren't disclosed.`,
        {
          source: onchainSource(unverified[0].d, unverified[0].address, `${unverified[0].name} has no verified source`),
        },
      );
    const unclassified = rows.filter((r) => r.criticality === "unclassified").length;
    if (unclassified > 0)
      context.push(`${unclassified} privileged function${unclassified === 1 ? "" : "s"} still need manual review.`);

    const usesMultisig = rows.some(
      (r) => r.criticality !== "unclassified" && r.holder.safe && r.holder.safe.threshold > 1,
    );
    if (usesMultisig) {
      const s = c.signersIndependent;
      if (s.status === "public" && s.value)
        add("signers", "green", "Multisig signers are independent.", { source: s.source });
      else if (s.status === "public")
        add("signers", "yellow", "Multisig signers all work for the issuer.", { source: s.source });
      else
        add("signers", "unknown", "Multisig signers aren't named, so their independence can't be checked.", {
          worstCase: "yellow",
        });
    }
  }

  if (c.powersDocumented.value)
    add("documented", "green", "The issuer says which powers it has.", { source: c.powersDocumented.source });
  else
    add("documented", "yellow", "The issuer doesn't say which powers it has; they are only visible onchain.", {
      source: c.powersDocumented.source,
    });

  const latest = [...c.audits].sort((a, b) => b.date.localeCompare(a.date))[0];
  if (!latest) add("audit", "red", "No smart contract audit is published.");
  else if (monthsSince(latest.date, now) > AUDIT_MAX_AGE_MONTHS)
    add("audit", "yellow", `The latest published audit is from ${latest.date.slice(0, 7)}, more than two years ago.`, {
      source: latest.source,
    });
  else add("audit", "green", `Audited by ${latest.auditor} (${latest.date.slice(0, 7)}).`, { source: latest.source });

  const bridged = c.chains.filter((x) => x.mechanism !== "native");
  if (bridged.length > 0) {
    const providers = [...new Set(bridged.map((b) => b.provider).filter(Boolean))].join(", ");
    add(
      "bridge",
      "yellow",
      `On ${chainList(bridged.flatMap((b) => chainNames(b.chain)))}, the token depends on a bridge${providers ? ` (${providers})` : ""}.`,
      {
        source: bridged[0].source,
      },
    );
  }

  const bounty = c.bugBounty;
  context.push(
    bounty.status === "public"
      ? `Bug bounty on ${bounty.value.platform}, up to $${bounty.value.maxUsd.toLocaleString("en-US")}.`
      : "No public bug bounty.",
  );
  if (asset.access.transferRestricted.value) context.push("Transfers are limited to allowlisted wallets.");

  return rateCategory(
    "control",
    findings,
    context,
    "Powers are limited and documented, need several independent signers and a waiting period, and are audited.",
  );
}
