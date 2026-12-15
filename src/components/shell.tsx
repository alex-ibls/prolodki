import { Suspense } from "react";
import { SiteChrome, SiteFooter } from "@/components/site-chrome";
import { cartCount } from "@/lib/cart";
import { allCategories } from "@/lib/catalog";
import { catalogHref, categoryPathMap } from "@/lib/sef";
import { buyerListingsEnabled } from "@/lib/seller";
import { catalogMenu } from "@/lib/showcase";
import { getCurrentUser } from "@/lib/session";
import { childrenOf, withoutDemo } from "@/lib/taxonomy";

export { SiteFooter };

export async function SiteHeader() {
  const user = await getCurrentUser();
  const count = await cartCount();
  const categories = withoutDemo(await allCategories());
  const paths = categoryPathMap(categories);
  const menu = await catalogMenu(categories);
  const sections = menu.map((item) => ({
    id: item.id,
    name: item.name,
    href: item.href,
    children: childrenOf(categories, item.id).slice(0, 14).map((child) => ({
      id: child.id,
      name: child.name,
      href: catalogHref(new URLSearchParams([["category", child.slug]]), paths),
    })),
  }));
  return (
    <SiteChrome
      menu={menu}
      sections={sections}
      paths={paths}
      cartCount={count}
      loggedIn={Boolean(user)}
      staffRole={user?.staffRole === "manager" || user?.staffRole === "moderator" ? user.staffRole : null}
      userName={user?.name ?? ""}
      showListings={buyerListingsEnabled}
      showSales={user?.staffRole === "manager"}
    />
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

