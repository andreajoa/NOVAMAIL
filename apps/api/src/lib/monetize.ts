// Paid newsletters at 0% platform fee, on the creator's OWN regular Stripe account (no Stripe Connect):
// the creator pastes a Stripe secret or restricted key, every call below runs with that key, and NovaMail
// creates a webhook endpoint on that account. The money goes straight to the creator; Stripe fees, refunds
// and disputes are theirs. NovaMail never touches the money.
import type { Env } from "../env";
import { base64url, b64decode, open, safeEqual, seal, uuidv7 } from "./crypto";
import { emit } from "./events";
import { applyTags, onAudienceJoin } from "../routes/funnels";
import { layout, sendSystemEmail } from "./system-mail";

/** Pinned so request/response shapes (and webhook payloads) never change under us. */
export const STRIPE_VERSION = "2024-06-20";
const STRIPE = "https://api.stripe.com";

export class StripeError extends Error {
  constructor(readonly status: number, readonly code: string | undefined, message: string) {
    super(message);
  }
}

type Params = Record<string, string | number | boolean | null | undefined>;
const form = (p: Params) =>
  Object.entries(p)
    .filter(([, v]) => v !== undefined && v !== null)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join("&");

/** Raw Stripe REST call with the given secret/restricted key. */
export async function stripeCall<T = any>(key: string, method: "GET" | "POST" | "DELETE", path: string, opts: { body?: Params; idempotency?: string } = {}): Promise<T> {
  const qs = method === "GET" && opts.body ? `?${form(opts.body)}` : "";
  const res = await fetch(`${STRIPE}${path}${qs}`, {
    method,
    headers: {
      authorization: `Bearer ${key}`,
      "content-type": "application/x-www-form-urlencoded",
      "stripe-version": STRIPE_VERSION,
      ...(opts.idempotency ? { "idempotency-key": opts.idempotency } : {}),
    },
    body: method !== "GET" && opts.body ? form(opts.body) : undefined,
  });
  const j = (await res.json().catch(() => ({}))) as T & { error?: { message?: string; code?: string } };
  if (!res.ok) throw new StripeError(res.status, j.error?.code, j.error?.message ?? `Stripe ${res.status}`);
  return j;
}

// ---------------------------------------------------------------- the creator's Stripe account

export interface PayoutAccountRow {
  account_id: string;
  stripe_account: string | null;
  country: string | null;
  default_currency: string | null;
  charges_enabled: number;
  payouts_enabled: number;
  details_submitted: number;
  requirements: string;
  portal_config: string | null;
  secret_key: string | null;
  key_hint: string | null;
  livemode: number;
  webhook_id: string | null;
  webhook_secret: string | null;
  display_name: string | null;
  created_at: number;
  updated_at: number;
}

/** The NovaMail account's Stripe connection, only when it holds a usable key. */
export const payoutAccount = (env: Env, accountId: string) => env.DB.prepare("SELECT * FROM payout_accounts WHERE account_id = ? AND secret_key IS NOT NULL").bind(accountId).first<PayoutAccountRow>();

/** The creator's key, unsealed (never returned by the API, never logged). */
export const creatorKey = (env: Env, pa: Pick<PayoutAccountRow, "secret_key">) => open(pa.secret_key!, env.ENCRYPTION_KEY);

/** Stripe call on the creator's account. */
export async function creatorCall<T = any>(env: Env, pa: PayoutAccountRow, method: "GET" | "POST" | "DELETE", path: string, opts: { body?: Params; idempotency?: string } = {}) {
  return stripeCall<T>(await creatorKey(env, pa), method, path, opts);
}

export const KEY_RE = /^(sk|rk)_(live|test)_[A-Za-z0-9]{10,250}$/;
export const keyHint = (k: string) => `${k.slice(0, 8)}…${k.slice(-4)}`;

