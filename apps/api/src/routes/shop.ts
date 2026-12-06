// Phase 4b dashboard/API: digital products (file or link, one-time price), tips and the sales list.
// Everything is sold on the creator's own Stripe account (0% NovaMail fee); see lib/shop.ts.
import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv, Env } from "../env";
import { prefixedId } from "../lib/crypto";
import { errors } from "../lib/http";
import { creatorCall, payoutAccount, type PayoutAccountRow } from "../lib/monetize";
import { deliverable, fileKey, MAX_FILE_BYTES, sniffFile, type PaymentRow, type ProductRow, type TipSettingsRow } from "../lib/shop";
import { planOf } from "../lib/plans";
import { body, csvCell, CURRENCIES, needAccount, viaStripe } from "./monetize";
import { ownPub, siteUrl, type PublicationRow } from "./publications";
import { STORAGE_MB } from "./templates";

export const shopPublications = new Hono<AppEnv>();

const httpsUrl = z.string().trim().max(2000).regex(/^https:\/\/[^\s]+$/, "Use a full https:// link.");
const productFields = {
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(2000).nullable(),
  image_url: httpsUrl.nullable(),
  currency: z.enum(CURRENCIES),
  price_cents: z.number().int().min(100).max(100_000_00),
  delivery: z.enum(["file", "link"]),
  link_url: httpsUrl.nullable(),
  position: z.number().int().min(0).max(100),
};
const productCreate = z.object({
  ...productFields,
  description: productFields.description.optional(),
  image_url: productFields.image_url.optional(),
  delivery: productFields.delivery.default("file"),
  link_url: productFields.link_url.optional(),
  position: productFields.position.optional(),
});
const productPatch = z.object(productFields).partial();

function productPublic(env: Env, pub: PublicationRow, p: ProductRow, sales?: { n: number; cents: number }) {
  return {
    object: "digital_product",
    id: p.id,
    publication_id: p.publication_id,
    name: p.name,
    description: p.description,
    image_url: p.image_url,
    currency: p.currency,
    price_cents: p.price_cents,
    delivery: p.delivery,
    link_url: p.link_url,
    file: p.file_key ? { name: p.file_name, content_type: p.file_type, size: p.file_size } : null,
    ready: deliverable(p) && !!p.stripe_price && p.status === "active",
    status: p.status,
    position: p.position,
    url: `${siteUrl(env, pub)}/shop/${p.id}`,
    sales: sales ?? null,
    created_at: new Date(p.created_at).toISOString(),
  };
}

async function ownProduct(env: Env, pubId: string, id: string) {
  const p = await env.DB.prepare("SELECT * FROM digital_products WHERE id = ? AND publication_id = ?").bind(id, pubId).first<ProductRow>();
  if (!p) throw errors.notFound("Product");
  return p;
}

const newPrice = (env: Env, pa: PayoutAccountRow, product: string, currency: string, cents: number, id: string) =>
  creatorCall<{ id: string }>(env, pa, "POST", "/v1/prices", { body: { product, currency, unit_amount: cents, "metadata[nm_product]": id } }).then((r) => r.id);

shopPublications.get("/:id/products", async (c) => {
  const pub = await ownPub(c.env, c.req.param("id"), c.get("principal").accountId);
  const all = c.req.query("all") === "1";
  const rows = await c.env.DB.prepare(`SELECT * FROM digital_products WHERE publication_id = ? ${all ? "" : "AND status = 'active'"} ORDER BY position, created_at`).bind(pub.id).all<ProductRow>();
  const sales = await c.env.DB.prepare("SELECT product_id, COUNT(*) AS n, SUM(amount_cents) AS cents FROM one_time_payments WHERE publication_id = ? AND kind = 'product' AND status = 'paid' GROUP BY product_id").bind(pub.id).all<{ product_id: string; n: number; cents: number }>();
  const by = new Map(sales.results.map((s) => [s.product_id, { n: s.n, cents: s.cents }]));
  return c.json({ object: "list", data: rows.results.map((p) => productPublic(c.env, pub, p, by.get(p.id) ?? { n: 0, cents: 0 })), shop_url: `${siteUrl(c.env, pub)}/shop` });
});

