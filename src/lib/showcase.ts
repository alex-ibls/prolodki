import { asc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { banners, categories } from "@/db/schema";
import { subtreeIds } from "@/lib/catalog";
import { DomainError } from "@/lib/errors";
import { parseIntStrict } from "@/lib/format";
import { catalogHref, categoryPathMap } from "@/lib/sef";
import { withoutDemo } from "@/lib/taxonomy";
import { deleteStored, savePhoto } from "@/lib/uploads";

export type MenuCategory = {
  id: number;
  parentId: number | null;
  slug: string;
  name: string;
  sort: number;
  menuVisible: boolean;
  menuImage: string;
  menuSort: number;
};

export type CatalogMenuItem = {
  id: number;
  name: string;
  href: string;
  image: string;
};

export type HomeBanner = {
  id: number;
  title: string;
  href: string;
  image: string;
};

const maxSlides = 12;

function readSort(raw: string) {
  const text = raw.trim();
  if (!text) return 0;
  const sort = parseIntStrict(text);
  if (sort === null || sort > 10000) throw new DomainError("Порядок должен быть целым числом");
  return sort;
}

function readTitle(raw: string) {
  const value = raw.trim().replace(/\s+/g, " ");
  if (value.length > 120) throw new DomainError("Подпись — не больше 120 символов");
  return value;
}

function readHref(raw: string) {
  const value = raw.trim();
  if (!value) return "";
  if (value.length > 300) throw new DomainError("Ссылка слишком длинная");
  if (value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/\\")) return value;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new DomainError("Ссылка должна начинаться с / или быть адресом http(s)");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new DomainError("Ссылка должна начинаться с / или быть адресом http(s)");
  }
  return url.toString();
}

export async function catalogMenu(all: MenuCategory[]) {
  const live = withoutDemo(all);
  const paths = categoryPathMap(live);
  const items = live
    .filter((item) => item.menuVisible)
    .sort((a, b) => a.menuSort - b.menuSort || a.sort - b.sort || a.name.localeCompare(b.name, "ru"));
  const images = await fallbackImages(
    live,
    items.filter((item) => !item.menuImage).map((item) => item.id),
  );
  return items.map((item) => ({
    id: item.id,
    name: item.name,
    href: catalogHref(new URLSearchParams([["category", item.slug]]), paths),
    image: item.menuImage || images.get(item.id) || "",
  }));
}

async function fallbackImages(all: { id: number; parentId: number | null; slug: string }[], menuIds: number[]) {
  const map = new Map<number, string>();
  if (menuIds.length === 0) return map;
  const owners = new Map<number, number[]>();
  for (const menuId of menuIds) {
    const node = all.find((item) => item.id === menuId);
    if (!node) continue;
    for (const categoryId of subtreeIds(all, node.slug)) {
      const list = owners.get(categoryId) ?? [];
      list.push(menuId);
      owners.set(categoryId, list);
    }
  }
  const categoryIds = [...owners.keys()];
  if (categoryIds.length === 0) return map;
  const rows = await db.execute<{ category_id: number; path: string }>(sql`
    select distinct on (l.category_id) l.category_id, i.path
    from listing_images i
    inner join listings l on l.id = i.listing_id
    where l.status = 'published'
      and l.category_id in (${sql.join(
        categoryIds.map((id) => sql`${id}`),
        sql`, `,
      )})
    order by l.category_id, i.sort, l.created_at desc
  `);
  const byCategory = new Map<number, string>();
  for (const row of rows) byCategory.set(Number(row.category_id), row.path);
  for (const [categoryId, path] of byCategory) {
    for (const menuId of owners.get(categoryId) ?? []) {
      if (path && !map.has(menuId)) map.set(menuId, path);
    }
  }
  return map;
}

export async function homeBanners() {
  const rows = await db.select().from(banners).orderBy(asc(banners.sort), asc(banners.id));
  const slides = rows
    .filter((row) => row.slot === "slider" && row.active && row.imagePath)
    .map(toBanner);
  const square = rows.find((row) => row.slot === "square" && row.active && row.imagePath);
  return { slides, square: square ? toBanner(square) : null };
}

export async function adminBanners() {
  const rows = await db.select().from(banners).orderBy(asc(banners.sort), asc(banners.id));
  return {
    slides: rows.filter((row) => row.slot === "slider"),
    square: rows.find((row) => row.slot === "square") ?? null,
  };
}

function toBanner(row: { id: number; title: string; href: string; imagePath: string }): HomeBanner {
  return { id: row.id, title: row.title, href: row.href, image: row.imagePath };
}

export async function saveCatalogMenu(formData: FormData) {
  const ids = formData.getAll("id").map(String);
  if (ids.length > 500) throw new DomainError("Слишком много разделов");
  const unique = new Set(ids);
  if (unique.size !== ids.length) throw new DomainError("Не удалось прочитать меню");
  const all = await db.select().from(categories);
  const byId = new Map(all.map((item) => [String(item.id), item]));
  for (const id of ids) {
    const current = byId.get(id);
    if (!current) throw new DomainError("Категория не найдена");
    const sort = readSort(String(formData.get(`sort-${id}`) || ""));
    const visible = formData.get(`visible-${id}`) === "on";
    const file = formData.get(`image-${id}`);
    const clear = formData.get(`clear-${id}`) === "on";
    let image = current.menuImage;
    if (file instanceof File && file.size > 0) {
      const stored = await savePhoto("catalog-menu", file);
      if (stored) image = stored;
    } else if (clear) {
      image = "";
    }
    if (visible === current.menuVisible && sort === current.menuSort && image === current.menuImage) continue;
    await db
      .update(categories)
      .set({ menuVisible: visible, menuSort: sort, menuImage: image })
      .where(eq(categories.id, current.id));
    if (image !== current.menuImage && current.menuImage) await deleteStored(current.menuImage);
  }
}

export async function saveBanner(formData: FormData) {
  const intent = String(formData.get("intent") || "save");
  const idRaw = String(formData.get("id") || "");
  const id = idRaw ? Number(idRaw) : null;
  if (idRaw && (!Number.isInteger(id) || (id ?? 0) <= 0)) throw new DomainError("Баннер не найден");
  let current = id ? (await db.select().from(banners).where(eq(banners.id, id)).limit(1))[0] : undefined;
  if (id && !current) throw new DomainError("Баннер не найден");
  if (intent === "delete") {
    if (!current) throw new DomainError("Баннер не найден");
    await db.delete(banners).where(eq(banners.id, current.id));
    if (current.imagePath) await deleteStored(current.imagePath);
    return;
  }
  const slot = current?.slot ?? String(formData.get("slot") || "");
  if (slot !== "slider" && slot !== "square") throw new DomainError("Неизвестный баннер");
  if (!current && slot === "square") {
    current = (await db.select().from(banners).where(eq(banners.slot, "square")).limit(1))[0];
  }
  if (!current && slot === "slider") {
    const existing = await db.select({ id: banners.id }).from(banners).where(eq(banners.slot, "slider"));
    if (existing.length >= maxSlides) throw new DomainError("В слайдере не больше 12 баннеров");
  }
  const title = readTitle(String(formData.get("title") || ""));
  const href = readHref(String(formData.get("href") || ""));
  const sort = readSort(String(formData.get("sort") || ""));
  const active = formData.get("active") === "on";
  const file = formData.get("image");
  let image = current?.imagePath ?? "";
  if (file instanceof File && file.size > 0) {
    const stored = await savePhoto("banners", file);
    if (stored) image = stored;
  }
  if (!image) throw new DomainError("Добавьте картинку баннера");
  if (!current) {
    await db.insert(banners).values({ slot, title, href, imagePath: image, sort, active });
    return;
  }
  await db.update(banners).set({ title, href, imagePath: image, sort, active }).where(eq(banners.id, current.id));
  if (image !== current.imagePath && current.imagePath) await deleteStored(current.imagePath);
}