type StripeAccount = { id: string; country?: string; default_currency?: string; charges_enabled?: boolean; payouts_enabled?: boolean; details_submitted?: boolean; requirements?: { currently_due?: string[] }; settings?: { dashboard?: { display_name?: string | null } }; business_profile?: { name?: string | null } };

/** Reads the account behind a key. Restricted keys without "Account: read" still work: we just know less. */
export async function readStripeAccount(key: string): Promise<StripeAccount | null> {
  try {
    return await stripeCall<StripeAccount>(key, "GET", "/v1/account");
  } catch (e) {
    if (e instanceof StripeError && (e.status === 403 || e.code === "secret_key_required" || /permission/i.test(e.message))) return null;
    throw e;
  }
}

/** Copies the Stripe account state (from GET /v1/account or an account.updated event) into our row. */
export async function saveAccountState(env: Env, accountId: string, acct: StripeAccount) {
  await env.DB.prepare(
    "UPDATE payout_accounts SET stripe_account = ?, country = COALESCE(?, country), default_currency = COALESCE(?, default_currency), charges_enabled = ?, payouts_enabled = ?, details_submitted = ?, requirements = ?, display_name = COALESCE(?, display_name), updated_at = ? WHERE account_id = ?",
  )
    .bind(acct.id, acct.country ?? null, acct.default_currency ?? null, acct.charges_enabled ? 1 : 0, acct.payouts_enabled ? 1 : 0, acct.details_submitted ? 1 : 0, JSON.stringify(acct.requirements?.currently_due ?? []), acct.settings?.dashboard?.display_name || acct.business_profile?.name || null, Date.now(), accountId)
    .run();
}

export async function syncAccount(env: Env, pa: PayoutAccountRow) {
  const acct = await readStripeAccount(await creatorKey(env, pa));
  if (acct) await saveAccountState(env, pa.account_id, acct);
  return payoutAccount(env, pa.account_id);
}

/** Events the webhook endpoint on the creator's account listens to. */
export const CREATOR_EVENTS = ["account.updated", "checkout.session.completed", "checkout.session.async_payment_succeeded", "customer.subscription.created", "customer.subscription.updated", "customer.subscription.deleted", "charge.refunded"];
export const creatorHookUrl = (env: Env, accountId: string) => `${env.PUBLIC_URL.replace(/\/$/, "")}/hooks/stripe-creator/${accountId}`;

export async function createCreatorWebhook(env: Env, key: string, accountId: string) {
  const body: Params = { url: creatorHookUrl(env, accountId), api_version: STRIPE_VERSION, description: "NovaMail: paid newsletter (do not delete)", "metadata[nm_account]": accountId };
  CREATOR_EVENTS.forEach((e, i) => (body[`enabled_events[${i}]`] = e));
  return stripeCall<{ id: string; secret: string }>(key, "POST", "/v1/webhook_endpoints", { body });
}

export const creatorWebhookSecret = async (env: Env, pa: PayoutAccountRow) => (pa.webhook_secret ? open(pa.webhook_secret, env.ENCRYPTION_KEY) : null);

/** Customer portal (cancel, change card, invoices) configured on the creator's account. */
export async function portalConfig(env: Env, pa: PayoutAccountRow) {
  if (pa.portal_config) return pa.portal_config;
  const cfg = await creatorCall<{ id: string }>(env, pa, "POST", "/v1/billing_portal/configurations", {
    idempotency: `nm-portal-${pa.account_id}-${pa.webhook_id ?? ""}`,
    body: {
      "features[invoice_history][enabled]": "true",
      "features[payment_method_update][enabled]": "true",
      "features[subscription_cancel][enabled]": "true",
      "features[subscription_cancel][mode]": "at_period_end",
      "features[customer_update][enabled]": "true",
      "features[customer_update][allowed_updates][0]": "email",
      "features[customer_update][allowed_updates][1]": "address",
      "metadata[nm]": "paid-newsletter",
    },
  });
  await env.DB.prepare("UPDATE payout_accounts SET portal_config = ? WHERE account_id = ?").bind(cfg.id, pa.account_id).run();
  return cfg.id;
}

