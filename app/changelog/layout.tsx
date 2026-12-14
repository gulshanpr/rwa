import { DocsLayout } from "@/components/docs/docs-layout";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/changelog",
  title: "Changelog",
  description: "Changes to the RWABeat framework, scoring rules, data and site, newest first.",
});

export default function Layout({ children }: LayoutProps<"/changelog">) {
  return <DocsLayout>{children}</DocsLayout>;
}
