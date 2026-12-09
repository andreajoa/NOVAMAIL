// Phase 5b: Boosts — paid growth between newsletters, with direct payment.
//
// The GROWER (wants subscribers) publishes an offer: a price per new subscriber. A PARTNER applies for a number of
// subscribers. When the grower approves, they pay quantity × price up front on the PARTNER's own Stripe account
// (0% NovaMail fee). The partner then recommends the grower on its website, right after its sign-up form and in its
// e-mails ({{boosts}}). A subscriber counts only if they are new to the grower, confirm by e-mail and are still
// subscribed 7 days later. When the quantity is delivered the boost ends; whatever isn't delivered by the deadline
// (or when either side stops early) is refunded from the partner's Stripe automatically.
import type { Env } from "../env";
import { base64url, safeEqual } from "./crypto";
import { emit } from "./events";
import { shortId } from "./growth";
import { creatorCall, money, payoutAccount, type PayoutAccountRow } from "./monetize";
import { layout, sendSystemEmail } from "./system-mail";
import { siteUrl, type PublicationRow } from "../routes/publications";

export const MATURE_MS = 7 * 86_400_000;
export const BOOST_DAYS = 60;
export const MIN_QUANTITY = 10;
export const MAX_QUANTITY = 5000;
export const MIN_CPA_CENTS = 50;

export interface BoostOfferRow {
  id: string;
  account_id: string;
  publication_id: string;
  enabled: number;
  currency: string;
  cpa_cents: number;
  max_per_partner: number;
  pitch: string | null;
  blurb: string | null;
  created_at: number;
  updated_at: number;
}

export interface BoostRow {
  id: string;
  offer_id: string;
  grower_account_id: string;
  grower_pub_id: string;
  partner_account_id: string;
  partner_pub_id: string;
  currency: string;
  cpa_cents: number;
  quantity: number;
  amount_cents: number;
  status: string;
  message: string | null;
  reason: string | null;
  rec_id: string | null;
  rec_created: number;
  stripe_session: string | null;
  stripe_payment_intent: string | null;
  activated_at: number | null;
  ends_at: number | null;
  delivered: number;
  pending: number;
  refunded_cents: number;
  closed_at: number | null;
  created_at: number;
  updated_at: number;
}

/** Statuses in which the partner holds the money and the boost is running. */
export const RUNNING = ["active", "filled"];
/** Statuses that still block a new application from the same partner to the same offer. */
export const OPEN = ["applied", "pending_payment", "active", "filled"];

export const offerFor = (env: Env, pubId: string) => env.DB.prepare("SELECT * FROM boost_offers WHERE publication_id = ?").bind(pubId).first<BoostOfferRow>();
export const getBoost = (env: Env, id: string) => env.DB.prepare("SELECT * FROM boosts WHERE id = ?").bind(id).first<BoostRow>();
const pubOf = (env: Env, id: string) => env.DB.prepare("SELECT * FROM publications WHERE id = ?").bind(id).first<PublicationRow>();
const ownerEmail = (env: Env, accountId: string) => env.DB.prepare("SELECT email FROM accounts WHERE id = ?").bind(accountId).first<{ email: string }>().then((r) => r?.email ?? null);
/** The partner can take payments on its own Stripe account. */
export const stripeReady = (pa: PayoutAccountRow | null): pa is PayoutAccountRow => !!pa?.charges_enabled && !!pa.webhook_id;

// ---------------------------------------------------------------- counting

/** New subscribers this boost brought: confirmed after it started, still subscribed, and new to the grower's list. */
export async function countBoost(env: Env, b: BoostRow, now = Date.now()) {
  if (!b.rec_id || !b.activated_at) return { good: 0, matured: 0 };
  const grower = await pubOf(env, b.grower_pub_id);
  if (!grower) return { good: 0, matured: 0 };
  const r = await env.DB.prepare(
    `SELECT COUNT(*) AS good, COALESCE(SUM(CASE WHEN s.confirmed_at <= ? THEN 1 ELSE 0 END), 0) AS matured
       FROM recommendation_signups s JOIN contacts c ON c.audience_id = ? AND c.email = s.email
      WHERE s.recommendation_id = ? AND s.status = 'confirmed' AND s.confirmed_at >= ? AND c.unsubscribed = 0 AND c.created_at >= ?`,
  ).bind(now - MATURE_MS, grower.audience_id, b.rec_id, b.activated_at, b.activated_at - 60_000).first<{ good: number; matured: number }>();
  return { good: r?.good ?? 0, matured: r?.matured ?? 0 };
}