// ---------------------------------------------------------------- tiers & subscriptions

export interface TierRow {
  id: string;
  account_id: string;
  publication_id: string;
  name: string;
  description: string | null;
  benefits: string;
  currency: string;
  monthly_cents: number | null;
  yearly_cents: number | null;
  trial_days: number;
  stripe_product: string | null;
  stripe_price_month: string | null;
  stripe_price_year: string | null;
  status: string;
  position: number;
  created_at: number;
  updated_at: number;
}

export interface PaidSubRow {
  id: string;
  account_id: string;
  publication_id: string;
  tier_id: string | null;
  email: string;
  stripe_customer: string | null;
  status: string;
  interval: string | null;
  amount_cents: number;
  currency: string | null;
  coupon: string | null;
  trial_end: number | null;
  current_period_end: number | null;
  cancel_at_period_end: number;
  canceled_at: number | null;
  created_at: number;
  updated_at: number;
}

/** Statuses that keep access to paid posts (past_due: Stripe is still retrying the card). */
export const ACTIVE = ["trialing", "active", "past_due"];
const ACTIVE_SQL = `('${ACTIVE.join("','")}')`;

export const liveTiers = (env: Env, pubId: string) =>
  env.DB.prepare("SELECT * FROM paid_tiers WHERE publication_id = ? AND status = 'active' ORDER BY position, created_at").bind(pubId).all<TierRow>().then((r) => r.results);

export const activeSubFor = (env: Env, pubId: string, email: string) =>
  env.DB.prepare(`SELECT * FROM paid_subscriptions WHERE publication_id = ? AND email = ? AND status IN ${ACTIVE_SQL} ORDER BY created_at DESC LIMIT 1`).bind(pubId, email.toLowerCase()).first<PaidSubRow>();

export function money(cents: number, currency: string, lang = "en") {
  try {
    return new Intl.NumberFormat(lang, { style: "currency", currency: currency.toUpperCase(), minimumFractionDigits: cents % 100 ? 2 : 0 }).format(cents / 100);
  } catch {
    return `${(cents / 100).toFixed(2)} ${currency.toUpperCase()}`;
  }
}

type StripeSub = {
  id: string;
  customer: string;
  status: string;
  metadata?: Record<string, string>;
  items?: { data?: { price?: { unit_amount?: number | null; currency?: string; recurring?: { interval?: string } }; quantity?: number }[] };
  discount?: { coupon?: { id?: string; percent_off?: number | null; amount_off?: number | null } } | null;
  trial_end?: number | null;
  current_period_end?: number | null;
  cancel_at_period_end?: boolean;
  canceled_at?: number | null;
  created?: number;
};

/**
 * Mirrors a Stripe subscription (from the creator's account) into NovaMail: subscription row, the reader on
 * the newsletter's list, `paid` / `paid:<tier>` tags, webhooks and a note to the creator for new paying readers.
 * Subscriptions NovaMail didn't create (no nm_pub metadata) are the creator's other business: ignored.
 */
