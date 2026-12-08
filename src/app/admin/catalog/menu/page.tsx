import { saveCatalogMenuAction } from "@/actions/showcase";
import { CatalogMenuEditor } from "@/components/catalog-menu-editor";
import { allCategories } from "@/lib/catalog";
import { requireManager } from "@/lib/guards";
import { readQuery } from "@/lib/query";
import { categoryPath, flattenCategories, withoutDemo } from "@/lib/taxonomy";

export const metadata = { title: "Меню каталога" };

export default async function CatalogMenuPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireManager();
  const { one } = await readQuery(searchParams);
  const categories = withoutDemo(await allCategories());
  const byId = new Map(categories.map((item) => [item.id, item]));
  const rows = flattenCategories(categories).flatMap(({ category, depth }) => {
    const full = byId.get(category.id);
    if (!full) return [];
    return [
      {
        id: full.id,
        name: full.name,
        path: categoryPath(categories, full.id),
        depth,
        visible: full.menuVisible,
        image: full.menuImage,
        sort: full.menuSort,
      },
    ];
  });
  return (
    <main className="grid gap-4">
      <div>
        <h1 className="text-2xl sm:text-3xl">Меню каталога</h1>
        <p className="mt-2 max-w-3xl text-sm text-muted">
          Отметьте разделы для кнопки «Каталог» в шапке. Своя картинка необязательна: если её нет, на сайте
          показывается фото товара из раздела.
        </p>
      </div>
      {one("error") ? <p className="text-sm text-red-700">{one("error")}</p> : null}
      {one("saved") ? <p className="text-sm text-moss">Сохранено.</p> : null}
      <CatalogMenuEditor rows={rows} action={saveCatalogMenuAction} />
    </main>
  );
}
