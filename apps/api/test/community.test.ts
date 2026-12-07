import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { call, fakePostal, testEnv, type FakePostal } from "./helpers";
import { readerToken } from "../src/lib/monetize";

const OWNER = "test-owner-token";
let postal: FakePostal;
beforeEach(() => (postal = fakePostal()));
afterEach(() => vi.restoreAllMocks());

async function account(name: string) {
  const email = `${name.toLowerCase()}${Math.random()}@example.com`;
  const r = await call("/admin/accounts", { method: "POST", token: OWNER, json: { name, email, plan: "pro" } });
  expect(r.status).toBe(201);
  const d = await call("/domains", { method: "POST", token: r.body.api_key, json: { name: "example.com" } });
  postal.domainVerified = true;
  await call(`/domains/${d.body.id}/verify`, { method: "POST", token: r.body.api_key });
  return { ...(r.body as { id: string; api_key: string }), email };
}

async function raw(path: string, init: { method?: string; headers?: Record<string, string>; form?: Record<string, string> } = {}) {
  const { route } = await import("../src/index");
  const { createExecutionContext, waitOnExecutionContext } = await import("cloudflare:test");
  const ctx = createExecutionContext();
  const host = path.startsWith("/n/") ? "https://novaemail.online" : "https://api.novamail.nexaclouds.online";
  const body = init.form ? new URLSearchParams(init.form) : undefined;
  const r = await route(new Request(`${host}${path}`, { method: init.method ?? (body ? "POST" : "GET"), body, headers: { "user-agent": "Mozilla/5.0 (iPhone)", "cf-connecting-ip": "198.51.100.20", ...(body ? { "content-type": "application/x-www-form-urlencoded" } : {}), ...init.headers }, redirect: "manual" }), testEnv as any, ctx);
  const text = await r.text();
  await waitOnExecutionContext(ctx);
  return { status: r.status, headers: r.headers, text };
}

const tokenIn = (html: string, action: string) => {
  const i = html.indexOf(action);
  expect(i, `form ${action}`).toBeGreaterThan(-1);
  return html.slice(i).match(/name="t" value="([^"]+)"/)![1]!;
};

