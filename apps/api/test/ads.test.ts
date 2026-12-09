import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { call, fakePostal, testEnv, type FakePostal } from "./helpers";

const OWNER = "test-owner-token";
const KEY = "rk_live_fakeAdsAbCd";

let postal: FakePostal;
type Req = { method: string; path: string; auth: string | null; body: URLSearchParams };
let stripe: { calls: Req[]; sessions: Record<string, any>; hooks: Record<string, string>; n: number };

/** In-memory Stripe: the creator's own account (no Connect, no platform fee). */
function fakeStripe() {
  stripe = { calls: [], sessions: {}, hooks: {}, n: Math.floor(Math.random() * 1e9) };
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
    if (p === "/v1/account") return json({ id: "acct_ads", country: "BR", default_currency: "brl", charges_enabled: true, payouts_enabled: true, details_submitted: true });
    if (p === "/v1/webhook_endpoints" && method === "POST") {
      const secret = `whsec_${id("t")}`;
      stripe.hooks[body.get("url")!] = secret;
      return json({ id: id("we"), secret });
    }
    if (p === "/v1/prices" && method === "GET") return json({ object: "list", data: [] });
    if (p === "/v1/checkout/sessions" && method === "POST") {
      const sid = id("cs_test_ads");
      const md = Object.fromEntries([...body].filter(([k]) => k.startsWith("metadata[")).map(([k, v]) => [k.slice(9, -1), v]));
      stripe.sessions[sid] = { id: sid, mode: body.get("mode"), status: "open", payment_status: "unpaid", payment_intent: null, metadata: md };
      return json({ id: sid, url: `https://checkout.stripe.com/c/pay/${sid}` });
    }
    if (p.startsWith("/v1/checkout/sessions/")) return json(stripe.sessions[p.split("/")[4]!] ?? {}, stripe.sessions[p.split("/")[4]!] ? 200 : 404);
    if (p === "/v1/refunds" && method === "POST") return json({ id: id("re"), status: "succeeded", payment_intent: body.get("payment_intent") });
    return json({ error: { message: `unexpected ${method} ${p}` } }, 400);
  });
}

beforeEach(() => {
  postal = fakePostal();
  fakeStripe();
});
afterEach(() => vi.restoreAllMocks());

async function account() {
  const r = await call("/admin/accounts", { method: "POST", token: OWNER, json: { name: "Ads", email: `ads${Math.random()}@example.com`, plan: "pro" } });
  expect(r.status).toBe(201);
  const d = await call("/domains", { method: "POST", token: r.body.api_key, json: { name: "example.com" } });
  postal.domainVerified = true;
  await call(`/domains/${d.body.id}/verify`, { method: "POST", token: r.body.api_key });
  return r.body as { id: string; api_key: string };
}

