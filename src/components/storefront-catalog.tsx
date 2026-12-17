import Link from "next/link";
import { CatalogFilters } from "@/components/catalog-filters";
import { HomeBanners } from "@/components/home-banners";
import { TrustBar } from "@/components/site-chrome";
import { CatalogSections } from "@/components/catalog-sections";
import { JsonLd } from "@/components/json-ld";
import { listingCard } from "@/components/catalog-ui";
import { CatalogBoard } from "@/components/quick-filters";
import { pageFrame, pageTop } from "@/components/styles";
import { savedListingIds } from "@/lib/activity";
import { categoryTrail } from "@/lib/breadcrumbs";
import { catalogFacets } from "@/lib/catalog-facets";
import { catalogQueryFromSearchParams, searchCatalog } from "@/lib/catalog";
import { breadcrumbJsonLd } from "@/lib/seo";
import { catalogHref, categoryPathMap } from "@/lib/sef";
import { homeBanners } from "@/lib/showcase";
import { site } from "@/lib/site";
import { categoryChain, childrenOf } from "@/lib/taxonomy";

export async function StorefrontCatalog({ params }: { params: URLSearchParams }) {
  const query = catalogQueryFromSearchParams(params);
  const result = await searchCatalog(query);
  const current = new URLSearchParams(params);
  current.delete("page");
  const paths = categoryPathMap(result.categories);
  const search = current.toString();
  const facets = await catalogFacets(query.category, result.categories);
  const categories = categoryChoices(result.categories);
  const cards = result.rows.map((item) => listingCard(item, paths));
  const saved = await savedListingIds(cards.flatMap((item) => (item.id ? [item.id] : [])));
  const extraKeys = [...params.keys()].filter((key) => key !== "page" && key !== "q" && key !== "category");
  const home = !query.category && !query.q && extraKeys.length === 0;
  const hero = home && result.page === 1 ? await homeBanners() : null;
  const crumbs = query.category
    ? [{ href: "/", label: "Главная" }, ...categoryTrail(categoryChain(result.categories, query.category))]
    : [];

  return (
    <main className={`${pageFrame} max-w-7xl ${query.category ? "" : pageTop}`}>
      {crumbs.length > 1 ? <JsonLd data={breadcrumbJsonLd(crumbs)} /> : null}
      {home ? (
        <h1 className="mb-4 font-display text-2xl font-extrabold tracking-tight text-deep md:text-3xl">
          Лодки, катера и моторы в г. {site.city}
        </h1>
      ) : null}
      {query.q && !query.category ? (
        <h1 className="mb-4 font-display text-2xl font-extrabold tracking-tight text-deep md:text-3xl">Поиск: {query.q}</h1>
      ) : null}
      {!query.category && !query.q && extraKeys.length > 0 ? (
        <h1 className="mb-4 font-display text-2xl font-extrabold tracking-tight text-deep md:text-3xl">Подбор</h1>
      ) : null}
      {hero ? (
        <>
          <HomeBanners slides={hero.slides} top={hero.top} bottom={hero.bottom} />
          <TrustBar />
        </>
      ) : null}
      <CatalogSections
        categories={result.categories}
        activeSlug={query.category ?? ""}
        search={search}
        paths={paths}
        filters={
          <CatalogFilters
            key={search}
            search={search}
            paths={paths}
            categories={categories}
            typeSlug={categoryChain(result.categories, query.category)[0]?.slug ?? ""}
            facets={facets}
            total={result.total}
          />
        }
      >
        <CatalogBoard
          key={`${search}:${result.page}`}
          search={search}
          paths={paths}
          pages={result.pages}
          page={result.page}
          initialItems={cards.map((item) => ({ ...item, saved: item.id ? saved.has(item.id) : false }))}
        />
        <CatalogPagination page={result.page} pages={result.pages} search={search} paths={paths} />
      </CatalogSections>
    </main>
  );
}

function CatalogPagination({
  page,
  pages,
  search,
  paths,
}: {
  page: number;
  pages: number;
  search: string;
  paths: Record<string, string>;
}) {
  if (pages < 2) return null;
  const base = new URLSearchParams(search);
  const numbers = pageWindow(page, pages);
  return (
    <nav aria-label="Страницы каталога" className="mt-6 flex flex-wrap items-center gap-2">
      {numbers.map((number, index) => {
        const gap = index > 0 && number - numbers[index - 1] > 1;
        const next = new URLSearchParams(base);
        if (number <= 1) next.delete("page");
        else next.set("page", String(number));
        const href = catalogHref(next, paths);
        const current = number === page;
        const className = current
          ? "inline-flex h-10 min-w-10 items-center justify-center rounded-full bg-navy px-3 text-sm font-semibold text-white"
          : "inline-flex h-10 min-w-10 items-center justify-center rounded-full border border-line bg-white px-3 text-sm text-ink";
        return (
          <span key={number} className="contents">
            {gap ? <span className="px-1 text-muted">…</span> : null}
            {current ? (
              <span aria-current="page" className={className}>
                {number}
              </span>
            ) : (
              <Link href={href} className={className}>
                {number}
              </Link>
            )}
          </span>
        );
      })}
    </nav>
  );
}

function pageWindow(page: number, pages: number) {
  const wanted = new Set([1, pages, page - 1, page, page + 1]);
  for (let number = 1; number <= Math.min(pages, 5); number += 1) wanted.add(number);
  return [...wanted].filter((number) => number >= 1 && number <= pages).sort((left, right) => left - right);
}

function categoryChoices(categories: { id: number; parentId: number | null; slug: string; name: string; sort: number }[]) {
  return childrenOf(categories, null).map((item) => ({ value: item.slug, label: item.name }));
}
