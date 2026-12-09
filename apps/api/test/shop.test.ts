import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { call, fakePostal, testEnv, type FakePostal } from "./helpers";

const OWNER = "test-owner-token";
const KEY = "rk_live_fakeShopAbCd";

let postal: FakePostal;
type Req = { method: string; path: string; auth: string | null; body: URLSearchParams };
let stripe: { calls: Req[]; sessions: Record<string, any>; hooks: Record<string, string>; n: number };

/** In-memory Stripe for one-time payments on the creator's own account. */
function fakeStripe() {
  stripe = { calls: [], sessions: {}, hooks: {}, n: 0 };
  const base = vi.mocked(globalThis.fetch).getMockImplementation()!;
  vi.mocked(globalThis.fetch).mockImplementation(async (input: any, init?: any) => {
    const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
    if (url.hostname !== "api.stripe.com") return base(input, init);
    const method = init?.method ?? "GET";
    const body = new URLSearchParams(method === "GET" ? url.search : String(init?.body ?? ""));
    const auth = new Headers(init?.headers).get("authorization")?.replace(/^Bearer /, "") ?? null;
    stripe.calls.push({ method, path: url.pathname, auth, body });
    const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json" } });
    if (auth !== KEY) return json({ error: { message: "Invalid API Key provided" } }, 401);
    const id = (p: string) => `${p}_${++stripe.n}`;
    const p = url.pathname;
    if (p === "/v1/account") return json({ id: "acct_shop", country: "BR", default_currency: "brl", charges_enabled: true, payouts_enabled: true, details_submitted: true });
    if (p === "/v1/webhook_endpoints" && method === "POST") {
      const secret = `whsec_${id("t")}`;
      stripe.hooks[body.get("url")!] = secret;
      return json({ id: id("we"), secret });
    }
    if (p === "/v1/prices" && method === "GET") return json({ object: "list", data: [] });
    if (p === "/v1/products" || p.startsWith("/v1/products/")) return json({ id: p.split("/")[3] ?? id("prod") });
    if (p === "/v1/prices") return json({ id: id("price") });
    if (p.startsWith("/v1/prices/")) return json({ id: p.split("/")[3] });
    if (p === "/v1/checkout/sessions" && method === "POST") {
      const sid = id("cs_test_shop");
      const md = Object.fromEntries([...body].filter(([k]) => k.startsWith("metadata[")).map(([k, v]) => [k.slice(9, -1), v]));
      stripe.sessions[sid] = { id: sid, mode: body.get("mode"), status: "open", payment_status: "unpaid", metadata: md };
      return json({ id: sid, url: `https://checkout.stripe.com/c/pay/${sid}` });
    }
    if (p.startsWith("/v1/checkout/sessions/")) return json(stripe.sessions[p.split("/")[4]!] ?? {}, stripe.sessions[p.split("/")[4]!] ? 200 : 404);
    return json({ error: { message: `unexpected ${method} ${p}` } }, 400);
  });
}

beforeEach(() => {
  postal = fakePostal();
  fakeStripe();
});
afterEach(() => vi.restoreAllMocks());

async function account() {
  const r = await call("/admin/accounts", { method: "POST", token: OWNER, json: { name: "Shop", email: `s${Math.random()}@example.com`, plan: "pro" } });
  expect(r.status).toBe(201);
  return r.body as { id: string; api_key: string };
}

async function raw(path: string, init: { method?: string; headers?: Record<string, string> } = {}) {
  const { route } = await import("../src/index");
  const { createExecutionContext, waitOnExecutionContext } = await import("cloudflare:test");
  const ctx = createExecutionContext();
  const host = path.startsWith("/n/") ? "https://novaemail.online" : "https://api.novamail.nexaclouds.online";
  const r = await route(new Request(`${host}${path}`, { method: init.method ?? "GET", headers: { "user-agent": "Mozilla/5.0 (iPhone)", ...init.headers }, redirect: "manual" }), testEnv as any, ctx);
  await waitOnExecutionContext(ctx);
  return { status: r.status, headers: r.headers, text: await r.text() };
}

