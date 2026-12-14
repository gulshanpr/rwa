import { DocsLayout } from "@/components/docs/docs-layout";
import { JsonLd } from "@/components/seo/json-ld";
import { methodologyJsonLd, pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/methodology",
  title: "Methodology",
  description:
    "How RWABeat rates tokenized real-world assets: seven risk categories (Underlying Asset, Legal Claim, Counterparties, Control, Transparency, Pricing, Exit), each green, yellow, red or unverified, and Stages 0 to 2.",
});

export default function Layout({ children }: LayoutProps<"/methodology">) {
  return (
    <>
      <JsonLd data={methodologyJsonLd()} />
      <DocsLayout>{children}</DocsLayout>
    </>
  );
}
