import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Mono, Atkinson_Hyperlegible_Next } from "next/font/google";
import { CopyLayer } from "@/components/data/copy-layer";
import { DataNotice } from "@/components/layout/data-notice";
import { Footer } from "@/components/layout/footer";
import { HashLayer } from "@/components/layout/hash-layer";
import { TopBar } from "@/components/layout/top-bar";
import { TipLayer } from "@/components/ui/tip-layer";
import { searchIndex } from "@/lib/profile";
import { SITE } from "@/lib/site";
import "./globals.css";

// Drawn to keep similar letters and digits apart (0 O, 1 l I), which matters for addresses and numbers.
// Next has no metrics for it and warns on every compile unless given a fallback; globals.css has one of the same size.
const sans = Atkinson_Hyperlegible_Next({
  subsets: ["latin", "latin-ext"],
  variable: "--font-atkinson",
  display: "swap",
  fallback: ["Atkinson Fallback"],
});

const mono = Atkinson_Hyperlegible_Mono({
  subsets: ["latin"],
  variable: "--font-atkinson-mono",
  display: "swap",
  fallback: ["ui-monospace"],
});

export const metadata: Metadata = {
  title: { default: `${SITE.name}: how risky are tokenized assets?`, template: `%s · ${SITE.name}` },
  description: SITE.description,
};

export const viewport: Viewport = { themeColor: "#0f2b40" };

export default async function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-control focus:bg-white focus:px-3 focus:py-2 focus:text-fg"
        >
          Skip to the content
        </a>
        <TopBar searchItems={await searchIndex()} />
        <DataNotice />
        <main
          id="main"
          tabIndex={-1}
          className="mx-auto w-full max-w-[1240px] flex-1 px-4 outline-none md:px-6 lg:px-8"
        >
          {children}
        </main>
        <Footer />
        <TipLayer />
        <CopyLayer />
        <HashLayer />
      </body>
    </html>
  );
}
