import Link from "next/link";
import { LoginForm } from "@/components/auth-forms";
import { pageFrame } from "@/components/styles";
import { readQuery } from "@/lib/query";

export const metadata = { title: "Вход" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { one } = await readQuery(searchParams);
  return (
    <main className={`${pageFrame} max-w-6xl`}>
      <div className="mx-auto w-full max-w-md">
      <h1 className="text-3xl">Вход</h1>
      <LoginForm next={one("next") || "/account"} initialError={one("error")} />
      <p className="mt-4 text-sm">
        Нет аккаунта? <Link href="/register">Регистрация</Link>
      </p>
      </div>
    </main>
  );
}
