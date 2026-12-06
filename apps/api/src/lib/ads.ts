// Phase 5a: sponsorships. An advertiser books the top or bottom placement of a newsletter from its media kit page
// and pays up front on the creator's own Stripe account (0% NovaMail fee). The creator approves (it goes into the
// next campaign sent to the newsletter's list from the run date on) or rejects (automatic refund). NovaMail counts
// unique clicks and opens and gives the advertiser a live report.
import type { Env } from "../env";
import { base64url, b64decode, safeEqual } from "./crypto";
import { creatorCall, money, payoutAccount, type PayoutAccountRow } from "./monetize";
import { emit } from "./events";
import { layout, sendSystemEmail } from "./system-mail";
import { siteUrl, type PublicationRow } from "../routes/publications";

export type Slot = "top" | "bottom";
export const SLOTS: Slot[] = ["top", "bottom"];

export interface SponsorSettingsRow {
  publication_id: string;
  account_id: string;
  enabled: number;
  currency: string;
  top_cents: number | null;
  bottom_cents: number | null;
  category: string | null;
  audience: string | null;
  guidelines: string | null;
  min_days_ahead: number;
  stats: string | null;
  stats_at: number | null;
  updated_at: number;
}

export interface BookingRow {
  id: string;
  account_id: string;
  publication_id: string;
  slot: Slot;
  run_date: string;
  price_cents: number;
  currency: string;
  advertiser_name: string;
  advertiser_email: string;
  headline: string;
  body: string;
  cta: string;
  link_url: string;
  image_url: string | null;
  status: string;
  reason: string | null;
  stripe_session: string | null;
  stripe_payment_intent: string | null;
  broadcast_id: string | null;
  delivered_at: number | null;
  report_sent_at: number | null;
  created_at: number;
  updated_at: number;
}

export const sponsorSettings = (env: Env, pubId: string) => env.DB.prepare("SELECT * FROM sponsor_settings WHERE publication_id = ?").bind(pubId).first<SponsorSettingsRow>();
export const slotPrice = (s: SponsorSettingsRow, slot: Slot) => (slot === "top" ? s.top_cents : s.bottom_cents);
export const openSlots = (s: SponsorSettingsRow | null) => (s?.enabled ? SLOTS.filter((x) => !!slotPrice(s, x)) : []);
/** Checkout pages last 1 hour; an unpaid booking holds its slot and date for 2 hours, then frees it. */
export const CHECKOUT_TTL_MS = 3_600_000;
export const PAYMENT_HOLD_MS = 2 * 3_600_000;
/** Bookings that hold their slot and date (bind the "unpaid since" cut-off as the last parameter). */
const HOLD_SQL = "(status IN ('pending_review', 'approved') OR (status = 'pending_payment' AND created_at > ?))";
export const today = (now = Date.now()) => new Date(now).toISOString().slice(0, 10);
export const addDays = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

/** Dates already taken for a slot (from today on), so the booking form can say so. */
export async function takenDates(env: Env, pubId: string, slot: Slot) {
  const r = await env.DB.prepare(`SELECT run_date FROM ad_bookings WHERE publication_id = ? AND slot = ? AND run_date >= ? AND ${HOLD_SQL} ORDER BY run_date LIMIT 60`).bind(pubId, slot, today(), Date.now() - PAYMENT_HOLD_MS).all<{ run_date: string }>();
  return r.results.map((x) => x.run_date);
}
export async function dateTaken(env: Env, pubId: string, slot: Slot, runDate: string) {
  return !!(await env.DB.prepare(`SELECT 1 AS x FROM ad_bookings WHERE publication_id = ? AND slot = ? AND run_date = ? AND ${HOLD_SQL}`).bind(pubId, slot, runDate, Date.now() - PAYMENT_HOLD_MS).first());
}

// ---------------------------------------------------------------- what the advertiser sends

export type AdInput = { slot: Slot; run_date: string; advertiser_name: string; advertiser_email: string; headline: string; body: string; cta: string; link_url: string; image_url: string | null };
export const AD_LIMITS = { advertiser_name: 80, headline: 80, body: 400, cta: 30, url: 500 };
const clean = (v: unknown) => String(v ?? "").replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "").trim();
const httpsUrl = (u: string) => {
  try {
    const x = new URL(u);
    return x.protocol === "https:" && !x.username && !x.password && x.hostname.includes(".") ? x.toString() : null;
  } catch {
    return null;
  }
};
/**
 * Checks what the advertiser typed. Curly braces are refused everywhere: the ad goes into the e-mail after
 * personalization, and this keeps any text that looks like a merge tag from ever reaching a template engine.
 * Returns the cleaned ad, or the name of the first bad field.
 */
export function validateAd(raw: Record<string, unknown>, s: SponsorSettingsRow, now = Date.now()): { ok: true; ad: AdInput } | { ok: false; field: string } {
  const slot = clean(raw.slot) as Slot;
  if (!openSlots(s).includes(slot)) return { ok: false, field: "slot" };
  const run_date = clean(raw.run_date);
  const first = addDays(today(now), Math.max(0, s.min_days_ahead));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(run_date) || Number.isNaN(Date.parse(`${run_date}T00:00:00Z`)) || run_date < first || run_date > addDays(today(now), 180)) return { ok: false, field: "run_date" };
  const out: Record<string, string> = {};
  for (const k of ["advertiser_name", "headline", "body", "cta"] as const) {
    const v = k === "body" ? clean(raw[k]).replace(/\n{3,}/g, "\n\n") : clean(raw[k]).replace(/\s+/g, " ");
    if (!v || v.length > AD_LIMITS[k] || /[{}]/.test(v)) return { ok: false, field: k };
    out[k] = v;
  }
  const email = clean(raw.advertiser_email).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return { ok: false, field: "advertiser_email" };
  const link = httpsUrl(clean(raw.link_url));
  if (!link || link.length > AD_LIMITS.url || /[{}]/.test(link)) return { ok: false, field: "link_url" };
  const imgRaw = clean(raw.image_url);
  const img = imgRaw ? httpsUrl(imgRaw) : null;
  if (imgRaw && (!img || img.length > AD_LIMITS.url || /[{}]/.test(img))) return { ok: false, field: "image_url" };
  return { ok: true, ad: { slot, run_date, advertiser_name: out.advertiser_name!, advertiser_email: email, headline: out.headline!, body: out.body!, cta: out.cta!, link_url: link, image_url: img } };
}

