// Phase 5b dashboard/API: Boosts. The grower's offer (price per new subscriber), the marketplace partners browse,
// applications, approve → pay on the partner's own Stripe, and ending a boost early (the rest is refunded).
import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv, Env } from "../env";
import { errors } from "../lib/http";
import { planOf } from "../lib/plans";
import { prefixedId } from "../lib/crypto";
import { activateBoost, BOOST_DAYS, finishBoost, getBoost, MAX_QUANTITY, MIN_CPA_CENTS, MIN_QUANTITY, notify, offerFor, OPEN, recountBoost, RUNNING, stripeReady, type BoostOfferRow, type BoostRow } from "../lib/boosts";
import { creatorCall, payoutAccount } from "../lib/monetize";
import { body, CURRENCIES, viaStripe } from "./monetize";
import { ownPub, siteUrl, type PublicationRow } from "./publications";

export const boostPublications = new Hono<AppEnv>();
export const boosts = new Hono<AppEnv>();

type Visible = PublicationRow & { plan: string; account_status: string };
const PUB_SQL = "SELECT p.*, a.plan AS plan, a.status AS account_status FROM publications p JOIN accounts a ON a.id = p.account_id";
const isVisible = (p: Visible | null): p is Visible => !!p && p.status === "active" && p.account_status === "active" && planOf(p.plan).canSend && !!p.form_id;
const card = (env: Env, p: PublicationRow) => ({ id: p.id, name: p.name, tagline: p.tagline, logo_url: p.logo_url, url: siteUrl(env, p) });
const subscribers = (env: Env, audienceId: string) => env.DB.prepare("SELECT COUNT(*) AS n FROM contacts WHERE audience_id = ? AND unsubscribed = 0").bind(audienceId).first<{ n: number }>().then((r) => r?.n ?? 0);

function offerPublic(o: BoostOfferRow | null, pubId: string) {
  return {
    object: "boost_offer",
    publication_id: pubId,
    enabled: !!o?.enabled,
    currency: o?.currency ?? null,
    cpa_cents: o?.cpa_cents ?? null,
    max_per_partner: o?.max_per_partner ?? 500,
    pitch: o?.pitch ?? null,
    blurb: o?.blurb ?? null,
  };
}

async function boostPublic(env: Env, b: BoostRow, role: "grower" | "partner") {
  const [g, p] = await Promise.all([
    env.DB.prepare("SELECT * FROM publications WHERE id = ?").bind(b.grower_pub_id).first<PublicationRow>(),
    env.DB.prepare("SELECT * FROM publications WHERE id = ?").bind(b.partner_pub_id).first<PublicationRow>(),
  ]);
  return {
    object: "boost",
    id: b.id,
    role,
    status: b.status,
    grower: g ? card(env, g) : null,
    partner: p ? card(env, p) : null,
    currency: b.currency,
    cpa_cents: b.cpa_cents,
    quantity: b.quantity,
    amount_cents: b.amount_cents,
    delivered: b.delivered,
    pending: b.pending,
    refunded_cents: b.refunded_cents,
    message: b.message,
    reason: b.reason,
    activated_at: b.activated_at ? new Date(b.activated_at).toISOString() : null,
    ends_at: b.ends_at ? new Date(b.ends_at).toISOString() : null,
    closed_at: b.closed_at ? new Date(b.closed_at).toISOString() : null,
    created_at: new Date(b.created_at).toISOString(),
  };
}

// ---------------------------------------------------------------- the grower's offer

boostPublications.get("/:id/boost-offer", async (c) => {
  const pub = await ownPub(c.env, c.req.param("id"), c.get("principal").accountId);
  return c.json(offerPublic(await offerFor(c.env, pub.id), pub.id));
});

