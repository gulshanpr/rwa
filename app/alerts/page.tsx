import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AlertsFromUrl, AlertsView } from "@/components/alerts/alerts-view";
import { PageTitle, Section } from "@/components/ui/section";
import { getProfiles } from "@/lib/profile";
import { getSiteAlerts } from "@/lib/site-live";

export const metadata: Metadata = {
  title: "Alerts",
  description:
    "What changed at the tokenized assets we track: their code, their owners, their price and their filings.",
};
export const revalidate = 300;

export default async function AlertsPage() {
  const [alerts, profiles] = await Promise.all([getSiteAlerts(), getProfiles()]);
  const tickers = Object.fromEntries(profiles.map((p) => [p.asset.slug, p.asset.ticker]));
  const now = Date.now();
  return (
    <>
      <PageTitle title="Alerts">
        What changed at the assets we track: their code, who controls them, their price and their filings.
      </PageTitle>
      {alerts === undefined ? (
        <Section title="Alerts aren't available right now">
          <p className="max-w-[68ch]">
            We couldn&apos;t read them, so something may have changed that isn&apos;t shown here. The ratings don&apos;t
            depend on alerts.{" "}
            <Link href="/" className="link">
              See the assets
            </Link>
          </p>
        </Section>
      ) : alerts.length === 0 ? (
        <Section title="No changes recorded yet" intro="They will show up here, newest first." />
      ) : (
        // The page stays static. Filters come from the address, in the browser.
        <Suspense fallback={<AlertsView alerts={alerts} tickers={tickers} now={now} />}>
          <AlertsFromUrl alerts={alerts} tickers={tickers} now={now} />
        </Suspense>
      )}
    </>
  );
}
