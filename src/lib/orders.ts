import { and, asc, eq, inArray, isNull } from "drizzle-orm";
import { db, type Tx } from "@/db";
import {
  cartItems,
  customers,
  kitItems,
  listingImages,
  listings,
  nomenclature,
  nomenclatureImages,
  orderItems,
  orders,
  stockMovements,
} from "@/db/schema";
import { coverPath } from "@/lib/cover";
import { DomainError } from "@/lib/errors";
import type { CurrentUser } from "@/lib/session";
import { quoteKit } from "@/lib/kit";
import { availableOf } from "@/lib/stock";

export const orderStatusValues = [
  "placed",
  "awaiting_manufacturer",
  "sent_to_manufacturer",
  "awaiting_supply",
  "at_warehouse",
  "shipped_to_buyer",
  "awaiting_buyer",
  "delivered",
  "confirmed",
  "cancelled",
  "completed",
] as const;

export type OrderStatus = (typeof orderStatusValues)[number];
export type Fulfillment = "pickup" | "delivery_agreed";
export type StatusDateKind = "supply" | "pickup";

export type ManagerAction = {
  next: OrderStatus;
  label: string;
  date: StatusDateKind | null;
};

const statusRank: Record<OrderStatus, number> = {
  placed: 0,
  awaiting_manufacturer: 1,
  sent_to_manufacturer: 2,
  awaiting_supply: 3,
  at_warehouse: 4,
  awaiting_buyer: 5,
  shipped_to_buyer: 6,
  delivered: 7,
  confirmed: 8,
  completed: 9,
  cancelled: 100,
};

export function deriveOrderStatus(lines: { lineStatus: OrderStatus }[]): OrderStatus {
  if (lines.length === 0) return "cancelled";
  const live = lines.filter((line) => line.lineStatus !== "cancelled");
  if (live.length === 0) return "cancelled";
  return live.reduce((earliest, line) =>
    statusRank[line.lineStatus] < statusRank[earliest.lineStatus] ? line : earliest,
  ).lineStatus;
}

export function supplyPath(fulfillment: Fulfillment): OrderStatus[] {
  const head: OrderStatus[] = [
    "placed",
    "awaiting_manufacturer",
    "sent_to_manufacturer",
    "awaiting_supply",
    "at_warehouse",
  ];
  if (fulfillment === "delivery_agreed") return [...head, "shipped_to_buyer"];
  return [...head, "awaiting_buyer", "delivered"];
}

export function managerActions(
  line: { lineStatus: OrderStatus; supply: boolean; settled: boolean },
  fulfillment: Fulfillment,
): ManagerAction[] {
  const cancel: ManagerAction = { next: "cancelled", label: "Отменить", date: null };
  if (!line.supply) {
    if (line.lineStatus === "placed") {
      return [
        { next: "confirmed", label: "Подтвердить", date: null },
        cancel,
      ];
    }
    if (line.lineStatus === "confirmed" && !line.settled) {
      return [{ next: "completed", label: "Списать остаток", date: null }];
    }
    return [];
  }

  const forward: Partial<Record<OrderStatus, ManagerAction>> = {
    placed: { next: "awaiting_manufacturer", label: "Ожидает заказа у производителя", date: null },
    awaiting_manufacturer: { next: "sent_to_manufacturer", label: "Заказ отправлен производителю", date: null },
    sent_to_manufacturer: { next: "awaiting_supply", label: "Ожидает поставку", date: "supply" },
    awaiting_supply: { next: "at_warehouse", label: "Доставлен на склад", date: null },
    at_warehouse:
      fulfillment === "delivery_agreed"
        ? { next: "shipped_to_buyer", label: "Отправлен покупателю", date: null }
        : { next: "awaiting_buyer", label: "Ожидает покупателя", date: "pickup" },
    awaiting_buyer: { next: "delivered", label: "Доставлен покупателю", date: null },
  };
  const step = forward[line.lineStatus];
  if (!step) return [];
  return [step, cancel];
}

function parseStatusDate(raw: string) {
  const value = raw.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new DomainError("Укажите дату");
  const year = Number(value.slice(0, 4));
  const month = Number(value.slice(5, 7));
  const day = Number(value.slice(8, 10));
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    throw new DomainError("Укажите дату");
  }
  return value;
}

