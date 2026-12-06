// Paid newsletters API (beehiiv parity, phase 4): connect Stripe, paid tiers with trials, coupons,
// paid subscribers and revenue. 0% NovaMail fee: direct charges on the creator's own Stripe account.
import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv, Env } from "../env";
import { prefixedId } from "../lib/crypto";
import { ApiError, errors, zodMessage } from "../lib/http";
import {
  ACTIVE,
  ensureConnectWebhook,
  liveTiers,
  payoutAccount,
  saveAccountState,
  StripeError,
  stripeCall,
  syncAccount,
  type PaidSubRow,
  type PayoutAccountRow,
  type TierRow,
} from "../lib/monetize";
import { ownPub, siteUrl, type PublicationRow } from "./publications";

const body = async <T extends z.ZodTypeAny>(req: Request, schema: T): Promise<z.infer<T>> => {
  const r = schema.safeParse(await req.json().catch(() => null));
  if (!r.success) throw errors.validation(zodMessage(r.error));
  return r.data;
};

/** Stripe's message is the most useful thing we can show ("Your account cannot currently make live charges"…). */
async function viaStripe<T>(p: Promise<T>): Promise<T> {
  try {
    return await p;
  } catch (e) {
    if (e instanceof StripeError) throw new ApiError(e.status === 503 ? 503 : e.status >= 500 ? 502 : 422, e.code ?? "stripe_error", `Stripe: ${e.message}`);
    throw e;
  }
}

export const CURRENCIES = ["brl", "usd", "eur", "gbp", "cad", "aud", "mxn"] as const;

function accountPublic(pa: PayoutAccountRow | null) {
  if (!pa) return null;
  return {
    stripe_account: pa.stripe_account,
    country: pa.country,
    default_currency: pa.default_currency,
    charges_enabled: !!pa.charges_enabled,
    payouts_enabled: !!pa.payouts_enabled,
    details_submitted: !!pa.details_submitted,
    requirements: JSON.parse(pa.requirements || "[]") as string[],
    ready: !!pa.charges_enabled,
  };
}

async function needAccount(env: Env, accountId: string) {
  const pa = await payoutAccount(env, accountId);
  if (!pa) throw new ApiError(409, "stripe_not_connected", "Connect your Stripe account first (Monetize → Connect Stripe).");
  return pa;
}

/** Revenue snapshot of one website: subscribers by status and monthly recurring revenue per currency. */
async function stats(env: Env, pubId: string) {
  const rows = await env.DB.prepare("SELECT status, interval, currency, SUM(amount_cents) AS cents, COUNT(*) AS n FROM paid_subscriptions WHERE publication_id = ? GROUP BY status, interval, currency").bind(pubId).all<{ status: string; interval: string | null; currency: string | null; cents: number; n: number }>();
  const by: Record<string, number> = {};
  const mrr: Record<string, number> = {};
  for (const r of rows.results) {
    by[r.status] = (by[r.status] ?? 0) + r.n;
    // Trials don't pay yet; past_due still counts (Stripe is retrying).
    if (r.status === "active" || r.status === "past_due") mrr[r.currency ?? "usd"] = (mrr[r.currency ?? "usd"] ?? 0) + Math.round(r.interval === "year" ? r.cents / 12 : r.cents);
  }
  return { active: by.active ?? 0, trialing: by.trialing ?? 0, past_due: by.past_due ?? 0, canceled: (by.canceled ?? 0) + (by.unpaid ?? 0) + (by.incomplete_expired ?? 0), mrr_cents: mrr };
}

// ---------------------------------------------------------------- account-level: connect Stripe

export const monetize = new Hono<AppEnv>();

