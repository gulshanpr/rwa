import { Contents, type ContentsItem } from "@/components/docs/contents";
import { CATEGORY_LABELS, CATEGORY_ORDER } from "@/lib/framework/types";
import { categoryAnchor } from "@/lib/sections";

/** The headings of page.mdx, in order. */
const CONTENTS: ContentsItem[] = [
  { id: "how-it-works", label: "How it works" },
  { id: "the-seven-risks", label: "The seven risks" },
  ...CATEGORY_ORDER.map((c) => ({ id: categoryAnchor(c), label: CATEGORY_LABELS[c], sub: true })),
  { id: "ratings", label: "What the ratings mean" },
  { id: "stages", label: "Stages" },
  { id: "alerts", label: "Alerts" },
  { id: "defi-exposure", label: "Lending markets" },
  { id: "data", label: "Where the data comes from" },
  { id: "scope", label: "What we cover" },
  { id: "principles", label: "Principles" },
  { id: "words", label: "Words we use" },
  { id: "disclaimer", label: "Disclaimer" },
];

export default function Layout({ children }: LayoutProps<"/methodology">) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-x-12 lg:grid-cols-[12.5rem_minmax(0,1fr)]">
      <Contents items={CONTENTS} />
      <article className="prose min-w-0 pt-8 md:pt-10">{children}</article>
    </div>
  );
}
