"use server";

import { hash } from "bcryptjs";
import { and, desc, eq, gt, ilike, isNotNull } from "drizzle-orm";
import { redirect } from "next/navigation";
import { signIn, signOut } from "@/auth";
import { db } from "@/db";
import { cartItems, customers, outboundEmails, users } from "@/db/schema";
import { claimGuestSession, recordListingEvent } from "@/lib/activity";
import {
  type AuthFormState,
  captchaError,
  emailSchema,
  firstFormError,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "@/lib/auth-fields";
import { verifyCaptcha } from "@/lib/captcha";
import { assertCartQty, getOrCreateCart, upsertCartItem } from "@/lib/cart";
import { readTextArea } from "@/lib/description";
import { DomainError, isNextNavigation } from "@/lib/errors";
import { readGuestToken } from "@/lib/guest";
import { runAction } from "@/lib/guards";
import { saveSellerListing } from "@/lib/listings";
import { sendCallbackEmail, sendConfirmEmail, sendPasswordResetEmail } from "@/lib/mail";
import { site } from "@/lib/site";
import { createPasswordResetToken, digestToken, findResetUser } from "@/lib/password-reset";
import { cancelGuestOrder, cancelOrder, orderStatusValues, placeOrder, transitionLine, type OrderStatus } from "@/lib/orders";
import { getCurrentUser } from "@/lib/session";

function safeNext(value: FormDataEntryValue | null) {
  const next = String(value || "/account");
  return next.startsWith("/") && !next.startsWith("//") ? next : "/account";
}

export async function loginAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const next = safeNext(formData.get("next"));
  const parsed = loginSchema.safeParse({ email, password });
  if (!parsed.success) return firstFormError(parsed.error.issues);

  const user = await db.query.users.findFirst({ where: eq(users.email, email) });
  const { compare } = await import("bcryptjs");
  const ok = user ? await compare(password, user.passwordHash) : false;
  if (!user || !ok) return { error: "Неверный email или пароль" };
  await claimGuestSession(user.id, await readGuestToken());
  try {
    await signIn("credentials", { email, password, redirectTo: next });
  } catch (error) {
    if (isNextNavigation(error)) throw error;
    return { error: "Неверный email или пароль" };
  }
  return null;
}

export type CallbackState = { error: string; ok?: boolean } | null;

export async function requestCallbackAction(_prev: CallbackState, formData: FormData): Promise<CallbackState> {
  if (String(formData.get("website") || "").trim()) return { error: "", ok: true };
  const name = String(formData.get("name") || "").trim().replace(/\s+/g, " ");
  const phone = String(formData.get("phone") || "").trim();
  const digits = phone.replace(/\D/g, "");
  if (name.length < 2 || name.length > 80) return { error: "Укажите имя" };
  if (digits.length < 10 || digits.length > 15) return { error: "Укажите телефон" };
  if (formData.get("consent") !== "yes") return { error: "Подтвердите согласие на обработку персональных данных" };
  let comment = "";
  try {
    comment = readTextArea(String(formData.get("comment") || ""), "Комментарий");
  } catch (error) {
    return { error: error instanceof DomainError ? error.message : "Проверьте комментарий" };
  }

  const since = new Date(Date.now() - 10 * 60 * 1000);
  const recent = await db
    .select({ id: outboundEmails.id })
    .from(outboundEmails)
    .where(
      and(
        eq(outboundEmails.kind, "callback"),
        gt(outboundEmails.createdAt, since),
        isNotNull(outboundEmails.sentAt),
        ilike(outboundEmails.bodyText, `%${digits}%`),
      ),
    )
    .orderBy(desc(outboundEmails.createdAt))
    .limit(1);
  if (recent.length > 0) return { error: "Заявка с этим телефоном уже отправлена. Подождите немного и попробуйте снова." };

  const delivery = await sendCallbackEmail({ name, phone, comment });
  if (!delivery.sent) return { error: `Не удалось отправить заявку. Позвоните: ${site.phone}` };
  return { error: "", ok: true };
}

export async function requestPasswordResetAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = emailSchema.safeParse({ email: String(formData.get("email") || "").trim() });
  if (!parsed.success) return firstFormError(parsed.error.issues);
  const captcha = String(formData.get("captcha") || "");
  const captchaMessage = captchaError(captcha);
  if (captchaMessage) return { error: captchaMessage, field: "captcha" };
  if (!(await verifyCaptcha(captcha))) return { error: "Код с картинки не совпал", field: "captcha" };

  const email = parsed.data.email.toLowerCase();
  const user = await db.query.users.findFirst({ where: eq(users.email, email) });
  if (user) {
    const reset = createPasswordResetToken();
    await db
      .update(users)
      .set({ passwordResetToken: reset.digest, passwordResetExpiresAt: reset.expiresAt })
      .where(eq(users.id, user.id));
    const delivery = await sendPasswordResetEmail({
      id: user.id,
      email: user.email,
      name: user.name,
      token: reset.token,
    });
    if (!delivery.sent) return { error: "Не удалось отправить письмо. Попробуйте ещё раз чуть позже." };
  }
  redirect("/forgot-password?sent=1");
}

