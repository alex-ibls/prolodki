import { cancelOrderAction, transitionLineAction } from "@/actions/store";
import { MetrikaPurchase } from "@/components/metrika-commerce";
import { CrumbTitle } from "@/components/breadcrumbs";
import { PhotoFrame } from "@/components/photo-frame";
import { buttonClass, secondaryClass } from "@/components/styles";
import { formatRub, orderCode } from "@/lib/format";
import { fulfillmentLabel, lineStatusLabel, lineStatusText, orderStatusLabel, paymentLabel } from "@/lib/labels";
import {
  canManageLine,
  deriveOrderStatus,
  managerActions,
  orderLineFacts,
  supplyPath,
  type OrderLineFact,
  type OrderStatus,
} from "@/lib/orders";
import type { CurrentUser } from "@/lib/session";

type Line = {
  id: string;
  title: string;
  qty: number;
  priceKopeks: number;
  options: string;
  detail: string;
  listingId: string | null;
  nomenclatureId: string | null;
  lineStatus: OrderStatus;
  supply: boolean;
  settled: boolean;
  statusOn: string | null;
  sellerUserId: string | null;
  organizationId: string | null;
};

type OrderShape = {
  id: string;
  orderNo: number;
  buyerId: string | null;
  paymentMethod: "invoice" | "cash" | "agreement";
  fulfillment: "pickup" | "delivery_agreed";
  contactName: string;
  phone: string;
  city: string;
  comment: string;
  createdAt: Date;
  items: Line[];
};

