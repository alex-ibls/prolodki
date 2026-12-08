"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { PhotoFrame } from "@/components/photo-frame";
import { buttonClass, inputClass, secondaryClass } from "@/components/styles";

export type MenuEditorRow = {
  id: number;
  name: string;
  path: string;
  depth: number;
  visible: boolean;
  image: string;
  sort: number;
};

export function CatalogMenuEditor({
  rows,
  action,
}: {
  rows: MenuEditorRow[];
  action: (formData: FormData) => Promise<void>;
}) {
  const [query, setQuery] = useState("");
  const [onlyOn, setOnlyOn] = useState(false);
  const [checked, setChecked] = useState(() => new Set(rows.filter((row) => row.visible).map((row) => row.id)));
  const needle = query.trim().toLocaleLowerCase("ru");
  const visibleRows = rows.filter((row) => {
    const match =
      !needle ||
      row.name.toLocaleLowerCase("ru").includes(needle) ||
      row.path.toLocaleLowerCase("ru").includes(needle);
    return match && (!onlyOn || checked.has(row.id));
  });

  return (
    <form action={action} className="grid gap-3">
      <div className="flex flex-wrap items-end gap-3">
        <label className="min-w-56 flex-1 text-sm">
          Поиск раздела
          <input
            type="search"
            value={query}
            className={inputClass}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") event.preventDefault();
            }}
          />
        </label>
        <label className="flex items-center gap-2 pb-2 text-sm">
          <input type="checkbox" className="h-4 w-4 accent-navy" checked={onlyOn} onChange={(event) => setOnlyOn(event.target.checked)} />
          Только отмеченные
        </label>
        <p className="pb-2 text-sm text-muted">
          В меню: {checked.size}
          {needle || onlyOn ? ` · показано ${visibleRows.length}` : ""}
        </p>
        <button className={`${buttonClass} ml-auto`}>Сохранить меню</button>
      </div>
      {rows.length === 0 ? <p className="text-sm text-muted">В каталоге пока нет разделов.</p> : null}
      {rows.length > 0 && visibleRows.length === 0 ? <p className="text-sm text-muted">Ничего не найдено.</p> : null}
      <ul>
        {rows.map((row) => (
          <MenuRow
            key={row.id}
            row={row}
            hidden={!visibleRows.some((item) => item.id === row.id)}
            checked={checked.has(row.id)}
            onChecked={(value) => {
              setChecked((current) => {
                const next = new Set(current);
                if (value) next.add(row.id);
                else next.delete(row.id);
                return next;
              });
            }}
          />
        ))}
      </ul>
    </form>
  );
}

const iconButton =
  "inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-line bg-white text-ink hover:border-navy hover:text-navy";

function ImageIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden>
      <rect x="4" y="5" width="16" height="14" rx="2" />
      <circle cx="9" cy="10" r="1.5" />
      <path d="m4 16 4.5-3.5 3 2.5 2.5-2 6 4.5" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden>
      <path d="M5 7h14" />
      <path d="M9 7V5h6v2" />
      <path d="M7 7l1 12h8l1-12" />
    </svg>
  );
}

function MenuRow({
  row,
  hidden,
  checked,
  onChecked,
}: {
  row: MenuEditorRow;
  hidden: boolean;
  checked: boolean;
  onChecked: (value: boolean) => void;
}) {
  const [preview, setPreview] = useState("");
  const [askDelete, setAskDelete] = useState(false);
  const clearRef = useRef<HTMLInputElement>(null);
  const shown = preview || row.image;
  return (
    <li className={`grid items-center gap-3 border-t border-line py-3 md:grid-cols-[auto_minmax(0,1fr)_6rem_auto] ${hidden ? "hidden" : ""}`}>
      <input type="hidden" name="id" value={row.id} />
      <PhotoFrame path={shown} alt="" className="h-16 w-24 rounded-md bg-foam object-contain" />
      <div className="min-w-0" style={{ paddingLeft: row.depth * 16 }}>
        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            name={`visible-${row.id}`}
            className="mt-0.5 h-4 w-4 accent-navy"
            checked={checked}
            onChange={(event) => onChecked(event.target.checked)}
          />
          <span className="min-w-0">
            <span className="block font-semibold text-deep">{row.name}</span>
            <span className="block truncate text-muted">{row.path}</span>
          </span>
        </label>
      </div>
      <label className="text-sm">
        Порядок
        <input name={`sort-${row.id}`} defaultValue={row.sort} className={inputClass} />
      </label>
      <div className="flex flex-col items-center gap-1">
        <label className={iconButton} aria-label={row.image || preview ? "Заменить картинку" : "Добавить картинку"}>
          <ImageIcon />
          <input
            name={`image-${row.id}`}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              const form = event.currentTarget.form;
              setPreview((current) => {
                if (current) URL.revokeObjectURL(current);
                return URL.createObjectURL(file);
              });
              form?.requestSubmit();
            }}
          />
        </label>
        {row.image ? (
          <>
            <input ref={clearRef} type="hidden" name={`clear-${row.id}`} value="on" disabled />
            <button type="button" className={iconButton} aria-label="Удалить картинку" onClick={() => setAskDelete(true)}>
              <TrashIcon />
            </button>
          </>
        ) : null}
      </div>
      {askDelete ? (
        <ImageDeleteDialog
          name={row.name}
          onCancel={() => setAskDelete(false)}
          onConfirm={(event) => {
            const field = clearRef.current;
            if (field) field.disabled = false;
            event.currentTarget.form?.requestSubmit();
          }}
        />
      ) : null}
    </li>
  );
}

function ImageDeleteDialog({
  name,
  onCancel,
  onConfirm,
}: {
  name: string;
  onCancel: () => void;
  onConfirm: (event: MouseEvent<HTMLButtonElement>) => void;
}) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const cancelAction = useRef(onCancel);
  cancelAction.current = onCancel;
  useEffect(() => {
    cancelRef.current?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") cancelAction.current();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-deep/40 p-4" onClick={onCancel}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="menu-image-delete-title"
        className="w-full max-w-sm rounded-xl border border-line bg-white p-4"
        onClick={(event) => event.stopPropagation()}
      >
        <p id="menu-image-delete-title" className="font-semibold text-deep">
          Удалить картинку?
        </p>
        <p className="mt-1 text-sm text-muted">
          Своя картинка раздела «{name}» будет удалена. На сайте снова покажется фото товара.
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <button ref={cancelRef} type="button" className={secondaryClass} onClick={onCancel}>
            Отмена
          </button>
          <button type="button" className={buttonClass} onClick={onConfirm}>
            Удалить
          </button>
        </div>
      </div>
    </div>
  );
}
