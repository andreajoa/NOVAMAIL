import { createExecutionContext, waitOnExecutionContext } from "cloudflare:test";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { emailToWeb, slugify, textToHtml, validHostname } from "../src/lib/webpost";
import { call, fakePostal, testEnv, type FakePostal } from "./helpers";

const OWNER = "test-owner-token";

let postal: FakePostal;
beforeEach(() => {
  postal = fakePostal();
});
afterEach(() => vi.restoreAllMocks());

async function verified(plan = "pro") {
  const acc = await account(plan);
  const d = await call("/domains", { method: "POST", token: acc.api_key, json: { name: "example.com" } });
  postal.domainVerified = true;
  await call(`/domains/${d.body.id}/verify`, { method: "POST", token: acc.api_key });
  return acc;
}

async function account(plan = "pro") {
  const r = await call("/admin/accounts", { method: "POST", token: OWNER, json: { name: "Pub", email: `p${Math.random()}@example.com`, plan } });
  expect(r.status).toBe(201);
  return r.body as { id: string; api_key: string };
}

/** Requests through the real Worker router (public site, custom domains, redirects). */
async function get(path: string, host = "https://novaemail.online", ua = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)") {
  const { route } = await import("../src/index");
  const ctx = createExecutionContext();
  const r = await route(new Request(`${host}${path}`, { headers: { "user-agent": ua } }), testEnv as any, ctx);
  await waitOnExecutionContext(ctx);
  return { status: r.status, type: r.headers.get("content-type") ?? "", csp: r.headers.get("content-security-policy") ?? "", location: r.headers.get("location"), text: await r.text() };
}

async function newPub(token: string, json: Record<string, unknown> = {}) {
  const r = await call("/publications", { method: "POST", token, json: { name: `Weekly Notes ${Math.random().toString(36).slice(2, 7)}`, tagline: "One useful idea every week", ...json } });
  expect(r.status).toBe(201);
  return r.body;
}