type StockLine = {
  qty: number;
  listingId: string | null;
  nomenclatureId: string | null;
  lineStatus: string;
  supply: boolean;
};

async function releaseReserve(tx: Tx, line: StockLine, userId: string | null) {
  if (line.supply || line.lineStatus !== "placed" || !line.listingId) return;
  const [listing] = await tx.select().from(listings).where(eq(listings.id, line.listingId)).for("update");
  if (!listing) return;

  if (line.nomenclatureId) {
    const [nom] = await tx
      .select()
      .from(nomenclature)
      .where(eq(nomenclature.id, line.nomenclatureId))
      .for("update");
    if (!nom) return;
    const reserved = Math.max(0, nom.quantityReserved - line.qty);
    await tx
      .update(nomenclature)
      .set({ quantityReserved: reserved, updatedAt: new Date() })
      .where(eq(nomenclature.id, nom.id));
    await tx
      .update(listings)
      .set({ quantity: nom.quantityOnHand - reserved, updatedAt: new Date() })
      .where(eq(listings.id, listing.id));
    await tx.insert(stockMovements).values({
      nomenclatureId: nom.id,
      delta: 0,
      reason: "cancel",
      note: `Снят резерв ${line.qty}`,
      userId,
    });
    return;
  }

  if (listing.status === "reserved") {
    await tx
      .update(listings)
      .set({ status: "published", quantity: 1, updatedAt: new Date() })
      .where(eq(listings.id, listing.id));
  }
}

async function writeOff(tx: Tx, line: StockLine, userId: string | null) {
  if (line.supply || !line.nomenclatureId) return;
  const [nom] = await tx
    .select()
    .from(nomenclature)
    .where(eq(nomenclature.id, line.nomenclatureId))
    .for("update");
  if (!nom) return;
  const onHand = nom.quantityOnHand - line.qty;
  const reserved = Math.max(0, nom.quantityReserved - line.qty);
  await tx
    .update(nomenclature)
    .set({ quantityOnHand: onHand, quantityReserved: reserved, updatedAt: new Date() })
    .where(eq(nomenclature.id, nom.id));
  if (line.listingId) {
    await tx
      .update(listings)
      .set({ quantity: onHand - reserved, updatedAt: new Date() })
      .where(eq(listings.id, line.listingId));
  }
  await tx.insert(stockMovements).values({
    nomenclatureId: nom.id,
    delta: -line.qty,
    reason: "complete",
    note: `Списание ${line.qty}`,
    userId,
  });
}

export type OrderLineFact = {
  sku: string;
  title: string;
  imagePath: string;
  baseKopeks: number | null;
  options: { sku: string; name: string; priceKopeks: number }[];
};

function readOrderDetail(raw: string): OrderLineFact | null {
  if (!raw.startsWith("{")) return null;
  try {
    const value = JSON.parse(raw) as Partial<OrderLineFact>;
    if (typeof value.title !== "string" || !Array.isArray(value.options)) return null;
    if (typeof value.baseKopeks !== "number" && value.baseKopeks !== null) return null;
    return {
      sku: typeof value.sku === "string" ? value.sku : "",
      title: value.title,
      imagePath: typeof value.imagePath === "string" ? value.imagePath : "",
      baseKopeks: typeof value.baseKopeks === "number" ? value.baseKopeks : null,
      options: value.options.flatMap((item) => {
        if (!item || typeof item !== "object") return [];
        const row = item as Partial<OrderLineFact["options"][number]>;
        if (typeof row.name !== "string" || typeof row.priceKopeks !== "number") return [];
        return [{ sku: typeof row.sku === "string" ? row.sku : "", name: row.name, priceKopeks: row.priceKopeks }];
      }),
    };
  } catch {
    return null;
  }
}

function productTitle(title: string, names: string[]) {
  if (names.length === 0) return title;
  const suffix = `: ${names.join(", ")}`;
  return title.endsWith(suffix) ? title.slice(0, -suffix.length) : title;
}

