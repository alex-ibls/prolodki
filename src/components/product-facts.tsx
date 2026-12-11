"use client";

import { useState } from "react";
import { SpecGrid } from "@/components/catalog-ui";
import { MarkdownView } from "@/components/markdown-view";
import { reviewList } from "@/lib/videos";

type Spec = { key: string; code: string; icon?: string; label: string; value: string; href?: string };
type Tab = "description" | "specs" | "reviews" | "equipment";

export function ProductFacts({
  description,
  specs,
  reviewVideos = "",
  baseEquipment = "",
}: {
  description: string;
  specs: Spec[];
  reviewVideos?: string;
  baseEquipment?: string;
}) {
  const text = description.trim();
  const equipment = baseEquipment.trim();
  const reviews = reviewList(reviewVideos);
  const [tab, setTab] = useState<Tab>(text ? "description" : "specs");
  return (
    <section>
      <div role="tablist" aria-label="Описание товара" className="flex gap-4 overflow-x-auto border-b border-line">
        <TabButton id="description" active={tab === "description"} onClick={() => setTab("description")}>
          Описание
        </TabButton>
        <TabButton id="specs" active={tab === "specs"} onClick={() => setTab("specs")}>
          Характеристики
        </TabButton>
        <TabButton id="reviews" active={tab === "reviews"} onClick={() => setTab("reviews")}>
          Обзоры
        </TabButton>
        <TabButton id="equipment" active={tab === "equipment"} onClick={() => setTab("equipment")}>
          Базовая комплектация
        </TabButton>
      </div>
      <div className="mt-3" role="tabpanel">
        {tab === "description" ? (
          text ? <MarkdownView source={text} /> : <p className="text-sm text-muted">Описание пока не заполнено.</p>
        ) : null}
        {tab === "specs" ? (
          specs.length ? <SpecGrid items={specs} /> : <p className="text-sm text-muted">Характеристики пока не заполнены.</p>
        ) : null}
        {tab === "reviews" ? (
          reviews.length ? (
            <div className="grid gap-4">
              {reviews.map((video) => (
                <iframe
                  key={video.href}
                  src={video.embed}
                  title="Обзор"
                  className="aspect-video w-full rounded-[6px] bg-deep"
                  allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
                  allowFullScreen
                  loading="lazy"
                />
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted">Обзоров пока нет.</p>
          )
        ) : null}
        {tab === "equipment" ? (
          equipment ? <MarkdownView source={equipment} /> : <p className="text-sm text-muted">Базовая комплектация пока не заполнена.</p>
        ) : null}
      </div>
    </section>
  );
}

function TabButton({
  id,
  active,
  onClick,
  children,
}: {
  id: string;
  active: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      role="tab"
      id={`product-tab-${id}`}
      aria-selected={active}
      className={`shrink-0 whitespace-nowrap border-b-2 px-1 py-2 text-sm font-semibold ${active ? "border-moss text-deep" : "border-transparent text-muted"}`}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