shopPublications.post("/:id/products", async (c) => {
  const p = c.get("principal");
  const pub = await ownPub(c.env, c.req.param("id"), p.accountId);
  const pa = await needAccount(c.env, p.accountId);
  const d = await body(c.req.raw, productCreate);
  if (d.delivery === "link" && !d.link_url) throw errors.validation("A link product needs the link buyers get (link_url).");
  const n = await c.env.DB.prepare("SELECT COUNT(*) AS n FROM digital_products WHERE publication_id = ? AND status = 'active'").bind(pub.id).first<{ n: number }>();
  if ((n?.n ?? 0) >= 50) throw errors.validation("A website can sell up to 50 products at a time.");
  const id = prefixedId("dp");
  const product = await viaStripe(
    creatorCall<{ id: string }>(c.env, pa, "POST", "/v1/products", {
      idempotency: `nm-dp-${id}`,
      body: { name: d.name.slice(0, 250), description: d.description || undefined, "images[0]": d.image_url || undefined, "metadata[nm_pub]": pub.id, "metadata[nm_product]": id },
    }),
  );
  const price = await viaStripe(newPrice(c.env, pa, product.id, d.currency, d.price_cents, id));
  const now = Date.now();
  await c.env.DB.prepare(
    "INSERT INTO digital_products (id, account_id, publication_id, name, description, image_url, currency, price_cents, delivery, link_url, stripe_product, stripe_price, position, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
  )
    .bind(id, p.accountId, pub.id, d.name, d.description ?? null, d.image_url ?? null, d.currency, d.price_cents, d.delivery, d.link_url ?? null, product.id, price, d.position ?? n?.n ?? 0, now, now)
    .run();
  return c.json(productPublic(c.env, pub, await ownProduct(c.env, pub.id, id)), 201);
});

/** A new price applies to new sales only; past buyers keep their download. */
shopPublications.patch("/:id/products/:dp", async (c) => {
  const p = c.get("principal");
  const pub = await ownPub(c.env, c.req.param("id"), p.accountId);
  const cur = await ownProduct(c.env, pub.id, c.req.param("dp"));
  if (cur.status !== "active") throw errors.validation("This product is archived.");
  const d = await body(c.req.raw, productPatch);
  if (d.currency && d.currency !== cur.currency) throw errors.validation("The currency of a product can't change. Create a new product instead.");
  const next = { ...cur, ...Object.fromEntries(Object.entries(d).filter(([, v]) => v !== undefined)) } as ProductRow;
  if (next.delivery === "link" && !next.link_url) throw errors.validation("A link product needs the link buyers get (link_url).");
  const pa = await needAccount(c.env, p.accountId);
  let price = cur.stripe_price;
  if (next.price_cents !== cur.price_cents && cur.stripe_product) {
    price = await viaStripe(newPrice(c.env, pa, cur.stripe_product, cur.currency, next.price_cents, cur.id));
    if (cur.stripe_price) await creatorCall(c.env, pa, "POST", `/v1/prices/${cur.stripe_price}`, { body: { active: "false" } }).catch(() => null);
  }
  if (cur.stripe_product && (next.name !== cur.name || next.description !== cur.description || next.image_url !== cur.image_url)) {
    await viaStripe(creatorCall(c.env, pa, "POST", `/v1/products/${cur.stripe_product}`, { body: { name: next.name.slice(0, 250), description: next.description || "", "images[0]": next.image_url || "" } }));
  }
  await c.env.DB.prepare("UPDATE digital_products SET name = ?, description = ?, image_url = ?, price_cents = ?, delivery = ?, link_url = ?, position = ?, stripe_price = ?, updated_at = ? WHERE id = ?")
    .bind(next.name, next.description, next.image_url, next.price_cents, next.delivery, next.link_url, next.position, price, Date.now(), cur.id)
    .run();
  return c.json(productPublic(c.env, pub, await ownProduct(c.env, pub.id, cur.id)));
});

