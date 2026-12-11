"use client";

import { useRef, useState } from "react";
import { MarkdownView } from "@/components/markdown-view";
import { inputClass } from "@/components/styles";
import { listingDescriptionLimit } from "@/lib/description";

const tools = [
  { label: "Ж", title: "Жирный", before: "**", after: "**" },
  { label: "К", title: "Курсив", before: "*", after: "*" },
  { label: "H", title: "Заголовок", before: "### ", after: "" },
  { label: "•", title: "Список", before: "- ", after: "" },
  { label: "Ссылка", title: "Ссылка", before: "[", after: "](https://)" },
];

export function LimitedText({
  name,
  defaultValue = "",
  rows = 8,
  label = "Описание",
  disabled = false,
}: {
  name: string;
  defaultValue?: string;
  rows?: number;
  label?: string;
  disabled?: boolean;
}) {
  const field = useRef<HTMLTextAreaElement>(null);
  const [value, setValue] = useState(defaultValue);
  const used = value.length;
  const full = used >= listingDescriptionLimit;
  const width = Math.min(100, (used / listingDescriptionLimit) * 100);

  function apply(before: string, after: string) {
    const el = field.current;
    if (!el || disabled) return;
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const selected = value.slice(start, end) || "текст";
    const next = `${value.slice(0, start)}${before}${selected}${after}${value.slice(end)}`.slice(0, listingDescriptionLimit);
    setValue(next);
    const cursor = Math.min(start + before.length + selected.length + after.length, next.length);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(cursor, cursor);
    });
  }

  return (
    <div>
      {disabled ? null : (
        <div className="mb-1 flex flex-wrap gap-1">
          {tools.map((tool) => (
            <button
              key={tool.title}
              type="button"
              title={tool.title}
              className="rounded-[6px] border border-line bg-white px-2 py-1 text-xs font-semibold text-deep hover:border-navy"
              onClick={() => apply(tool.before, tool.after)}
            >
              {tool.label}
            </button>
          ))}
        </div>
      )}
      <textarea
        ref={field}
        name={name}
        aria-label={label}
        rows={rows}
        maxLength={listingDescriptionLimit}
        value={value}
        readOnly={disabled}
        onChange={(event) => setValue(event.target.value.slice(0, listingDescriptionLimit))}
        className={inputClass}
      />
      <div className="mt-2 flex items-center gap-3">
        <div className="h-1.5 flex-1 overflow-hidden rounded-[6px] bg-paper">
          <div className="h-full rounded-[6px] bg-moss" style={{ width: `${width}%`, backgroundColor: "var(--moss)" }} />
        </div>
        <span className={`shrink-0 text-xs ${full ? "font-semibold text-copper" : "text-muted"}`}>
          {used} / {listingDescriptionLimit}
        </span>
      </div>
      <div className="mt-2 rounded-[6px] border border-line bg-paper p-3">
        <p className="mb-1 text-xs text-muted">Так будет на сайте</p>
        {value.trim() ? <MarkdownView source={value} /> : <p className="text-sm text-muted">Пусто</p>}
      </div>
    </div>
  );
}
