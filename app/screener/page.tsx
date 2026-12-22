import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Compare, CompareFromUrl } from "@/components/compare/compare";
import { PageTitle } from "@/components/ui/section";
import { readView } from "@/lib/compare";
import { assetRows } from "@/lib/rows";

export const metadata: Metadata = {
  title: "Compare assets",
  description: "Size, control, price, redemption and sale losses of every tokenized asset we track, side by side.",
};
export const revalidate = 3600;

export default async function ComparePage() {
  const rows = await assetRows();
  return (
    <>
      <PageTitle title="Compare the assets">
        The same numbers for every asset. Pick a number to see what is behind it. The ratings are side by side on the{" "}
        <Link href="/" className="link">
          assets page
        </Link>
        .
      </PageTitle>
      {/* The page stays static. Filters and order come from the address, in the browser. */}
      <Suspense fallback={<Compare rows={rows} view={readView(new URLSearchParams())} />}>
        <CompareFromUrl rows={rows} />
      </Suspense>
    </>
  );
}
