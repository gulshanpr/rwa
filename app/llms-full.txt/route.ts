import { llmsFullTxt } from "@/lib/agents";

// The home page, the methodology and every asset profile in one file, for agents that read a site in one go.

export const revalidate = 300;

export async function GET() {
  return new Response(await llmsFullTxt(), { headers: { "content-type": "text/plain; charset=utf-8" } });
}
