import { allCategories } from "@/lib/catalog";
import { catalogHref, categoryPathMap } from "@/lib/sef";
import { site } from "@/lib/site";
import { childrenOf, withoutDemo } from "@/lib/taxonomy";

export const dynamic = "force-dynamic";

export async function GET() {
  const categories = withoutDemo(await allCategories());
  const paths = categoryPathMap(categories);
  const sections = childrenOf(categories, null).map((item) => {
    const href = catalogHref(new URLSearchParams([["category", item.slug]]), paths);
    return `- ${item.name}: ${site.url}${href}`;
  });
  const lines = [
    `# ${site.name}`,
    "",
    `> ${site.tagline}. Магазин в г. ${site.city}.`,
    "",
    `${site.name} продаёт моторные лодки, катера, лодочные моторы, прицепы и аксессуары. Сервис и тюнинг лодок — в г. ${site.city}.`,
    "",
    `- Сайт: ${site.url}`,
    `- Телефон: ${site.phone}`,
    `- Почта: ${site.email}`,
    `- Адрес: ${site.address}`,
    `- Часы: ${site.hours}`,
    `- Юрлицо: ${site.shortName}, ИНН ${site.inn}, ОГРНИП ${site.ogrnip}`,
    "",
    "## Страницы",
    `- Контакты: ${site.url}/contacts`,
    `- Сервисный центр: ${site.url}/service`,
    `- Тюнинг студия: ${site.url}/tuning`,
    `- Реквизиты: ${site.url}/requisites`,
    `- Политика конфиденциальности: ${site.url}/privacy`,
    "",
    "## Разделы каталога",
    ...sections,
    "",
  ];
  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
