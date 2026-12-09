// Phase 4b: digital products and tips, sold with Stripe Checkout (mode=payment) on the creator's own Stripe
// account. A paid order gets a private download link by e-mail (and on the thank-you page); the file itself
// stays in a private key of the MEDIA store and is only served through a signed, revocable link.
import type { Env } from "../env";
import { base64url, b64decode, safeEqual, uuidv7 } from "./crypto";
import { emit } from "./events";
import { creatorCall, money, type PayoutAccountRow } from "./monetize";
import { layout, sendSystemEmail } from "./system-mail";
import { sendAsPublication } from "../routes/monetize-public";
import { siteUrl, type PublicationRow } from "../routes/publications";

export interface ProductRow {
  id: string;
  account_id: string;
  publication_id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  currency: string;
  price_cents: number;
  delivery: "file" | "link";
  link_url: string | null;
  file_key: string | null;
  file_name: string | null;
  file_type: string | null;
  file_size: number | null;
  stripe_product: string | null;
  stripe_price: string | null;
  status: string;
  position: number;
  created_at: number;
  updated_at: number;
}

export interface TipSettingsRow {
  publication_id: string;
  account_id: string;
  enabled: number;
  currency: string;
  amounts: string;
  message: string | null;
  updated_at: number;
}

export interface PaymentRow {
  id: string;
  account_id: string;
  publication_id: string;
  kind: "product" | "tip";
  product_id: string | null;
  email: string;
  name: string | null;
  amount_cents: number;
  currency: string;
  stripe_session: string;
  stripe_payment_intent: string | null;
  status: string;
  downloads: number;
  created_at: number;
  updated_at: number;
}

/** A product can be sold once it has something to deliver. */
export const deliverable = (p: Pick<ProductRow, "delivery" | "link_url" | "file_key">) => (p.delivery === "link" ? !!p.link_url : !!p.file_key);

export const liveProducts = (env: Env, pubId: string) =>
  env.DB.prepare("SELECT * FROM digital_products WHERE publication_id = ? AND status = 'active' AND stripe_price IS NOT NULL ORDER BY position, created_at")
    .bind(pubId)
    .all<ProductRow>()
    .then((r) => r.results.filter(deliverable));

export const tipSettings = (env: Env, pubId: string) => env.DB.prepare("SELECT * FROM tip_settings WHERE publication_id = ?").bind(pubId).first<TipSettingsRow>();

// ---------------------------------------------------------------- private files

/** KV allows 25 MiB per value. */
export const MAX_FILE_BYTES = 25 * 1024 * 1024;
export const fileKey = (productId: string) => `pf_${productId}`;

/** Real type from magic bytes; anything else is still accepted and served as a plain download. */
export function sniffFile(b: Uint8Array): string {
  const s = (o: number, str: string) => [...str].every((ch, i) => b[o + i] === ch.charCodeAt(0));
  if (s(0, "%PDF-")) return "application/pdf";
  if (b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04) return s(30, "mimetypeapplication/epub+zip") ? "application/epub+zip" : "application/zip";
  if (s(0, "ID3") || (b[0] === 0xff && (b[1]! & 0xe0) === 0xe0)) return "audio/mpeg";
  if (s(4, "ftyp")) return s(8, "M4A") ? "audio/mp4" : "video/mp4";
  if (b[0] === 0x89 && s(1, "PNG")) return "image/png";
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  return "application/octet-stream";
}

// ---------------------------------------------------------------- download links

