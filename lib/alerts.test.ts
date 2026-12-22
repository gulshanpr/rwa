import { expect, test } from "bun:test";
import { alertsByWeek, weeksToShow } from "./alerts";
import type { Alert } from "./schema/live";

// A Tuesday, so its week began on 21 December.
const NOW = Date.parse("2026-12-22T13:00:00Z");
const alert = (publishedAt: string, severity: Alert["severity"] = "low") => ({ publishedAt, severity }) as Alert;

test("weeks run Monday to Sunday and end with the current one", () => {
  const weeks = alertsByWeek(
    [alert("2026-12-21T00:00:00Z", "critical"), alert("2026-12-20T23:59:59Z"), alert("2026-01-01T00:00:00Z")],
    2,
    NOW,
  );
  expect(weeks.map((w) => [w.from, w.to, w.total])).toEqual([
    ["2026-12-14", "2026-12-20", 1],
    ["2026-12-21", "2026-12-27", 1],
  ]);
  expect(weeks[1].count.critical).toBe(1);
});

test("the chart reaches back to the oldest alert, within limits", () => {
  expect(weeksToShow([], NOW)).toBe(13);
  expect(weeksToShow([alert("2026-12-20T00:00:00Z")], NOW)).toBe(13);
  const old = [alert("2026-08-24T00:00:00Z")];
  const weeks = weeksToShow(old, NOW);
  expect(alertsByWeek(old, weeks, NOW).some((w) => w.total === 1)).toBe(true);
  expect(weeksToShow([alert("2020-01-01T00:00:00Z")], NOW)).toBe(26);
});
