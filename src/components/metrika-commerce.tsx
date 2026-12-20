"use client";

import { useEffect } from "react";

export type MetrikaProduct = {
  id: string;
  name: string;
  price: number;
  brand?: string;
  category?: string;
  quantity?: number;
  list?: string;
  position?: number;
};

type Ecommerce = Record<string, unknown>;

const intentKey = "ym-purchase-intent";

export function pushEcommerce(ecommerce: Ecommerce) {
  const win = window as Window & { dataLayer?: Ecommerce[] };
  win.dataLayer = win.dataLayer || [];
  win.dataLayer.push({ ecommerce });
}

export function MetrikaDetail({ product }: { product: MetrikaProduct }) {
  const serialized = JSON.stringify(product);
  useEffect(() => {
    pushEcommerce({ currencyCode: "RUB", detail: { products: [JSON.parse(serialized) as MetrikaProduct] } });
  }, [serialized]);
  return null;
}

export function MetrikaImpressions({ products, list }: { products: MetrikaProduct[]; list: string }) {
  const serialized = JSON.stringify(products);
  useEffect(() => {
    const rows = JSON.parse(serialized) as MetrikaProduct[];
    if (rows.length === 0) return;
    pushEcommerce({
      currencyCode: "RUB",
      impressions: rows.map((item, index) => ({ ...item, list, position: index + 1 })),
    });
  }, [list, serialized]);
  return null;
}

export function CommerceForm({
  action,
  className,
  children,
}: {
  action: (formData: FormData) => void | Promise<void>;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <form
      action={action}
      className={className}
      onSubmit={() => {
        sessionStorage.setItem(intentKey, String(Date.now()));
      }}
    >
      {children}
    </form>
  );
}

export function MetrikaPurchase({
  orderId,
  createdAt,
  products,
}: {
  orderId: string;
  createdAt: string;
  products: MetrikaProduct[];
}) {
  useEffect(() => {
    const intent = sessionStorage.getItem(intentKey);
    if (!intent) return;
    const sentKey = `ym-purchase-sent:${orderId}`;
    if (sessionStorage.getItem(sentKey)) return;
    const age = Date.now() - new Date(createdAt).getTime();
    if (!Number.isFinite(age) || age > 2 * 60 * 1000) return;
    sessionStorage.setItem(sentKey, "1");
    sessionStorage.removeItem(intentKey);
    pushEcommerce({
      currencyCode: "RUB",
      purchase: { actionField: { id: orderId }, products },
    });
  }, [createdAt, orderId, products]);
  return null;
}