export const MAX_DOWNLOADS = 20;
const enc = new TextEncoder();
async function sig(env: Env, msg: string) {
  const key = await crypto.subtle.importKey("raw", enc.encode(`${env.ENCRYPTION_KEY}:download`), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return base64url(new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(msg))).slice(0, 18));
}
/** The link never expires by itself: a refund revokes it and each order can download MAX_DOWNLOADS times. */
export async function downloadToken(env: Env, paymentId: string) {
  const body = base64url(enc.encode(paymentId));
  return `${body}.${await sig(env, body)}`;
}
export async function readDownloadToken(env: Env, token: string): Promise<string | null> {
  const [body, s] = token.split(".");
  if (!body || !s || !safeEqual(s, await sig(env, body))) return null;
  try {
    return new TextDecoder().decode(b64decode(body.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((body.length + 3) % 4)));
  } catch {
    return null;
  }
}
export const downloadUrl = async (env: Env, paymentId: string) => `${env.PUBLIC_URL.replace(/\/$/, "")}/g/download/${await downloadToken(env, paymentId)}`;

// ---------------------------------------------------------------- recording payments

const T = {
  en: {
    buyerSubject: (p: string) => `Your purchase: ${p}`,
    buyerLead: (p: string, n: string) => `Thank you for buying <strong>${p}</strong> from ${n}. Your download is below; keep this e-mail to get it again later.`,
    open: "Open your purchase",
    download: "Download",
    tipSubject: (n: string) => `Thank you for supporting ${n}`,
    tipLead: (n: string, v: string) => `Your tip of <strong>${v}</strong> to <strong>${n}</strong> arrived. Thank you!`,
    saleSubject: (p: string) => `New sale: ${p}`,
    sale: (e: string, p: string, v: string) => `<strong>${e}</strong> bought <strong>${p}</strong> for ${v}. The money goes straight to your Stripe account; NovaMail keeps nothing.`,
    tipNoticeSubject: (n: string) => `New tip on ${n}`,
    tipNotice: (e: string, n: string, v: string) => `<strong>${e}</strong> sent a tip of ${v} to <strong>${n}</strong>. The money goes straight to your Stripe account; NovaMail keeps nothing.`,
    footer: "A notice about sales on your NovaMail newsletter.",
  },
  "pt-BR": {
    buyerSubject: (p: string) => `Sua compra: ${p}`,
    buyerLead: (p: string, n: string) => `Obrigado por comprar <strong>${p}</strong> de ${n}. Seu acesso está aqui embaixo; guarde este e-mail para baixar de novo depois.`,
    open: "Abrir sua compra",
    download: "Baixar",
    tipSubject: (n: string) => `Obrigado por apoiar ${n}`,
    tipLead: (n: string, v: string) => `Sua gorjeta de <strong>${v}</strong> para <strong>${n}</strong> chegou. Muito obrigado!`,
    saleSubject: (p: string) => `Nova venda: ${p}`,
    sale: (e: string, p: string, v: string) => `<strong>${e}</strong> comprou <strong>${p}</strong> por ${v}. O dinheiro vai direto para a sua conta Stripe; o NovaMail não fica com nada.`,
    tipNoticeSubject: (n: string) => `Nova gorjeta em ${n}`,
    tipNotice: (e: string, n: string, v: string) => `<strong>${e}</strong> mandou uma gorjeta de ${v} para <strong>${n}</strong>. O dinheiro vai direto para a sua conta Stripe; o NovaMail não fica com nada.`,
    footer: "Aviso de vendas da sua newsletter no NovaMail.",
  },
  es: {
    buyerSubject: (p: string) => `Tu compra: ${p}`,
    buyerLead: (p: string, n: string) => `Gracias por comprar <strong>${p}</strong> de ${n}. Tu acceso está abajo; guarda este correo para descargarlo de nuevo.`,
    open: "Abrir tu compra",
    download: "Descargar",
    tipSubject: (n: string) => `Gracias por apoyar a ${n}`,
    tipLead: (n: string, v: string) => `Tu propina de <strong>${v}</strong> para <strong>${n}</strong> llegó. ¡Gracias!`,
    saleSubject: (p: string) => `Nueva venta: ${p}`,
    sale: (e: string, p: string, v: string) => `<strong>${e}</strong> compró <strong>${p}</strong> por ${v}. El dinero va directo a tu cuenta Stripe; NovaMail no se queda con nada.`,
    tipNoticeSubject: (n: string) => `Nueva propina en ${n}`,
    tipNotice: (e: string, n: string, v: string) => `<strong>${e}</strong> envió una propina de ${v} a <strong>${n}</strong>. El dinero va directo a tu cuenta Stripe; NovaMail no se queda con nada.`,
    footer: "Aviso de ventas de tu boletín en NovaMail.",
  },
} as const;
const tOf = (lang: string) => T[(lang in T ? lang : "en") as keyof typeof T];
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);
const button = (href: string, label: string, accent: string) =>
  `<p style="margin:18px 0 0"><a href="${esc(href)}" style="display:inline-block;background:${esc(accent)};color:#ffffff;text-decoration:none;border-radius:10px;padding:11px 18px;font-weight:600">${esc(label)}</a></p>`;

