// Phase 5a dashboard/API: sponsorship settings (prices, audience, rules), the bookings list, approve / reject
// (rejecting refunds on the creator's own Stripe) and each ad's report. Mounted on /publications.
import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv } from "../env";
import { errors } from "../lib/http";
import { approveBooking, audienceStats, bookingReport, mediaKitUrl, openSlots, refundBooking, reportUrl, sponsorSettings, type BookingRow } from "../lib/ads";
import { body, CURRENCIES, needAccount, viaStripe } from "./monetize";
import { ownPub } from "./publications";

export const adsPublications = new Hono<AppEnv>();

const settingsSchema = z.object({
  enabled: z.boolean(),
  currency: z.enum(CURRENCIES),
  top_cents: z.number().int().min(100).max(100_000_00).nullable(),
  bottom_cents: z.number().int().min(100).max(100_000_00).nullable(),
  category: z.string().trim().max(60).nullable().optional(),
  audience: z.string().trim().max(600).nullable().optional(),
  guidelines: z.string().trim().max(1000).nullable().optional(),
  min_days_ahead: z.number().int().min(0).max(60).optional(),
});

adsPublications.get("/:id/sponsorship", async (c) => {
  const pub = await ownPub(c.env, c.req.param("id"), c.get("principal").accountId);
  const s = await sponsorSettings(c.env, pub.id);
  const stats = await audienceStats(c.env, pub, s, c.req.query("refresh") === "1");
  const counts = await c.env.DB.prepare("SELECT status, COUNT(*) AS n, SUM(price_cents) AS cents, currency FROM ad_bookings WHERE publication_id = ? AND status != 'pending_payment' GROUP BY status, currency").bind(pub.id).all<{ status: string; n: number; cents: number; currency: string }>();
  return c.json({
    object: "sponsorship",
    publication_id: pub.id,
    enabled: !!s?.enabled,
    on_sale: openSlots(s),
    currency: s?.currency ?? (pub.language === "pt-BR" ? "brl" : "usd"),
    top_cents: s?.top_cents ?? null,
    bottom_cents: s?.bottom_cents ?? null,
    category: s?.category ?? null,
    audience: s?.audience ?? null,
    guidelines: s?.guidelines ?? null,
    min_days_ahead: s?.min_days_ahead ?? 3,
    stats,
    bookings: counts.results,
    media_kit_url: mediaKitUrl(c.env, pub),
  });
});

adsPublications.put("/:id/sponsorship", async (c) => {
  const p = c.get("principal");
  const pub = await ownPub(c.env, c.req.param("id"), p.accountId);
  const d = await body(c.req.raw, settingsSchema);
  if (d.enabled) {
    const pa = await needAccount(c.env, p.accountId);
    if (!pa.charges_enabled || !pa.webhook_id) throw errors.validation("Your Stripe account can't take payments yet. Finish it in Monetize → Stripe.");
    if (!d.top_cents && !d.bottom_cents) throw errors.validation("Set a price for the top or the bottom placement.");
  }
  const now = Date.now();
  await c.env.DB.prepare(
    `INSERT INTO sponsor_settings (publication_id, account_id, enabled, currency, top_cents, bottom_cents, category, audience, guidelines, min_days_ahead, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)
     ON CONFLICT(publication_id) DO UPDATE SET enabled = excluded.enabled, currency = excluded.currency, top_cents = excluded.top_cents, bottom_cents = excluded.bottom_cents, category = excluded.category, audience = excluded.audience, guidelines = excluded.guidelines, min_days_ahead = excluded.min_days_ahead, updated_at = excluded.updated_at`,
  ).bind(pub.id, p.accountId, d.enabled ? 1 : 0, d.currency, d.top_cents, d.bottom_cents, d.category || null, d.audience || null, d.guidelines || null, d.min_days_ahead ?? 3, now).run();
  return c.json({ object: "sponsorship", publication_id: pub.id, enabled: d.enabled, media_kit_url: mediaKitUrl(c.env, pub) });
});

