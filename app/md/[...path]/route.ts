import { agentPage, agentPages } from "@/lib/agents";
import { absoluteUrl } from "@/lib/site";

// The Markdown copy of every page, for AI agents. next.config.ts rewrites /<page>.md here, and requests for a
// page that send `Accept: text/markdown`. The home page is /index.md.

export const revalidate = 300;
export const dynamicParams = false;

const pagePath = (segments: string[]) => (segments.join("/") === "index" ? "/" : `/${segments.join("/")}`);

export async function generateStaticParams() {
  return (await agentPages()).map((p) => ({ path: p.path === "/" ? ["index"] : p.path.slice(1).split("/") }));
}

export async function GET(_req: Request, ctx: RouteContext<"/md/[...path]">) {
  const path = pagePath((await ctx.params).path);
  const page = await agentPage(path);
  if (!page)
    return new Response("Not found\n", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
  return new Response(await page.markdown(), {
    headers: {
      "content-type": "text/markdown; charset=utf-8",
      // Search engines credit the HTML page, not its copy.
      link: `<${absoluteUrl(path)}>; rel="canonical"`,
      vary: "Accept",
    },
  });
}
