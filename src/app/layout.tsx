import type { Metadata, Viewport } from "next";
import { Inter_Tight } from "next/font/google";
import { BreadcrumbBar, CrumbProvider } from "@/components/breadcrumbs";
import { SiteFooter, SiteHeaderSlot } from "@/components/shell";
import { JsonLd } from "@/components/json-ld";
import { YandexMetrika } from "@/components/yandex-metrika";
import { allCategories } from "@/lib/catalog";
import { businessJsonLd } from "@/lib/seo";
import { allBrands } from "@/lib/taxonomy";
import { site } from "@/lib/site";
import "./globals.css";

const sans = Inter_Tight({ subsets: ["cyrillic", "latin"], style: ["normal", "italic"], variable: "--font-inter" });

export const viewport: Viewport = {
  colorScheme: "light",
  themeColor: "#f4f7fb",
};

const description = `${site.name} в г. ${site.city}: моторные лодки, катера, лодочные моторы, прицепы и аксессуары. Телефон ${site.phone}.`;

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name} — лодки и катера в г. ${site.city}`, template: `%s — ${site.name}` },
  description,
  openGraph: {
    type: "website",
    locale: "ru_RU",
    siteName: site.name,
    title: `${site.name} — лодки и катера в г. ${site.city}`,
    description,
    url: "/",
    images: [{ url: "/logo.png", alt: site.name }],
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [categories, brandRows] = await Promise.all([allCategories(), allBrands()]);
  const names = Object.fromEntries(categories.map((item) => [item.slug, item.name]));
  const brands = Object.fromEntries(brandRows.map((item) => [item.slug, item.name]));
  return (
    <html lang="ru" className={`${sans.variable} h-full`} style={{ colorScheme: "light" }}>
      <body className="flex min-h-full flex-col bg-paper antialiased">
        <CrumbProvider>
          <SiteHeaderSlot />
          <BreadcrumbBar names={names} brands={brands} />
          <div className="flex-1">{children}</div>
          <SiteFooter />
        </CrumbProvider>
        <JsonLd data={businessJsonLd()} />
        <YandexMetrika />
      </body>
    </html>
  );
}
