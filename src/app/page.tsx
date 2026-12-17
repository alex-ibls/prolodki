import type { Metadata } from "next";
import { permanentRedirect } from "next/navigation";
import { StorefrontCatalog } from "@/components/storefront-catalog";
import { allCategories } from "@/lib/catalog";
import { readQuery } from "@/lib/query";
import { catalogIndexing } from "@/lib/seo";
import { catalogHref, categoryPathMap, needsCatalogPath, queryFromRecord } from "@/lib/sef";
import { site } from "@/lib/site";
import { withoutDemo } from "@/lib/taxonomy";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { raw } = await readQuery(searchParams);
  const params = queryFromRecord(raw);
  const { index, canonical } = catalogIndexing(params);
  const description = `${site.name} в г. ${site.city}: моторные лодки, катера, лодочные моторы, прицепы и аксессуары. Телефон ${site.phone}, ${site.hours}.`;
  const title = `${site.name} — лодки и катера в г. ${site.city}`;
  if (needsCatalogPath(params)) {
    const paths = categoryPathMap(withoutDemo(await allCategories()));
    const href = catalogHref(canonical, paths);
    return {
      title: { absolute: index ? title : `Подбор — ${site.name}` },
      description,
      alternates: { canonical: href },
      robots: { index, follow: true },
    };
  }
  const path = canonical.toString() ? `/?${canonical}` : "/";
  return {
    title: { absolute: index ? title : `Поиск — ${site.name}` },
    description,
    alternates: { canonical: index ? path : "/" },
    robots: { index, follow: true },
    openGraph: { title, description, url: index ? path : "/", images: [{ url: "/logo.png", alt: site.name }] },
  };
}

export default async function HomePage({ searchParams }: Props) {
  const { raw } = await readQuery(searchParams);
  const params = queryFromRecord(raw);
  if (needsCatalogPath(params)) {
    const paths = categoryPathMap(withoutDemo(await allCategories()));
    permanentRedirect(catalogHref(params, paths));
  }
  return <StorefrontCatalog params={params} />;
}
