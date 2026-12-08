import { saveBannerAction } from "@/actions/showcase";
import { BannerForm } from "@/components/banner-form";
import { requireManager } from "@/lib/guards";
import { readQuery } from "@/lib/query";
import { adminBanners } from "@/lib/showcase";

export const metadata = { title: "Баннеры" };

export default async function CatalogBannersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireManager();
  const { one } = await readQuery(searchParams);
  const { slides, top, bottom } = await adminBanners();
  const nextSort = slides.reduce((max, item) => Math.max(max, item.sort), -1) + 1;
  return (
    <main className="grid max-w-3xl gap-8">
      <div>
        <h1 className="text-2xl sm:text-3xl">Баннеры</h1>
        <p className="mt-2 text-sm text-muted">
          На главной большой баннер листается сам. Справа два баннера, верхний и нижний. Если оба выключены, карусель занимает всю ширину страницы. Меньший порядок слайда показывается раньше.
        </p>
      </div>
      {one("error") ? <p className="text-sm text-red-700">{one("error")}</p> : null}
      {one("saved") ? <p className="text-sm text-moss">Сохранено.</p> : null}
      <section className="grid gap-4">
        <h2 className="text-xl">Большой слайдер</h2>
        {slides.length === 0 ? <p className="text-sm text-muted">Слайдов пока нет.</p> : null}
        {slides.map((slide) => (
          <BannerForm key={slide.id} action={saveBannerAction} slot="slider" banner={slide} />
        ))}
        <h3 className="text-lg font-semibold">Новый слайд</h3>
        <BannerForm action={saveBannerAction} slot="slider" suggestedSort={nextSort} />
      </section>
      <section className="grid gap-4">
        <h2 className="text-xl">Верхний баннер</h2>
        <BannerForm action={saveBannerAction} slot="top" banner={top} />
      </section>
      <section className="grid gap-4">
        <h2 className="text-xl">Нижний баннер</h2>
        <BannerForm action={saveBannerAction} slot="bottom" banner={bottom} />
      </section>
    </main>
  );
}