// ---------------------------------------------------------------- verified audience numbers (media kit)

export type AudienceStats = { subscribers: number; open_rate: number | null; click_rate: number | null; sends_90d: number; measured_at: string };

/** Real numbers from NovaMail's own data (not typed by the creator), cached for 6 hours. */
export async function audienceStats(env: Env, pub: PublicationRow, s: SponsorSettingsRow | null, force = false): Promise<AudienceStats> {
  if (!force && s?.stats && s.stats_at && Date.now() - s.stats_at < 6 * 3_600_000) return JSON.parse(s.stats) as AudienceStats;
  const subs = await env.DB.prepare("SELECT COUNT(*) AS n FROM contacts WHERE audience_id = ? AND unsubscribed = 0").bind(pub.audience_id).first<{ n: number }>();
  const since = Date.now() - 90 * 86_400_000;
  const casts = await env.DB.prepare("SELECT id FROM broadcasts WHERE account_id = ? AND audience_id = ? AND status = 'sent' AND resend_of IS NULL AND COALESCE(finished_at, started_at, created_at) > ? ORDER BY COALESCE(finished_at, started_at) DESC LIMIT 10").bind(pub.account_id, pub.audience_id, since).all<{ id: string }>();
  let delivered = 0;
  let opened = 0;
  let clicked = 0;
  for (const b of casts.results) {
    const r = await env.DB.prepare(
      `SELECT COUNT(DISTINCT CASE WHEN e.type = 'email.delivered' THEN e.email_id END) AS d,
              COUNT(DISTINCT CASE WHEN e.type = 'email.opened' AND e.machine != 1 THEN e.email_id END) AS o,
              COUNT(DISTINCT CASE WHEN e.type = 'email.clicked' AND e.machine != 1 THEN e.email_id END) AS c
         FROM email_events e JOIN broadcast_recipients r ON r.email_id = e.email_id WHERE r.broadcast_id = ?`,
    ).bind(b.id).first<{ d: number; o: number; c: number }>();
    delivered += r?.d ?? 0;
    opened += r?.o ?? 0;
    clicked += r?.c ?? 0;
  }
  const stats: AudienceStats = { subscribers: subs?.n ?? 0, open_rate: delivered ? opened / delivered : null, click_rate: delivered ? clicked / delivered : null, sends_90d: casts.results.length, measured_at: new Date().toISOString() };
  if (s) await env.DB.prepare("UPDATE sponsor_settings SET stats = ?, stats_at = ? WHERE publication_id = ?").bind(JSON.stringify(stats), Date.now(), pub.id).run();
  return stats;
}

// ---------------------------------------------------------------- signed tokens

const enc = new TextEncoder();
async function mac(env: Env, purpose: string, msg: string, len = 18) {
  const key = await crypto.subtle.importKey("raw", enc.encode(`${env.ENCRYPTION_KEY}:${purpose}`), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return base64url(new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(msg))).slice(0, len));
}
/** Per-recipient click link: signed, so unique clicks can't be inflated, and the advertiser never learns who clicked. */
const clickMac = (env: Env, bookingId: string, contactId: string) => mac(env, "adclick", `${bookingId}:${contactId}`, 12);
export const clickUrl = async (env: Env, bookingId: string, contactId: string) => `${env.PUBLIC_URL.replace(/\/$/, "")}/g/ad/${bookingId}/${contactId}.${await clickMac(env, bookingId, contactId)}`;
/** The id stored for a unique click (the signature, not the contact), or null when the link was tampered with. */
export async function readClick(env: Env, bookingId: string, rid: string) {
  const [contact, sig] = rid.split(".");
  if (!contact || !sig || !safeEqual(sig, await clickMac(env, bookingId, contact))) return null;
  return sig;
}

export async function reportToken(env: Env, bookingId: string) {
  const body = base64url(enc.encode(bookingId));
  return `${body}.${await mac(env, "adreport", body)}`;
}
export async function readReportToken(env: Env, token: string) {
  const [body, s] = token.split(".");
  if (!body || !s || !safeEqual(s, await mac(env, "adreport", body))) return null;
  try {
    return new TextDecoder().decode(b64decode(body.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((body.length + 3) % 4)));
  } catch {
    return null;
  }
}
export const reportUrl = async (env: Env, bookingId: string) => `${env.PUBLIC_URL.replace(/\/$/, "")}/g/ad-report/${await reportToken(env, bookingId)}`;

// ---------------------------------------------------------------- the ad inside the e-mail

const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);
const LABEL: Record<string, string> = { en: "Sponsored by", "pt-BR": "Patrocinado por", es: "Patrocinado por" };

