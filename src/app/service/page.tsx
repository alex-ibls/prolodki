import Link from "next/link";
import { actionClass, pageFrame, pageTop, panelClass } from "@/components/styles";
import { site } from "@/lib/site";

export const metadata = { title: "Сервисный центр" };

const jobs = [
  ["Диагностика", "Проверим подвесной мотор и лодку и скажем, что именно нужно сделать."],
  ["Ремонт", "Ремонтируем подвесные моторы и устраняем неисправности по технике из каталога."],
  ["Сезон", "Готовим лодку и мотор к воде и к зимнему хранению."],
  ["Гарантия", "Принимаем гарантийные обращения по технике, купленной в Катер Центре."],
];

export default function ServicePage() {
  return (
    <main className={`${pageFrame} ${pageTop}`}>
      <h1 className="text-3xl font-extrabold tracking-tight text-deep sm:text-4xl">Сервисный центр</h1>
      <p className="mt-3 max-w-2xl text-base text-ink">Профессиональный ремонт и обслуживание лодок, катеров и подвесных моторов.</p>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2">
        {jobs.map(([title, text]) => (
          <li key={title} className={panelClass}>
            <p className="font-semibold text-deep">{title}</p>
            <p className="mt-1 text-sm text-ink">{text}</p>
          </li>
        ))}
      </ul>
      <section className={`${panelClass} mt-3`}>
        <h2 className="text-lg font-semibold text-deep">Как записаться</h2>
        <p className="mt-2 max-w-2xl text-sm text-ink">
          Мастерская в г. {site.city}. Позвоните или напишите: согласуем, что смотреть и когда принять технику.
        </p>
        <p className="mt-3 text-sm">
          <a href={`tel:${site.phoneHref}`} className="font-semibold text-deep">
            {site.phone}
          </a>
          <span className="text-muted"> · {site.hours}</span>
        </p>
        <p className="mt-1 text-sm">
          <a href={`mailto:${site.email}`} className="text-navy hover:underline">
            {site.email}
          </a>
        </p>
        <a href={`tel:${site.phoneHref}`} className={`${actionClass} mt-4`}>
          Позвонить
        </a>
      </section>
      <p className="mt-4 text-sm">
        <Link href="/catalog/motors" className="font-semibold text-navy hover:underline">
          Моторы в каталоге →
        </Link>
      </p>
    </main>
  );
}