boostPublications.put("/:id/boost-offer", async (c) => {
  const pub = await ownPub(c.env, c.req.param("id"), c.get("principal").accountId);
  const d = await body(
    c.req.raw,
    z.object({
      enabled: z.boolean(),
      currency: z.enum(CURRENCIES),
      cpa_cents: z.number().int().min(MIN_CPA_CENTS).max(100_00),
      max_per_partner: z.number().int().min(MIN_QUANTITY).max(MAX_QUANTITY).optional(),
      pitch: z.string().trim().max(600).nullable().optional(),
      blurb: z.string().trim().max(160).nullable().optional(),
    }),
  );
  if (d.enabled && !pub.form_id) throw errors.validation("This newsletter needs its sign-up form before it can be boosted.");
  const cur = await offerFor(c.env, pub.id);
  // A running boost keeps the price it was bought at; a new price applies to new applications.
  const now = Date.now();
  await c.env.DB.prepare(
    `INSERT INTO boost_offers (id, account_id, publication_id, enabled, currency, cpa_cents, max_per_partner, pitch, blurb, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)
     ON CONFLICT(publication_id) DO UPDATE SET enabled = excluded.enabled, currency = excluded.currency, cpa_cents = excluded.cpa_cents, max_per_partner = excluded.max_per_partner, pitch = excluded.pitch, blurb = excluded.blurb, updated_at = excluded.updated_at`,
  ).bind(cur?.id ?? prefixedId("bof"), pub.account_id, pub.id, d.enabled ? 1 : 0, d.currency, d.cpa_cents, d.max_per_partner ?? cur?.max_per_partner ?? 500, d.pitch || null, d.blurb || null, now, now).run();
  return c.json(offerPublic(await offerFor(c.env, pub.id), pub.id));
});

// ---------------------------------------------------------------- the marketplace (partners)

/** Offers a partner newsletter can apply to: other people's newsletters, public, with a live offer. */
boostPublications.get("/:id/boost-marketplace", async (c) => {
  const pub = await ownPub(c.env, c.req.param("id"), c.get("principal").accountId);
  const q = (c.req.query("q") ?? "").trim().slice(0, 60).replace(/[%_]/g, "");
  const rows = await c.env.DB.prepare(`${PUB_SQL} JOIN boost_offers o ON o.publication_id = p.id WHERE o.enabled = 1 AND p.account_id != ? AND (p.name LIKE ? OR p.tagline LIKE ?) ORDER BY o.cpa_cents DESC, o.updated_at DESC LIMIT 60`)
    .bind(pub.account_id, `%${q}%`, `%${q}%`).all<Visible>();
  const mine = await c.env.DB.prepare(`SELECT offer_id, status FROM boosts WHERE partner_pub_id = ? AND status IN ('${OPEN.join("','")}')`).bind(pub.id).all<{ offer_id: string; status: string }>();
  const open = new Map(mine.results.map((x) => [x.offer_id, x.status]));
  const data = [];
  for (const p of rows.results.filter(isVisible).slice(0, 40)) {
    const o = (await offerFor(c.env, p.id))!;
    data.push({ ...card(c.env, p), offer_id: o.id, currency: o.currency, cpa_cents: o.cpa_cents, max_per_partner: o.max_per_partner, pitch: o.pitch, subscribers: await subscribers(c.env, p.audience_id), my_boost: open.get(o.id) ?? null });
  }
  const pa = await payoutAccount(c.env, pub.account_id);
  return c.json({ object: "list", data, can_apply: stripeReady(pa) });
});

/** A partner applies to recommend a newsletter for N new subscribers. */
boostPublications.post("/:id/boosts", async (c) => {
  const p = c.get("principal");
  const partner = await ownPub(c.env, c.req.param("id"), p.accountId);
  const d = await body(c.req.raw, z.object({ offer_id: z.string().min(4).max(40), quantity: z.number().int().min(MIN_QUANTITY).max(MAX_QUANTITY), message: z.string().trim().max(500).nullable().optional() }));
  const offer = await c.env.DB.prepare("SELECT * FROM boost_offers WHERE id = ? AND enabled = 1").bind(d.offer_id).first<BoostOfferRow>();
  const grower = offer ? await c.env.DB.prepare(`${PUB_SQL} WHERE p.id = ?`).bind(offer.publication_id).first<Visible>() : null;
  if (!offer || !isVisible(grower)) throw errors.notFound("Boost offer");
  if (grower.account_id === p.accountId) throw errors.validation("You can't boost your own newsletter.");
  if (partner.status !== "active") throw errors.validation("Publish your newsletter website first: the recommendation shows there.");
  if (d.quantity > offer.max_per_partner) throw errors.validation(`This offer takes up to ${offer.max_per_partner} subscribers per partner.`);
  if (!stripeReady(await payoutAccount(c.env, p.accountId))) throw errors.conflict("Connect your Stripe account first (Monetize → Stripe): the grower pays you there.");
  const dup = await c.env.DB.prepare(`SELECT 1 AS x FROM boosts WHERE offer_id = ? AND partner_pub_id = ? AND status IN ('${OPEN.join("','")}')`).bind(offer.id, partner.id).first();
  if (dup) throw errors.conflict("You already have an open Boost for this newsletter.");
  const id = prefixedId("bst");
  const now = Date.now();
  await c.env.DB.prepare(
    "INSERT INTO boosts (id, offer_id, grower_account_id, grower_pub_id, partner_account_id, partner_pub_id, currency, cpa_cents, quantity, amount_cents, status, message, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?, 'applied', ?, ?, ?)",
  ).bind(id, offer.id, grower.account_id, grower.id, p.accountId, partner.id, offer.currency, offer.cpa_cents, d.quantity, d.quantity * offer.cpa_cents, d.message || null, now, now).run();
  const b = (await getBoost(c.env, id))!;
  await notify(c.env, b, "applied");
  return c.json(await boostPublic(c.env, b, "partner"), 201);
});

