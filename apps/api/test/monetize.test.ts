import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { call, fakePostal, testEnv, type FakePostal } from "./helpers";

const OWNER = "test-owner-token";
const CONNECT_SECRET = "whsec_connect_test";

let postal: FakePostal;
type Req = { method: string; path: string; account: string | null; body: URLSearchParams };
let stripe: { calls: Req[]; sessions: Record<string, any>; subs: Record<string, any>; n: number };

/** In-memory Stripe for Connect calls (platform + creator accounts), layered over the Postal fake. */
function fakeStripe() {
  stripe = { calls: [], sessions: {}, subs: {}, n: 0 };
  const base = vi.mocked(globalThis.fetch).getMockImplementation()!;
  vi.mocked(globalThis.fetch).mockImplementation(async (input: any, init?: any) => {
    const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
    if (url.hostname !== "api.stripe.com") return base(input, init);
    const h = new Headers(init?.headers);
    const method = init?.method ?? "GET";
    const body = new URLSearchParams(method === "GET" ? url.search : String(init?.body ?? ""));
    const req: Req = { method, path: url.pathname, account: h.get("stripe-account"), body };
    stripe.calls.push(req);
    const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json" } });
    const id = (p: string) => `${p}_${++stripe.n}`;
    const p = url.pathname;
    if (p === "/v1/accounts" && method === "POST") return json({ id: "acct_creator1", country: body.get("country"), default_currency: "brl", charges_enabled: false });
    if (p.startsWith("/v1/accounts/")) return json({ id: "acct_creator1", country: "BR", default_currency: "brl", charges_enabled: true, payouts_enabled: true, details_submitted: true, requirements: { currently_due: [] } });
    if (p === "/v1/account_links") return json({ url: "https://connect.stripe.com/setup/s/acct_creator1/xyz", expires_at: Math.floor(Date.now() / 1000) + 300 });
    if (p === "/v1/webhook_endpoints") return json({ id: "we_1", secret: CONNECT_SECRET });
    if (p === "/v1/products" || p.startsWith("/v1/products/")) return json({ id: p.split("/")[3] ?? id("prod") });
    if (p === "/v1/prices") return json({ id: id(`price_${body.get("recurring[interval]")}`) });
    if (p.startsWith("/v1/prices/")) return json({ id: p.split("/")[3] });
    if (p === "/v1/coupons") return json({ id: id("coupon") });
    if (p === "/v1/promotion_codes" || p.startsWith("/v1/promotion_codes/")) return json({ id: p.split("/")[3] ?? id("promo") });
    if (p === "/v1/checkout/sessions" && method === "POST") {
      const sid = id("cs_test_session");
      stripe.sessions[sid] = { id: sid, status: "open", metadata: { nm_pub: body.get("metadata[nm_pub]"), nm_tier: body.get("metadata[nm_tier]") } };
      return json({ id: sid, url: `https://checkout.stripe.com/c/pay/${sid}` });
    }
    if (p.startsWith("/v1/checkout/sessions/")) return json(stripe.sessions[p.split("/")[4]!] ?? {}, stripe.sessions[p.split("/")[4]!] ? 200 : 404);
    if (p.startsWith("/v1/subscriptions/")) return json(stripe.subs[p.split("/")[3]!] ?? {}, stripe.subs[p.split("/")[3]!] ? 200 : 404);
    if (p.startsWith("/v1/customers/")) return json({ id: p.split("/")[3], email: "reader@example.com" });
    if (p === "/v1/billing_portal/configurations") return json({ id: "bpc_1" });
    if (p === "/v1/billing_portal/sessions") return json({ url: "https://billing.stripe.com/p/session/creator" });
    return json({ error: { message: `unexpected ${method} ${p}` } }, 400);
  });
}

beforeEach(() => {
  postal = fakePostal();
  fakeStripe();
  Object.assign(testEnv, { STRIPE_SECRET_KEY: "sk_test_x" });
});
afterEach(() => {
  delete (testEnv as any).STRIPE_SECRET_KEY;
  vi.restoreAllMocks();
});

async function account() {
  const r = await call("/admin/accounts", { method: "POST", token: OWNER, json: { name: "Creator", email: `c${Math.random()}@example.com`, plan: "pro" } });
  expect(r.status).toBe(201);
  return r.body as { id: string; api_key: string };
}