export function adHtml(b: BookingRow, href: string, lang: string, accentIn: string) {
  const accent = /^#[0-9a-fA-F]{3,8}$/.test(accentIn) ? accentIn : "#18181b";
  const label = LABEL[lang] ?? LABEL.en!;
  const img = b.image_url ? `<tr><td style="padding:0 0 14px"><a href="${esc(href)}"><img src="${esc(b.image_url)}" alt="${esc(b.advertiser_name)}" width="520" style="display:block;width:100%;max-width:520px;height:auto;border-radius:10px;border:0"></a></td></tr>` : "";
  const body = esc(b.body).replace(/\n/g, "<br>");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:20px 0;border-collapse:separate"><tr><td style="border:1px solid #e4e4e7;border-radius:14px;padding:18px 20px;background:#fafafa;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#18181b"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="padding:0 0 10px;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#71717a">${esc(label)} ${esc(b.advertiser_name)}</td></tr>${img}<tr><td style="padding:0 0 6px;font-size:18px;font-weight:700;line-height:1.3"><a href="${esc(href)}" style="color:#18181b;text-decoration:none">${esc(b.headline)}</a></td></tr><tr><td style="padding:0 0 14px;font-size:15px;line-height:1.55;color:#3f3f46">${body}</td></tr><tr><td><a href="${esc(href)}" style="display:inline-block;background:${esc(accent)};color:#ffffff;text-decoration:none;border-radius:9px;padding:10px 16px;font-size:14px;font-weight:600">${esc(b.cta)}</a></td></tr></table></td></tr></table>`;
}
export const adText = (b: BookingRow, href: string, lang: string) => `\n— ${LABEL[lang] ?? LABEL.en} ${b.advertiser_name} —\n${b.headline}\n${b.body}\n${b.cta}: ${href}\n`;

const TAG: Record<Slot, RegExp> = { top: /\{\{\s*sponsor\s*\}\}/g, bottom: /\{\{\s*sponsor_bottom\s*\}\}/g };

/** Puts the ads where the creator wrote {{sponsor}} / {{sponsor_bottom}}, otherwise at the top / bottom of the e-mail. */
export function placeAds(html: string | undefined, text: string | undefined, blocks: Partial<Record<Slot, { html: string; text: string }>>) {
  let h = html;
  let t = text;
  for (const slot of SLOTS) {
    const blk = blocks[slot];
    if (h !== undefined) {
      if (TAG[slot].test(h)) h = h.replace(TAG[slot], () => blk?.html ?? "");
      else if (blk) {
        if (slot === "top") h = /<body[^>]*>/i.test(h) ? h.replace(/<body[^>]*>/i, (m) => `${m}${blk.html}`) : `${blk.html}${h}`;
        else h = /<\/body>/i.test(h) ? h.replace(/<\/body>/i, () => `${blk.html}</body>`) : `${h}${blk.html}`;
      }
      TAG[slot].lastIndex = 0;
    }
    if (t !== undefined) {
      if (TAG[slot].test(t)) t = t.replace(TAG[slot], () => blk?.text ?? "");
      else if (blk) t = slot === "top" ? `${blk.text}\n${t}` : `${t}\n${blk.text}`;
      TAG[slot].lastIndex = 0;
    }
  }
  return { html: h, text: t };
}

/**
 * Decides once which approved bookings a campaign carries (stored on the broadcast, so every batch of the send
 * uses the same ones). Only campaigns to a newsletter's list, not resends to non-openers.
 */
export async function adsForBroadcast(env: Env, b: Record<string, any>, pub: PublicationRow | null, now = Date.now()): Promise<Partial<Record<Slot, BookingRow>>> {
  const load = async (ids: Record<string, string>) => {
    const out: Partial<Record<Slot, BookingRow>> = {};
    for (const slot of SLOTS) if (ids[slot]) out[slot] = (await env.DB.prepare("SELECT * FROM ad_bookings WHERE id = ?").bind(ids[slot]).first<BookingRow>()) ?? undefined;
    return out;
  };
  if (b.sponsors) return load(JSON.parse(b.sponsors));
  const picked: Record<string, string> = {};
  if (pub && !b.resend_of) {
    for (const slot of SLOTS) {
      const cand = await env.DB.prepare("SELECT id FROM ad_bookings WHERE publication_id = ? AND slot = ? AND status = 'approved' AND run_date <= ? ORDER BY run_date, created_at LIMIT 1").bind(pub.id, slot, today(now)).first<{ id: string }>();
      if (!cand) continue;
      const r = await env.DB.prepare("UPDATE ad_bookings SET status = 'delivered', broadcast_id = ?, delivered_at = ?, updated_at = ? WHERE id = ? AND status = 'approved'").bind(b.id, now, now, cand.id).run();
      if (r.meta.changes) {
        picked[slot] = cand.id;
        await emit(env, b.account_id, "ad.delivered", { publication_id: pub.id, booking_id: cand.id, broadcast_id: b.id, slot, created_at: new Date(now).toISOString() }).catch(() => {});
      }
    }
  }
  const claim = await env.DB.prepare("UPDATE broadcasts SET sponsors = ? WHERE id = ? AND sponsors IS NULL").bind(JSON.stringify({ top: picked.top ?? "", bottom: picked.bottom ?? "" }), b.id).run();
  if (!claim.meta.changes) {
    // Another batch decided first: give back what we took and use its choice.
    for (const id of Object.values(picked)) await env.DB.prepare("UPDATE ad_bookings SET status = 'approved', broadcast_id = NULL, delivered_at = NULL WHERE id = ? AND broadcast_id = ?").bind(id, b.id).run();
    const cur = await env.DB.prepare("SELECT sponsors FROM broadcasts WHERE id = ?").bind(b.id).first<{ sponsors: string | null }>();
    b.sponsors = cur?.sponsors ?? "{}";
    return load(JSON.parse(b.sponsors));
  }
  b.sponsors = JSON.stringify(picked);
  return load(picked);
}

