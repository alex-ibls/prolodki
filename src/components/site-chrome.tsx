"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { CallbackButton } from "@/components/callback-dialog";
import { CatalogMenu, type CatalogMenuEntry } from "@/components/catalog-menu";
import { CatalogSearch } from "@/components/catalog-search";
import { CompareNavLink } from "@/components/compare-ui";
import { Logo } from "@/components/logo";
import { MobileNav } from "@/components/mobile-nav";
import { UserMenu } from "@/components/user-menu";
import { site } from "@/lib/site";

type StaffRole = "manager" | "moderator" | null;

export type StoreSection = {
  id: number;
  name: string;
  href: string;
  children: { id: number; name: string; href: string }[];
};

export function SiteChrome({
  menu,
  sections,
  paths,
  cartCount,
  loggedIn,
  staffRole,
  userName,
  showListings,
  showSales,
}: {
  menu: CatalogMenuEntry[];
  sections: StoreSection[];
  paths: Record<string, string>;
  cartCount: number;
  loggedIn: boolean;
  staffRole: StaffRole;
  userName: string;
  showListings: boolean;
  showSales: boolean;
}) {
  const cabinet = useCabinet();
  useEffect(() => {
    document.body.classList.toggle("store-canvas", !cabinet);
    return () => document.body.classList.remove("store-canvas");
  }, [cabinet]);
  if (cabinet) {
    return (
      <CabinetHeader
        paths={paths}
        cartCount={cartCount}
        loggedIn={loggedIn}
        staffRole={staffRole}
        userName={userName}
        showListings={showListings}
        showSales={showSales}
      />
    );
  }
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-line bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-3 py-3 sm:gap-3 sm:px-4">
          <Link
            href="/"
            aria-label={`${site.name}, ${site.domain}`}
            className="shrink-0 rounded-xl outline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-navy"
          >
            <Logo />
          </Link>
          <div className="order-last flex min-w-full gap-2 lg:order-none lg:min-w-0 lg:flex-1">
            <CatalogMenu items={menu} />
            <CatalogSearch paths={paths} />
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-2">
            <a href={`tel:${site.phoneHref}`} className="hidden text-right leading-tight xl:block">
              <span className="block text-sm font-bold text-deep">{site.phone}</span>
              <span className="block max-w-52 text-[11px] text-muted">{site.hours}</span>
            </a>
            <Link href="/cart" aria-label={cartCount > 0 ? `Корзина, ${cartCount}` : "Корзина"} className="btn relative inline-flex h-11 w-11 items-center justify-center rounded-full border border-line text-ink">
              <CartGlyph />
              {cartCount > 0 ? (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-navy px-1 text-[11px] font-semibold text-white ring-2 ring-white">
                  {cartCount}
                </span>
              ) : null}
            </Link>
            <CallbackButton />
            <UserMenu cartCount={cartCount} loggedIn={loggedIn} staffRole={staffRole} badge={false} />
          </div>
        </div>
        {sections.length > 0 ? <CategoryBar sections={sections} /> : null}
      </header>
      <MobileNav cartCount={cartCount} loggedIn={loggedIn} />
    </>
  );
}