monetize.get("/", async (c) => {
  const p = c.get("principal");
  const pa = await payoutAccount(c.env, p.accountId);
  const pubs = await c.env.DB.prepare("SELECT * FROM publications WHERE account_id = ? ORDER BY created_at").bind(p.accountId).all<PublicationRow>();
  const sites = [];
  for (const pub of pubs.results) {
    const tiers = await c.env.DB.prepare("SELECT COUNT(*) AS n FROM paid_tiers WHERE publication_id = ? AND status = 'active'").bind(pub.id).first<{ n: number }>();
    sites.push({ id: pub.id, name: pub.name, url: siteUrl(c.env, pub), upgrade_url: `${siteUrl(c.env, pub)}/upgrade`, tiers: tiers?.n ?? 0, ...(await stats(c.env, pub.id)) });
  }
  return c.json({
    object: "monetization",
    available: !!c.env.STRIPE_SECRET_KEY,
    platform_fee_percent: 0,
    stripe: accountPublic(pa),
    oauth_available: !!c.env.STRIPE_CONNECT_CLIENT_ID,
    sites,
  });
});

/** Creates the creator's Stripe account (full Stripe Dashboard; fees and disputes are theirs) and returns the onboarding link. */
monetize.post("/connect", async (c) => {
  const p = c.get("principal");
  const d = await body(c.req.raw, z.object({ country: z.string().length(2).toUpperCase().optional() }).default({}));
  const app = (c.env.APP_URL ?? c.env.PUBLIC_URL).replace(/\/$/, "");
  let pa = await payoutAccount(c.env, p.accountId);
  if (!pa) {
    const acc = await c.env.DB.prepare("SELECT name, email FROM accounts WHERE id = ?").bind(p.accountId).first<{ name: string; email: string }>();
    const a = await viaStripe(
      stripeCall<{ id: string; country?: string; default_currency?: string }>(c.env, "POST", "/v1/accounts", {
        idempotency: `nm-acct-${p.accountId}`,
        body: {
          "controller[stripe_dashboard][type]": "full",
          "controller[fees][payer]": "account",
          "controller[losses][payments]": "stripe",
          "controller[requirement_collection]": "stripe",
          country: d.country,
          email: acc?.email,
          "business_profile[name]": acc?.name,
          "metadata[nm_account]": p.accountId,
        },
      }),
    );
    const now = Date.now();
    await c.env.DB.prepare("INSERT INTO payout_accounts (account_id, stripe_account, country, default_currency, created_at, updated_at) VALUES (?,?,?,?,?,?)").bind(p.accountId, a.id, a.country ?? d.country ?? null, a.default_currency ?? null, now, now).run();
    pa = (await payoutAccount(c.env, p.accountId))!;
  }
  await viaStripe(ensureConnectWebhook(c.env));
  const link = await viaStripe(
    stripeCall<{ url: string; expires_at: number }>(c.env, "POST", "/v1/account_links", {
      body: { account: pa.stripe_account, type: "account_onboarding", refresh_url: `${app}/monetize?stripe=refresh`, return_url: `${app}/monetize?stripe=done` },
    }),
  );
  return c.json({ object: "account_link", url: link.url, expires_at: new Date(link.expires_at * 1000).toISOString() });
});

/** Creators who already run a Stripe account can connect it as is (Stripe OAuth), when the platform has a Connect client id. */
monetize.post("/connect/oauth", async (c) => {
  const p = c.get("principal");
  if (!c.env.STRIPE_CONNECT_CLIENT_ID) throw new ApiError(404, "not_available", "Connecting an existing Stripe account isn't available yet. Use Connect Stripe.");
  if (await payoutAccount(c.env, p.accountId)) throw errors.conflict("A Stripe account is already connected.");
  const state = await oauthState(c.env, p.accountId);
  const u = new URL("https://connect.stripe.com/oauth/authorize");
  u.search = new URLSearchParams({ response_type: "code", client_id: c.env.STRIPE_CONNECT_CLIENT_ID, scope: "read_write", state, redirect_uri: `${c.env.PUBLIC_URL.replace(/\/$/, "")}/hooks/stripe-connect/oauth` }).toString();
  return c.json({ object: "oauth_link", url: u.toString() });
});

monetize.post("/sync", async (c) => {
  const p = c.get("principal");
  await needAccount(c.env, p.accountId);
  return c.json({ object: "stripe_account", ...accountPublic(await viaStripe(syncAccount(c.env, p.accountId))) });
});

