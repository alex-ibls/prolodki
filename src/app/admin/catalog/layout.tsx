import { SectionPills } from "@/components/section-pills";

const items = [
  { href: "/admin/catalog", label: "Структура" },
  { href: "/admin/catalog/menu", label: "Меню каталога" },
  { href: "/admin/catalog/banners", label: "Баннеры" },
];

export default function CatalogAdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SectionPills items={items} />
      {children}
    </>
  );
}
