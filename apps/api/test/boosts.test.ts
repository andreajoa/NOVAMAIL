import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { call, fakePostal, testEnv, type FakePostal } from "./helpers";

const OWNER = "test-owner-token";
const KEY = "rk_live_fakeBoostAbC"; // the PARTNER's own Stripe key

let postal: FakePostal;
type Req = { method: string; path: string; auth: string | null; body: URLSearchParams };
let stripe: { calls: Req[]; sessions: Record<string, any>; hooks: Record<string, string>; n: number };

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
    if (p === "/v1/account") return json({ id: "acct_partner", country: "BR", default_currency: "brl", charges_enabled: true, payouts_enabled: true, details_submitted: true });
    if (p === "/v1/webhook_endpoints" && method === "POST") {
      const secret = `whsec_${id("t")}`;
      stripe.hooks[body.get("url")!] = secret;
      return json({ id: id("we"), secret });
    }
    if (p === "/v1/prices" && method === "GET") return json({ object: "list", data: [] });
    if (p === "/v1/checkout/sessions" && method === "POST") {
      const sid = id("cs_test_bst");
      const md = Object.fromEntries([...body].filter(([k]) => k.startsWith("metadata[")).map(([k, v]) => [k.slice(9, -1), v]));
      stripe.sessions[sid] = { id: sid, mode: body.get("mode"), status: "open", payment_status: "unpaid", payment_intent: null, metadata: md };
      return json({ id: sid, url: `https://checkout.stripe.com/c/pay/${sid}` });
    }
    if (p.startsWith("/v1/checkout/sessions/")) return json(stripe.sessions[p.split("/")[4]!] ?? {}, stripe.sessions[p.split("/")[4]!] ? 200 : 404);
    if (p === "/v1/refunds" && method === "POST") return json({ id: id("re"), status: "succeeded", amount: Number(body.get("amount") ?? 0) });
    return json({ error: { message: `unexpected ${method} ${p}` } }, 400);
  });
}

beforeEach(() => {
  postal = fakePostal();
  fakeStripe();
});
afterEach(() => vi.restoreAllMocks());

async function account(name: string) {
  const r = await call("/admin/accounts", { method: "POST", token: OWNER, json: { name, email: `${name.toLowerCase()}${Math.random()}@example.com`, plan: "pro" } });
  expect(r.status).toBe(201);
  const d = await call("/domains", { method: "POST", token: r.body.api_key, json: { name: "example.com" } });
  postal.domainVerified = true;
  await call(`/domains/${d.body.id}/verify`, { method: "POST", token: r.body.api_key });
  return r.body as { id: string; api_key: string; email?: string };
}

