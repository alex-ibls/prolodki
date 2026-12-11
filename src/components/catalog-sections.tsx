import Link from "next/link";
import type { ReactNode } from "react";
import { catalogHref } from "@/lib/sef";
import { childrenOf, type CategoryNode } from "@/lib/taxonomy";

type Section = CategoryNode;

export function CatalogSections({
  categories,
  activeSlug,
  search,
  paths,
  filters,
  children,
}: {
  categories: Section[];
  activeSlug: string;
  search: string;
  paths: Record<string, string>;
  filters?: ReactNode;
  children: ReactNode;
}) {
  const active = categories.find((item) => item.slug === activeSlug);
  const row = subcategoryRow(categories, active);

  return (
    <>
      {row.items.length > 0 ? (
        <nav aria-label="Подразделы" className="mb-4 flex flex-wrap gap-2">
          {row.items.map((item) => (
            <Link
              key={item.id}
              href={sectionHref(search, item.slug, paths)}
              className="tag w-max shrink-0 whitespace-nowrap border border-line bg-white px-3 py-1.5 text-sm text-ink"
            >
              {item.name}
            </Link>
          ))}
        </nav>
      ) : null}
      <div className="md:grid md:grid-cols-[17rem_minmax(0,1fr)] md:items-start md:gap-6">
        <aside className="mb-4 grid min-w-0 gap-4 md:sticky md:top-32 md:mb-0 md:flex md:max-h-[calc(100vh-9rem)] md:flex-col md:overflow-hidden">
          {filters}
        </aside>
        <div className="min-w-0">
          {active ? (
            <h1 className={row.items.length > 0 ? "sr-only" : "mb-3 font-display text-xl font-extrabold tracking-tight text-deep md:text-2xl"}>
              {active.name}
            </h1>
          ) : null}
          {children}
        </div>
      </div>
    </>
  );
}

function subcategoryRow(categories: Section[], active: Section | undefined) {
  if (!active) return { items: [] as CategoryNode[] };
  if (active.parentId == null) return { items: childrenOf(categories, active.id) };
  const kids = childrenOf(categories, active.id);
  if (kids.length > 0) return { items: kids };
  return { items: childrenOf(categories, active.parentId).filter((item) => item.id !== active.id) };
}

function sectionHref(search: string, slug: string | null, paths: Record<string, string>) {
  const next = new URLSearchParams(search);
  next.delete("page");
  if (slug) next.set("category", slug);
  else next.delete("category");
  return catalogHref(next, paths);
}
