import { describe, expect, it } from "vitest";
import { testEnv } from "./helpers";
import { checkPassword, recoveryEmail } from "../src/owner/panel";

async function hashFor(pw: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveBits"]);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: 100000 }, key, 256));
  const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u));
  return `pbkdf2$100000$${b64(salt)}$${b64(bits)}`;
}

async function hit(env: any, path: string, init: RequestInit = {}) {
  const { route } = await import("../src/index");
  const { createExecutionContext } = await import("cloudflare:test");
  return route(new Request(`https://novaemail.online${path}`, init), env, createExecutionContext());
}

describe("owner dashboard", () => {
  it("asks for the password, rejects a wrong one and logs in with the right one", async () => {
    const env = { ...testEnv, DASHBOARD_PASSWORD_HASH: await hashFor("senha-certa-123") } as any;
    expect(await checkPassword(env.DASHBOARD_PASSWORD_HASH, "senha-certa-123")).toBe(true);
    expect(await checkPassword(env.DASHBOARD_PASSWORD_HASH, "errada")).toBe(false);

    const login = await hit(env, "/dashboard");
    expect(login.status).toBe(200);
    expect(await login.text()).toContain('type="password"');
    expect((await hit(env, "/dashboard/api/data")).status).toBe(401);

    const form = (pw: string) => ({ method: "POST", body: new URLSearchParams({ password: pw }), headers: { "content-type": "application/x-www-form-urlencoded", "cf-connecting-ip": "203.0.113.9" } });
    expect((await hit(env, "/dashboard/login", form("errada"))).status).toBe(401);
    const ok = await hit(env, "/dashboard/login", form("senha-certa-123"));
    expect(ok.status).toBe(303);
    const cookies = ok.headers.getSetCookie();
    const owner = cookies.find((c) => c.startsWith("nm_owner="))!.split(";")[0]!;
    expect(cookies.some((c) => c.startsWith("nm_ign=1"))).toBe(true);

    // A visitor views a page and clicks; the dashboard shows it.
    const vid = "a1b2c3d4e5f6a1b2c3d4e5f6";
    const beacon = (o: object) => hit(env, "/e", { method: "POST", body: JSON.stringify({ v: vid, s: "s1", p: "/pricing", l: "pt-BR", ...o }), headers: { "user-agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Safari/604.1" } });
    expect((await beacon({ k: "view", r: "https://www.instagram.com/", q: "?utm_source=instagram&utm_campaign=lancamento", t: "Pricing" })).status).toBe(204);
    await beacon({ k: "click", x: "Get started", h: "/login" });
    await beacon({ k: "leave", ms: 42000, sc: 80 });
    // Bots and the owner's own browser are not counted.
    await hit(env, "/e", { method: "POST", body: JSON.stringify({ k: "view", v: vid, p: "/bot" }), headers: { "user-agent": "Googlebot/2.1" } });
    await hit(env, "/e", { method: "POST", body: JSON.stringify({ k: "view", v: vid, p: "/owner" }), headers: { cookie: "nm_ign=1" } });

    await env.DB.prepare("INSERT INTO checkouts (session_id, account_id, email, plan, interval, created_at) VALUES ('cs_test_abandon','acc_x','buyer@example.com','pro','month',?)").bind(Date.now() - 3600_000).run();

    const data = await hit(env, "/dashboard/api/data?days=7", { headers: { cookie: owner } });
    expect(data.status).toBe(200);
    const d = (await data.json()) as any;
    expect(d.kpi.visitors).toBeGreaterThanOrEqual(1);
    expect(d.kpi.abandoned).toBeGreaterThanOrEqual(1);
    expect(d.sources.some((s: any) => s.src === "instagram")).toBe(true);
    expect(d.clicks.some((c: any) => c.label === "Get started")).toBe(true);
    expect(d.pages.some((p: any) => p.path === "/bot" || p.path === "/owner")).toBe(false);
    const v = d.visitors.find((x: any) => x.vid === vid);
    expect(v.device).toBe("mobile");
    expect(v.campaign).toBe("lancamento");

    const j = (await (await hit(env, `/dashboard/api/visitor?vid=${vid}`, { headers: { cookie: owner } })).json()) as any;
    expect(j.events.map((e: any) => e.kind)).toEqual(expect.arrayContaining(["view", "click", "leave"]));

    const csv = await hit(env, "/dashboard/clientes.csv", { headers: { cookie: owner } });
    expect(csv.headers.get("content-type")).toContain("text/csv");
    expect(await csv.text()).toContain("email,name,plan");
  });

  it("serves the tracker, honours opt-out and never redirects off-site", async () => {
    const env = { ...testEnv } as any;
    const t = await hit(env, "/t.js");
    expect(await t.text()).toContain("sendBeacon");
    const off = await hit(env, "/stats-off?back=//evil.example");
    expect(off.headers.get("location")).toBe("/cookies");
    expect(off.headers.get("set-cookie")).toContain("nm_ign=1");
    expect((await hit(env, "/stats-off?back=/pt/cookies")).headers.get("location")).toBe("/pt/cookies");
  });

  it("recovery e-mails use the approved layout in the visitor's language", async () => {
    const env = { ...testEnv } as any;
    const en = await recoveryEmail(env, "checkout", "someone@example.com", "pro");
    expect(en.subject).toContain("Pro");
    expect(en.html).toContain("Finish your plan");
    expect(en.html).toContain("#2846E8");
    expect(en.html).toContain("Our Promise. Every Single Time.");
    expect(en.html).toContain("https://novaemail.online/plan");
    const pt = await recoveryEmail(env, "signup", "pessoa@exemplo.com.br");
    expect(pt.html).toContain("Termine seu cadastro");
    expect(pt.html).toContain("Nossa promessa. Sempre.");
    expect(pt.html).not.toContain("Start Your Newsletter");
  });
});
