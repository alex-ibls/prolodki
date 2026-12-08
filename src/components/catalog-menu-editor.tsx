"use client";

import { useState } from "react";
import { PhotoFrame } from "@/components/photo-frame";
import { buttonClass, inputClass } from "@/components/styles";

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
  const [clear, setClear] = useState(false);
  const shown = preview || (clear ? "" : row.image);
  return (
    <li className={`grid items-center gap-3 border-t border-line py-3 md:grid-cols-[auto_minmax(0,1fr)_6rem_16rem] ${hidden ? "hidden" : ""}`}>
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
      <div className="grid gap-2">
        <label className="text-sm">
          {row.image || preview ? "Заменить картинку" : "Картинка"}
          <input
            name={`image-${row.id}`}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className={`${inputClass} py-1`}
            onChange={(event) => {
              const file = event.target.files?.[0];
              setPreview((current) => {
                if (current) URL.revokeObjectURL(current);
                return file ? URL.createObjectURL(file) : "";
              });
              if (file) setClear(false);
            }}
          />
        </label>
        {row.image ? (
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              name={`clear-${row.id}`}
              className="h-4 w-4 accent-navy"
              checked={clear}
              onChange={(event) => setClear(event.target.checked)}
            />
            Убрать свою картинку
          </label>
        ) : null}
      </div>
    </li>
  );
}