/**
 * Re-counts a running boost and moves it on: delivered → completed; enough people still inside the 7-day check →
 * "filled" (no longer shown, so the partner doesn't send more than was bought); someone left → shown again.
 */
export async function recountBoost(env: Env, b: BoostRow, now = Date.now()) {
  if (!RUNNING.includes(b.status)) return b;
  const { good, matured } = await countBoost(env, b, now);
  const delivered = Math.min(matured, b.quantity);
  const pending = Math.max(0, Math.min(good, b.quantity) - delivered);
  if (matured >= b.quantity) return finishBoost(env, b, "completed", null, now);
  const status = good >= b.quantity ? "filled" : "active";
  await env.DB.prepare("UPDATE boosts SET delivered = ?, pending = ?, status = ?, updated_at = ? WHERE id = ? AND status IN ('active', 'filled')").bind(delivered, pending, status, now, b.id).run();
  return { ...b, delivered, pending, status };
}

/** Called when someone confirms a subscription that came through a recommendation. */
export async function onRecommendationConfirmed(env: Env, recId: string) {
  const rows = await env.DB.prepare("SELECT * FROM boosts WHERE rec_id = ? AND status IN ('active', 'filled')").bind(recId).all<BoostRow>();
  for (const b of rows.results) await recountBoost(env, b);
}

// ---------------------------------------------------------------- lifecycle

type Session = { id: string; mode?: string; payment_status?: string; payment_intent?: string | null; metadata?: Record<string, string> | null };

/** The grower paid on the partner's Stripe: the partner starts recommending the grower. Runs once. */
export async function activateBoost(env: Env, pa: PayoutAccountRow, s: Session, now = Date.now()) {
  const id = s.metadata?.nm_boost;
  if (s.mode !== "payment" || s.metadata?.nm_kind !== "boost" || !id || s.payment_status !== "paid") return null;
  const b = await env.DB.prepare("SELECT * FROM boosts WHERE id = ? AND partner_account_id = ?").bind(id, pa.account_id).first<BoostRow>();
  if (!b) return null;
  if (b.status !== "pending_payment") {
    // Paid twice, or after it was withdrawn: give this payment back.
    if (s.payment_intent && s.payment_intent !== b.stripe_payment_intent) {
      await creatorCall(env, pa, "POST", "/v1/refunds", { idempotency: `nm-boost-dup-${s.payment_intent}`, body: { payment_intent: s.payment_intent, "metadata[nm_boost]": b.id } });
    }
    return b;
  }
  const claim = await env.DB.prepare("UPDATE boosts SET status = 'active', stripe_session = ?, stripe_payment_intent = ?, activated_at = ?, ends_at = ?, updated_at = ? WHERE id = ? AND status = 'pending_payment'")
    .bind(s.id, s.payment_intent ?? null, now, now + BOOST_DAYS * 86_400_000, now, b.id).run();
  if (!claim.meta.changes) return getBoost(env, b.id);
  // The partner recommends the grower (reusing a recommendation the partner already had, if any).
  const offer = await env.DB.prepare("SELECT * FROM boost_offers WHERE id = ?").bind(b.offer_id).first<BoostOfferRow>();
  const existing = await env.DB.prepare("SELECT id FROM recommendations WHERE publication_id = ? AND recommended_id = ?").bind(b.partner_pub_id, b.grower_pub_id).first<{ id: string }>();
  let recId = existing?.id ?? null;
  let created = 0;
  if (!recId) {
    recId = `rec_${shortId(12)}`;
    await env.DB.prepare("INSERT INTO recommendations (id, account_id, publication_id, recommended_id, blurb, position, created_at) VALUES (?,?,?,?,?, -1, ?)").bind(recId, b.partner_account_id, b.partner_pub_id, b.grower_pub_id, offer?.blurb ?? null, now).run();
    created = 1;
  }
  await env.DB.prepare("UPDATE boosts SET rec_id = ?, rec_created = ? WHERE id = ?").bind(recId, created, b.id).run();
  const cur = (await getBoost(env, b.id))!;
  await notify(env, cur, "active");
  await emit(env, b.grower_account_id, "boost.activated", { boost_id: b.id, publication_id: b.grower_pub_id, partner_publication_id: b.partner_pub_id, quantity: b.quantity, amount_cents: b.amount_cents, currency: b.currency });
  await emit(env, b.partner_account_id, "boost.activated", { boost_id: b.id, publication_id: b.partner_pub_id, grower_publication_id: b.grower_pub_id, quantity: b.quantity, amount_cents: b.amount_cents, currency: b.currency });
  return cur;
}

