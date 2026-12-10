import { llmsTxt } from "@/lib/agents";

// Index of the site for AI agents (llmstxt.org): what RWABeat is and a link to every Markdown copy.

export const revalidate = 300;

export async function GET() {
  return new Response(await llmsTxt(), { headers: { "content-type": "text/plain; charset=utf-8" } });
}