async function coverByListing(
  tx: Pick<typeof db, "select">,
  rows: { listingId: string | null; nomenclatureId: string | null }[],
) {
  const listingIds = [...new Set(rows.flatMap((row) => (row.listingId ? [row.listingId] : [])))];
  const nomIds = [...new Set(rows.flatMap((row) => (row.nomenclatureId ? [row.nomenclatureId] : [])))];
  const listingPhotos = listingIds.length
    ? await tx.select().from(listingImages).where(inArray(listingImages.listingId, listingIds)).orderBy(asc(listingImages.sort))
    : [];
  const nomPhotos = nomIds.length
    ? await tx
        .select()
        .from(nomenclatureImages)
        .where(inArray(nomenclatureImages.nomenclatureId, nomIds))
        .orderBy(asc(nomenclatureImages.sort))
    : [];
  const listingCover = new Map<string, string>();
  for (const image of listingPhotos) {
    if (listingCover.has(image.listingId)) continue;
    const path = coverPath(image);
    if (path) listingCover.set(image.listingId, path);
  }
  const nomCover = new Map<string, string>();
  for (const image of nomPhotos) {
    if (nomCover.has(image.nomenclatureId)) continue;
    const path = coverPath(image);
    if (path) nomCover.set(image.nomenclatureId, path);
  }
  const covers = new Map<string, string>();
  for (const row of rows) {
    if (!row.listingId || covers.has(row.listingId)) continue;
    const path = listingCover.get(row.listingId) || (row.nomenclatureId ? nomCover.get(row.nomenclatureId) : "") || "";
    if (path) covers.set(row.listingId, path);
  }
  return covers;
}

export async function orderLineFacts(
  lines: {
    id: string;
    title: string;
    priceKopeks: number;
    options: string;
    detail: string;
    listingId: string | null;
    nomenclatureId: string | null;
  }[],
) {
  const facts = new Map<string, OrderLineFact>();
  const pending = lines.filter((line) => !readOrderDetail(line.detail));
  const optionIds = [
    ...new Set(pending.flatMap((line) => line.options.split(",").map((id) => id.trim()).filter(Boolean))),
  ];
  const nomIds = [...new Set(pending.flatMap((line) => (line.nomenclatureId ? [line.nomenclatureId] : [])))];
  const kits = optionIds.length ? await db.select().from(kitItems).where(inArray(kitItems.id, optionIds)) : [];
  const noms = nomIds.length
    ? await db
        .select({ id: nomenclature.id, sku: nomenclature.sku })
        .from(nomenclature)
        .where(inArray(nomenclature.id, nomIds))
    : [];
  const kitById = new Map(kits.map((item) => [item.id, item]));
  const skuByNom = new Map(noms.map((item) => [item.id, item.sku]));
  const photoRows = lines.filter((line) => {
    const saved = readOrderDetail(line.detail);
    return !saved?.imagePath;
  });
  const covers = await coverByListing(db, photoRows);

  for (const line of lines) {
    const saved = readOrderDetail(line.detail);
    if (saved) {
      facts.set(line.id, { ...saved, imagePath: saved.imagePath || covers.get(line.listingId ?? "") || "" });
      continue;
    }
    const ids = line.options.split(",").map((id) => id.trim()).filter(Boolean);
    const options = ids.flatMap((id) => {
      const item = kitById.get(id);
      if (!item) return [];
      return [{ sku: item.sku, name: item.name, priceKopeks: item.priceKopeks }];
    });
    const extra = options.reduce((sum, item) => sum + item.priceKopeks, 0);
    const base = line.priceKopeks - extra;
    facts.set(line.id, {
      sku: line.nomenclatureId ? (skuByNom.get(line.nomenclatureId) ?? "") : "",
      title: productTitle(line.title, options.map((item) => item.name)),
      imagePath: covers.get(line.listingId ?? "") ?? "",
      baseKopeks: base >= 0 ? base : null,
      options,
    });
  }
  return facts;
}

