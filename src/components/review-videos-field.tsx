"use client";

import { useState } from "react";
import { inputClass, secondaryClass } from "@/components/styles";
import { reviewVideoLimit } from "@/lib/videos";

export function ReviewVideosField({ urls, disabled = false }: { urls: string[]; disabled?: boolean }) {
  const [rows, setRows] = useState(() =>
    (urls.length ? urls : [""]).map((url) => ({ key: crypto.randomUUID(), url })),
  );
  return (
    <div className="grid gap-2 text-sm">
      <div>
        <p>Обзоры</p>
        <p className="text-xs text-muted">Ссылки VK Видео или Rutube. Не больше {reviewVideoLimit}.</p>
      </div>
      {rows.map((row) => (
        <div key={row.key} className="flex items-center gap-2">
          <input
            name="reviewVideo"
            value={row.url}
            disabled={disabled}
            placeholder="https://vkvideo.ru/video… или https://rutube.ru/video/…"
            onChange={(event) =>
              setRows(rows.map((item) => (item.key === row.key ? { ...item, url: event.target.value } : item)))
            }
            className={`${inputClass} min-w-0 flex-1`}
          />
          {disabled ? null : (
            <button
              type="button"
              className={`${secondaryClass} shrink-0`}
              onClick={() => setRows(rows.filter((item) => item.key !== row.key))}
            >
              Удалить
            </button>
          )}
        </div>
      ))}
      {disabled || rows.length >= reviewVideoLimit ? null : (
        <button
          type="button"
          className={`${secondaryClass} justify-self-start`}
          onClick={() => setRows([...rows, { key: crypto.randomUUID(), url: "" }])}
        >
          Добавить видео
        </button>
      )}
    </div>
  );
}