monetize.delete("/connect", async (c) => {
  const p = c.get("principal");
  const pa = await needAccount(c.env, p.accountId);
  const live = await c.env.DB.prepare(`SELECT COUNT(*) AS n FROM paid_subscriptions WHERE account_id = ? AND status IN ('${ACTIVE.join("','")}')`).bind(p.accountId).first<{ n: number }>();
  if (live?.n) throw errors.conflict(`You have ${live.n} paying subscriber${live.n === 1 ? "" : "s"}. Cancel their subscriptions in Stripe before disconnecting.`);
  await c.env.DB.batch([
    c.env.DB.prepare("DELETE FROM payout_accounts WHERE account_id = ?").bind(p.accountId),
    c.env.DB.prepare("UPDATE paid_tiers SET status = 'archived', stripe_product = NULL, stripe_price_month = NULL, stripe_price_year = NULL, updated_at = ? WHERE account_id = ?").bind(Date.now(), p.accountId),
    c.env.DB.prepare("UPDATE paid_coupons SET active = 0 WHERE account_id = ?").bind(p.accountId),
  ]);
  return c.json({ object: "stripe_account", stripe_account: pa.stripe_account, disconnected: true });
});

// OAuth "state" ties the callback to the NovaMail account that started it (signed, 30 minutes).
const enc = new TextEncoder();
async function hmac(env: Env, msg: string) {
  const key = await crypto.subtle.importKey("raw", enc.encode(`${env.ENCRYPTION_KEY}:stripe-oauth`), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return [...new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(msg)))].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
}
async function oauthState(env: Env, accountId: string) {
  const exp = Date.now() + 30 * 60_000;
  return `${accountId}.${exp}.${await hmac(env, `${accountId}.${exp}`)}`;
}
export async function readOauthState(env: Env, state: string) {
  const [acc, exp, s] = state.split(".");
  if (!acc || !exp || !s || Number(exp) < Date.now() || (await hmac(env, `${acc}.${exp}`)) !== s) return null;
  return acc;
}

/** GET /hooks/stripe-connect/oauth: Stripe sends the creator back here after they approve the connection. */
export async function stripeOauthCallback(env: Env, url: URL) {
  const app = (env.APP_URL ?? env.PUBLIC_URL).replace(/\/$/, "");
  const accountId = await readOauthState(env, url.searchParams.get("state") ?? "");
  const code = url.searchParams.get("code");
  if (!accountId || !code) return Response.redirect(`${app}/monetize?stripe=error`, 302);
  try {
    const res = await fetch("https://connect.stripe.com/oauth/token", {
      method: "POST",
      headers: { authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, "content-type": "application/x-www-form-urlencoded" },
      body: `grant_type=authorization_code&code=${encodeURIComponent(code)}`,
    });
    const j = (await res.json()) as { stripe_user_id?: string };
    if (!res.ok || !j.stripe_user_id) return Response.redirect(`${app}/monetize?stripe=error`, 302);
    const now = Date.now();
    await env.DB.prepare("INSERT OR IGNORE INTO payout_accounts (account_id, stripe_account, created_at, updated_at) VALUES (?,?,?,?)").bind(accountId, j.stripe_user_id, now, now).run();
    await ensureConnectWebhook(env);
    await syncAccount(env, accountId);
    return Response.redirect(`${app}/monetize?stripe=done`, 302);
  } catch {
    return Response.redirect(`${app}/monetize?stripe=error`, 302);
  }
}

// ---------------------------------------------------------------- per website: tiers, coupons, subscribers

export const monetizePublications = new Hono<AppEnv>();

const tierFields = {
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(500).nullable(),
  benefits: z.array(z.string().trim().min(1).max(140)).max(12),
  currency: z.enum(CURRENCIES),
  monthly_cents: z.number().int().min(100).max(100_000_00).nullable(),
  yearly_cents: z.number().int().min(100).max(1_000_000_00).nullable(),
  trial_days: z.number().int().min(0).max(730),
  position: z.number().int().min(0).max(100),
};
const tierCreate = z
  .object({ ...tierFields, description: tierFields.description.optional(), benefits: tierFields.benefits.optional(), monthly_cents: tierFields.monthly_cents.optional(), yearly_cents: tierFields.yearly_cents.optional(), trial_days: tierFields.trial_days.optional(), position: tierFields.position.optional() })
  .refine((t) => t.monthly_cents || t.yearly_cents, { message: "Set a monthly price, a yearly price or both." });
