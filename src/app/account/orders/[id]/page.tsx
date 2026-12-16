import { notFound, redirect } from "next/navigation";
import { OrderView } from "@/components/order-view";
import { ErrorNote } from "@/components/catalog-ui";
import { canManageLine, getOrderBundle, isPersonalOrder } from "@/lib/orders";
import { readQuery } from "@/lib/query";
import { getCurrentUser } from "@/lib/session";

export default async function BuyerOrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  const { one } = await readQuery(searchParams);
  const user = await getCurrentUser();
  if (!user) return null;
  const order = await getOrderBundle(id);
  if (!order) notFound();
  if (!isPersonalOrder(user, order)) {
    if (order.items.some((line) => canManageLine(user, line))) redirect(`/account/sales/${order.id}`);
    notFound();
  }
  return (
    <main className="grid gap-3">
      <ErrorNote message={one("error")} />
      <OrderView order={order} user={user} isBuyer back={`/account/orders/${order.id}`} />
    </main>
  );
}