export async function applySubscription(env: Env, pa: PayoutAccountRow, sub: StripeSub, knownEmail?: string | null) {
  const pubId = sub.metadata?.nm_pub;
  if (!pubId) return null;
  const pub = await env.DB.prepare("SELECT id, account_id, audience_id, name, language FROM publications WHERE id = ? AND account_id = ?").bind(pubId, pa.account_id).first<{ id: string; account_id: string; audience_id: string; name: string; language: string }>();
  if (!pub) return null;
  const prev = await env.DB.prepare("SELECT * FROM paid_subscriptions WHERE id = ?").bind(sub.id).first<PaidSubRow>();
  let email = (knownEmail ?? prev?.email ?? "").toLowerCase();
  if (!email) {
    const cus = await creatorCall<{ email?: string | null }>(env, pa, "GET", `/v1/customers/${sub.customer}`);
    email = (cus.email ?? "").toLowerCase();
  }
  if (!email) return null;
  const tierId = sub.metadata?.nm_tier ?? prev?.tier_id ?? null;
  const item = sub.items?.data?.[0];
  const unit = (item?.price?.unit_amount ?? 0) * (item?.quantity ?? 1);
  const c = sub.discount?.coupon;
  const amount = c?.percent_off ? Math.round(unit * (1 - c.percent_off / 100)) : c?.amount_off ? Math.max(0, unit - c.amount_off) : unit;
  const now = Date.now();
  const ms = (s?: number | null) => (s ? s * 1000 : null);
  await env.DB.prepare(
    `INSERT INTO paid_subscriptions (id, account_id, publication_id, tier_id, email, stripe_customer, status, interval, amount_cents, currency, coupon, trial_end, current_period_end, cancel_at_period_end, canceled_at, created_at, updated_at)
     VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16,?17)
     ON CONFLICT(id) DO UPDATE SET tier_id = ?4, email = ?5, status = ?7, interval = ?8, amount_cents = ?9, currency = ?10, coupon = ?11, trial_end = ?12, current_period_end = ?13, cancel_at_period_end = ?14, canceled_at = ?15, updated_at = ?17`,
  )
    .bind(sub.id, pub.account_id, pub.id, tierId, email, sub.customer, sub.status, item?.price?.recurring?.interval ?? null, amount, item?.price?.currency ?? null, c?.id ?? null, ms(sub.trial_end), ms(sub.current_period_end), sub.cancel_at_period_end ? 1 : 0, ms(sub.canceled_at), ms(sub.created) ?? now, now)
    .run();

  const wasActive = !!prev && ACTIVE.includes(prev.status);
  const isActive = ACTIVE.includes(sub.status);
  const tags = ["paid", ...(tierId ? [`paid:${tierId}`] : [])];
  const payload = { publication_id: pub.id, subscription_id: sub.id, email, tier_id: tierId, status: sub.status, amount_cents: amount, currency: item?.price?.currency ?? null, interval: item?.price?.recurring?.interval ?? null };
  if (isActive) {
    // Paying for the newsletter is the clearest opt-in there is: make sure they get it.
    const r = await env.DB.batch([
      env.DB.prepare(
        `INSERT INTO contacts (id, account_id, audience_id, email, unsubscribed, created_at) VALUES (?,?,?,?,0,?)
         ON CONFLICT(audience_id, email) DO UPDATE SET unsubscribed = 0`,
      ).bind(`con_${uuidv7(now)}`, pub.account_id, pub.audience_id, email, now),
      env.DB.prepare("DELETE FROM suppressions WHERE account_id = ? AND address = ? AND reason = 'unsubscribe'").bind(pub.account_id, email),
    ]);
    if (!prev) {
      await env.DB.prepare("INSERT INTO consents (account_id, email, source, text, created_at, confirmed_at) VALUES (?,?,?,?,?,?)").bind(pub.account_id, email, "paid_subscription", `Paid subscription to ${pub.name} (Stripe ${sub.id})`, now, now).run().catch(() => undefined);
      if (r[0]?.meta.changes) await onAudienceJoin(env, pub.account_id, pub.audience_id, [email]);
    }
    await applyTags(env, pub.account_id, email, tags, []);
    if (!wasActive) {
      await emit(env, pub.account_id, "paid_subscription.created", payload);
      await notifyCreator(env, pub, email, amount, item?.price?.currency ?? "usd", item?.price?.recurring?.interval ?? "month", sub.status === "trialing").catch((e) => console.log(JSON.stringify({ level: "warn", paid_notice: String(e).slice(0, 200) })));
    } else await emit(env, pub.account_id, "paid_subscription.updated", payload);
  } else {
    const other = await env.DB.prepare(`SELECT tier_id FROM paid_subscriptions WHERE publication_id = ? AND email = ? AND id <> ? AND status IN ${ACTIVE_SQL}`).bind(pub.id, email, sub.id).all<{ tier_id: string | null }>();
    const keep = new Set(other.results.flatMap((o) => ["paid", ...(o.tier_id ? [`paid:${o.tier_id}`] : [])]));
    await applyTags(env, pub.account_id, email, [], tags.filter((t) => !keep.has(t)));
    if (wasActive || !prev) await emit(env, pub.account_id, "paid_subscription.canceled", payload);
  }
  return email;
}