// ---------------------------------------------------------------- both sides

/** GET /boosts?role=grower|partner — every boost of this account, newest first (running ones are re-counted). */
boosts.get("/", async (c) => {
  const acc = c.get("principal").accountId;
  const role = c.req.query("role") === "partner" ? "partner" : "grower";
  const col = role === "partner" ? "partner_account_id" : "grower_account_id";
  const rows = await c.env.DB.prepare(`SELECT * FROM boosts WHERE ${col} = ? ORDER BY CASE status WHEN 'applied' THEN 0 WHEN 'pending_payment' THEN 1 WHEN 'active' THEN 2 WHEN 'filled' THEN 3 ELSE 4 END, created_at DESC LIMIT 200`).bind(acc).all<BoostRow>();
  const data = [];
  for (const b of rows.results) data.push(await boostPublic(c.env, RUNNING.includes(b.status) ? await recountBoost(c.env, b) : b, role));
  return c.json({ object: "list", role, data });
});

async function mine(env: Env, id: string, accountId: string) {
  const b = await getBoost(env, id);
  if (!b || (b.grower_account_id !== accountId && b.partner_account_id !== accountId)) throw errors.notFound("Boost");
  return { b, role: (b.grower_account_id === accountId ? "grower" : "partner") as "grower" | "partner" };
}

boosts.get("/:id", async (c) => {
  const { b, role } = await mine(c.env, c.req.param("id"), c.get("principal").accountId);
  let cur = b;
  // Back from Checkout before the webhook arrived: look the payment up.
  if (cur.status === "pending_payment" && cur.stripe_session) {
    const pa = await payoutAccount(c.env, cur.partner_account_id);
    if (pa) {
      const s = await creatorCall<{ id: string; mode: string; payment_status: string; payment_intent: string | null; metadata: Record<string, string> }>(c.env, pa, "GET", `/v1/checkout/sessions/${cur.stripe_session}`).catch(() => null);
      if (s?.payment_status === "paid") cur = (await activateBoost(c.env, pa, s)) ?? cur;
    }
  }
  if (RUNNING.includes(cur.status)) cur = await recountBoost(c.env, cur);
  return c.json(await boostPublic(c.env, cur, role));
});

/** Grower approves an application: returns the Checkout link to pay the partner (on the partner's own Stripe). */
boosts.post("/:id/approve", async (c) => {
  const { b, role } = await mine(c.env, c.req.param("id"), c.get("principal").accountId);
  if (role !== "grower") throw errors.notFound("Boost");
  if (b.status !== "applied" && b.status !== "pending_payment") throw errors.conflict(`This Boost is already ${b.status.replace("_", " ")}.`);
  const now = Date.now();
  if (b.status === "applied") {
    await c.env.DB.prepare("UPDATE boosts SET status = 'pending_payment', updated_at = ? WHERE id = ? AND status = 'applied'").bind(now, b.id).run();
    await notify(c.env, { ...b, status: "pending_payment" }, "approved");
  }
  return c.json({ ...(await boostPublic(c.env, (await getBoost(c.env, b.id))!, role)), checkout_url: await checkoutUrl(c.env, (await getBoost(c.env, b.id))!) });
});

/** A fresh Checkout link for an approved, unpaid boost. */
boosts.post("/:id/checkout", async (c) => {
  const { b, role } = await mine(c.env, c.req.param("id"), c.get("principal").accountId);
  if (role !== "grower" || b.status !== "pending_payment") throw errors.conflict("This Boost isn't waiting for payment.");
  return c.json({ checkout_url: await checkoutUrl(c.env, b) });
});

