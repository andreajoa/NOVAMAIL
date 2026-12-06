import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { call, fakePostal, testEnv, type FakePostal } from "./helpers";

const OWNER = "test-owner-token";

let postal: FakePostal;
beforeEach(() => {
  postal = fakePostal();
});
afterEach(() => vi.restoreAllMocks());

async function account(plan = "pro") {
  const r = await call("/admin/accounts", { method: "POST", token: OWNER, json: { name: "Growth", email: `g${Math.random()}@example.com`, plan } });
  expect(r.status).toBe(201);
  return r.body as { id: string; api_key: string };
}
async function verified(plan = "pro") {
  const acc = await account(plan);
  const d = await call("/domains", { method: "POST", token: acc.api_key, json: { name: "example.com" } });
  postal.domainVerified = true;
  await call(`/domains/${d.body.id}/verify`, { method: "POST", token: acc.api_key });
  return acc;
}
async function newPub(token: string, json: Record<string, unknown> = {}) {
  const r = await call("/publications", { method: "POST", token, json: { name: `Weekly ${Math.random().toString(36).slice(2, 7)}`, tagline: "One idea a week", ...json } });
  expect(r.status).toBe(201);
  return r.body;
}
async function app() {
  return (await import("../src/index")).app;
}
/** Public pages: newsletter websites live on novaemail.online, forms/polls on the API host. */
async function page(path: string, init: RequestInit = {}) {
  const { route } = await import("../src/index");
  const { createExecutionContext, waitOnExecutionContext } = await import("cloudflare:test");
  const host = path.startsWith("/n/") ? "https://novaemail.online" : "https://api.novamail.nexaclouds.online";
  const ctx = createExecutionContext();
  const r = await route(new Request(`${host}${path}`, { ...init, headers: { "user-agent": "Mozilla/5.0 (iPhone)", ...(init.headers ?? {}) } }), testEnv as any, ctx);
  await waitOnExecutionContext(ctx);
  return { status: r.status, location: r.headers.get("location"), text: await r.text() };
}
/** Unwraps click-tracking redirects (/t/c/<payload>.<sig>) back to the real link. */
const real = (href: string) => {
  const m = href.replace(/&amp;/g, "&").match(/\/t\/c\/([^.]+)\./);
  if (!m) return href.replace(/&amp;/g, "&");
  const json = atob(m[1]!.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((m[1]!.length + 3) % 4));
  return JSON.parse(json).u as string;
};
const hrefs = (html: string) => [...html.matchAll(/href="([^"]+)"/g)].map((m) => real(m[1]!));
/** Signs up through the public form (JSON, like the embedded widget). */
let ipSeq = 0;
/** Each reader on their own IP (the form allows 5 sign-ups per minute per IP). */
const ip = () => `198.51.100.${(++ipSeq % 250) + 1}`;
async function signup(formId: string, email: string, extra: Record<string, unknown> = {}) {
  return call(`/f/${formId}/submit`, { method: "POST", headers: { "cf-connecting-ip": ip() }, json: { email, ...extra } });
}
/** Clicks the confirmation link of the last double opt-in e-mail sent to `email`. */
async function confirm(email: string) {
  const m = [...postal.sent].reverse().find((x) => x.to?.[0] === email && /\/f\/confirm\//.test(x.html_body ?? ""));
  expect(m, `confirmation e-mail to ${email}`).toBeTruthy();
  const token = (m.html_body as string).match(/\/f\/confirm\/([A-Za-z0-9_-]+)/)![1]!;
  const r = await page(`/f/confirm/${token}`, { method: "POST" });
  expect(r.status).toBe(200);
}
const sentTo = (email: string, from = 0) => postal.sent.slice(from).filter((m) => m.to?.[0] === email);

describe("referral program", () => {
  it("gives every subscriber a link, counts confirmed friends only and delivers rewards", async () => {
    const acc = await verified();
    const pub = await newPub(acc.api_key, { language: "en" });

    // Turning it on needs a sender and rewards; it switches the website form to e-mail confirmation.
    const noFrom = await call(`/publications/${pub.id}/referral`, { method: "PUT", token: acc.api_key, json: { enabled: true, milestones: [{ count: 1, name: "Guide", kind: "link", value: "https://x.example.com/g.pdf" }] } });
    expect(noFrom.status).toBe(422);
    const badLink = await call(`/publications/${pub.id}/referral`, { method: "PUT", token: acc.api_key, json: { enabled: true, from: "News <news@example.com>", milestones: [{ count: 1, name: "Guide", kind: "link" }] } });
    expect(badLink.status).toBe(422);
    const on = await call(`/publications/${pub.id}/referral`, {
      method: "PUT",
      token: acc.api_key,
      json: {
        enabled: true,
        from: "News <news@example.com>",
        milestones: [
          { count: 3, name: "Mug", kind: "manual", description: "Shipped to your door" },
          { count: 1, name: "Free guide", kind: "link", value: "https://x.example.com/guide.pdf" },
          { count: 2, name: "10% off", kind: "code", value: "FRIEND10" },
        ],
      },
    });
    expect(on.status).toBe(200);
    expect(on.body).toMatchObject({ enabled: true, double_optin: true, from: "News <news@example.com>" });
    expect(on.body.milestones.map((m: any) => m.count)).toEqual([1, 2, 3]);

    // Ana already subscribes; a campaign gives her a personal link.
    await call(`/audiences/${pub.audience_id}/contacts`, { method: "POST", token: acc.api_key, json: [{ email: "ana@x.com", first_name: "Ana" }, { email: "old@x.com" }] });
    const bc = await call("/broadcasts", { method: "POST", token: acc.api_key, json: { audience_id: pub.audience_id, from: "News <news@example.com>", subject: "Share it, {{first_name}}", html: '<p>Your link: <a href="{{referral_url}}">{{referral_url}}</a> ({{referral_count}} so far, {{referral_next_left}} to {{referral_next_reward}}) · <a href="{{referral_hub_url}}">progress</a></p>' } });
    await call(`/broadcasts/${bc.body.id}/send`, { method: "POST", token: acc.api_key });
    const { processBroadcasts } = await import("../src/routes/marketing");
    const before = postal.sent.length;
    await processBroadcasts(testEnv);
    const mail = sentTo("ana@x.com", before)[0];
    const link = (mail.html_body as string).match(/https:\/\/novaemail\.online\/n\/[a-z0-9-]+\/\?ref=([a-z0-9]+)/)!;
    expect(link).toBeTruthy();
    const code = link[1]!;
    expect(mail.html_body).toContain("(0 so far, 1 to Free guide)");
    expect(hrefs(mail.html_body)).toContain(`https://novaemail.online/n/${pub.slug}/r/${code}`);
    const other = sentTo("old@x.com", before)[0];
    expect(other.html_body).not.toContain(`ref=${code}`);

    // The shared link shows an invitation and carries the code into the sign-up form.
    const site = await page(`/n/${pub.slug}/?ref=${code}`);
    expect(site.text).toContain("A friend invited you");
    expect(site.text).toContain(`name="ref" value="${code}"`);
    const fake = await page(`/n/${pub.slug}/?ref=zzzz9999`);
    expect(fake.text).not.toContain('name="ref"');

    // Bia signs up with the link but only counts after confirming the e-mail.
    let s = postal.sent.length;
    expect((await signup(pub.form_id, "bia@x.com", { ref: code })).status).toBe(200);
    expect(sentTo("ana@x.com", s)).toHaveLength(0);
    await confirm("bia@x.com");
    const reward1 = sentTo("ana@x.com", s).find((m) => m.subject === "You unlocked: Free guide");
    expect(reward1?.html_body).toContain("https://x.example.com/guide.pdf");
    expect(reward1?.from).toContain("news@example.com");

    // Doesn't count: referring yourself, current members, someone who had left the list, a second link for the same friend.
    s = postal.sent.length;
    expect((await signup(pub.form_id, "ana@x.com", { ref: code })).status).toBe(200);
    expect((await signup(pub.form_id, "old@x.com", { ref: code })).status).toBe(200);
    expect(sentTo("old@x.com", s)).toHaveLength(0); // already subscribed: nothing to confirm
    await testEnv.DB.prepare("UPDATE contacts SET unsubscribed = 1 WHERE audience_id = ? AND email = ?").bind(pub.audience_id, "old@x.com").run();
    await signup(pub.form_id, "old@x.com", { ref: code });
    await confirm("old@x.com");
    await signup(pub.form_id, "bia@x.com", { ref: code });
    let prog = (await call(`/publications/${pub.id}/referral`, { token: acc.api_key })).body;
    expect(prog.stats).toMatchObject({ referrers: 1, confirmed: 1, rejected: 1 });
    expect(sentTo("ana@x.com", s).filter((m) => /unlocked|referral/i.test(m.subject))).toHaveLength(0);

    // Second friend: the promo code arrives.
    s = postal.sent.length;
    await signup(pub.form_id, "caio@x.com", { ref: code });
    await confirm("caio@x.com");
    expect(sentTo("ana@x.com", s).find((m) => m.subject === "You unlocked: 10% off")?.html_body).toContain("FRIEND10");

    // Third friend: a manual reward waits for the owner.
    await signup(pub.form_id, "duda@x.com", { ref: code.toUpperCase() });
    await confirm("duda@x.com");
    prog = (await call(`/publications/${pub.id}/referral`, { token: acc.api_key })).body;
    expect(prog.top).toEqual([{ email: "ana@x.com", count: 3 }]);
    expect(prog.rewards.find((r: any) => r.milestone === 3)).toMatchObject({ name: "Mug", status: "pending" });
    const done = await call(`/publications/${pub.id}/referral/rewards/fulfill`, { method: "POST", token: acc.api_key, json: { email: "ana@x.com", milestone: 3 } });
    expect(done.body.rewards.find((r: any) => r.milestone === 3).status).toBe("fulfilled");

    // The hub shows progress without revealing the full e-mail; friends who leave stop counting.
    let hub = await page(`/n/${pub.slug}/r/${code}`);
    expect(hub.status).toBe(200);
    expect(hub.text).toContain("3 referrals");
    expect(hub.text).not.toContain("ana@x.com");
    expect(hub.text).toContain("noindex");
    await testEnv.DB.prepare("UPDATE contacts SET unsubscribed = 1 WHERE audience_id = ? AND email = ?").bind(pub.audience_id, "caio@x.com").run();
    hub = await page(`/n/${pub.slug}/r/${code}`);
    expect(hub.text).toContain("2 referrals");
    expect((await page(`/n/${pub.slug}/r/nope1234`)).status).toBe(404);

    // Contacts got tags for automations (referrer, referral:<milestone>).
    const tags = await testEnv.DB.prepare("SELECT tags FROM contacts WHERE audience_id = ? AND email = ?").bind(pub.audience_id, "ana@x.com").first<{ tags: string }>();
    expect(JSON.parse(tags!.tags)).toEqual(expect.arrayContaining(["referrer", "referral:1", "referral:2", "referral:3"]));

    // Off: links stop counting and the hub disappears.
    // Sending only "enabled" keeps the rewards and the sender.
    const off = await call(`/publications/${pub.id}/referral`, { method: "PUT", token: acc.api_key, json: { enabled: false } });
    expect(off.status).toBe(200);
    expect(off.body).toMatchObject({ enabled: false, milestones: prog.milestones, from: prog.from });
    expect((await page(`/n/${pub.slug}/r/${code}`)).status).toBe(404);
  }, 60_000);

  it("keeps programs private to their account", async () => {
    const a = await verified();
    const b = await account();
    const pub = await newPub(a.api_key);
    expect((await call(`/publications/${pub.id}/referral`, { token: b.api_key })).status).toBe(404);
    expect((await call(`/publications/${pub.id}/referral`, { method: "PUT", token: b.api_key, json: { enabled: false, milestones: [] } })).status).toBe(404);
  });
});

describe("recommendations between newsletters", () => {
  it("recommends another newsletter, offers it right after sign-up and confirms by e-mail", async () => {
    const a = await verified();
    const b = await verified();
    const pubA = await newPub(a.api_key, { name: "Alpha Notes", language: "en" });
    const pubB = await newPub(b.api_key, { name: "Beta Letters", tagline: "Design every Friday", confirm_from: "Beta <beta@example.com>" });

    expect((await call(`/publications/${pubA.id}/recommendations`, { method: "POST", token: a.api_key, json: { target: pubA.url } })).status).toBe(422);
    expect((await call(`/publications/${pubA.id}/recommendations`, { method: "POST", token: a.api_key, json: { target: "https://nowhere.example.org" } })).status).toBe(422);
    const dir = await call(`/publications/${pubA.id}/recommendations/directory?q=Beta`, { token: a.api_key });
    expect(dir.body.data.map((x: any) => x.id)).toContain(pubB.id);
    const add = await call(`/publications/${pubA.id}/recommendations`, { method: "POST", token: a.api_key, json: { target: pubB.url, blurb: "The best design letter" } });
    expect(add.status).toBe(201);
    const recId = add.body.data[0].id;
    expect(add.body.data[0].publication.name).toBe("Beta Letters");
    expect((await call(`/publications/${pubA.id}/recommendations`, { method: "POST", token: a.api_key, json: { target: pubB.slug } })).status).toBe(409);

    // The website gets a recommendations page and menu link.
    const site = await page(`/n/${pubA.slug}/recommendations`);
    expect(site.status).toBe(200);
    expect(site.text).toContain("Beta Letters");
    expect(site.text).toContain("The best design letter");
    expect((await page(`/n/${pubA.slug}/`)).text).toContain(`/n/${pubA.slug}/recommendations`);

    // Signing up on Alpha's website (plain HTML form) shows Beta with one-click checkbox.
    const a1 = await app();
    const r = await a1.request(`/f/${pubA.form_id}/submit`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded", "cf-connecting-ip": ip() }, body: "email=reader%40x.com" }, testEnv);
    const html = await r.text();
    expect(html).toContain("You might also like");
    expect(html).toContain("Beta Letters");
    const sig = html.match(/name="sig" value="([^"]+)"/)![1]!;

    const forged = await a1.request(`/f/rec/${pubA.form_id}`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: `email=victim%40x.com&sig=${sig}&r=${recId}` }, testEnv);
    expect(forged.status).toBe(400);
    const s = postal.sent.length;
    const ok = await a1.request(`/f/rec/${pubA.form_id}`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: `email=reader%40x.com&sig=${encodeURIComponent(sig)}&r=${recId}` }, testEnv);
    expect(ok.status).toBe(200);
    expect(await ok.text()).toContain("check your inbox");
    const conf = sentTo("reader@x.com", s)[0];
    expect(conf.from).toContain("beta@example.com");
    let list = (await call(`/publications/${pubA.id}/recommendations`, { token: a.api_key })).body;
    expect(list.data[0].signups).toEqual({ confirmed: 0, pending: 1 });

    await confirm("reader@x.com");
    list = (await call(`/publications/${pubA.id}/recommendations`, { token: a.api_key })).body;
    expect(list.data[0].signups).toEqual({ confirmed: 1, pending: 0 });
    const got = (await call(`/publications/${pubB.id}/recommendations`, { token: b.api_key })).body;
    expect(got.received).toEqual([{ publication: expect.objectContaining({ name: "Alpha Notes" }), signups: 1 }]);
    const member = await testEnv.DB.prepare("SELECT unsubscribed FROM contacts WHERE audience_id = ? AND email = ?").bind(pubB.audience_id, "reader@x.com").first();
    expect(member).toMatchObject({ unsubscribed: 0 });

    // Removing it takes it off the website and the sign-up page.
    await call(`/publications/${pubA.id}/recommendations/${recId}`, { method: "DELETE", token: a.api_key });
    expect((await page(`/n/${pubA.slug}/recommendations`)).status).toBe(404);
    const r2 = await a1.request(`/f/${pubA.form_id}/submit`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded", "cf-connecting-ip": ip() }, body: "email=reader2%40x.com" }, testEnv);
    expect(await r2.text()).not.toContain("You might also like");

    // Deleting a website removes recommendations to and from it.
    const again = await call(`/publications/${pubA.id}/recommendations`, { method: "POST", token: a.api_key, json: { target: pubB.url } });
    expect(again.status).toBe(201);
    expect((await call(`/publications/${pubB.id}`, { method: "DELETE", token: b.api_key })).status).toBe(200);
    expect((await call(`/publications/${pubA.id}/recommendations`, { token: a.api_key })).body.data).toEqual([]);
    expect(await testEnv.DB.prepare("SELECT COUNT(*) AS n FROM recommendations WHERE recommended_id = ?").bind(pubB.id).first()).toEqual({ n: 0 });
  });
});

