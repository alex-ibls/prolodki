import { pageFrame, pageTop } from "@/components/styles";
import { pageMeta } from "@/lib/seo";
import { site } from "@/lib/site";

export const metadata = pageMeta({
  title: "Реквизиты",
  description: `Реквизиты ${site.shortName}: ИНН ${site.inn}, ОГРНИП ${site.ogrnip}. Магазин ${site.name}, г. ${site.city}.`,
  path: "/requisites",
});

const rows = [
  ["Полное наименование", site.legalName],
  ["Сокращённое наименование", site.shortName],
  ["Юридический адрес", site.address],
  ["Почтовый адрес", site.postalAddress],
  ["ИНН", site.inn],
  ["ОГРНИП", site.ogrnip],
  ["Расчётный счёт", site.account],
  ["Корреспондентский счёт", site.corrAccount],
  ["БИК банка", site.bik],
  ["Банк", site.bank],
] as const;

export default function RequisitesPage() {
  return (
    <main className={`${pageFrame} ${pageTop}`}>
      <h1 className="text-3xl">Реквизиты</h1>
      <p className="mt-2 text-sm text-muted">{site.shortName}</p>
      <dl className="mt-6 max-w-3xl divide-y divide-line border-y border-line text-sm">
        <div className="grid gap-1 py-3 sm:grid-cols-[16rem_1fr] sm:gap-4">
          <dt className="text-muted">Телефон</dt>
          <dd>
            <a href={`tel:${site.phoneHref}`} className="font-semibold text-deep">
              {site.phone}
            </a>
          </dd>
        </div>
        {rows.map(([label, value]) => (
          <div key={label} className="grid gap-1 py-3 sm:grid-cols-[16rem_1fr] sm:gap-4">
            <dt className="text-muted">{label}</dt>
            <dd className="break-words">{value}</dd>
          </div>
        ))}
      </dl>
    </main>
  );
}
