import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { call, fakePostal, testEnv, type FakePostal } from "./helpers";

let postal: FakePostal;
beforeEach(() => {
  postal = fakePostal();
});
afterEach(() => vi.restoreAllMocks());

const newAccount = async (email: string) => {
  const r = await call("/admin/accounts", { method: "POST", token: "test-owner-token", json: { name: "Brand", email, plan: "pro" } });
  expect(r.status).toBe(201);
  return r.body as { id: string; api_key: string };
};

describe("account contact e-mail", () => {
  it("lets the owner move account notices to another inbox and tells both addresses", async () => {
    // Platform notices go out from the internal system account.
    const sys = await newAccount(`sys${Math.random()}@example.com`);
    const d = await call("/domains", { method: "POST", token: sys.api_key, json: { name: "example.com" } });
    postal.domainVerified = true;
    await call(`/domains/${d.body.id}/verify`, { method: "POST", token: sys.api_key });
    Object.assign(testEnv, { SYSTEM_ACCOUNT_ID: sys.id, SYSTEM_FROM: "NovaMail <no-reply@example.com>" });

    const a = await newAccount("ops+brand@example.com");
    const r = await call("/me", { method: "PATCH", token: a.api_key, json: { email: " Contato@Brand.example.com " } });
    expect(r.status).toBe(200);
    expect(r.body.email).toBe("contato@brand.example.com");
    expect((await call("/me", { token: a.api_key })).body.account.email).toBe("contato@brand.example.com");
    const notices = postal.sent.filter((m) => /e-mail de avisos/.test(m.subject));
    expect(notices.flatMap((m) => m.to).sort()).toEqual(["contato@brand.example.com", "ops+brand@example.com"]);
    expect(notices.find((m) => m.to.includes("ops+brand@example.com")).plain_body).toContain("Se não foi você");
    const audit = await testEnv.DB.prepare("SELECT detail FROM audit_log WHERE account_id = ? AND action = 'contact_email'").bind(a.id).first<{ detail: string }>();
    expect(audit?.detail).toBe("ops+brand@example.com -> contato@brand.example.com");

    // Same address again: nothing happens.
    const before = postal.sent.length;
    expect((await call("/me", { method: "PATCH", token: a.api_key, json: { email: "contato@brand.example.com" } })).status).toBe(200);
    expect(postal.sent.length).toBe(before);

    // Another account's contact address, bad input and limited keys are refused.
    const b = await newAccount("other@example.com");
    expect((await call("/me", { method: "PATCH", token: b.api_key, json: { email: "contato@brand.example.com" } })).status).toBe(409);
    expect((await call("/me", { method: "PATCH", token: b.api_key, json: { email: "not-an-email" } })).status).toBe(422);
    const k = await call("/api-keys", { method: "POST", token: b.api_key, json: { name: "send only", permission: "sending_access" } });
    expect(k.status).toBe(201);
    expect((await call("/me", { method: "PATCH", token: k.body.token, json: { email: "x@example.com" } })).status).toBe(403);
  });
});

describe("owner support session", () => {
  it("opens the dashboard of an account nobody has signed into yet, and its owner can invite an admin", async () => {
    const r = await call("/admin/accounts", { method: "POST", token: "test-owner-token", json: { name: "Brand API-only", email: `brand${Math.random()}@example.com`, plan: "internal" } });
    expect(r.status).toBe(201);
    const s = await call(`/admin/accounts/${r.body.id}/session`, { method: "POST", token: "test-owner-token" });
    const headers = { cookie: s.body.cookie, "x-novamail-client": "dashboard" };
    const team = await call("/team", { headers });
    expect(team.status).toBe(200);
    expect(team.body.role).toBe("owner");
    const inv = await call("/team/invites", { method: "POST", headers, json: { email: "boss@example.com", role: "admin" } });
    expect(inv.status).toBe(201);
    // A second session reuses the same user and membership.
    const again = await call(`/admin/accounts/${r.body.id}/session`, { method: "POST", token: "test-owner-token" });
    expect((await call("/team", { headers: { cookie: again.body.cookie } })).body.members).toHaveLength(1);
  });
});