const tierPatch = z.object(tierFields).partial();

function tierPublic(env: Env, pub: PublicationRow, t: TierRow) {
  return {
    object: "paid_tier",
    id: t.id,
    publication_id: t.publication_id,
    name: t.name,
    description: t.description,
    benefits: JSON.parse(t.benefits || "[]") as string[],
    currency: t.currency,
    monthly_cents: t.monthly_cents,
    yearly_cents: t.yearly_cents,
    trial_days: t.trial_days,
    status: t.status,
    position: t.position,
    checkout_url: { month: t.monthly_cents ? `${siteUrl(env, pub)}/subscribe/${t.id}?interval=month` : null, year: t.yearly_cents ? `${siteUrl(env, pub)}/subscribe/${t.id}?interval=year` : null },
  };
}

async function ownTier(env: Env, pubId: string, id: string) {
  const t = await env.DB.prepare("SELECT * FROM paid_tiers WHERE id = ? AND publication_id = ?").bind(id, pubId).first<TierRow>();
  if (!t) throw errors.notFound("Tier");
  return t;
}

const newPrice = (env: Env, acct: string, product: string, currency: string, cents: number, interval: "month" | "year", tierId: string) =>
  stripeCall<{ id: string }>(env, "POST", "/v1/prices", { account: acct, body: { product, currency, unit_amount: cents, "recurring[interval]": interval, "metadata[nm_tier]": tierId } }).then((p) => p.id);
const archivePrice = (env: Env, acct: string, id: string | null) => (id ? stripeCall(env, "POST", `/v1/prices/${id}`, { account: acct, body: { active: "false" } }).catch(() => null) : null);

monetizePublications.get("/:id/tiers", async (c) => {
  const pub = await ownPub(c.env, c.req.param("id"), c.get("principal").accountId);
  const all = c.req.query("all") === "1";
  const rows = await c.env.DB.prepare(`SELECT * FROM paid_tiers WHERE publication_id = ? ${all ? "" : "AND status = 'active'"} ORDER BY position, created_at`).bind(pub.id).all<TierRow>();
  return c.json({ object: "list", data: rows.results.map((t) => tierPublic(c.env, pub, t)), upgrade_url: `${siteUrl(c.env, pub)}/upgrade` });
});

monetizePublications.post("/:id/tiers", async (c) => {
  const p = c.get("principal");
  const pub = await ownPub(c.env, c.req.param("id"), p.accountId);
  const pa = await needAccount(c.env, p.accountId);
  const d = await body(c.req.raw, tierCreate);
  const n = await c.env.DB.prepare("SELECT COUNT(*) AS n FROM paid_tiers WHERE publication_id = ? AND status = 'active'").bind(pub.id).first<{ n: number }>();
  if ((n?.n ?? 0) >= 5) throw errors.validation("A website can have up to 5 paid tiers.");
  const id = prefixedId("tier");
  const product = await viaStripe(stripeCall<{ id: string }>(c.env, "POST", "/v1/products", { account: pa.stripe_account, idempotency: `nm-product-${id}`, body: { name: `${pub.name} — ${d.name}`.slice(0, 250), description: d.description || undefined, "metadata[nm_pub]": pub.id, "metadata[nm_tier]": id } }));
  const month = d.monthly_cents ? await viaStripe(newPrice(c.env, pa.stripe_account, product.id, d.currency, d.monthly_cents, "month", id)) : null;
  const year = d.yearly_cents ? await viaStripe(newPrice(c.env, pa.stripe_account, product.id, d.currency, d.yearly_cents, "year", id)) : null;
  const now = Date.now();
  await c.env.DB.prepare(
    "INSERT INTO paid_tiers (id, account_id, publication_id, name, description, benefits, currency, monthly_cents, yearly_cents, trial_days, stripe_product, stripe_price_month, stripe_price_year, position, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
  )
    .bind(id, p.accountId, pub.id, d.name, d.description ?? null, JSON.stringify(d.benefits ?? []), d.currency, d.monthly_cents ?? null, d.yearly_cents ?? null, d.trial_days ?? 0, product.id, month, year, d.position ?? n?.n ?? 0, now, now)
    .run();
  return c.json(tierPublic(c.env, pub, await ownTier(c.env, pub.id, id)), 201);
});

