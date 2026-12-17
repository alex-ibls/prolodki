import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import { actionClass, pageFrame, pageTop, panelClass, secondaryClass } from "@/components/styles";
import { faqJsonLd, pageMeta } from "@/lib/seo";
import { site } from "@/lib/site";

export const metadata = pageMeta({
  title: "Тюнинг студия",
  description: `Тюнинг лодок и катеров в г. ${site.city}: дооснащение и сборка борта под задачу. ${site.name}, телефон ${site.phone}.`,
  path: "/tuning",
});

const points = [
  ["Под задачу", "Сначала слушаем, как вы ходите на лодке, и предлагаем решение под эту задачу."],
  ["Дооснащение", "Электроника, комфорт на борту и то, чего не хватает именно вашей лодке."],
  ["Согласование", "Состав работ и срок фиксируем до начала. Ничего не ставим без вашего решения."],
];

const questions = [
  ["С чего начать?", `Опишите лодку и что хотите изменить. Мастер ${site.name} в г. ${site.city} предложит вариант и назовёт срок.`],
  ["Что можно дооснастить?", "Электронику, комфорт на борту и оборудование, которого не хватает вашей лодке. Состав работ согласуем до начала."],
  ["Где проходит работа?", `В г. ${site.city}. Часы: ${site.hours}. Запись по телефону ${site.phone} или почте ${site.email}.`],
  ["Когда будет готово?", "Срок называем до начала работ и фиксируем вместе с составом. Без вашего решения ничего не ставим."],
];

export default function TuningPage() {
  return (
    <main className={`${pageFrame} ${pageTop}`}>
      <JsonLd data={faqJsonLd(questions)} />
      <h1 className="text-3xl font-extrabold tracking-tight text-deep sm:text-4xl">Тюнинг студия</h1>
      <p className="mt-3 max-w-2xl text-base text-ink">
        {site.name} собирает лодку под вашу задачу: от дооснащения до изменений на борту. Мастерская в г. {site.city}.
      </p>
      <ul className="mt-6 grid gap-3 sm:grid-cols-3">
        {points.map(([title, text]) => (
          <li key={title} className={panelClass}>
            <h2 className="font-semibold text-deep">{title}</h2>
            <p className="mt-1 text-sm text-ink">{text}</p>
          </li>
        ))}
      </ul>
      <section className={`${panelClass} mt-3`}>
        <h2 className="text-lg font-semibold text-deep">С чего начать</h2>
        <p className="mt-2 max-w-2xl text-sm text-ink">
          Опишите лодку и что хотите изменить. Мастер в г. {site.city} предложит вариант и назовёт срок до начала работ.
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
        <div className="mt-4 flex flex-wrap gap-2">
          <a href={`tel:${site.phoneHref}`} className={actionClass}>
            Позвонить
          </a>
          <Link href="/catalog/motor-boats" className={secondaryClass}>
            Лодки в каталоге
          </Link>
        </div>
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
    </main>
  );
}
