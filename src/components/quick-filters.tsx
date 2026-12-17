"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { InfiniteProducts } from "@/components/infinite-products";
import { MetrikaImpressions, type MetrikaProduct } from "@/components/metrika-commerce";
import type { CardData } from "@/components/catalog-ui";
import { catalogHref } from "@/lib/sef";

export function priceSortChoices(search: string, paths: Record<string, string>) {
  const params = new URLSearchParams(search);
  const price = params.get("price") || legacyPrice(params.get("sort"));
  return [
    { id: "default", label: "По умолчанию", on: !price, href: href(search, { price: null }, paths) },
    { id: "asc", label: "Дешевле", on: price === "asc", href: href(search, { price: "asc" }, paths) },
    { id: "desc", label: "Дороже", on: price === "desc", href: href(search, { price: "desc" }, paths) },
  ];
}

const iconButton = "btn inline-flex h-10 w-10 items-center justify-center border border-line bg-white text-ink hover:border-navy";

export function SortMenu({
  search,
  paths,
  align = "left",
  suspended = false,
  variant = "icon",
}: {
  search: string;
  paths: Record<string, string>;
  align?: "left" | "right";
  suspended?: boolean;
  variant?: "icon" | "label";
}) {
  const [open, setOpen] = useState(false);
  const sorts = priceSortChoices(search, paths);
  const current = sorts.find((item) => item.on)?.label ?? "По умолчанию";

  useEffect(() => {
    if (suspended) setOpen(false);
  }, [suspended]);

  return (
    <div className="relative">
      <button
        type="button"
        className={
          variant === "label"
            ? "inline-flex h-10 items-center gap-1.5 bg-transparent px-1 text-sm text-ink"
            : `${iconButton} ${sorts.some((item) => item.on && item.id !== "default") ? "border-navy text-navy" : ""}`
        }
        aria-label="Сортировка"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((value) => !value)}
      >
        {variant === "label" ? (
          <>
            <span className="text-muted">Сортировать:</span>
            <span className="font-semibold text-deep">{current}</span>
            <Chevron />
          </>
        ) : (
          <SortIcon />
        )}
      </button>
      {open ? (
        <>
          <button type="button" className="fixed inset-0 z-30" aria-label="Закрыть сортировку" onClick={() => setOpen(false)} />
          <div
            className={`absolute top-full z-40 mt-1 grid w-36 gap-1 overflow-hidden rounded border border-line bg-white p-1 ${align === "right" ? "right-0" : "left-0"}`}
            role="menu"
          >
            {sorts.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                role="menuitem"
                aria-current={item.on ? "true" : undefined}
                className={`px-3 py-2 text-sm ${item.on ? "bg-navy font-semibold text-white" : "text-ink"}`}
                onClick={() => setOpen(false)}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}

export function QuickFilters({
  search,
  paths,
  view = "grid",
  onView,
}: {
  search: string;
  paths: Record<string, string>;
  view?: "grid" | "list";
  onView?: (view: "grid" | "list") => void;
}) {
  return (
    <div className="mb-4 hidden items-center justify-between gap-3 md:flex">
      <SortMenu search={search} paths={paths} variant="label" />
      <div className="flex items-center gap-3 text-sm text-muted">
        <span>
          На странице: <span className="font-semibold text-deep">12</span>
        </span>
        {onView ? (
          <span className="inline-flex overflow-hidden rounded-lg border border-line bg-white">
            <button
              type="button"
              aria-label="Плитка"
              aria-pressed={view === "grid"}
              className={`flex h-9 w-9 items-center justify-center ${view === "grid" ? "bg-navy text-white" : "text-muted"}`}
              onClick={() => onView("grid")}
            >
              <GridMark />
            </button>
            <button
              type="button"
              aria-label="Список"
              aria-pressed={view === "list"}
              className={`flex h-9 w-9 items-center justify-center ${view === "list" ? "bg-navy text-white" : "text-muted"}`}
              onClick={() => onView("list")}
            >
              <ListMark />
            </button>
          </span>
        ) : null}
      </div>
    </div>
  );
}

export function CatalogBoard({
  search,
  paths,
  initialItems,
  pages,
  page = 1,
}: {
  search: string;
  paths: Record<string, string>;
  initialItems: CardData[];
  pages: number;
  page?: number;
}) {
  const [view, setView] = useState<"grid" | "list">("grid");
  const impressions: MetrikaProduct[] = initialItems.map((item) => ({
    id: item.slug,
    name: item.title,
    price: item.priceKopeks / 100,
    brand: item.brand || undefined,
    category: item.category?.name,
  }));
  return (
    <>
      <MetrikaImpressions products={impressions} list="Каталог" />
      <QuickFilters search={search} paths={paths} view={view} onView={setView} />
      <InfiniteProducts initialItems={initialItems} pages={pages} page={page} search={search} layout={view} />
    </>
  );
}

function GridMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
      <rect x="4" y="4" width="6.5" height="6.5" rx="1" />
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="1" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="1" />
      <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1" />
    </svg>
  );
}

function ListMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M8 7h12M8 12h12M8 17h12M4 7h.01M4 12h.01M4 17h.01" strokeLinecap="round" />
    </svg>
  );
}

function Chevron() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 text-muted" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function SortIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
      <path d="M8 7v10" />
      <path d="M5.5 9.5 8 7l2.5 2.5" />
      <path d="M16 17V7" />
      <path d="M13.5 14.5 16 17l2.5-2.5" />
    </svg>
  );
}

function href(search: string, changes: Record<string, string | null | undefined>, paths: Record<string, string>) {
  const next = new URLSearchParams(search);
  next.delete("page");
  next.delete("date");
  next.delete("registered");
  const legacy = next.get("sort");
  if (legacy && !next.get("price")) {
    const price = legacyPrice(legacy);
    if (price) next.set("price", price);
  }
  next.delete("sort");
  for (const [key, value] of Object.entries(changes)) {
    if (!value) next.delete(key);
    else next.set(key, value);
  }
  return catalogHref(next, paths);
}

function legacyPrice(sort: string | null) {
  if (sort === "price_asc") return "asc";
  if (sort === "price_desc") return "desc";
  return "";
}