describe("polls and surveys", () => {
  it("answers in one click from the e-mail, tags voters, shows results and exports", async () => {
    const acc = await verified();
    const pub = await newPub(acc.api_key);
    const bad = await call("/polls", { method: "POST", token: acc.api_key, json: { title: "x", questions: [{ type: "choice", label: "Only one", options: ["a"] }] } });
    expect(bad.status).toBe(422);
    const created = await call("/polls", {
      method: "POST",
      token: acc.api_key,
      json: { title: "Help us choose", publication_id: pub.id, questions: [{ type: "choice", label: "Next topic?", options: ["Pricing", "Hiring", "Tools"] }, { type: "text", label: "Anything else?" }] },
    });
    expect(created.status).toBe(201);
    const poll = created.body;
    expect(poll).toMatchObject({ kind: "survey", merge_tag: `{{poll:${poll.id}}}`, status: "open" });
    expect(poll.id).toMatch(/^poll_[a-z0-9]{10}$/);

    await call(`/audiences/${pub.audience_id}/contacts`, { method: "POST", token: acc.api_key, json: [{ email: "eva@x.com" }, { email: "fabio@x.com" }] });
    const bc = await call("/broadcasts", { method: "POST", token: acc.api_key, json: { audience_id: pub.audience_id, from: "News <news@example.com>", subject: "Quick question", html: `<p>Hi!</p>${poll.merge_tag}`, text: `Hi!\n${poll.merge_tag}` } });
    await call(`/broadcasts/${bc.body.id}/send`, { method: "POST", token: acc.api_key });
    const { processBroadcasts } = await import("../src/routes/marketing");
    const before = postal.sent.length;
    await processBroadcasts(testEnv);
    const eva = sentTo("eva@x.com", before)[0];
    expect(eva.html_body).toContain("Next topic?");
    expect(eva.html_body).not.toContain("{{poll:");
    expect(eva.plain_body).toContain("- Hiring: https://");
    const links = hrefs(eva.html_body).filter((h) => h.includes("/g/poll/"));
    expect(links).toHaveLength(3);
    const fabioLinks = hrefs(sentTo("fabio@x.com", before)[0].html_body).filter((h) => h.includes("/g/poll/"));
    // The tracked link redirects to the poll page.
    const tracked = (eva.html_body as string).match(/href="(https:\/\/[^"]+\/t\/c\/[^"]+)"/g)!.map((x) => x.slice(6, -1).replace(/&amp;/g, "&")).find((h) => real(h).includes("/g/poll/"))!;
    const hop = await page(new URL(tracked).pathname);
    expect(hop.status).toBe(302);
    expect(hop.location).toBe(real(tracked));
    expect(fabioLinks[0]).not.toBe(links[0]);

    // Opening the link (GET) never votes by itself: link scanners can't vote.
    const hiring = new URL(links[1]!);
    const open = await page(`${hiring.pathname}${hiring.search}`);
    expect(open.text).toContain("<script nonce=");
    expect((await call(`/polls/${poll.id}`, { token: acc.api_key })).body.responses).toBe(0);

    // The page auto-submits: POST records the answer, tags the subscriber and shows results.
    const voted = await page(`${hiring.pathname}${hiring.search}`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: "q1=1" });
    expect(voted.text).toContain("Thanks for answering");
    expect(voted.text).toContain("100%");
    expect(voted.text).toContain("Anything else?");
    const tagOf = async (email: string) => JSON.parse((await testEnv.DB.prepare("SELECT tags FROM contacts WHERE audience_id = ? AND email = ?").bind(pub.audience_id, email).first<{ tags: string }>())!.tags) as string[];
    expect(await tagOf("eva@x.com")).toContain(`${poll.id}:1.2`);

    // Changing the answer moves the tag; the second question is saved too; still one response.
    await page(hiring.pathname, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: "q1=2&q2=%3Dcmd%7C%20more%20case%20studies" });
    const tags = await tagOf("eva@x.com");
    expect(tags).toContain(`${poll.id}:1.3`);
    expect(tags).not.toContain(`${poll.id}:1.2`);
    const res = (await call(`/polls/${poll.id}`, { token: acc.api_key })).body;
    expect(res.responses).toBe(1);
    expect(res.results[0].options.map((o: any) => o.count)).toEqual([0, 0, 1]);
    expect(res.results[1].answers[0]).toMatchObject({ text: "=cmd| more case studies", email: "eva@x.com" });

    // A forged link doesn't vote.
    await page(`/g/poll/${poll.id}/ZmFrZUB4LmNvbQ.bad?q=q1&a=0`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: "q1=0" });
    expect((await call(`/polls/${poll.id}`, { token: acc.api_key })).body.responses).toBe(1);

    // Public page (website/shared link): one answer per device.
    const web = { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded", "cf-connecting-ip": "203.0.113.9" }, body: "q1=0" };
    await page(`/g/poll/${poll.id}`, web);
    await page(`/g/poll/${poll.id}`, { ...web, body: "q1=1" });
    const after = (await call(`/polls/${poll.id}`, { token: acc.api_key })).body;
    expect(after.responses).toBe(2);
    expect(after.results[0].options.map((o: any) => o.count)).toEqual([0, 1, 1]);

    // CSV export (spreadsheet-safe).
    const a1 = await app();
    const csv = await a1.request(`/polls/${poll.id}/responses?format=csv`, { headers: { authorization: `Bearer ${acc.api_key}` } }, testEnv);
    const body = await csv.text();
    expect(body).toContain("email,source,answered_at,Next topic?,Anything else?");
    expect(body).toContain("eva@x.com");
    expect(body).toContain(`"'=cmd| more case studies"`);

    // Wording can be fixed after answers, structure can't; closing stops new answers.
    expect((await call(`/polls/${poll.id}`, { method: "PATCH", token: acc.api_key, json: { questions: [{ type: "choice", label: "Next topic? (pick one)", options: ["Pricing", "Hiring", "Tools"] }, { type: "text", label: "Anything else?" }] } })).status).toBe(200);
    expect((await call(`/polls/${poll.id}`, { method: "PATCH", token: acc.api_key, json: { questions: [{ type: "choice", label: "Next?", options: ["A", "B"] }] } })).status).toBe(422);
    await call(`/polls/${poll.id}`, { method: "PATCH", token: acc.api_key, json: { status: "closed" } });
    const closed = await page(`/g/poll/${poll.id}`, { ...web, headers: { ...web.headers, "cf-connecting-ip": "203.0.113.10" } });
    expect(closed.text).toContain("This poll is closed");
    expect((await call(`/polls/${poll.id}`, { token: acc.api_key })).body.responses).toBe(2);

    // Private to the account; deleting removes the answers.
    const other = await account();
    expect((await call(`/polls/${poll.id}`, { token: other.api_key })).status).toBe(404);
    expect((await call(`/polls/${poll.id}`, { method: "DELETE", token: acc.api_key })).body.deleted).toBe(true);
    const left = await testEnv.DB.prepare("SELECT COUNT(*) AS n FROM poll_responses WHERE poll_id = ?").bind(poll.id).first<{ n: number }>();
    expect(left!.n).toBe(0);
  });
});
