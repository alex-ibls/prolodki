"use server";

import { redirect } from "next/navigation";
import { DomainError } from "@/lib/errors";
import { runAction } from "@/lib/guards";
import { saveBanner, saveCatalogMenu } from "@/lib/showcase";

export async function saveCatalogMenuAction(formData: FormData) {
  const back = "/admin/catalog/menu";
  await runAction(back, async (user) => {
    if (user.staffRole !== "manager") throw new DomainError("Каталог доступен менеджеру");
    await saveCatalogMenu(formData);
    redirect(`${back}?saved=1`);
  });
}

export async function saveBannerAction(formData: FormData) {
  const back = "/admin/catalog/banners";
  await runAction(back, async (user) => {
    if (user.staffRole !== "manager") throw new DomainError("Каталог доступен менеджеру");
    await saveBanner(formData);
    redirect(`${back}?saved=1`);
  });
}
