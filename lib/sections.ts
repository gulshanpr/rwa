import { CATEGORY_LABELS, CATEGORY_ORDER, CATEGORY_TABS, type CategoryId, type Rating } from "./framework/types";

/** One page of an asset. `segment` is its last path part; the overview has none. */
export interface Section {
  segment: string | null;
  label: string;
  category?: CategoryId;
}

export const OVERVIEW: Section = { segment: null, label: "Overview" };

/** The seven risks, in the order the pages are read. */
export const RISK_SECTIONS: Section[] = CATEGORY_ORDER.map((category) => ({
  segment: CATEGORY_TABS[category],
  label: CATEGORY_LABELS[category],
  category,
}));

export const DATA_SECTIONS: Section[] = [
  { segment: "defi", label: "Lending markets" },
  { segment: "history", label: "History" },
  { segment: "sources", label: "Sources" },
];

export const SECTIONS: Section[] = [OVERVIEW, ...RISK_SECTIONS, ...DATA_SECTIONS];

export const sectionHref = (slug: string, segment: string | null): string =>
  segment ? `/assets/${slug}/${segment}` : `/assets/${slug}`;

/** What the menus need to know about an asset's ratings. */
export type SectionRatings = Partial<Record<CategoryId, { rating: Rating; word: string }>>;

/** Where the rules for a risk are written out. The ids come from the headings on that page. */
export const categoryAnchor = (category: CategoryId): string =>
  CATEGORY_LABELS[category].toLowerCase().replace(/[^a-z0-9]+/g, "-");
