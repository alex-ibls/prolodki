"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

export function EditorTabs({
  tabs,
}: {
  tabs: { id: string; label: string; content: ReactNode }[];
}) {
  const root = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState(tabs[0]?.id ?? "");

  function show(id: string) {
    const node = root.current;
    if (!node) return;
    for (const panel of node.querySelectorAll<HTMLElement>("[data-editor-tab]")) {
      panel.hidden = panel.dataset.editorTab !== id;
    }
    setTab(id);
  }

  useEffect(() => {
    const form = root.current?.closest("form");
    if (!form) return;
    function onInvalid(event: Event) {
      const field = event.target;
      if (!(field instanceof HTMLElement)) return;
      const id = field.closest<HTMLElement>("[data-editor-tab]")?.dataset.editorTab;
      if (id) show(id);
    }
    form.addEventListener("invalid", onInvalid, true);
    return () => form.removeEventListener("invalid", onInvalid, true);
  }, []);

  return (
    <div ref={root}>
      <div role="tablist" aria-label="Разделы карточки" className="flex gap-4 overflow-x-auto border-b border-line">
        {tabs.map((item) => {
          const active = item.id === tab;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={`shrink-0 whitespace-nowrap border-b-2 px-1 py-2 text-sm font-semibold ${active ? "border-moss text-deep" : "border-transparent text-muted"}`}
              onClick={() => show(item.id)}
            >
              {item.label}
            </button>
          );
        })}
      </div>
      {tabs.map((item) => (
        <div key={item.id} data-editor-tab={item.id} hidden={item.id !== tab} className="mt-3 grid gap-3">
          {item.content}
        </div>
      ))}
    </div>
  );
}
