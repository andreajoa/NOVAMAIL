// Public side of paid newsletters: the webhook that each creator's own Stripe account calls, and the
// paid-reader login link (the website itself renders /upgrade, /subscribe, /account… in newsletter-site.ts).
import { Hono } from "hono";
import type { AppEnv, Env } from "../env";
import { activeSubFor, applySubscription, creatorCall, creatorWebhookSecret, money, payoutAccount, readerToken, saveAccountState, type PayoutAccountRow } from "../lib/monetize";
import { layout, sendSystemEmail } from "../lib/system-mail";
import { verifyStripeSignature } from "./billing";
import { sendOne } from "./emails";
import { hit, htmlResponse, loadForm, pageShell, startSubscription } from "./forms";
import { randomToken } from "../lib/crypto";
import { siteUrl, type PublicationRow } from "./publications";
import { applyAdRefund, bookingReport, CHECKOUT_TTL_MS, dateTaken, kitStrings, pct, readClick, readReportToken, recordAdPayment, slotPrice, sponsorSettings, validateAd, type BookingRow } from "../lib/ads";
import { prefixedId } from "../lib/crypto";
import { activateBoost, applyBoostRefund, getBoost, readBoostLink } from "../lib/boosts";
import { applyRefund, MAX_DOWNLOADS, readDownloadToken, recordPayment, type PaymentRow, type ProductRow } from "../lib/shop";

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
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      // Products and tips (one-time payments; Pix/boleto confirm later with async_payment_succeeded).
      if (o.mode === "payment") {
        if (o.metadata?.nm_kind === "ad") await recordAdPayment(env, pa, o);
        else if (o.metadata?.nm_kind === "boost") await activateBoost(env, pa, o);
        else await recordPayment(env, pa, o);
        return;
      }
      if (evt.type !== "checkout.session.completed" || o.mode !== "subscription" || !o.subscription || !o.metadata?.nm_pub) return;
      const sub = await creatorCall(env, pa, "GET", `/v1/subscriptions/${o.subscription}`);
      await applySubscription(env, pa, sub, o.customer_details?.email ?? o.customer_email ?? null);
      return;
    }
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
      await applySubscription(env, pa, o);
      return;
    case "charge.refunded":
      await applyRefund(env, pa, o);
      await applyAdRefund(env, pa, o);
      await applyBoostRefund(env, pa, o);
      return;
  }
}

// ---------------------------------------------------------------- paid reader login (magic link)

export const publicMonetize = new Hono<AppEnv>();

type Pub = PublicationRow;
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);