async function checkoutUrl(env: Env, b: BoostRow) {
  const pa = await payoutAccount(env, b.partner_account_id);
  if (!stripeReady(pa)) throw errors.conflict("The partner's Stripe account can't take payments right now. Try again later.");
  const [g, p, owner] = await Promise.all([
    env.DB.prepare("SELECT * FROM publications WHERE id = ?").bind(b.grower_pub_id).first<PublicationRow>(),
    env.DB.prepare("SELECT * FROM publications WHERE id = ?").bind(b.partner_pub_id).first<PublicationRow>(),
    env.DB.prepare("SELECT email FROM accounts WHERE id = ?").bind(b.grower_account_id).first<{ email: string }>(),
  ]);
  const app = (env.APP_URL ?? env.PUBLIC_URL).replace(/\/$/, "");
  const locale = g?.language === "pt-BR" ? "pt-BR" : g?.language === "es" ? "es" : "en";
  const s = await viaStripe(
    creatorCall<{ id: string; url: string }>(env, pa, "POST", "/v1/checkout/sessions", {
      body: {
        mode: "payment",
        "payment_method_types[0]": "card",
        customer_email: owner?.email ?? undefined,
        locale,
        success_url: `${app}/boosts?boost=${b.id}`,
        cancel_url: `${app}/boosts`,
        "line_items[0][quantity]": 1,
        "line_items[0][price_data][currency]": b.currency,
        "line_items[0][price_data][unit_amount]": b.amount_cents,
        "line_items[0][price_data][product_data][name]": `Boost · ${b.quantity} × ${g?.name ?? "newsletter"} · ${p?.name ?? ""}`.slice(0, 250),
        "metadata[nm_pub]": b.partner_pub_id,
        "metadata[nm_kind]": "boost",
        "metadata[nm_boost]": b.id,
        "payment_intent_data[metadata][nm_boost]": b.id,
      },
    }),
  );
  await env.DB.prepare("UPDATE boosts SET stripe_session = ?, updated_at = ? WHERE id = ?").bind(s.id, Date.now(), b.id).run();
  return s.url;
}

boosts.post("/:id/reject", async (c) => {
  const { b, role } = await mine(c.env, c.req.param("id"), c.get("principal").accountId);
  if (role !== "grower") throw errors.notFound("Boost");
  if (b.status !== "applied" && b.status !== "pending_payment") throw errors.conflict(`This Boost is already ${b.status.replace("_", " ")}.`);
  const d = await body(c.req.raw, z.object({ reason: z.string().trim().max(300).nullable().optional() }));
  const now = Date.now();
  await c.env.DB.prepare("UPDATE boosts SET status = 'rejected', reason = ?, closed_at = ?, updated_at = ? WHERE id = ? AND status IN ('applied', 'pending_payment')").bind(d.reason || null, now, now, b.id).run();
  const cur = (await getBoost(c.env, b.id))!;
  await notify(c.env, cur, "rejected");
  return c.json(await boostPublic(c.env, cur, role));
});

/**
 * Either side ends it. Before payment: withdrawn. While running: everyone still subscribed counts and the rest is
 * refunded from the partner's Stripe to the grower.
 */
boosts.post("/:id/end", async (c) => {
  const { b, role } = await mine(c.env, c.req.param("id"), c.get("principal").accountId);
  const d = await body(c.req.raw, z.object({ reason: z.string().trim().max(300).nullable().optional() }));
  const now = Date.now();
  if (b.status === "applied" || b.status === "pending_payment") {
    await c.env.DB.prepare("UPDATE boosts SET status = 'withdrawn', reason = ?, closed_at = ?, updated_at = ? WHERE id = ? AND status IN ('applied', 'pending_payment')").bind(d.reason || `ended by the ${role}`, now, now, b.id).run();
  } else if (RUNNING.includes(b.status)) {
    await viaStripe(finishBoost(c.env, b, "canceled", d.reason || `ended by the ${role}`, now));
  } else throw errors.conflict(`This Boost is already ${b.status.replace("_", " ")}.`);
  return c.json(await boostPublic(c.env, (await getBoost(c.env, b.id))!, role));
});

export const BOOST_TERMS = { days: BOOST_DAYS, min_quantity: MIN_QUANTITY, max_quantity: MAX_QUANTITY, min_cpa_cents: MIN_CPA_CENTS };
boosts.get("/terms/info", (c) => c.json({ object: "boost_terms", ...BOOST_TERMS, verify_days: 7 }));
