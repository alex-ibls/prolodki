import Link from "next/link";
import { ResetPasswordForm } from "@/components/auth-forms";
import { pageFrame } from "@/components/styles";
import { findResetUser } from "@/lib/password-reset";
import { readQuery } from "@/lib/query";

export const metadata = { title: "Новый пароль" };

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { one } = await readQuery(searchParams);
  const token = one("token");
  const user = token ? await findResetUser(token) : null;
  return (
    <main className={`${pageFrame} max-w-6xl`}>
      <div className="mx-auto w-full max-w-md">
        <h1 className="text-3xl">Новый пароль</h1>
        {user && token ? (
          <>
            <p className="mt-3 text-sm text-muted">Задайте пароль для {user.email}. После сохранения откроется кабинет.</p>
            <ResetPasswordForm token={token} initialError={one("error")} />
          </>
        ) : (
          <p className="mt-4 text-sm">
            Ссылка недействительна или устарела. <Link href="/forgot-password">Запросите новую</Link>.
          </p>
        )}
      </div>
    </main>
  );
}
