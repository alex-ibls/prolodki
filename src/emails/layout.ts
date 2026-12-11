import { site } from "@/lib/site";

const deep = "#323746";
const moss = "#2e69ff";
const navy = "#3c96d8";
const paper = "#ebf1f5";
const ink = "#464646";
const line = "#d5dee6";
const muted = "#7b8794";

export function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function letterText(lines: string[]) {
  return [...lines, "", "КАТЕР ЦЕНТР.РФ", site.tagline, site.phone, site.email, site.address].join("\n");
}

export function letterHtml(input: { greeting: string; body: string; actionLabel: string; actionUrl: string; note: string }) {
  const greeting = escapeHtml(input.greeting);
  const body = escapeHtml(input.body);
  const actionLabel = escapeHtml(input.actionLabel);
  const actionUrl = escapeHtml(input.actionUrl);
  const note = escapeHtml(input.note);
  const home = escapeHtml(site.url);
  const phone = escapeHtml(site.phone);
  const phoneHref = escapeHtml(site.phoneHref);
  const email = escapeHtml(site.email);
  const address = escapeHtml(site.address);
  const tagline = escapeHtml(site.tagline);

  return `<!doctype html>
<html lang="ru">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
  </head>
  <body style="margin:0;background:${paper};color:${ink};font-family:Inter,Arial,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${paper};padding:32px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid ${line};border-radius:6px;">
            <tr>
              <td style="padding:20px 28px;border-bottom:1px solid ${line};">
                <a href="${home}" style="font-size:18px;font-weight:800;letter-spacing:-0.02em;color:${deep};text-decoration:none;">КАТЕР ЦЕНТР<span style="color:${moss};">.РФ</span></a>
              </td>
            </tr>
            <tr>
              <td style="padding:28px;">
                <p style="margin:0 0 12px;font-size:18px;font-weight:600;color:${deep};">${greeting}</p>
                <p style="margin:0 0 20px;font-size:15px;line-height:1.5;color:${ink};">${body}</p>
                <table role="presentation" cellpadding="0" cellspacing="0">
                  <tr>
                    <td bgcolor="${moss}" style="border-radius:6px;">
                      <a href="${actionUrl}" style="display:inline-block;padding:12px 20px;font-size:14px;font-weight:600;color:#ffffff;text-decoration:none;">${actionLabel}</a>
                    </td>
                  </tr>
                </table>
                <p style="margin:20px 0 0;font-size:13px;line-height:1.5;color:${muted};">
                  Если кнопка не открывается, скопируйте ссылку:<br />
                  <a href="${actionUrl}" style="color:${navy};">${actionUrl}</a>
                </p>
              </td>
            </tr>
          </table>
          <p style="max-width:560px;margin:16px 0 0;font-size:12px;line-height:1.5;color:${muted};">
            ${note}<br />
            ${tagline}<br />
            <a href="tel:${phoneHref}" style="color:${deep};text-decoration:none;">${phone}</a>
            · <a href="mailto:${email}" style="color:${deep};text-decoration:none;">${email}</a>
            · ${address}
          </p>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}
