import { describe, expect, it } from "vitest";
import { call, testEnv } from "./helpers";

const get = async (path: string, host = "https://novaemail.online") => {
  const { route } = await import("../src/index");
  const { createExecutionContext } = await import("cloudflare:test");
  const env = { ...testEnv, ASSETS: { fetch: async () => new Response("<div id=root></div>", { headers: { "content-type": "text/html" } }) } } as any;
  const r = await route(new Request(`${host}${path}`), env, createExecutionContext());
  return { status: r.status, type: r.headers.get("content-type") ?? "", csp: r.headers.get("content-security-policy") ?? "", location: r.headers.get("location"), text: await r.text() };
};

const COMPETITORS = /beehiiv|substack|mailchimp|klaviyo|activecampaign|convertkit|brevo|rd station|leadlovers|hubspot|constant contact|mailerlite/i;

describe("marketing site: menu pages, legal, support chat", () => {
  it("serves every menu, legal, support and country page", async () => {
    const paths = [
      "/features", "/how-it-works", "/monetization", "/pt/recursos", "/pt/como-funciona", "/pt/monetizar",
      "/legal", "/terms", "/privacy", "/aup", "/cookies", "/refund-policy", "/creator-terms", "/dpa", "/subprocessors", "/security", "/copyright",
      "/pt/legal", "/pt/termos", "/pt/privacidade", "/pt/uso-aceitavel", "/pt/cookies", "/pt/reembolso", "/pt/termos-criadores", "/pt/dpa", "/pt/subprocessadores", "/pt/seguranca", "/pt/direitos-autorais",
      "/support", "/pt/suporte", "/nz",
    ];
    for (const p of paths) {
      const r = await get(p);
      expect(r.status, p).toBe(200);
      expect(r.text, p).toContain('class="mm"'); // mega menu on every page
      expect(r.text, p).toContain('<a class="ribbon" href="/login">'); // yellow top ribbon on every page
      expect(r.text.match(/<a class="hm[ "]/g)?.length, `two hook strips on ${p}`).toBe(2);
      expect(r.text, p).toContain('<script src="/chat.js" defer>');
      expect(r.csp, p).toContain("script-src 'self'");
      expect(r.csp, p).toContain("connect-src 'self'");
    }
    const sm = (await get("/sitemap.xml")).text;
    for (const p of ["/features", "/how-it-works", "/legal", "/pt/termos", "/support", "/nz"]) expect(sm, p).toContain(`<loc>https://novaemail.online${p}</loc>`);
  });

  it("never names a competitor on the home, menu pages, legal or support pages", async () => {
    for (const p of ["/", "/pt/", "/features", "/pt/recursos", "/how-it-works", "/pt/como-funciona", "/monetization", "/pt/monetizar", "/pricing", "/pt/precos", "/support", "/legal", "/terms"]) {
      const r = await get(p);
      const visible = r.text.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<footer[\s\S]*<\/footer>/, "");
      expect(visible.match(COMPETITORS)?.[0], p).toBeUndefined();
    }
    const hdr = (await get("/features")).text.match(/<header[\s\S]*?<\/header>/)![0];
    expect(hdr.match(COMPETITORS)?.[0]).toBeUndefined();
    const old = await get("/beehiiv-alternative");
    expect(old.status).toBe(301);
    expect(old.location).toBe("https://novaemail.online/features");
  });

  it("every mega-menu link opens a real page", async () => {
    for (const home of ["/features", "/pt/recursos"]) {
      const hdr = (await get(home)).text.match(/<header[\s\S]*?<\/header>/)![0];
      const hrefs = [...new Set([...hdr.matchAll(/href="(\/[^"#]*)/g)].map((m) => m[1]!))].filter((h) => h !== "/login");
      expect(hrefs.length).toBeGreaterThan(15);
      for (const h of hrefs) expect((await get(h)).status, `menu link ${h}`).toBe(200);
    }
  });

  it("serves the chat script and answers from NovaMail's own pages", async () => {
    const js = await get("/chat.js");
    expect(js.status).toBe(200);
    expect(js.type).toContain("javascript");
    expect(js.text).toContain("/api/support/chat");

    const seen: any[] = [];
    const prevAI = (testEnv as any).AI;
    (testEnv as any).AI = { run: async (_m: string, input: any) => (seen.push(input), { response: "Plans start at $12 a month. More: https://novaemail.online/pricing" }) };
    try {
      const r = await call("/support/chat", { method: "POST", json: { lang: "en", messages: [{ role: "user", content: "How much does a paid newsletter cost?" }] } });
      expect(r.status).toBe(200);
      expect(r.body.reply).toContain("$12");
      expect(r.body.sources.length).toBeGreaterThan(0);
      const sys = seen[0].messages[0].content as string;
      expect(sys).toContain("contato@novaemail.online");
      expect(sys).toContain("Starter $12");
      expect(sys).toContain("CONTEXT (NovaMail website pages)");
      expect(seen[0].messages.at(-1)).toEqual({ role: "user", content: "How much does a paid newsletter cost?" });

      // Portuguese questions pull Portuguese pages first.
      const { searchSite } = await import("../src/lib/support-chat");
      expect(searchSite("como ganhar dinheiro com assinatura paga", true)[0]!.url).toContain("/pt/");
      expect(searchSite("how do I connect my domain dkim", false).length).toBeGreaterThan(0);

      // Bad input and a failing model both get a useful answer instead of an error page.
      expect((await call("/support/chat", { method: "POST", json: { messages: [] } })).status).toBe(400);
      expect((await call("/support/chat", { method: "POST", json: { messages: [{ role: "assistant", content: "hi" }] } })).status).toBe(400);
      (testEnv as any).AI = { run: async () => { throw new Error("model down"); } };
      const down = await call("/support/chat", { method: "POST", json: { lang: "pt", messages: [{ role: "user", content: "Oi" }] } });
      expect(down.status).toBe(200);
      expect(down.body.reply).toContain("contato@novaemail.online");
    } finally {
      (testEnv as any).AI = prevAI;
    }
  });
});

describe("support chat never names other companies", () => {
  it("removes competitor names from what the model reads and writes", async () => {
    const { scrubRivals, searchSite } = await import("../src/lib/support-chat");
    expect(scrubRivals("É melhor que o beehiiv? Saí do Mailchimp.", true)).toBe("É melhor que outra plataforma? Saí de outra plataforma.");
    expect(scrubRivals("Is it cheaper than the Klaviyo plan or ConvertKit?", false)).toBe("Is it cheaper than another platform plan or another platform?");
    for (const q of ["activecampaign alternative cheaper", "mailchimp alternative", "beehiiv vs novamail"]) {
      for (const d of searchSite(q, false)) expect(d.url, q).not.toMatch(/alternative|alternativa|beehiiv|mailchimp|activecampaign|mailgun/i);
    }
    const seen: any[] = [];
    const prevAI = (testEnv as any).AI;
    (testEnv as any).AI = { run: async (_m: string, input: any) => (seen.push(input), { response: "Diferente do beehiiv, o NovaMail cobra 0%. Saiba mais: https://novaemail.online/pt/precos" }) };
    try {
      const r = await call("/support/chat", { method: "POST", json: { lang: "pt", messages: [{ role: "user", content: "É melhor que o beehiiv?" }] } });
      expect(r.body.reply).not.toMatch(/beehiiv/i);
      expect(JSON.stringify(seen[0].messages)).not.toMatch(/beehiiv/i);
      expect(seen[0].messages[0].content).toContain('"Saiba mais: <URL>"');
      expect(seen[0].messages[0].content).toContain("You are Ben");
    } finally {
      (testEnv as any).AI = prevAI;
    }
  });
});