async function dropRecommendation(env: Env, b: BoostRow) {
  if (b.rec_created && b.rec_id) await env.DB.prepare("DELETE FROM recommendations WHERE id = ? AND publication_id = ?").bind(b.rec_id, b.partner_pub_id).run();
}

/**
 * Ends a running boost. "completed": everything was delivered. "expired" (deadline) / "canceled" (either side
 * stopped it): everyone still subscribed counts, and the rest is refunded from the partner's Stripe.
 */
export async function finishBoost(env: Env, b: BoostRow, status: "completed" | "expired" | "canceled", reason: string | null, now = Date.now()) {
  const { good, matured } = await countBoost(env, b, now);
  const delivered = Math.min(status === "completed" ? matured : good, b.quantity);
  const refund = status === "completed" ? 0 : (b.quantity - delivered) * b.cpa_cents;
  if (refund > 0 && b.stripe_payment_intent) {
    const pa = await payoutAccount(env, b.partner_account_id);
    if (!pa) throw new Error("partner_stripe_not_connected");
    await creatorCall(env, pa, "POST", "/v1/refunds", { idempotency: `nm-boost-refund-${b.id}`, body: { payment_intent: b.stripe_payment_intent, amount: refund, "metadata[nm_boost]": b.id } });
  }
  const r = await env.DB.prepare("UPDATE boosts SET status = ?, reason = ?, delivered = ?, pending = 0, refunded_cents = refunded_cents + ?, closed_at = ?, updated_at = ? WHERE id = ? AND status IN ('active', 'filled')")
    .bind(status, reason, delivered, refund, now, now, b.id).run();
  if (!r.meta.changes) return (await getBoost(env, b.id)) ?? b;
  await dropRecommendation(env, b);
  const cur = (await getBoost(env, b.id))!;
  await notify(env, cur, status);
  if (status === "completed") {
    await emit(env, b.grower_account_id, "boost.completed", { boost_id: b.id, publication_id: b.grower_pub_id, partner_publication_id: b.partner_pub_id, delivered, quantity: b.quantity });
    await emit(env, b.partner_account_id, "boost.completed", { boost_id: b.id, publication_id: b.partner_pub_id, grower_publication_id: b.grower_pub_id, delivered, quantity: b.quantity });
  }
  return cur;
}

/** A refund of the whole payment made straight in the partner's Stripe Dashboard stops the boost. */
export async function applyBoostRefund(env: Env, pa: PayoutAccountRow, charge: { payment_intent?: string | null; refunded?: boolean; amount_refunded?: number }) {
  if (!charge.payment_intent || !charge.refunded) return;
  const b = await env.DB.prepare("SELECT * FROM boosts WHERE stripe_payment_intent = ? AND partner_account_id = ? AND status IN ('active', 'filled')").bind(charge.payment_intent, pa.account_id).first<BoostRow>();
  if (!b) return;
  const now = Date.now();
  await env.DB.prepare("UPDATE boosts SET status = 'canceled', reason = 'refunded in Stripe', refunded_cents = ?, closed_at = ?, updated_at = ? WHERE id = ?").bind(charge.amount_refunded ?? b.amount_cents, now, now, b.id).run();
  await dropRecommendation(env, b);
}

/**
 * Hourly: re-counts running boosts (the 7-day check, people who left), ends those past their deadline with a refund
 * of what wasn't delivered, and closes applications nobody answered (14 days) or approvals nobody paid (7 days).
 */
export async function processBoosts(env: Env, now = Date.now()) {
  let n = 0;
  const running = await env.DB.prepare("SELECT * FROM boosts WHERE status IN ('active', 'filled') ORDER BY updated_at LIMIT 200").all<BoostRow>();
  for (const b of running.results) {
    try {
      if (b.ends_at && b.ends_at < now) {
        await finishBoost(env, b, "expired", "deadline", now);
        n++;
      } else {
        const after = await recountBoost(env, b, now);
        if (after.status !== b.status) n++;
      }
    } catch (e) {
      console.log(JSON.stringify({ level: "warn", boost: b.id, error: String(e).slice(0, 200) }));
    }
  }
  const stale = await env.DB.prepare("UPDATE boosts SET status = 'withdrawn', reason = CASE status WHEN 'applied' THEN 'not answered in 14 days' ELSE 'not paid in 7 days' END, closed_at = ?, updated_at = ? WHERE (status = 'applied' AND created_at < ?) OR (status = 'pending_payment' AND updated_at < ?)")
    .bind(now, now, now - 14 * 86_400_000, now - 7 * 86_400_000).run();
  return n + (stale.meta.changes ?? 0);
}