const T = {
  en: { subject: (n: string) => `Your sign-in link for ${n}`, lead: (n: string) => `Click to read the paid posts of <strong>${n}</strong> on this device. The link works for 30 minutes.`, leadMember: (n: string) => `Click to sign in to <strong>${n}</strong> on this device and join the conversation. The link works for 30 minutes.`, button: "Sign in", noSubSubject: (n: string) => `${n}: no paid subscription for this e-mail`, noSub: (n: string) => `We couldn't find a paid subscription to <strong>${n}</strong> for this e-mail. If you paid with another address, use that one. To subscribe:`, see: "See the plans", sent: "Check your e-mail", sentText: "If this e-mail has a subscription, the sign-in link is on its way. It works for 30 minutes.", back: "Back to the newsletter", wait: "Too many attempts. Please try again in a minute." },
  "pt-BR": { subject: (n: string) => `Seu link de acesso a ${n}`, lead: (n: string) => `Clique para ler os posts pagos de <strong>${n}</strong> neste aparelho. O link vale por 30 minutos.`, leadMember: (n: string) => `Clique para entrar em <strong>${n}</strong> neste aparelho e participar da conversa. O link vale por 30 minutos.`, button: "Entrar", noSubSubject: (n: string) => `${n}: nenhuma assinatura paga neste e-mail`, noSub: (n: string) => `Não encontramos uma assinatura paga de <strong>${n}</strong> com este e-mail. Se você pagou com outro endereço, use aquele. Para assinar:`, see: "Ver os planos", sent: "Confira seu e-mail", sentText: "Se este e-mail tiver uma assinatura, o link de acesso já está a caminho. Ele vale por 30 minutos.", back: "Voltar para a newsletter", wait: "Muitas tentativas. Tente de novo em um minuto." },
  es: { subject: (n: string) => `Tu enlace de acceso a ${n}`, lead: (n: string) => `Haz clic para leer los posts de pago de <strong>${n}</strong> en este dispositivo. El enlace vale 30 minutos.`, leadMember: (n: string) => `Haz clic para entrar en <strong>${n}</strong> en este dispositivo y participar en la conversación. El enlace vale 30 minutos.`, button: "Entrar", noSubSubject: (n: string) => `${n}: no hay suscripción de pago con este correo`, noSub: (n: string) => `No encontramos una suscripción de pago a <strong>${n}</strong> con este correo. Si pagaste con otra dirección, usa esa. Para suscribirte:`, see: "Ver los planes", sent: "Revisa tu correo", sentText: "Si este correo tiene una suscripción, el enlace de acceso ya va en camino. Vale 30 minutos.", back: "Volver al boletín", wait: "Demasiados intentos. Inténtalo de nuevo en un minuto." },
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

function page(env: Env, pub: Pub, title: string, text: string, back?: [string, string]) {
  const root = siteUrl(env, pub);
  return new Response(
    `<!doctype html><html lang="${esc(pub.language)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)}</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;font:17px/1.6 system-ui,sans-serif;background:#fafafa;color:#18181b;padding:16px;text-align:center}main{max-width:440px}a{display:inline-block;margin-top:14px;background:${esc(pub.accent)};color:#fff;border-radius:10px;padding:10px 16px;text-decoration:none;font-weight:600}@media(prefers-color-scheme:dark){body{background:#09090b;color:#f4f4f5}}</style></head><body><main><h1>${esc(title)}</h1><p>${esc(text)}</p><a href="${esc(back ? back[0] : `${root}/`)}">${esc(back ? back[1] : tOf(pub).back)}</a></main></body></html>`,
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
  // With the community on, any current subscriber can sign in (to comment), not only paid ones.
  const { communityFor, isSubscriber } = await import("../lib/community");
  const member = !sub && !!(await communityFor(c.env, pub.id))?.enabled && (await isSubscriber(c.env, pub, email));
  if (sub || member) {
    const token = await readerToken(c.env, { p: pub.id, e: email, k: "login" }, 30 * 60_000);
    const safeNext = /^\/[A-Za-z0-9/_-]{0,200}$/.test(next) ? next : "";
    const link = `${root}/auth?t=${token}${safeNext ? `&next=${encodeURIComponent(safeNext)}` : ""}`;
    const lead = sub ? t.lead : t.leadMember;
    await sendAsPublication(c.env, pub, email, { subject: t.subject(pub.name), text: `${lead(pub.name).replace(/<[^>]+>/g, "")}\n${link}`, html: layout({ preheader: t.subject(pub.name), title: t.subject(pub.name), body: `<p style="margin:0">${lead(name)}</p>${button(link, t.button)}`, footer: "" }) }, "reader-login");
  } else {
    const link = `${root}/upgrade`;
    await sendAsPublication(c.env, pub, email, { subject: t.noSubSubject(pub.name), text: `${t.noSub(pub.name).replace(/<[^>]+>/g, "")}\n${link}`, html: layout({ preheader: t.noSubSubject(pub.name), title: t.noSubSubject(pub.name), body: `<p style="margin:0">${t.noSub(name)}</p>${button(link, t.see)}`, footer: "" }) }, "reader-login");
  }
  // Same answer either way: the page never reveals who subscribes.
  return page(c.env, pub, t.sent, t.sentText);
});

// ---------------------------------------------------------------- digital product downloads

const DL = {
  en: { gone: "Download unavailable", refunded: "This purchase was refunded, so the download is no longer available.", limit: (n: number) => `This purchase reached its limit of ${n} downloads. Reply to the purchase e-mail to ask for help.`, missing: "This product's file isn't available right now. Reply to the purchase e-mail to ask for help." },
  "pt-BR": { gone: "Download indisponível", refunded: "Esta compra foi reembolsada, então o download não está mais disponível.", limit: (n: number) => `Esta compra chegou ao limite de ${n} downloads. Responda ao e-mail da compra para pedir ajuda.`, missing: "O arquivo deste produto não está disponível agora. Responda ao e-mail da compra para pedir ajuda." },
  es: { gone: "Descarga no disponible", refunded: "Esta compra fue reembolsada, así que la descarga ya no está disponible.", limit: (n: number) => `Esta compra llegó a su límite de ${n} descargas. Responde al correo de la compra para pedir ayuda.`, missing: "El archivo de este producto no está disponible ahora. Responde al correo de la compra para pedir ayuda." },
} as const;
const PREVIEW_UA = /bot|crawl|spider|preview|facebookexternalhit|slackbot|whatsapp|telegram|discord|skype|embedly|monitor|scanner|safelinks|proofpoint|mimecast|barracuda|headless/i;

publicMonetize.get("/download/:token{[A-Za-z0-9_-]{4,120}\\.[A-Za-z0-9_-]{10,40}}", async (c) => {
  const id = await readDownloadToken(c.env, c.req.param("token"));
  const pay = id ? await c.env.DB.prepare("SELECT * FROM one_time_payments WHERE id = ? AND kind = 'product'").bind(id).first<PaymentRow>() : null;
  if (!pay) return c.text("Not found", 404);
  const pub = await c.env.DB.prepare("SELECT * FROM publications WHERE id = ?").bind(pay.publication_id).first<Pub>();
  const prod = await c.env.DB.prepare("SELECT * FROM digital_products WHERE id = ?").bind(pay.product_id ?? "").first<ProductRow>();
  if (!pub || !prod) return c.text("Not found", 404);
  const d = DL[(pub.language in DL ? pub.language : "en") as keyof typeof DL];
  if (pay.status !== "paid") return page(c.env, pub, d.gone, d.refunded);
  // Mail scanners and link previews open links too: they don't use up the buyer's downloads.
  const counts = c.req.method === "GET" && !PREVIEW_UA.test(c.req.header("user-agent") ?? "");
  if (counts) {
    const r = await c.env.DB.prepare("UPDATE one_time_payments SET downloads = downloads + 1, updated_at = ? WHERE id = ? AND downloads < ?").bind(Date.now(), pay.id, MAX_DOWNLOADS).run();
    if (!r.meta.changes) return page(c.env, pub, d.gone, d.limit(MAX_DOWNLOADS));
  } else if (pay.downloads >= MAX_DOWNLOADS) return page(c.env, pub, d.gone, d.limit(MAX_DOWNLOADS));
  const nocache = { "cache-control": "private, no-store", "referrer-policy": "no-referrer", "x-robots-tag": "noindex" };
  if (prod.delivery === "link") {
    if (!/^https:\/\//.test(prod.link_url ?? "")) return page(c.env, pub, d.gone, d.missing);
    return new Response(null, { status: 302, headers: { location: prod.link_url!, ...nocache } });
  }
  const obj = prod.file_key && c.env.MEDIA ? await c.env.MEDIA.get(prod.file_key, "arrayBuffer") : null;
  if (!obj) return page(c.env, pub, d.gone, d.missing);
  const fname = (prod.file_name || "download").replace(/[\r\n"\\]/g, "_");
  const ascii = fname.replace(/[^\x20-\x7e]/g, "_");
  return new Response(c.req.method === "HEAD" ? null : obj, {
    headers: {
      "content-type": prod.file_type || "application/octet-stream",
      "content-length": String(obj.byteLength),
      "content-disposition": `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(fname)}`,
      "x-content-type-options": "nosniff",
      "content-security-policy": "default-src 'none'; sandbox",
      ...nocache,
    },
  });
});

// ---------------------------------------------------------------- sponsorships (phase 5a)

/** POST /g/sponsor/:pub — the media kit form: holds the date and sends the advertiser to the creator's own Stripe Checkout. */
publicMonetize.post("/sponsor/:pub{pub_[A-Za-z0-9_-]+}", async (c) => {
  const env = c.env;
  const pub = await env.DB.prepare("SELECT * FROM publications WHERE id = ? AND status = 'active'").bind(c.req.param("pub")).first<Pub>();
  if (!pub) return c.text("Not found", 404);
  const k = kitStrings(pub.language);
  const root = siteUrl(env, pub);
  const back: [string, string] = [`${root}/sponsor`, k.back];
  const s = await sponsorSettings(env, pub.id);
  const pa = await payoutAccount(env, pub.account_id);
  if (!s?.enabled || !pa?.charges_enabled || !pa.webhook_id) return page(env, pub, k.title(pub.name), k.unavailable, back);
  const ip = c.req.header("cf-connecting-ip") ?? "0.0.0.0";
  if (PREVIEW_UA.test(c.req.header("user-agent") ?? "") || !(await hit(env, `sponsor-ip:${ip}`, 5))) return page(env, pub, k.badTitle, k.bad.wait!, back);
  const fd = await c.req.raw.formData().catch(() => new FormData());
  if (String(fd.get("website") ?? "")) return page(env, pub, k.thanks, k.thanksText, back); // honeypot
  const raw: Record<string, unknown> = {};
  for (const [key, v] of fd.entries()) if (typeof v === "string") raw[key] = v.slice(0, 2000);
  const v = validateAd(raw, s);
  if (!v.ok) return page(env, pub, k.badTitle, k.bad[v.field] ?? k.badTitle, back);
  const ad = v.ad;
  if (await dateTaken(env, pub.id, ad.slot, ad.run_date)) return page(env, pub, k.badTitle, k.bad.taken!, back);
  const price = slotPrice(s, ad.slot)!;
  const id = prefixedId("ad");
  const now = Date.now();
  await env.DB.prepare(
    "INSERT INTO ad_bookings (id, account_id, publication_id, slot, run_date, price_cents, currency, advertiser_name, advertiser_email, headline, body, cta, link_url, image_url, status, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?, 'pending_payment', ?, ?)",
  ).bind(id, pub.account_id, pub.id, ad.slot, ad.run_date, price, s.currency, ad.advertiser_name, ad.advertiser_email, ad.headline, ad.body, ad.cta, ad.link_url, ad.image_url, now, now).run();
  // Two people may submit the same date at once: the earliest booking keeps it.
  const first = await env.DB.prepare("SELECT id FROM ad_bookings WHERE publication_id = ? AND slot = ? AND run_date = ? AND (status IN ('pending_review', 'approved') OR (status = 'pending_payment' AND created_at > ?)) ORDER BY created_at, id LIMIT 1").bind(pub.id, ad.slot, ad.run_date, now - 2 * 3_600_000).first<{ id: string }>();
  if (first?.id !== id) {
    await env.DB.prepare("DELETE FROM ad_bookings WHERE id = ?").bind(id).run();
    return page(env, pub, k.badTitle, k.bad.taken!, back);
  }
  const locale = pub.language === "pt-BR" ? "pt-BR" : pub.language === "es" ? "es" : "en";
  try {
    const session = await creatorCall<{ id: string; url: string }>(env, pa, "POST", "/v1/checkout/sessions", {
      idempotency: `nm-ad-checkout-${id}`,
      body: {
        mode: "payment",
        "payment_method_types[0]": "card",
        expires_at: Math.floor((now + CHECKOUT_TTL_MS) / 1000),
        customer_email: ad.advertiser_email,
        locale,
        success_url: `${root}/sponsor/thanks?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${root}/sponsor`,
        "line_items[0][quantity]": 1,
        "line_items[0][price_data][currency]": s.currency,
        "line_items[0][price_data][unit_amount]": price,
        "line_items[0][price_data][product_data][name]": `${ad.slot === "top" ? k.top : k.bottom} · ${pub.name} · ${ad.run_date}`.slice(0, 250),
        "metadata[nm_pub]": pub.id,
        "metadata[nm_kind]": "ad",
        "metadata[nm_booking]": id,
        "payment_intent_data[metadata][nm_pub]": pub.id,
        "payment_intent_data[metadata][nm_booking]": id,
      },
    });
    await env.DB.prepare("UPDATE ad_bookings SET stripe_session = ? WHERE id = ?").bind(session.id, id).run();
    return new Response(null, { status: 303, headers: { location: session.url, "cache-control": "no-store" } });
  } catch (e) {
    await env.DB.prepare("DELETE FROM ad_bookings WHERE id = ? AND status = 'pending_payment'").bind(id).run();
    console.log(JSON.stringify({ level: "warn", ad_checkout: String(e).slice(0, 300), pub: pub.id }));
    return page(env, pub, k.title(pub.name), k.unavailable, back);
  }
});

/** GET /g/ad/:booking/:rid — a click on an ad: counts one unique click per reader, then goes to the advertiser with UTM tags. */
publicMonetize.get("/ad/:bk{ad_[A-Za-z0-9_-]{6,40}}/:rid{[A-Za-z0-9_-]{4,60}\\.[A-Za-z0-9_-]{8,40}}", async (c) => {
  const env = c.env;
  const b = await env.DB.prepare("SELECT * FROM ad_bookings WHERE id = ?").bind(c.req.param("bk")).first<BookingRow>();
  if (!b || !/^https:\/\//.test(b.link_url)) return c.text("Not found", 404);
  const pub = await env.DB.prepare("SELECT slug FROM publications WHERE id = ?").bind(b.publication_id).first<{ slug: string }>();
  const sig = await readClick(env, b.id, c.req.param("rid"));
  if (sig && b.status === "delivered" && c.req.method === "GET" && !PREVIEW_UA.test(c.req.header("user-agent") ?? "")) {
    await env.DB.prepare("INSERT OR IGNORE INTO ad_clicks (booking_id, rid, created_at) VALUES (?, ?, ?)").bind(b.id, sig, Date.now()).run();
  }
  const to = new URL(b.link_url);
  if (!to.searchParams.has("utm_source")) to.searchParams.set("utm_source", pub?.slug ?? "newsletter");
  if (!to.searchParams.has("utm_medium")) to.searchParams.set("utm_medium", "newsletter");
  if (!to.searchParams.has("utm_campaign")) to.searchParams.set("utm_campaign", `sponsor-${b.run_date}`);
  return new Response(null, { status: 302, headers: { location: to.toString(), "cache-control": "private, no-store", "referrer-policy": "no-referrer", "x-robots-tag": "noindex" } });
});

/** GET /g/ad-report/:token — the advertiser's live report (status, recipients, opens, unique clicks). */
publicMonetize.get("/ad-report/:token{[A-Za-z0-9_-]{4,80}\\.[A-Za-z0-9_-]{10,40}}", async (c) => {
  const env = c.env;
  const id = await readReportToken(env, c.req.param("token"));
  const b = id ? await env.DB.prepare("SELECT * FROM ad_bookings WHERE id = ?").bind(id).first<BookingRow>() : null;
  const pub = b ? await env.DB.prepare("SELECT * FROM publications WHERE id = ?").bind(b.publication_id).first<Pub>() : null;
  if (!b || !pub) return c.text("Not found", 404);
  const k = kitStrings(pub.language);
  const r = await bookingReport(env, b);
  const fmt = new Intl.DateTimeFormat(pub.language, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const stat = (label: string, value: string) => `<div class="s"><b>${esc(value)}</b><span>${esc(label)}</span></div>`;
  const nums = b.status === "delivered" ? `<div class="g">${stat(k.recipients, String(r.recipients))}${stat(k.opens, String(r.opens))}${stat(k.clicks, String(r.clicks))}${stat(k.ctr, pct(r.click_rate))}</div><p class="n">${esc(k.note)}</p>` : "";
  const acc = /^#[0-9a-fA-F]{3,8}$/.test(pub.accent) ? pub.accent : "#18181b";
  const html = `<!doctype html><html lang="${esc(pub.language)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(k.reportTitle(pub.name))}</title><style>body{margin:0;font:16px/1.55 system-ui,sans-serif;background:#fafafa;color:#18181b;padding:28px 16px}main{max-width:620px;margin:0 auto}h1{font-size:24px;margin:0 0 6px}.st{display:inline-block;border-radius:999px;padding:4px 12px;background:${acc};color:#fff;font-size:14px;font-weight:600}.ad{border:1px solid #e4e4e7;border-radius:14px;padding:16px 18px;margin:18px 0;background:#fff}.ad small{color:#71717a}.g{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin:18px 0}.s{border:1px solid #e4e4e7;border-radius:12px;padding:14px;background:#fff}.s b{display:block;font-size:26px}.s span{color:#71717a;font-size:14px}.n{color:#71717a;font-size:14px}a{color:${acc}}@media(prefers-color-scheme:dark){body{background:#09090b;color:#f4f4f5}.ad,.s{background:#18181b;border-color:#27272a}}</style></head><body><main><h1>${esc(k.reportTitle(pub.name))}</h1><p><span class="st">${esc(k.status[b.status] ?? b.status)}</span>${b.delivered_at ? ` · ${esc(k.sentOn)} ${esc(fmt.format(new Date(b.delivered_at)))}` : ` · ${esc(k.date)}: ${esc(fmt.format(new Date(`${b.run_date}T12:00:00Z`)))}`}</p><div class="ad"><small>${esc(b.slot === "top" ? k.top : k.bottom)} · ${esc(money(b.price_cents, b.currency, pub.language))}</small><h2 style="margin:6px 0 4px;font-size:19px">${esc(b.headline)}</h2><p style="margin:0 0 8px">${esc(b.body).replace(/\n/g, "<br>")}</p><small>${esc(b.cta)} → ${esc(b.link_url)}</small></div>${nums}<p><a href="${esc(siteUrl(env, pub))}/">${esc(pub.name)}</a></p></main></body></html>`;
  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "private, no-store", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'", "referrer-policy": "no-referrer", "x-robots-tag": "noindex" } });
});

// ---------------------------------------------------------------- Boosts (phase 5b): one-tap subscribe from a partner's e-mail

const BT = {
  en: { lead: (p: string) => `Recommended by ${p}`, as: "Subscribe as", btn: "Subscribe", done: "Almost there: check your inbox and confirm your subscription.", member: "You're already subscribed. Thanks!", gone: "This recommendation has ended.", wait: "Too many attempts. Please try again in a minute." },
  "pt-BR": { lead: (p: string) => `Recomendada por ${p}`, as: "Assinar com", btn: "Assinar", done: "Quase lá: abra seu e-mail e confirme a inscrição.", member: "Você já é assinante. Obrigado!", gone: "Esta recomendação terminou.", wait: "Muitas tentativas. Tente de novo em um minuto." },
  es: { lead: (p: string) => `Recomendado por ${p}`, as: "Suscribirme como", btn: "Suscribirme", done: "Casi listo: revisa tu correo y confirma la suscripción.", member: "Ya estás suscrito. ¡Gracias!", gone: "Esta recomendación terminó.", wait: "Demasiados intentos. Inténtalo de nuevo en un minuto." },
} as const;
const maskEmail = (e: string) => e.replace(/^(.)(.*)(.@.*)$/, (_m, a: string, mid: string, b: string) => `${a}${"•".repeat(Math.min(6, mid.length))}${b}`);

async function boostPage(env: Env, req: Request, boostId: string, rid: string) {
  const nonce = randomToken(12);
  const b = await getBoost(env, boostId);
  const contactId = b ? await readBoostLink(env, b.id, rid) : null;
  const grower = b ? await env.DB.prepare("SELECT * FROM publications WHERE id = ?").bind(b.grower_pub_id).first<Pub>() : null;
  const partner = b ? await env.DB.prepare("SELECT * FROM publications WHERE id = ?").bind(b.partner_pub_id).first<Pub>() : null;
  if (!b || !contactId || !grower || !partner) return htmlResponse(pageShell("Newsletter", `<div class="box"><p>Not found.</p></div>`, nonce), nonce, 404);
  const t = BT[(grower.language in BT ? grower.language : "en") as keyof typeof BT];
  const ac = /^#[0-9a-fA-F]{3,8}$/.test(grower.accent) ? grower.accent : "#18181b";
  const css = `.lead{color:#71717a;font-size:13px;margin:0 0 10px}.hd{display:flex;gap:12px;align-items:center}.hd img{width:48px;height:48px;border-radius:12px;object-fit:cover}.hd h1{font-size:21px;margin:0}.tag{color:#3f3f46;margin:12px 0 18px}.as{color:#71717a;font-size:13px;margin:12px 0 0}.box button{background:${ac}!important}`;
  const card = (inner: string) => htmlResponse(pageShell(grower.name, `<div class="box"><p class="lead">${esc(t.lead(partner.name))}</p><div class="hd">${grower.logo_url ? `<img src="${esc(grower.logo_url)}" alt="">` : ""}<h1>${esc(grower.name)}</h1></div>${grower.tagline ? `<p class="tag">${esc(grower.tagline)}</p>` : ""}${inner}</div>`, nonce, css, grower.language), nonce);
  if (b.status !== "active" && b.status !== "filled") return card(`<p>${esc(t.gone)}</p><p><a href="${esc(siteUrl(env, grower))}/">${esc(grower.name)} →</a></p>`);
  const ct = await env.DB.prepare("SELECT email FROM contacts WHERE id = ? AND account_id = ?").bind(contactId, b.partner_account_id).first<{ email: string }>();
  if (!ct) return card(`<p><a href="${esc(siteUrl(env, grower))}/">${esc(grower.name)} →</a></p>`);
  const email = ct.email.toLowerCase();
  if (req.method !== "POST") return card(`<form method="post"><button type="submit">${esc(t.btn)}</button></form><p class="as">${esc(t.as)} ${esc(maskEmail(email))}</p>`);
  const ip = req.headers.get("cf-connecting-ip") ?? "0.0.0.0";
  if (!(await hit(env, `boost-ip:${ip}`, 10))) return card(`<p>${esc(t.wait)}</p>`);
  const form = grower.form_id ? await loadForm(env, grower.form_id) : null;
  if (!form || !b.rec_id) return card(`<p>${esc(t.gone)}</p>`);
  const r = await startSubscription(env, form, { email, rec: b.rec_id }, { ip, user_agent: (req.headers.get("user-agent") ?? "").slice(0, 300), page: siteUrl(env, partner) }, { forceConfirm: true });
  if (r === "pending") await env.DB.prepare("INSERT OR IGNORE INTO recommendation_signups (recommendation_id, email, status, created_at) VALUES (?,?, 'pending', ?)").bind(b.rec_id, email, Date.now()).run();
  return card(`<p>${esc(r === "member" ? t.member : t.done)}</p>`);
}

// GET only shows the button (mail scanners open links); the button POSTs the subscription, confirmed by e-mail.
publicMonetize.get("/boost/:id{bst_[A-Za-z0-9_-]{6,40}}/:rid{[A-Za-z0-9_-]{4,60}\\.[A-Za-z0-9_-]{8,40}}", (c) => boostPage(c.env, c.req.raw, c.req.param("id"), c.req.param("rid")));
publicMonetize.post("/boost/:id{bst_[A-Za-z0-9_-]{6,40}}/:rid{[A-Za-z0-9_-]{4,60}\\.[A-Za-z0-9_-]{8,40}}", (c) => boostPage(c.env, c.req.raw, c.req.param("id"), c.req.param("rid")));
