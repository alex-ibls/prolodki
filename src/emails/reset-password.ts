import { letterHtml, letterText } from "@/emails/layout";
import { site } from "@/lib/site";

export function resetPasswordLetter(input: { name: string; resetUrl: string }) {
  const name = input.name.trim() || "здравствуйте";
  const subject = `Новый пароль — ${site.name}`;
  const body = `Чтобы задать новый пароль на ${site.name}, откройте ссылку. Она действует один час.`;
  const note = `Если вы не запрашивали новый пароль на ${site.name}, это письмо можно не открывать.`;
  return {
    subject,
    text: letterText([`${name}, здравствуйте!`, "", body, "", input.resetUrl, "", note]),
    html: letterHtml({
      greeting: `${name}, здравствуйте!`,
      body,
      actionLabel: "Задать новый пароль",
      actionUrl: input.resetUrl,
      note,
    }),
  };
}