/** Price changes create new Stripe prices for new subscribers; people already subscribed keep what they pay. */
monetizePublications.patch("/:id/tiers/:tier", async (c) => {
  const p = c.get("principal");
  const pub = await ownPub(c.env, c.req.param("id"), p.accountId);
  const t = await ownTier(c.env, pub.id, c.req.param("tier"));
  if (t.status !== "active") throw errors.validation("This tier is archived.");
  const pa = await needAccount(c.env, p.accountId);
  const d = await body(c.req.raw, tierPatch);
  if (d.currency && d.currency !== t.currency) throw errors.validation("The currency of a tier can't change. Create a new tier instead.");
  const monthly = d.monthly_cents !== undefined ? d.monthly_cents : t.monthly_cents;
  const yearly = d.yearly_cents !== undefined ? d.yearly_cents : t.yearly_cents;
  if (!monthly && !yearly) throw errors.validation("Keep a monthly price, a yearly price or both.");
  let priceMonth = t.stripe_price_month;
  let priceYear = t.stripe_price_year;
  if (monthly !== t.monthly_cents) {
    await archivePrice(c.env, pa.stripe_account, priceMonth);
    priceMonth = monthly ? await viaStripe(newPrice(c.env, pa.stripe_account, t.stripe_product!, t.currency, monthly, "month", t.id)) : null;
  }
  if (yearly !== t.yearly_cents) {
    await archivePrice(c.env, pa.stripe_account, priceYear);
    priceYear = yearly ? await viaStripe(newPrice(c.env, pa.stripe_account, t.stripe_product!, t.currency, yearly, "year", t.id)) : null;
  }
  const name = d.name ?? t.name;
  const description = d.description !== undefined ? d.description : t.description;
  if (t.stripe_product && (name !== t.name || description !== t.description)) {
    await viaStripe(stripeCall(c.env, "POST", `/v1/products/${t.stripe_product}`, { account: pa.stripe_account, body: { name: `${pub.name} — ${name}`.slice(0, 250), description: description || "" } }));
  }
  await c.env.DB.prepare("UPDATE paid_tiers SET name = ?, description = ?, benefits = ?, monthly_cents = ?, yearly_cents = ?, trial_days = ?, position = ?, stripe_price_month = ?, stripe_price_year = ?, updated_at = ? WHERE id = ?")
    .bind(name, description, JSON.stringify(d.benefits ?? JSON.parse(t.benefits)), monthly, yearly, d.trial_days ?? t.trial_days, d.position ?? t.position, priceMonth, priceYear, Date.now(), t.id)
    .run();
  return c.json(tierPublic(c.env, pub, await ownTier(c.env, pub.id, t.id)));
});

/** Archive: no new sign-ups; current subscribers keep their subscription until they cancel. */
monetizePublications.delete("/:id/tiers/:tier", async (c) => {
  const p = c.get("principal");
  const pub = await ownPub(c.env, c.req.param("id"), p.accountId);
  const t = await ownTier(c.env, pub.id, c.req.param("tier"));
  const pa = await payoutAccount(c.env, p.accountId);
  if (pa && t.stripe_product) {
    await archivePrice(c.env, pa.stripe_account, t.stripe_price_month);
    await archivePrice(c.env, pa.stripe_account, t.stripe_price_year);
    await stripeCall(c.env, "POST", `/v1/products/${t.stripe_product}`, { account: pa.stripe_account, body: { active: "false" } }).catch(() => null);
  }
  await c.env.DB.prepare("UPDATE paid_tiers SET status = 'archived', updated_at = ? WHERE id = ?").bind(Date.now(), t.id).run();
  return c.json({ object: "paid_tier", id: t.id, archived: true });
});