function CabinetHeader({
  paths,
  cartCount,
  loggedIn,
  staffRole,
  userName,
  showListings,
  showSales,
}: {
  paths: Record<string, string>;
  cartCount: number;
  loggedIn: boolean;
  staffRole: StaffRole;
  userName: string;
  showListings: boolean;
  showSales: boolean;
}) {
  const pathname = usePathname();
  const items = cabinetItems({ staffRole, showListings, showSales });
  const current = items.reduce<string | null>((best, item) => {
    const hit = pathname === item.href || pathname.startsWith(`${item.href}/`);
    if (!hit) return best;
    if (!best || item.href.length > best.length) return item.href;
    return best;
  }, null);
  return (
    <header className="sticky top-0 z-40">
      <div className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-3 py-3 sm:px-4">
          <Link href="/" aria-label={`${site.name}, ${site.domain}`} className="shrink-0">
            <Logo mark />
          </Link>
          <div className="order-last min-w-full flex-1 md:order-none md:min-w-0">
            {staffRole === "manager" ? <NomenclatureSearch /> : <CatalogSearch paths={paths} />}
          </div>
          <a href={`tel:${site.phoneHref}`} className="ml-auto hidden text-sm font-semibold text-deep lg:block">
            {site.phone}
          </a>
          <a href={`mailto:${site.email}`} className="hidden items-center gap-2 text-sm text-ink xl:inline-flex">
            <MailGlyph />
            {site.email}
          </a>
          <UserMenu cartCount={cartCount} loggedIn={loggedIn} staffRole={staffRole} name={userName} variant="avatar" />
        </div>
      </div>
      <div className="bg-deep text-white">
        <nav aria-label="Кабинет" className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-2 py-2 sm:px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {items.map((item) => {
            const active = item.href === current;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex shrink-0 flex-col items-center gap-1 rounded-xl px-3 py-2 text-[11px] font-medium leading-none ${
                  active ? "bg-navy text-white" : "text-white/75 hover:bg-white/10 hover:text-white"
                }`}
              >
                <CabinetIcon name={item.icon} />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}

function cabinetItems({
  staffRole,
  showListings,
  showSales,
}: {
  staffRole: StaffRole;
  showListings: boolean;
  showSales: boolean;
}) {
  const manager = staffRole === "manager";
  return [
    { href: "/account", label: "Профиль", icon: "user" as const, show: true },
    { href: "/account/orders", label: "Мои заказы", icon: "bag" as const, show: true },
    { href: "/account/listings", label: "Мои объявления", icon: "list" as const, show: showListings },
    { href: "/account/sales", label: "Продажи", icon: "sales" as const, show: showSales },
    { href: "/admin/nomenclature", label: "Номенклатура", icon: "box" as const, show: manager },
    { href: "/admin/crm", label: "Пользователи", icon: "users" as const, show: manager },
    { href: "/admin/catalog", label: "Каталог", icon: "book" as const, show: manager },
    { href: "/admin/brands", label: "Бренды", icon: "tag" as const, show: manager },
    { href: "/admin/kit", label: "Комплектации", icon: "layers" as const, show: manager },
    { href: "/admin/orders", label: "Заказы 1Р", icon: "cart" as const, show: manager },
    { href: "/admin/moderation", label: "Модерация", icon: "shield" as const, show: manager || staffRole === "moderator" },
  ].filter((item) => item.show);
}

function NomenclatureSearch() {
  return (
    <form action="/admin/nomenclature" className="relative min-w-0 flex-1">
      <input
        type="search"
        name="q"
        aria-label="Поиск по товарам"
        placeholder="Поиск по товарам, брендам, категориям..."
        className="field pill h-11 w-full border border-line bg-white pr-11 pl-4 text-sm outline-none placeholder:text-muted focus:border-navy"
      />
      <button type="submit" aria-label="Найти" className="absolute top-0 right-0 flex h-11 w-11 items-center justify-center text-navy">
        <SearchGlyph />
      </button>
    </form>
  );
}

function useCabinet() {
  const pathname = usePathname();
  return pathname.startsWith("/admin") || pathname.startsWith("/account");
}

export function SiteFooter() {
  const cabinet = useCabinet();
  return (
    <footer
      className={`mt-auto border-t border-line bg-white text-ink ${
        cabinet ? "pb-6" : "pb-[calc(3.5rem+1px+env(safe-area-inset-bottom))] lg:pb-0"
      }`}
    >
      <div className="mx-auto grid max-w-7xl gap-4 px-3 py-6 text-sm sm:px-4 md:grid-cols-3">
        <div>
          <Logo mark />
          <p className="mt-3 text-muted">{site.tagline}</p>
          <ul className="mt-3 flex gap-1">
            {site.channels.map((channel) => (
              <li key={channel.id}>
                <a
                  href={channel.href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={channel.label}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md text-deep hover:bg-foam hover:text-navy"
                >
                  <ChannelIcon id={channel.id} />
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-xs font-semibold text-muted">Контакты</p>
          <a href={`tel:${site.phoneHref}`} className="mt-2 block font-semibold text-deep">
            {site.phone}
          </a>
          <p className="mt-1">{site.address}</p>
          <p className="mt-1 text-muted">{site.hours}</p>
        </div>
        <div>
          <Link href="/service" className="font-semibold text-deep hover:underline">
            Сервисный центр
          </Link>
          <Link href="/tuning" className="mt-2 block font-semibold text-deep hover:underline">
            Тюнинг студия
          </Link>
          <Link href="/contacts" className="mt-2 block font-semibold text-deep hover:underline">
            Контакты
          </Link>
          <Link href="/requisites" className="mt-2 inline-block font-semibold text-deep hover:underline">
            Реквизиты
          </Link>
          <p className="mt-1">{site.shortName}</p>
          <Link href="/privacy" className="mt-2 inline-block text-muted hover:text-deep">
            Политика конфиденциальности
          </Link>
        </div>
      </div>
    </footer>
  );
}

function CartGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden>
      <path d="M6 7h12l-1 12H7L6 7z" />
      <path d="M9 7V6a3 3 0 0 1 6 0v1" />
    </svg>
  );
}

function MailGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m4 7 8 6 8-6" />
    </svg>
  );
}

function SearchGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16.5 20 20.5" strokeLinecap="round" />
    </svg>
  );
}

function CabinetIcon({ name }: { name: "user" | "bag" | "list" | "sales" | "box" | "users" | "book" | "tag" | "layers" | "cart" | "shield" }) {
  const common = {
    viewBox: "0 0 24 24",
    className: "h-5 w-5",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.75,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  if (name === "user") {
    return (
      <svg {...common}>
        <circle cx="12" cy="8" r="3" />
        <path d="M5 19c1.4-3 3.8-4.5 7-4.5S17.6 16 19 19" />
      </svg>
    );
  }
  if (name === "bag" || name === "sales") {
    return (
      <svg {...common}>
        <path d="M6 7h12l-1 12H7L6 7z" />
        <path d="M9 7V6a3 3 0 0 1 6 0v1" />
      </svg>
    );
  }
  if (name === "list") {
    return (
      <svg {...common}>
        <path d="M8 7h11M8 12h11M8 17h11" />
        <path d="M4.5 7h.01M4.5 12h.01M4.5 17h.01" />
      </svg>
    );
  }
  if (name === "box") {
    return (
      <svg {...common}>
        <path d="M3 8 12 4l9 4-9 4-9-4z" />
        <path d="M3 8v8l9 4 9-4V8" />
        <path d="M12 12v8" />
      </svg>
    );
  }
  if (name === "users") {
    return (
      <svg {...common}>
        <circle cx="9" cy="9" r="2.5" />
        <circle cx="16" cy="10" r="2" />
        <path d="M4.5 18c.8-2.2 2.4-3.3 4.5-3.3s3.7 1.1 4.5 3.3" />
        <path d="M14 14.8c1.2-.3 2.3-.1 3.2.6 1 1.2 1.5 2.2 1.8 2.6" />
      </svg>
    );
  }
  if (name === "book") {
    return (
      <svg {...common}>
        <path d="M5 5.5h11a3 3 0 0 1 3 3V19H8a3 3 0 0 0-3 3z" />
        <path d="M5 5.5A3 3 0 0 0 8 8.5" />
      </svg>
    );
  }
  if (name === "tag") {
    return (
      <svg {...common}>
        <path d="M4 12V5h7l9 9-7 7-9-9z" />
        <circle cx="9" cy="9" r="1" />
      </svg>
    );
  }
  if (name === "layers") {
    return (
      <svg {...common}>
        <path d="m12 4 8 4-8 4-8-4 8-4z" />
        <path d="m4 12 8 4 8-4" />
        <path d="m4 16 8 4 8-4" />
      </svg>
    );
  }
  if (name === "cart") {
    return (
      <svg {...common}>
        <circle cx="9" cy="19" r="1" />
        <circle cx="17" cy="19" r="1" />
        <path d="M3 5h2l2.2 10.2a1 1 0 0 0 1 .8H17a1 1 0 0 0 1-.8L20 8H7" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <path d="M12 3 5 6v6c0 4.2 2.8 7.2 7 8.5 4.2-1.3 7-4.3 7-8.5V6l-7-3z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

function ChannelIcon({ id }: { id: (typeof site.channels)[number]["id"] }) {
  const common = { viewBox: "0 0 24 24", className: "h-5 w-5", "aria-hidden": true as const };
  if (id === "vk") {
    return (
      <svg {...common}>
        <path
          fill="currentColor"
          d="m9.489.004.729-.003h3.564l.73.003.914.01.433.007.418.011.403.014.388.016.374.021.36.025.345.03.333.033c1.74.196 2.933.616 3.833 1.516.9.9 1.32 2.092 1.516 3.833l.034.333.029.346.025.36.02.373.025.588.012.41.013.644.009.915.004.98-.001 3.313-.003.73-.01.914-.007.433-.011.418-.014.403-.016.388-.021.374-.025.36-.03.345-.033.333c-.196 1.74-.616 2.933-1.516 3.833-.9.9-2.092 1.32-3.833 1.516l-.333.034-.346.029-.36.025-.373.02-.588.025-.41.012-.644.013-.915.009-.98.004-3.313-.001-.73-.003-.914-.01-.433-.007-.418-.011-.403-.014-.388-.016-.374-.021-.36-.025-.345-.03-.333-.033c-1.74-.196-2.933-.616-3.833-1.516-.9-.9-1.32-2.092-1.516-3.833l-.034-.333-.029-.346-.025-.36-.02-.373-.025-.588-.012-.41-.013-.644-.009-.915-.004-.98.001-3.313.003-.73.01-.914.007-.433.011-.418.014-.403.016-.388.021-.374.025-.36.03-.345.033-.333c.196-1.74.616-2.933 1.516-3.833.9-.9 2.092-1.32 3.833-1.516l.333-.034.346-.029.36-.025.373-.02.588-.025.41-.012.644-.013.915-.009ZM6.79 7.3H4.05c.13 6.24 3.25 9.99 8.72 9.99h.31v-3.57c2.01.2 3.53 1.67 4.14 3.57h2.84c-.78-2.84-2.83-4.41-4.11-5.01 1.28-.74 3.08-2.54 3.51-4.98h-2.58c-.56 1.98-2.22 3.78-3.8 3.95V7.3H10.5v6.92c-1.6-.4-3.62-2.34-3.71-6.92Z"
        />
      </svg>
    );
  }
  if (id === "youtube") {
    return (
      <svg {...common}>
        <path
          fill="currentColor"
          d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"
        />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M5 1.25h14A3.75 3.75 0 0 1 22.75 5v14A3.75 3.75 0 0 1 19 22.75H5A3.75 3.75 0 0 1 1.25 19V5A3.75 3.75 0 0 1 5 1.25ZM5.6 4.7h6.3c2.45 0 4 1.4 4 3.5 0 1.6-.95 2.8-2.4 3.25L16.5 19.3h-3.05l-2.6-6.8H8.7v6.8H5.6V4.7Zm3.1 2.45v3.55h2.85c.95 0 1.55-.5 1.55-1.3s-.6-1.3-1.55-1.3H8.7ZM22.4 4.9a3.35 3.35 0 1 0-6.7 0 3.35 3.35 0 1 0 6.7 0Z"
      />
    </svg>
  );
}

export function TrustBar() {
  const items: { title: string; text: string; icon: ReactNode }[] = [
    { title: "Официальный дилер", text: "ведущих брендов", icon: <ShieldMark /> },
    { title: "Сервисный центр", text: "и тюнинг студия", icon: <WrenchMark /> },
    { title: "Гарантия", text: "на всю продукцию", icon: <BadgeMark /> },
    { title: "Быстрая доставка", text: "по всей России", icon: <TruckMark /> },
  ];
  return (
    <ul className="mb-6 grid gap-3 rounded-3xl border border-line bg-white px-4 py-4 shadow-sm sm:grid-cols-2 sm:px-5 md:grid-cols-4 md:gap-4 lg:px-6">
      {items.map((item) => (
        <li key={item.title} className="flex items-center gap-3">
          <span className="text-navy">{item.icon}</span>
          <span>
            <span className="block text-sm font-semibold leading-4 text-deep">{item.title}</span>
            <span className="block text-xs leading-4 text-muted">{item.text}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

const compareBarLink =
  "ml-auto inline-flex shrink-0 items-center gap-1.5 px-3 py-3 text-sm text-ink hover:text-navy";

function CategoryBar({ sections }: { sections: StoreSection[] }) {
  return (
    <nav aria-label="Разделы каталога" className="hidden border-t border-line md:block">
      <div className="mx-auto flex max-w-7xl items-center px-3 sm:px-4">
        {sections.map((section) => (
          <div key={section.id} className="group relative">
            <Link href={section.href} className="inline-flex items-center gap-1 px-3 py-3 text-sm text-ink hover:text-navy">
              {section.name}
              <Caret />
            </Link>
            {section.children.length > 0 ? (
              <div className="invisible absolute top-full left-0 z-30 min-w-56 rounded-2xl border border-line bg-white py-2 opacity-0 shadow-lg transition group-hover:visible group-hover:opacity-100">
                {section.children.map((child) => (
                  <Link key={child.id} href={child.href} className="block px-4 py-2 text-sm text-ink hover:bg-foam hover:text-navy">
                    {child.name}
                  </Link>
                ))}
              </div>
            ) : null}
          </div>
        ))}
        <CompareNavLink onlyWhenFilled withIcon className={compareBarLink} />
      </div>
    </nav>
  );
}

function Caret() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-muted" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
      <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Mark(props: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {props.children}
    </svg>
  );
}

function ShieldMark() {
  return (
    <Mark>
      <path d="M12 3.2 5.2 6v5.6c0 3.8 2.6 6.6 6.8 8 4.2-1.4 6.8-4.2 6.8-8V6L12 3.2z" />
    </Mark>
  );
}

function WrenchMark() {
  return (
    <Mark>
      <path d="m15.2 4.2 4.6 4.6-1.3 1.3-4.6-4.6 1.3-1.3z" />
      <path d="m8.4 11.1 4.4-4.4 1.6 1.6-4.4 4.4" />
      <path d="M4.2 19.8 9.4 14.6" />
      <path d="M8.2 6.4a2.3 2.3 0 0 0-3.2 3.2L9.6 14.2 13 10.8 8.2 6.4z" />
      <path d="m14.8 16.2 4.8 4.2" />
    </Mark>
  );
}

function BadgeMark() {
  return (
    <Mark>
      <path d="M12 3.4 13.7 5.2l2.3-.3.7 2.2 2.1 1-1 2.1 1 2.1-2.1 1-.7 2.2-2.3-.3L12 16.6l-1.7-1.8-2.3.3-.7-2.2-2.1-1 1-2.1-1-2.1 2.1-1 .7-2.2 2.3.3L12 3.4z" />
      <path d="m8.8 12 2.1 2.1 4.3-4.3" />
    </Mark>
  );
}

function TruckMark() {
  return (
    <Mark>
      <path d="M3 7.2h9.5v8.2H3z" />
      <path d="M12.5 10h4l3.2 3.1v2.3h-7.2" />
      <circle cx="7" cy="17.3" r="1.45" />
      <circle cx="16.4" cy="17.3" r="1.45" />
    </Mark>
  );
}