async function bookingPublic(env: AppEnv["Bindings"], b: BookingRow, withReport = false) {
  return {
    object: "ad_booking",
    id: b.id,
    publication_id: b.publication_id,
    slot: b.slot,
    run_date: b.run_date,
    price_cents: b.price_cents,
    currency: b.currency,
    advertiser_name: b.advertiser_name,
    advertiser_email: b.advertiser_email,
    headline: b.headline,
    body: b.body,
    cta: b.cta,
    link_url: b.link_url,
    image_url: b.image_url,
    status: b.status,
    reason: b.reason,
    broadcast_id: b.broadcast_id,
    delivered_at: b.delivered_at ? new Date(b.delivered_at).toISOString() : null,
    report_url: await reportUrl(env, b.id),
    report: withReport || b.status === "delivered" ? await bookingReport(env, b) : null,
    created_at: new Date(b.created_at).toISOString(),
  };
}

async function ownBooking(env: AppEnv["Bindings"], pubId: string, id: string) {
  const b = await env.DB.prepare("SELECT * FROM ad_bookings WHERE id = ? AND publication_id = ?").bind(id, pubId).first<BookingRow>();
  if (!b || b.status === "pending_payment") throw errors.notFound("Booking");
  return b;
}

adsPublications.get("/:id/ad-bookings", async (c) => {
  const pub = await ownPub(c.env, c.req.param("id"), c.get("principal").accountId);
  const status = c.req.query("status");
  const ok = ["pending_review", "approved", "delivered", "rejected", "refunded", "expired"];
  if (status && !ok.includes(status)) throw errors.validation(`status must be one of ${ok.join(", ")}.`);
  const rows = await c.env.DB.prepare(`SELECT * FROM ad_bookings WHERE publication_id = ? AND status != 'pending_payment' ${status ? "AND status = ?" : ""} ORDER BY CASE status WHEN 'pending_review' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END, run_date DESC LIMIT 200`)
    .bind(...(status ? [pub.id, status] : [pub.id]))
    .all<BookingRow>();
  const data = [];
  for (const b of rows.results) data.push(await bookingPublic(c.env, b));
  return c.json({ object: "list", data });
});

adsPublications.get("/:id/ad-bookings/:bk", async (c) => {
  const pub = await ownPub(c.env, c.req.param("id"), c.get("principal").accountId);
  return c.json(await bookingPublic(c.env, await ownBooking(c.env, pub.id, c.req.param("bk")), true));
});

adsPublications.post("/:id/ad-bookings/:bk/approve", async (c) => {
  const pub = await ownPub(c.env, c.req.param("id"), c.get("principal").accountId);
  const b = await ownBooking(c.env, pub.id, c.req.param("bk"));
  if (b.status !== "pending_review") throw errors.conflict(`This ad is already ${b.status.replace("_", " ")}.`);
  await approveBooking(c.env, b);
  return c.json(await bookingPublic(c.env, await ownBooking(c.env, pub.id, b.id)));
});

adsPublications.post("/:id/ad-bookings/:bk/reject", async (c) => {
  const p = c.get("principal");
  const pub = await ownPub(c.env, c.req.param("id"), p.accountId);
  const b = await ownBooking(c.env, pub.id, c.req.param("bk"));
  const d = await body(c.req.raw, z.object({ reason: z.string().trim().max(300).nullable().optional() }));
  if (b.status !== "pending_review" && b.status !== "approved") throw errors.conflict(`This ad is already ${b.status.replace("_", " ")} and can't be rejected.`);
  await needAccount(c.env, p.accountId);
  await viaStripe(refundBooking(c.env, b, "rejected", d.reason || null));
  return c.json(await bookingPublic(c.env, await ownBooking(c.env, pub.id, b.id)));
});