// ---------------------------------------------------------------- e-mails

const T = {
  en: {
    newSubject: (p: string) => `New sponsorship to review: ${p}`,
    newBody: (a: string, p: string, d: string, v: string) => `<strong>${a}</strong> booked the ${p} placement for <strong>${d}</strong> and paid ${v}. Approve or reject it in NovaMail (Monetize → Sponsorships). If you don't answer in 5 days, it is refunded automatically.`,
    gotSubject: (n: string) => `Your sponsorship in ${n}: received`,
    gotBody: (n: string, d: string) => `Thanks! Your ad in <strong>${n}</strong> is paid and waiting for the newsletter's approval. It goes out in the first edition sent from <strong>${d}</strong> on. If it isn't approved, you get a full refund. Follow it here:`,
    okSubject: (n: string) => `Approved: your sponsorship in ${n}`,
    okBody: (n: string, d: string) => `Your ad was approved and will go out in the first edition of <strong>${n}</strong> sent from <strong>${d}</strong> on. The report (recipients, opens and clicks) is live here:`,
    noSubject: (n: string) => `Your sponsorship in ${n} was not approved`,
    noBody: (n: string, r: string) => `The newsletter <strong>${n}</strong> didn't approve your ad${r ? `: “${r}”` : "."} The full amount was refunded to your card; it can take 5 to 10 days to show up.`,
    expSubject: (n: string) => `Refunded: your sponsorship in ${n}`,
    expBody: (n: string) => `Your ad in <strong>${n}</strong> could not go out in time, so the full amount was refunded to your card. It can take 5 to 10 days to show up.`,
    repSubject: (n: string) => `Results of your sponsorship in ${n}`,
    repBody: (n: string, r: number, o: number, c: number) => `Your ad went out in <strong>${n}</strong> to ${r} readers. So far: ${o} opens and ${c} unique clicks. See the full report:`,
    open: "Open the report",
    top: "top",
    bottom: "bottom",
    footer: "A notice about sponsorships on NovaMail.",
  },
  "pt-BR": {
    newSubject: (p: string) => `Novo patrocínio para revisar: ${p}`,
    newBody: (a: string, p: string, d: string, v: string) => `<strong>${a}</strong> reservou o espaço ${p} para <strong>${d}</strong> e pagou ${v}. Aprove ou recuse no NovaMail (Monetizar → Patrocínios). Se você não responder em 5 dias, o valor volta automaticamente para o anunciante.`,
    gotSubject: (n: string) => `Seu patrocínio em ${n}: recebido`,
    gotBody: (n: string, d: string) => `Obrigado! Seu anúncio em <strong>${n}</strong> está pago e aguardando a aprovação da newsletter. Ele sai na primeira edição enviada a partir de <strong>${d}</strong>. Se não for aprovado, você recebe o valor de volta. Acompanhe aqui:`,
    okSubject: (n: string) => `Aprovado: seu patrocínio em ${n}`,
    okBody: (n: string, d: string) => `Seu anúncio foi aprovado e sai na primeira edição de <strong>${n}</strong> enviada a partir de <strong>${d}</strong>. O relatório (destinatários, aberturas e cliques) fica aqui, ao vivo:`,
    noSubject: (n: string) => `Seu patrocínio em ${n} não foi aprovado`,
    noBody: (n: string, r: string) => `A newsletter <strong>${n}</strong> não aprovou seu anúncio${r ? `: “${r}”` : "."} O valor foi devolvido integralmente ao seu cartão; pode levar de 5 a 10 dias para aparecer.`,
    expSubject: (n: string) => `Reembolsado: seu patrocínio em ${n}`,
    expBody: (n: string) => `Seu anúncio em <strong>${n}</strong> não pôde sair a tempo, então o valor foi devolvido integralmente ao seu cartão. Pode levar de 5 a 10 dias para aparecer.`,
    repSubject: (n: string) => `Resultado do seu patrocínio em ${n}`,
    repBody: (n: string, r: number, o: number, c: number) => `Seu anúncio saiu em <strong>${n}</strong> para ${r} leitores. Até agora: ${o} aberturas e ${c} cliques únicos. Veja o relatório completo:`,
    open: "Abrir o relatório",
    top: "do topo",
    bottom: "do rodapé",
    footer: "Aviso de patrocínios do NovaMail.",
  },
  es: {
    newSubject: (p: string) => `Nuevo patrocinio para revisar: ${p}`,
    newBody: (a: string, p: string, d: string, v: string) => `<strong>${a}</strong> reservó el espacio ${p} para <strong>${d}</strong> y pagó ${v}. Apruébalo o recházalo en NovaMail (Monetizar → Patrocinios). Si no respondes en 5 días, se reembolsa automáticamente.`,
    gotSubject: (n: string) => `Tu patrocinio en ${n}: recibido`,
    gotBody: (n: string, d: string) => `¡Gracias! Tu anuncio en <strong>${n}</strong> está pagado y esperando la aprobación del boletín. Sale en la primera edición enviada a partir del <strong>${d}</strong>. Si no se aprueba, recibes el reembolso completo. Síguelo aquí:`,
    okSubject: (n: string) => `Aprobado: tu patrocinio en ${n}`,
    okBody: (n: string, d: string) => `Tu anuncio fue aprobado y sale en la primera edición de <strong>${n}</strong> enviada a partir del <strong>${d}</strong>. El informe (destinatarios, aperturas y clics) está aquí, en vivo:`,
    noSubject: (n: string) => `Tu patrocinio en ${n} no fue aprobado`,
    noBody: (n: string, r: string) => `El boletín <strong>${n}</strong> no aprobó tu anuncio${r ? `: “${r}”` : "."} El monto se devolvió completo a tu tarjeta; puede tardar de 5 a 10 días en verse.`,
    expSubject: (n: string) => `Reembolsado: tu patrocinio en ${n}`,
    expBody: (n: string) => `Tu anuncio en <strong>${n}</strong> no pudo salir a tiempo, así que el monto se devolvió completo a tu tarjeta. Puede tardar de 5 a 10 días en verse.`,
    repSubject: (n: string) => `Resultados de tu patrocinio en ${n}`,
    repBody: (n: string, r: number, o: number, c: number) => `Tu anuncio salió en <strong>${n}</strong> para ${r} lectores. Hasta ahora: ${o} aperturas y ${c} clics únicos. Mira el informe completo:`,
    open: "Abrir el informe",
    top: "superior",
    bottom: "inferior",
    footer: "Aviso de patrocinios de NovaMail.",
  },
} as const;
export const adStrings = (lang: string) => T[(lang in T ? lang : "en") as keyof typeof T];
const btn = (href: string, label: string) => `<p style="margin:18px 0 0"><a href="${esc(href)}" style="display:inline-block;background:#18181b;color:#ffffff;text-decoration:none;border-radius:10px;padding:11px 18px;font-weight:600">${esc(label)}</a></p>`;

