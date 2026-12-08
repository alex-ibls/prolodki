import Link from "next/link";
import { ForgotPasswordForm } from "@/components/auth-forms";
import { pageFrame } from "@/components/styles";
import { readQuery } from "@/lib/query";

export const metadata = { title: "Восстановление пароля" };

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { one } = await readQuery(searchParams);
  return (
    <main className={`${pageFrame} max-w-6xl`}>
      <div className="mx-auto w-full max-w-md">
        <h1 className="text-3xl">Восстановление пароля</h1>
        <p className="mt-3 text-sm text-muted">
          Укажите email аккаунта. Если он зарегистрирован, придёт ссылка для нового пароля. Ссылка действует один час.
        </p>
        {one("sent") ? (
          <p className="mt-4 rounded-md bg-foam px-4 py-3 text-sm text-deep">
            Если аккаунт с этим email есть, мы отправили ссылку для нового пароля.
          </p>
        ) : null}
        <ForgotPasswordForm initialError={one("error")} captchaSeed={crypto.randomUUID()} />
        <p className="mt-4 text-sm">
          <Link href="/login">Вернуться ко входу</Link>
        </p>
      </div>
    </main>
  );
}
