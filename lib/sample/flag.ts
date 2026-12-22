/**
 * Sample live data, for working on the site without a database. On in development when DATABASE_URL is unset;
 * SAMPLE_DATA=1 or 0 overrides. A production build never turns it on by itself, and pages always say when it is on.
 */
export function usesSampleData(): boolean {
  if (process.env.SAMPLE_DATA === "1") return true;
  if (process.env.SAMPLE_DATA === "0") return false;
  return process.env.NODE_ENV === "development" && !process.env.DATABASE_URL;
}

const SAMPLE_ID = "sample-";

/** Marks a sample alert, so the page can label it. */
export const sampleId = (id: string): string => `${SAMPLE_ID}${id}`;
export const isSampleId = (id: string): boolean => id.startsWith(SAMPLE_ID);