async function mail(env: Env, to: string, subject: string, body: string, footer: string, category: string) {
  await sendSystemEmail(env, to, { subject, text: body.replace(/<[^>]+>/g, ""), html: layout({ preheader: subject, title: subject, body, footer }) }, category).catch((e) => console.log(JSON.stringify({ level: "warn", ad_mail: String(e).slice(0, 200) })));
}
const pubOf = (env: Env, id: string) => env.DB.prepare("SELECT * FROM publications WHERE id = ?").bind(id).first<PublicationRow>();
const fmtDay = (d: string, lang: string) => new Intl.DateTimeFormat(lang, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${d}T12:00:00Z`));

// ---------------------------------------------------------------- lifecycle

type Session = { id: string; mode?: string; payment_status?: string; payment_intent?: string | null; metadata?: Record<string, string> | null };

/** Checkout paid → waiting for the creator's review (once, whether the webhook or the thank-you page sees it first). */
export async function recordAdPayment(env: Env, pa: PayoutAccountRow, s: Session) {
  const id = s.metadata?.nm_booking;
  if (s.mode !== "payment" || s.metadata?.nm_kind !== "ad" || !id || s.payment_status !== "paid") return null;
  const now = Date.now();
  const r = await env.DB.prepare("UPDATE ad_bookings SET status = 'pending_review', stripe_session = ?, stripe_payment_intent = ?, updated_at = ? WHERE id = ? AND account_id = ? AND status = 'pending_payment' AND stripe_payment_intent IS NULL").bind(s.id, s.payment_intent ?? null, now, id, pa.account_id).run();
  const b = await env.DB.prepare("SELECT * FROM ad_bookings WHERE id = ? AND account_id = ?").bind(id, pa.account_id).first<BookingRow>();
  if (!b && s.payment_intent) {
    // Paid after the hold was released (late async payment): the placement isn't held any more, so give it back.
    await creatorCall(env, pa, "POST", "/v1/refunds", { idempotency: `nm-ad-orphan-${id}`, body: { payment_intent: s.payment_intent, "metadata[nm_booking]": id } });
    return null;
  }
  if (!b || !r.meta.changes) return b;
  const pub = await pubOf(env, b.publication_id);
  if (!pub) return b;
  const t = adStrings(pub.language);
  const v = money(b.price_cents, b.currency, pub.language);
  const owner = await env.DB.prepare("SELECT email FROM accounts WHERE id = ?").bind(b.account_id).first<{ email: string }>();
  if (owner?.email) await mail(env, owner.email, t.newSubject(pub.name), `<p style="margin:0">${t.newBody(esc(b.advertiser_name), b.slot === "top" ? t.top : t.bottom, fmtDay(b.run_date, pub.language), esc(v))}</p><p style="margin:14px 0 0;padding:12px 14px;border:1px solid #e4e4e7;border-radius:10px"><strong>${esc(b.headline)}</strong><br>${esc(b.body)}<br><span style="color:#71717a">${esc(b.link_url)}</span></p>`, t.footer, "ad-review");
  await emit(env, b.account_id, "ad.booked", { publication_id: pub.id, booking_id: b.id, slot: b.slot, run_date: b.run_date, advertiser_name: b.advertiser_name, amount_cents: b.price_cents, currency: b.currency, created_at: new Date(now).toISOString() }).catch(() => {});
  await mail(env, b.advertiser_email, t.gotSubject(pub.name), `<p style="margin:0">${t.gotBody(esc(pub.name), fmtDay(b.run_date, pub.language))}</p>${btn(await reportUrl(env, b.id), t.open)}`, t.footer, "ad-received");
  return b;
}

export async function approveBooking(env: Env, b: BookingRow) {
  const r = await env.DB.prepare("UPDATE ad_bookings SET status = 'approved', updated_at = ? WHERE id = ? AND status = 'pending_review'").bind(Date.now(), b.id).run();
  if (!r.meta.changes) return false;
  const pub = await pubOf(env, b.publication_id);
  if (pub) {
    const t = adStrings(pub.language);
    await mail(env, b.advertiser_email, t.okSubject(pub.name), `<p style="margin:0">${t.okBody(esc(pub.name), fmtDay(b.run_date, pub.language))}</p>${btn(await reportUrl(env, b.id), t.open)}`, t.footer, "ad-approved");
  }
  return true;
}

/** Rejected by the creator, or past its deadline: full refund on the creator's Stripe, then tell the advertiser. */
export async function refundBooking(env: Env, b: BookingRow, status: "rejected" | "expired", reason: string | null) {
  const pa = await payoutAccount(env, b.account_id);
  if (!pa) throw new Error("stripe_not_connected");
  if (b.stripe_payment_intent) await creatorCall(env, pa, "POST", "/v1/refunds", { idempotency: `nm-ad-refund-${b.id}`, body: { payment_intent: b.stripe_payment_intent, "metadata[nm_booking]": b.id } });
  const r = await env.DB.prepare("UPDATE ad_bookings SET status = ?, reason = ?, updated_at = ? WHERE id = ? AND status IN ('pending_review', 'approved')").bind(status, reason, Date.now(), b.id).run();
  if (!r.meta.changes) return false;
  const pub = await pubOf(env, b.publication_id);
  if (pub) {
    const t = adStrings(pub.language);
    if (status === "rejected") await mail(env, b.advertiser_email, t.noSubject(pub.name), `<p style="margin:0">${t.noBody(esc(pub.name), esc(reason ?? ""))}</p>`, t.footer, "ad-rejected");
    else await mail(env, b.advertiser_email, t.expSubject(pub.name), `<p style="margin:0">${t.expBody(esc(pub.name))}</p>`, t.footer, "ad-expired");
  }
  return true;
}

/** A refund made straight in the Stripe Dashboard also cancels the booking. */
export async function applyAdRefund(env: Env, pa: PayoutAccountRow, charge: { payment_intent?: string | null; refunded?: boolean }) {
  if (!charge.payment_intent || !charge.refunded) return;
  await env.DB.prepare("UPDATE ad_bookings SET status = 'refunded', updated_at = ? WHERE stripe_payment_intent = ? AND account_id = ? AND status IN ('pending_review', 'approved')").bind(Date.now(), charge.payment_intent, pa.account_id).run();
}

/** Recipients, opens and unique clicks of a delivered ad. */
export async function bookingReport(env: Env, b: BookingRow) {
  const clicks = await env.DB.prepare("SELECT COUNT(*) AS n FROM ad_clicks WHERE booking_id = ?").bind(b.id).first<{ n: number }>();
  if (!b.broadcast_id) return { recipients: 0, delivered: 0, opens: 0, clicks: clicks?.n ?? 0, click_rate: null as number | null };
  const r = await env.DB.prepare(
    `SELECT (SELECT COUNT(*) FROM broadcast_recipients WHERE broadcast_id = ?1 AND email_id IS NOT NULL) AS sent,
            COUNT(DISTINCT CASE WHEN e.type = 'email.delivered' THEN e.email_id END) AS d,
            COUNT(DISTINCT CASE WHEN e.type = 'email.opened' AND e.machine != 1 THEN e.email_id END) AS o
       FROM email_events e JOIN broadcast_recipients r ON r.email_id = e.email_id WHERE r.broadcast_id = ?1`,
  ).bind(b.broadcast_id).first<{ sent: number; d: number; o: number }>();
  const delivered = r?.d || r?.sent || 0;
  return { recipients: r?.sent ?? 0, delivered, opens: r?.o ?? 0, clicks: clicks?.n ?? 0, click_rate: delivered ? (clicks?.n ?? 0) / delivered : null };
}

/**
 * Hourly housekeeping: drops unpaid checkouts after a day, refunds bookings the creator didn't review in 5 days or
 * that didn't go out within 14 days of their date, and e-mails the advertiser the report 3 days after delivery.
 */
export async function processAds(env: Env, now = Date.now()) {
  let n = 0;
  await env.DB.prepare("DELETE FROM ad_bookings WHERE status = 'pending_payment' AND created_at < ?").bind(now - 86_400_000).run();
  const stale = await env.DB.prepare("SELECT * FROM ad_bookings WHERE (status = 'pending_review' AND updated_at < ?) OR (status = 'approved' AND run_date < ?) LIMIT 50").bind(now - 5 * 86_400_000, addDays(today(now), -14)).all<BookingRow>();
  for (const b of stale.results) {
    try {
      if (await refundBooking(env, b, "expired", b.status === "pending_review" ? "not reviewed in 5 days" : "not sent within 14 days")) n++;
    } catch (e) {
      console.log(JSON.stringify({ level: "warn", ad_expire: String(e).slice(0, 200), booking: b.id }));
    }
  }
  const due = await env.DB.prepare("SELECT * FROM ad_bookings WHERE status = 'delivered' AND report_sent_at IS NULL AND delivered_at < ? LIMIT 50").bind(now - 3 * 86_400_000).all<BookingRow>();
  for (const b of due.results) {
    const pub = await pubOf(env, b.publication_id);
    await env.DB.prepare("UPDATE ad_bookings SET report_sent_at = ? WHERE id = ?").bind(now, b.id).run();
    if (!pub) continue;
    const t = adStrings(pub.language);
    const r = await bookingReport(env, b);
    await mail(env, b.advertiser_email, t.repSubject(pub.name), `<p style="margin:0">${t.repBody(esc(pub.name), r.recipients, r.opens, r.clicks)}</p>${btn(await reportUrl(env, b.id), t.open)}`, t.footer, "ad-report");
    n++;
  }
  return n;
}

export const mediaKitUrl = (env: Env, pub: PublicationRow) => `${siteUrl(env, pub)}/sponsor`;

// ---------------------------------------------------------------- media kit, booking and report pages (wording)

export const KIT = {
  en: {
    advertise: "Advertise",
    title: (n: string) => `Sponsor ${n}`,
    lead: (n: string) => `Put your brand in front of the readers of ${n}. Pay once, pick the date, and get a live report with opens and clicks.`,
    subscribers: "Subscribers",
    openRate: "Open rate",
    clickRate: "Click rate",
    sends: "Editions in the last 90 days",
    verified: (d: string) => `Numbers measured by NovaMail on ${d}, not typed by the newsletter.`,
    top: "Top of the e-mail",
    bottom: "Bottom of the e-mail",
    topHint: "The first thing readers see, above the content.",
    bottomHint: "After the content, for readers who read to the end.",
    about: "Who reads it",
    category: "Topic",
    rules: "Ads accepted",
    how: "How it works",
    steps: ["Fill in the ad and pick the first date it may go out.", "Pay by card. The money goes to the newsletter's own Stripe account.", "The newsletter approves it within 5 days, or you get a full refund automatically.", "It goes out in the first edition sent from that date on. You get a live report."],
    form: "Book your placement",
    slot: "Placement",
    date: "First date it may go out",
    taken: (d: string) => `Already booked: ${d}`,
    name: "Brand or company",
    email: "Your e-mail (for the receipt and the report)",
    headline: "Headline",
    body: "Ad text",
    cta: "Button text",
    link: "Link (https://…)",
    image: "Image link (optional, https://…)",
    pay: "Continue to payment",
    terms: "By paying you agree that the newsletter may reject the ad (full refund).",
    unavailable: "Sponsorships are not available right now. Please try again later.",
    badTitle: "Please check the form",
    bad: { slot: "Choose a placement that is on sale.", run_date: "Choose a valid date: from the earliest date shown, up to 6 months ahead.", advertiser_name: "Fill in the brand (up to 80 characters, no { }).", advertiser_email: "Type a valid e-mail.", headline: "Fill in the headline (up to 80 characters, no { }).", body: "Fill in the ad text (up to 400 characters, no { }).", cta: "Fill in the button text (up to 30 characters, no { }).", link_url: "The link must start with https://.", image_url: "The image link must start with https://.", taken: "That date was just booked for this placement. Please pick another one.", wait: "Too many attempts. Please try again in a minute." } as Record<string, string>,
    back: "Back",
    thanks: "Payment received!",
    thanksText: "Your ad is waiting for the newsletter's approval. We sent the receipt and the report link to your e-mail.",
    report: "Open the report",
    reportTitle: (n: string) => `Sponsorship report · ${n}`,
    status: { pending_payment: "Waiting for payment", pending_review: "Waiting for approval", approved: "Approved · goes out in the next edition", delivered: "Sent", rejected: "Not approved · refunded", refunded: "Refunded", expired: "Refunded (not sent in time)" } as Record<string, string>,
    sentOn: "Sent on",
    recipients: "Recipients",
    opens: "Unique opens",
    clicks: "Unique clicks",
    ctr: "Click rate",
    note: "Opens by mail-privacy robots are not counted. Numbers update live.",
    directory: "Newsletters that accept sponsors",
    directoryLead: "Book a placement directly with the creator. Real audience numbers, payment on the creator's own Stripe, refund if not approved.",
    from: "from",
  },
  "pt-BR": {
    advertise: "Anuncie",
    title: (n: string) => `Patrocine ${n}`,
    lead: (n: string) => `Coloque sua marca na frente dos leitores de ${n}. Pague uma vez, escolha a data e receba um relatório ao vivo com aberturas e cliques.`,
    subscribers: "Assinantes",
    openRate: "Taxa de abertura",
    clickRate: "Taxa de cliques",
    sends: "Edições nos últimos 90 dias",
    verified: (d: string) => `Números medidos pelo NovaMail em ${d}, não digitados pela newsletter.`,
    top: "Topo do e-mail",
    bottom: "Rodapé do e-mail",
    topHint: "A primeira coisa que o leitor vê, antes do conteúdo.",
    bottomHint: "Depois do conteúdo, para quem lê até o fim.",
    about: "Quem lê",
    category: "Assunto",
    rules: "Anúncios aceitos",
    how: "Como funciona",
    steps: ["Preencha o anúncio e escolha a primeira data em que ele pode sair.", "Pague no cartão. O dinheiro vai direto para a conta Stripe da própria newsletter.", "A newsletter aprova em até 5 dias; se não aprovar, o valor volta sozinho para você.", "Ele sai na primeira edição enviada a partir dessa data. Você recebe um relatório ao vivo."],
    form: "Reserve seu espaço",
    slot: "Espaço",
    date: "Primeira data em que pode sair",
    taken: (d: string) => `Já reservadas: ${d}`,
    name: "Marca ou empresa",
    email: "Seu e-mail (para o recibo e o relatório)",
    headline: "Título",
    body: "Texto do anúncio",
    cta: "Texto do botão",
    link: "Link (https://…)",
    image: "Link da imagem (opcional, https://…)",
    pay: "Ir para o pagamento",
    terms: "Ao pagar, você concorda que a newsletter pode recusar o anúncio (com reembolso total).",
    unavailable: "Os patrocínios não estão disponíveis agora. Tente de novo mais tarde.",
    badTitle: "Confira o formulário",
    bad: { slot: "Escolha um espaço que esteja à venda.", run_date: "Escolha uma data válida: a partir da primeira data mostrada, até 6 meses à frente.", advertiser_name: "Preencha a marca (até 80 caracteres, sem { }).", advertiser_email: "Digite um e-mail válido.", headline: "Preencha o título (até 80 caracteres, sem { }).", body: "Preencha o texto do anúncio (até 400 caracteres, sem { }).", cta: "Preencha o texto do botão (até 30 caracteres, sem { }).", link_url: "O link precisa começar com https://.", image_url: "O link da imagem precisa começar com https://.", taken: "Essa data acabou de ser reservada neste espaço. Escolha outra.", wait: "Muitas tentativas. Tente de novo em um minuto." } as Record<string, string>,
    back: "Voltar",
    thanks: "Pagamento recebido!",
    thanksText: "Seu anúncio está aguardando a aprovação da newsletter. Mandamos o recibo e o link do relatório para o seu e-mail.",
    report: "Abrir o relatório",
    reportTitle: (n: string) => `Relatório do patrocínio · ${n}`,
    status: { pending_payment: "Aguardando pagamento", pending_review: "Aguardando aprovação", approved: "Aprovado · sai na próxima edição", delivered: "Enviado", rejected: "Não aprovado · reembolsado", refunded: "Reembolsado", expired: "Reembolsado (não saiu a tempo)" } as Record<string, string>,
    sentOn: "Enviado em",
    recipients: "Destinatários",
    opens: "Aberturas únicas",
    clicks: "Cliques únicos",
    ctr: "Taxa de cliques",
    note: "Aberturas feitas por robôs de privacidade de e-mail não entram na conta. Os números se atualizam ao vivo.",
    directory: "Newsletters que aceitam patrocínio",
    directoryLead: "Reserve um espaço direto com o criador. Números reais de audiência, pagamento na Stripe do próprio criador e reembolso se não for aprovado.",
    from: "a partir de",
  },
  es: {
    advertise: "Anúnciate",
    title: (n: string) => `Patrocina ${n}`,
    lead: (n: string) => `Pon tu marca frente a los lectores de ${n}. Paga una vez, elige la fecha y recibe un informe en vivo con aperturas y clics.`,
    subscribers: "Suscriptores",
    openRate: "Tasa de apertura",
    clickRate: "Tasa de clics",
    sends: "Ediciones en los últimos 90 días",
    verified: (d: string) => `Cifras medidas por NovaMail el ${d}, no escritas por el boletín.`,
    top: "Parte superior del correo",
    bottom: "Parte inferior del correo",
    topHint: "Lo primero que ve el lector, antes del contenido.",
    bottomHint: "Después del contenido, para quien lee hasta el final.",
    about: "Quién lo lee",
    category: "Tema",
    rules: "Anuncios aceptados",
    how: "Cómo funciona",
    steps: ["Completa el anuncio y elige la primera fecha en que puede salir.", "Paga con tarjeta. El dinero va directo a la cuenta Stripe del propio boletín.", "El boletín lo aprueba en hasta 5 días; si no, recibes el reembolso automáticamente.", "Sale en la primera edición enviada a partir de esa fecha. Recibes un informe en vivo."],
    form: "Reserva tu espacio",
    slot: "Espacio",
    date: "Primera fecha en que puede salir",
    taken: (d: string) => `Ya reservadas: ${d}`,
    name: "Marca o empresa",
    email: "Tu correo (para el recibo y el informe)",
    headline: "Título",
    body: "Texto del anuncio",
    cta: "Texto del botón",
    link: "Enlace (https://…)",
    image: "Enlace de la imagen (opcional, https://…)",
    pay: "Ir al pago",
    terms: "Al pagar aceptas que el boletín puede rechazar el anuncio (con reembolso total).",
    unavailable: "Los patrocinios no están disponibles ahora. Inténtalo más tarde.",
    badTitle: "Revisa el formulario",
    bad: { slot: "Elige un espacio que esté a la venta.", run_date: "Elige una fecha válida: desde la primera fecha mostrada, hasta 6 meses adelante.", advertiser_name: "Completa la marca (hasta 80 caracteres, sin { }).", advertiser_email: "Escribe un correo válido.", headline: "Completa el título (hasta 80 caracteres, sin { }).", body: "Completa el texto del anuncio (hasta 400 caracteres, sin { }).", cta: "Completa el texto del botón (hasta 30 caracteres, sin { }).", link_url: "El enlace debe empezar con https://.", image_url: "El enlace de la imagen debe empezar con https://.", taken: "Esa fecha se acaba de reservar en este espacio. Elige otra.", wait: "Demasiados intentos. Inténtalo de nuevo en un minuto." } as Record<string, string>,
    back: "Volver",
    thanks: "¡Pago recibido!",
    thanksText: "Tu anuncio espera la aprobación del boletín. Enviamos el recibo y el enlace del informe a tu correo.",
    report: "Abrir el informe",
    reportTitle: (n: string) => `Informe del patrocinio · ${n}`,
    status: { pending_payment: "Esperando el pago", pending_review: "Esperando aprobación", approved: "Aprobado · sale en la próxima edición", delivered: "Enviado", rejected: "No aprobado · reembolsado", refunded: "Reembolsado", expired: "Reembolsado (no salió a tiempo)" } as Record<string, string>,
    sentOn: "Enviado el",
    recipients: "Destinatarios",
    opens: "Aperturas únicas",
    clicks: "Clics únicos",
    ctr: "Tasa de clics",
    note: "Las aperturas de robots de privacidad del correo no se cuentan. Las cifras se actualizan en vivo.",
    directory: "Boletines que aceptan patrocinio",
    directoryLead: "Reserva un espacio directo con el creador. Cifras reales de audiencia, pago en la Stripe del propio creador y reembolso si no se aprueba.",
    from: "desde",
  },
} as const;
export const kitStrings = (lang: string) => KIT[(lang in KIT ? lang : "en") as keyof typeof KIT];
export const pct = (x: number | null | undefined) => (x == null ? "—" : `${(x * 100).toFixed(x < 0.1 ? 1 : 0)}%`);
