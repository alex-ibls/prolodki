import { letterHtml, letterText } from "@/emails/layout";
import { site } from "@/lib/site";

export function confirmEmailLetter(input: { name: string; confirmUrl: string }) {
  const name = input.name.trim() || "здравствуйте";
  const subject = `Подтвердите email — ${site.name}`;
  const body = `Подтвердите email на ${site.name}. В кабинет можно входить и без этого.`;
  const note = `Если вы не регистрировались на ${site.name}, это письмо можно не открывать.`;
  return {
    subject,
    text: letterText([`${name}, здравствуйте!`, "", body, "", input.confirmUrl, "", note]),
    html: letterHtml({
      greeting: `${name}, здравствуйте!`,
      body,
      actionLabel: "Подтвердить email",
      actionUrl: input.confirmUrl,
      note,
    }),
  };
}
