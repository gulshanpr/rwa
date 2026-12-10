import createMDX from "@next/mdx";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  pageExtensions: ["ts", "tsx", "mdx"],
  outputFileTracingIncludes: {
    // The MDX sources feed the Markdown copies of the methodology and changelog (lib/agents/docs.ts).
    "/*": ["./data/**/*", "./discovered/**/*", "./app/**/*.mdx"],
  },
  // Tabs from the six-slice rosette, renamed in framework v1.0.
  redirects() {
    return [
      { source: "/assets/:slug/verification", destination: "/assets/:slug/transparency", permanent: true },
      { source: "/assets/:slug/disclosure", destination: "/assets/:slug/counterparties", permanent: true },
      // Asset-class pages folded into the screener's class filter.
      { source: "/asset-classes/:class", destination: "/screener?class=:class", permanent: true },
    ];
  },
  rewrites() {
    // Markdown copies for AI agents (app/md): /assets/buidl.md, /index.md for the home page, or a page's own URL
    // asked for with `Accept: text/markdown`.
    const wantsMarkdown = [{ type: "header" as const, key: "accept", value: "(.*)text/markdown(.*)" }];
    const pages = ["/screener", "/alerts", "/methodology", "/changelog", "/assets/:path+"];
    return {
      beforeFiles: [
        { source: "/:path+.md", destination: "/md/:path+" },
        { source: "/", has: wantsMarkdown, destination: "/md/index" },
        ...pages.map((source) => ({ source, has: wantsMarkdown, destination: `/md${source}` })),
      ],
      // PostHog proxied through our own domain; the path matches api_host in instrumentation-client.ts.
      // A neutral name, since blockers match paths like /analytics or /posthog.
      afterFiles: [
        { source: "/rbx/static/:path*", destination: "https://us-assets.i.posthog.com/static/:path*" },
        { source: "/rbx/array/:path*", destination: "https://us-assets.i.posthog.com/array/:path*" },
        { source: "/rbx/:path*", destination: "https://us.i.posthog.com/:path*" },
      ],
      fallback: [],
    };
  },
  // PostHog endpoints end in a slash (/e/, /flags/); without this each request takes a 308 first.
  skipTrailingSlashRedirect: true,
};

const withMDX = createMDX({
  options: {
    remarkPlugins: ["remark-gfm"],
  },
});

export default withMDX(nextConfig);
