import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AssetLogo } from "@/components/asset/asset-logo";
import { AssetSwitcher } from "@/components/asset/asset-switcher";
import { ScrollToTop } from "@/components/asset/scroll-to-top";
import { SectionNav, SectionPager } from "@/components/asset/section-nav";
import { formatDateTime, formatUsd } from "@/lib/format";
import { CATEGORY_ORDER } from "@/lib/framework/types";
import { ASSET_CLASSES, INVESTOR_LABELS, shortEntityName } from "@/lib/labels";
import { getProfile, getProfiles, nameOf, type AssetProfile } from "@/lib/profile";
import type { SectionRatings } from "@/lib/sections";
import { repoNewIssueUrl } from "@/lib/site";
import { ratingWord } from "@/lib/ui";

export const dynamicParams = false;
export const revalidate = 300;

export async function generateStaticParams() {
  return (await getProfiles()).map((p) => ({ slug: p.asset.slug }));
}

export async function generateMetadata({ params }: LayoutProps<"/assets/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProfile(slug);
  if (!p) return {};
  return {
    title: `${p.asset.ticker} risk profile`,
    description: `${p.asset.name}: ${p.rating.risks[0]?.text ?? p.asset.description}`,
  };
}

const ratingsOf = (p: AssetProfile): SectionRatings =>
  Object.fromEntries(
    CATEGORY_ORDER.map((c) => [c, { rating: p.rating.categories[c].rating, word: ratingWord(p.rating.categories[c]) }]),
  );

export default async function AssetLayout({ children, params }: LayoutProps<"/assets/[slug]">) {
  const { slug } = await params;
  const profiles = await getProfiles();
  const profile = profiles.find((p) => p.asset.slug === slug) ?? notFound();
  const { asset, live } = profile;
  const ratings = ratingsOf(profile);
  const manager = shortEntityName(nameOf(profile, asset.manager));
  const platform = shortEntityName(nameOf(profile, asset.platform));

  return (
    <>
      <ScrollToTop slug={asset.slug} />
      <Link
        href="/"
        className="mt-5 inline-flex min-h-8 items-center gap-1.5 text-table text-fg-muted hover:text-accent"
      >
        <ArrowLeft className="size-4" aria-hidden />
        All assets
      </Link>
      <header className="mt-2 flex flex-wrap items-start justify-between gap-x-8 gap-y-4 pb-6 md:flex-nowrap lg:pb-7">
        <div className="flex min-w-0 items-start gap-4">
          <AssetLogo slug={asset.slug} ticker={asset.ticker} size={52} />
          <div className="min-w-0">
            <h1 className="text-h1 wrap-anywhere">{asset.ticker}</h1>
            <p className="text-body">{asset.name}</p>
            <p className="mt-0.5 text-small text-fg-muted">
              {ASSET_CLASSES[asset.assetClass].label}, run by{" "}
              {platform.startsWith(manager) ? platform : `${manager} on ${platform}`}.{" "}
              {INVESTOR_LABELS[asset.access.investorType.value]} only.
              {live && ` Live numbers from ${formatDateTime(live.asOf)}.`}
            </p>
          </div>
        </div>
        <AssetSwitcher
          slug={asset.slug}
          assets={profiles.map((p) => ({
            slug: p.asset.slug,
            ticker: p.asset.ticker,
            value: p.stats.aumUsd === undefined ? null : formatUsd(p.stats.aumUsd),
            ratings: ratingsOf(p),
          }))}
        />
      </header>
      {profile.sample && (
        <p role="note" className="mb-6 bg-accent-wash px-4 py-3 text-table">
          <strong>This profile is an example.</strong> Its permissions and addresses are placeholders, apart from the
          token contract. Don&apos;t rely on them.
        </p>
      )}
      <div className="grid gap-x-12 lg:grid-cols-[12.5rem_minmax(0,1fr)] lg:border-t lg:border-line lg:pt-6">
        <SectionNav slug={asset.slug} ticker={asset.ticker} ratings={ratings} />
        <div className="min-w-0 pt-7 lg:pt-0">
          {children}
          <SectionPager slug={asset.slug} ratings={ratings} />
          <p className="mt-2 text-small text-fg-muted">
            Is something here missing or wrong?{" "}
            <a href={repoNewIssueUrl(`${asset.ticker}: `)} target="_blank" rel="noreferrer" className="link">
              Tell us on GitHub
            </a>
          </p>
        </div>
      </div>
    </>
  );
}