export async function placeOrder(
  buyer: { id: string; email: string } | null,
  guestToken: string | null,
  cartId: string,
  input: {
    paymentMethod: "invoice" | "cash" | "agreement";
    fulfillment: Fulfillment;
    contactName: string;
    phone: string;
    city: string;
    comment: string;
  },
) {
  if (!buyer && !guestToken) throw new DomainError("Сессия не найдена");
  const items = await db.select().from(cartItems).where(eq(cartItems.cartId, cartId));
  if (items.length === 0) throw new DomainError("В заказе ничего нет");

  const orderId = await db.transaction(async (tx) => {
    const listingIds = items.map((item) => item.listingId);
    const locked = await tx
      .select()
      .from(listings)
      .where(inArray(listings.id, listingIds))
      .for("update");
    const listingById = new Map(locked.map((listing) => [listing.id, listing]));
    const nomIds = locked.flatMap((listing) => (listing.nomenclatureId ? [listing.nomenclatureId] : []));
    const noms = nomIds.length
      ? await tx.select().from(nomenclature).where(inArray(nomenclature.id, nomIds)).for("update")
      : [];
    const nomById = new Map(noms.map((item) => [item.id, item]));
    const covers = await coverByListing(
      tx,
      locked.map((listing) => ({ listingId: listing.id, nomenclatureId: listing.nomenclatureId })),
    );

    for (const item of items) {
      const listing = listingById.get(item.listingId);
      if (!listing || listing.status !== "published") {
        throw new DomainError("Одна из позиций больше не продаётся");
      }
      if (listing.source === "individual") {
        throw new DomainError(`«${listing.title}» — товар частного продавца. Напишите продавцу.`);
      }
      if (buyer && listing.sellerUserId && listing.sellerUserId === buyer.id) {
        throw new DomainError(`Нельзя купить свой товар «${listing.title}»`);
      }
      if (listing.priceKopeks <= 0) throw new DomainError(`«${listing.title}»: цена по запросу`);
    }

    const [order] = await tx
      .insert(orders)
      .values({
        buyerId: buyer?.id,
        guestToken: buyer ? null : guestToken,
        paymentMethod: input.paymentMethod,
        fulfillment: input.fulfillment,
        contactName: input.contactName,
        phone: input.phone,
        city: input.city,
        comment: input.comment,
      })
      .returning();

    for (const item of items) {
      const listing = listingById.get(item.listingId)!;
      const picked = await quoteKit(listing.nomenclatureId, item.options);
      const unit = listing.priceKopeks + picked.extraKopeks;
      let supply = false;
      if (listing.nomenclatureId) {
        const nom = nomById.get(listing.nomenclatureId)!;
        supply = listing.onOrder || availableOf(nom) <= 0;
      }
      await tx.insert(orderItems).values({
        orderId: order.id,
        listingId: listing.id,
        nomenclatureId: listing.nomenclatureId,
        sellerUserId: listing.sellerUserId,
        organizationId: listing.organizationId,
        title: picked.names.length ? `${listing.title}: ${picked.names.join(", ")}` : listing.title,
        priceKopeks: unit,
        qty: item.qty,
        options: picked.ids.join(","),
        detail: JSON.stringify({
          sku: listing.nomenclatureId ? (nomById.get(listing.nomenclatureId)?.sku ?? "") : "",
          title: listing.title,
          imagePath: covers.get(listing.id) ?? "",
          baseKopeks: listing.priceKopeks,
          options: picked.lines,
        } satisfies OrderLineFact),
        supply,
      });

      if (supply) continue;

      if (listing.nomenclatureId) {
        const nom = nomById.get(listing.nomenclatureId)!;
        const reserved = nom.quantityReserved + item.qty;
        await tx
          .update(nomenclature)
          .set({ quantityReserved: reserved, updatedAt: new Date() })
          .where(eq(nomenclature.id, nom.id));
        await tx
          .update(listings)
          .set({ quantity: nom.quantityOnHand - reserved, updatedAt: new Date() })
          .where(eq(listings.id, listing.id));
        await tx.insert(stockMovements).values({
          nomenclatureId: nom.id,
          delta: 0,
          reason: "order",
          note: `Резерв +${item.qty}`,
          userId: buyer?.id ?? null,
        });
        nom.quantityReserved = reserved;
      } else {
        await tx
          .update(listings)
          .set({ status: "reserved", quantity: 0, updatedAt: new Date() })
          .where(eq(listings.id, listing.id));
      }
    }

    await tx.delete(cartItems).where(eq(cartItems.cartId, cartId));

    const [customer] = buyer
      ? await tx.select().from(customers).where(eq(customers.userId, buyer.id))
      : await tx
          .select()
          .from(customers)
          .where(and(eq(customers.phone, input.phone), isNull(customers.userId)))
          .limit(1);
    if (!customer) {
      await tx.insert(customers).values({
        userId: buyer?.id,
        name: input.contactName,
        phone: input.phone,
        email: buyer?.email ?? "",
        city: input.city,
        source: "order",
      });
    }
    return order.id;
  });

  return orderId;
}