async function raw(path: string, init: { method?: string; headers?: Record<string, string>; form?: Record<string, string> } = {}) {
  const { route } = await import("../src/index");
  const { createExecutionContext, waitOnExecutionContext } = await import("cloudflare:test");
  const ctx = createExecutionContext();
  const host = path.startsWith("/n/") || path.startsWith("/sponsors") ? "https://novaemail.online" : "https://api.novamail.nexaclouds.online";
  const headers: Record<string, string> = { "user-agent": "Mozilla/5.0 (iPhone)", "cf-connecting-ip": `203.0.113.${Math.floor(Math.random() * 250) + 1}`, ...init.headers };
  let body: string | undefined;
  if (init.form) {
    body = new URLSearchParams(init.form).toString();
    headers["content-type"] = "application/x-www-form-urlencoded";
  }
  const r = await route(new Request(`${host}${path}`, { method: init.method ?? (body ? "POST" : "GET"), headers, body, redirect: "manual" }), testEnv as any, ctx);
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

/** Unwraps click-tracking redirects (/t/c/<payload>.<sig>) back to the real link. */
const real = (href: string) => {
  const m = href.replace(/&amp;/g, "&").match(/\/t\/c\/([^.]+)\./);
  if (!m) return href.replace(/&amp;/g, "&");
  return JSON.parse(atob(m[1]!.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((m[1]!.length + 3) % 4))).u as string;
};
const hrefs = (html: string) => [...html.matchAll(/href="([^"]+)"/g)].map((m) => real(m[1]!));
const sentTo = (email: string, from = 0) => postal.sent.slice(from).filter((m) => m.to?.[0] === email);
const lastSession = () => Object.values(stripe.sessions).at(-1)!;
const pay = (sid: string, pi: string) => (stripe.sessions[sid] = { ...stripe.sessions[sid], status: "complete", payment_status: "paid", payment_intent: pi, amount_total: 50000 });
const today = () => new Date().toISOString().slice(0, 10);
const plusDays = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
const AD = { slot: "top", advertiser_name: "Acme Invest", advertiser_email: "Ads@Acme.example.com", headline: "Invista com taxa zero", body: "Abra sua conta em 5 minutos.\nSem mensalidade.", cta: "Abrir conta", link_url: "https://acme.example.com/abrir?x=1", image_url: "" };

describe("sponsorships (direct payment on the creator's own Stripe)", () => {
  it("sells a placement from the media kit, puts the approved ad in the next campaign and reports unique clicks", async () => {
    const sys = await account();
    Object.assign(testEnv, { SYSTEM_ACCOUNT_ID: sys.id, SYSTEM_FROM: "NovaMail <no-reply@example.com>" });
    const acc = await account();
    const pub = (await call("/publications", { method: "POST", token: acc.api_key, json: { name: "Dinheiro Simples", language: "pt-BR" } })).body;
    await call(`/audiences/${pub.audience_id}/contacts`, { method: "POST", token: acc.api_key, json: [{ email: "ana@x.com", first_name: "Ana" }, { email: "bia@x.com", first_name: "Bia" }] });

    // Off by default; turning it on needs Stripe and a price.
    expect((await call(`/publications/${pub.id}/sponsorship`, { token: acc.api_key })).body).toMatchObject({ enabled: false, on_sale: [], stats: { subscribers: 2 } });
    expect((await raw(`/n/${pub.slug}/sponsor`)).status).toBe(404);
    const settings = { enabled: true, currency: "brl", top_cents: 50000, bottom_cents: null, category: "Finanças", audience: "Gente que quer organizar o dinheiro.", guidelines: "Sem apostas nem cripto.", min_days_ahead: 0 };
    expect((await call(`/publications/${pub.id}/sponsorship`, { method: "PUT", token: acc.api_key, json: settings })).status).toBe(409);
    expect((await call("/monetize/stripe-key", { method: "POST", token: acc.api_key, json: { secret_key: KEY } })).status).toBe(201);
    expect((await call(`/publications/${pub.id}/sponsorship`, { method: "PUT", token: acc.api_key, json: { ...settings, top_cents: null } })).status).toBe(422);
    const on = await call(`/publications/${pub.id}/sponsorship`, { method: "PUT", token: acc.api_key, json: settings });
    expect(on.status).toBe(200);
    expect(on.body.media_kit_url).toBe(`https://novaemail.online/n/${pub.slug}/sponsor`);

    // The media kit: measured audience, price, rules, the form posting to the API; linked in the footer and sitemap.
    const kit = await raw(`/n/${pub.slug}/sponsor`);
    expect(kit.status).toBe(200);
    expect(kit.text).toContain("Patrocine Dinheiro Simples");
    expect(kit.text).toMatch(/Topo do e-mail · R\$\s?500/);
    expect(kit.text).toContain("Sem apostas nem cripto.");
    expect(kit.text).toContain(`action="https://api.novamail.nexaclouds.online/g/sponsor/${pub.id}"`);
    expect(kit.text).toContain('"@type":"Service"');
    expect(kit.text).not.toContain("Rodapé do e-mail ·");
    expect((await raw(`/n/${pub.slug}/`)).text).toContain(`/n/${pub.slug}/sponsor">Anuncie`);
    expect((await raw(`/n/${pub.slug}/sitemap.xml`)).text).toContain(`/n/${pub.slug}/sponsor<`);
    // And in the public directory.
    const dir = await raw("/sponsors?lang=pt");
    expect(dir.text).toContain("Dinheiro Simples");
    expect(dir.text).toContain(`/n/${pub.slug}/sponsor`);

    // Bad input never reaches Stripe: no merge-tag lookalikes, https links only, a date not in the past.
    const sessionsBefore = Object.keys(stripe.sessions).length;
    for (const [bad, msg] of [
      [{ headline: "Olá {{email}}" }, "Preencha o título"],
      [{ link_url: "http://acme.example.com" }, "precisa começar com https://"],
      [{ run_date: plusDays(-1) }, "Escolha uma data válida"],
      [{ slot: "bottom" }, "Escolha um espaço"],
    ] as const) {
      const r = await raw(`/g/sponsor/${pub.id}`, { form: { ...AD, run_date: today(), ...bad } });
      expect(r.status).toBe(200);
      expect(r.text).toContain(msg);
    }
    expect(Object.keys(stripe.sessions)).toHaveLength(sessionsBefore);

    // A good booking: card Checkout on the creator's key, no application fee, the date is held.
    const go = await raw(`/g/sponsor/${pub.id}`, { form: { ...AD, run_date: today() } });
    expect(go.status).toBe(303);
    expect(go.headers.get("location")).toMatch(/^https:\/\/checkout\.stripe\.com\//);
    const cs = stripe.calls.filter((c) => c.path === "/v1/checkout/sessions" && c.method === "POST").at(-1)!;
    expect(cs.auth).toBe(KEY);
    expect(Object.fromEntries(cs.body)).toMatchObject({ mode: "payment", "payment_method_types[0]": "card", "metadata[nm_kind]": "ad", "line_items[0][price_data][unit_amount]": "50000", customer_email: "ads@acme.example.com", locale: "pt-BR" });
    expect([...cs.body.keys()].some((k) => k.includes("application_fee"))).toBe(false);
    const bookingId = cs.body.get("metadata[nm_booking]")!;
    expect(bookingId).toMatch(/^ad_/);
    const again = await raw(`/g/sponsor/${pub.id}`, { form: { ...AD, run_date: today() } });
    expect(again.text).toContain("acabou de ser reservada");
    // Unpaid bookings don't show in the dashboard.
    expect((await call(`/publications/${pub.id}/ad-bookings`, { token: acc.api_key })).body.data).toHaveLength(0);

    // Paid: the thank-you page records it once; the creator is asked to review, the advertiser gets the report link.
    const sid = lastSession().id;
    pay(sid, "pi_ad1");
    let s = postal.sent.length;
    const thanks = await raw(`/n/${pub.slug}/sponsor/thanks?session_id=${sid}`);
    expect(thanks.status).toBe(200);
    expect(thanks.text).toContain("Pagamento recebido!");
    const reportLink = thanks.text.match(/href="(https:\/\/api\.novamail\.nexaclouds\.online\/g\/ad-report\/[^"]+)"/)![1]!;
    expect(postal.sent.slice(s).some((m) => /Novo patrocínio para revisar/.test(m.subject))).toBe(true);
    expect(sentTo("ads@acme.example.com", s).map((m) => m.subject)).toEqual(["Seu patrocínio em Dinheiro Simples: recebido"]);
    s = postal.sent.length;
    expect((await event(acc.id, { id: "evt_ad1", type: "checkout.session.completed", data: { object: stripe.sessions[sid] } })).status).toBe(200);
    expect(postal.sent.length).toBe(s);
    expect((await raw(`/n/${pub.slug}/sponsor/thanks?session_id=${sid}`, { method: "HEAD" })).status).toBe(405);

    const list = await call(`/publications/${pub.id}/ad-bookings`, { token: acc.api_key });
    expect(list.body.data).toHaveLength(1);
    expect(list.body.data[0]).toMatchObject({ id: bookingId, status: "pending_review", advertiser_email: "ads@acme.example.com", headline: AD.headline, price_cents: 50000 });
    expect((await raw(reportLink.replace("https://api.novamail.nexaclouds.online", ""))).text).toContain("Aguardando aprovação");

    // Approve → the advertiser is told; it can't be approved twice.
    s = postal.sent.length;
    expect((await call(`/publications/${pub.id}/ad-bookings/${bookingId}/approve`, { method: "POST", token: acc.api_key })).body.status).toBe("approved");
    expect(sentTo("ads@acme.example.com", s).map((m) => m.subject)).toEqual(["Aprovado: seu patrocínio em Dinheiro Simples"]);
    expect((await call(`/publications/${pub.id}/ad-bookings/${bookingId}/approve`, { method: "POST", token: acc.api_key })).status).toBe(409);

    // The next campaign carries it at the top, with a personal click link, for every recipient.
    const { processBroadcasts } = await import("../src/routes/marketing");
    const bc = await call("/broadcasts", { method: "POST", token: acc.api_key, json: { audience_id: pub.audience_id, from: "News <news@example.com>", subject: "Edição 1", html: "<html><body><p>Oi {{first_name}}, a edição de hoje.</p></body></html>", text: "Oi {{first_name}}" } });
    await call(`/broadcasts/${bc.body.id}/send`, { method: "POST", token: acc.api_key });
    s = postal.sent.length;
    await processBroadcasts(testEnv);
    const ana = sentTo("ana@x.com", s)[0];
    const bia = sentTo("bia@x.com", s)[0];
    for (const m of [ana, bia]) {
      expect(m.html_body).toContain("Patrocinado por Acme Invest");
      expect(m.html_body).toContain("Invista com taxa zero");
      expect(m.html_body.indexOf("Invista com taxa zero")).toBeLessThan(m.html_body.indexOf("a edição de hoje"));
      expect(m.plain_body).toContain("Abrir conta: https://api.novamail.nexaclouds.online/g/ad/");
    }
    const adLink = (m: any) => hrefs(m.html_body).find((h) => h.includes(`/g/ad/${bookingId}/`))!;
    expect(adLink(ana)).not.toBe(adLink(bia));
    const booked = await call(`/publications/${pub.id}/ad-bookings/${bookingId}`, { token: acc.api_key });
    expect(booked.body).toMatchObject({ status: "delivered", broadcast_id: bc.body.id, report: { recipients: 2 } });

    // A later campaign doesn't repeat it; an unused {{sponsor}} tag disappears.
    const bc2 = await call("/broadcasts", { method: "POST", token: acc.api_key, json: { audience_id: pub.audience_id, from: "News <news@example.com>", subject: "Edição 2", html: "<p>{{sponsor}}Edição dois</p>" } });
    await call(`/broadcasts/${bc2.body.id}/send`, { method: "POST", token: acc.api_key });
    s = postal.sent.length;
    await processBroadcasts(testEnv);
    const ana2 = sentTo("ana@x.com", s)[0];
    expect(ana2.html_body).not.toContain("Acme");
    expect(ana2.html_body).not.toContain("{{sponsor}}");

    // Clicks: UTM tags added, one unique click per reader, bots and forged links not counted.
    const path = (u: string) => new URL(u).pathname;
    const c1 = await raw(path(adLink(ana)));
    expect(c1.status).toBe(302);
    const dest = new URL(c1.headers.get("location")!);
    expect(dest.origin + dest.pathname).toBe("https://acme.example.com/abrir");
    expect(Object.fromEntries(dest.searchParams)).toMatchObject({ x: "1", utm_source: pub.slug, utm_medium: "newsletter" });
    await raw(path(adLink(ana)));
    await raw(path(adLink(bia)), { headers: { "user-agent": "Mozilla/5.0 (compatible; Googlebot/2.1)" } });
    const forged = path(adLink(bia)).replace(/\.[A-Za-z0-9_-]+$/, ".AAAAAAAAAAAAAAAA");
    expect((await raw(forged)).status).toBe(302);
    expect((await call(`/publications/${pub.id}/ad-bookings/${bookingId}`, { token: acc.api_key })).body.report.clicks).toBe(1);
    await raw(path(adLink(bia)));
    expect((await call(`/publications/${pub.id}/ad-bookings/${bookingId}`, { token: acc.api_key })).body.report.clicks).toBe(2);

    // The advertiser's live report.
    const rep = await raw(reportLink.replace("https://api.novamail.nexaclouds.online", ""));
    expect(rep.status).toBe(200);
    expect(rep.text).toContain("Enviado");
    expect(rep.text).toContain("Cliques únicos");
    expect(rep.text).toMatch(/<b>2<\/b><span>Cliques únicos/);
    expect((await raw("/g/ad-report/YWRfZmFrZQ.AAAAAAAAAAAAAAAAAAAA")).status).toBe(404);
  }, 120_000);

  it("rejecting refunds on the creator's Stripe; unreviewed and unsent bookings refund themselves; reports go out", async () => {
    const sys = await account();
    Object.assign(testEnv, { SYSTEM_ACCOUNT_ID: sys.id, SYSTEM_FROM: "NovaMail <no-reply@example.com>" });
    const acc = await account();
    const pub = (await call("/publications", { method: "POST", token: acc.api_key, json: { name: "Tech Weekly", language: "en" } })).body;
    expect((await call("/monetize/stripe-key", { method: "POST", token: acc.api_key, json: { secret_key: KEY } })).status).toBe(201);
    await call(`/publications/${pub.id}/sponsorship`, { method: "PUT", token: acc.api_key, json: { enabled: true, currency: "usd", top_cents: 20000, bottom_cents: 9900, min_days_ahead: 2 } });

    const book = async (slot: string, run_date: string, pi: string) => {
      const go = await raw(`/g/sponsor/${pub.id}`, { form: { ...AD, slot, run_date, advertiser_email: "buyer@brand.example.com" } });
      expect(go.status).toBe(303);
      const sid = lastSession().id;
      pay(sid, pi);
      expect((await event(acc.id, { id: `evt_${pi}`, type: "checkout.session.completed", data: { object: stripe.sessions[sid] } })).status).toBe(200);
      return stripe.sessions[sid].metadata.nm_booking as string;
    };
    // min_days_ahead is enforced.
    expect((await raw(`/g/sponsor/${pub.id}`, { form: { ...AD, run_date: plusDays(1) } })).text).toContain("Choose a valid date");

    // 1. Rejected with a reason → full refund through the creator's key, advertiser told why.
    const a = await book("top", plusDays(3), "pi_rej");
    let s = postal.sent.length;
    const rej = await call(`/publications/${pub.id}/ad-bookings/${a}/reject`, { method: "POST", token: acc.api_key, json: { reason: "Not a fit for our readers" } });
    expect(rej.body).toMatchObject({ status: "rejected", reason: "Not a fit for our readers" });
    const refund = stripe.calls.filter((c) => c.path === "/v1/refunds").at(-1)!;
    expect(refund.auth).toBe(KEY);
    expect(refund.body.get("payment_intent")).toBe("pi_rej");
    const told = sentTo("buyer@brand.example.com", s)[0];
    expect(told.subject).toBe("Your sponsorship in Tech Weekly was not approved");
    expect(told.html_body).toContain("Not a fit for our readers");
    // The date is free again.
    expect((await raw(`/g/sponsor/${pub.id}`, { form: { ...AD, run_date: plusDays(3) } })).status).toBe(303);

    // 2. A refund made in the Stripe Dashboard cancels the booking too.
    const b = await book("bottom", plusDays(4), "pi_dash");
    await event(acc.id, { id: "evt_dash_ref", type: "charge.refunded", data: { object: { payment_intent: "pi_dash", refunded: true } } });
    expect((await call(`/publications/${pub.id}/ad-bookings/${b}`, { token: acc.api_key })).body.status).toBe("refunded");

    // 3. Not reviewed in 5 days / approved but not sent within 14 days → refunded automatically.
    const c = await book("top", plusDays(5), "pi_stale");
    const d = await book("bottom", plusDays(6), "pi_late");
    await call(`/publications/${pub.id}/ad-bookings/${d}/approve`, { method: "POST", token: acc.api_key });
    await testEnv.DB.prepare("UPDATE ad_bookings SET updated_at = ? WHERE id = ?").bind(Date.now() - 6 * 86_400_000, c).run();
    await testEnv.DB.prepare("UPDATE ad_bookings SET run_date = ? WHERE id = ?").bind(plusDays(-15), d).run();
    // 4. Delivered 3+ days ago → the advertiser gets the results e-mail once.
    const e = await book("top", plusDays(7), "pi_done");
    await testEnv.DB.prepare("UPDATE ad_bookings SET status = 'delivered', delivered_at = ? WHERE id = ?").bind(Date.now() - 4 * 86_400_000, e).run();
    const { processAds } = await import("../src/lib/ads");
    s = postal.sent.length;
    expect(await processAds(testEnv)).toBe(3);
    for (const [id, status] of [[c, "expired"], [d, "expired"], [e, "delivered"]] as const) expect((await call(`/publications/${pub.id}/ad-bookings/${id}`, { token: acc.api_key })).body.status).toBe(status);
    expect(stripe.calls.filter((x) => x.path === "/v1/refunds").map((x) => x.body.get("payment_intent"))).toEqual(expect.arrayContaining(["pi_stale", "pi_late"]));
    expect(sentTo("buyer@brand.example.com", s).map((m) => m.subject).sort()).toEqual(["Refunded: your sponsorship in Tech Weekly", "Refunded: your sponsorship in Tech Weekly", "Results of your sponsorship in Tech Weekly"]);
    expect(await processAds(testEnv)).toBe(0);

    // 5. Deleting the website refunds paid ads that haven't gone out yet.
    const f = await book("bottom", plusDays(8), "pi_del");
    expect((await call(`/publications/${pub.id}`, { method: "DELETE", token: acc.api_key })).status).toBe(200);
    expect(stripe.calls.filter((x) => x.path === "/v1/refunds").map((x) => x.body.get("payment_intent"))).toContain("pi_del");
    const row = await testEnv.DB.prepare("SELECT status FROM ad_bookings WHERE id = ?").bind(f).first<{ status: string }>();
    expect(row?.status).toBe("expired");
  }, 120_000);
});
