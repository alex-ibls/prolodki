import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { BreadcrumbNav } from "@/components/breadcrumbs";
import { JsonLd } from "@/components/json-ld";
import { MetrikaDetail } from "@/components/metrika-commerce";
import { ProductGallery } from "@/components/product-gallery";
import { YandexPlaceMap } from "@/components/yandex-place-map";
import { ErrorNote, HighlightSpecs, highlightSpecs, specsOf, specValue } from "@/components/catalog-ui";
import { CompareButton } from "@/components/compare-ui";
import { FavoriteButton, ShareButton } from "@/components/product-actions";
import { ProductFacts } from "@/components/product-facts";
import { TrackView } from "@/components/track-view";
import { KitProvider, ProductCost, ProductGroups } from "@/components/product-kit";
import { pageFrame } from "@/components/styles";
import { isFavorite } from "@/lib/activity";
import { allCategories, publishedListingByPath } from "@/lib/catalog";
import { categoryTrail } from "@/lib/breadcrumbs";
import { categoryChain } from "@/lib/taxonomy";
import { coverPath, mediaUrl } from "@/lib/cover";
import { deliveryTerm, formatLogistics, formatOffer } from "@/lib/format";
import { readQuery } from "@/lib/query";
import { cartOptionsForListing } from "@/lib/cart";
import { kitForNomenclature } from "@/lib/kit";
import { catalogHref } from "@/lib/sef";
import { breadcrumbJsonLd, productJsonLd, productMetaDescription } from "@/lib/seo";
import { site } from "@/lib/site";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const item = await publishedListingByPath(slug);
  if (!item) return { title: "Товар не найден", robots: { index: false, follow: false } };
  const path = `/product/${item.slug}`;
  const description = productMetaDescription({
    title: item.title,
    description: item.description,
    brand: item.brand,
    price: item.priceKopeks > 0 ? formatOffer(item.priceKopeks) : "",
  });
  const image = coverPath(item.images[0]);
  return {
    title: item.title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: `${item.title} — ${site.name}`,
      description,
      url: path,
      images: image ? [{ url: mediaUrl(image), alt: item.title }] : undefined,
    },
  };
}

export default async function ProductPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { one } = await readQuery(searchParams);
  const item = await publishedListingByPath(slug);
  if (!item) notFound();
  if (item.slug !== slug) redirect(`/product/${item.slug}`);
  const parents = categoryTrail(categoryChain(await allCategories(), item.category?.slug));
  const saved = await isFavorite(item.id);
  const highlights = highlightSpecs(item);
  const kit = item.source === "company" && item.nomenclatureId ? await kitForNomenclature(item.nomenclatureId) : [];
  const logistics = formatLogistics(item.logisticsKopeks);
  const leadTime = deliveryTerm(item.quantity);
  const crumbs = [{ href: "/", label: "Главная" }, ...parents, { href: `/product/${item.slug}`, label: item.title }];
  const images = item.images.flatMap((image) => {
    const path = image.kind === "video" ? image.posterPath : image.path;
    return path ? [mediaUrl(path)] : [];
  });
  const specs = [
    item.brand
      ? {
          key: "brand",
          code: "brand",
          label: "Бренд",
          value: item.brand,
          href: item.brandRef?.slug ? catalogHref(new URLSearchParams([["brand", item.brandRef.slug]]), {}) : undefined,
        }
      : null,
    item.model ? { key: "model", code: "model", label: "Модель", value: item.model } : null,
    item.year ? { key: "year", code: "year", label: "Год", value: String(item.year) } : null,
    ...specsOf(item).map((spec) => ({
      key: spec.definition.code,
      code: spec.definition.code,
      icon: spec.definition.icon,
      label: spec.definition.name,
      value: specValue(spec),
    })),
  ].filter((row) => row !== null);
  return (
    <>
    <JsonLd data={breadcrumbJsonLd(crumbs)} />
    <JsonLd
      data={productJsonLd({
        slug: item.slug,
        title: item.title,
        description: item.description,
        images,
        brand: item.brand,
        category: item.category?.name,
        priceKopeks: item.priceKopeks,
        quantity: item.quantity,
        onOrder: item.onOrder,
        specs: specs.map((spec) => ({ label: spec.label, value: spec.value })),
      })}
    />
    <MetrikaDetail
      product={{
        id: item.slug,
        name: item.title,
        price: item.priceKopeks / 100,
        brand: item.brand || undefined,
        category: item.category?.name,
      }}
    />
    <BreadcrumbNav crumbs={crumbs} />
    <main className={`${pageFrame} flex flex-col gap-6 max-md:!pb-[calc(7.5rem+env(safe-area-inset-bottom))] md:grid md:grid-cols-2`}>
      <KitProvider
        groups={kit}
        baseKopeks={item.priceKopeks}
        logistics={logistics}
        listingId={item.id}
        slug={item.slug}
        maxQty={item.quantity}
        leadTime={leadTime}
        title={item.title}
        saved={saved}
        orderable={item.source === "company" && item.priceKopeks > 0}
        initialOptionIds={await cartOptionsForListing(item.id)}
      >
        <div className="contents md:col-start-2 md:row-start-1 md:flex md:flex-col md:gap-6">
          <div className="order-1 md:order-none">
            <h1 className="text-xl leading-6 sm:text-2xl">{item.title}</h1>
            <div className="mt-3 flex flex-wrap items-start gap-2">
              <FavoriteButton listingId={item.id} slug={item.slug} saved={saved} labeled />
              <CompareButton id={item.id} />
              <ShareButton title={item.title} />
            </div>
            {highlights.length ? <HighlightSpecs items={highlights} /> : null}
            <TrackView listingId={item.id} slug={item.slug} />
            <ErrorNote message={one("error")} />
            {item.priceKopeks <= 0 ? <p className="mt-4 text-sm">Напишите продавцу, чтобы узнать стоимость.</p> : null}
          </div>
          <div className="order-4 flex flex-col gap-6 md:order-none">
            {item.source === "individual" && item.lat != null && item.lng != null && process.env.YANDEX_MAPS_API_KEY ? (
              <div className="overflow-hidden rounded-2xl border border-line">
                <YandexPlaceMap
                  apiKey={process.env.YANDEX_MAPS_API_KEY}
                  lat={item.lat}
                  lng={item.lng}
                  zoom={13}
                  interactive={false}
                  focusKey={`${item.lat},${item.lng}`}
                />
              </div>
            ) : null}
            <ProductFacts description={item.description} specs={specs} reviewVideos={item.reviewVideos} baseEquipment={item.baseEquipment} />
            <ProductGroups />
          </div>
        </div>
        <div className="contents md:col-start-1 md:row-start-1 md:flex md:flex-col md:gap-4">
          <div className="order-2 md:order-none">
            <ProductGallery title={item.title} images={item.images} />
          </div>
          <ProductCost />
        </div>
      </KitProvider>
    </main>
    </>
  );
}