/** PUT the file buyers download (multipart `file`, up to 25 MB). Stored privately; replaces the previous one. */
shopPublications.put("/:id/products/:dp/file", async (c) => {
  const p = c.get("principal");
  const pub = await ownPub(c.env, c.req.param("id"), p.accountId);
  const cur = await ownProduct(c.env, pub.id, c.req.param("dp"));
  if (!c.env.MEDIA) throw errors.validation("File uploads are not enabled on this server.");
  const form = await c.req.formData().catch(() => null);
  const file = form?.get("file");
  if (!file || typeof file === "string") throw errors.validation("Send the file in the `file` field (multipart/form-data).");
  if (file.size > MAX_FILE_BYTES) throw errors.validation("File too large: max 25 MB. For bigger files, use a link (Google Drive, Dropbox…) instead.");
  if (!file.size) throw errors.validation("The file is empty.");
  const acc = await c.env.DB.prepare("SELECT plan, (SELECT COALESCE(SUM(size),0) FROM media WHERE account_id = ?1) + (SELECT COALESCE(SUM(file_size),0) FROM digital_products WHERE account_id = ?1 AND id <> ?2) AS used FROM accounts WHERE id = ?1").bind(p.accountId, cur.id).first<{ plan: string; used: number }>();
  const limit = (STORAGE_MB[acc?.plan ?? "free"] ?? 50) * 1e6;
  if ((acc?.used ?? 0) + file.size > limit) throw errors.quota(`Storage limit reached (${Math.round(limit / 1e6)} MB on the ${planOf(acc?.plan ?? "free").label} plan).`);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = sniffFile(bytes);
  const name = (file.name || "download").replace(/[\\/\r\n]/g, "_").slice(0, 160);
  await c.env.MEDIA.put(fileKey(cur.id), bytes, { metadata: { type, account: p.accountId, product: cur.id } });
  await c.env.DB.prepare("UPDATE digital_products SET delivery = 'file', file_key = ?, file_name = ?, file_type = ?, file_size = ?, updated_at = ? WHERE id = ?").bind(fileKey(cur.id), name, type, bytes.length, Date.now(), cur.id).run();
  return c.json(productPublic(c.env, pub, await ownProduct(c.env, pub.id, cur.id)));
});

/** Stops selling. The file stays so past buyers can still download it. */
shopPublications.delete("/:id/products/:dp", async (c) => {
  const p = c.get("principal");
  const pub = await ownPub(c.env, c.req.param("id"), p.accountId);
  const cur = await ownProduct(c.env, pub.id, c.req.param("dp"));
  const pa = await payoutAccount(c.env, p.accountId);
  if (pa && cur.stripe_product) {
    if (cur.stripe_price) await creatorCall(c.env, pa, "POST", `/v1/prices/${cur.stripe_price}`, { body: { active: "false" } }).catch(() => null);
    await creatorCall(c.env, pa, "POST", `/v1/products/${cur.stripe_product}`, { body: { active: "false" } }).catch(() => null);
  }
  await c.env.DB.prepare("UPDATE digital_products SET status = 'archived', updated_at = ? WHERE id = ?").bind(Date.now(), cur.id).run();
  return c.json({ object: "digital_product", id: cur.id, archived: true });
});

// ---------------------------------------------------------------- tips

const tipInput = z.object({
  enabled: z.boolean(),
  currency: z.enum(CURRENCIES),
  amounts: z.array(z.number().int().min(100).max(1_000_000)).min(1).max(5),
  message: z.string().trim().max(300).nullable().optional(),
});
const tipPublic = (env: Env, pub: PublicationRow, t: TipSettingsRow | null) => ({
  object: "tip_settings",
  enabled: !!t?.enabled,
  currency: t?.currency ?? (pub.language === "pt-BR" ? "brl" : "usd"),
  amounts: t ? (JSON.parse(t.amounts) as number[]) : [500, 1000, 2500],
  message: t?.message ?? null,
  url: `${siteUrl(env, pub)}/tip`,
});