async function raw(path: string, init: { method?: string; headers?: Record<string, string> } = {}) {
  const { route } = await import("../src/index");
  const { createExecutionContext, waitOnExecutionContext } = await import("cloudflare:test");
  const ctx = createExecutionContext();
  const host = path.startsWith("/n/") ? "https://novaemail.online" : "https://api.novamail.nexaclouds.online";
  const r = await route(new Request(`${host}${path}`, { method: init.method ?? "GET", headers: { "user-agent": "Mozilla/5.0 (iPhone)", "cf-connecting-ip": `198.51.100.${Math.floor(Math.random() * 250) + 1}`, ...init.headers }, redirect: "manual" }), testEnv as any, ctx);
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

const real = (href: string) => {
  const m = href.replace(/&amp;/g, "&").match(/\/t\/c\/([^.]+)\./);
  if (!m) return href.replace(/&amp;/g, "&");
  return JSON.parse(atob(m[1]!.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((m[1]!.length + 3) % 4))).u as string;
};
const hrefs = (html: string) => [...html.matchAll(/href="([^"]+)"/g)].map((m) => real(m[1]!));
const sentTo = (email: string, from = 0) => postal.sent.slice(from).filter((m) => m.to?.[0] === email);
async function confirm(email: string) {
  const m = [...postal.sent].reverse().find((x) => x.to?.[0] === email && /\/f\/confirm\//.test(x.html_body ?? ""));
  expect(m, `confirmation e-mail to ${email}`).toBeTruthy();
  const token = (m.html_body as string).match(/\/f\/confirm\/([A-Za-z0-9_-]+)/)![1]!;
  expect((await raw(`/f/confirm/${token}`, { method: "POST" })).status).toBe(200);
}
/** Adds people who already confirmed through the boost's recommendation (to reach the quantity quickly). */
async function confirmedViaBoost(recId: string, audienceId: string, accountId: string, emails: string[], at = Date.now()) {
  for (const e of emails) {
    await testEnv.DB.prepare("INSERT INTO contacts (id, account_id, audience_id, email, unsubscribed, created_at) VALUES (?,?,?,?,0,?)").bind(`con_${crypto.randomUUID().slice(0, 12)}`, accountId, audienceId, e, at).run();
    await testEnv.DB.prepare("INSERT INTO recommendation_signups (recommendation_id, email, status, created_at, confirmed_at) VALUES (?,?, 'confirmed', ?, ?)").bind(recId, e, at, at).run();
  }
}
const ago = (days: number) => Date.now() - days * 86_400_000;

describe("Boosts (pay per new subscriber, direct payment on the partner's Stripe)", () => {
  it("offer → application → approve and pay the partner → recommended on site and e-mail → verified subscribers → completed", async () => {
    const sys = await account("Sys");
    Object.assign(testEnv, { SYSTEM_ACCOUNT_ID: sys.id, SYSTEM_FROM: "NovaMail <no-reply@example.com>" });
    const growerAcc = await account("Grower");
    const partnerAcc = await account("Partner");
    const grower = (await call("/publications", { method: "POST", token: growerAcc.api_key, json: { name: "Café com Dados", tagline: "Dados sem mistério", language: "pt-BR" } })).body;
    const partner = (await call("/publications", { method: "POST", token: partnerAcc.api_key, json: { name: "Tech Semanal", language: "pt-BR" } })).body;

    // 1. The grower publishes an offer: R$ 2 per new subscriber, up to 20 per partner.
    expect((await call(`/publications/${grower.id}/boost-offer`, { method: "PUT", token: growerAcc.api_key, json: { enabled: true, currency: "brl", cpa_cents: 10, max_per_partner: 20 } })).status).toBe(422);
    const offer = await call(`/publications/${grower.id}/boost-offer`, { method: "PUT", token: growerAcc.api_key, json: { enabled: true, currency: "brl", cpa_cents: 200, max_per_partner: 20, pitch: "Leitores de tecnologia amam dados.", blurb: "Um gráfico por semana." } });
    expect(offer.status).toBe(200);
    expect(offer.body).toMatchObject({ enabled: true, cpa_cents: 200, max_per_partner: 20 });

    // 2. Partners see it in the marketplace (never their own); applying needs the partner's Stripe.
    const mkt = await call(`/publications/${partner.id}/boost-marketplace`, { token: partnerAcc.api_key });
    const item = mkt.body.data.find((x: any) => x.id === grower.id);
    expect(item).toMatchObject({ name: "Café com Dados", cpa_cents: 200, pitch: "Leitores de tecnologia amam dados.", my_boost: null });
    expect(mkt.body.can_apply).toBe(false);
    expect((await call(`/publications/${grower.id}/boost-marketplace`, { token: growerAcc.api_key })).body.data.some((x: any) => x.id === grower.id)).toBe(false);
    expect((await call(`/publications/${partner.id}/boosts`, { method: "POST", token: partnerAcc.api_key, json: { offer_id: item.offer_id, quantity: 10 } })).status).toBe(409);
    expect((await call("/monetize/stripe-key", { method: "POST", token: partnerAcc.api_key, json: { secret_key: KEY } })).status).toBe(201);
    expect((await call(`/publications/${partner.id}/boosts`, { method: "POST", token: partnerAcc.api_key, json: { offer_id: item.offer_id, quantity: 5 } })).status).toBe(422);
    expect((await call(`/publications/${partner.id}/boosts`, { method: "POST", token: partnerAcc.api_key, json: { offer_id: item.offer_id, quantity: 21 } })).status).toBe(422);
    let s = postal.sent.length;
    const app = await call(`/publications/${partner.id}/boosts`, { method: "POST", token: partnerAcc.api_key, json: { offer_id: item.offer_id, quantity: 10, message: "Minha lista tem 5 mil devs." } });
    expect(app.status).toBe(201);
    expect(app.body).toMatchObject({ status: "applied", quantity: 10, amount_cents: 2000, role: "partner" });
    expect(postal.sent.slice(s).some((m) => m.subject === "Tech Semanal quer impulsionar Café com Dados")).toBe(true);
    expect((await call(`/publications/${partner.id}/boosts`, { method: "POST", token: partnerAcc.api_key, json: { offer_id: item.offer_id, quantity: 10 } })).status).toBe(409);
    const id = app.body.id as string;

    // Each side sees it in its own list; nobody else can touch it.
    expect((await call("/boosts?role=grower", { token: growerAcc.api_key })).body.data.map((b: any) => b.id)).toContain(id);
    expect((await call("/boosts?role=partner", { token: partnerAcc.api_key })).body.data.map((b: any) => b.id)).toContain(id);
    expect((await call(`/boosts/${id}`, { token: sys.api_key })).status).toBe(404);
    expect((await call(`/boosts/${id}/approve`, { method: "POST", token: partnerAcc.api_key })).status).toBe(404);

    // 3. Approve → Checkout on the PARTNER's Stripe for 10 × R$ 2, no platform fee.
    const ok = await call(`/boosts/${id}/approve`, { method: "POST", token: growerAcc.api_key });
    expect(ok.body.status).toBe("pending_payment");
    expect(ok.body.checkout_url).toMatch(/^https:\/\/checkout\.stripe\.com\//);
    const cs = stripe.calls.filter((c) => c.path === "/v1/checkout/sessions" && c.method === "POST").at(-1)!;
    expect(cs.auth).toBe(KEY);
    expect(Object.fromEntries(cs.body)).toMatchObject({ mode: "payment", "metadata[nm_kind]": "boost", "metadata[nm_boost]": id, "line_items[0][price_data][unit_amount]": "2000", "line_items[0][price_data][currency]": "brl" });
    expect([...cs.body.keys()].some((k) => k.includes("application_fee"))).toBe(false);
    const { recommendationsFor } = await import("../src/routes/growth-public");
    expect((await recommendationsFor(testEnv, partner.id)).map((p) => p.id)).not.toContain(grower.id);

    // 4. Paid (the grower comes back from Checkout before the webhook): the boost starts.
    const sid = cs.body ? Object.values(stripe.sessions).at(-1)!.id : "";
    stripe.sessions[sid] = { ...stripe.sessions[sid], status: "complete", payment_status: "paid", payment_intent: "pi_boost1" };
    s = postal.sent.length;
    const live = await call(`/boosts/${id}`, { token: growerAcc.api_key });
    expect(live.body).toMatchObject({ status: "active", delivered: 0, pending: 0 });
    expect(postal.sent.slice(s).map((m) => (m.subject as string).replace(/\s/g, " "))).toEqual(expect.arrayContaining(["Boost começou: R$ 20 recebidos", "Seu Boost em Tech Semanal está no ar"]));
    // The webhook arriving afterwards changes nothing (and sends no second e-mail).
    s = postal.sent.length;
    await event(partnerAcc.id, { id: "evt_b1", type: "checkout.session.completed", data: { object: stripe.sessions[sid] } });
    expect(postal.sent.length).toBe(s);
    const recs = await recommendationsFor(testEnv, partner.id);
    expect(recs.map((p) => p.id)).toContain(grower.id);
    expect((await raw(`/n/${partner.slug}/recommendations`)).text).toContain("Café com Dados");
    const recId = recs.find((p) => p.id === grower.id)!.rec_id;
    // The partner can't quietly drop a paid recommendation.
    const recRows = (await call(`/publications/${partner.id}/recommendations`, { token: partnerAcc.api_key })).body.data;
    expect((await call(`/publications/${partner.id}/recommendations/${recRows[0].id}`, { method: "DELETE", token: partnerAcc.api_key })).status).toBe(409);

    // 5. {{boosts}} in the partner's campaign: a personal one-tap link per reader.
    await call(`/audiences/${partner.audience_id}/contacts`, { method: "POST", token: partnerAcc.api_key, json: [{ email: "leo@x.com", first_name: "Leo" }, { email: "mia@x.com" }] });
    const bc = await call("/broadcasts", { method: "POST", token: partnerAcc.api_key, json: { audience_id: partner.audience_id, from: "Tech <news@example.com>", subject: "Edição", html: "<p>Oi {{first_name}}</p>{{boosts}}", text: "Oi\n{{boosts}}" } });
    await call(`/broadcasts/${bc.body.id}/send`, { method: "POST", token: partnerAcc.api_key });
    const { processBroadcasts } = await import("../src/routes/marketing");
    s = postal.sent.length;
    await processBroadcasts(testEnv);
    const leo = sentTo("leo@x.com", s)[0];
    expect(leo.html_body).toContain("Newsletters que recomendamos");
    expect(leo.html_body).toContain("Café com Dados");
    expect(leo.html_body).toContain("Um gráfico por semana.");
    expect(leo.plain_body).toContain("Assinar: https://api.novamail.nexaclouds.online/g/boost/");
    const link = hrefs(leo.html_body).find((h) => h.includes(`/g/boost/${id}/`))!;
    const path = new URL(link).pathname;
    // Opening the link (or a mail scanner) never subscribes; the button does, with e-mail confirmation.
    const before = sentTo("leo@x.com").length;
    const view = await raw(path);
    expect(view.status).toBe(200);
    expect(view.text).toContain("Recomendada por Tech Semanal");
    expect(view.text).toContain("Assinar com l•o@x.com");
    expect(sentTo("leo@x.com")).toHaveLength(before);
    expect((await raw(path.replace(/\.[A-Za-z0-9_-]+$/, ".AAAAAAAAAAAAAAAA"))).status).toBe(404);
    const sub = await raw(path, { method: "POST" });
    expect(sub.text).toContain("Quase lá");
    await confirm("leo@x.com");
    // Confirmed, but still inside the 7-day check.
    expect((await call(`/boosts/${id}`, { token: growerAcc.api_key })).body).toMatchObject({ status: "active", delivered: 0, pending: 1 });

    // People who were already subscribed, or who leave, never count.
    const { processBoosts } = await import("../src/lib/boosts");
    await confirmedViaBoost(recId, grower.audience_id, growerAcc.id, ["old@x.com"], ago(30));
    await testEnv.DB.prepare("UPDATE recommendation_signups SET confirmed_at = ? WHERE recommendation_id = ? AND email = 'old@x.com'").bind(Date.now(), recId).run();
    await confirmedViaBoost(recId, grower.audience_id, growerAcc.id, ["gone@x.com"]);
    await testEnv.DB.prepare("UPDATE contacts SET unsubscribed = 1 WHERE audience_id = ? AND email = 'gone@x.com'").bind(grower.audience_id).run();
    await processBoosts(testEnv);
    expect((await call(`/boosts/${id}`, { token: growerAcc.api_key })).body).toMatchObject({ delivered: 0, pending: 1 });

    // 6. Ten good sign-ups waiting for the check → "filled": the recommendation stops showing.
    await confirmedViaBoost(recId, grower.audience_id, growerAcc.id, Array.from({ length: 9 }, (_, i) => `r${i}@x.com`));
    await processBoosts(testEnv);
    expect((await call(`/boosts/${id}`, { token: growerAcc.api_key })).body).toMatchObject({ status: "filled", pending: 10 });
    expect((await recommendationsFor(testEnv, partner.id)).map((p) => p.id)).not.toContain(grower.id);

    // 7. Seven days later they're still there → completed; the recommendation it created is removed.
    await testEnv.DB.prepare("UPDATE recommendation_signups SET confirmed_at = ? WHERE recommendation_id = ? AND email != 'old@x.com'").bind(ago(8), recId).run();
    await testEnv.DB.prepare("UPDATE contacts SET created_at = ? WHERE audience_id = ? AND email != 'old@x.com'").bind(ago(8), grower.audience_id).run();
    await testEnv.DB.prepare("UPDATE boosts SET activated_at = ? WHERE id = ?").bind(ago(9), id).run();
    s = postal.sent.length;
    await processBoosts(testEnv);
    const done = await call(`/boosts/${id}`, { token: partnerAcc.api_key });
    expect(done.body).toMatchObject({ status: "completed", delivered: 10, refunded_cents: 0, role: "partner" });
    expect(postal.sent.slice(s).filter((m) => m.subject === "Boost concluído: 10 assinantes entregues")).toHaveLength(2);
    expect(stripe.calls.some((c) => c.path === "/v1/refunds")).toBe(false);
    expect((await recommendationsFor(testEnv, partner.id)).map((p) => p.id)).not.toContain(grower.id);
    // The old e-mail link now says it ended.
    expect((await raw(path)).text).toContain("Esta recomendação terminou.");
  }, 180_000);

  it("refunds what wasn't delivered: deadline, ending early, Stripe refunds; unanswered and unpaid applications close", async () => {
    const sys = await account("Sys");
    Object.assign(testEnv, { SYSTEM_ACCOUNT_ID: sys.id, SYSTEM_FROM: "NovaMail <no-reply@example.com>" });
    const growerAcc = await account("Grow");
    const partnerAcc = await account("Part");
    const grower = (await call("/publications", { method: "POST", token: growerAcc.api_key, json: { name: "Money Notes", language: "en" } })).body;
    const partner = (await call("/publications", { method: "POST", token: partnerAcc.api_key, json: { name: "Dev Digest", language: "en" } })).body;
    await call(`/publications/${grower.id}/boost-offer`, { method: "PUT", token: growerAcc.api_key, json: { enabled: true, currency: "usd", cpa_cents: 150, max_per_partner: 100 } });
    expect((await call("/monetize/stripe-key", { method: "POST", token: partnerAcc.api_key, json: { secret_key: KEY } })).status).toBe(201);
    const offerId = (await call(`/publications/${grower.id}/boost-offer`, { token: growerAcc.api_key })).body && (await testEnv.DB.prepare("SELECT id FROM boost_offers WHERE publication_id = ?").bind(grower.id).first<{ id: string }>())!.id;
    const { processBoosts } = await import("../src/lib/boosts");

    const start = async (qty: number, pi: string) => {
      const a = await call(`/publications/${partner.id}/boosts`, { method: "POST", token: partnerAcc.api_key, json: { offer_id: offerId, quantity: qty } });
      expect(a.status).toBe(201);
      await call(`/boosts/${a.body.id}/approve`, { method: "POST", token: growerAcc.api_key });
      const sid = Object.values(stripe.sessions).at(-1)!.id;
      stripe.sessions[sid] = { ...stripe.sessions[sid], status: "complete", payment_status: "paid", payment_intent: pi };
      expect((await event(partnerAcc.id, { id: `evt_${pi}`, type: "checkout.session.completed", data: { object: stripe.sessions[sid] } })).status).toBe(200);
      const b = await call(`/boosts/${a.body.id}`, { token: growerAcc.api_key });
      expect(b.body.status).toBe("active");
      return a.body.id as string;
    };
    const recOf = async (bid: string) => (await testEnv.DB.prepare("SELECT rec_id FROM boosts WHERE id = ?").bind(bid).first<{ rec_id: string }>())!.rec_id;

    // 1. Deadline: 3 of 20 delivered → the other 17 × $1.50 = $25.50 go back from the partner's Stripe.
    const a = await start(20, "pi_deadline");
    await confirmedViaBoost(await recOf(a), grower.audience_id, growerAcc.id, ["a1@x.com", "a2@x.com", "a3@x.com"]);
    await testEnv.DB.prepare("UPDATE boosts SET ends_at = ? WHERE id = ?").bind(ago(1), a).run();
    let s = postal.sent.length;
    await processBoosts(testEnv);
    const exp = await call(`/boosts/${a}`, { token: growerAcc.api_key });
    expect(exp.body).toMatchObject({ status: "expired", delivered: 3, refunded_cents: 2550 });
    const ref = stripe.calls.filter((c) => c.path === "/v1/refunds").at(-1)!;
    expect(ref.auth).toBe(KEY);
    expect(Object.fromEntries(ref.body)).toMatchObject({ payment_intent: "pi_deadline", amount: "2550" });
    expect(postal.sent.slice(s).filter((m) => m.subject === "Boost ended: 3 of 20 delivered")).toHaveLength(2);
    expect(postal.sent.slice(s).some((m) => (m.html_body as string).includes("$25.50 for the rest was refunded"))).toBe(true);

    // 2. The grower ends it early: nothing delivered → full refund.
    const b = await start(10, "pi_early");
    const end = await call(`/boosts/${b}/end`, { method: "POST", token: growerAcc.api_key, json: { reason: "Changed plans" } });
    expect(end.body).toMatchObject({ status: "canceled", delivered: 0, refunded_cents: 1500, reason: "Changed plans" });
    expect(stripe.calls.filter((c) => c.path === "/v1/refunds").at(-1)!.body.get("amount")).toBe("1500");
    expect((await call(`/boosts/${b}/end`, { method: "POST", token: growerAcc.api_key, json: {} })).status).toBe(409);

    // 3. A refund made in the partner's Stripe Dashboard stops the boost.
    const c = await start(10, "pi_dash");
    await event(partnerAcc.id, { id: "evt_dash", type: "charge.refunded", data: { object: { payment_intent: "pi_dash", refunded: true, amount_refunded: 1500 } } });
    expect((await call(`/boosts/${c}`, { token: partnerAcc.api_key })).body.status).toBe("canceled");

    // 4. A second payment for the same boost is given back.
    const sid = Object.values(stripe.sessions).at(-1)!.id;
    await event(partnerAcc.id, { id: "evt_dup", type: "checkout.session.completed", data: { object: { ...stripe.sessions[sid], payment_intent: "pi_dup" } } });
    expect(stripe.calls.filter((x) => x.path === "/v1/refunds").some((x) => x.body.get("payment_intent") === "pi_dup")).toBe(true);

    // 5. Rejected applications tell the partner; unanswered (14 days) and unpaid (7 days) ones close.
    const r1 = (await call(`/publications/${partner.id}/boosts`, { method: "POST", token: partnerAcc.api_key, json: { offer_id: offerId, quantity: 10 } })).body.id;
    s = postal.sent.length;
    expect((await call(`/boosts/${r1}/reject`, { method: "POST", token: growerAcc.api_key, json: { reason: "Different audience" } })).body).toMatchObject({ status: "rejected", reason: "Different audience" });
    expect(postal.sent.slice(s).some((m) => m.subject === "Money Notes didn't approve your Boost" && (m.html_body as string).includes("Different audience"))).toBe(true);
    const r2 = (await call(`/publications/${partner.id}/boosts`, { method: "POST", token: partnerAcc.api_key, json: { offer_id: offerId, quantity: 10 } })).body.id;
    await testEnv.DB.prepare("UPDATE boosts SET created_at = ? WHERE id = ?").bind(ago(15), r2).run();
    await processBoosts(testEnv);
    expect((await call(`/boosts/${r2}`, { token: partnerAcc.api_key })).body).toMatchObject({ status: "withdrawn", reason: "not answered in 14 days" });

    // 6. Deleting the partner's website ends a running boost with a refund of the rest.
    const d = await start(10, "pi_del");
    expect((await call(`/publications/${partner.id}`, { method: "DELETE", token: partnerAcc.api_key })).status).toBe(200);
    expect((await call(`/boosts/${d}`, { token: growerAcc.api_key })).body).toMatchObject({ status: "canceled", refunded_cents: 1500 });
  }, 180_000);
});