describe("web post helpers", () => {
  it("slugifies titles with accents and symbols", () => {
    expect(slugify("Olá, Mundo! 5 dicas & truques")).toBe("ola-mundo-5-dicas-and-truques");
    expect(slugify("!!!")).toBe("post");
  });

  it("turns an email into a safe web body", () => {
    const html = `<html><body><div style="display:none;max-height:0">preheader text</div><table><tr><td><p>Hi {{first_name}},</p>{{#if tag:vip}}<p>VIP only</p>{{else}}<p>For everyone</p>{{/if}}<img src="x" onerror="alert(1)"><script>alert(1)</script><a href="{{unsubscribe_url}}">Unsubscribe</a><a href="https://shop.example.com">Shop</a></td></tr></table><table data-nm-badge="1"><tr><td>Powered by NovaMail</td></tr></table></body></html>`;
    const web = emailToWeb(html);
    expect(web).toContain("<p>Hi ,</p>");
    expect(web).toContain("For everyone");
    expect(web).not.toContain("VIP only");
    expect(web).not.toMatch(/preheader|onerror|<script|Unsubscribe|Powered by|\{\{/);
    expect(web).toContain('href="https://shop.example.com"');
  });

  it("writes simple text as headings, lists, quotes, links and images", () => {
    const h = textToHtml("# Big news\n\nFirst **bold** and *soft* line\nsecond line\n\n- one\n- two\n\n> quoted\n\nhttps://img.example.com/a.png\n\nSee [our shop](https://shop.example.com) or https://x.example.com");
    expect(h).toContain("<h2>Big news</h2>");
    expect(h).toContain("<strong>bold</strong>");
    expect(h).toContain("<em>soft</em>");
    expect(h).toContain("<ul><li>one</li><li>two</li></ul>");
    expect(h).toContain("<blockquote>quoted</blockquote>");
    expect(h).toContain('<img src="https://img.example.com/a.png"');
    expect(h).toContain('<a href="https://shop.example.com" rel="noopener">our shop</a>');
    expect(textToHtml("<script>alert(1)</script>")).not.toContain("<script");
  });

  it("accepts only real customer hostnames", () => {
    expect(validHostname("news.brand.com")).toBe(true);
    expect(validHostname("brand.com.br")).toBe(true);
    for (const bad of ["localhost", "1.2.3.4", "x.novaemail.online", "a.workers.dev", "-a.com", "a..com"]) expect(validHostname(bad), bad).toBe(false);
  });
});

describe("newsletter websites", () => {
  it("creates a site with its own list and sign-up form, and enforces the plan limit", async () => {
    const acc = await account("starter");
    const pub = await newPub(acc.api_key, { language: "pt-BR", accent: "#0f766e" });
    expect(pub.slug).toMatch(/^weekly-notes-/);
    expect(pub.url).toBe(`https://novaemail.online/n/${pub.slug}`);
    expect(pub.form_id).toMatch(/^frm_/);
    const form = await call(`/forms/${pub.form_id}`, { token: acc.api_key });
    expect(form.status).toBe(200);
    const extra = await call("/publications", { method: "POST", token: acc.api_key, json: { name: "Second" } });
    expect(extra.status).toBe(403);
    expect(extra.body.name).toBe("plan_limit");
    const taken = await call("/publications", { method: "POST", token: (await account()).api_key, json: { name: "Other", slug: pub.slug } });
    expect(taken.status).toBe(409);
  });

  it("publishes posts and pages as fast, script-free, SEO-ready pages", async () => {
    const acc = await account("pro");
    const pub = await newPub(acc.api_key, { links: [{ label: "My shop", url: "https://shop.example.com" }], socials: { instagram: "https://instagram.com/weekly" } });
    const post = await call(`/publications/${pub.id}/posts`, { method: "POST", token: acc.api_key, json: { title: "5 ideas to sell more at Christmas", subtitle: "A short list", text: "# Start early\n\nSend your first offer in **November**.", status: "published" } });
    expect(post.status).toBe(201);
    expect(post.body.slug).toBe("5-ideas-to-sell-more-at-christmas");
    expect(post.body.live).toBe(true);
    expect(post.body.url).toBe(`https://novaemail.online/n/${pub.slug}/p/5-ideas-to-sell-more-at-christmas`);
    const page = await call(`/publications/${pub.id}/posts`, { method: "POST", token: acc.api_key, json: { kind: "page", title: "About", slug: "links", text: "Who we are.", status: "published" } });
    expect(page.body.slug).toBe("links-page");
    const draft = await call(`/publications/${pub.id}/posts`, { method: "POST", token: acc.api_key, json: { title: "Secret draft", html: "<p>not yet</p>" } });
    const future = await call(`/publications/${pub.id}/posts`, { method: "POST", token: acc.api_key, json: { title: "Tomorrow", html: "<p>later</p>", status: "published", published_at: Date.now() + 86_400_000 } });
    expect(future.body.live).toBe(false);
    const xss = await call(`/publications/${pub.id}/posts`, { method: "POST", token: acc.api_key, json: { title: "Bad", html: '<p>ok</p><script>alert(1)</script><img src="https://x.example.com/a.png" onerror="alert(1)"><form action="https://evil.example.com"><input name=p></form>', status: "published" } });

    const home = await get(`/n/${pub.slug}/`);
    expect(home.status).toBe(200);
    expect(home.csp).toContain("default-src 'none'");
    expect(home.csp).not.toContain("script-src");
    expect(home.csp).toContain("form-action 'self' https://api.novamail.nexaclouds.online");
    expect(home.text).toContain("5 ideas to sell more at Christmas");
    expect(home.text).toContain(`action="https://api.novamail.nexaclouds.online/f/${pub.form_id}/submit"`);
    expect(home.text).toContain('"@type":"Blog"');
    expect(home.text).toContain("Powered by <b>NovaMail</b>");
    expect(home.text).toContain(`href="/n/${pub.slug}/links-page"`);
    expect(home.text).not.toContain("Secret draft");
    expect(home.text).not.toContain("Tomorrow");
    expect(home.text).not.toMatch(/<script(?! type="application\/ld\+json")/);

    const p = await get(`/n/${pub.slug}/p/${post.body.slug}`);
    expect(p.status).toBe(200);
    expect(p.text).toContain("<h2>Start early</h2>");
    expect(p.text).toContain('"@type":"BlogPosting"');
    expect(p.text).toContain(`<link rel="canonical" href="${post.body.url}">`);
    expect(p.text).toContain("wa.me/?text=");
    await get(`/n/${pub.slug}/p/${post.body.slug}`, undefined, "Mozilla/5.0 (compatible; Googlebot/2.1)");
    const views = await call(`/publications/${pub.id}/posts/${post.body.id}`, { token: acc.api_key });
    expect(views.body.views).toBe(1);

    const bad = await get(`/n/${pub.slug}/p/${xss.body.slug}`);
    expect(bad.text).not.toMatch(/alert\(1\)|onerror|evil\.example/);
    expect((await get(`/n/${pub.slug}/p/${draft.body.slug}`)).status).toBe(404);
    expect((await get(`/n/${pub.slug}/p/${future.body.slug}`)).status).toBe(404);
    expect((await get(`/n/${pub.slug}/links-page`)).text).toContain("Who we are.");
    const links = await get(`/n/${pub.slug}/links`);
    expect(links.text).toContain('href="https://shop.example.com"');

    const rss = await get(`/n/${pub.slug}/rss.xml`);
    expect(rss.type).toContain("application/rss+xml");
    expect(rss.text).toContain(`<link>${post.body.url}</link>`);
    expect(rss.text).not.toContain("Secret draft");
    const sm = await get(`/n/${pub.slug}/sitemap.xml`);
    expect(sm.text).toContain(post.body.url);
    expect(sm.text).toContain(`/n/${pub.slug}/links-page`);
    expect((await get("/n/sitemap.xml")).text).toContain(`/n/${pub.slug}/sitemap.xml`);
    expect((await get("/robots.txt")).text).toContain("Sitemap: https://novaemail.online/n/sitemap.xml");
    expect((await get(`/n/${pub.slug}`)).location).toBe(`/n/${pub.slug}/`);
    expect((await get(`/n/${pub.slug}/p/nope`)).status).toBe(404);
  });

  it("hides the badge on Scale and hides sites of accounts without a plan", async () => {
    const scale = await account("scale");
    const pub = await newPub(scale.api_key);
    expect((await get(`/n/${pub.slug}/`)).text).not.toContain("Powered by");
    const free = await account("free");
    const fpub = await newPub(free.api_key);
    expect((await get(`/n/${fpub.slug}/`)).status).toBe(404);
  });

  it("publishes a campaign on the website when it is sent, and removes it if cancelled", async () => {
    const acc = await verified("pro");
    const pub = await newPub(acc.api_key);
    const aud = await call("/audiences", { method: "POST", token: acc.api_key, json: { name: "L" } });
    const bc = await call("/broadcasts", { method: "POST", token: acc.api_key, json: { audience_id: aud.body.id, from: "News <news@example.com>", subject: "Hi {{first_name}}, our December news", html: '<html><body><p>Hello {{first_name}}</p><p>Big sale on Friday.</p><a href="{{unsubscribe_url}}">Unsubscribe</a></body></html>', web_publication_id: pub.id } });
    expect(bc.status).toBe(201);
    expect(bc.body.web_publication_id).toBe(pub.id);
    expect((await call(`/broadcasts/${bc.body.id}/send`, { method: "POST", token: acc.api_key, json: {} })).status).toBe(200);
    const list = await call(`/publications/${pub.id}/posts`, { token: acc.api_key });
    expect(list.body.data).toHaveLength(1);
    const post = list.body.data[0];
    expect(post.title).toBe("Hi, our December news");
    expect(post.live).toBe(true);
    const page = await get(`/n/${pub.slug}/p/${post.slug}`);
    expect(page.text).toContain("Big sale on Friday.");
    expect(page.text).not.toMatch(/Unsubscribe|\{\{/);
    // Sending twice never duplicates the post.
    const { publishBroadcastToWeb } = await import("../src/routes/publications");
    await publishBroadcastToWeb(testEnv, bc.body.id);
    expect((await call(`/publications/${pub.id}/posts`, { token: acc.api_key })).body.data).toHaveLength(1);

    const bc2 = await call("/broadcasts", { method: "POST", token: acc.api_key, json: { audience_id: aud.body.id, from: "news@example.com", subject: "Next week", text: "soon", web_publication_id: pub.id } });
    await call(`/broadcasts/${bc2.body.id}/send`, { method: "POST", token: acc.api_key, json: { send_at: Date.now() + 3_600_000 } });
    let posts = (await call(`/publications/${pub.id}/posts`, { token: acc.api_key })).body.data;
    const scheduled = posts.find((x: any) => x.broadcast_id === bc2.body.id);
    expect(scheduled.live).toBe(false);
    await call(`/broadcasts/${bc2.body.id}/cancel`, { method: "POST", token: acc.api_key });
    posts = (await call(`/publications/${pub.id}/posts`, { token: acc.api_key })).body.data;
    expect(posts.find((x: any) => x.broadcast_id === bc2.body.id)).toBeUndefined();

    const other = await account("pro");
    const foreign = await call("/broadcasts", { method: "POST", token: other.api_key, json: { audience_id: (await call("/audiences", { method: "POST", token: other.api_key, json: { name: "x" } })).body.id, from: "a@example.com", subject: "s", text: "t", web_publication_id: pub.id } });
    expect(foreign.status).toBe(404);
  });

  it("serves a connected custom domain at the root and redirects the old address to it", async () => {
    const acc = await account("pro");
    const pub = await newPub(acc.api_key);
    await call(`/publications/${pub.id}/posts`, { method: "POST", token: acc.api_key, json: { title: "Hello world", text: "First edition.", status: "published" } });
    const bad = await call(`/publications/${pub.id}/domain`, { method: "POST", token: acc.api_key, json: { domain: "x.novaemail.online" } });
    expect(bad.status).toBe(422);
    const dom = `news${Math.random().toString(36).slice(2, 7)}.brand.com`;
    const d = await call(`/publications/${pub.id}/domain`, { method: "POST", token: acc.api_key, json: { domain: `https://${dom}/` } });
    expect(d.status).toBe(200);
    expect(d.body.custom_domain).toBe(dom);
    expect(d.body.domain_status).toBe("awaiting_setup");
    expect(d.body.dns[0]).toMatchObject({ type: "CNAME", name: dom });
    // Not active yet: the domain does not serve the site.
    expect((await get("/", `https://${dom}`)).text).not.toContain("Hello world");
    await testEnv.DB.prepare("UPDATE publications SET domain_status = 'active' WHERE id = ?").bind(pub.id).run();
    const home = await get("/", `https://${dom}`);
    expect(home.status).toBe(200);
    expect(home.text).toContain(`<link rel="canonical" href="https://${dom}/">`);
    expect(home.text).toContain('href="/p/hello-world"');
    expect((await get("/p/hello-world", `https://${dom}`)).text).toContain("First edition.");
    expect((await get("/robots.txt", `https://${dom}`)).text).toContain(`Sitemap: https://${dom}/sitemap.xml`);
    expect((await get("/7c1f3a9e5b2d4c8a9f0e1d2c3b4a5f6e.txt", `https://${dom}`)).text).toBe("7c1f3a9e5b2d4c8a9f0e1d2c3b4a5f6e");
    const old = await get(`/n/${pub.slug}/p/hello-world`);
    expect(old.status).toBe(301);
    expect(old.location).toBe(`https://${dom}/p/hello-world`);
    const other = await account("pro");
    const otherPub = await newPub(other.api_key);
    expect((await call(`/publications/${otherPub.id}/domain`, { method: "POST", token: other.api_key, json: { domain: dom } })).status).toBe(409);
    const removed = await call(`/publications/${pub.id}/domain`, { method: "DELETE", token: acc.api_key });
    expect(removed.body.custom_domain).toBeNull();
  });

  it("a partial edit never resets fields it didn't send", async () => {
    const acc = await account("pro");
    const pub = await newPub(acc.api_key, { language: "pt-BR", accent: "#0f766e", links: [{ label: "Loja", url: "https://shop.example.com" }] });
    const up = await call(`/publications/${pub.id}`, { method: "PATCH", token: acc.api_key, json: { name: "Novo nome" } });
    expect(up.body).toMatchObject({ name: "Novo nome", language: "pt-BR", accent: "#0f766e", links: [{ label: "Loja", url: "https://shop.example.com" }] });
    const post = await call(`/publications/${pub.id}/posts`, { method: "POST", token: acc.api_key, json: { title: "Primeira", text: "Oi", status: "published" } });
    const ed = await call(`/publications/${pub.id}/posts/${post.body.id}`, { method: "PATCH", token: acc.api_key, json: { title: "Primeira edição" } });
    expect(ed.body).toMatchObject({ title: "Primeira edição", status: "published", live: true, slug: post.body.slug });
    expect(ed.body.html).toContain("Oi");
  });

  it("keeps each account's sites private in the API", async () => {
    const a = await account("pro");
    const b = await account("pro");
    const pub = await newPub(a.api_key);
    expect((await call(`/publications/${pub.id}`, { token: b.api_key })).status).toBe(404);
    expect((await call(`/publications/${pub.id}/posts`, { method: "POST", token: b.api_key, json: { title: "x", text: "y" } })).status).toBe(404);
    expect((await call("/publications", { token: b.api_key })).body.data).toHaveLength(0);
    const del = await call(`/publications/${pub.id}`, { method: "DELETE", token: a.api_key });
    expect(del.body.deleted).toBe(true);
    expect((await get(`/n/${pub.slug}/`)).status).toBe(404);
  });
});

describe("custom domain without touching DNS", () => {
  /** Simulated internet: NovaMail's Cloudflare for SaaS zone, the customer's Cloudflare zone and public DNS (DoH). */
  function fakeInternet(opts: { ns?: string; clash?: boolean } = {}) {
    const st = { hostnameActive: false, created: [] as any[], customerTokens: [] as string[], saasCalls: 0 };
    const base = vi.mocked(globalThis.fetch).getMockImplementation()!;
    vi.mocked(globalThis.fetch).mockImplementation(async (input: any, init?: any) => {
      const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
      const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json" } });
      if (url.hostname === "cloudflare-dns.com") {
        const type = url.searchParams.get("type");
        if (type === "NS") return json({ Answer: [{ type: 2, data: opts.ns ?? "ada.ns.cloudflare.com." }] });
        if (type === "CNAME" && st.created.length) return json({ Answer: [{ type: 5, data: "sites.novaemail.online." }] });
        return json({});
      }
      if (url.hostname === "api.cloudflare.com") {
        const auth = new Headers(init?.headers).get("authorization") ?? "";
        const p = url.pathname.replace("/client/v4", "");
        if (p.startsWith("/zones/saas-zone/custom_hostnames")) {
          st.saasCalls++;
          const h = { id: "ch_1", hostname: "x", status: st.hostnameActive ? "active" : "pending", ssl: { status: st.hostnameActive ? "active" : "pending_validation" } };
          return json({ success: true, result: h });
        }
        st.customerTokens.push(auth);
        if (p === "/zones") return json({ success: true, result: [{ id: "cust-zone", name: url.searchParams.get("name") }] });
        if (p === "/zones/cust-zone/dns_records" && (init?.method ?? "GET") === "GET") return json({ success: true, result: opts.clash ? [{ id: "r0", content: "old-site.example.net" }] : [] });
        if (p === "/zones/cust-zone/dns_records") {
          st.created.push(JSON.parse(String(init.body)));
          return json({ success: true, result: { id: "r1" } });
        }
      }
      return base(input, init);
    });
    return st;
  }

  const saved: Record<string, unknown> = {};
  beforeEach(() => {
    for (const k of ["CF_SAAS_TOKEN", "CF_SAAS_ZONE_ID", "SYSTEM_ACCOUNT_ID", "SYSTEM_FROM"]) saved[k] = (testEnv as any)[k];
    (testEnv as any).CF_SAAS_TOKEN = "novamail-saas-token";
    (testEnv as any).CF_SAAS_ZONE_ID = "saas-zone";
  });
  afterEach(() => {
    for (const [k, v] of Object.entries(saved)) (testEnv as any)[k] = v;
  });

  async function systemSender() {
    const sys = await verified("internal");
    testEnv.SYSTEM_ACCOUNT_ID = sys.id;
    testEnv.SYSTEM_FROM = "NovaMail <no-reply@example.com>";
  }

  it("detects the provider, creates the record in 1 click and goes live by itself with an e-mail to the owner", async () => {
    await systemSender();
    const net = fakeInternet();
    const acc = await account("pro");
    const pub = await newPub(acc.api_key);
    const con = await call(`/publications/${pub.id}/domain`, { method: "POST", token: acc.api_key, json: { domain: "news.brand.com" } });
    expect(con.status).toBe(200);
    expect(con.body.domain_status).toBe("pending");
    expect(con.body.setup.provider).toMatchObject({ id: "cloudflare", name: "Cloudflare", autoconfig: true });
    expect(con.body.setup.propagated).toBe(false);
    expect(con.body.setup.share_url).toMatch(/^https:\/\/novaemail\.online\/d\//);

    const auto = await call(`/publications/${pub.id}/domain/autoconfig`, { method: "POST", token: acc.api_key, json: { provider: "cloudflare", api_token: "customer-cf-token-123" } });
    expect(auto.status).toBe(200);
    expect(auto.body.autoconfig.results[0].status).toBe("created");
    expect(auto.body.conflict).toBeNull();
    expect(net.created[0]).toMatchObject({ type: "CNAME", name: "news.brand.com", content: "sites.novaemail.online", proxied: false });
    expect(net.customerTokens.every((a) => a === "Bearer customer-cf-token-123")).toBe(true);
    expect(auto.body.setup.propagated).toBe(true);
    // The customer's key is used once and never stored.
    const row = await testEnv.DB.prepare("SELECT * FROM publications WHERE id = ?").bind(pub.id).first();
    expect(JSON.stringify(row)).not.toContain("customer-cf-token-123");

    // Cloudflare issues the certificate; the 5-minute job notices it without anyone clicking "Check".
    net.hostnameActive = true;
    await testEnv.DB.prepare("UPDATE publications SET updated_at = ? WHERE id = ?").bind(Date.now() - 10 * 60_000, pub.id).run();
    const { refreshPendingSiteDomains } = await import("../src/routes/publications");
    const sentBefore = postal.sent.length;
    expect(await refreshPendingSiteDomains(testEnv)).toBe(1);
    expect((await call(`/publications/${pub.id}`, { token: acc.api_key })).body).toMatchObject({ domain_status: "active", url: "https://news.brand.com" });
    const mail = postal.sent.slice(sentBefore).find((m: any) => String(m.subject).includes("news.brand.com"));
    expect(mail?.subject).toBe("Your website is live at news.brand.com");
    expect(String(mail?.html_body)).toContain("https://news.brand.com");
    // Already live: no second e-mail, no extra work.
    expect(await refreshPendingSiteDomains(testEnv)).toBe(0);
    expect(postal.sent.slice(sentBefore).filter((m: any) => String(m.subject).includes("news.brand.com"))).toHaveLength(1);
  });

  it("never overwrites a record that already points to another service", async () => {
    const net = fakeInternet({ clash: true });
    const acc = await account("pro");
    const pub = await newPub(acc.api_key);
    await call(`/publications/${pub.id}/domain`, { method: "POST", token: acc.api_key, json: { domain: "www.brand.com" } });
    const auto = await call(`/publications/${pub.id}/domain/autoconfig`, { method: "POST", token: acc.api_key, json: { provider: "cloudflare", api_token: "customer-cf-token-123" } });
    expect(auto.body.autoconfig.results[0].status).toBe("kept_existing");
    expect(auto.body.conflict).toContain("already points to another service");
    expect(net.created).toHaveLength(0);
  });

  it("main domain only on providers that allow it; otherwise suggests www/news", async () => {
    fakeInternet({ ns: "a.dns.br." });
    const acc = await account("pro");
    const pub = await newPub(acc.api_key);
    const r = await call(`/publications/${pub.id}/domain`, { method: "POST", token: acc.api_key, json: { domain: "minhaloja.com.br" } });
    expect(r.status).toBe(422);
    expect(r.body.message).toContain("www.minhaloja.com.br");
    const ok = await call(`/publications/${pub.id}/domain`, { method: "POST", token: acc.api_key, json: { domain: "news.minhaloja.com.br" } });
    expect(ok.status).toBe(200);
    expect(ok.body.setup.provider).toMatchObject({ id: "registrobr", autoconfig: false });
    expect(ok.body.setup.provider.steps_pt.length).toBeGreaterThan(0);
  });

  it("gives a no-login setup page for whoever manages the DNS", async () => {
    const net = fakeInternet({ ns: "a.dns.br." });
    const acc = await account("pro");
    const pub = await newPub(acc.api_key, { name: "Loja da Ana" });
    const con = await call(`/publications/${pub.id}/domain`, { method: "POST", token: acc.api_key, json: { domain: "news.lojadaana.com.br" } });
    const path = new URL(con.body.setup.share_url).pathname;
    const page = await get(path);
    expect(page.status).toBe(200);
    expect(page.text).toContain("news.lojadaana.com.br");
    expect(page.text).toContain("sites.novaemail.online");
    expect(page.text).toContain("Registro.br");
    expect(page.text).toContain("Loja da Ana");
    expect(page.text).not.toMatch(/<script/);
    const { route } = await import("../src/index");
    const ctx = createExecutionContext();
    const before = net.saasCalls;
    const v = await route(new Request(`https://novaemail.online${path}/verify`, { method: "POST" }), testEnv as any, ctx);
    await waitOnExecutionContext(ctx);
    expect(v.status).toBe(303);
    expect(net.saasCalls).toBeGreaterThan(before);
    await call(`/publications/${pub.id}/domain`, { method: "DELETE", token: acc.api_key });
    expect((await get(path)).status).toBe(404);
    expect((await get("/d/forged.token")).status).toBe(404);
  });
});