async function event(accountId: string, evt: Record<string, unknown>) {
  const body = JSON.stringify(evt);
  const t = Math.floor(Date.now() / 1000);
  const secret = Object.entries(stripe.hooks).find(([u]) => u.endsWith(`/hooks/stripe-creator/${accountId}`))![1];
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = [...new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${t}.${body}`)))].map((b) => b.toString(16).padStart(2, "0")).join("");
  return call(`/hooks/stripe-creator/${accountId}`, { method: "POST", body, headers: { "content-type": "application/json", "stripe-signature": `t=${t},v1=${mac}` } });
}

const lastSession = () => Object.values(stripe.sessions).at(-1)!;
const pay = (sid: string, extra: Record<string, unknown> = {}) => (stripe.sessions[sid] = { ...stripe.sessions[sid], status: "complete", payment_status: "paid", currency: "brl", customer_details: { email: "Buyer@Example.com", name: "Bia" }, ...extra });
const pathOf = (u: string) => new URL(u).pathname + new URL(u).search;

describe("digital products and tips (0% fee, creator's own Stripe)", () => {
  it("sells a file, delivers it by e-mail, counts downloads and revokes on refund", async () => {
    const acc = await account();
    const sys = await account();
    const dom = await call("/domains", { method: "POST", token: sys.api_key, json: { name: "example.com" } });
    postal.domainVerified = true;
    await call(`/domains/${dom.body.id}/verify`, { method: "POST", token: sys.api_key });
    Object.assign(testEnv, { SYSTEM_ACCOUNT_ID: sys.id, SYSTEM_FROM: "NovaMail <no-reply@example.com>" });
    const pub = (await call("/publications", { method: "POST", token: acc.api_key, json: { name: "Finanças da Bia", language: "pt-BR" } })).body;

    // Needs Stripe first.
    expect((await call(`/publications/${pub.id}/products`, { method: "POST", token: acc.api_key, json: { name: "Planilha", currency: "brl", price_cents: 2900 } })).status).toBe(409);
    expect((await call("/monetize/stripe-key", { method: "POST", token: acc.api_key, json: { secret_key: KEY } })).status).toBe(201);

    // 1. A file product: not for sale until the file is uploaded.
    const prod = await call(`/publications/${pub.id}/products`, { method: "POST", token: acc.api_key, json: { name: "Planilha de Finanças 2027", description: "Controle de gastos.\n\nCom gráficos prontos.", currency: "brl", price_cents: 2900 } });
    expect(prod.status).toBe(201);
    expect(prod.body).toMatchObject({ delivery: "file", ready: false, file: null });
    expect((await raw(`/n/${pub.slug}/shop`)).status).toBe(404);
    const bytes = new TextEncoder().encode("%PDF-1.7 planilha secreta");
    const fd = new FormData();
    fd.append("file", new File([bytes], "planilha-2027.pdf", { type: "application/pdf" }));
    const up = await call(`/publications/${pub.id}/products/${prod.body.id}/file`, { method: "PUT", token: acc.api_key, body: fd });
    expect(up.status).toBe(200);
    expect(up.body).toMatchObject({ ready: true, file: { name: "planilha-2027.pdf", content_type: "application/pdf", size: bytes.length } });
    // The file is private: no public media URL serves it.
    expect((await raw(`/m/pf_${prod.body.id}`)).status).toBe(404);

    // A link product (bigger courses, Notion, Drive…).
    const linkProd = await call(`/publications/${pub.id}/products`, { method: "POST", token: acc.api_key, json: { name: "Curso em vídeo", currency: "brl", price_cents: 9700, delivery: "link", link_url: "https://example.com/curso-secreto" } });
    expect(linkProd.body.ready).toBe(true);
    expect((await call(`/publications/${pub.id}/products`, { method: "POST", token: acc.api_key, json: { name: "Sem link", currency: "brl", price_cents: 100, delivery: "link" } })).status).toBe(422);

    // 2. The website: shop, product page (Product JSON-LD), menu entry, sitemap.
    const shop = await raw(`/n/${pub.slug}/shop`);
    expect(shop.status).toBe(200);
    expect(shop.text).toContain("Planilha de Finanças 2027");
    expect(shop.text).toMatch(/Comprar · R\$\s?29</);
    expect(shop.text).not.toContain("curso-secreto");
    const page = await raw(`/n/${pub.slug}/shop/${prod.body.id}`);
    expect(page.text).toContain('"@type":"Product"');
    expect(page.text).toContain('"price":"29.00"');
    expect((await raw(`/n/${pub.slug}/`)).text).toContain(`/n/${pub.slug}/shop">Loja`);
    expect((await raw(`/n/${pub.slug}/sitemap.xml`)).text).toContain(`/shop/${prod.body.id}`);

    // 3. Buy: Checkout in payment mode on the creator's account, no platform fee.
    expect((await raw(`/n/${pub.slug}/buy/${prod.body.id}`, { method: "HEAD" })).status).toBe(405);
    const go = await raw(`/n/${pub.slug}/buy/${prod.body.id}`);
    expect(go.status).toBe(303);
    expect(go.headers.get("location")).toMatch(/^https:\/\/checkout\.stripe\.com\//);
    const cs = stripe.calls.filter((c) => c.path === "/v1/checkout/sessions" && c.method === "POST").at(-1)!;
    expect(cs.auth).toBe(KEY);
    expect(Object.fromEntries(cs.body)).toMatchObject({ mode: "payment", "metadata[nm_kind]": "product", "metadata[nm_product]": prod.body.id, locale: "pt-BR" });
    expect([...cs.body.keys()].some((k) => k.includes("application_fee"))).toBe(false);

    // 4. Paid: the thank-you page records it and shows the download; the buyer gets it by e-mail too.
    const sid = lastSession().id;
    pay(sid, { amount_total: 2900, payment_intent: "pi_file" });
    const thanks = await raw(`/n/${pub.slug}/thanks?session_id=${sid}`);
    expect(thanks.text).toContain("Pagamento confirmado");
    const dl = thanks.text.match(/href="(https:[^"]*\/g\/download\/[^"]+)"/)![1]!;
    const buyerMail = postal.sent.find((m) => m.to.includes("buyer@example.com"))!;
    expect(buyerMail.subject).toBe("Sua compra: Planilha de Finanças 2027");
    expect(buyerMail.html_body).toContain(dl);
    expect(postal.sent.some((m) => m.subject === "Nova venda: Planilha de Finanças 2027")).toBe(true);
    // The webhook arriving later doesn't record or e-mail twice.
    const before = postal.sent.length;
    expect((await event(acc.id, { id: "evt_p1", type: "checkout.session.completed", data: { object: stripe.sessions[sid] } })).status).toBe(200);
    expect(postal.sent.length).toBe(before);
    expect((await testEnv.DB.prepare("SELECT COUNT(*) AS n FROM one_time_payments WHERE stripe_session = ?").bind(sid).first<{ n: number }>())!.n).toBe(1);

    // 5. Download: the real file, as an attachment; link previews don't use up downloads; forged links fail.
    const file = await raw(pathOf(dl));
    expect(file.status).toBe(200);
    expect(file.text).toBe("%PDF-1.7 planilha secreta");
    expect(file.headers.get("content-disposition")).toContain('filename="planilha-2027.pdf"');
    expect(file.headers.get("cache-control")).toBe("private, no-store");
    await raw(pathOf(dl), { headers: { "user-agent": "Slackbot-LinkExpanding 1.0" } });
    expect((await testEnv.DB.prepare("SELECT downloads FROM one_time_payments WHERE stripe_session = ?").bind(sid).first<{ downloads: number }>())!.downloads).toBe(1);
    expect((await raw(pathOf(dl).replace(/\.[^.]+$/, ".AAAAAAAAAAAAAAAAAAAAAAAA"))).status).toBe(404);

    // 6. Archived product: off the shop, but the buyer keeps the download.
    expect((await call(`/publications/${pub.id}/products/${prod.body.id}`, { method: "DELETE", token: acc.api_key })).body.archived).toBe(true);
    expect((await raw(`/n/${pub.slug}/shop/${prod.body.id}`)).status).toBe(404);
    expect((await raw(pathOf(dl))).status).toBe(200);

    // 7. Full refund in Stripe revokes the link.
    await event(acc.id, { id: "evt_r1", type: "charge.refunded", data: { object: { payment_intent: "pi_file", refunded: true, amount: 2900, amount_refunded: 2900 } } });
    const gone = await raw(pathOf(dl));
    expect(gone.text).toContain("reembolsada");

    // 8. Link product: the download link sends the buyer to the creator's link.
    await raw(`/n/${pub.slug}/buy/${linkProd.body.id}`);
    const sid2 = lastSession().id;
    pay(sid2, { amount_total: 9700, payment_intent: "pi_link" });
    await event(acc.id, { id: "evt_p2", type: "checkout.session.completed", data: { object: stripe.sessions[sid2] } });
    const mail2 = postal.sent.filter((m) => m.subject === "Sua compra: Curso em vídeo").at(-1)!;
    const link2 = String(mail2.html_body).match(/href="(https:[^"]*\/g\/download\/[^"]+)"/)![1]!;
    const redir = await raw(pathOf(link2));
    expect(redir.status).toBe(302);
    expect(redir.headers.get("location")).toBe("https://example.com/curso-secreto");

    // 9. Sales list: the refund doesn't count as revenue; CSV export.
    const sales = await call(`/publications/${pub.id}/payments`, { token: acc.api_key });
    expect(sales.body.stats).toMatchObject({ products_sold: 1, tips_received: 0, revenue_cents: { brl: { products: 9700, tips: 0 } } });
    expect(sales.body.data.map((r: any) => r.status).sort()).toEqual(["paid", "refunded"]);
    const { app } = await import("../src/index");
    const csv = await app.request(`/publications/${pub.id}/payments?format=csv`, { headers: { authorization: `Bearer ${acc.api_key}` } }, testEnv);
    expect(await csv.text()).toContain("product,Curso em vídeo,buyer@example.com,Bia,97.00,brl,paid");
  }, 90_000);

  it("takes tips (preset or typed amount) and waits for Pix to confirm", async () => {
    const acc = await account();
    const pub = (await call("/publications", { method: "POST", token: acc.api_key, json: { name: "Café com Letras", language: "pt-BR" } })).body;
    expect((await call(`/publications/${pub.id}/tips`, { method: "PUT", token: acc.api_key, json: { enabled: true, currency: "brl", amounts: [1000, 500] } })).status).toBe(409);
    await call("/monetize/stripe-key", { method: "POST", token: acc.api_key, json: { secret_key: KEY } });
    expect((await raw(`/n/${pub.slug}/tip`)).status).toBe(404);
    const set = await call(`/publications/${pub.id}/tips`, { method: "PUT", token: acc.api_key, json: { enabled: true, currency: "brl", amounts: [1000, 500, 500], message: "Cada café vira uma edição nova." } });
    expect(set.body).toMatchObject({ enabled: true, amounts: [500, 1000] });

    const tip = await raw(`/n/${pub.slug}/tip`);
    expect(tip.text).toContain("Cada café vira uma edição nova.");
    expect(tip.text).toMatch(/R\$\s?5/);
    expect(tip.headers.get("content-security-policy")).toContain("form-action 'self'");
    expect((await raw(`/n/${pub.slug}/`)).text).toContain(`/n/${pub.slug}/tip">Gorjeta`);

    // Preset and typed amounts; too small is refused.
    expect((await raw(`/n/${pub.slug}/tip/pay?cents=500`)).status).toBe(303);
    let cs = stripe.calls.filter((c) => c.path === "/v1/checkout/sessions").at(-1)!;
    expect(Object.fromEntries(cs.body)).toMatchObject({ mode: "payment", submit_type: "donate", "line_items[0][price_data][unit_amount]": "500", "line_items[0][price_data][currency]": "brl", "metadata[nm_kind]": "tip" });
    expect((await raw(`/n/${pub.slug}/tip/pay?amount=12,50`)).status).toBe(303);
    cs = stripe.calls.filter((c) => c.path === "/v1/checkout/sessions").at(-1)!;
    expect(cs.body.get("line_items[0][price_data][unit_amount]")).toBe("1250");
    expect((await raw(`/n/${pub.slug}/tip/pay?amount=0,50`)).text).toContain("A gorjeta mínima");

    // Pix: completed but not paid yet → nothing; confirmed later → recorded once.
    const sid = lastSession().id;
    stripe.sessions[sid] = { ...stripe.sessions[sid], status: "complete", payment_status: "unpaid", amount_total: 1250, currency: "brl", customer_details: { email: "fan@example.com" } };
    await event(acc.id, { id: "evt_t1", type: "checkout.session.completed", data: { object: stripe.sessions[sid] } });
    expect((await raw(`/n/${pub.slug}/thanks?session_id=${sid}`)).text).toContain("Aguardando o pagamento");
    stripe.sessions[sid].payment_status = "paid";
    await event(acc.id, { id: "evt_t2", type: "checkout.session.async_payment_succeeded", data: { object: stripe.sessions[sid] } });
    expect((await raw(`/n/${pub.slug}/thanks?session_id=${sid}`)).text).toContain("Sua gorjeta chegou");
    expect(postal.sent.filter((m) => m.subject === "Obrigado por apoiar Café com Letras")).toHaveLength(1);
    const sales = await call(`/publications/${pub.id}/payments?kind=tip`, { token: acc.api_key });
    expect(sales.body.stats).toMatchObject({ tips_received: 1, revenue_cents: { brl: { tips: 1250 } } });

    // Turning tips off hides the page.
    await call(`/publications/${pub.id}/tips`, { method: "PUT", token: acc.api_key, json: { enabled: false, currency: "brl", amounts: [500] } });
    expect((await raw(`/n/${pub.slug}/tip`)).status).toBe(404);
  }, 90_000);

  it("keeps creators apart", async () => {
    const a = await account();
    const b = await account();
    await call("/monetize/stripe-key", { method: "POST", token: a.api_key, json: { secret_key: KEY } });
    const pub = (await call("/publications", { method: "POST", token: a.api_key, json: { name: "Mine" } })).body;
    const prod = (await call(`/publications/${pub.id}/products`, { method: "POST", token: a.api_key, json: { name: "Guide", currency: "usd", price_cents: 900, delivery: "link", link_url: "https://example.com/g" } })).body;
    expect((await call(`/publications/${pub.id}/products`, { token: b.api_key })).status).toBe(404);
    expect((await call(`/publications/${pub.id}/products/${prod.id}`, { method: "PATCH", token: b.api_key, json: { price_cents: 100 } })).status).toBe(404);
    expect((await call(`/publications/${pub.id}/payments`, { token: b.api_key })).status).toBe(404);
    // A product page slug can't be taken by a page.
    const pg = await call(`/publications/${pub.id}/posts`, { method: "POST", token: a.api_key, json: { kind: "page", title: "Shop", slug: "shop", text: "x", status: "published" } });
    expect(pg.body.slug).not.toBe("shop");
    // Deleting the site removes its products and private files.
    await call(`/publications/${pub.id}`, { method: "DELETE", token: a.api_key });
    expect(await testEnv.DB.prepare("SELECT 1 FROM digital_products WHERE id = ?").bind(prod.id).first()).toBeNull();
  }, 60_000);
});
