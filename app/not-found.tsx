import type { Metadata } from "next";
import Link from "next/link";
import { AssetLogo } from "@/components/asset/asset-logo";
import { PageTitle, Section } from "@/components/ui/section";
import { getProfiles } from "@/lib/profile";

export const metadata: Metadata = { title: "Page not found" };

export default async function NotFound() {
  const profiles = await getProfiles();
  return (
    <>
      <PageTitle title="We can't find that page">
        It may have moved, or it is about an asset we don&apos;t track yet.
      </PageTitle>
      <Section title="The assets we track">
        <ul className="grid grid-cols-1 gap-x-8 border-t border-line sm:grid-cols-2 lg:grid-cols-3">
          {profiles.map(({ asset }) => (
            <li key={asset.slug} className="border-b border-line">
              <Link href={`/assets/${asset.slug}`} className="flex items-center gap-3 py-2.5">
                <AssetLogo slug={asset.slug} ticker={asset.ticker} size={32} />
                <span className="min-w-0">
                  <span className="link font-bold">{asset.ticker}</span>
                  <span className="block truncate text-caption text-fg-muted">{asset.name}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