export async function resetPasswordAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = resetPasswordSchema.safeParse({
    password: formData.get("password"),
    passwordConfirm: formData.get("passwordConfirm"),
  });
  if (!parsed.success) return firstFormError(parsed.error.issues);
  const token = String(formData.get("token") || "");
  const user = await findResetUser(token);
  if (!user) return { error: "Ссылка недействительна или устарела" };
  const passwordHash = await hash(parsed.data.password, 10);
  const [updated] = await db
    .update(users)
    .set({ passwordHash, passwordResetToken: null, passwordResetExpiresAt: null })
    .where(and(eq(users.id, user.id), eq(users.passwordResetToken, digestToken(token))))
    .returning({ id: users.id });
  if (!updated) return { error: "Ссылка недействительна или устарела" };
  try {
    await signIn("credentials", { email: user.email, password: parsed.data.password, redirectTo: "/account" });
  } catch (error) {
    if (isNextNavigation(error)) throw error;
    return { error: "Пароль обновлён. Войдите с новым паролем." };
  }
  return null;
}

export async function logoutAction() {
  await signOut({ redirectTo: "/" });
}

export async function registerAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = registerSchema.safeParse({
    name: formData.get("name"),
    email: String(formData.get("email") || "").trim(),
    password: formData.get("password"),
  });
  if (!parsed.success) return firstFormError(parsed.error.issues);
  const input = parsed.data;
  const captcha = String(formData.get("captcha") || "");
  const captchaMessage = captchaError(captcha);
  if (captchaMessage) return { error: captchaMessage, field: "captcha" };
  if (!(await verifyCaptcha(captcha))) return { error: "Код с картинки не совпал", field: "captcha" };
  const email = input.email.toLowerCase();
  const existing = await db.query.users.findFirst({ where: eq(users.email, email) });
  if (existing) return { error: "Такой email уже зарегистрирован", field: "email" };

  const passwordHash = await hash(input.password, 10);
  const [user] = await db
    .insert(users)
    .values({
      email,
      passwordHash,
      name: input.name,
      emailVerifyToken: crypto.randomUUID(),
    })
    .returning();
  let sent = false;
  if (user.emailVerifyToken) {
    const delivery = await sendConfirmEmail({
      id: user.id,
      email: user.email,
      name: user.name,
      emailVerifyToken: user.emailVerifyToken,
    });
    sent = delivery.sent;
  }
  await db.insert(customers).values({
    userId: user.id,
    name: input.name,
    phone: "",
    email,
    source: "registration",
  });
  await claimGuestSession(user.id, await readGuestToken());
  await signIn("credentials", {
    email,
    password: input.password,
    redirectTo: sent ? "/account?sent=1" : "/account",
  });
  return null;
}

export async function resendConfirmEmailAction() {
  await runAction("/account", async (user) => {
    if (user.emailVerifiedAt) redirect("/account");
    let token = user.emailVerifyToken;
    if (!token) {
      token = crypto.randomUUID();
      await db.update(users).set({ emailVerifyToken: token }).where(eq(users.id, user.id));
    }
    const delivery = await sendConfirmEmail({
      id: user.id,
      email: user.email,
      name: user.name,
      emailVerifyToken: token,
    });
    if (!delivery.sent) throw new DomainError("Не удалось отправить письмо. Попробуйте ещё раз чуть позже.");
    redirect("/account?sent=1");
  });
}

export async function updateProfileAction(formData: FormData) {
  await runAction("/account", async (user) => {
    const name = String(formData.get("name") || "").trim();
    const phone = String(formData.get("phone") || "").trim();
    const city = String(formData.get("city") || "").trim();
    if (name.length < 2 || city.length < 2) throw new DomainError("Заполните имя и город");
    if (phone && phone.length < 6) throw new DomainError("Телефон указан неверно");
    await db.update(users).set({ name, phone, city }).where(eq(users.id, user.id));
    await db
      .update(customers)
      .set({ name, phone, city })
      .where(eq(customers.userId, user.id));
    redirect("/account?saved=1");
  });
}

export async function saveListingAction(formData: FormData) {
  const listingId = String(formData.get("listingId") || "") || null;
  const back = listingId ? `/account/listings/${listingId}` : "/account/listings/new";
  await runAction(back, async (user) => {
    const id = await saveSellerListing(user, listingId, formData);
    redirect(`/account/listings/${id}?saved=1`);
  });
}