shopPublications.get("/:id/tips", async (c) => {
  const pub = await ownPub(c.env, c.req.param("id"), c.get("principal").accountId);
  return c.json(tipPublic(c.env, pub, await c.env.DB.prepare("SELECT * FROM tip_settings WHERE publication_id = ?").bind(pub.id).first<TipSettingsRow>()));
});

shopPublications.put("/:id/tips", async (c) => {
  const p = c.get("principal");
  const pub = await ownPub(c.env, c.req.param("id"), p.accountId);
  const d = await body(c.req.raw, tipInput);
  if (d.enabled) await needAccount(c.env, p.accountId);
  const amounts = [...new Set(d.amounts)].sort((a, b) => a - b);
  await c.env.DB.prepare(
    "INSERT INTO tip_settings (publication_id, account_id, enabled, currency, amounts, message, updated_at) VALUES (?,?,?,?,?,?,?) ON CONFLICT(publication_id) DO UPDATE SET enabled = excluded.enabled, currency = excluded.currency, amounts = excluded.amounts, message = excluded.message, updated_at = excluded.updated_at",
  )
    .bind(pub.id, p.accountId, d.enabled ? 1 : 0, d.currency, JSON.stringify(amounts), d.message ?? null, Date.now())
    .run();
  return c.json(tipPublic(c.env, pub, await c.env.DB.prepare("SELECT * FROM tip_settings WHERE publication_id = ?").bind(pub.id).first<TipSettingsRow>()));
});

// ---------------------------------------------------------------- sales (products + tips)

shopPublications.get("/:id/payments", async (c) => {
  const pub = await ownPub(c.env, c.req.param("id"), c.get("principal").accountId);
  const kind = c.req.query("kind");
  const where = kind === "product" || kind === "tip" ? "AND p.kind = ?2" : "";
  const stmt = c.env.DB.prepare(`SELECT p.*, d.name AS product_name FROM one_time_payments p LEFT JOIN digital_products d ON d.id = p.product_id WHERE p.publication_id = ?1 ${where} ORDER BY p.created_at DESC LIMIT 5000`);
  const rows = await (where ? stmt.bind(pub.id, kind) : stmt.bind(pub.id)).all<PaymentRow & { product_name: string | null }>();
  const iso = (n: number) => new Date(n).toISOString();
  const data = rows.results.map((r) => ({ object: "payment", id: r.id, kind: r.kind, product_id: r.product_id, product: r.product_name, email: r.email, name: r.name, amount_cents: r.amount_cents, currency: r.currency, status: r.status, downloads: r.downloads, created_at: iso(r.created_at) }));
  if (c.req.query("format") === "csv") {
    const head = ["date", "kind", "product", "email", "name", "amount", "currency", "status", "downloads"];
    const lines = data.map((r) => [r.created_at, r.kind, r.product, r.email, r.name, (r.amount_cents / 100).toFixed(2), r.currency, r.status, r.downloads].map(csvCell).join(","));
    return new Response(`﻿${[head.join(","), ...lines].join("\n")}`, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="${pub.slug}-sales.csv"` } });
  }
  const totals: Record<string, { products: number; tips: number }> = {};
  let products = 0;
  let tips = 0;
  for (const r of data) {
    if (r.status !== "paid") continue;
    const t = (totals[r.currency] ??= { products: 0, tips: 0 });
    if (r.kind === "product") (t.products += r.amount_cents), products++;
    else (t.tips += r.amount_cents), tips++;
  }
  return c.json({ object: "list", data, stats: { products_sold: products, tips_received: tips, revenue_cents: totals } });
});
