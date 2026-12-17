import type { MetadataRoute } from "next";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { listings } from "@/db/schema";
import { allCategories } from "@/lib/catalog";
import { absoluteUrl } from "@/lib/seo";
import { catalogHref, categoryPathMap } from "@/lib/sef";
import { site } from "@/lib/site";
import { withoutDemo } from "@/lib/taxonomy";

export const dynamic = "force-dynamic";

const pages = ["/", "/contacts", "/service", "/tuning", "/requisites", "/privacy"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const categories = withoutDemo(await allCategories());
  const paths = categoryPathMap(categories);
  const products = await db
    .select({ slug: listings.slug, updatedAt: listings.updatedAt })
    .from(listings)
    .where(eq(listings.status, "published"));
  const now = new Date();
  return [
    ...pages.map((path) => ({
      url: absoluteUrl(path),
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: path === "/" ? 1 : 0.6,
    })),
    ...categories.map((category) => ({
      url: absoluteUrl(catalogHref(new URLSearchParams([["category", category.slug]]), paths)),
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...products.map((product) => ({
      url: `${site.url}/product/${product.slug}`,
      lastModified: product.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
