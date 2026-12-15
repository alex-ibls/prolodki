import Link from "next/link";
import { bulkNomenclatureAction } from "@/actions/admin-bulk";
import { AdminTable } from "@/components/admin-table";
import { buttonClass, secondaryClass } from "@/components/styles";
import { adminHref, adminPageSize } from "@/lib/admin-list";
import { listNomenclature, nomenclatureColumns, nomenclatureSummary } from "@/lib/admin-records";
import { allCategories } from "@/lib/catalog";
import { requireManager } from "@/lib/guards";
import { readQuery } from "@/lib/query";
import { flattenCategories } from "@/lib/taxonomy";
import { SaveToast } from "@/components/save-toast";

export const metadata = { title: "Номенклатура" };

export default async function NomenclaturePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireManager();
  const { one } = await readQuery(searchParams);
  const [list, categories, stock] = await Promise.all([listNomenclature(one), allCategories(), nomenclatureSummary()]);
  return (
    <main>
      <AdminTable
        title="Номенклатура"
        lead="Управляйте товарами, ценами и остатками"
        summary={[
          { label: "Все товары", count: stock.total },
          { label: "В наличии", count: stock.inStock, dot: "green" },
          { label: "Нет в наличии", count: stock.outStock, dot: "red" },
        ]}
        basePath="/admin/nomenclature"
        exportHref={adminHref("/admin/export", {
          entity: "nomenclature",
          q: list.q,
          sort: list.sort,
          dir: list.dir,
          published: list.filters.published,
          category: list.filters.category,
          archive: list.filters.archive,
        })}
        columns={nomenclatureColumns}
        rows={list.rows}
        filters={[
          {
            key: "category",
            label: "Категория",
            value: list.filters.category ?? "",
            options: [
              { value: "", label: "Все категории" },
              ...flattenCategories(categories).map(({ category, depth }) => ({
                value: String(category.id),
                label: `${"— ".repeat(depth)}${category.name}`,
              })),
            ],
          },
          {
            key: "published",
            label: "Витрина",
            value: list.filters.published ?? "",
            options: [
              { value: "", label: "Все" },
              { value: "yes", label: "На витрине" },
              { value: "no", label: "Скрытые" },
            ],
          },
          {
            key: "archive",
            label: "Список",
            value: list.filters.archive ?? "",
            options: [
              { value: "", label: "Активные" },
              { value: "yes", label: "Архив" },
            ],
          },
        ]}
        bulk={
          list.filters.archive === "yes"
            ? [
                { value: "restore", label: "Вернуть из архива" },
                {
                  value: "purge",
                  label: "Удалить",
                  confirmTitle: "Удалить выбранные карточки?",
                  confirm: "Карточки исчезнут из списков.",
                },
              ]
            : [
                { value: "publish", label: "Опубликовать" },
                { value: "unpublish", label: "Снять с витрины" },
                {
                  value: "archive",
                  label: "В архив",
                  confirmTitle: "Переместить выбранные карточки в архив?",
                  confirm: "Они уйдут из активного списка и с витрины. Вернуть их можно из архива.",
                },
              ]
        }
        bulkAction={bulkNomenclatureAction}
        rowDelete={{
          value: "remove",
          label: "Удалить",
          confirmTitle: "Удалить карточку?",
          confirm: "Карточка исчезнет из списков.",
        }}
        q={list.q}
        sort={list.sort}
        dir={list.dir}
        page={list.page}
        pages={list.pages}
        total={list.total}
        pageSize={adminPageSize}
        error={one("error")}
        saved={one("saved") === "1" ? "1" : undefined}
        toolbar={
          <>
            <Link href="/admin/nomenclature/import" className={secondaryClass}>
              <CloudIcon />
              Загрузить Excel
            </Link>
            <Link href="/admin/nomenclature/new" className={buttonClass}>
              Добавить товар
              <span aria-hidden className="text-base leading-none">+</span>
            </Link>
          </>
        }
      />
      {one("saved") === "card" ? <SaveToast message="Карточка сохранена" /> : null}
    </main>
  );
}

function CloudIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden>
      <path d="M7 18h10a4 4 0 0 0 .4-8 5.5 5.5 0 0 0-10.6 1.6A3.5 3.5 0 0 0 7 18z" strokeLinejoin="round" />
      <path d="M12 11v6M9.5 13.5 12 11l2.5 2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
