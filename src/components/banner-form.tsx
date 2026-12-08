"use client";

import { useState } from "react";
import { PhotoFrame } from "@/components/photo-frame";
import { buttonClass, inputClass, secondaryClass } from "@/components/styles";

type BannerDraft = {
  id: number;
  title: string;
  lead: string;
  href: string;
  imagePath: string;
  sort: number;
  active: boolean;
};

export function BannerForm({
  action,
  slot,
  banner,
  suggestedSort = 0,
}: {
  action: (formData: FormData) => Promise<void>;
  slot: "slider" | "top" | "bottom";
  banner?: BannerDraft | null;
  suggestedSort?: number;
}) {
  const [preview, setPreview] = useState("");
  const frame = slot === "slider" ? "aspect-[2/1] max-w-xl" : "aspect-[2/1] max-w-sm";
  return (
    <form action={action} className="grid gap-3 rounded-md border border-line bg-card p-4">
      {banner ? <input type="hidden" name="id" value={banner.id} /> : null}
      <input type="hidden" name="slot" value={slot} />
      <PhotoFrame path={preview || banner?.imagePath} alt={banner?.title || ""} className={`${frame} w-full rounded-md bg-foam object-cover`} />
      <label className="grid gap-1 text-sm">
        Заголовок
        <input name="title" defaultValue={banner?.title ?? ""} className={inputClass} />
      </label>
      <label className="grid gap-1 text-sm">
        Текст
        <input name="lead" defaultValue={banner?.lead ?? ""} className={inputClass} />
      </label>
      <label className="grid gap-1 text-sm">
        Куда ведёт
        <input
          name="href"
          defaultValue={banner?.href ?? ""}
          placeholder="https://site.ru или /catalog/motors"
          spellCheck={false}
          className={inputClass}
        />
        <span className="text-xs text-muted">Адрес страницы. Если поле пустое, баннер никуда не ведёт.</span>
      </label>
      {slot === "slider" ? (
        <label className="text-sm">
          Порядок
          <input name="sort" defaultValue={banner?.sort ?? suggestedSort} className={inputClass} />
        </label>
      ) : (
        <input type="hidden" name="sort" value={banner?.sort ?? 0} />
      )}
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="active" className="h-4 w-4 accent-navy" defaultChecked={banner?.active ?? true} />
        Показывать на сайте
      </label>
      <label className="text-sm">
        {banner?.imagePath || preview ? "Заменить картинку" : "Картинка"}
        <input
          name="image"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className={`${inputClass} py-1`}
          onChange={(event) => {
            const file = event.target.files?.[0];
            setPreview((current) => {
              if (current) URL.revokeObjectURL(current);
              return file ? URL.createObjectURL(file) : "";
            });
          }}
        />
      </label>
      <div className="flex flex-wrap gap-2">
        <button name="intent" value="save" className={buttonClass}>
          Сохранить
        </button>
        {banner ? (
          <button
            name="intent"
            value="delete"
            className={secondaryClass}
            onClick={(event) => {
              if (!window.confirm("Удалить баннер?")) event.preventDefault();
            }}
          >
            Удалить
          </button>
        ) : null}
      </div>
    </form>
  );
}
