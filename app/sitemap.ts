import type { MetadataRoute } from "next";
import { agentPages } from "@/lib/agents";
import { absoluteUrl } from "@/lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return (await agentPages()).map((p) => ({
    url: absoluteUrl(p.path),
    ...(p.lastModified ? { lastModified: p.lastModified } : {}),
    changeFrequency: p.path === "/alerts" || p.path === "/" ? "hourly" : "daily",
    priority: p.path === "/" ? 1 : /^\/assets\/[^/]+$/.test(p.path) || p.path === "/methodology" ? 0.8 : 0.5,
  }));
}
