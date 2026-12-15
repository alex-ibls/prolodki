import { escapeHtml, letterText } from "@/emails/layout";
import { site } from "@/lib/site";

export function callbackLetter(input: { name: string; phone: string; comment: string }) {
  const subject = `Заказ звонка — ${input.name}`;
  const lines = [`Имя: ${input.name}`, `Телефон: ${input.phone}`, input.comment ? `Комментарий: ${input.comment}` : "Комментарий: нет"];
  const phoneHref = `tel:+${input.phone.replace(/\D/g, "")}`;
  const name = escapeHtml(input.name);
  const phone = escapeHtml(input.phone);
  const comment = escapeHtml(input.comment || "нет");
  const href = escapeHtml(phoneHref);
  const html = `<!doctype html>
<html lang="ru">
  <body style="margin:0;background:#f4f7fb;color:#1f2937;font-family:Inter,Arial,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f7fb;padding:32px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e5eaf2;border-radius:6px;">
            <tr>
              <td style="padding:20px 28px;border-bottom:1px solid #e5eaf2;font-size:18px;font-weight:800;color:#111827;">КАТЕР ЦЕНТР<span style="color:#2f6bff;">.РФ</span></td>
            </tr>
            <tr>
              <td style="padding:28px;font-size:15px;line-height:1.5;">
                <p style="margin:0 0 16px;font-size:18px;font-weight:600;color:#111827;">Заказ звонка</p>
                <p style="margin:0 0 8px;"><strong>Имя:</strong> ${name}</p>
                <p style="margin:0 0 8px;"><strong>Телефон:</strong> <a href="${href}" style="color:#2f6bff;">${phone}</a></p>
                <p style="margin:0;"><strong>Комментарий:</strong> ${comment}</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
  return { subject, text: letterText(lines), html };
}
