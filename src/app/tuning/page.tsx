import Link from "next/link";
import { actionClass, pageFrame, pageTop, panelClass, secondaryClass } from "@/components/styles";
import { site } from "@/lib/site";

export const metadata = { title: "Тюнинг студия" };

const points = [
  ["Под задачу", "Сначала слушаем, как вы ходите на лодке, и предлагаем решение под эту задачу."],
  ["Дооснащение", "Электроника, комфорт на борту и то, чего не хватает именно вашей лодке."],
  ["Согласование", "Состав работ и срок фиксируем до начала. Ничего не ставим без вашего решения."],
];

export default function TuningPage() {
  return (
    <main className={`${pageFrame} ${pageTop}`}>
      <h1 className="text-3xl font-extrabold tracking-tight text-deep sm:text-4xl">Тюнинг студия</h1>
      <p className="mt-3 max-w-2xl text-base text-ink">Индивидуальные решения для вашей лодки: от дооснащения до сборки борта под ваши задачи.</p>
      <ul className="mt-6 grid gap-3 sm:grid-cols-3">
        {points.map(([title, text]) => (
          <li key={title} className={panelClass}>
            <p className="font-semibold text-deep">{title}</p>
            <p className="mt-1 text-sm text-ink">{text}</p>
          </li>
        ))}
      </ul>
      <section className={`${panelClass} mt-3`}>
        <h2 className="text-lg font-semibold text-deep">С чего начать</h2>
        <p className="mt-2 max-w-2xl text-sm text-ink">
          Опишите лодку и что хотите изменить. Мастер в г. {site.city} предложит вариант и назовёт срок.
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
          <Link href="/catalog" className={secondaryClass}>
            Открыть каталог
          </Link>
        </div>
      </section>
    </main>
  );
}
