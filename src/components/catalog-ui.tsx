import Link from "next/link";
import { CompareButton } from "@/components/compare-ui";
import { FavoriteButton } from "@/components/product-actions";
import { PhotoFrame } from "@/components/photo-frame";
import { coverPath } from "@/lib/cover";
import { actionClass } from "@/components/styles";
import { SpecIcon } from "@/components/spec-icon";
import { formatOffer, formatPhone, formatRub } from "@/lib/format";
import { catalogHref } from "@/lib/sef";
import { site } from "@/lib/site";

type SpecSource = {
  valueNumber: number | null;
  valueText?: string | null;
  definition: { code: string; name: string; unit: string; cardOrder: number; featured?: boolean; icon?: string };
};

export type CardData = {
  id?: string;
  slug: string;
  title: string;
  priceKopeks: number;
  compareAtKopeks: number | null;
  city: string;
  quantity: number;
  condition: "new" | "used";
  onOrder: boolean;
  source: "company" | "individual";
  images: { path: string; kind?: string | null; posterPath?: string | null }[];
  attributes: SpecSource[];
  category?: { name: string; slug?: string; href?: string } | null;
  brand?: string;
  brandHref?: string;
  createdAt?: Date | string | null;
  phone?: string | null;
  configurable?: boolean;
  saved?: boolean;
};

export function specsOf(item: { attributes: SpecSource[] }) {
  return item.attributes
    .filter((attr) => attr.definition.cardOrder > 0 && (attr.valueNumber !== null || Boolean(attr.valueText?.trim())))
    .sort((a, b) => a.definition.cardOrder - b.definition.cardOrder);
}

export function specValue(spec: SpecSource) {
  const text = spec.valueText?.trim();
  const raw = text || (spec.valueNumber === null ? "" : String(spec.valueNumber));
  const unit = spec.definition.unit.trim();
  if (!unit || raw.endsWith(unit)) return raw;
  return unit === "°" ? `${raw}${unit}` : `${raw} ${unit}`;
}

function specAmount(spec: SpecSource) {
  const text = spec.valueText?.trim() ?? "";
  const raw = text || (spec.valueNumber === null ? "" : String(spec.valueNumber));
  const unit = spec.definition.unit.trim();
  if (unit && raw.endsWith(unit)) return raw.slice(0, -unit.length).trim();
  return raw;
}

export function highlightSpecs(item: { attributes: SpecSource[] }) {
  return item.attributes
    .filter((attr) => attr.definition.featured && (attr.valueNumber !== null || Boolean(attr.valueText?.trim())))
    .sort((a, b) => a.definition.cardOrder - b.definition.cardOrder || a.definition.name.localeCompare(b.definition.name, "ru"));
}

