import { dayOf, dayTime, HISTORY_DAYS, type AssetHistory, type DayPoint, type LendingDay } from "@/lib/history";
import { READINGS } from "./readings";

// Made-up daily history. Each series is deterministic (seeded by the asset's slug) and ends at the October
// reading, so charts look the same on every render and agree with the numbers next to them.

interface Shape {
  /** Value 180, 150, 120, 90, 60, 30 and 0 days ago, as a share of today's. */
  value: [number, number, number, number, number, number, 1];
  /** Yearly growth of the price per token. 0 for tokens that stay at $1. */
  yearly: number;
  /** Day-to-day price noise; loan funds move a little, T-bill funds don't. */
  noise?: number;
  /** The price moves on weekends too. */
  everyDay?: boolean;
  /** Lending totals at the same dates, as a share of today's. */
  lending?: [number, number, number, number, number, number, 1];
}

const SHAPES: Record<string, Shape> = {
  usyc: { value: [0.55, 0.62, 0.7, 0.78, 0.87, 0.93, 1], yearly: 0.036, lending: [0.4, 0.5, 0.9, 1.3, 1.2, 1.1, 1] },
  buidl: { value: [1.22, 1.3, 1.26, 1.18, 1.12, 1.06, 1], yearly: 0 },
  syrupusdc: {
    value: [0.62, 0.7, 0.78, 0.86, 0.9, 0.95, 1],
    yearly: 0.064,
    everyDay: true,
    lending: [0.28, 0.41, 0.58, 0.8, 1.05, 1.12, 1],
  },
  ustb: {
    value: [0.82, 0.85, 0.88, 0.93, 0.97, 1.01, 1],
    yearly: 0.037,
    lending: [0.1, 0.35, 0.6, 0.72, 0.9, 0.96, 1],
  },
  jaaa: {
    value: [1.42, 1.35, 1.21, 1.1, 1.04, 1.01, 1],
    yearly: 0.051,
    noise: 0.0004,
    lending: [1.5, 1.42, 1.3, 1.22, 1.1, 1.03, 1],
  },
  jtrsy: { value: [0.6, 0.64, 0.7, 0.78, 0.86, 0.95, 1], yearly: 0.036, lending: [0.5, 0.7, 0.8, 1.1, 1.2, 1, 1] },
  ousg: { value: [1.35, 1.28, 1.2, 1.1, 1.05, 0.98, 1], yearly: 0.037 },
  falconx: {
    value: [0.3, 0.42, 0.55, 0.68, 0.8, 0.91, 1],
    yearly: 0.086,
    lending: [0.12, 0.2, 0.42, 0.61, 0.78, 0.94, 1],
  },
  "mf-one": {
    value: [0.5, 0.6, 0.72, 0.85, 0.95, 1.02, 1],
    yearly: 0.078,
    lending: [0.35, 0.48, 0.66, 0.9, 1.04, 1.07, 1],
  },
  acred: { value: [0.78, 0.8, 0.85, 0.9, 0.93, 0.97, 1], yearly: 0.088, noise: 0.0009 },
};

const DAY_MS = 86_400_000;
const STEP = 30;

/** Small deterministic random generator (mulberry32), seeded from text. */
function random(seed: string): () => number {
  let a = 0;
  for (const c of seed) a = (Math.imul(a, 31) + c.charCodeAt(0)) | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const isWeekend = (time: number) => [0, 6].includes(new Date(time).getUTCDay());

/**
 * A path through the anchors that moves in uneven steps on business days, the way fund totals do when large
 * holders come and go.
 */
function steps(days: number[], anchors: number[], end: number, rand: () => number): number[] {
  const out: number[] = [];
  for (let s = 0; s < anchors.length - 1; s++) {
    const stretch = days.slice(s * STEP, (s + 1) * STEP);
    // Few large moves and many small ones; weekends stay flat.
    const weights = stretch.map((t) => (isWeekend(t) ? 0 : rand() ** 4 + 0.04));
    const wobble = stretch.map((t) => (isWeekend(t) ? 0 : (rand() - 0.5) * 0.05 * Math.abs(anchors[s])));
    const total = weights.reduce((a, b) => a + b, 0);
    let done = 0;
    let carried = 0;
    stretch.forEach((t, i) => {
      done += weights[i];
      if (!isWeekend(t)) carried = i === stretch.length - 1 ? 0 : carried * 0.6 + wobble[i] * 0.4;
      out.push((anchors[s] + (anchors[s + 1] - anchors[s]) * (done / total) + carried) * end);
    });
  }
  out.push(end);
  return out;
}

function prices(days: number[], shape: Shape, end: number, rand: () => number): number[] {
  const last = days[days.length - 1];
  const out = days.map((t) => {
    // Business-day feeds repeat Friday's price over the weekend.
    let read = t;
    if (!shape.everyDay) while (isWeekend(read) && read !== last) read -= DAY_MS;
    return end * (1 + shape.yearly) ** (-(last - read) / (365 * DAY_MS));
  });
  if (shape.noise) {
    let drift = 0;
    for (let i = 0; i < out.length - 1; i++) {
      if (!isWeekend(days[i])) drift = drift * 0.85 + (rand() - 0.5) * 2 * shape.noise;
      out[i] *= 1 + drift;
    }
  }
  return out;
}

export function sampleHistory(slug: string, now: Date): AssetHistory | undefined {
  const shape = SHAPES[slug];
  const reading = READINGS[slug];
  if (!shape || !reading) return undefined;
  const rand = random(slug);
  const today = dayTime(dayOf(now.getTime()));
  const days = Array.from({ length: HISTORY_DAYS + 1 }, (_, i) => today - (HISTORY_DAYS - i) * DAY_MS);
  const labels = days.map(dayOf);

  const value = steps(days, shape.value, reading.aum.usd, rand);
  const price = prices(days, shape, reading.supply[0].priceUsd, rand);
  const collateral = reading.defiMarkets.reduce((s, m) => s + m.collateralUsd, 0);
  const borrowed = reading.defiMarkets.reduce((s, m) => s + m.borrowUsd, 0);
  const lending: LendingDay[] = [];
  if (shape.lending && collateral > 0) {
    const path = steps(days, shape.lending, collateral, rand);
    const use = steps(days, [0.82, 0.9, 0.95, 1.02, 1.04, 0.98, 1], borrowed / collateral, rand);
    path.forEach((c, i) => lending.push([labels[i], c, c * Math.min(use[i], 0.92)]));
  }
  return {
    value: value.map((v, i): DayPoint => [labels[i], v]),
    price: price.map((v, i): DayPoint => [labels[i], v]),
    lending,
  };
}
