"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCompareNav } from "@/components/compare-ui";

type NavIconName = "clock" | "heart" | "bag" | "user" | "compare";

type NavEntry = {
  href: string;
  label: string;
  icon: NavIconName;
  count?: number;
};

const items: NavEntry[] = [
  { href: "/history", label: "История", icon: "clock" },
  { href: "/favorites", label: "Избранное", icon: "heart" },
  { href: "/cart", label: "Корзина", icon: "bag" },
  { href: "/account", label: "Кабинет", icon: "user" },
];

export function MobileNav({
  cartCount,
  loggedIn,
}: {
  cartCount: number;
  loggedIn: boolean;
}) {
  const pathname = usePathname();
  const compare = useCompareNav();
  const entries: NavEntry[] = [];
  for (const item of items) {
    if (item.href === "/cart" && compare.count > 0) {
      entries.push({ href: compare.href, label: "Сравнение", icon: "compare", count: compare.count });
    }
    entries.push(item);
  }
  return (
    <nav
      aria-label="Разделы"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] text-ink lg:hidden"
    >
      <ul className={entries.length > 4 ? "grid grid-cols-5" : "grid grid-cols-4"}>
        {entries.map((item) => {
          const href = item.href === "/account" && !loggedIn ? "/login" : item.href;
          const active =
            item.icon === "compare"
              ? pathname === "/compare" || pathname.startsWith("/compare/")
              : item.href === "/account"
                ? pathname === "/account" || pathname.startsWith("/account/")
                : pathname === href || pathname.startsWith(`${item.href}/`);
          const label = item.href === "/account" && !loggedIn ? "Войти" : item.label;
          return (
            <li key={item.href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 text-[10px] leading-none ${
                  item.icon === "compare" ? (active ? "text-deep" : "text-muted") : active ? "font-semibold text-deep" : "text-muted"
                }`}
              >
                <span className="relative">
                  <NavIcon name={item.icon} />
                  {item.href === "/cart" && cartCount > 0 ? (
                    <span className="absolute -right-2 -top-1 flex h-4 min-w-4 items-center justify-center rounded-[6px] bg-moss px-1 text-[10px] font-semibold text-white">
                      {cartCount}
                    </span>
                  ) : null}
                  {item.count ? (
                    <span className="absolute -right-2 -top-1 flex h-4 min-w-4 items-center justify-center rounded-[6px] bg-navy px-1 text-[10px] font-semibold text-white">
                      {item.count}
                    </span>
                  ) : null}
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function NavIcon({ name }: { name: NavIconName }) {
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
  if (name === "clock") {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="8" />
        <path d="M12 8v4l3 2" />
      </svg>
    );
  }
  if (name === "heart") {
    return (
      <svg {...common}>
        <path d="M12 19s-7-4.4-7-9a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 4.6-7 9-7 9z" />
      </svg>
    );
  }
  if (name === "bag") {
    return (
      <svg {...common}>
        <path d="M6 8h12l-1 12H7L6 8z" />
        <path d="M9 8V7a3 3 0 0 1 6 0v1" />
      </svg>
    );
  }
  if (name === "compare") {
    return (
      <svg {...common}>
        <path d="M4 7.5h12.5" />
        <path d="M13 4 17.5 7.5 13 11" />
        <path d="M20 16.5H7.5" />
        <path d="M11 13 6.5 16.5 11 20" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <circle cx="12" cy="8" r="3" />
      <path d="M5 19c1.2-3 3.4-4.5 7-4.5S17.8 16 19 19" />
    </svg>
  );
}
