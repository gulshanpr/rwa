import { unstable_cache } from "next/cache";
import { cache } from "react";
import { hasDatabase } from "@/db/client";
import { getSiteCatalog } from "./catalog";
import { liveTarget, readAlerts, readLive, type LiveTarget } from "./live-store";
import type { Asset } from "./schema/asset";
import type { Alert, Live } from "./schema/live";

// Live data and alerts for pages. Every page needs every asset's live data, so all pages share one cached copy,
// re-read from Postgres at most once an hour however many pages are rendered. Pages still re-render on their own
// `revalidate`, which keeps ages ("updated 2h ago") current without touching the database.
// When a re-read fails, Next keeps serving the last good copy. Without a database, or when nothing is cached yet
// and the read fails, pages render without live data.

const MAX_AGE_SECONDS = 3600;

// The cache outlives a deployment. Keying it by deployment keeps a new version from reading the old one's shapes.
const DEPLOYMENT = process.env.VERCEL_DEPLOYMENT_ID ?? "";

// Opening an asset page prefetches all its tabs at once; renders that find the cache expired share one read.
const inFlight = new Map<string, Promise<unknown>>();
function shared<T>(key: string, read: () => Promise<T>): Promise<T> {
  let running = inFlight.get(key) as Promise<T> | undefined;
  if (!running) {
    running = read().finally(() => inFlight.delete(key));
    inFlight.set(key, running);
  }
  return running;
}

const cachedLive = unstable_cache(
  // null, because undefined does not survive the cache's JSON.
  (target: LiveTarget) => shared(`live:${target.slug}`, async () => (await readLive(target)) ?? null),
  ["site-live", DEPLOYMENT],
  { revalidate: MAX_AGE_SECONDS },
);
const cachedAlerts = unstable_cache(() => shared("alerts", readAlerts), ["site-alerts", DEPLOYMENT], {
  revalidate: MAX_AGE_SECONDS,
});

// A build reads Postgres directly, once per worker process. Failures are kept too, so a build with an
// unreachable database does not retry on every page.
const building = () => process.env.NEXT_PHASE === "phase-production-build";
const buildReads = new Map<string, Promise<unknown>>();
function oncePerBuild<T>(key: string, read: () => Promise<T>): Promise<T> {
  if (!buildReads.has(key)) buildReads.set(key, read());
  return buildReads.get(key) as Promise<T>;
}

async function orFallback<T>(label: string, read: Promise<T>, fallback: T): Promise<T> {
  try {
    return await read;
  } catch (e) {
    console.error(`${label}:`, e);
    return fallback;
  }
}

export async function getSiteLive(asset: Asset): Promise<Live | undefined> {
  if (!hasDatabase()) return undefined;
  const target = liveTarget(asset);
  const label = `live data for ${asset.slug}`;
  const live = building()
    ? await oncePerBuild(label, () => orFallback(label, readLive(target), undefined))
    : await orFallback(label, cachedLive(target), null);
  return live ?? undefined;
}

/** Deduplicated per request: the alerts page reads them directly and again through getProfiles. */
export const getSiteAlerts = cache(async (): Promise<Alert[]> => {
  if (!hasDatabase()) return [];
  const alerts = building()
    ? await oncePerBuild("alerts", () => orFallback("alerts", readAlerts(), []))
    : await orFallback("alerts", cachedAlerts(), []);
  // Keeps alerts for assets another branch imported off the site.
  const known = new Set((await getSiteCatalog()).assets.map((a) => a.slug));
  return alerts.filter((a) => known.has(a.asset));
});