export async function saveConfigurationAction(listingId: string, optionIds: string[]) {
  try {
    const { cart, created } = await upsertCartItem(listingId, optionIds);
    if (!created) return;
    const user = await getCurrentUser();
    await recordListingEvent({
      listingId,
      kind: "cart_add",
      userId: user?.id ?? null,
      guestToken: cart.guestToken,
    });
  } catch (error) {
    if (isNextNavigation(error)) throw error;
  }
}

export async function addToCartAction(formData: FormData) {
  const listingId = String(formData.get("listingId") || "");
  const slug = String(formData.get("slug") || "");
  const qty = Number(formData.get("qty") || 1);
  try {
    const { cart, created } = await upsertCartItem(listingId, formData.getAll("option").map(String), qty);
    if (created) {
      const user = await getCurrentUser();
      await recordListingEvent({
        listingId,
        kind: "cart_add",
        userId: user?.id ?? null,
        guestToken: cart.guestToken,
      });
    }
  } catch (error) {
    if (isNextNavigation(error)) throw error;
    const message = error instanceof DomainError ? error.message : "Не удалось оформить заказ";
    const configurator = `/product/${slug}/configurator`;
    const back = formData.get("next") === configurator ? configurator : `/product/${slug}`;
    redirect(`${back}?error=${encodeURIComponent(message)}`);
  }
  redirect("/checkout");
}

export async function updateCartAction(formData: FormData) {
  const listingId = String(formData.get("listingId") || "");
  const intent = String(formData.get("intent") || "set");
  try {
    const cart = await getOrCreateCart();
    if (intent === "remove") {
      await db
        .delete(cartItems)
        .where(and(eq(cartItems.cartId, cart.id), eq(cartItems.listingId, listingId)));
    } else {
      const qty = Number(formData.get("qty") || 1);
      await assertCartQty(listingId, qty);
      await db
        .update(cartItems)
        .set({ qty })
        .where(and(eq(cartItems.cartId, cart.id), eq(cartItems.listingId, listingId)));
    }
  } catch (error) {
    if (isNextNavigation(error)) throw error;
    const message = error instanceof DomainError ? error.message : "Не получилось выполнить действие";
    redirect(`/checkout?error=${encodeURIComponent(message)}`);
  }
  redirect("/checkout");
}

export async function checkoutAction(formData: FormData) {
  const user = await getCurrentUser();
  try {
    const payment = String(formData.get("paymentMethod") || "");
    const fulfillment = String(formData.get("fulfillment") || "");
    if (payment !== "invoice" && payment !== "cash" && payment !== "agreement") {
      throw new DomainError("Выберите способ оплаты");
    }
    if (fulfillment !== "pickup" && fulfillment !== "delivery_agreed") {
      throw new DomainError("Выберите получение");
    }
    const contactName = String(formData.get("contactName") || "").trim();
    const phone = String(formData.get("phone") || "").trim();
    const city = String(formData.get("city") || "").trim();
    if (contactName.length < 2 || phone.length < 6) throw new DomainError("Укажите имя и телефон");
    if (formData.get("consent") !== "yes") {
      throw new DomainError("Подтвердите согласие на обработку персональных данных");
    }
    const cart = await getOrCreateCart();
    const orderId = await placeOrder(user ? { id: user.id, email: user.email } : null, cart.guestToken, cart.id, {
      paymentMethod: payment,
      fulfillment,
      contactName,
      phone,
      city,
      comment: readTextArea(String(formData.get("comment") || ""), "Комментарий"),
    });
    redirect(user ? `/account/orders/${orderId}` : `/orders/${orderId}`);
  } catch (error) {
    if (isNextNavigation(error)) throw error;
    const message = error instanceof DomainError ? error.message : "Не получилось выполнить действие";
    redirect(`/checkout?error=${encodeURIComponent(message)}`);
  }
}

export async function cancelOrderAction(formData: FormData) {
  const orderId = String(formData.get("orderId") || "");
  const user = await getCurrentUser();
  const back = user ? `/account/orders/${orderId}` : `/orders/${orderId}`;
  try {
    if (user) await cancelOrder(user, orderId);
    else {
      const token = await readGuestToken();
      if (!token) throw new DomainError("Сессия не найдена");
      await cancelGuestOrder(token, orderId);
    }
    redirect(back);
  } catch (error) {
    if (isNextNavigation(error)) throw error;
    const message = error instanceof DomainError ? error.message : "Не получилось выполнить действие";
    redirect(`${back}?error=${encodeURIComponent(message)}`);
  }
}

export async function transitionLineAction(formData: FormData) {
  const orderId = String(formData.get("orderId") || "");
  const itemId = String(formData.get("itemId") || "");
  const next = String(formData.get("next") || "");
  const back = String(formData.get("back") || `/account/orders/${orderId}`);
  await runAction(back, async (user) => {
    if (!(orderStatusValues as readonly string[]).includes(next)) {
      throw new DomainError("Неизвестное действие");
    }
    await transitionLine(user, itemId, next as OrderStatus, String(formData.get("statusOn") || ""));
    redirect(back);
  });
}
