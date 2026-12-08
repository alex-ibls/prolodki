import Link from "next/link";
import { Suspense } from "react";
import { CompareNavLink } from "@/components/compare-ui";
import { Logo } from "@/components/logo";
import { MobileNav } from "@/components/mobile-nav";
import { CatalogMenu } from "@/components/catalog-menu";
import { CatalogSearch } from "@/components/catalog-search";
import { UserMenu } from "@/components/user-menu";
import { cartLinkClass } from "@/components/styles";
import { cartCount } from "@/lib/cart";
import { allCategories } from "@/lib/catalog";
import { categoryPathMap } from "@/lib/sef";
import { withoutDemo } from "@/lib/taxonomy";
import { site } from "@/lib/site";
import { catalogMenu } from "@/lib/showcase";
import { getCurrentUser } from "@/lib/session";

export async function SiteHeader() {
  const user = await getCurrentUser();
  const count = await cartCount();
  const categories = withoutDemo(await allCategories());
  const paths = categoryPathMap(categories);
  const menu = await catalogMenu(categories);
  const bar = [
    { href: "/", label: "Главная" },
    { href: "/favorites", label: "Избранное" },
    { href: "/history", label: "История" },
    { href: user ? "/account/orders" : "/orders", label: "Заказы" },
  ];
  const account = { href: user ? "/account" : "/login", label: user ? "Кабинет" : "Войти" };
  return (
    <>
      <header className="sticky top-0 z-40">
        <div className="border-b border-line bg-white">
          <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 px-3 py-3 sm:px-4 md:flex md:gap-4">
            <Link
              href="/"
              aria-label={`${site.name}, ${site.domain}`}
              className="col-start-1 row-start-1 shrink-0 rounded-xl outline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-navy"
            >
              <Logo />
            </Link>
            <div className="col-span-2 row-start-2 mt-3 flex min-w-0 border-t border-line pt-3 md:row-start-auto md:mt-0 md:flex-1 md:border-0 md:pt-0">
              <CatalogMenu items={menu} />
              <CatalogSearch paths={paths} />
            </div>
            <div className="hidden items-center gap-4 text-sm text-ink lg:flex">
              <a href={`tel:${site.phoneHref}`} className="leading-tight">
                <span className="block text-xs text-muted">Наш телефон</span>
                <span className="font-semibold">{site.phone}</span>
              </a>
              <a href={`mailto:${site.email}`} className="leading-tight">
                <span className="block text-xs text-muted">Наш email</span>
                <span className="font-semibold">{site.email}</span>
              </a>
            </div>
            <div className="col-start-2 row-start-1 md:col-auto md:row-auto">
              <UserMenu cartCount={count} loggedIn={Boolean(user)} staffRole={user?.staffRole ?? null} />
            </div>
          </div>
        </div>
        <div className="hidden bg-deep text-white md:block">
          <div className="mx-auto flex max-w-6xl items-stretch px-3 sm:px-4">
            <nav className="flex min-w-0 items-center gap-1" aria-label="Разделы сайта">
              {bar.map((item) => (
                <Link key={item.href} href={item.href} className="px-3 py-3 text-sm text-white/90 hover:text-white">
                  {item.label}
                </Link>
              ))}
              <CompareNavLink className="px-3 py-3 text-sm text-white/90 hover:text-white" />
              <Link href={account.href} className="px-3 py-3 text-sm text-white/90 hover:text-white">
                {account.label}
              </Link>
            </nav>
            <Link href="/cart" className={`${cartLinkClass} ml-auto`}>
              <CartGlyph />
              Корзина{count > 0 ? ` (${count})` : ""}
            </Link>
          </div>
        </div>
      </header>
      <MobileNav cartCount={count} loggedIn={Boolean(user)} />
    </>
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

function CartGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M6 7h12l-1 12H7L6 7z" />
      <path d="M9 7V6a3 3 0 0 1 6 0v1" />
    </svg>
  );
}

export function HeaderFallback() {
  return (
    <header>
      <div className="h-28 border-b border-line bg-white" />
    </header>
  );
}

export function SiteHeaderSlot() {
  return (
    <Suspense fallback={<HeaderFallback />}>
      <SiteHeader />
    </Suspense>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line bg-white pb-[calc(3.5rem+1px+env(safe-area-inset-bottom))] text-ink lg:pb-0">
      <div className="mx-auto grid max-w-6xl gap-4 px-3 py-6 text-sm sm:px-4 md:grid-cols-3">
        <div>
          <Logo />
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
          <Link href="/requisites" className="font-semibold text-deep hover:underline">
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