describe("Community (comments on posts and episodes)", () => {
  it("subscribers sign in, comment, reply, like and report; the author moderates, replies and bans", async () => {
    const sys = await account("Sys");
    Object.assign(testEnv, { SYSTEM_ACCOUNT_ID: sys.id, SYSTEM_FROM: "NovaMail <no-reply@example.com>" });
    const acc = await account("Creator");
    const pub = (await call("/publications", { method: "POST", token: acc.api_key, json: { name: "Café com Dados", language: "pt-BR" } })).body;
    const post = (await call(`/publications/${pub.id}/posts`, { method: "POST", token: acc.api_key, json: { title: "Edição 1", text: "Olá, leitores.", status: "published" } })).body;
    const path = `/n/${pub.slug}/p/${post.slug}`;
    await call(`/audiences/${pub.audience_id}/contacts`, { method: "POST", token: acc.api_key, json: [{ email: "ana@x.com", first_name: "Ana", last_name: "Souza" }, { email: "bia@x.com" }, { email: "caio@x.com" }, { email: "duda@x.com" }] });

    // Off by default: no comments block, no menu entry.
    expect((await raw(path)).text).not.toContain('id="comments"');
    const set = await call(`/publications/${pub.id}/community`, { method: "PUT", token: acc.api_key, json: { enabled: true, moderation: "first", blocked_words: ["Cassino"], guidelines: "Seja gentil." } });
    expect(set.body).toMatchObject({ enabled: true, who: "subscribers", moderation: "first", blocked_words: ["cassino"] });

    // Signed out: an invitation to sign in that comes back to the post.
    const out = await raw(path);
    expect(out.text).toContain("Entre para comentar");
    expect(out.text).toContain(`/login?next=${encodeURIComponent(`/p/${post.slug}`)}`);
    expect(out.text).toContain(`href="/n/${pub.slug}/community">Comunidade</a>`);

    // A free subscriber can now get a sign-in link (before, only paid subscribers could).
    let s = postal.sent.length;
    await raw(`/g/reader/login/${pub.id}`, { form: { email: "ana@x.com", next: `/p/${post.slug}` } });
    const login = postal.sent.slice(s).find((m) => m.to?.[0] === "ana@x.com");
    expect(login.html_body).toContain("participar da conversa");
    const auth = (login.html_body as string).match(/href="([^"]*\/auth\?t=[^"]+)"/)![1]!.replace(/&amp;/g, "&");
    const signed = await raw(new URL(auth).pathname + new URL(auth).search);
    expect(signed.status).toBe(303);
    const cookie = { cookie: signed.headers.get("set-cookie")!.split(";")[0]! };
    // Someone who isn't a subscriber gets no link.
    s = postal.sent.length;
    await raw(`/g/reader/login/${pub.id}`, { form: { email: "stranger@x.com" } });
    expect(postal.sent.slice(s).some((m) => (m.html_body as string).includes("/auth?t="))).toBe(false);

    // 1. Ana's first comment waits for approval ("first comment" moderation); the owner is told.
    const page1 = await raw(path, { headers: cookie });
    expect(page1.headers.get("cache-control")).toBe("private, no-store");
    const t = tokenIn(page1.text, `/g/comments/${pub.id}"`);
    s = postal.sent.length;
    const c1 = await raw(`/g/comments/${pub.id}`, { form: { t, back: `/p/${post.slug}`, target_type: "post", target_id: post.id, body: "Adorei a edição!" } });
    expect(c1.headers.get("location")).toBe(`https://novaemail.online${path}?c=held#comments`);
    expect(postal.sent.slice(s).some((m) => m.to?.[0] === acc.email && m.subject === "Novo comentário em Edição 1" && (m.html_body as string).includes("aguarda a sua aprovação"))).toBe(true);
    expect((await raw(`${path}?c=held`, { headers: cookie })).text).toContain("aguarda a aprovação do autor");
    expect((await raw(path)).text).not.toContain("Adorei a edição!");
    const queue = await call(`/publications/${pub.id}/comments?status=pending`, { token: acc.api_key });
    expect(queue.status, JSON.stringify(queue.body)).toBe(200);
    expect(queue.body.data[0]).toMatchObject({ email: "ana@x.com", body: "Adorei a edição!", status: "pending", held_reason: "first", target: { type: "post", title: "Edição 1" } });
    const ana1 = queue.body.data[0].id;
    expect((await call(`/publications/${pub.id}/comments/${ana1}/approve`, { method: "POST", token: acc.api_key })).body.status).toBe("published");
    expect((await raw(path)).text).toContain("Adorei a edição!");

    // 2. Approved once, her next comment goes straight in. Spam checks: blocked word, too many links, duplicates.
    const c2 = await raw(`/g/comments/${pub.id}`, { form: { t, back: `/p/${post.slug}`, target_type: "post", target_id: post.id, body: "Mais uma: quando sai a próxima?" } });
    expect(c2.headers.get("location")).toMatch(/\?c=posted#c-cm_/);
    expect((await raw(`/g/comments/${pub.id}`, { form: { t, back: `/p/${post.slug}`, target_type: "post", target_id: post.id, body: "Mais uma: quando sai a próxima?" } })).headers.get("location")).toContain("?c=dup");
    await raw(`/g/comments/${pub.id}`, { form: { t, back: `/p/${post.slug}`, target_type: "post", target_id: post.id, body: "Ganhe no CASSINO agora" } });
    await raw(`/g/comments/${pub.id}`, { form: { t, back: `/p/${post.slug}`, target_type: "post", target_id: post.id, body: "https://a.com https://b.com https://c.com" } });
    const held = (await call(`/publications/${pub.id}/comments?status=pending`, { token: acc.api_key })).body.data.map((x: any) => x.held_reason);
    expect(held.sort()).toEqual(["links", "words"]);
    expect((await raw(`/g/comments/${pub.id}`, { form: { t, back: `/p/${post.slug}`, target_type: "post", target_id: post.id, body: "x" } })).headers.get("location")).toContain("?c=short");
    expect((await raw(`/g/comments/${pub.id}`, { form: { t: "forged.token", back: `/p/${post.slug}`, target_type: "post", target_id: post.id, body: "Oi pessoal" } })).headers.get("location")).toContain("?c=expired");
    // Honeypot: bots get a fake success and nothing is saved.
    const before = (await call(`/publications/${pub.id}/comments?status=all`, { token: acc.api_key })).body.data.length;
    await raw(`/g/comments/${pub.id}`, { form: { t, back: `/p/${post.slug}`, target_type: "post", target_id: post.id, body: "spam bot", website: "http://spam" } });
    expect((await call(`/publications/${pub.id}/comments?status=all`, { token: acc.api_key })).body.data.length).toBe(before);

    // 3. Bia replies to Ana: Ana gets an e-mail; the author answers from the dashboard, marked "Autor".
    const bia = { cookie: `nm_reader=${await readerToken(testEnv, { p: pub.id, e: "bia@x.com", k: "session" }, 3_600_000)}` };
    await testEnv.DB.prepare("INSERT INTO community_members (publication_id, email, approved, created_at, updated_at) VALUES (?, 'bia@x.com', 1, 0, 0)").bind(pub.id).run();
    const tb = tokenIn((await raw(path, { headers: bia })).text, `/g/comments/${pub.id}"`);
    s = postal.sent.length;
    await raw(`/g/comments/${pub.id}`, { form: { t: tb, back: `/p/${post.slug}`, target_type: "post", target_id: post.id, parent_id: ana1, body: "Concordo com a Ana!" } });
    const replyMail = postal.sent.slice(s).find((m) => m.to?.[0] === "ana@x.com");
    expect(replyMail?.subject).toBe("Nova resposta em Edição 1");
    const authorReply = await call(`/publications/${pub.id}/comments`, { method: "POST", token: acc.api_key, json: { target_type: "post", target_id: post.id, parent_id: ana1, body: "Obrigado, Ana!" } });
    expect(authorReply.body).toMatchObject({ is_author: true, name: "Café com Dados", status: "published", parent: { id: ana1 } });
    const view = (await raw(path, { headers: cookie })).text;
    expect(view).toContain("Concordo com a Ana!");
    expect(view).toContain(">Autor</span>");
    expect(view).toContain("Comentários (4)");

    // 4. Likes toggle; three reports from different readers hide a comment until the author looks.
    const like = (tok: string) => raw(`/g/comments/${pub.id}/like/${ana1}`, { form: { t: tok, back: `/p/${post.slug}` } });
    await like(tb);
    await like(t);
    expect((await call(`/publications/${pub.id}/comments?status=published`, { token: acc.api_key })).body.data.find((x: any) => x.id === ana1).likes).toBe(2);
    await like(tb);
    expect((await call(`/publications/${pub.id}/comments?status=published`, { token: acc.api_key })).body.data.find((x: any) => x.id === ana1).likes).toBe(1);
    const spamId = (await call(`/publications/${pub.id}/comments?status=published`, { token: acc.api_key })).body.data.find((x: any) => x.body === "Concordo com a Ana!").id;
    for (const e of ["ana@x.com", "caio@x.com", "duda@x.com"]) {
      const tok = await readerToken(testEnv, { p: pub.id, e, k: "action" }, 3_600_000);
      expect((await raw(`/g/comments/${pub.id}/report/${spamId}`, { form: { t: tok, back: `/p/${post.slug}` } })).headers.get("location")).toContain("?c=reported");
    }
    const reported = (await call(`/publications/${pub.id}/comments?status=reported`, { token: acc.api_key })).body;
    expect(reported.data[0]).toMatchObject({ id: spamId, status: "hidden", reports: 3, held_reason: "reports" });
    expect((await raw(path)).text).not.toContain("Concordo com a Ana!");

    // 5. Ban: everything Bia wrote disappears and she can't post; unban brings it back.
    await call(`/publications/${pub.id}/comments/${spamId}/approve`, { method: "POST", token: acc.api_key });
    await call(`/publications/${pub.id}/community/members/ban`, { method: "POST", token: acc.api_key, json: { email: "bia@x.com", banned: true } });
    expect((await raw(path)).text).not.toContain("Concordo com a Ana!");
    expect((await raw(path, { headers: bia })).text).toContain("Você não pode comentar aqui.");
    await call(`/publications/${pub.id}/community/members/ban`, { method: "POST", token: acc.api_key, json: { email: "bia@x.com", banned: false } });
    expect((await raw(path)).text).toContain("Concordo com a Ana!");

    // 6. Profile: a chosen name shows on her comments; reply e-mails can be turned off.
    const acct = await raw(`/n/${pub.slug}/account`, { headers: cookie });
    const tp = tokenIn(acct.text, `/g/community/${pub.id}/profile`);
    expect((await raw(`/g/community/${pub.id}/profile`, { form: { t: tp, name: "Ana da Silva" } })).headers.get("location")).toContain("/account?profile=saved#community");
    expect((await raw(path)).text).toContain("<b>Ana da Silva</b>");
    s = postal.sent.length;
    await raw(`/g/comments/${pub.id}`, { form: { t: tb, back: `/p/${post.slug}`, target_type: "post", target_id: post.id, parent_id: ana1, body: "Outra resposta pra Ana" } });
    expect(postal.sent.slice(s).some((m) => m.to?.[0] === "ana@x.com")).toBe(false);

    // 7. Deleting your own comment keeps the thread readable.
    const tAna = tokenIn((await raw(path, { headers: cookie })).text, `/g/comments/${pub.id}/delete/${ana1}`);
    await raw(`/g/comments/${pub.id}/delete/${ana1}`, { form: { t: tAna, back: `/p/${post.slug}` } });
    const afterDel = (await raw(path)).text;
    expect(afterDel).toContain("Comentário apagado.");
    expect(afterDel).not.toContain("Adorei a edição!");
    expect(afterDel).toContain("Obrigado, Ana!");

    // 8. Community page and paid-only mode.
    const comm = await raw(`/n/${pub.slug}/community`);
    expect(comm.status).toBe(200);
    expect(comm.text).toContain("Obrigado, Ana!");
    await call(`/publications/${pub.id}/community`, { method: "PUT", token: acc.api_key, json: { who: "paid" } });
    expect((await raw(path, { headers: cookie })).text).toContain("Os comentários são para assinantes pagos.");
    expect((await raw(`/g/comments/${pub.id}`, { form: { t, back: `/p/${post.slug}`, target_type: "post", target_id: post.id, body: "Ainda posso?" } })).headers.get("location")).toContain("?c=denied");

    // 9. The webhook event exists, and deleting the website removes the community.
    const ev = await testEnv.DB.prepare("SELECT COUNT(*) AS n FROM comments WHERE publication_id = ?").bind(pub.id).first<{ n: number }>();
    expect(ev!.n).toBeGreaterThan(0);
    expect((await call(`/publications/${pub.id}`, { method: "DELETE", token: acc.api_key })).status).toBe(200);
    expect(await testEnv.DB.prepare("SELECT 1 FROM comments WHERE publication_id = ?").bind(pub.id).first()).toBeNull();
    expect(await testEnv.DB.prepare("SELECT 1 FROM community_settings WHERE publication_id = ?").bind(pub.id).first()).toBeNull();
  }, 180_000);
});
