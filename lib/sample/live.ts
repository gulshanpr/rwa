import { valueDaysAgo } from "@/lib/history";
import { feedAgeSeconds } from "@/lib/oracle";
import type { Asset } from "@/lib/schema/asset";
import type { Live } from "@/lib/schema/live";
import { sampleHistory } from "./history";
import { READINGS } from "./readings";

const QUARTER_HOUR = 900_000;

/** The October reading, moved to today: same values, and a price feed exactly as old as it was then. */
export function sampleLive(asset: Asset, now: Date): Live | undefined {
  const reading = READINGS[asset.slug];
  if (!reading) return undefined;
  // The worker writes every 15 minutes; round so the page doesn't claim a reading from this second.
  const asOf = new Date(Math.floor(now.getTime() / QUARTER_HOUR) * QUARTER_HOUR);
  const history = sampleHistory(asset.slug, now);

  const ref = asset.pricing.reference;
  let oracle = reading.oracle;
  if (oracle && ref.type === "oracle") {
    const age = feedAgeSeconds(ref, oracle.updatedAt, reading.asOf);
    // Weekends don't count towards a business-day feed's age, so walk back until the counted age matches.
    let updatedAt = new Date(asOf.getTime() - age * 1000);
    while (feedAgeSeconds(ref, updatedAt, asOf) < age) updatedAt = new Date(updatedAt.getTime() - QUARTER_HOUR);
    oracle = { ...oracle, updatedAt: updatedAt.toISOString() };
  }

  return {
    ...reading,
    asOf: asOf.toISOString(),
    aum: {
      usd: reading.aum.usd,
      usd30dAgo: history && valueDaysAgo(history.value, 30),
      source: { ...reading.aum.source, name: `a sample based on ${reading.aum.source.name}, October 2026` },
    },
    oracle,
    defiSource: {
      ...reading.defiSource,
      name: `a sample based on ${reading.defiSource.name}, October 2026`,
    },
  };
}
