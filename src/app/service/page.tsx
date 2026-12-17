import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import { actionClass, pageFrame, pageTop, panelClass } from "@/components/styles";
import { faqJsonLd, pageMeta } from "@/lib/seo";
import { site } from "@/lib/site";

export const metadata = pageMeta({
  title: "Сервисный центр",
  description: `Сервисный центр ${site.name} в г. ${site.city}: диагностика, ремонт и сезонное обслуживание лодок и подвесных моторов. Запись по телефону ${site.phone}.`,
  path: "/service",
});

const jobs = [
  ["Диагностика", "Проверим подвесной мотор и лодку и скажем, что именно нужно сделать."],
  ["Ремонт", "Ремонтируем подвесные моторы и устраняем неисправности по технике из каталога."],
  ["Сезон", "Готовим лодку и мотор к воде и к зимнему хранению."],
  ["Гарантия", `Принимаем гарантийные обращения по технике, купленной в ${site.name}.`],
];

const questions = [
  ["Где мастерская?", `В г. ${site.city}. Часы: ${site.hours}. Как подъехать, подскажем по телефону, когда согласуем визит.`],
  ["Как записаться?", `Позвоните ${site.phone} или напишите на ${site.email}. Согласуем, что смотреть и когда принять технику.`],
  ["Какие моторы берёте?", `Подвесные лодочные моторы и лодки. Гарантию ведём по технике, купленной в ${site.name}.`],
  ["Сколько ждать?", "Срок называем после диагностики и до начала работ. Сезонную подготовку лучше согласовать заранее."],
];

export default function ServicePage() {
  return (
    <main className={`${pageFrame} ${pageTop}`}>
      <JsonLd data={faqJsonLd(questions)} />
      <h1 className="text-3xl font-extrabold tracking-tight text-deep sm:text-4xl">Сервисный центр</h1>
      <p className="mt-3 max-w-2xl text-base text-ink">
        {site.name} ремонтирует и обслуживает лодки, катера и подвесные моторы в г. {site.city}.
      </p>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2">
        {jobs.map(([title, text]) => (
          <li key={title} className={panelClass}>
            <h2 className="font-semibold text-deep">{title}</h2>
            <p className="mt-1 text-sm text-ink">{text}</p>
          </li>
        ))}
      </ul>
      <section className={`${panelClass} mt-3`}>
        <h2 className="text-lg font-semibold text-deep">Как записаться</h2>
        <p className="mt-2 max-w-2xl text-sm text-ink">
          Мастерская в г. {site.city}. Позвоните или напишите: согласуем, что смотреть и когда принять технику. Состав работ и срок фиксируем до начала.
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
      <section className="mt-6">
        <h2 className="text-lg font-semibold text-deep">Частые вопросы</h2>
        <div className="mt-3 grid gap-3">
          {questions.map(([title, text]) => (
            <section key={title} className={panelClass}>
              <h3 className="font-semibold text-deep">{title}</h3>
              <p className="mt-1 text-sm text-ink">{text}</p>
            </section>
          ))}
        </div>
      </section>
      <p className="mt-4 text-sm">
        <Link href="/catalog/motors" className="font-semibold text-navy hover:underline">
          Моторы в каталоге →
        </Link>
      </p>
    </main>
  );
}