export function HighlightSpecs({ items }: { items: SpecSource[] }) {
  if (items.length === 0) return null;
  return (
    <ul className="mt-3 flex max-w-full flex-wrap gap-1.5">
      {items.map((spec) => {
        const text = spec.valueText?.trim() ?? "";
        const raw = text || (spec.valueNumber === null ? "" : String(spec.valueNumber));
        const unit = spec.definition.unit.trim();
        const value = unit && raw.endsWith(unit) ? raw.slice(0, -unit.length).trim() : raw;
        return (
          <li key={spec.definition.code} className="flex min-w-0 flex-col items-center px-3 py-1 text-center">
            <span className="text-[10px] leading-3 text-muted">{spec.definition.name}</span>
            <span className="text-sm font-semibold leading-4 text-deep">
              {value}
              {unit ? <span className="ml-0.5 text-xs font-medium">{unit}</span> : null}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export function SpecGrid({ items }: { items: { key: string; code: string; icon?: string; label: string; value: string; href?: string }[] }) {
  if (items.length === 0) return null;
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-3">
      {items.map((item) => (
        <li key={item.key} className="flex min-w-0 items-center gap-2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-paper text-deep">
            <SpecIcon icon={item.icon} code={item.code} />
          </span>
          <span className="min-w-0">
            <span className="block text-xs leading-4 text-muted">{item.label}</span>
            {item.href ? (
              <Link href={item.href} className="block truncate text-sm font-semibold text-deep hover:text-navy">
                {item.value}
              </Link>
            ) : (
              <span className="block text-sm font-semibold text-ink">{item.value}</span>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function ProductCard({ item, layout = "grid" }: { item: CardData; layout?: "grid" | "list" }) {
  const photo = coverPath(item.images[0]);
  const specs = highlightSpecs(item);
  const stock = item.quantity > 0 ? "В наличии" : item.onOrder ? "Под заказ" : "Нет в наличии";
  const list = layout === "list";
  const buy =
    item.source === "company" && item.priceKopeks > 0 ? (
      <Link href={`/product/${item.slug}`} className={`${actionClass} ${list ? "shrink-0" : "w-full"}`}>
        {item.quantity > 0 ? "Купить" : "Заказать"}
      </Link>
    ) : null;
  const category =
    item.category?.name && item.category.href ? (
      <Link
        href={item.category.href}
        className={
          list
            ? "mr-auto min-w-0 truncate text-xs text-muted hover:text-navy"
            : "mt-2 block px-3 pb-3 text-center text-xs text-muted hover:text-navy"
        }
      >
        {item.category.name}
      </Link>
    ) : list ? null : (
      <span className="block pb-3" />
    );
  return (
    <article className={`group flex h-full min-w-0 overflow-hidden rounded-3xl border border-line bg-white shadow-sm ${list ? "flex-row" : "flex-col"}`}>
      <div className={`relative ${list ? "w-52 shrink-0" : ""}`}>
        <Link href={`/product/${item.slug}`} className="block">
          <span className="relative block overflow-hidden bg-white">
            <PhotoFrame
              path={photo}
              alt={item.title}
              width={960}
              height={list ? 960 : 600}
              className={`${list ? "aspect-square" : "aspect-[16/10]"} block h-full w-full object-cover`}
            />
            {item.condition === "used" ? (
              <span className="absolute left-2 top-2 rounded-md bg-deep/80 px-1.5 py-0.5 text-[11px] font-medium text-white">БУ</span>
            ) : null}
          </span>
        </Link>
        {item.id ? (
          <div className="absolute top-2 right-2 z-10 flex items-center gap-1">
            <FavoriteButton listingId={item.id} slug={item.slug} saved={item.saved === true} stay />
            <CompareButton id={item.id} variant="card" />
          </div>
        ) : null}
      </div>
      <div className={`flex min-w-0 flex-1 flex-col ${list ? "p-3" : ""}`}>
        <div className={list ? "" : "px-3 pt-3"}>
          <p className="flex flex-wrap items-baseline gap-x-2">
            <span className="text-xl font-extrabold leading-none tracking-tight text-deep">{formatOffer(item.priceKopeks)}</span>
            {item.compareAtKopeks && item.compareAtKopeks > item.priceKopeks ? (
              <span className="text-xs text-muted line-through">{formatRub(item.compareAtKopeks)}</span>
            ) : null}
          </p>
          <Link href={`/product/${item.slug}`} className="mt-2 line-clamp-2 text-sm font-semibold leading-5 text-deep hover:text-navy">
            {item.title}
          </Link>
          {item.brand ? (
            item.brandHref ? (
              <Link href={item.brandHref} className="mt-1 block truncate text-xs text-muted hover:text-navy">
                {item.brand}
              </Link>
            ) : (
              <span className="mt-1 block truncate text-xs text-muted">{item.brand}</span>
            )
          ) : null}
          <p className={`mt-2 text-xs font-medium ${item.quantity > 0 ? "text-emerald-600" : "text-muted"}`}>{stock}</p>
          {specs.length ? (
            <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
              {specs.map((spec) => (
                <span key={spec.definition.code} className="inline-flex items-center gap-1 whitespace-nowrap">
                  <SpecIcon icon={spec.definition.icon || ""} className="h-4 w-4 shrink-0 text-navy" />
                  {specAmount(spec)}
                </span>
              ))}
            </p>
          ) : null}
        </div>
        {list ? (
          <div className="mt-auto flex items-end justify-end gap-3 pt-3">
            {category}
            {buy}
          </div>
        ) : (
          <div className="mt-auto">
            {buy ? <div className="px-3 pt-3">{buy}</div> : null}
            {category}
          </div>
        )}
      </div>
    </article>
  );
}

function categoryLink(category: CardData["category"], paths: Record<string, string>) {
  if (!category?.name) return null;
  const href = category.href || (category.slug ? catalogHref(new URLSearchParams({ category: category.slug }), paths) : "");
  if (!href) return null;
  return { name: category.name, href };
}

export function listingCard(
  item: CardData & { brandRef?: { slug: string } | null },
  paths: Record<string, string> = {},
): CardData {
  return {
    id: item.id,
    slug: item.slug,
    title: item.title,
    priceKopeks: item.priceKopeks,
    compareAtKopeks: item.compareAtKopeks,
    city: item.city,
    quantity: item.quantity,
    condition: item.condition,
    onOrder: item.onOrder,
    source: item.source,
    images: item.images.map((image) => ({ path: image.path, kind: image.kind, posterPath: image.posterPath })),
    attributes: item.attributes.map((attr) => ({
      valueNumber: attr.valueNumber,
      valueText: attr.valueText,
      definition: {
        code: attr.definition.code,
        name: attr.definition.name,
        unit: attr.definition.unit,
        cardOrder: attr.definition.cardOrder,
        featured: attr.definition.featured,
        icon: attr.definition.icon,
      },
    })),
    category: categoryLink(item.category, paths),
    brand: item.brand,
    brandHref: item.brandHref || (item.brandRef?.slug ? catalogHref(new URLSearchParams([["brand", item.brandRef.slug]]), paths) : ""),
    createdAt: item.createdAt,
    configurable: item.configurable === true,
  };
}

export function companyPhone(item: { source: string; phone?: string | null }) {
  if (item.source !== "company") return "";
  return formatPhone(item.phone?.trim() || site.phone);
}

export function telHref(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("8")) return `tel:+7${digits.slice(1)}`;
  if (digits.length === 11 && digits.startsWith("7")) return `tel:+${digits}`;
  return `tel:${digits || phone}`;
}

export function ProductGrid({ items, layout = "grid" }: { items: CardData[]; layout?: "grid" | "list" }) {
  if (items.length === 0) {
    return <p className="text-muted">В этой подборке пока нет товаров.</p>;
  }
  return (
    <div className={layout === "list" ? "grid gap-3" : "grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-4"}>
      {items.map((item) => (
        <ProductCard key={item.slug} item={item} layout={layout} />
      ))}
    </div>
  );
}

export function ErrorNote({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800">{message}</p>;
}

export function SavedNote({ saved }: { saved?: string }) {
  if (!saved) return null;
  return <p className="rounded-md bg-foam px-4 py-3 text-sm text-deep">Сохранено.</p>;
}
