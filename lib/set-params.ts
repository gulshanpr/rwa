/**
 * Writes filters into the address without a trip to the server; Next.js keeps useSearchParams in step with it.
 * null removes a filter. Browser only.
 */
export function setParams(changes: Record<string, string | null>) {
  const url = new URL(window.location.href);
  for (const [key, value] of Object.entries(changes)) {
    if (value === null) url.searchParams.delete(key);
    else url.searchParams.set(key, value);
  }
  window.history.replaceState(null, "", url);
}
