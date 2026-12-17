import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { listings } from "@/db/schema";
import { allCategories } from "@/lib/catalog";
import { absoluteUrl } from "@/lib/seo";
import { catalogHref, categoryPathMap } from "@/lib/sef";
import { site } from "@/lib/site";
import { categoryPath, withoutDemo } from "@/lib/taxonomy";

export const publicPages = [
  { path: "/", title: "Главная", note: `Каталог лодок, катеров, моторов, прицепов и аксессуаров в г. ${site.city}` },
  { path: "/contacts", title: "Контакты", note: `Магазин в г. ${site.city}, телефон ${site.phone}, почта ${site.email}` },
  { path: "/service", title: "Сервисный центр", note: `Ремонт и обслуживание лодок и моторов в г. ${site.city}` },
  { path: "/tuning", title: "Тюнинг студия", note: "Тюнинг лодок и катеров" },
  { path: "/requisites", title: "Реквизиты", note: `${site.shortName}, ИНН ${site.inn}, ОГРНИП ${site.ogrnip}` },
  { path: "/privacy", title: "Политика конфиденциальности", note: "Обработка персональных данных" },
] as const;

export type SiteLink = {
  group: "page" | "category" | "product";
  title: string;
  url: string;
  note: string;
  updatedAt: Date;
};

function rubles(kopeks: number) {
  const value = kopeks / 100;
  const text = new Intl.NumberFormat("ru-RU", {
    maximumFractionDigits: Number.isInteger(value) ? 0 : 2,
  }).format(value);
  return `${text} ₽`;
}

export async function siteLinks(): Promise<SiteLink[]> {
  const categories = withoutDemo(await allCategories());
  const paths = categoryPathMap(categories);
  const now = new Date();
  const products = await db
    .select({
      title: listings.title,
      slug: listings.slug,
      brand: listings.brand,
      priceKopeks: listings.priceKopeks,
      city: listings.city,
      updatedAt: listings.updatedAt,
    })
    .from(listings)
    .where(eq(listings.status, "published"))
    .orderBy(asc(listings.title));

  return [
    ...publicPages.map((page) => ({
      group: "page" as const,
      title: page.title,
      url: absoluteUrl(page.path),
      note: page.note,
      updatedAt: now,
    })),
    ...categories.map((category) => ({
      group: "category" as const,
      title: category.name,
      url: absoluteUrl(catalogHref(new URLSearchParams([["category", category.slug]]), paths)),
      note: categoryPath(categories, category.id),
      updatedAt: now,
    })),
    ...products.map((product) => ({
      group: "product" as const,
      title: product.title,
      url: absoluteUrl(`/product/${product.slug}`),
      note: [product.brand, rubles(product.priceKopeks), `г. ${product.city || site.city}`].filter(Boolean).join(", "),
      updatedAt: product.updatedAt,
    })),
  ];
}
