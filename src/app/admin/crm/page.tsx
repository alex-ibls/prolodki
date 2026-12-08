import { AdminTable } from "@/components/admin-table";
import { adminHref, adminPageSize } from "@/lib/admin-list";
import { listUsers, userColumns } from "@/lib/admin-records";
import { requireManager } from "@/lib/guards";
import { staffRoleLabel } from "@/lib/labels";
import { readQuery } from "@/lib/query";

export const metadata = { title: "Пользователи" };

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireManager();
  const { one } = await readQuery(searchParams);
  const list = await listUsers(one);
  return (
    <main>
      <AdminTable
        title="Пользователи"
        basePath="/admin/crm"
        exportHref={adminHref("/admin/export", { entity: "users", q: list.q, sort: list.sort, dir: list.dir, role: list.filters.role })}
        columns={userColumns}
        rows={list.rows}
        filters={[
          {
            key: "role",
            label: "Роль",
            value: list.filters.role ?? "",
            options: [
              { value: "", label: "Все роли" },
              ...Object.entries(staffRoleLabel).map(([value, label]) => ({ value, label })),
            ],
          },
        ]}
        q={list.q}
        sort={list.sort}
        dir={list.dir}
        page={list.page}
        pages={list.pages}
        total={list.total}
        pageSize={adminPageSize}
        error={one("error")}
        saved={one("saved")}
      />
    </main>
  );
}
