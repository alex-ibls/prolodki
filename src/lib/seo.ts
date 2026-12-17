import type { Metadata } from "next";
import { site } from "@/lib/site";

export function absoluteUrl(path: string) {
  return new URL(path, site.url).toString();
}

export function plainText(source: string) {
  return source
    .replace(/!\[[^\]]*]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)]\([^)]*\)/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/[#>*_`]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function clip(text: string, limit = 170) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= limit) return clean;
  return `${clean.slice(0, limit - 1).trimEnd()}…`;
}

export function productMetaDescription(input: { title: string; description: string; brand: string; price: string }) {
  const about = plainText(input.description);
  const bits = [input.title];
  if (input.brand) bits.push(input.brand);
  if (input.price) bits.push(input.price);
  bits.push(`${site.name}, г. ${site.city}`);
  if (about) bits.push(about);
  return clip(bits.join(". "));
}

export function pageMeta(input: { title: string; description: string; path: string }): Metadata {
  const title = `${input.title} — ${site.name}`;
  return {
    title: input.title,
    description: input.description,
    alternates: { canonical: input.path },
    openGraph: { title, description: input.description, url: input.path, siteName: site.name, locale: "ru_RU", type: "website" },
  };
}

const filterKeys = new Set([
  "brand",
  "condition",
  "source",
  "city",
  "registered",
  "availability",
  "price",
  "date",
  "price_min",
  "price_max",
  "sort",
  "q",
]);

export function catalogIndexing(params: URLSearchParams) {
  const canonical = new URLSearchParams();
  const category = params.get("category");
  if (category) canonical.set("category", category);
  let index = true;
  for (const key of params.keys()) {
    if (key === "category" || key === "page") continue;
    if (key.startsWith("attr_") || filterKeys.has(key)) index = false;
  }
  const page = params.get("page");
  if (index && page && page !== "1") canonical.set("page", page);
  return { index, canonical };
}

export function businessJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": ["Organization", "LocalBusiness"],
    "@id": `${site.url}/#business`,
    name: site.name,
    legalName: site.legalName,
    url: site.url,
    telephone: site.phoneHref,
    email: site.email,
    image: absoluteUrl("/logo.png"),
    address: {
      "@type": "PostalAddress",
      addressLocality: site.city,
      addressCountry: "RU",
    },
    openingHours: ["Mo-Fr 10:00-19:00", "Sa 11:00-16:00"],
    sameAs: site.channels.map((channel) => channel.href),
  };
}

export function faqJsonLd(questions: readonly (readonly string[])[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: questions.map(([name, text]) => ({
      "@type": "Question",
      name,
      acceptedAnswer: { "@type": "Answer", text },
    })),
  };
}

export function breadcrumbJsonLd(crumbs: { href: string; label: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.label,
      item: absoluteUrl(crumb.href),
    })),
  };
}

export function productJsonLd(input: {
  slug: string;
  title: string;
  description: string;
  images: string[];
  brand: string;
  category?: string;
  priceKopeks: number;
  quantity: number;
  onOrder: boolean;
  specs: { label: string; value: string }[];
}) {
  const url = absoluteUrl(`/product/${input.slug}`);
  const description = plainText(input.description) || input.title;
  const availability =
    input.quantity > 0
      ? "https://schema.org/InStock"
      : input.onOrder
        ? "https://schema.org/PreOrder"
        : "https://schema.org/OutOfStock";
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: input.title,
    description,
    sku: input.slug,
    url,
    image: input.images.map((src) => absoluteUrl(src)),
    ...(input.brand ? { brand: { "@type": "Brand", name: input.brand } } : {}),
    ...(input.category ? { category: input.category } : {}),
    additionalProperty: input.specs.map((spec) => ({
      "@type": "PropertyValue",
      name: spec.label,
      value: spec.value,
    })),
    ...(input.priceKopeks > 0
      ? {
          offers: {
            "@type": "Offer",
            url,
            priceCurrency: "RUB",
            price: (input.priceKopeks / 100).toFixed(2),
            availability,
            seller: { "@id": `${site.url}/#business` },
          },
        }
      : {}),
  };
}
