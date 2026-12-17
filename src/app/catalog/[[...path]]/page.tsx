import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { StorefrontCatalog } from "@/components/storefront-catalog";
import { allCategories } from "@/lib/catalog";
import { readQuery } from "@/lib/query";
import { catalogIndexing } from "@/lib/seo";
import { catalogHref, catalogParamsFromSegments, categoryPathMap, isSameCatalogUrl, mergeCatalogParams, queryFromRecord } from "@/lib/sef";
import { site } from "@/lib/site";
import { withoutDemo } from "@/lib/taxonomy";

type Props = {
  params: Promise<{ path?: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { path = [] } = await params;
  const parsed = catalogParamsFromSegments(path);
  if (!parsed) return { title: "Каталог", robots: { index: false, follow: false } };
  const { raw } = await readQuery(searchParams);
  const merged = mergeCatalogParams(parsed.params, queryFromRecord(raw));
  const categories = withoutDemo(await allCategories());
  const paths = categoryPathMap(categories);
  const { index, canonical } = catalogIndexing(merged);
  const slug = merged.get("category");
  const name = slug ? categories.find((item) => item.slug === slug)?.name : undefined;
  const title = index ? (name ?? "Лодки, катера и моторы") : "Подбор";
  const description = name
    ? `${name} в магазине ${site.name}, г. ${site.city}: цены, наличие и характеристики.`
    : `${site.name} в г. ${site.city}: моторные лодки, катера, моторы и прицепы.`;
  const href = catalogHref(canonical, paths);
  return {
    title,
    description,
    alternates: { canonical: href },
    robots: { index, follow: true },
    openGraph: index
      ? { title: `${title} — ${site.name}`, description, url: href }
      : undefined,
  };
}

export default async function CatalogPathPage({ params, searchParams }: Props) {
  const { path = [] } = await params;
  const parsed = catalogParamsFromSegments(path);
  if (!parsed) notFound();
  const { raw } = await readQuery(searchParams);
  const query = queryFromRecord(raw);
  const merged = mergeCatalogParams(parsed.params, query);
  const paths = categoryPathMap(withoutDemo(await allCategories()));
  const slug = merged.get("category");
  if (slug && !paths[slug]) notFound();
  const canonical = catalogHref(merged, paths);
  const pathname = path.length ? `/catalog/${path.map(encodeURIComponent).join("/")}` : "/catalog";
  if (!isSameCatalogUrl(pathname, query, canonical)) permanentRedirect(canonical);
  return <StorefrontCatalog params={merged} />;
}
