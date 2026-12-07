import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { call, fakePostal, testEnv, type FakePostal } from "./helpers";
import { PART_BYTES, partKey } from "../src/lib/podcast";

const OWNER = "test-owner-token";
let postal: FakePostal;
const external: Record<string, { type: string; size: number }> = {};

beforeEach(() => {
  postal = fakePostal();
  const base = vi.mocked(globalThis.fetch).getMockImplementation()!;
  vi.mocked(globalThis.fetch).mockImplementation(async (input: any, init?: any) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const f = external[url];
    if (f) return new Response(null, { status: 200, headers: { "content-type": f.type, "content-length": String(f.size) } });
    if (url.startsWith("https://cdn.example.com/")) return new Response("nope", { status: 404 });
    return base(input, init);
  });
});
afterEach(() => vi.restoreAllMocks());

async function account(name: string) {
  const r = await call("/admin/accounts", { method: "POST", token: OWNER, json: { name, email: `${name.toLowerCase()}${Math.random()}@example.com`, plan: "pro" } });
  expect(r.status).toBe(201);
  const d = await call("/domains", { method: "POST", token: r.body.api_key, json: { name: "example.com" } });
  postal.domainVerified = true;
  await call(`/domains/${d.body.id}/verify`, { method: "POST", token: r.body.api_key });
  return r.body as { id: string; api_key: string };
}

async function raw(path: string, init: { method?: string; headers?: Record<string, string>; body?: BodyInit } = {}) {
  const { route } = await import("../src/index");
  const { createExecutionContext, waitOnExecutionContext } = await import("cloudflare:test");
  const ctx = createExecutionContext();
  const host = path.startsWith("/n/") ? "https://novaemail.online" : "https://api.novamail.nexaclouds.online";
  const r = await route(new Request(`${host}${path}`, { method: init.method ?? "GET", body: init.body, headers: { "user-agent": "Mozilla/5.0 (iPhone)", "cf-connecting-ip": "198.51.100.7", ...init.headers }, redirect: "manual" }), testEnv as any, ctx);
  const bytes = new Uint8Array(await r.arrayBuffer());
  await waitOnExecutionContext(ctx);
  return { status: r.status, headers: r.headers, bytes, text: new TextDecoder().decode(bytes) };
}

/** A tiny PNG header saying 1400×1400 (enough for the type check and the size reader). */
function png(w: number, h: number) {
  const b = new Uint8Array(64);
  b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]);
  new DataView(b.buffer).setUint32(16, w);
  new DataView(b.buffer).setUint32(20, h);
  return b;
}

