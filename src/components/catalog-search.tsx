"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { catalogHref, catalogParamsFromLocation } from "@/lib/sef";

export function CatalogSearch({ paths }: { paths: Record<string, string> }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const router = useRouter();
  const query = catalogParamsFromLocation(pathname, params).get("q") ?? "";
  const [draft, setDraft] = useState(query);

  useEffect(() => {
    setDraft(query);
  }, [query]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = catalogParamsFromLocation(pathname, params);
    next.delete("page");
    const text = String(new FormData(event.currentTarget).get("q") ?? "").trim();
    if (text) next.set("q", text);
    else next.delete("q");
    setDraft(text);
    router.push(catalogHref(next, paths));
  }

  return (
    <form onSubmit={onSubmit} className="relative min-w-0 flex-1">
      <input
        type="search"
        name="q"
        value={draft}
        aria-label="Поиск"
        placeholder="Название, бренд, модель"
        className="field catalog-search h-10 w-full border border-l-0 border-line bg-foam pr-10 pl-4 text-sm text-ink outline-none placeholder:text-muted focus:border-navy"
        style={{ borderRadius: "0 6px 6px 0" }}
        onChange={(event) => setDraft(event.target.value)}
      />
      <button type="submit" aria-label="Найти" className="absolute top-0 right-0 flex h-10 w-10 items-center justify-center text-moss">
        <SearchIcon />
      </button>
    </form>
  );
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16.5 20 20.5" strokeLinecap="round" />
    </svg>
  );
}
