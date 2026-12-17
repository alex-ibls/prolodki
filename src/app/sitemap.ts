import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo";
import { siteLinks } from "@/lib/site-index";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const links = await siteLinks();
  return links.map((link) => ({
    url: link.url,
    lastModified: link.updatedAt,
    changeFrequency: "weekly" as const,
    priority: link.group === "product" ? 0.7 : link.url === absoluteUrl("/") ? 1 : link.group === "category" ? 0.8 : 0.6,
  }));
}
