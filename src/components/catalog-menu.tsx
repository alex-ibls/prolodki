"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { PhotoFrame } from "@/components/photo-frame";

export type CatalogMenuEntry = {
  id: number;
  name: string;
  href: string;
  image: string;
};

export function CatalogMenu({ items }: { items: CatalogMenuEntry[] }) {
  const pathname = usePathname();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [top, setTop] = useState(0);

  useEffect(() => {
    setMounted(true);
    const query = window.matchMedia("(max-width: 1023px)");
    const sync = () => setSheet(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    function place() {
      const header = buttonRef.current?.closest("header");
      if (!header) return;
      setTop(header.getBoundingClientRect().bottom);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    function onPointer(event: PointerEvent) {
      const target = event.target as Node;
      if (buttonRef.current?.contains(target) || dialogRef.current?.contains(target)) return;
      setOpen(false);
    }
    place();
    window.addEventListener("resize", place);
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className="btn inline-flex h-11 w-11 shrink-0 items-center justify-center bg-navy text-sm font-semibold text-white hover:bg-navy-hover lg:w-auto lg:gap-2 lg:px-4"
        aria-label="Каталог"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-controls="catalog-menu"
        onClick={() => setOpen((value) => !value)}
      >
        <BarsIcon />
        <span className="hidden lg:inline">Каталог</span>
        <span className="hidden lg:inline-flex">
          <ChevronDown />
        </span>
      </button>
      {mounted && open
        ? createPortal(
            <div
              className={sheet ? "fixed inset-x-0 z-30" : "fixed inset-x-0 z-30 mx-auto w-full max-w-7xl px-3 sm:px-4"}
              style={sheet ? { top, bottom: "calc(3.5rem + env(safe-area-inset-bottom))" } : { top }}
            >
              <div
                ref={dialogRef}
                id="catalog-menu"
                role="dialog"
                aria-label="Каталог"
                style={sheet ? undefined : ({ "--catalog-top": `${top}px` } as CSSProperties)}
                className={
                  sheet
                    ? "relative flex h-full flex-col overflow-y-auto overscroll-contain rounded-t-[6px] border border-line bg-white/75 shadow-[0_-16px_40px_rgba(50,55,70,0.16)] backdrop-blur-md motion-safe:animate-[sheet-up_220ms_ease-out]"
                    : "relative flex h-[calc(100dvh-var(--catalog-top)-0.75rem)] flex-col overflow-y-auto overscroll-contain border border-line bg-white/70 shadow-[0_16px_40px_rgba(50,55,70,0.12)] backdrop-blur-md"
                }
              >
                <button
                  type="button"
                  className="absolute top-2 right-2 z-10 inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-line bg-white/90 text-ink hover:bg-white"
                  aria-label="Закрыть"
                  onClick={() => {
                    setOpen(false);
                    buttonRef.current?.focus();
                  }}
                >
                  <CloseIcon />
                </button>
                {items.length > 0 ? (
                  <CatalogTiles items={items} columns={sheet ? 2 : 5} onNavigate={() => window.setTimeout(() => setOpen(false), 0)} />
                ) : (
                  <p className="px-4 py-12 text-center text-sm text-muted">Разделы каталога пока не выбраны.</p>
                )}
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

function CatalogTiles({
  items,
  columns,
  onNavigate,
}: {
  items: CatalogMenuEntry[];
  columns: number;
  onNavigate: () => void;
}) {
  const rows: CatalogMenuEntry[][] = [];
  for (let index = 0; index < items.length; index += columns) rows.push(items.slice(index, index + columns));
  const gap = 0.75;
  return (
    <div className="grid gap-3 p-3 pt-12 sm:p-4 sm:pt-12">
      {rows.map((row) => {
        const centered = row.length < columns && rows.length > 1;
        return (
          <ul
            key={row[0].id}
            className={centered ? "flex justify-center gap-3" : "grid gap-3"}
            style={centered ? undefined : { gridTemplateColumns: `repeat(${row.length}, minmax(0, 1fr))` }}
          >
            {row.map((item) => (
              <li
                key={item.id}
                className="min-w-0"
                style={centered ? { width: `calc((100% - ${(columns - 1) * gap}rem) / ${columns})` } : undefined}
              >
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  className="flex h-full flex-col rounded-[6px] border border-line bg-white p-3 text-center hover:border-navy"
                >
                  <PhotoFrame path={item.image} alt="" className="aspect-[4/3] w-full object-contain" />
                  <span className="mt-2 line-clamp-3 text-sm leading-snug text-ink">{item.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        );
      })}
    </div>
  );
}

function BarsIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
    </svg>
  );
}

function ChevronDown() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
      <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}
