import { formatDelay } from "./format";
import { POWER_LABELS, type PowerRow, type ResolvedHolder } from "./framework/permissions";
import type { Tone } from "./framework/types";
import type { Power } from "./schema/discovered";

// Discovery finds one row per contract, function and holder, so a key with the same power on many contracts
// repeats dozens of times. These group the rows by who holds them: one entry per holder.

export interface HeldPower {
  power: Power;
  label: string;
  criticality: PowerRow["criticality"];
  color: Tone;
  /** Where the holder has this power: the contract, and the functions or roles that grant it. */
  contracts: { address: string; name: string; via: string[] }[];
}

export interface HolderGroup {
  address: string;
  holder: ResolvedHolder;
  color: Tone;
  agree: string;
  powers: HeldPower[];
  contractCount: number;
  grantCount: number;
}

const TONE_RANK: Record<Tone, number> = { red: 0, yellow: 1, green: 2, grey: 3 };
const worst = (a: Tone, b: Tone): Tone => (TONE_RANK[b] < TONE_RANK[a] ? b : a);

/** Who has to agree before this holder can act, and how long that takes: "2 of 5 signers, no delay". */
export function whoMustAgree(h: ResolvedHolder): string {
  const wait = h.delaySeconds > 0 ? `then a ${formatDelay(h.delaySeconds)} delay` : "no delay";
  if (h.holderClass === "unknown")
    return h.delaySeconds > 0 ? `Someone we don't recognize, ${wait}` : "We don't recognize who controls it";
  if (!h.safe) return `One key, ${wait}`;
  return `${h.safe.threshold === 1 ? "Any 1" : h.safe.threshold} of ${h.safe.owners} signers, ${wait}`;
}

/** Holders, weakest first. Expects rows from analyzePowers, which come sorted by power. */
export function groupByHolder(rows: PowerRow[]): HolderGroup[] {
  const groups = new Map<string, { rows: PowerRow[] }>();
  for (const r of rows) {
    const key = `${r.chain}:${r.holder.address.toLowerCase()}`;
    const group = groups.get(key);
    if (group) group.rows.push(r);
    else groups.set(key, { rows: [r] });
  }

  return [...groups.values()]
    .map(({ rows: held }) => {
      const powers = new Map<string, HeldPower>();
      for (const r of held) {
        const label = POWER_LABELS[r.power];
        const power = powers.get(label) ?? {
          power: r.power,
          label,
          criticality: r.criticality,
          color: r.color,
          contracts: [],
        };
        power.color = worst(power.color, r.color);
        const contract = power.contracts.find((c) => c.address === r.contract);
        if (!contract) power.contracts.push({ address: r.contract, name: r.contractName, via: [r.via] });
        else if (!contract.via.includes(r.via)) contract.via.push(r.via);
        powers.set(label, power);
      }
      const { holder } = held[0];
      return {
        address: holder.address,
        holder,
        color: held.reduce<Tone>((w, r) => worst(w, r.color), "grey"),
        agree: whoMustAgree(holder),
        powers: [...powers.values()],
        contractCount: new Set(held.map((r) => r.contract)).size,
        grantCount: held.length,
      };
    })
    .sort(
      (a, b) =>
        TONE_RANK[a.color] - TONE_RANK[b.color] ||
        criticalCount(b) - criticalCount(a) ||
        b.contractCount - a.contractCount,
    );
}

const criticalCount = (g: HolderGroup) => g.powers.filter((p) => p.criticality === "critical").length;