type CheckoutSession = {
  id: string;
  mode?: string;
  payment_status?: string;
  amount_total?: number | null;
  currency?: string | null;
  payment_intent?: string | null;
  customer_email?: string | null;
  customer_details?: { email?: string | null; name?: string | null } | null;
  metadata?: Record<string, string> | null;
};

/**
 * Mirrors a paid Checkout Session (product or tip) into NovaMail, once: payment row, the buyer's e-mail with
 * the download link (or a thank-you for a tip), a note to the creator and the product.purchased / tip.received
 * webhooks. Sessions NovaMail didn't create, or not paid yet (Pix, boleto), are ignored.
 */
export async function recordPayment(env: Env, pa: PayoutAccountRow, s: CheckoutSession): Promise<PaymentRow | null> {
  const kind = s.metadata?.nm_kind;
  const pubId = s.metadata?.nm_pub;
  if (s.mode !== "payment" || (kind !== "product" && kind !== "tip") || !pubId || s.payment_status !== "paid") return null;
  const have = await env.DB.prepare("SELECT * FROM one_time_payments WHERE stripe_session = ?").bind(s.id).first<PaymentRow>();
  if (have) return have.account_id === pa.account_id ? have : null;
  const pub = await env.DB.prepare("SELECT * FROM publications WHERE id = ? AND account_id = ?").bind(pubId, pa.account_id).first<PublicationRow>();
  if (!pub) return null;
  const product = kind === "product" ? await env.DB.prepare("SELECT * FROM digital_products WHERE id = ? AND publication_id = ?").bind(s.metadata?.nm_product ?? "", pub.id).first<ProductRow>() : null;
  if (kind === "product" && !product) return null;
  const email = (s.customer_details?.email ?? s.customer_email ?? "").trim().toLowerCase();
  if (!email) return null;
  const now = Date.now();
  const id = `pay_${uuidv7(now)}`;
  const amount = s.amount_total ?? 0;
  const currency = (s.currency ?? product?.currency ?? "usd").toLowerCase();
  const ins = await env.DB.prepare(
    "INSERT OR IGNORE INTO one_time_payments (id, account_id, publication_id, kind, product_id, email, name, amount_cents, currency, stripe_session, stripe_payment_intent, status, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,'paid',?,?)",
  )
    .bind(id, pa.account_id, pub.id, kind, product?.id ?? null, email, s.customer_details?.name?.slice(0, 120) ?? null, amount, currency, s.id, s.payment_intent ?? null, now, now)
    .run();
  const row = await env.DB.prepare("SELECT * FROM one_time_payments WHERE stripe_session = ?").bind(s.id).first<PaymentRow>();
  // Webhook and thank-you page can race: only the call that inserted the row sends e-mails.
  if (!ins.meta.changes || !row) return row;

  const t = tOf(pub.language);
  const value = money(amount, currency, pub.language === "pt-BR" ? "pt-BR" : pub.language === "es" ? "es" : "en");
  const name = esc(pub.name);
  const deliveries: Promise<unknown>[] = [];
  if (product) {
    const link = await downloadUrl(env, row.id);
    const title = esc(product.name);
    deliveries.push(
      sendAsPublication(env, pub, email, { subject: t.buyerSubject(product.name), text: `${t.buyerLead(product.name, pub.name).replace(/<[^>]+>/g, "")}\n${link}`, html: layout({ preheader: t.buyerSubject(product.name), title: t.buyerSubject(product.name), body: `<p style="margin:0">${t.buyerLead(title, name)}</p>${button(link, product.delivery === "link" ? t.open : t.download, pub.accent)}`, footer: "" }) }, "purchase"),
    );
    await emit(env, pa.account_id, "product.purchased", { publication_id: pub.id, payment_id: row.id, product_id: product.id, product: product.name, email, amount_cents: amount, currency });
  } else {
    deliveries.push(sendAsPublication(env, pub, email, { subject: t.tipSubject(pub.name), text: t.tipLead(pub.name, value).replace(/<[^>]+>/g, ""), html: layout({ preheader: t.tipSubject(pub.name), title: t.tipSubject(pub.name), body: `<p style="margin:0">${t.tipLead(name, esc(value))}</p>`, footer: "" }) }, "tip"));
    await emit(env, pa.account_id, "tip.received", { publication_id: pub.id, payment_id: row.id, email, amount_cents: amount, currency });
  }
  const owner = await env.DB.prepare("SELECT email FROM accounts WHERE id = ?").bind(pa.account_id).first<{ email: string }>();
  if (owner?.email) {
    const subject = product ? t.saleSubject(product.name) : t.tipNoticeSubject(pub.name);
    const line = product ? t.sale(esc(email), esc(product.name), esc(value)) : t.tipNotice(esc(email), name, esc(value));
    deliveries.push(sendSystemEmail(env, owner.email, { subject, text: line.replace(/<[^>]+>/g, ""), html: layout({ preheader: subject, title: subject, body: `<p style="margin:0">${line}</p>`, footer: t.footer }) }, "sale-notice"));
  }
  for (const r of await Promise.allSettled(deliveries)) if (r.status === "rejected") console.log(JSON.stringify({ level: "warn", shop_mail: String(r.reason).slice(0, 200), payment: row.id }));
  return row;
}

