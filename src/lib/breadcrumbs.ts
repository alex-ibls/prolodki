export type Crumb = { href: string; label: string };

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const labels: Record<string, string> = {
  catalog: "Каталог",
  cart: "Корзина",
  checkout: "Оформление",
  privacy: "Политика конфиденциальности",
  contacts: "Контакты",
  requisites: "Реквизиты",
  service: "Сервисный центр",
  tuning: "Тюнинг студия",
  favorites: "Избранное",
  history: "История",
  login: "Вход",
  register: "Регистрация",
  "forgot-password": "Восстановление пароля",
  "reset-password": "Новый пароль",
  "verify-email": "Подтверждение email",
  orders: "Заказы",
  account: "Кабинет",
  listings: "Товары",
  sales: "Продажи",
  brands: "Бренды",
  nomenclature: "Номенклатура",
  import: "Загрузка",
  moderation: "Модерация",
  compare: "Сравнение",
  kit: "Комплектации",
};

export function categoryTrail(chain: { slug: string; name: string }[]): Crumb[] {
  return chain.map((item, index) => ({
    href: `/catalog/${chain
      .slice(0, index + 1)
      .map((part) => encodeURIComponent(part.slug))
      .join("/")}`,
    label: item.name,
  }));
}

export function crumbsForPath(
  pathname: string,
  names: Record<string, string> = {},
  brands: Record<string, string> = {},
): Crumb[] {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 0) return [];
  if (segments[0] === "catalog") return catalogCrumbs(segments, names, brands);
  if (segments[0] === "product" && segments[1]) {
    const crumbs = [
      { href: "/", label: "Главная" },
      { href: `/product/${segments[1]}`, label: "Товар" },
    ];
    if (segments[2] === "configurator") {
      crumbs.push({ href: `/product/${segments[1]}/configurator`, label: "Конфигуратор" });
    }
    return crumbs;
  }
  if (segments[0] === "checkout") {
    return [
      { href: "/", label: "Главная" },
      { href: "/checkout", label: "Оформление" },
    ];
  }

  const crumbs: Crumb[] = [{ href: "/", label: "Главная" }];
  let href = "";
  for (let index = 0; index < segments.length; index += 1) {
    const segment = segments[index];
    const parent = segments[index - 1];
    href += `/${segment}`;
    if (segment === "admin") continue;
    if (segment === "crm") {
      crumbs.push({ href: "/admin/crm", label: "Пользователи" });
      continue;
    }
    if (segment === "customers" || segment === "users") continue;
    const label = segmentLabel(segment, parent, segments[0]);
    if (!label) continue;
    crumbs.push({ href, label });
  }
  return crumbs.length > 1 ? crumbs : [];
}

function catalogCrumbs(segments: string[], names: Record<string, string>, brands: Record<string, string>): Crumb[] {
  const crumbs: Crumb[] = [{ href: "/", label: "Главная" }];
  const decoded = segments.slice(1).map(decodeSegment);
  const end = decoded.indexOf("filter");
  const slugs = end === -1 ? decoded : decoded.slice(0, end);
  slugs.forEach((slug, index) => {
    crumbs.push({
      href: `/catalog/${slugs
        .slice(0, index + 1)
        .map((part) => encodeURIComponent(part))
        .join("/")}`,
      label: names[slug] ?? "Раздел",
    });
  });
  const place = end === -1 ? "" : catalogPlace(decoded.slice(end + 1), brands);
  if (place) {
    crumbs.push({ href: `/${segments.map((part) => encodeURIComponent(decodeSegment(part))).join("/")}`, label: place });
  } else if (slugs.length === 0 && end !== -1) {
    crumbs.push({ href: "/catalog", label: "Каталог" });
  }
  return crumbs;
}

function catalogPlace(body: string[], brands: Record<string, string>) {
  if (body.at(-1) === "apply") body = body.slice(0, -1);
  const parts: string[] = [];
  for (let index = 0; index < body.length; ) {
    const key = body[index];
    if (key === "attr") {
      index += 4;
      continue;
    }
    const value = body[index + 1];
    if (!key || !value) break;
    if (key === "brand") parts.push(brands[value] ?? value);
    else if (key === "condition") parts.push(value === "new" ? "Новый" : value === "used" ? "БУ" : "");
    else if (key === "city") parts.push(value);
    else if (key === "availability") parts.push(value === "stock" ? "В наличии" : value === "order" ? "Под заказ" : "");
    index += 2;
  }
  return parts.filter(Boolean).join(", ");
}

function decodeSegment(segment: string) {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

function segmentLabel(segment: string, parent: string | undefined, root: string) {
  if (uuid.test(segment)) {
    if (parent === "compare") return null;
    if (parent === "orders" || parent === "sales") return "Заказ";
    if (parent === "listings") return "Товар";
    if (parent === "nomenclature") return "Позиция";
    if (parent === "kit") return "Позиция";
    if (parent === "customers") return "Клиент";
    if (parent === "users") return "Пользователь";
    if (parent === "moderation") return "Товар";
    return "Страница";
  }
  if (/^\d+$/.test(segment)) {
    if (parent === "catalog") return "Категория";
    if (parent === "brands") return "Бренд";
    return null;
  }
  if (segment === "new") {
    if (parent === "listings") return "Новый товар";
    if (parent === "customers") return "Новый клиент";
    if (parent === "nomenclature") return "Новая позиция";
    return "Новое";
  }
  if (segment === "orders" && root === "admin") return "Заказы компании";
  if (segment === "catalog" && root === "admin") return "Структура каталога";
  return labels[segment] ?? null;
}