// ---------------------------------------------------------------- e-mails

const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);
type L = "en" | "pt-BR" | "es";
const lg = (l: string | null | undefined): L => (l === "pt-BR" || l === "es" ? l : "en");

const M = {
  en: {
    applied: (p: string, g: string, q: number, v: string) => [`${p} wants to boost ${g}`, `<strong>${p}</strong> applied to recommend <strong>${g}</strong> and bring you <strong>${q} new subscribers</strong> for ${v}. Approve it in NovaMail (Boosts) and pay to start. Only people who confirm by e-mail and stay subscribed for 7 days count; anything not delivered in ${BOOST_DAYS} days is refunded.`],
    approved: (g: string) => [`${g} approved your Boost`, `<strong>${g}</strong> approved your application. As soon as they pay, the money goes to your Stripe account and the recommendation starts showing on your website and in your e-mails.`],
    rejected: (g: string, r: string) => [`${g} didn't approve your Boost`, `<strong>${g}</strong> didn't approve your application${r ? `: “${r}”` : "."} You can apply to other offers in NovaMail (Boosts).`],
    activeP: (g: string, q: number, v: string) => [`Boost started: ${v} received`, `The payment of <strong>${v}</strong> is in your Stripe account. Your website, sign-up page and e-mails with {{boosts}} now recommend <strong>${g}</strong> until ${q} new subscribers are delivered.`],
    activeG: (p: string, q: number) => [`Your Boost on ${p} is live`, `<strong>${p}</strong> is now recommending your newsletter. We'll count each new subscriber who confirms and stays for 7 days, up to ${q}.`],
    completed: (q: number, other: string) => [`Boost completed: ${q} subscribers delivered`, `The Boost with <strong>${other}</strong> delivered all <strong>${q}</strong> new subscribers and has ended.`],
    ended: (d: number, q: number, other: string, v: string) => [`Boost ended: ${d} of ${q} delivered`, `The Boost with <strong>${other}</strong> ended with <strong>${d} of ${q}</strong> subscribers delivered.${v ? ` ${v} for the rest was refunded automatically.` : ""}`],
    footer: "A notice about Boosts on NovaMail.",
  },
  "pt-BR": {
    applied: (p: string, g: string, q: number, v: string) => [`${p} quer impulsionar ${g}`, `<strong>${p}</strong> se candidatou para recomendar <strong>${g}</strong> e trazer <strong>${q} assinantes novos</strong> por ${v}. Aprove no NovaMail (Boosts) e pague para começar. Só contam pessoas que confirmam pelo e-mail e continuam inscritas por 7 dias; o que não for entregue em ${BOOST_DAYS} dias é devolvido.`],
    approved: (g: string) => [`${g} aprovou seu Boost`, `<strong>${g}</strong> aprovou sua candidatura. Assim que pagar, o dinheiro cai na sua conta Stripe e a recomendação passa a aparecer no seu site e nos seus e-mails.`],
    rejected: (g: string, r: string) => [`${g} não aprovou seu Boost`, `<strong>${g}</strong> não aprovou sua candidatura${r ? `: “${r}”` : "."} Você pode se candidatar a outras ofertas no NovaMail (Boosts).`],
    activeP: (g: string, q: number, v: string) => [`Boost começou: ${v} recebidos`, `O pagamento de <strong>${v}</strong> está na sua conta Stripe. Seu site, a página depois da inscrição e os e-mails com {{boosts}} agora recomendam <strong>${g}</strong> até entregar ${q} assinantes novos.`],
    activeG: (p: string, q: number) => [`Seu Boost em ${p} está no ar`, `<strong>${p}</strong> já está recomendando sua newsletter. Contamos cada assinante novo que confirma e continua inscrito por 7 dias, até ${q}.`],
    completed: (q: number, other: string) => [`Boost concluído: ${q} assinantes entregues`, `O Boost com <strong>${other}</strong> entregou os <strong>${q}</strong> assinantes novos e foi encerrado.`],
    ended: (d: number, q: number, other: string, v: string) => [`Boost encerrado: ${d} de ${q} entregues`, `O Boost com <strong>${other}</strong> terminou com <strong>${d} de ${q}</strong> assinantes entregues.${v ? ` ${v} do restante foram devolvidos automaticamente.` : ""}`],
    footer: "Aviso de Boosts do NovaMail.",
  },
  es: {
    applied: (p: string, g: string, q: number, v: string) => [`${p} quiere impulsar ${g}`, `<strong>${p}</strong> se postuló para recomendar <strong>${g}</strong> y traerte <strong>${q} suscriptores nuevos</strong> por ${v}. Apruébalo en NovaMail (Boosts) y paga para empezar. Solo cuentan personas que confirman por correo y siguen suscritas 7 días; lo que no se entregue en ${BOOST_DAYS} días se reembolsa.`],
    approved: (g: string) => [`${g} aprobó tu Boost`, `<strong>${g}</strong> aprobó tu postulación. En cuanto pague, el dinero llega a tu cuenta Stripe y la recomendación aparece en tu sitio y en tus correos.`],
    rejected: (g: string, r: string) => [`${g} no aprobó tu Boost`, `<strong>${g}</strong> no aprobó tu postulación${r ? `: “${r}”` : "."} Puedes postularte a otras ofertas en NovaMail (Boosts).`],
    activeP: (g: string, q: number, v: string) => [`Boost iniciado: ${v} recibidos`, `El pago de <strong>${v}</strong> está en tu cuenta Stripe. Tu sitio, la página tras la suscripción y los correos con {{boosts}} ahora recomiendan <strong>${g}</strong> hasta entregar ${q} suscriptores nuevos.`],
    activeG: (p: string, q: number) => [`Tu Boost en ${p} está activo`, `<strong>${p}</strong> ya recomienda tu boletín. Contamos cada suscriptor nuevo que confirma y sigue 7 días, hasta ${q}.`],
    completed: (q: number, other: string) => [`Boost completado: ${q} suscriptores entregados`, `El Boost con <strong>${other}</strong> entregó los <strong>${q}</strong> suscriptores nuevos y terminó.`],
    ended: (d: number, q: number, other: string, v: string) => [`Boost terminado: ${d} de ${q} entregados`, `El Boost con <strong>${other}</strong> terminó con <strong>${d} de ${q}</strong> suscriptores entregados.${v ? ` ${v} del resto se reembolsaron automáticamente.` : ""}`],
    footer: "Aviso de Boosts de NovaMail.",
  },
} as const;