/** Fetches a session from the creator's Stripe and records it (used by the thank-you page, which can't wait for the webhook). */
export async function recordSessionById(env: Env, pa: PayoutAccountRow, sessionId: string) {
  const s = await creatorCall<CheckoutSession>(env, pa, "GET", `/v1/checkout/sessions/${sessionId}`);
  return { session: s, payment: await recordPayment(env, pa, s) };
}

/** A full refund in Stripe revokes the download link. */
export async function applyRefund(env: Env, pa: PayoutAccountRow, charge: { payment_intent?: string | null; refunded?: boolean; amount?: number; amount_refunded?: number }) {
  if (!charge.payment_intent || !(charge.refunded || (charge.amount && charge.amount_refunded && charge.amount_refunded >= charge.amount))) return;
  const row = await env.DB.prepare("SELECT * FROM one_time_payments WHERE stripe_payment_intent = ? AND account_id = ? AND status = 'paid'").bind(charge.payment_intent, pa.account_id).first<PaymentRow>();
  if (!row) return;
  await env.DB.prepare("UPDATE one_time_payments SET status = 'refunded', updated_at = ? WHERE id = ?").bind(Date.now(), row.id).run();
  await emit(env, pa.account_id, "payment.refunded", { publication_id: row.publication_id, payment_id: row.id, kind: row.kind, product_id: row.product_id, email: row.email, amount_cents: row.amount_cents, currency: row.currency });
}

/** Where a buyer lands after paying for a product (also used in the thank-you page). */
export const shopUrl = (env: Env, pub: PublicationRow) => `${siteUrl(env, pub)}/shop`;
