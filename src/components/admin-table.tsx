"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { TrashIcon } from "@/components/action-icons";
import { adminHref, type AdminBulkOption, type AdminColumn, type AdminFilter, type AdminRow } from "@/lib/admin-list";
import { buttonClass, secondaryClass } from "@/components/styles";

export function AdminTable({
  title,
  lead,
  summary,
  basePath,
  exportHref,
  columns,
  rows,
  filters,
  bulk = [],
  bulkAction,
  q,
  sort,
  dir,
  page,
  pages,
  total,
  pageSize,
  error,
  saved,
  toolbar,
  footer,
  rowDelete,
}: {
  title: string;
  lead?: string;
  summary?: { label: string; count: number; dot?: "green" | "red" }[];
  basePath: string;
  exportHref: string;
  columns: AdminColumn[];
  rows: AdminRow[];
  filters: AdminFilter[];
  bulk?: AdminBulkOption[];
  bulkAction?: (formData: FormData) => Promise<void>;
  q: string;
  sort: string;
  dir: "asc" | "desc";
  page: number;
  pages: number;
  total: number;
  pageSize: number;
  error?: string;
  saved?: string;
  toolbar?: ReactNode;
  footer?: ReactNode;
  rowDelete?: AdminBulkOption;
}) {
  const token = rows.map((row) => row.id).join("|");
  const [seen, setSeen] = useState(token);
  const [picked, setPicked] = useState<string[]>([]);
  const [ask, setAsk] = useState<(AdminBulkOption & { rowId?: string }) | null>(null);
  const [rowOp, setRowOp] = useState("");
  const bulkForm = useRef<HTMLFormElement>(null);
  const skipConfirm = useRef(false);
  const [op, setOp] = useState(bulk[0]?.value ?? "");
  if (token !== seen) {
    setSeen(token);
    setPicked([]);
  }
  const query = {
    q,
    sort,
    dir,
    ...Object.fromEntries(filters.map((filter) => [filter.key, filter.value])),
  };
  const back = adminHref(basePath, { ...query, page });
  const pageIds = rows.map((row) => row.id);
  const allOn = pageIds.length > 0 && pageIds.every((id) => picked.includes(id));
  const needsReason = bulk.find((item) => item.value === op)?.needsReason;
  const excel = picked.length
    ? `${exportHref}${exportHref.includes("?") ? "&" : "?"}ids=${encodeURIComponent(picked.join(","))}`
    : exportHref;
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  const around = pageLinks(page, pages);

  function toggle(id: string) {
    setPicked((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  useEffect(() => {
    if (!ask) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setAsk(null);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [ask]);

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-deep sm:text-3xl">{title}</h1>
          {lead ? <p className="mt-1 text-sm text-muted">{lead}</p> : null}
        </div>
        {toolbar ? <div className="flex flex-wrap gap-2">{toolbar}</div> : null}
      </div>
      {summary && summary.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {summary.map((item) => (
            <span key={item.label} className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-sm font-medium text-deep shadow-sm">
              {item.dot === "green" ? <span className="h-2 w-2 rounded-full bg-emerald-500" /> : null}
              {item.dot === "red" ? <span className="h-2 w-2 rounded-full bg-red-500" /> : null}
              {item.label}
              <span className="font-semibold text-muted">{item.count}</span>
            </span>
          ))}
        </div>
      ) : null}
      {error ? <p className="text-sm text-red-700">{error}</p> : null}
      {saved ? <p className="text-sm text-emerald-700">Сохранено.</p> : null}
      <div className="grid items-start gap-4 lg:grid-cols-[17rem_minmax(0,1fr)]">
      <form method="get" action={basePath} className="grid gap-3 rounded-2xl border border-line bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-deep">Фильтры</h2>
          <Link href={basePath} className="text-xs font-medium text-navy hover:underline">
            Сбросить все
          </Link>
        </div>
        <input type="hidden" name="sort" value={sort} />
        <input type="hidden" name="dir" value={dir} />
        <label className="text-sm font-medium text-ink">
          Поиск
          <input name="q" defaultValue={q} placeholder="Введите название..." className="field mt-1 w-full border border-line bg-white px-3 py-2 text-sm font-normal outline-none focus:border-navy" />
        </label>
        {filters.map((filter) => (
          <label key={filter.key} className="text-sm font-medium text-ink">
            {filter.label}
            <select name={filter.key} defaultValue={filter.value} className="field mt-1 w-full border border-line bg-white px-3 py-2 text-sm font-normal outline-none focus:border-navy">
              {filter.options.map((option) => (
                <option key={option.value || "all"} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        ))}
        <button className={`${buttonClass} w-full`}>
          <FilterMark />
          Применить
        </button>
      </form>
      <div className="grid min-w-0 gap-3">
      <form ref={bulkForm} action={bulkAction} className="grid gap-3">
        <input type="hidden" name="back" value={back} />
        {rowOp ? <input type="hidden" name="op" value={rowOp} /> : null}
        <div className="overflow-x-auto rounded-2xl border border-line bg-card shadow-sm">
          <table className="w-full min-w-[720px] border-collapse text-left text-sm">
            <thead className="bg-foam text-muted">
              <tr>
                <th className="w-10 px-3 py-3">
                  <input
                    type="checkbox"
                    aria-label="Выбрать все на странице"
                    checked={allOn}
                    onChange={() => setPicked(allOn ? [] : pageIds)}
                  />
                </th>
                {columns.map((column) => (
                  <th key={column.key} className="px-3 py-3 font-medium">
                    {column.sort ? (
                      <Link
                        href={adminHref(basePath, {
                          ...query,
                          sort: column.sort,
                          dir: sort === column.sort ? (dir === "asc" ? "desc" : "asc") : (column.firstDir ?? "asc"),
                        })}
                        className="text-ink"
                      >
                        {column.label}
                        {sort === column.sort ? (dir === "asc" ? " ↑" : " ↓") : ""}
                      </Link>
                    ) : (
                      column.label
                    )}
                  </th>
                ))}
                <th className={rowDelete ? "w-20 px-2 py-3" : "w-10 px-2 py-3"}>
                  <span className="sr-only">Действия</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className={`border-t border-line ${picked.includes(row.id) ? "bg-foam" : ""}`}>
                  <td className="px-3 py-3">
                    <input
                      type="checkbox"
                      name="id"
                      value={row.id}
                      aria-label={`Выбрать ${row.cells[columns[0]?.key ?? ""] || row.id}`}
                      checked={picked.includes(row.id)}
                      onChange={() => toggle(row.id)}
                    />
                  </td>
                  {columns.map((column, index) => (
                    <td key={column.key} className="max-w-80 px-3 py-3 align-top">
                      {index === 0 ? (
                        <Link href={row.href} className="font-semibold text-navy">
                          {row.cells[column.key] || "—"}
                        </Link>
                      ) : (
                        <CellText value={row.cells[column.key] || ""} />
                      )}
                    </td>
                  ))}
                  <td className="px-2 py-3">
                    <span className="flex items-center justify-end">
                      {rowDelete ? (
                        <button
                          type="button"
                          title={rowDelete.label}
                          aria-label={`${rowDelete.label}: ${row.cells[columns[0]?.key ?? ""] || row.id}`}
                          className="flex h-8 w-8 items-center justify-center text-muted hover:text-deep"
                          onClick={() => setAsk({ ...rowDelete, rowId: row.id })}
                        >
                          <TrashIcon />
                        </button>
                      ) : null}
                      <Link
                        href={row.href}
                        title="Подробнее"
                        aria-label={`Подробнее: ${row.cells[columns[0]?.key ?? ""] || row.id}`}
                        className="flex h-8 w-8 items-center justify-center text-navy"
                      >
                        <EyeIcon />
                      </Link>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 ? <p className="px-4 py-6 text-sm text-muted">Ничего не найдено.</p> : null}
        </div>
        <div className="flex flex-wrap items-end gap-2">
          {bulk.length > 0 ? (
            <label className="text-sm">
              Действие с выбранными
              <select name={rowOp ? undefined : "op"} value={op} onChange={(event) => setOp(event.target.value)} className="field mt-1 w-full border border-line bg-white px-3 py-2 text-sm outline-none focus:border-navy">
                {bulk.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          {needsReason ? (
            <label className="min-w-48 flex-1 text-sm">
              Причина
              <input name="reason" required className="field mt-1 w-full border border-line bg-white px-3 py-2 text-sm outline-none focus:border-navy" />
            </label>
          ) : null}
          {bulk.length > 0 ? (
            <button
              className={buttonClass}
              disabled={picked.length === 0}
              onClick={(event) => {
                if (skipConfirm.current) {
                  skipConfirm.current = false;
                  return;
                }
                const option = bulk.find((item) => item.value === op);
                if (!option?.confirm) return;
                event.preventDefault();
                setAsk(option);
              }}
            >
              Применить
            </button>
          ) : null}
          <a href={excel} className={secondaryClass}>
            Excel{picked.length ? ` (${picked.length})` : ""}
          </a>
          <span className="text-sm text-muted">Выбрано: {picked.length}</span>
        </div>
      </form>
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <p className="text-muted">Показывать по: {pageSize}</p>
        {pages > 1 ? (
          <nav className="flex flex-wrap gap-1" aria-label="Страницы">
            <PageLink href={adminHref(basePath, { ...query, page: page - 1 })} disabled={page <= 1}>
              Назад
            </PageLink>
            {around.map((item) => (
              <PageLink key={item} href={adminHref(basePath, { ...query, page: item })} current={item === page}>
                {item}
              </PageLink>
            ))}
            <PageLink href={adminHref(basePath, { ...query, page: page + 1 })} disabled={page >= pages}>
              Дальше
            </PageLink>
          </nav>
        ) : null}
        <p className="text-muted">
          Найдено: {total}
          {total > 0 ? ` · ${from}–${to}` : ""}
        </p>
      </div>
      </div>
      </div>
      {footer}
      {ask ? (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-deep/40 p-4" onClick={() => setAsk(null)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="bulk-confirm-title"
            className="w-full max-w-sm rounded-xl border border-line bg-white p-4"
            onClick={(event) => event.stopPropagation()}
          >
            <p id="bulk-confirm-title" className="font-semibold text-deep">
              {ask.confirmTitle || ask.label}
            </p>
            {ask.confirm ? <p className="mt-1 text-sm text-muted">{ask.confirm}</p> : null}
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" className={secondaryClass} onClick={() => setAsk(null)}>
                Отмена
              </button>
              <button
                type="button"
                className={buttonClass}
                onClick={() => {
                  const rowId = ask.rowId;
                  const value = ask.value;
                  if (rowId) {
                    flushSync(() => {
                      setRowOp(value);
                      setPicked([rowId]);
                      setAsk(null);
                    });
                    bulkForm.current?.requestSubmit();
                    return;
                  }
                  skipConfirm.current = true;
                  setAsk(null);
                  bulkForm.current?.requestSubmit();
                }}
              >
                {ask.label}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function FilterMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
      <path d="M4 5h16l-6.2 7.2V19l-3.6-1.8v-5L4 5z" />
    </svg>
  );
}

function CellText({ value }: { value: string }) {
  if (!value) return <>—</>;
  const tone =
    value === "Да" || value === "В наличии" || value === "Опубликован"
      ? "bg-emerald-50 text-emerald-700"
      : value === "Нет" || value === "Нет в наличии" || value === "Скрыт"
        ? "bg-red-50 text-red-600"
        : "";
  if (!tone) return <>{value}</>;
  return <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${tone}`}>{value}</span>;
}

function EyeIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z" />
      <circle cx="12" cy="12" r="2.5" />
    </svg>
  );
}

function PageLink({
  href,
  children,
  disabled,
  current,
}: {
  href: string;
  children: ReactNode;
  disabled?: boolean;
  current?: boolean;
}) {
  if (disabled) return <span className="px-2 py-1 text-muted">{children}</span>;
  return (
    <Link
      href={href}
      aria-current={current ? "page" : undefined}
      className={`inline-flex h-8 min-w-8 items-center justify-center rounded-full px-2 ${current ? "bg-navy font-semibold text-white" : "text-ink hover:bg-foam"}`}
    >
      {children}
    </Link>
  );
}

function pageLinks(page: number, pages: number) {
  const start = Math.max(1, Math.min(page - 2, pages - 4));
  const end = Math.min(pages, start + 4);
  const links: number[] = [];
  for (let item = start; item <= end; item += 1) links.push(item);
  return links;
}