async function cancelLines(
  orderId: string,
  lines: (StockLine & { id: string })[],
  userId: string | null,
) {
  if (lines.some((line) => line.lineStatus !== "placed")) {
    throw new DomainError("Отменить можно только заказ, который ещё не подтверждён");
  }
  await db.transaction(async (tx) => {
    for (const line of lines) {
      const [locked] = await tx.select().from(orderItems).where(eq(orderItems.id, line.id)).for("update");
      if (!locked || locked.orderId !== orderId || locked.lineStatus !== "placed") {
        throw new DomainError("Статус заказа уже изменился");
      }
      await releaseReserve(tx, locked, userId);
      await tx.update(orderItems).set({ lineStatus: "cancelled", statusOn: null }).where(eq(orderItems.id, line.id));
    }
  });
}

export async function cancelOrder(user: CurrentUser, orderId: string) {
  const order = await db.query.orders.findFirst({
    where: eq(orders.id, orderId),
    with: { items: true },
  });
  if (!order || order.buyerId !== user.id) throw new DomainError("Заказ не найден");
  await cancelLines(order.id, order.items, user.id);
}

export async function cancelGuestOrder(guestToken: string, orderId: string) {
  const order = await db.query.orders.findFirst({
    where: eq(orders.id, orderId),
    with: { items: true },
  });
  if (!order || order.buyerId || order.guestToken !== guestToken) throw new DomainError("Заказ не найден");
  await cancelLines(order.id, order.items, null);
}

export function canManageLine(
  user: CurrentUser,
  line: { sellerUserId: string | null; organizationId: string | null },
) {
  if (line.sellerUserId) return false;
  if (user.staffRole === "manager" && line.organizationId) return true;
  return false;
}

export function isPersonalOrder(
  user: CurrentUser,
  order: { buyerId: string | null; items: { sellerUserId: string | null; organizationId: string | null }[] },
) {
  return order.buyerId === user.id && !order.items.some((line) => canManageLine(user, line));
}

export async function transitionLine(
  user: CurrentUser,
  itemId: string,
  next: OrderStatus,
  statusOnRaw: string,
) {
  const line = await db.query.orderItems.findFirst({
    where: eq(orderItems.id, itemId),
    with: { order: true },
  });
  if (!line?.order || !canManageLine(user, line)) throw new DomainError("Нет доступа к строке заказа");
  const action = managerActions(line, line.order.fulfillment).find((item) => item.next === next);
  if (!action) {
    if (line.supply && next === "confirmed") {
      throw new DomainError("У позиции нет остатка: проведите её по статусам поставки");
    }
    throw new DomainError("Этот статус сейчас недоступен");
  }
  const statusOn = action.date ? parseStatusDate(statusOnRaw) : null;

  await db.transaction(async (tx) => {
    const [locked] = await tx.select().from(orderItems).where(eq(orderItems.id, line.id)).for("update");
    if (!locked || locked.lineStatus !== line.lineStatus) {
      throw new DomainError("Статус заказа уже изменился");
    }
    if (next === "confirmed" || next === "completed") await writeOff(tx, locked, user.id);
    if (next === "cancelled") await releaseReserve(tx, locked, user.id);
    await tx
      .update(orderItems)
      .set({
        lineStatus: next,
        statusOn,
        settled: next === "confirmed" || next === "completed" ? true : locked.settled,
      })
      .where(eq(orderItems.id, line.id));
  });
}

export async function getOrderBundle(orderId: string) {
  return db.query.orders.findFirst({
    where: eq(orders.id, orderId),
    with: { items: true, buyer: true },
  });
}
