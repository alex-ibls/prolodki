import Link from "next/link";
import { actionClass, pageFrame, pageTop, panelClass } from "@/components/styles";
import { pageMeta } from "@/lib/seo";
import { site } from "@/lib/site";

export const metadata = pageMeta({
  title: "Контакты",
  description: `Магазин ${site.name} в г. ${site.city}. Телефон ${site.phone}, почта ${site.email}. Часы: ${site.hours}.`,
  path: "/contacts",
});

export default function ContactsPage() {
  return (
    <main className={`${pageFrame} ${pageTop}`}>
      <h1 className="text-3xl font-extrabold tracking-tight text-deep sm:text-4xl">Контакты</h1>
      <p className="mt-3 max-w-2xl text-base text-ink">
        Магазин в г. {site.city}. Позвоните или напишите — подскажем по лодкам, моторам, сервису и тюнингу.
      </p>
      <div className="mt-6 grid gap-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section className={panelClass}>
          <h2 className="text-lg font-semibold text-deep">Как связаться</h2>
          <dl className="mt-3 divide-y divide-line text-sm">
            <div className="grid gap-1 py-3 sm:grid-cols-[9rem_1fr]">
              <dt className="text-muted">Телефон</dt>
              <dd>
                <a href={`tel:${site.phoneHref}`} className="font-semibold text-deep">
                  {site.phone}
                </a>
              </dd>
            </div>
            <div className="grid gap-1 py-3 sm:grid-cols-[9rem_1fr]">
              <dt className="text-muted">Почта</dt>
              <dd>
                <a href={`mailto:${site.email}`} className="text-navy hover:underline">
                  {site.email}
                </a>
              </dd>
            </div>
            <div className="grid gap-1 py-3 sm:grid-cols-[9rem_1fr]">
              <dt className="text-muted">Адрес</dt>
              <dd>{site.address}</dd>
            </div>
            <div className="grid gap-1 py-3 sm:grid-cols-[9rem_1fr]">
              <dt className="text-muted">Часы работы</dt>
              <dd>{site.hours}</dd>
            </div>
          </dl>
          <a href={`tel:${site.phoneHref}`} className={`${actionClass} mt-4`}>
            Позвонить
          </a>
        </section>
        <section className={panelClass}>
          <h2 className="text-lg font-semibold text-deep">Мы на связи</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {site.channels.map((channel) => (
              <li key={channel.id}>
                <a href={channel.href} target="_blank" rel="noreferrer" className="font-semibold text-navy hover:underline">
                  {channel.label}
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-ink">{site.shortName}</p>
          <Link href="/requisites" className="mt-2 inline-block text-sm font-semibold text-navy hover:underline">
            Реквизиты
          </Link>
        </section>
      </div>
    </main>
  );
}