// Coupons: a Stripe coupon + promotion code on the creator's account. Readers type the code at checkout,
// or open <site>/upgrade?coupon=CODE to have it applied for them.
const couponCreate = z
  .object({
    code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,30}$/, "Use 3–30 letters, numbers, - or _."),
    percent_off: z.number().int().min(1).max(100).optional(),
    amount_off_cents: z.number().int().min(1).optional(),
    currency: z.enum(CURRENCIES).optional(),
    duration: z.enum(["once", "repeating", "forever"]).default("once"),
    duration_months: z.number().int().min(1).max(36).optional(),
    max_redemptions: z.number().int().min(1).max(1_000_000).optional(),
    expires_at: z.union([z.number().int(), z.iso.datetime({ offset: true })]).optional(),
  })
  .superRefine((d, ctx) => {
    if (!d.percent_off === !d.amount_off_cents) ctx.addIssue({ code: "custom", message: "Choose a percentage or a fixed amount off." });
    if (d.amount_off_cents && !d.currency) ctx.addIssue({ code: "custom", message: "A fixed amount off needs a currency." });
    if (d.duration === "repeating" && !d.duration_months) ctx.addIssue({ code: "custom", message: "Say for how many months the discount repeats." });
  });

type CouponRow = { id: string; publication_id: string; code: string; percent_off: number | null; amount_off_cents: number | null; currency: string | null; duration: string; duration_months: number | null; max_redemptions: number | null; expires_at: number | null; stripe_coupon: string | null; stripe_promo: string | null; active: number; created_at: number };
const couponPublic = (env: Env, pub: PublicationRow, r: CouponRow) => ({
  object: "coupon",
  id: r.id,
  code: r.code,
  percent_off: r.percent_off,
  amount_off_cents: r.amount_off_cents,
  currency: r.currency,
  duration: r.duration,
  duration_months: r.duration_months,
  max_redemptions: r.max_redemptions,
  expires_at: r.expires_at ? new Date(r.expires_at).toISOString() : null,
  active: !!r.active && (!r.expires_at || r.expires_at > Date.now()),
  share_url: `${siteUrl(env, pub)}/upgrade?coupon=${encodeURIComponent(r.code)}`,
  created_at: new Date(r.created_at).toISOString(),
});

monetizePublications.get("/:id/coupons", async (c) => {
  const pub = await ownPub(c.env, c.req.param("id"), c.get("principal").accountId);
  const rows = await c.env.DB.prepare("SELECT * FROM paid_coupons WHERE publication_id = ? ORDER BY created_at DESC").bind(pub.id).all<CouponRow>();
  return c.json({ object: "list", data: rows.results.map((r) => couponPublic(c.env, pub, r)) });
});

