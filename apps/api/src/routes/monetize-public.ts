// Public side of paid newsletters: the webhook that each creator's own Stripe account calls, and the
// paid-reader login link (the website itself renders /upgrade, /subscribe, /account… in newsletter-site.ts).
import { Hono } from "hono";
import type { AppEnv, Env } from "../env";
import { activeSubFor, applySubscription, creatorCall, creatorWebhookSecret, readerToken, saveAccountState, type PayoutAccountRow } from "../lib/monetize";
import { layout, sendSystemEmail } from "../lib/system-mail";
import { verifyStripeSignature } from "./billing";
import { sendOne } from "./emails";
import { hit, loadForm } from "./forms";
import { siteUrl, type PublicationRow } from "./publications";

/** POST /hooks/stripe-creator/:account — one endpoint per NovaMail account, signed with its own secret. */
export const stripeCreatorHooks = new Hono<AppEnv>();

stripeCreatorHooks.post("/:acc{acc_[A-Za-z0-9_-]+}", async (c) => {
  const accountId = c.req.param("acc");
  const raw = await c.req.text();
  const pa = await c.env.DB.prepare("SELECT * FROM payout_accounts WHERE account_id = ? AND secret_key IS NOT NULL").bind(accountId).first<PayoutAccountRow>();
  const secret = pa ? await creatorWebhookSecret(c.env, pa) : null;
  if (!pa || !secret || !(await verifyStripeSignature(raw, c.req.header("stripe-signature") ?? "", secret))) return c.json({ error: "bad signature" }, 400);
  const evt = JSON.parse(raw) as { id: string; type: string; data: { object: any } };
  // Stripe retries; each event runs once per NovaMail account (several accounts may share one Stripe account).
  const key = `${accountId}:${evt.id}`;
  const fresh = await c.env.DB.prepare("INSERT OR IGNORE INTO stripe_events (id, created_at) VALUES (?, ?)").bind(key, Date.now()).run();
  if (!fresh.meta.changes) return c.json({ received: true, duplicate: true });
  try {
    await handleCreatorEvent(c.env, pa, evt);
  } catch (e) {
    // Let Stripe retry later.
    await c.env.DB.prepare("DELETE FROM stripe_events WHERE id = ?").bind(key).run();
    console.log(JSON.stringify({ level: "error", stripe_creator: evt.type, account: accountId, error: String(e).slice(0, 300) }));
    return c.json({ error: "retry" }, 500);
  }
  return c.json({ received: true });
});

export async function handleCreatorEvent(env: Env, pa: PayoutAccountRow, evt: { type: string; data: { object: any } }) {
  const o = evt.data.object;
  switch (evt.type) {
    case "account.updated":
      if (o?.id) await saveAccountState(env, pa.account_id, o);
      return;
    case "checkout.session.completed": {
      if (o.mode !== "subscription" || !o.subscription || !o.metadata?.nm_pub) return;
      const sub = await creatorCall(env, pa, "GET", `/v1/subscriptions/${o.subscription}`);
      await applySubscription(env, pa, sub, o.customer_details?.email ?? o.customer_email ?? null);
      return;
    }
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
      await applySubscription(env, pa, o);
      return;
  }
}

// ---------------------------------------------------------------- paid reader login (magic link)

export const publicMonetize = new Hono<AppEnv>();

type Pub = PublicationRow;
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);

const T = {
  en: { subject: (n: string) => `Your sign-in link for ${n}`, lead: (n: string) => `Click to read the paid posts of <strong>${n}</strong> on this device. The link works for 30 minutes.`, button: "Sign in", noSubSubject: (n: string) => `${n}: no paid subscription for this e-mail`, noSub: (n: string) => `We couldn't find a paid subscription to <strong>${n}</strong> for this e-mail. If you paid with another address, use that one. To subscribe:`, see: "See the plans", sent: "Check your e-mail", sentText: "If this e-mail has a subscription, the sign-in link is on its way. It works for 30 minutes.", back: "Back to the newsletter", wait: "Too many attempts. Please try again in a minute." },
  "pt-BR": { subject: (n: string) => `Seu link de acesso a ${n}`, lead: (n: string) => `Clique para ler os posts pagos de <strong>${n}</strong> neste aparelho. O link vale por 30 minutos.`, button: "Entrar", noSubSubject: (n: string) => `${n}: nenhuma assinatura paga neste e-mail`, noSub: (n: string) => `Não encontramos uma assinatura paga de <strong>${n}</strong> com este e-mail. Se você pagou com outro endereço, use aquele. Para assinar:`, see: "Ver os planos", sent: "Confira seu e-mail", sentText: "Se este e-mail tiver uma assinatura, o link de acesso já está a caminho. Ele vale por 30 minutos.", back: "Voltar para a newsletter", wait: "Muitas tentativas. Tente de novo em um minuto." },
  es: { subject: (n: string) => `Tu enlace de acceso a ${n}`, lead: (n: string) => `Haz clic para leer los posts de pago de <strong>${n}</strong> en este dispositivo. El enlace vale 30 minutos.`, button: "Entrar", noSubSubject: (n: string) => `${n}: no hay suscripción de pago con este correo`, noSub: (n: string) => `No encontramos una suscripción de pago a <strong>${n}</strong> con este correo. Si pagaste con otra dirección, usa esa. Para suscribirte:`, see: "Ver los planes", sent: "Revisa tu correo", sentText: "Si este correo tiene una suscripción, el enlace de acceso ya va en camino. Vale 30 minutos.", back: "Volver al boletín", wait: "Demasiados intentos. Inténtalo de nuevo en un minuto." },
} as const;
const tOf = (p: Pub) => T[(p.language in T ? p.language : "en") as keyof typeof T];

