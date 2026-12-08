import Link from "next/link";
import { desc, eq, inArray } from "drizzle-orm";
import { notFound } from "next/navigation";
import { updateUserRoleAction } from "@/actions/admin";
import { CrumbTitle } from "@/components/breadcrumbs";
import { buttonClass, inputClass, panelClass } from "@/components/styles";
import { db } from "@/db";
import { orderItems, orders, users } from "@/db/schema";
import { formatDate, formatPhone, formatRub, orderCode } from "@/lib/format";
import { requireManager } from "@/lib/guards";
import { lineStatusLabel, staffRoleLabel, userRoleName } from "@/lib/labels";
import { deriveOrderStatus } from "@/lib/orders";
import { readQuery } from "@/lib/query";

export default async function UserPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireManager();
  const { id } = await params;
  const { one } = await readQuery(searchParams);
  const [person] = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      phone: users.phone,
      city: users.city,
      staffRole: users.staffRole,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(eq(users.id, id));
  if (!person) notFound();
  const orderRows = await db.select().from(orders).where(eq(orders.buyerId, person.id)).orderBy(desc(orders.createdAt));
  const lineRows = orderRows.length
    ? await db
        .select({
          orderId: orderItems.orderId,
          title: orderItems.title,
          priceKopeks: orderItems.priceKopeks,
          qty: orderItems.qty,
          lineStatus: orderItems.lineStatus,
          organizationId: orderItems.organizationId,
        })
        .from(orderItems)
        .where(inArray(orderItems.orderId, orderRows.map((order) => order.id)))
    : [];
  const ownRole = actor.id === person.id;
  return (
    <main className="grid gap-6">
      <CrumbTitle label={person.name} />
      <div>
        <h1 className="text-3xl">{person.name}</h1>
        <p className="mt-1 text-sm text-muted">{person.email}</p>
      </div>
      {one("error") ? <p className="text-sm text-red-700">{one("error")}</p> : null}
      {one("saved") ? <p className="text-sm text-moss">Роль сохранена.</p> : null}
      <section className={`${panelClass} grid gap-2 text-sm`}>
        <p>Телефон: {person.phone ? formatPhone(person.phone) : "—"}</p>
        <p>Город: {person.city.trim() || "—"}</p>
        <p>Регистрация: {formatDate(person.createdAt)}</p>
        <p>Заказов: {orderRows.length}</p>
      </section>
      <section className={panelClass}>
        <h2 className="text-lg">Роль</h2>
        {ownRole ? (
          <p className="mt-2 text-sm">{userRoleName(person.staffRole)}. Свою роль изменить нельзя.</p>
        ) : (
          <form action={updateUserRoleAction} className="mt-3 flex flex-wrap items-end gap-3">
            <input type="hidden" name="id" value={person.id} />
            <label className="text-sm">
              Роль
              <select name="role" defaultValue={person.staffRole ?? "user"} className={inputClass}>
                {Object.entries(staffRoleLabel).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <button className={buttonClass}>Сохранить</button>
          </form>
        )}
      </section>
      <section className="grid gap-3">
        <h2 className="text-lg">Заказы</h2>
        {orderRows.length === 0 ? <p className="text-sm text-muted">Заказов нет.</p> : null}
        {orderRows.length > 0 ? (
          <div className="overflow-x-auto rounded-2xl border border-line bg-card">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead className="text-muted">
                <tr>
                  <th className="px-3 py-3 font-medium">Заказ</th>
                  <th className="px-3 py-3 font-medium">Статус</th>
                  <th className="px-3 py-3 font-medium">Сумма</th>
                  <th className="px-3 py-3 font-medium">Дата</th>
                </tr>
              </thead>
              <tbody>
                {orderRows.map((order) => {
                  const lines = lineRows.filter((line) => line.orderId === order.id);
                  const amount = lines.reduce((sum, line) => sum + line.priceKopeks * line.qty, 0);
                  const company = lines.some((line) => line.organizationId);
                  const code = orderCode(order.orderNo);
                  return (
                    <tr key={order.id} className="border-t border-line">
                      <td className="px-3 py-3">
                        {company ? (
                          <Link href={`/admin/orders/${order.id}`} className="font-semibold text-navy">
                            {code}
                          </Link>
                        ) : (
                          code
                        )}
                      </td>
                      <td className="px-3 py-3">{lineStatusLabel[lines.length ? deriveOrderStatus(lines) : "placed"]}</td>
                      <td className="px-3 py-3">{formatRub(amount)}</td>
                      <td className="px-3 py-3">{formatDate(order.createdAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>
    </main>
  );
}
