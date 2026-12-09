import { approvedEmail } from "./approved-email";
// Platform e-mails (login codes, alerts) are sent through NovaMail itself, from the
// internal system account (dogfooding: the product proves itself on every login).
import type { Env } from "../env";
import { sendOne } from "../routes/emails";

export function layout(opts: { preheader: string; title: string; body: string; footer?: string; cta?: string; url?: string }) {
  const isPortuguese = /[ãõçáéíóúâêôà]|(?:código|aviso|conta|acesso|senha|assinante|comentário|episódio|domínio|venda|gorjeta)/i.test(`${opts.title} ${opts.preheader} ${opts.body}`);
  return approvedEmail({
    lang: isPortuguese ? "pt" : "en", subject: opts.title, preheader: opts.preheader,
    title: opts.title, paragraphs: [opts.body], url: opts.url ?? "https://novaemail.online/login",
    cta: opts.cta ?? (isPortuguese ? "Abrir NovaMail" : "Open NovaMail"),
    legal: opts.footer ?? "NovaMail · contato@novaemail.online",
  }).html;
}

export function loginCodeEmail(code: string) {
  const spaced = code.replace(/(\d{3})(\d{3})/, "$1 $2");
  return {
    subject: `${spaced} é o seu código do NovaMail`,
    text: `Seu código de acesso ao NovaMail: ${spaced}\nEle vale por 10 minutos.\n\nSe não foi você, ignore este e-mail.`,
    html: layout({
      preheader: `Código ${spaced} — vale por 10 minutos`,
      title: "Seu código do NovaMail",
      body: `<p style="margin:0 0 16px">Use este código para entrar:</p>
<p style="margin:0 0 16px;font-size:32px;font-weight:700;letter-spacing:0.12em;font-family:ui-monospace,SFMono-Regular,Menlo,monospace">${spaced}</p>
<p style="margin:0;color:#52525b">Ele vale por 10 minutos e só pode ser usado uma vez.</p>`,
    }),
  };
}

export async function sendSystemEmail(env: Env, to: string, msg: { subject: string; html: string; text: string }, category = "system") {
  // Platform mail goes through NovaMail itself (dogfooding). The Resend bridge stays as an
  // automatic fallback so a login code is never lost if our own sending path has a problem.
  const viaNovaMail = async () => {
    if (!env.SYSTEM_ACCOUNT_ID || !env.SYSTEM_FROM) throw new Error("SYSTEM_ACCOUNT_ID / SYSTEM_FROM not configured");
    return sendOne(
      env,
      { accountId: env.SYSTEM_ACCOUNT_ID, apiKeyId: "system", permission: "full", domainId: null },
      { from: env.SYSTEM_FROM, to: [to], ...(env.SYSTEM_REPLY_TO ? { reply_to: [env.SYSTEM_REPLY_TO] } : {}), subject: msg.subject, html: msg.html, text: msg.text, tags: [{ name: "category", value: category }] },
      null,
    );
  };
  const viaResend = async () => {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${env.SYSTEM_RESEND_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({ from: env.SYSTEM_RESEND_FROM, to: [to], ...(env.SYSTEM_REPLY_TO ? { reply_to: env.SYSTEM_REPLY_TO } : {}), subject: msg.subject, html: msg.html, text: msg.text, tags: [{ name: "category", value: category }] }),
    });
    if (!r.ok) throw new Error(`system mail bridge failed: ${r.status}`);
    return { id: ((await r.json()) as { id: string }).id };
  };
  const bridge = !!(env.SYSTEM_RESEND_KEY && env.SYSTEM_RESEND_FROM);
  if (!env.SENDING_NODE) {
    if (bridge) return viaResend();
    return viaNovaMail();
  }
  try {
    return await viaNovaMail();
  } catch (e) {
    if (!bridge) throw e;
    console.log(JSON.stringify({ level: "warn", system_mail: "fallback_resend", error: String(e).slice(0, 200) }));
    return viaResend();
  }
}
