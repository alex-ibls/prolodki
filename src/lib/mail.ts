import nodemailer, { type Transporter } from "nodemailer";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { outboundEmails } from "@/db/schema";
import { callbackLetter } from "@/emails/callback";
import { confirmEmailLetter } from "@/emails/confirm-email";
import { resetPasswordLetter } from "@/emails/reset-password";
import { site } from "@/lib/site";

const mailOrigin = site.url;

type SmtpConfig = {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
};

function readSmtp(): SmtpConfig | null {
  const host = process.env.SMTP_HOST?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASSWORD?.trim() || process.env.SMTP_PASS?.trim();
  const from = process.env.SMTP_FROM?.trim() || process.env.MAIL_FROM?.trim();
  if (!host || !user || !pass || !from) return null;
  const port = Number(process.env.SMTP_PORT || 587);
  const secure = process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : port === 465;
  return { host, port: Number.isFinite(port) ? port : 587, secure, user, pass, from };
}

let transport: Transporter | null = null;
let transportKey = "";

function smtpTransport(config: SmtpConfig) {
  const key = `${config.host}:${config.port}:${config.user}:${config.secure}`;
  if (!transport || transportKey !== key) {
    transport = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: { user: config.user, pass: config.pass },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
    });
    transportKey = key;
  }
  return transport;
}

async function deliver(input: { userId: string | null; kind: string; to: string; subject: string; text: string; html: string }) {
  const [row] = await db
    .insert(outboundEmails)
    .values({
      userId: input.userId,
      kind: input.kind,
      toAddress: input.to,
      subject: input.subject,
      bodyText: input.text,
      bodyHtml: input.html,
    })
    .returning({ id: outboundEmails.id });

  const smtp = readSmtp();
  if (!smtp) {
    const error = "Почтовый сервер не настроен";
    await db.update(outboundEmails).set({ sendError: error }).where(eq(outboundEmails.id, row.id));
    return { sent: false, error };
  }

  try {
    await smtpTransport(smtp).sendMail({
      from: smtp.from,
      to: input.to,
      subject: input.subject,
      text: input.text,
      html: input.html,
    });
    await db.update(outboundEmails).set({ sentAt: new Date(), sendError: "" }).where(eq(outboundEmails.id, row.id));
    return { sent: true, error: "" };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Не удалось отправить письмо";
    await db
      .update(outboundEmails)
      .set({ sendError: message.slice(0, 500) })
      .where(eq(outboundEmails.id, row.id));
    return { sent: false, error: "Не удалось отправить письмо" };
  }
}

export async function sendConfirmEmail(user: { id: string; email: string; name: string; emailVerifyToken: string }) {
  const letter = confirmEmailLetter({
    name: user.name,
    confirmUrl: `${mailOrigin}/verify-email?token=${user.emailVerifyToken}`,
  });
  return deliver({
    userId: user.id,
    kind: "confirm_email",
    to: user.email,
    subject: letter.subject,
    text: letter.text,
    html: letter.html,
  });
}

export async function sendCallbackEmail(input: { name: string; phone: string; comment: string }) {
  const letter = callbackLetter(input);
  return deliver({
    userId: null,
    kind: "callback",
    to: site.email,
    subject: letter.subject,
    text: letter.text,
    html: letter.html,
  });
}

export async function sendPasswordResetEmail(user: { id: string; email: string; name: string; token: string }) {
  const letter = resetPasswordLetter({
    name: user.name,
    resetUrl: `${mailOrigin}/reset-password?token=${encodeURIComponent(user.token)}`,
  });
  return deliver({
    userId: user.id,
    kind: "password_reset",
    to: user.email,
    subject: letter.subject,
    text: letter.text,
    html: letter.html,
  });
}
