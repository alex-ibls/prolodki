import type { Metadata, Viewport } from "next";
import { Inter_Tight } from "next/font/google";
import { BreadcrumbBar, CrumbProvider } from "@/components/breadcrumbs";
import { SiteFooter, SiteHeaderSlot } from "@/components/shell";
import { YandexMetrika } from "@/components/yandex-metrika";
import { allCategories } from "@/lib/catalog";
import { allBrands } from "@/lib/taxonomy";
import { site } from "@/lib/site";
import "./globals.css";

const sans = Inter_Tight({ subsets: ["cyrillic", "latin"], style: ["normal", "italic"], variable: "--font-inter" });

export const viewport: Viewport = {
  colorScheme: "light",
  themeColor: "#f4f7fb",
};

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name} — ${site.domain}`, template: `%s — ${site.name}` },
  description: `Моторные лодки, катера, яхты и гидроциклы: компания и частные товары на ${site.domain}.`,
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
        <YandexMetrika />
      </body>
    </html>
  );
}