/** Sends as the newsletter (its verified sender) when it has one; otherwise from NovaMail. */
export async function sendAsPublication(env: Env, pub: Pub, to: string, msg: { subject: string; html: string; text: string }, category: string) {
  const f = pub.form_id ? await loadForm(env, pub.form_id) : null;
  if (f?.cfg.from) {
    try {
      await sendOne(env, { accountId: pub.account_id, apiKeyId: `site:${pub.id}`, permission: "full", domainId: null }, { from: f.cfg.from, to: [to], subject: msg.subject, html: msg.html, text: msg.text, tags: [{ name: "category", value: category }] }, null);
      return;
    } catch (e) {
      console.log(JSON.stringify({ level: "warn", pub_mail: String(e).slice(0, 200), pub: pub.id }));
    }
  }
  await sendSystemEmail(env, to, msg, category);
}

function page(env: Env, pub: Pub, title: string, text: string) {
  const root = siteUrl(env, pub);
  return new Response(
    `<!doctype html><html lang="${esc(pub.language)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)}</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;font:17px/1.6 system-ui,sans-serif;background:#fafafa;color:#18181b;padding:16px;text-align:center}main{max-width:440px}a{display:inline-block;margin-top:14px;background:${esc(pub.accent)};color:#fff;border-radius:10px;padding:10px 16px;text-decoration:none;font-weight:600}@media(prefers-color-scheme:dark){body{background:#09090b;color:#f4f4f5}}</style></head><body><main><h1>${esc(title)}</h1><p>${esc(text)}</p><a href="${esc(root)}/">${esc(tOf(pub).back)}</a></main></body></html>`,
    { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'", "referrer-policy": "no-referrer" } },
  );
}

publicMonetize.post("/reader/login/:pub{pub_[A-Za-z0-9_-]+}", async (c) => {
  const pub = await c.env.DB.prepare("SELECT * FROM publications WHERE id = ? AND status = 'active'").bind(c.req.param("pub")).first<Pub>();
  if (!pub) return c.text("Not found", 404);
  const t = tOf(pub);
  const ip = c.req.header("cf-connecting-ip") ?? "0.0.0.0";
  if (!(await hit(c.env, `reader-login:${ip}`, 5))) return page(c.env, pub, t.sent, t.wait);
  const fd = await c.req.raw.formData().catch(() => new FormData());
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const next = String(fd.get("next") ?? "");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return page(c.env, pub, t.sent, t.sentText);
  // One e-mail per address per 10 minutes, whatever the IP (nobody can flood an inbox).
  if (!(await hit(c.env, `reader-login-mail:${pub.id}:${email}`, 3, 600_000))) return page(c.env, pub, t.sent, t.sentText);
  const root = siteUrl(c.env, pub);
  const name = esc(pub.name);
  const button = (href: string, label: string) => `<p style="margin:18px 0 0"><a href="${esc(href)}" style="display:inline-block;background:${esc(pub.accent)};color:#ffffff;text-decoration:none;border-radius:10px;padding:11px 18px;font-weight:600">${esc(label)}</a></p>`;
  const sub = await activeSubFor(c.env, pub.id, email);
  if (sub) {
    const token = await readerToken(c.env, { p: pub.id, e: email, k: "login" }, 30 * 60_000);
    const safeNext = /^\/[A-Za-z0-9/_-]{0,200}$/.test(next) ? next : "";
    const link = `${root}/auth?t=${token}${safeNext ? `&next=${encodeURIComponent(safeNext)}` : ""}`;
    await sendAsPublication(c.env, pub, email, { subject: t.subject(pub.name), text: `${t.lead(pub.name).replace(/<[^>]+>/g, "")}\n${link}`, html: layout({ preheader: t.subject(pub.name), title: t.subject(pub.name), body: `<p style="margin:0">${t.lead(name)}</p>${button(link, t.button)}`, footer: "" }) }, "reader-login");
  } else {
    const link = `${root}/upgrade`;
    await sendAsPublication(c.env, pub, email, { subject: t.noSubSubject(pub.name), text: `${t.noSub(pub.name).replace(/<[^>]+>/g, "")}\n${link}`, html: layout({ preheader: t.noSubSubject(pub.name), title: t.noSubSubject(pub.name), body: `<p style="margin:0">${t.noSub(name)}</p>${button(link, t.see)}`, footer: "" }) }, "reader-login");
  }
  // Same answer either way: the page never reveals who subscribes.
  return page(c.env, pub, t.sent, t.sentText);
});
