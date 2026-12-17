import { site } from "@/lib/site";
import { siteLinks, type SiteLink } from "@/lib/site-index";

export const dynamic = "force-dynamic";

function linkLabel(value: string) {
  return value.replace(/[\[\]]/g, " ").replace(/\s+/g, " ").trim();
}

function markdownLink(link: SiteLink) {
  const line = `- [${linkLabel(link.title)}](${link.url})`;
  const note = link.note.replace(/\s+/g, " ").trim();
  return note ? `${line}: ${note}` : line;
}

function section(title: string, links: SiteLink[]) {
  return ["", `## ${title}`, "", ...links.map(markdownLink)];
}

export async function GET() {
  const links = await siteLinks();
  const lines = [
    `# ${site.name}`,
    "",
    `> ${site.tagline}. Магазин, сервис и тюнинг лодок и катеров в г. ${site.city}.`,
    "",
    `${site.name} продаёт моторные лодки, катера, лодочные моторы, прицепы и аксессуары. Сервисный центр и тюнинг студия находятся в г. ${site.city}. Телефон ${site.phone}, почта ${site.email}, адрес ${site.address}. Часы работы: ${site.hours}. ${site.shortName}, ИНН ${site.inn}, ОГРНИП ${site.ogrnip}. Канонический адрес — ${site.url}.`,
    ...section("Страницы", links.filter((link) => link.group === "page")),
    ...section("Разделы каталога", links.filter((link) => link.group === "category")),
    ...section("Товары", links.filter((link) => link.group === "product")),
    "",
  ];

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