async function notifyCreator(env: Env, pub: { account_id: string; name: string; language: string }, email: string, cents: number, currency: string, interval: string, trial: boolean) {
  const acc = await env.DB.prepare("SELECT email FROM accounts WHERE id = ?").bind(pub.account_id).first<{ email: string }>();
  if (!acc?.email) return;
  const pt = pub.language === "pt-BR";
  const e = (s: string) => s.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);
  const price = `${money(cents, currency, pt ? "pt-BR" : "en")}/${interval === "year" ? (pt ? "ano" : "year") : pt ? "mês" : "month"}`;
  const subject = pt ? `Novo assinante pago em ${pub.name}${trial ? " (teste grátis)" : ""}` : `New paid subscriber to ${pub.name}${trial ? " (free trial)" : ""}`;
  const line = pt
    ? `<strong>${e(email)}</strong> assinou <strong>${e(pub.name)}</strong> por ${e(price)}${trial ? ", começando pelo teste grátis" : ""}. O dinheiro vai direto para a sua conta Stripe; o NovaMail não fica com nada.`
    : `<strong>${e(email)}</strong> subscribed to <strong>${e(pub.name)}</strong> for ${e(price)}${trial ? ", starting with the free trial" : ""}. The money goes straight to your Stripe account; NovaMail keeps nothing.`;
  await sendSystemEmail(env, acc.email, { subject, text: line.replace(/<[^>]+>/g, ""), html: layout({ preheader: subject, title: subject, body: `<p style="margin:0">${line}</p>`, footer: pt ? "Aviso da sua newsletter paga no NovaMail." : "A notice about your paid newsletter on NovaMail." }) }, "paid-subscriber");
}

// ---------------------------------------------------------------- readers (paywall login)

const enc = new TextEncoder();
async function sig(env: Env, msg: string) {
  const key = await crypto.subtle.importKey("raw", enc.encode(`${env.ENCRYPTION_KEY}:reader`), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return base64url(new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(msg))).slice(0, 18));
}
/** login = e-mailed sign-in link; session = the site cookie; action = a one-off form on a signed-in page. */
type ReaderToken = { p: string; e: string; x: number; k: "login" | "session" | "action" };
export async function readerToken(env: Env, t: Omit<ReaderToken, "x">, ttlMs: number) {
  const body = base64url(enc.encode(JSON.stringify({ ...t, x: Date.now() + ttlMs })));
  return `${body}.${await sig(env, body)}`;
}
export async function readReaderToken(env: Env, token: string | null | undefined, pubId: string, kind: ReaderToken["k"]): Promise<string | null> {
  const [body, s] = String(token ?? "").split(".");
  if (!body || !s || !safeEqual(s, await sig(env, body))) return null;
  try {
    const t = JSON.parse(new TextDecoder().decode(b64decode(body.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((body.length + 3) % 4)))) as ReaderToken;
    return t.p === pubId && t.k === kind && t.x > Date.now() && typeof t.e === "string" ? t.e : null;
  } catch {
    return null;
  }
}
export const READER_COOKIE = "nm_reader";
export const SESSION_TTL = 90 * 86_400_000;
export function readerFromCookie(req: Request | undefined) {
  const m = (req?.headers.get("cookie") ?? "").match(/(?:^|;\s*)nm_reader=([A-Za-z0-9_\-.]+)/);
  return m?.[1] ?? null;
}