monetizePublications.post("/:id/coupons", async (c) => {
  const p = c.get("principal");
  const pub = await ownPub(c.env, c.req.param("id"), p.accountId);
  const pa = await needAccount(c.env, p.accountId);
  const d = await body(c.req.raw, couponCreate);
  if (await c.env.DB.prepare("SELECT 1 FROM paid_coupons WHERE publication_id = ? AND code = ?").bind(pub.id, d.code).first()) throw errors.conflict(`The code ${d.code} already exists.`);
  const exp = d.expires_at === undefined ? null : typeof d.expires_at === "number" ? d.expires_at : Date.parse(d.expires_at);
  if (exp !== null && exp <= Date.now()) throw errors.validation("The expiry date must be in the future.");
  const id = prefixedId("cpn");
  const coupon = await viaStripe(
    stripeCall<{ id: string }>(c.env, "POST", "/v1/coupons", {
      account: pa.stripe_account,
      idempotency: `nm-coupon-${id}`,
      body: { percent_off: d.percent_off, amount_off: d.amount_off_cents, currency: d.amount_off_cents ? d.currency : undefined, duration: d.duration, duration_in_months: d.duration === "repeating" ? d.duration_months : undefined, name: d.code, "metadata[nm_pub]": pub.id },
    }),
  );
  const promo = await viaStripe(
    stripeCall<{ id: string }>(c.env, "POST", "/v1/promotion_codes", {
      account: pa.stripe_account,
      idempotency: `nm-promo-${id}`,
      body: { coupon: coupon.id, code: d.code, max_redemptions: d.max_redemptions, expires_at: exp ? Math.floor(exp / 1000) : undefined, "metadata[nm_pub]": pub.id },
    }),
  );
  await c.env.DB.prepare("INSERT INTO paid_coupons (id, account_id, publication_id, code, percent_off, amount_off_cents, currency, duration, duration_months, max_redemptions, expires_at, stripe_coupon, stripe_promo, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
    .bind(id, p.accountId, pub.id, d.code, d.percent_off ?? null, d.amount_off_cents ?? null, d.currency ?? null, d.duration, d.duration_months ?? null, d.max_redemptions ?? null, exp, coupon.id, promo.id, Date.now())
    .run();
  return c.json(couponPublic(c.env, pub, (await c.env.DB.prepare("SELECT * FROM paid_coupons WHERE id = ?").bind(id).first<CouponRow>())!), 201);
});

monetizePublications.delete("/:id/coupons/:coupon", async (c) => {
  const p = c.get("principal");
  const pub = await ownPub(c.env, c.req.param("id"), p.accountId);
  const r = await c.env.DB.prepare("SELECT * FROM paid_coupons WHERE id = ? AND publication_id = ?").bind(c.req.param("coupon"), pub.id).first<CouponRow>();
  if (!r) throw errors.notFound("Coupon");
  const pa = await payoutAccount(c.env, p.accountId);
  if (pa && r.stripe_promo) await stripeCall(c.env, "POST", `/v1/promotion_codes/${r.stripe_promo}`, { account: pa.stripe_account, body: { active: "false" } }).catch(() => null);
  await c.env.DB.prepare("UPDATE paid_coupons SET active = 0 WHERE id = ?").bind(r.id).run();
  return c.json({ object: "coupon", id: r.id, active: false });
});

const csvCell = (v: unknown) => {
  const s = String(v ?? "");
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

monetizePublications.get("/:id/paid-subscribers", async (c) => {
  const pub = await ownPub(c.env, c.req.param("id"), c.get("principal").accountId);
  const status = c.req.query("status");
  const where = status === "active" ? `AND s.status IN ('${ACTIVE.join("','")}')` : status === "canceled" ? `AND s.status NOT IN ('${ACTIVE.join("','")}')` : "";
  const rows = await c.env.DB.prepare(`SELECT s.*, t.name AS tier_name FROM paid_subscriptions s LEFT JOIN paid_tiers t ON t.id = s.tier_id WHERE s.publication_id = ? ${where} ORDER BY s.created_at DESC LIMIT 5000`).bind(pub.id).all<PaidSubRow & { tier_name: string | null }>();
  const iso = (n: number | null) => (n ? new Date(n).toISOString() : null);
  const data = rows.results.map((r) => ({ object: "paid_subscription", id: r.id, email: r.email, tier_id: r.tier_id, tier: r.tier_name, status: r.status, interval: r.interval, amount_cents: r.amount_cents, currency: r.currency, coupon: r.coupon, trial_end: iso(r.trial_end), current_period_end: iso(r.current_period_end), cancel_at_period_end: !!r.cancel_at_period_end, created_at: iso(r.created_at) }));
  if (c.req.query("format") === "csv") {
    const head = ["email", "tier", "status", "interval", "amount", "currency", "coupon", "trial_end", "renews_or_ends", "cancel_at_period_end", "since"];
    const lines = data.map((r) => [r.email, r.tier, r.status, r.interval, (r.amount_cents / 100).toFixed(2), r.currency, r.coupon, r.trial_end, r.current_period_end, r.cancel_at_period_end, r.created_at].map(csvCell).join(","));
    return new Response(`﻿${[head.join(","), ...lines].join("\n")}`, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="${pub.slug}-paid-subscribers.csv"` } });
  }
  return c.json({ object: "list", data, stats: await stats(c.env, pub.id) });
});