async function site(path: string, headers: Record<string, string> = {}, method = "GET") {
  const { route } = await import("../src/index");
  const { createExecutionContext, waitOnExecutionContext } = await import("cloudflare:test");
  const ctx = createExecutionContext();
  const host = path.startsWith("/n/") ? "https://novaemail.online" : "https://api.novamail.nexaclouds.online";
  const r = await route(new Request(`${host}${path}`, { method, headers: { "user-agent": "Mozilla/5.0 (iPhone)", ...headers } }), testEnv as any, ctx);
  await waitOnExecutionContext(ctx);
  return { status: r.status, headers: r.headers, text: await r.text() };
}

async function connectEvent(evt: Record<string, unknown>) {
  const body = JSON.stringify(evt);
  const t = Math.floor(Date.now() / 1000);
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(CONNECT_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = [...new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${t}.${body}`)))].map((b) => b.toString(16).padStart(2, "0")).join("");
  return call("/hooks/stripe-connect", { method: "POST", body, headers: { "content-type": "application/json", "stripe-signature": `t=${t},v1=${mac}` } });
}

const subObj = (o: Record<string, unknown>) => ({
  id: "sub_reader1",
  customer: "cus_reader1",
  status: "trialing",
  items: { data: [{ price: { unit_amount: 19900, currency: "brl", recurring: { interval: "year" } }, quantity: 1 }] },
  discount: { coupon: { id: "coupon_x", percent_off: 20 } },
  trial_end: Math.floor(Date.now() / 1000) + 7 * 86400,
  current_period_end: Math.floor(Date.now() / 1000) + 7 * 86400,
  cancel_at_period_end: false,
  created: Math.floor(Date.now() / 1000),
  ...o,
});

describe("paid newsletters (0% fee, Stripe Connect direct charges)", () => {
  it("connects Stripe, sells tiers with trial and coupon, unlocks paid posts and follows the subscription", async () => {
    const acc = await account();
    // Platform notices (new paid subscriber) go out from the system account.
    const sys = await account();
    const dom = await call("/domains", { method: "POST", token: sys.api_key, json: { name: "example.com" } });
    postal.domainVerified = true;
    await call(`/domains/${dom.body.id}/verify`, { method: "POST", token: sys.api_key });
    Object.assign(testEnv, { SYSTEM_ACCOUNT_ID: sys.id, SYSTEM_FROM: "NovaMail <no-reply@example.com>" });

    const pub = (await call("/publications", { method: "POST", token: acc.api_key, json: { name: "Money Notes", language: "pt-BR" } })).body;
    let m = await call("/monetize", { token: acc.api_key });
    expect(m.body).toMatchObject({ available: true, platform_fee_percent: 0, stripe: null });
    expect((await call(`/publications/${pub.id}/tiers`, { method: "POST", token: acc.api_key, json: { name: "Premium", currency: "brl", monthly_cents: 1990 } })).status).toBe(409);

    // 1. Connect: a creator-owned account (full Stripe Dashboard, creator pays fees and owns disputes) + onboarding link.
    const con = await call("/monetize/connect", { method: "POST", token: acc.api_key, json: { country: "br" } });
    expect(con.status).toBe(200);
    expect(con.body.url).toContain("connect.stripe.com");
    const created = stripe.calls.find((c) => c.path === "/v1/accounts")!;
    expect(Object.fromEntries(created.body)).toMatchObject({ "controller[stripe_dashboard][type]": "full", "controller[fees][payer]": "account", "controller[losses][payments]": "stripe", country: "BR" });
    const hook = stripe.calls.find((c) => c.path === "/v1/webhook_endpoints")!;
    expect(hook.body.get("connect")).toBe("true");
    expect(hook.body.get("url")).toMatch(/\/hooks\/stripe-connect$/);
    const sealed = await testEnv.DB.prepare("SELECT value FROM platform_settings WHERE key = 'connect_webhook'").first<{ value: string }>();
    expect(sealed!.value).not.toContain(CONNECT_SECRET);

    // Not live until Stripe says the account can charge (account.updated webhook).
    expect((await site(`/n/${pub.slug}/upgrade`)).status).toBe(404);
    expect((await connectEvent({ id: "evt_a1", type: "account.updated", account: "acct_creator1", data: { object: { id: "acct_creator1", charges_enabled: true, payouts_enabled: true, details_submitted: true, requirements: { currently_due: [] } } } })).status).toBe(200);
    m = await call("/monetize", { token: acc.api_key });
    expect(m.body.stripe).toMatchObject({ ready: true, charges_enabled: true });
    // Bad signature is refused.
    expect((await call("/hooks/stripe-connect", { method: "POST", body: "{}", headers: { "stripe-signature": "t=1,v1=00" } })).status).toBe(400);

    // 2. Tier + coupon, created on the creator's account.
    const tier = await call(`/publications/${pub.id}/tiers`, { method: "POST", token: acc.api_key, json: { name: "Premium", currency: "brl", monthly_cents: 1990, yearly_cents: 19900, trial_days: 7, benefits: ["Edição extra toda sexta", "Arquivo completo"] } });
    expect(tier.status).toBe(201);
    expect(stripe.calls.filter((c) => c.path === "/v1/prices").every((c) => c.account === "acct_creator1")).toBe(true);
    expect((await call(`/publications/${pub.id}/tiers`, { method: "POST", token: acc.api_key, json: { name: "Free?", currency: "brl" } })).status).toBe(422);
    const cpn = await call(`/publications/${pub.id}/coupons`, { method: "POST", token: acc.api_key, json: { code: "amigo20", percent_off: 20 } });
    expect(cpn.status).toBe(201);
    expect(cpn.body).toMatchObject({ code: "AMIGO20", active: true });
    expect((await call(`/publications/${pub.id}/coupons`, { method: "POST", token: acc.api_key, json: { code: "AMIGO20", percent_off: 10 } })).status).toBe(409);

    // 3. The website sells it: plans page, coupon banner, checkout as a direct charge with no platform fee.
    const up = await site(`/n/${pub.slug}/upgrade?coupon=amigo20`);
    expect(up.status).toBe(200);
    expect(up.text).toContain("Premium");
    expect(up.text).toContain("7 dias grátis");
    expect(up.text).toContain("Cupom AMIGO20: 20%");
    expect(up.text).toMatch(/R\$\s?19,90/);
    expect(up.text).toContain("economize 17%");
    expect((await site(`/n/${pub.slug}/`)).text).toContain(`/n/${pub.slug}/upgrade`);
    expect((await site(`/n/${pub.slug}/subscribe/${tier.body.id}?interval=year&coupon=AMIGO20`, {}, "HEAD")).status).toBe(405);
    const go = await site(`/n/${pub.slug}/subscribe/${tier.body.id}?interval=year&coupon=AMIGO20`);
    expect(go.status).toBe(303);
    expect(go.headers.get("location")).toMatch(/^https:\/\/checkout\.stripe\.com\//);
    const cs = stripe.calls.find((c) => c.path === "/v1/checkout/sessions" && c.method === "POST")!;
    expect(cs.account).toBe("acct_creator1");
    const csb = Object.fromEntries(cs.body);
    expect(csb).toMatchObject({ mode: "subscription", "subscription_data[trial_period_days]": "7", "subscription_data[metadata][nm_pub]": pub.id, locale: "pt-BR" });
    expect(csb["discounts[0][promotion_code]"]).toMatch(/^promo_/);
    expect(csb["line_items[0][price]"]).toMatch(/^price_year/);
    expect(Object.keys(csb).some((k) => k.includes("application_fee"))).toBe(false);

    // 4. A paid post: everyone sees the start, the rest is behind the paywall (not cached).
    const html = "<p>Primeiro parágrafo aberto.</p><p>Segundo parágrafo aberto.</p><p>Terceiro parágrafo.</p><p>Quarto parágrafo SECRETO.</p><p>Quinto parágrafo SECRETO.</p>";
    const post = await call(`/publications/${pub.id}/posts`, { method: "POST", token: acc.api_key, json: { title: "Edição paga", html, status: "published", access: "paid" } });
    expect(post.status).toBe(201);
    expect(post.body.access).toBe("paid");
    let read = await site(`/n/${pub.slug}/p/${post.body.slug}`);
    expect(read.text).toContain("Primeiro parágrafo aberto.");
    expect(read.text).not.toContain("SECRETO");
    expect(read.text).toContain("Este post é para assinantes pagos");
    expect(read.text).toContain('"isAccessibleForFree":false');
    expect(read.headers.get("cache-control")).toBe("private, no-store");
    expect((await site(`/n/${pub.slug}/rss.xml`)).text).not.toContain("SECRETO");

    // 5. Back from Checkout: subscription applied right away, reader signed in on this device.
    const sid = Object.keys(stripe.sessions)[0]!;
    stripe.sessions[sid] = { ...stripe.sessions[sid], status: "complete", subscription: "sub_reader1", customer_details: { email: "Reader@Example.com" } };
    stripe.subs.sub_reader1 = subObj({ metadata: { nm_pub: pub.id, nm_tier: tier.body.id } });
    const welcome = await site(`/n/${pub.slug}/welcome?session_id=${sid}`);
    expect(welcome.status).toBe(200);
    expect(welcome.text).toContain("Boas-vindas");
    const cookie = welcome.headers.get("set-cookie")!;
    expect(cookie).toMatch(/^nm_reader=.+; Path=\/n\/.+; Max-Age=\d+; HttpOnly; Secure; SameSite=Lax$/);
    const jar = { cookie: cookie.split(";")[0]! };
    read = await site(`/n/${pub.slug}/p/${post.body.slug}`, jar);
    expect(read.text).toContain("Quinto parágrafo SECRETO.");
    expect(read.text).toContain("Minha assinatura");

    const row = await testEnv.DB.prepare("SELECT * FROM paid_subscriptions WHERE id = 'sub_reader1'").first<any>();
    expect(row).toMatchObject({ email: "reader@example.com", status: "trialing", interval: "year", amount_cents: 15920, currency: "brl", tier_id: tier.body.id });
    const contact = await testEnv.DB.prepare("SELECT tags, unsubscribed FROM contacts WHERE audience_id = ? AND email = 'reader@example.com'").bind(pub.audience_id).first<{ tags: string; unsubscribed: number }>();
    expect(JSON.parse(contact!.tags)).toEqual(expect.arrayContaining(["paid", `paid:${tier.body.id}`]));
    expect(contact!.unsubscribed).toBe(0);
    expect(postal.sent.some((x) => /Novo assinante pago em Money Notes/.test(x.subject))).toBe(true);

    // The same subscription arriving by webhook later doesn't notify twice; replays are ignored.
    const before = postal.sent.length;
    const evt = { id: "evt_s1", type: "customer.subscription.updated", account: "acct_creator1", data: { object: stripe.subs.sub_reader1 } };
    expect((await connectEvent(evt)).status).toBe(200);
    expect((await connectEvent(evt)).body).toMatchObject({ duplicate: true });
    expect(postal.sent.length).toBe(before);
    // Subscriptions NovaMail didn't create (the creator's other business) are left alone.
    await connectEvent({ id: "evt_other", type: "customer.subscription.created", account: "acct_creator1", data: { object: subObj({ id: "sub_other", metadata: {} }) } });
    expect(await testEnv.DB.prepare("SELECT 1 FROM paid_subscriptions WHERE id = 'sub_other'").first()).toBeNull();

    // 6. Account page and Stripe customer portal (configured on the creator's account).
    const accPage = await site(`/n/${pub.slug}/account`, jar);
    expect(accPage.text).toContain("Teste grátis");
    expect(accPage.text).toContain("reader@example.com");
    const portal = await site(`/n/${pub.slug}/account/portal`, jar);
    expect(portal.status).toBe(303);
    expect(portal.headers.get("location")).toContain("billing.stripe.com");
    expect(stripe.calls.find((c) => c.path === "/v1/billing_portal/configurations")!.account).toBe("acct_creator1");
    expect((await site(`/n/${pub.slug}/account`)).headers.get("location")).toBe(`/n/${pub.slug}/login?next=/account`);

    // 7. Magic-link sign-in on another device.
    const { app } = await import("../src/index");
    const { createExecutionContext, waitOnExecutionContext } = await import("cloudflare:test");
    const ctx = createExecutionContext();
    const login = await app.request(`/g/reader/login/${pub.id}`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded", "cf-connecting-ip": "10.9.9.9" }, body: `email=reader%40example.com&next=${encodeURIComponent(`/p/${post.body.slug}`)}` }, testEnv, ctx);
    await waitOnExecutionContext(ctx);
    expect(await login.text()).toContain("Confira seu e-mail");
    const mail = postal.sent.filter((x) => x.to.includes("reader@example.com")).at(-1)!;
    const link = String(mail.html_body).match(/href="([^"]*\/auth\?t=[^"]+)"/)![1]!.replace(/&amp;/g, "&");
    const auth = await site(new URL(link).pathname + new URL(link).search);
    expect(auth.status).toBe(303);
    expect(auth.headers.get("location")).toBe(`/n/${pub.slug}/p/${post.body.slug}`);
    expect(auth.headers.get("set-cookie")).toMatch(/^nm_reader=/);
    expect((await site(`/n/${pub.slug}/auth?t=forged.token`)).text).toContain("expirou");

    // 8. Dashboard numbers and export. Trials don't count as revenue yet.
    const list = await call(`/publications/${pub.id}/paid-subscribers`, { token: acc.api_key });
    expect(list.body.stats).toMatchObject({ trialing: 1, active: 0, mrr_cents: {} });
    stripe.subs.sub_reader1 = { ...stripe.subs.sub_reader1, status: "active" };
    await connectEvent({ id: "evt_s2", type: "customer.subscription.updated", account: "acct_creator1", data: { object: stripe.subs.sub_reader1 } });
    expect((await call(`/publications/${pub.id}/paid-subscribers`, { token: acc.api_key })).body.stats).toMatchObject({ active: 1, mrr_cents: { brl: 1327 } });
    const { app: a2 } = await import("../src/index");
    const csv = await a2.request(`/publications/${pub.id}/paid-subscribers?format=csv`, { headers: { authorization: `Bearer ${acc.api_key}` } }, testEnv);
    expect(await csv.text()).toContain("reader@example.com,Premium,active,year,159.20,brl,coupon_x");
    expect((await call("/monetize/connect", { method: "DELETE", token: acc.api_key })).status).toBe(409);

    // 9. Canceled: tags go, the paywall comes back.
    await connectEvent({ id: "evt_s3", type: "customer.subscription.deleted", account: "acct_creator1", data: { object: { ...stripe.subs.sub_reader1, status: "canceled", canceled_at: Math.floor(Date.now() / 1000) } } });
    const tags = await testEnv.DB.prepare("SELECT tags FROM contacts WHERE audience_id = ? AND email = 'reader@example.com'").bind(pub.audience_id).first<{ tags: string }>();
    expect(JSON.parse(tags!.tags)).not.toContain("paid");
    read = await site(`/n/${pub.slug}/p/${post.body.slug}`, jar);
    expect(read.text).not.toContain("SECRETO");

    // 10. Price change: new Stripe price for new subscribers, the old one archived.
    const upd = await call(`/publications/${pub.id}/tiers/${tier.body.id}`, { method: "PATCH", token: acc.api_key, json: { monthly_cents: 2490 } });
    expect(upd.body.monthly_cents).toBe(2490);
    expect(stripe.calls.some((c) => c.path.startsWith("/v1/prices/price_month") && c.body.get("active") === "false")).toBe(true);
    expect((await call(`/publications/${pub.id}/tiers/${tier.body.id}`, { method: "DELETE", token: acc.api_key })).body.archived).toBe(true);
    expect((await site(`/n/${pub.slug}/upgrade`)).status).toBe(404);
  }, 60_000);

  it("keeps creators apart and never reveals who subscribes", async () => {
    const a = await account();
    const b = await account();
    const pub = (await call("/publications", { method: "POST", token: a.api_key, json: { name: "Private Letter" } })).body;
    expect((await call(`/publications/${pub.id}/tiers`, { token: b.api_key })).status).toBe(404);
    expect((await call(`/publications/${pub.id}/paid-subscribers`, { token: b.api_key })).status).toBe(404);
    const { app } = await import("../src/index");
    const res = await app.request(`/g/reader/login/${pub.id}`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded", "cf-connecting-ip": "10.8.8.8" }, body: "email=nobody%40example.com" }, testEnv);
    expect(await res.text()).toContain("Check your e-mail");
    // A page slug can't take over the paid pages.
    const pg = await call(`/publications/${pub.id}/posts`, { method: "POST", token: a.api_key, json: { kind: "page", title: "Account", slug: "account", text: "x", status: "published" } });
    expect(pg.body.slug).not.toBe("account");
  });
});