async function mail(env: Env, accountId: string, lang: string, pair: readonly string[], category: string) {
  const to = await ownerEmail(env, accountId);
  if (!to) return;
  const [subject, body] = pair as [string, string];
  const footer = M[lg(lang)].footer;
  await sendSystemEmail(env, to, { subject, text: body.replace(/<[^>]+>/g, ""), html: layout({ preheader: subject, title: subject, body: `<p style="margin:0">${body}</p>`, footer }) }, category).catch((e) => console.log(JSON.stringify({ level: "warn", boost_mail: String(e).slice(0, 200) })));
}

/** E-mails the owners of both newsletters about a step of the boost. */
export async function notify(env: Env, b: BoostRow, step: "applied" | "approved" | "rejected" | "active" | "completed" | "expired" | "canceled") {
  const [g, p] = await Promise.all([pubOf(env, b.grower_pub_id), pubOf(env, b.partner_pub_id)]);
  if (!g || !p) return;
  const gl = M[lg(g.language)];
  const pl = M[lg(p.language)];
  const gn = esc(g.name);
  const pn = esc(p.name);
  if (step === "applied") return mail(env, b.grower_account_id, g.language, gl.applied(pn, gn, b.quantity, esc(money(b.amount_cents, b.currency, g.language))), "boost");
  if (step === "approved") return mail(env, b.partner_account_id, p.language, pl.approved(gn), "boost");
  if (step === "rejected") return mail(env, b.partner_account_id, p.language, pl.rejected(gn, esc(b.reason ?? "")), "boost");
  if (step === "active") {
    await mail(env, b.partner_account_id, p.language, pl.activeP(gn, b.quantity, esc(money(b.amount_cents, b.currency, p.language))), "boost");
    return mail(env, b.grower_account_id, g.language, gl.activeG(pn, b.quantity), "boost");
  }
  if (step === "completed") {
    await mail(env, b.grower_account_id, g.language, gl.completed(b.quantity, pn), "boost");
    return mail(env, b.partner_account_id, p.language, pl.completed(b.quantity, gn), "boost");
  }
  await mail(env, b.grower_account_id, g.language, gl.ended(b.delivered, b.quantity, pn, b.refunded_cents ? esc(money(b.refunded_cents, b.currency, g.language)) : ""), "boost");
  return mail(env, b.partner_account_id, p.language, pl.ended(b.delivered, b.quantity, gn, b.refunded_cents ? esc(money(b.refunded_cents, b.currency, p.language)) : ""), "boost");
}