describe("Podcast (hosting, website player, Apple/Spotify feed, private feeds, downloads)", () => {
  it("uploads in parts, publishes, serves byte ranges, counts downloads and feeds paid subscribers privately", async () => {
    const acc = await account("Pod");
    const pub = (await call("/publications", { method: "POST", token: acc.api_key, json: { name: "Café com Dados", tagline: "Dados sem mistério", language: "pt-BR" } })).body;

    // 1. Show settings: Apple category list, cover art checked for the 1400–3000 px square rule.
    const fd = new FormData();
    fd.append("file", new File([png(1400, 1400)], "capa.png", { type: "image/png" }));
    const media = await call("/media", { method: "POST", token: acc.api_key, body: fd });
    expect(media.status).toBe(201);
    expect((await call(`/publications/${pub.id}/podcast`, { method: "PUT", token: acc.api_key, json: { enabled: true, category: "Cooking" } })).status).toBe(422);
    const set = await call(`/publications/${pub.id}/podcast`, { method: "PUT", token: acc.api_key, json: { enabled: true, owner_email: "Dono@Example.com", category: "Technology", description: "Um papo por semana sobre dados.", cover_url: media.body.url, links: { spotify: "https://open.spotify.com/show/abc" } } });
    expect(set.status).toBe(200);
    expect(set.body).toMatchObject({ enabled: true, owner_email: "dono@example.com", category: "Technology", cover: { width: 1400, height: 1400 }, links: { spotify: "https://open.spotify.com/show/abc" } });
    expect(set.body.guid).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(set.body.checklist.find((x: any) => x.key === "cover").ok).toBe(true);
    expect(set.body.checklist.find((x: any) => x.key === "episode").ok).toBe(false);
    // Nothing on the website until an episode is out.
    expect((await raw(`/n/${pub.slug}/podcast`)).status).toBe(404);

    // 2. An episode can't go live without audio.
    expect((await call(`/publications/${pub.id}/episodes`, { method: "POST", token: acc.api_key, json: { title: "Pilot", status: "published" } })).status).toBe(422);
    const ep = (await call(`/publications/${pub.id}/episodes`, { method: "POST", token: acc.api_key, json: { title: "Episódio 1: o começo", summary: "Por que dados importam.", notes: "Links do episódio:\nhttps://exemplo.com/artigo\n\nObrigado por ouvir." } })).body;
    expect(ep).toMatchObject({ slug: "episodio-1-o-comeco", number: 1, status: "draft", audio: null, live: false });

    // 3. Upload in two parts (20 MB + 5 kB): wrong sizes, non-audio and missing parts are refused.
    const size = PART_BYTES + 5000;
    const part0 = new Uint8Array(PART_BYTES).fill(0x11);
    part0.set([0x49, 0x44, 0x33, 0x04]); // "ID3"
    const part1 = new Uint8Array(5000).fill(0x22);
    expect((await call(`/publications/${pub.id}/episodes/${ep.id}/audio`, { method: "POST", token: acc.api_key, json: { size: 400 * 1024 * 1024 } })).status).toBe(422);
    const up = await call(`/publications/${pub.id}/episodes/${ep.id}/audio`, { method: "POST", token: acc.api_key, json: { size, name: "ep1.mp3" } });
    expect(up.body).toMatchObject({ parts: 2, part_size: PART_BYTES });
    const put = (n: number, b: Uint8Array) => call(`/publications/${pub.id}/episodes/${ep.id}/audio/${up.body.id}/${n}`, { method: "PUT", token: acc.api_key, body: b, headers: { "content-type": "application/octet-stream" } });
    expect((await put(1, new Uint8Array(10))).status).toBe(422);
    expect((await put(1, part1)).status).toBe(200);
    expect((await call(`/publications/${pub.id}/episodes/${ep.id}/audio/${up.body.id}/complete`, { method: "POST", token: acc.api_key, json: {} })).status).toBe(409);
    expect((await put(0, new Uint8Array(PART_BYTES))).status).toBe(422);
    expect((await put(0, part0)).status).toBe(200);
    const done = await call(`/publications/${pub.id}/episodes/${ep.id}/audio/${up.body.id}/complete`, { method: "POST", token: acc.api_key, json: { duration: 1834 } });
    expect(done.body).toMatchObject({ audio: { source: "upload", name: "ep1.mp3", content_type: "audio/mpeg", size }, duration: 1834, duration_text: "30:34" });
    const pubd = await call(`/publications/${pub.id}/episodes/${ep.id}`, { method: "PATCH", token: acc.api_key, json: { status: "published" } });
    expect(pubd.body).toMatchObject({ status: "published", live: true });

    // 4. Website: menu entry, list with player, episode page with notes and PodcastEpisode data.
    const list = await raw(`/n/${pub.slug}/podcast`);
    expect(list.status).toBe(200);
    expect(list.headers.get("content-security-policy")).toContain("media-src https:");
    expect(list.text).toContain(`href="/n/${pub.slug}/podcast">Podcast</a>`);
    expect(list.text).toContain(`<audio controls preload="none" src="https://api.novamail.nexaclouds.online/g/pod/${ep.id}.mp3"`);
    expect(list.text).toContain("open.spotify.com/show/abc");
    const page = await raw(`/n/${pub.slug}/podcast/${ep.slug}`);
    expect(page.text).toContain('"@type":"PodcastEpisode"');
    expect(page.text).toContain('<a href="https://exemplo.com/artigo" rel="noopener">https://exemplo.com/artigo</a>');
    expect(page.text).toContain("Episódio 1 · 30:34");
    expect((await raw(`/n/${pub.slug}/sitemap.xml`)).text).toContain(`/podcast/${ep.slug}</loc>`);

    // 5. Public feed for Apple/Spotify.
    const rss = (await raw(`/n/${pub.slug}/podcast.xml`)).text;
    expect(rss).toContain('<itunes:category text="Technology"/>');
    expect(rss).toContain("<itunes:email>dono@example.com</itunes:email>");
    expect(rss).toContain(`<enclosure url="https://api.novamail.nexaclouds.online/g/pod/${ep.id}.mp3" length="${size}" type="audio/mpeg"/>`);
    expect(rss).toContain("<itunes:duration>1834</itunes:duration>");
    expect(rss).toContain(`<podcast:guid>${set.body.guid}</podcast:guid>`);
    expect(rss).not.toContain("itunes:block");

    // 6. Audio: Apple's 2-byte probe, a range across the two parts, suffix ranges, bad ranges, HEAD.
    const audio = `/g/pod/${ep.id}.mp3`;
    const apple = { "user-agent": "AppleCoreMedia/1.0.0.21E236 (iPhone; U; CPU OS 17_4 like Mac OS X)" };
    const probe = await raw(audio, { headers: { ...apple, range: "bytes=0-1" } });
    expect(probe.status).toBe(206);
    expect(probe.headers.get("content-range")).toBe(`bytes 0-1/${size}`);
    expect([...probe.bytes]).toEqual([0x49, 0x44]);
    const across = await raw(audio, { headers: { ...apple, range: `bytes=${PART_BYTES - 2}-${PART_BYTES + 1}` } });
    expect([...across.bytes]).toEqual([0x11, 0x11, 0x22, 0x22]);
    expect((await raw(audio, { headers: { range: "bytes=-3" } })).bytes.length).toBe(3);
    expect((await raw(audio, { headers: { range: `bytes=${size}-` } })).status).toBe(416);
    const head = await raw(audio, { method: "HEAD" });
    expect(head.headers.get("content-length")).toBe(String(size));
    expect(head.headers.get("accept-ranges")).toBe("bytes");
    expect((await raw(`/g/pod/${ep.id}.m4a`)).status).toBe(404);
    let e1 = await call(`/publications/${pub.id}/episodes/${ep.id}`, { token: acc.api_key });
    expect(e1.body.downloads).toBe(0);
    // A full download counts once per listener per day; bots never.
    const full = await raw(audio, { headers: apple });
    expect(full.status).toBe(200);
    expect(full.bytes.length).toBe(size);
    await raw(audio, { headers: { ...apple, range: "bytes=0-" } });
    await raw(audio, { headers: { ...apple, "cf-connecting-ip": "203.0.113.9" } });
    await raw(audio, { headers: { "user-agent": "Googlebot/2.1", "cf-connecting-ip": "203.0.113.10" } });
    e1 = await call(`/publications/${pub.id}/episodes/${ep.id}`, { token: acc.api_key });
    expect(e1.body.downloads).toBe(2);
    expect(e1.body.stats.apps).toEqual([{ app: "Apple Podcasts", n: 2 }]);
    expect(e1.body.email.subject).toBe("🎧 Episódio 1: o começo");
    expect(e1.body.email.html).toContain(`/n/${pub.slug}/podcast/${ep.slug}`);

    // 7. A paid episode on a link the creator already hosts.
    external["https://cdn.example.com/bonus.mp3"] = { type: "audio/mpeg", size: 123456 };
    expect((await call(`/publications/${pub.id}/episodes`, { method: "POST", token: acc.api_key, json: { title: "Bônus", audio_url: "https://cdn.example.com/missing.mp3" } })).status).toBe(422);
    const paid = (await call(`/publications/${pub.id}/episodes`, { method: "POST", token: acc.api_key, json: { title: "Bônus para assinantes", episode_type: "bonus", access: "paid", audio_url: "https://cdn.example.com/bonus.mp3", status: "published" } })).body;
    expect(paid).toMatchObject({ audio: { source: "link", size: 123456 }, number: null, live: true });
    expect((await raw(`/n/${pub.slug}/podcast.xml`)).text).not.toContain(paid.id);
    const list2 = await raw(`/n/${pub.slug}/podcast`);
    expect(list2.text).toContain("Bônus para assinantes");
    expect(list2.text).not.toContain(`/g/pod/${paid.id}`);
    expect((await raw(`/n/${pub.slug}/podcast/${paid.slug}`)).text).toContain("Este episódio é para assinantes pagos");
    expect((await raw(`/g/pod/${paid.id}.mp3`)).status).toBe(403);

    // 8. A paid subscriber: private feed on the account page, with the paid episode and a personal audio link.
    const now = Date.now();
    await testEnv.DB.prepare("INSERT INTO paid_subscriptions (id, account_id, publication_id, email, status, interval, amount_cents, currency, current_period_end, created_at, updated_at) VALUES ('sub_fan1', ?, ?, 'fan@x.com', 'active', 'month', 1000, 'brl', ?, ?, ?)").bind(acc.id, pub.id, now + 30 * 86_400_000, now, now).run();
    const { readerToken } = await import("../src/lib/monetize");
    const cookie = { cookie: `nm_reader=${await readerToken(testEnv, { p: pub.id, e: "fan@x.com", k: "session" }, 3_600_000)}` };
    const acct = await raw(`/n/${pub.slug}/account`, { headers: cookie });
    expect(acct.text).toContain("Seu feed privado do podcast");
    const feedPath = acct.text.match(/\/n\/[a-z0-9-]+\/podcast\/feed\/pf_[A-Za-z0-9_-]+\.xml/)![0];
    const token = feedPath.match(/(pf_[A-Za-z0-9_-]+)\.xml/)![1]!;
    expect(acct.text).toContain(`href="podcast://novaemail.online${feedPath}"`);
    const priv = await raw(feedPath);
    expect(priv.headers.get("cache-control")).toBe("private, no-store");
    expect(priv.text).toContain("<itunes:block>Yes</itunes:block>");
    expect(priv.text).toContain(`/g/pod/${paid.id}/${token}.mp3`);
    expect(priv.text).toContain(`/g/pod/${ep.id}.mp3`);
    const fanAudio = await raw(`/g/pod/${paid.id}/${token}.mp3`, { headers: { "user-agent": "Overcast/3.0 (+http://overcast.fm/; iOS podcast app)" } });
    expect(fanAudio.status).toBe(302);
    expect(fanAudio.headers.get("location")).toBe("https://cdn.example.com/bonus.mp3");
    expect((await call(`/publications/${pub.id}/episodes/${paid.id}`, { token: acc.api_key })).body.downloads).toBe(1);
    // Signed in on the website, the paid episode plays there too.
    expect((await raw(`/n/${pub.slug}/podcast/${paid.slug}`, { headers: cookie })).text).toContain(`/g/pod/${paid.id}/${token}.mp3`);

    // 9. "Create a new link": the old feed and audio links stop working.
    const t = acct.text.match(/name="t" value="([^"]+)"/)![1]!;
    const reset = await raw(`/g/pod-feed/reset/${pub.id}`, { method: "POST", body: new URLSearchParams({ t }), headers: { "content-type": "application/x-www-form-urlencoded" } });
    expect(reset.status).toBe(303);
    expect(reset.headers.get("location")).toBe(`https://novaemail.online/n/${pub.slug}/account?feed=new#podcast`);
    expect((await raw(feedPath)).status).toBe(404);
    expect((await raw(`/g/pod/${paid.id}/${token}.mp3`)).status).toBe(403);
    const acct2 = await raw(`/n/${pub.slug}/account?feed=new`, { headers: cookie });
    expect(acct2.text).toContain("Link novo criado");
    const feed2 = acct2.text.match(/\/n\/[a-z0-9-]+\/podcast\/feed\/pf_[A-Za-z0-9_-]+\.xml/)![0];
    expect(feed2).not.toBe(feedPath);
    // A forged form token does nothing.
    expect((await raw(`/g/pod-feed/reset/${pub.id}`, { method: "POST", body: new URLSearchParams({ t: "x.y" }), headers: { "content-type": "application/x-www-form-urlencoded" } })).headers.get("location")).toContain("/login");

    // 10. Subscription over: the private feed keeps the free episodes only.
    await testEnv.DB.prepare("UPDATE paid_subscriptions SET status = 'canceled' WHERE id = 'sub_fan1'").run();
    const after = await raw(feed2);
    expect(after.text).toContain(`/g/pod/${ep.id}.mp3`);
    expect(after.text).not.toContain(paid.id);

    // 11. Deleting an episode frees its stored audio.
    const key = (await testEnv.DB.prepare("SELECT audio_key FROM episodes WHERE id = ?").bind(ep.id).first<{ audio_key: string }>())!.audio_key;
    expect(await testEnv.MEDIA!.get(partKey(key, 1))).not.toBeNull();
    expect((await call(`/publications/${pub.id}/episodes/${ep.id}`, { method: "DELETE", token: acc.api_key })).status).toBe(200);
    expect(await testEnv.MEDIA!.get(partKey(key, 0))).toBeNull();
    expect(await testEnv.MEDIA!.get(partKey(key, 1))).toBeNull();
    expect((await raw(audio)).status).toBe(404);
  }, 180_000);

  it("cleans unfinished uploads and everything when the website is deleted", async () => {
    const acc = await account("Pod2");
    const pub = (await call("/publications", { method: "POST", token: acc.api_key, json: { name: "Dev Talk", language: "en" } })).body;
    await call(`/publications/${pub.id}/podcast`, { method: "PUT", token: acc.api_key, json: { enabled: true } });
    const ep = (await call(`/publications/${pub.id}/episodes`, { method: "POST", token: acc.api_key, json: { title: "Hello" } })).body;
    const mp3 = new Uint8Array(3000).fill(0x33);
    mp3.set([0xff, 0xfb, 0x90, 0x64]);
    const up = (await call(`/publications/${pub.id}/episodes/${ep.id}/audio`, { method: "POST", token: acc.api_key, json: { size: 3000 } })).body;
    expect((await call(`/publications/${pub.id}/episodes/${ep.id}/audio/${up.id}/0`, { method: "PUT", token: acc.api_key, body: mp3 })).status).toBe(200);
    const k = partKey(`pod/${ep.id}/${up.id}`, 0);
    expect(await testEnv.MEDIA!.get(k)).not.toBeNull();
    // Abandoned for a day: the cron removes it.
    await testEnv.DB.prepare("UPDATE episode_uploads SET created_at = ? WHERE id = ?").bind(Date.now() - 25 * 3_600_000, up.id).run();
    const { processPodcasts } = await import("../src/lib/podcast");
    expect(await processPodcasts(testEnv)).toBeGreaterThanOrEqual(1);
    expect(await testEnv.MEDIA!.get(k)).toBeNull();
    expect(await testEnv.DB.prepare("SELECT 1 FROM episode_uploads WHERE id = ?").bind(up.id).first()).toBeNull();

    // A finished one, then the website is deleted: audio and rows go away.
    const up2 = (await call(`/publications/${pub.id}/episodes/${ep.id}/audio`, { method: "POST", token: acc.api_key, json: { size: 3000 } })).body;
    await call(`/publications/${pub.id}/episodes/${ep.id}/audio/${up2.id}/0`, { method: "PUT", token: acc.api_key, body: mp3 });
    const fin = await call(`/publications/${pub.id}/episodes/${ep.id}/audio/${up2.id}/complete`, { method: "POST", token: acc.api_key, json: {} });
    expect(fin.body.audio).toMatchObject({ content_type: "audio/mpeg", size: 3000 });
    const k2 = partKey(`pod/${ep.id}/${up2.id}`, 0);
    expect((await call(`/publications/${pub.id}`, { method: "DELETE", token: acc.api_key })).status).toBe(200);
    expect(await testEnv.MEDIA!.get(k2)).toBeNull();
    expect(await testEnv.DB.prepare("SELECT 1 FROM episodes WHERE publication_id = ?").bind(pub.id).first()).toBeNull();
    expect(await testEnv.DB.prepare("SELECT 1 FROM podcasts WHERE publication_id = ?").bind(pub.id).first()).toBeNull();
  }, 120_000);
});
