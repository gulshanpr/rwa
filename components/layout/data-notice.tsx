import { getProfiles } from "@/lib/profile";
import { usesSampleData } from "@/lib/sample";

/** Says when the numbers on the page are made up, or missing. Shows nothing when live data is there. */
export async function DataNotice() {
  if (usesSampleData())
    return (
      <Notice title="Sample data.">
        Values, prices, lending markets and alerts are made up. Ratings, permissions and sourced facts are real.
      </Notice>
    );
  if ((await getProfiles()).every((p) => !p.live))
    return (
      <Notice title="Live data isn't available right now.">
        Values, price updates, lending markets and alerts are missing until it is back. Ratings are shown without the
        checks that need a live price.
      </Notice>
    );
  return null;
}

function Notice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div role="note" className="border-b border-line bg-accent-wash">
      <p className="mx-auto max-w-[1240px] px-4 py-2.5 text-small text-fg md:px-6 lg:px-8">
        <strong>{title}</strong> {children}
      </p>
    </div>
  );
}
