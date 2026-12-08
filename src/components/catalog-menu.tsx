"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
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
  const titleId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.querySelector<HTMLElement>("button")?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        buttonRef.current?.focus();
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;
      const nodes = [...dialogRef.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled])")];
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function dismiss() {
    setOpen(false);
  }

  function close() {
    dismiss();
    buttonRef.current?.focus();
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className="btn inline-flex h-10 shrink-0 items-center gap-2 bg-navy px-3 text-sm font-semibold text-white hover:bg-navy-hover"
        aria-label="Каталог"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-controls="catalog-menu"
        onClick={() => setOpen(true)}
      >
        <GridIcon />
        <span className="hidden sm:inline">Каталог</span>
      </button>
      {mounted && open
        ? createPortal(
            <div
              ref={dialogRef}
              id="catalog-menu"
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              className="fixed inset-0 z-50 flex flex-col bg-paper"
            >
              <div className="flex items-center justify-between border-b border-line bg-white px-3 py-3 sm:px-4">
                <p id={titleId} className="text-lg font-semibold text-deep">
                  Каталог
                </p>
                <button
                  type="button"
                  className="btn inline-flex h-10 w-10 items-center justify-center border border-line bg-white text-ink hover:border-navy"
                  aria-label="Закрыть"
                  onClick={close}
                >
                  <CloseIcon />
                </button>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
                {items.length > 0 ? (
                  <ul className="mx-auto grid max-w-6xl grid-cols-2 gap-3 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:grid-cols-3 sm:p-4 md:grid-cols-4 lg:grid-cols-6">
                    {items.map((item) => (
                      <li key={item.id}>
                        <Link
                          href={item.href}
                          onClick={() => {
                            window.setTimeout(() => setOpen(false), 0);
                          }}
                          className="flex h-full flex-col rounded-md border border-line bg-white p-3 text-center hover:border-navy"
                        >
                          <PhotoFrame path={item.image} alt="" className="aspect-[4/3] w-full object-contain" />
                          <span className="mt-2 line-clamp-3 text-sm leading-snug text-ink">{item.name}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="px-4 py-10 text-center text-sm text-muted">Разделы каталога пока не выбраны.</p>
                )}
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

function GridIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
      <rect x="3" y="3" width="7.5" height="7.5" rx="1.2" />
      <rect x="13.5" y="3" width="7.5" height="7.5" rx="1.2" />
      <rect x="3" y="13.5" width="7.5" height="7.5" rx="1.2" />
      <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.2" />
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