export async function OrderView({
  order,
  user,
  isBuyer,
  back,
}: {
  order: OrderShape;
  user: CurrentUser | null;
  isBuyer: boolean;
  back: string;
}) {
  const lines = isBuyer || !user ? order.items : order.items.filter((line) => canManageLine(user, line));
  const facts = isBuyer ? null : await orderLineFacts(lines);
  const status = deriveOrderStatus(lines);
  const buyerCanCancel = isBuyer && lines.length > 0 && lines.every((line) => line.lineStatus === "placed");
  const createdAt = order.createdAt instanceof Date ? order.createdAt.toISOString() : String(order.createdAt);
  return (
    <article className="rounded-3xl border border-line bg-card p-4">
      <MetrikaPurchase
        orderId={String(order.orderNo)}
        createdAt={createdAt}
        products={order.items.map((line) => ({
          id: line.listingId || line.id,
          name: line.title,
          price: line.priceKopeks / 100,
          quantity: line.qty,
        }))}
      />
      <CrumbTitle label={`Заказ ${orderCode(order.orderNo)}`} />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-extrabold tracking-tight text-deep md:text-2xl">Заказ {orderCode(order.orderNo)}</h1>
          <p className="text-sm text-muted">
            {orderStatusLabel[status]} · {paymentLabel[order.paymentMethod]} · {fulfillmentLabel[order.fulfillment]}
          </p>
        </div>
        {buyerCanCancel ? (
          <form action={cancelOrderAction}>
            <input type="hidden" name="orderId" value={order.id} />
            <button className={secondaryClass}>Отменить заказ</button>
          </form>
        ) : null}
      </div>
      <p className="mt-3 text-sm">
        {order.contactName}, {order.phone}
        {order.city ? `, ${order.city}` : ""}
      </p>
      {order.comment ? <p className="mt-2 text-sm text-muted">{order.comment}</p> : null}
      <ul className="mt-4 divide-y divide-line">
        {lines.map((line) => {
          const actions = !isBuyer && user && canManageLine(user, line) ? managerActions(line, order.fulfillment) : [];
          const path = line.supply && line.lineStatus !== "cancelled" ? supplyPath(order.fulfillment) : [];
          const fact = facts?.get(line.id);
          return (
            <li key={line.id} className="grid gap-3 py-3">
              {fact ? (
                <ManagerLine line={line} fact={fact} />
              ) : (
                <div>
                  <p>{line.title}</p>
                  <p className="text-sm text-muted">
                    {line.qty} × {formatRub(line.priceKopeks)} · {lineStatusText(line.lineStatus, line.statusOn)}
                  </p>
                  {line.supply ? <p className="text-sm text-muted">Нет в наличии, остаток не меняется</p> : null}
                </div>
              )}
              {path.length > 0 ? (
                <ol className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
                  {path.map((step) => (
                    <li key={step} className={step === line.lineStatus ? "font-semibold text-deep" : "text-muted"}>
                      {lineStatusLabel[step]}
                    </li>
                  ))}
                </ol>
              ) : null}
              {actions.length > 0 ? (
                <div className="flex flex-wrap items-end gap-2">
                  {actions.map((action) => (
                    <form key={action.next} action={transitionLineAction} className="flex flex-wrap items-end gap-2">
                      <input type="hidden" name="itemId" value={line.id} />
                      <input type="hidden" name="orderId" value={order.id} />
                      <input type="hidden" name="next" value={action.next} />
                      <input type="hidden" name="back" value={back} />
                      {action.date ? (
                        <label className="grid text-xs text-muted">
                          {action.date === "supply" ? "Дата поставки" : "Дата"}
                          <input type="date" name="statusOn" required className="border border-line bg-white px-3 py-2 text-sm text-ink" />
                        </label>
                      ) : null}
                      <button className={action.next === "cancelled" ? secondaryClass : buttonClass}>{action.label}</button>
                    </form>
                  ))}
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </article>
  );
}

function ManagerLine({
  line,
  fact,
}: {
  line: Pick<Line, "title" | "qty" | "priceKopeks" | "lineStatus" | "statusOn" | "supply">;
  fact: OrderLineFact;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-[8rem_minmax(0,1fr)]">
      <PhotoFrame
        path={fact.imagePath || undefined}
        alt=""
        className="h-28 w-full rounded-[6px] object-contain sm:h-24 sm:w-32 sm:object-cover"
      />
      <div className="min-w-0">
        <p className="font-semibold">{fact.title || line.title}</p>
        {fact.sku ? <p className="mt-1 text-sm text-muted">Артикул {fact.sku}</p> : null}
        <dl className="mt-3 divide-y divide-line border-y border-line text-sm">
          {fact.baseKopeks != null ? (
            <div className="flex items-start justify-between gap-3 py-2">
              <dt>Базовая цена</dt>
              <dd className="shrink-0 font-medium text-deep">{formatRub(fact.baseKopeks)}</dd>
            </div>
          ) : null}
          {fact.options.map((option, index) => (
            <div key={`${option.sku}-${option.name}-${index}`} className="flex items-start justify-between gap-3 py-2">
              <dt>
                {option.name}
                {option.sku ? <span className="mt-0.5 block text-xs text-muted">Артикул {option.sku}</span> : null}
              </dt>
              <dd className="shrink-0 text-muted">
                {option.priceKopeks > 0 ? `+ ${formatRub(option.priceKopeks)}` : "без доплаты"}
              </dd>
            </div>
          ))}
          {line.qty > 1 ? (
            <div className="flex items-start justify-between gap-3 py-2">
              <dt>Количество</dt>
              <dd className="shrink-0 text-muted">
                {line.qty} × {formatRub(line.priceKopeks)}
              </dd>
            </div>
          ) : null}
        </dl>
        {fact.baseKopeks == null && fact.options.length > 0 ? (
          <p className="mt-2 text-sm text-muted">Цены комплектации из каталога не сходятся с суммой заказа.</p>
        ) : null}
        <p className="mt-3 text-2xl font-bold text-deep">{formatRub(line.priceKopeks * line.qty)}</p>
        <p className="mt-1 text-sm text-muted">{lineStatusText(line.lineStatus, line.statusOn)}</p>
        {line.supply ? <p className="mt-1 text-sm text-muted">Нет в наличии, остаток не меняется</p> : null}
      </div>
    </div>
  );
}