// ---------------------------------------------------------------- {{boosts}} in the partner's e-mails

const enc = new TextEncoder();
async function mac(env: Env, msg: string) {
  const key = await crypto.subtle.importKey("raw", enc.encode(`${env.ENCRYPTION_KEY}:boostlink`), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return base64url(new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(msg))).slice(0, 12));
}
/** Personal one-click link: the reader's e-mail is known, so subscribing is one tap (still confirmed by e-mail). */
export const boostLink = async (env: Env, boostId: string, contactId: string) => `${env.PUBLIC_URL.replace(/\/$/, "")}/g/boost/${boostId}/${contactId}.${await mac(env, `${boostId}:${contactId}`)}`;
export async function readBoostLink(env: Env, boostId: string, rid: string) {
  const [contact, sig] = rid.split(".");
  if (!contact || !sig || !safeEqual(sig, await mac(env, `${boostId}:${contact}`))) return null;
  return contact;
}

export type BoostCard = { boost: BoostRow; grower: PublicationRow; blurb: string | null };

/** Boosts a partner is running right now (shown in its e-mails). */
export async function liveBoostsOf(env: Env, partnerPubId: string): Promise<BoostCard[]> {
  const rows = await env.DB.prepare(
    `SELECT b.*, o.blurb AS offer_blurb FROM boosts b JOIN boost_offers o ON o.id = b.offer_id WHERE b.partner_pub_id = ? AND b.status = 'active' ORDER BY b.activated_at LIMIT 3`,
  ).bind(partnerPubId).all<BoostRow & { offer_blurb: string | null }>();
  const out: BoostCard[] = [];
  for (const b of rows.results) {
    const g = await pubOf(env, b.grower_pub_id);
    if (g && g.status === "active" && g.form_id) out.push({ boost: b, grower: g, blurb: b.offer_blurb });
  }
  return out;
}

const TITLE: Record<L, string> = { en: "Newsletters we recommend", "pt-BR": "Newsletters que recomendamos", es: "Boletines que recomendamos" };
const CTA: Record<L, string> = { en: "Subscribe", "pt-BR": "Assinar", es: "Suscribirme" };

export async function boostsBlock(env: Env, cards: BoostCard[], contactId: string, lang: string, accent: string) {
  if (!cards.length) return { html: "", text: "" };
  const l = lg(lang);
  const ac = /^#[0-9a-fA-F]{3,8}$/.test(accent) ? accent : "#18181b";
  let rows = "";
  let text = `\n— ${TITLE[l]} —\n`;
  for (const c of cards) {
    const href = await boostLink(env, c.boost.id, contactId);
    const desc = c.blurb || c.grower.tagline || "";
    rows += `<tr><td style="padding:10px 0;border-top:1px solid #e4e4e7"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>${c.grower.logo_url ? `<td width="52" valign="top"><img src="${esc(c.grower.logo_url)}" alt="" width="40" height="40" style="display:block;border-radius:10px;border:0"></td>` : ""}<td valign="top" style="font-size:15px;line-height:1.45"><b>${esc(c.grower.name)}</b>${desc ? `<br><span style="color:#52525b">${esc(desc)}</span>` : ""}</td><td width="110" align="right" valign="middle"><a href="${esc(href)}" style="display:inline-block;background:${ac};color:#ffffff;text-decoration:none;border-radius:8px;padding:8px 12px;font-size:13px;font-weight:600">${CTA[l]}</a></td></tr></table></td></tr>`;
    text += `${c.grower.name}${desc ? ` — ${desc}` : ""}\n${CTA[l]}: ${href}\n`;
  }
  const html = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:20px 0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#18181b"><tr><td style="padding:0 0 6px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#71717a">${TITLE[l]}</td></tr>${rows}</table>`;
  return { html, text };
}

export const boostSiteUrl = (env: Env, pub: PublicationRow) => siteUrl(env, pub);
