// Phase 6a dashboard/API: the podcast of a newsletter website, its episodes and audio uploads.
// Audio is uploaded in parts (POST start → PUT each part → POST complete) so files up to 300 MB fit the
// Worker's request limit; or an episode points to an audio link the creator already hosts elsewhere.
import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv, Env } from "../env";
import { prefixedId, uuidv7 } from "../lib/crypto";
import { errors } from "../lib/http";
import { planOf } from "../lib/plans";
import { slugify } from "../lib/webpost";
import { layout } from "../lib/system-mail";
import { CATEGORY_LIST, coverSize, dropAudio, episodeStats, episodeUrl, feedUrl, fmtDuration, MAX_AUDIO_BYTES, PART_BYTES, partKey, podcastFor, podcastGuid, readiness, showInfo, sniffAudio, type EpisodeRow, type PodcastRow } from "../lib/podcast";
import { body } from "./monetize";
import { ownPub, siteUrl, type PublicationRow } from "./publications";
import { storageUsed } from "./templates";

export const podcastPublications = new Hono<AppEnv>();

const httpsUrl = z.string().trim().max(2000).regex(/^https:\/\/[^\s]+$/, "Use a full https:// link.");
const podcastInput = z.object({
  enabled: z.boolean().optional(),
  title: z.string().trim().max(200).nullable().optional(),
  author: z.string().trim().max(200).nullable().optional(),
  owner_email: z.string().trim().toLowerCase().max(200).regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Use a valid e-mail.").nullable().optional(),
  description: z.string().trim().max(4000).nullable().optional(),
  cover_url: httpsUrl.nullable().optional(),
  category: z.enum(CATEGORY_LIST as [string, ...string[]]).optional(),
  explicit: z.boolean().optional(),
  show_type: z.enum(["episodic", "serial"]).optional(),
  copyright: z.string().trim().max(200).nullable().optional(),
  links: z.object({ apple: httpsUrl.nullable().optional(), spotify: httpsUrl.nullable().optional(), youtube: httpsUrl.nullable().optional(), amazon: httpsUrl.nullable().optional() }).optional(),
});

const episodeFields = {
  title: z.string().trim().min(1).max(200),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]{1,80}$/, "Use lowercase letters, numbers and dashes.").optional(),
  summary: z.string().trim().max(400).nullable().optional(),
  notes: z.string().trim().max(20_000).nullable().optional(),
  cover_url: httpsUrl.nullable().optional(),
  audio_url: httpsUrl.nullable().optional(),
  duration: z.number().int().min(1).max(86_400).nullable().optional(),
  season: z.number().int().min(1).max(999).nullable().optional(),
  number: z.number().int().min(1).max(99_999).nullable().optional(),
  episode_type: z.enum(["full", "trailer", "bonus"]).optional(),
  explicit: z.boolean().optional(),
  access: z.enum(["free", "paid"]).optional(),
  status: z.enum(["draft", "published"]).optional(),
  published_at: z.string().datetime({ offset: true }).nullable().optional(),
};
const episodeCreate = z.object(episodeFields);
const episodePatch = z.object(episodeFields).partial();

function podcastPublic(env: Env, pub: PublicationRow, pod: PodcastRow | null, episodes: number, downloads: number) {
  const show = pod ? showInfo(pub, pod) : { title: pub.name, author: pub.name, description: pub.description || pub.tagline || pub.name, cover: pub.logo_url || pub.cover_url };
  return {
    object: "podcast",
    publication_id: pub.id,
    enabled: !!pod?.enabled,
    title: pod?.title ?? null,
    author: pod?.author ?? null,
    owner_email: pod?.owner_email ?? null,
    description: pod?.description ?? null,
    cover_url: pod?.cover_url ?? null,
    cover: pod?.cover_width ? { width: pod.cover_width, height: pod.cover_height } : null,
    category: pod?.category ?? "Society & Culture",
    explicit: !!pod?.explicit,
    show_type: pod?.show_type ?? "episodic",
    copyright: pod?.copyright ?? null,
    links: pod ? JSON.parse(pod.links || "{}") : {},
    shown_as: show,
    page_url: `${siteUrl(env, pub)}/podcast`,
    feed_url: feedUrl(env, pub),
    guid: pod?.guid ?? null,
    episodes,
    downloads,
    checklist: readiness(pub, pod, episodes),
    categories: CATEGORY_LIST,
  };
}

function episodePublic(env: Env, pub: PublicationRow, e: EpisodeRow) {
  const live = e.status === "published" && (e.published_at ?? Infinity) <= Date.now() && !!(e.audio_key || e.audio_url);
  return {
    object: "episode",
    id: e.id,
    publication_id: e.publication_id,
    slug: e.slug,
    title: e.title,
    summary: e.summary,
    notes: e.notes,
    cover_url: e.cover_url,
    audio: e.audio_key ? { source: "upload", name: e.audio_name, content_type: e.audio_type, size: e.audio_size } : e.audio_url ? { source: "link", url: e.audio_url, content_type: e.audio_type, size: e.audio_size } : null,
    duration: e.duration,
    duration_text: fmtDuration(e.duration),
    season: e.season,
    number: e.number,
    episode_type: e.episode_type,
    explicit: !!e.explicit,
    access: e.access,
    status: e.status,
    live,
    published_at: e.published_at ? new Date(e.published_at).toISOString() : null,
    downloads: e.downloads,
    url: episodeUrl(env, pub, e),
    created_at: new Date(e.created_at).toISOString(),
    updated_at: new Date(e.updated_at).toISOString(),
  };
}

async function ownEpisode(env: Env, pubId: string, id: string) {
  const e = await env.DB.prepare("SELECT * FROM episodes WHERE id = ? AND publication_id = ?").bind(id, pubId).first<EpisodeRow>();
  if (!e) throw errors.notFound("Episode");
  return e;
}

async function uniqueEpisodeSlug(env: Env, pubId: string, base: string, skip = "") {
  const s = slugify(base, "episode").slice(0, 70);
  for (let i = 0; i < 50; i++) {
    const cand = i === 0 ? s : `${s}-${i + 1}`;
    if (!(await env.DB.prepare("SELECT 1 FROM episodes WHERE publication_id = ? AND slug = ? AND id != ?").bind(pubId, cand, skip).first())) return cand;
  }
  return `${s.slice(0, 60)}-${Date.now().toString(36)}`;
}

/** Content type and size of an external audio link (HEAD, then a 1-byte ranged GET for servers that refuse HEAD). */
async function probeAudioLink(url: string) {
  const look = async (method: string, headers: Record<string, string> = {}) => {
    const r = await fetch(url, { method, headers: { "user-agent": "NovaMail-Podcast/1.0", ...headers }, redirect: "follow", signal: AbortSignal.timeout(8000) });
    const total = Number(r.headers.get("content-range")?.split("/")[1] ?? r.headers.get("content-length") ?? 0);
    const type = (r.headers.get("content-type") ?? "").split(";")[0]!.trim().toLowerCase();
    await r.body?.cancel().catch(() => null);
    return { ok: r.ok || r.status === 206, type, size: Number.isFinite(total) ? total : 0 };
  };
  try {
    let r = await look("HEAD");
    if (!r.ok || !r.size) r = await look("GET", { range: "bytes=0-0" });
    if (!r.ok) return { ok: false as const, error: "The audio link didn't open (check that it's public and points to the file itself)." };
    const type = /mp4|m4a|aac/.test(r.type) || /\.m4a(\?|$)/i.test(url) ? "audio/mp4" : /mpeg|mp3/.test(r.type) || /\.mp3(\?|$)/i.test(url) ? "audio/mpeg" : null;
    if (!type) return { ok: false as const, error: "The link must point to an MP3 or M4A audio file." };
    return { ok: true as const, type, size: r.size };
  } catch {
    return { ok: false as const, error: "The audio link didn't answer in time." };
  }
}

/** The e-mail announcing an episode (the dashboard opens it in the campaign editor). */
function episodeEmail(env: Env, pub: PublicationRow, pod: PodcastRow | null, e: EpisodeRow) {
  const pt = pub.language === "pt-BR", es = pub.language === "es";
  const listen = pt ? "Ouvir o episódio" : es ? "Escuchar el episodio" : "Listen to the episode";
  const label = pt ? "Novo episódio" : es ? "Nuevo episodio" : "New episode";
  const url = episodeUrl(env, pub, e);
  const cover = e.cover_url || (pod ? showInfo(pub, pod).cover : pub.logo_url);
  const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);
  const meta = [e.number ? `#${e.number}` : "", fmtDuration(e.duration)].filter(Boolean).join(" · ");
  const html = layout({
    preheader: e.summary || e.title,
    title: e.title,
    body: `${cover ? `<p style="margin:0 0 16px"><a href="${esc(url)}"><img src="${esc(cover)}" alt="" width="160" style="width:160px;height:160px;border-radius:16px;object-fit:cover"></a></p>` : ""}<p style="margin:0 0 6px;font-size:13px;text-transform:uppercase;letter-spacing:.06em;color:#71717a">🎧 ${esc(label)}${meta ? ` · ${esc(meta)}` : ""}</p>${e.summary ? `<p style="margin:0 0 12px">${esc(e.summary)}</p>` : ""}<p style="margin:18px 0 0"><a href="${esc(url)}" style="display:inline-block;background:${esc(pub.accent)};color:#ffffff;text-decoration:none;border-radius:10px;padding:12px 20px;font-weight:600">▶ ${esc(listen)}</a></p>`,
    footer: "",
  });
  return { subject: `🎧 ${e.title}`, html, text: `${label}: ${e.title}\n\n${e.summary ? `${e.summary}\n\n` : ""}${listen}: ${url}` };
}

// ---------------------------------------------------------------- podcast settings

podcastPublications.get("/:id/podcast", async (c) => {
  const pub = await ownPub(c.env, c.req.param("id"), c.get("principal").accountId);
  const pod = await podcastFor(c.env, pub.id);
  const n = await c.env.DB.prepare("SELECT COUNT(CASE WHEN status = 'published' AND published_at <= ?2 AND (audio_key IS NOT NULL OR audio_url IS NOT NULL) THEN 1 END) AS live, COALESCE(SUM(downloads),0) AS downloads FROM episodes WHERE publication_id = ?1").bind(pub.id, Date.now()).first<{ live: number; downloads: number }>();
  const store = await storageUsed(c.env, pub.account_id);
  return c.json({ ...podcastPublic(c.env, pub, pod, n?.live ?? 0, n?.downloads ?? 0), storage: { used: store.used, limit: store.limit }, part_size: PART_BYTES, max_audio_bytes: MAX_AUDIO_BYTES });
});

podcastPublications.put("/:id/podcast", async (c) => {
  const p = c.get("principal");
  const pub = await ownPub(c.env, c.req.param("id"), p.accountId);
  const b = await body(c.req.raw, podcastInput);
  const cur = await podcastFor(c.env, pub.id);
  const now = Date.now();
  const next = {
    enabled: b.enabled ?? !!cur?.enabled,
    title: b.title !== undefined ? b.title || null : cur?.title ?? null,
    author: b.author !== undefined ? b.author || null : cur?.author ?? null,
    owner_email: b.owner_email !== undefined ? b.owner_email || null : cur?.owner_email ?? null,
    description: b.description !== undefined ? b.description || null : cur?.description ?? null,
    cover_url: b.cover_url !== undefined ? b.cover_url || null : cur?.cover_url ?? null,
    category: b.category ?? cur?.category ?? "Society & Culture",
    explicit: b.explicit ?? !!cur?.explicit,
    show_type: b.show_type ?? cur?.show_type ?? "episodic",
    copyright: b.copyright !== undefined ? b.copyright || null : cur?.copyright ?? null,
    links: b.links ? JSON.stringify(Object.fromEntries(Object.entries({ ...JSON.parse(cur?.links || "{}"), ...b.links }).filter(([, v]) => v))) : cur?.links ?? "{}",
  };
  if (next.enabled && !planOf((await c.env.DB.prepare("SELECT plan FROM accounts WHERE id = ?").bind(p.accountId).first<{ plan: string }>())?.plan ?? "free").canSend) throw errors.validation("Podcasts need a paid plan (the website is public only on paid plans).");
  let size = cur && cur.cover_url === next.cover_url ? { width: cur.cover_width, height: cur.cover_height } : null;
  if (!size && next.cover_url) {
    const s = await coverSize(c.env, next.cover_url);
    size = s ? { width: s.width, height: s.height } : { width: null, height: null };
  }
  // The GUID is fixed the first time (from the feed address) and never changes, even if the domain does.
  const guid = cur?.guid ?? (await podcastGuid(feedUrl(c.env, pub)));
  await c.env.DB.prepare(
    `INSERT INTO podcasts (publication_id, account_id, enabled, title, author, owner_email, description, cover_url, cover_width, cover_height, category, explicit, show_type, copyright, guid, links, created_at, updated_at) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16,?17,?17)
     ON CONFLICT(publication_id) DO UPDATE SET enabled = ?3, title = ?4, author = ?5, owner_email = ?6, description = ?7, cover_url = ?8, cover_width = ?9, cover_height = ?10, category = ?11, explicit = ?12, show_type = ?13, copyright = ?14, links = ?16, updated_at = ?17`,
  )
    .bind(pub.id, p.accountId, next.enabled ? 1 : 0, next.title, next.author, next.owner_email, next.description, next.cover_url, size?.width ?? null, size?.height ?? null, next.category, next.explicit ? 1 : 0, next.show_type, next.copyright, guid, next.links, now)
    .run();
  const pod = await podcastFor(c.env, pub.id);
  const n = await c.env.DB.prepare("SELECT COUNT(*) AS live, COALESCE(SUM(downloads),0) AS downloads FROM episodes WHERE publication_id = ? AND status = 'published' AND published_at <= ? AND (audio_key IS NOT NULL OR audio_url IS NOT NULL)").bind(pub.id, now).first<{ live: number; downloads: number }>();
  return c.json(podcastPublic(c.env, pub, pod, n?.live ?? 0, n?.downloads ?? 0));
});

// ---------------------------------------------------------------- episodes

podcastPublications.get("/:id/episodes", async (c) => {
  const pub = await ownPub(c.env, c.req.param("id"), c.get("principal").accountId);
  const rows = await c.env.DB.prepare("SELECT * FROM episodes WHERE publication_id = ? ORDER BY COALESCE(published_at, created_at) DESC LIMIT 500").bind(pub.id).all<EpisodeRow>();
  return c.json({ object: "list", data: rows.results.map((e) => episodePublic(c.env, pub, e)) });
});

async function applyAudioLink(env: Env, url: string | null | undefined, cur: EpisodeRow | null) {
  if (url === undefined) return {};
  if (url === null) return cur?.audio_url ? { audio_url: null, audio_type: cur.audio_key ? cur.audio_type : null, audio_size: cur.audio_key ? cur.audio_size : null } : {};
  if (cur?.audio_url === url) return {};
  const probe = await probeAudioLink(url);
  if (!probe.ok) throw errors.validation(probe.error);
  return { audio_url: url, audio_type: probe.type, audio_size: probe.size || null, audio_key: null, audio_parts: null, audio_name: null };
}

function checkPublishable(e: Pick<EpisodeRow, "status" | "audio_key" | "audio_url">) {
  if (e.status === "published" && !e.audio_key && !e.audio_url) throw errors.validation("Add the audio (upload a file or paste a link) before publishing.");
}

podcastPublications.post("/:id/episodes", async (c) => {
  const p = c.get("principal");
  const pub = await ownPub(c.env, c.req.param("id"), p.accountId);
  const b = await body(c.req.raw, episodeCreate);
  const now = Date.now();
  const audio = await applyAudioLink(c.env, b.audio_url, null);
  const status = b.status ?? "draft";
  checkPublishable({ status, audio_key: null, audio_url: (audio as { audio_url?: string }).audio_url ?? null });
  const id = prefixedId("ep");
  const slug = await uniqueEpisodeSlug(c.env, pub.id, b.slug || b.title);
  const publishedAt = status === "published" ? (b.published_at ? Date.parse(b.published_at) : now) : b.published_at ? Date.parse(b.published_at) : null;
  const next = await c.env.DB.prepare("SELECT COALESCE(MAX(number), 0) + 1 AS n FROM episodes WHERE publication_id = ? AND episode_type = 'full'").bind(pub.id).first<{ n: number }>();
  const a = audio as Partial<EpisodeRow>;
  await c.env.DB.prepare(
    "INSERT INTO episodes (id, account_id, publication_id, guid, slug, title, summary, notes, cover_url, audio_url, audio_type, audio_size, duration, season, number, episode_type, explicit, access, status, published_at, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
  )
    .bind(id, p.accountId, pub.id, uuidv7(now), slug, b.title, b.summary ?? null, b.notes ?? null, b.cover_url ?? null, a.audio_url ?? null, a.audio_type ?? null, a.audio_size ?? null, b.duration ?? null, b.season ?? null, b.number !== undefined ? b.number : (b.episode_type ?? "full") === "full" ? next?.n ?? 1 : null, b.episode_type ?? "full", b.explicit ? 1 : 0, b.access ?? "free", status, publishedAt, now, now)
    .run();
  return c.json(episodePublic(c.env, pub, await ownEpisode(c.env, pub.id, id)), 201);
});

podcastPublications.get("/:id/episodes/:ep", async (c) => {
  const pub = await ownPub(c.env, c.req.param("id"), c.get("principal").accountId);
  const e = await ownEpisode(c.env, pub.id, c.req.param("ep"));
  const pod = await podcastFor(c.env, pub.id);
  return c.json({ ...episodePublic(c.env, pub, e), stats: await episodeStats(c.env, e.id), email: episodeEmail(c.env, pub, pod, e) });
});

podcastPublications.patch("/:id/episodes/:ep", async (c) => {
  const pub = await ownPub(c.env, c.req.param("id"), c.get("principal").accountId);
  const cur = await ownEpisode(c.env, pub.id, c.req.param("ep"));
  const b = await body(c.req.raw, episodePatch);
  const audio = await applyAudioLink(c.env, b.audio_url, cur);
  const next: EpisodeRow = { ...cur, ...(audio as Partial<EpisodeRow>) };
  for (const k of ["title", "summary", "notes", "cover_url", "duration", "season", "number", "episode_type", "access", "status"] as const) if (b[k] !== undefined) (next as unknown as Record<string, unknown>)[k] = b[k];
  if (b.explicit !== undefined) next.explicit = b.explicit ? 1 : 0;
  if (b.slug && b.slug !== cur.slug) next.slug = await uniqueEpisodeSlug(c.env, pub.id, b.slug, cur.id);
  if (b.published_at !== undefined) next.published_at = b.published_at ? Date.parse(b.published_at) : null;
  if (next.status === "published" && !next.published_at) next.published_at = Date.now();
  checkPublishable(next);
  // Switching from an uploaded file to a link frees the stored parts.
  if (cur.audio_key && next.audio_url && !next.audio_key) await dropAudio(c.env, cur.audio_key, cur.audio_parts);
  await c.env.DB.prepare(
    "UPDATE episodes SET slug = ?, title = ?, summary = ?, notes = ?, cover_url = ?, audio_key = ?, audio_parts = ?, audio_url = ?, audio_type = ?, audio_size = ?, audio_name = ?, duration = ?, season = ?, number = ?, episode_type = ?, explicit = ?, access = ?, status = ?, published_at = ?, updated_at = ? WHERE id = ?",
  )
    .bind(next.slug, next.title, next.summary, next.notes, next.cover_url, next.audio_key, next.audio_parts, next.audio_url, next.audio_type, next.audio_size, next.audio_name, next.duration, next.season, next.number, next.episode_type, next.explicit, next.access, next.status, next.published_at, Date.now(), cur.id)
    .run();
  return c.json(episodePublic(c.env, pub, await ownEpisode(c.env, pub.id, cur.id)));
});

podcastPublications.delete("/:id/episodes/:ep", async (c) => {
  const pub = await ownPub(c.env, c.req.param("id"), c.get("principal").accountId);
  const e = await ownEpisode(c.env, pub.id, c.req.param("ep"));
  const ups = await c.env.DB.prepare("SELECT id, parts FROM episode_uploads WHERE episode_id = ?").bind(e.id).all<{ id: string; parts: number }>();
  await dropAudio(c.env, e.audio_key, e.audio_parts);
  for (const u of ups.results) await dropAudio(c.env, `pod/${e.id}/${u.id}`, u.parts);
  await c.env.DB.batch([
    c.env.DB.prepare("DELETE FROM episode_upload_parts WHERE upload_id IN (SELECT id FROM episode_uploads WHERE episode_id = ?)").bind(e.id),
    c.env.DB.prepare("DELETE FROM episode_uploads WHERE episode_id = ?").bind(e.id),
    c.env.DB.prepare("DELETE FROM episode_downloads WHERE episode_id = ?").bind(e.id),
    c.env.DB.prepare("DELETE FROM episodes WHERE id = ?").bind(e.id),
  ]);
  return c.json({ object: "episode", id: e.id, deleted: true });
});

// ---------------------------------------------------------------- audio upload in parts

const startInput = z.object({ size: z.number().int().min(1).max(MAX_AUDIO_BYTES), name: z.string().trim().max(200).optional(), type: z.string().max(100).optional() });

podcastPublications.post("/:id/episodes/:ep/audio", async (c) => {
  const p = c.get("principal");
  const pub = await ownPub(c.env, c.req.param("id"), p.accountId);
  const e = await ownEpisode(c.env, pub.id, c.req.param("ep"));
  if (!c.env.MEDIA) throw errors.validation("File uploads are not enabled on this server. Paste an audio link instead.");
  const b = await body(c.req.raw, startInput);
  const store = await storageUsed(c.env, p.accountId, { episode: e.id });
  if (store.used + b.size > store.limit) throw errors.quota(`Storage limit reached (${Math.round(store.limit / 1e6)} MB on the ${planOf(store.plan).label} plan). Delete old files, paste an audio link instead, or upgrade.`);
  // Only one upload at a time per episode: a new one replaces an unfinished one.
  const old = await c.env.DB.prepare("SELECT id, parts FROM episode_uploads WHERE episode_id = ?").bind(e.id).all<{ id: string; parts: number }>();
  for (const u of old.results) await dropAudio(c.env, `pod/${e.id}/${u.id}`, u.parts);
  const id = prefixedId("up");
  const parts = Math.ceil(b.size / PART_BYTES);
  await c.env.DB.batch([
    c.env.DB.prepare("DELETE FROM episode_upload_parts WHERE upload_id IN (SELECT id FROM episode_uploads WHERE episode_id = ?)").bind(e.id),
    c.env.DB.prepare("DELETE FROM episode_uploads WHERE episode_id = ?").bind(e.id),
    c.env.DB.prepare("INSERT INTO episode_uploads (id, episode_id, account_id, name, type, size, parts, created_at) VALUES (?,?,?,?,?,?,?,?)").bind(id, e.id, p.accountId, (b.name ?? "").replace(/[\\/\r\n]/g, "_").slice(0, 200) || null, b.type ?? "", b.size, parts, Date.now()),
  ]);
  return c.json({ object: "audio_upload", id, episode_id: e.id, part_size: PART_BYTES, parts }, 201);
});

podcastPublications.put("/:id/episodes/:ep/audio/:up/:n{[0-9]+}", async (c) => {
  const pub = await ownPub(c.env, c.req.param("id"), c.get("principal").accountId);
  const e = await ownEpisode(c.env, pub.id, c.req.param("ep"));
  const up = await c.env.DB.prepare("SELECT * FROM episode_uploads WHERE id = ? AND episode_id = ?").bind(c.req.param("up"), e.id).first<{ id: string; size: number; parts: number }>();
  if (!up) throw errors.notFound("Upload");
  const n = Number(c.req.param("n"));
  if (n >= up.parts) throw errors.validation(`This upload has ${up.parts} parts (0 to ${up.parts - 1}).`);
  const expected = n === up.parts - 1 ? up.size - n * PART_BYTES : PART_BYTES;
  const bytes = new Uint8Array(await c.req.arrayBuffer());
  if (bytes.length !== expected) throw errors.validation(`Part ${n} must have ${expected} bytes (got ${bytes.length}).`);
  if (n === 0 && !sniffAudio(bytes)) throw errors.validation("This isn't an MP3 or M4A audio file.");
  await c.env.MEDIA!.put(partKey(`pod/${e.id}/${up.id}`, n), bytes);
  await c.env.DB.prepare("INSERT OR REPLACE INTO episode_upload_parts (upload_id, n, size) VALUES (?,?,?)").bind(up.id, n, bytes.length).run();
  return c.json({ object: "audio_upload_part", upload_id: up.id, n, size: bytes.length });
});

podcastPublications.post("/:id/episodes/:ep/audio/:up/complete", async (c) => {
  const pub = await ownPub(c.env, c.req.param("id"), c.get("principal").accountId);
  const e = await ownEpisode(c.env, pub.id, c.req.param("ep"));
  const up = await c.env.DB.prepare("SELECT * FROM episode_uploads WHERE id = ? AND episode_id = ?").bind(c.req.param("up"), e.id).first<{ id: string; name: string | null; size: number; parts: number }>();
  if (!up) throw errors.notFound("Upload");
  const b = await body(c.req.raw, z.object({ duration: z.number().int().min(1).max(86_400).nullable().optional() }));
  const got = await c.env.DB.prepare("SELECT COUNT(*) AS n, COALESCE(SUM(size),0) AS bytes FROM episode_upload_parts WHERE upload_id = ?").bind(up.id).first<{ n: number; bytes: number }>();
  if (got?.n !== up.parts || got.bytes !== up.size) throw errors.conflict(`Upload incomplete: ${got?.n ?? 0} of ${up.parts} parts received.`);
  const key = `pod/${e.id}/${up.id}`;
  const first = await c.env.MEDIA!.get(partKey(key, 0), "arrayBuffer");
  const type = first ? sniffAudio(new Uint8Array(first.slice(0, 64))) : null;
  if (!type) throw errors.validation("This isn't an MP3 or M4A audio file.");
  // Swap first, then free the old file: a listener mid-download of the old one may get cut, never a broken new one.
  await c.env.DB.batch([
    c.env.DB.prepare("UPDATE episodes SET audio_key = ?, audio_parts = ?, audio_url = NULL, audio_type = ?, audio_size = ?, audio_name = ?, duration = COALESCE(?, duration), updated_at = ? WHERE id = ?").bind(key, up.parts, type, up.size, up.name, b.duration ?? null, Date.now(), e.id),
    c.env.DB.prepare("DELETE FROM episode_upload_parts WHERE upload_id = ?").bind(up.id),
    c.env.DB.prepare("DELETE FROM episode_uploads WHERE id = ?").bind(up.id),
  ]);
  if (e.audio_key && e.audio_key !== key) await dropAudio(c.env, e.audio_key, e.audio_parts);
  return c.json(episodePublic(c.env, pub, await ownEpisode(c.env, pub.id, e.id)));
});

podcastPublications.delete("/:id/episodes/:ep/audio", async (c) => {
  const pub = await ownPub(c.env, c.req.param("id"), c.get("principal").accountId);
  const e = await ownEpisode(c.env, pub.id, c.req.param("ep"));
  if (e.status === "published") throw errors.conflict("Unpublish the episode (or replace the audio) before removing its audio.");
  await dropAudio(c.env, e.audio_key, e.audio_parts);
  await c.env.DB.prepare("UPDATE episodes SET audio_key = NULL, audio_parts = NULL, audio_url = NULL, audio_type = NULL, audio_size = NULL, audio_name = NULL, updated_at = ? WHERE id = ?").bind(Date.now(), e.id).run();
  return c.json(episodePublic(c.env, pub, await ownEpisode(c.env, pub.id, e.id)));
});

/** Deletes every episode, upload and feed of a newsletter website (used when the website is deleted). */
export async function deletePodcast(env: Env, pubId: string) {
  const eps = await env.DB.prepare("SELECT id, audio_key, audio_parts FROM episodes WHERE publication_id = ?").bind(pubId).all<Pick<EpisodeRow, "id" | "audio_key" | "audio_parts">>();
  for (const e of eps.results) {
    await dropAudio(env, e.audio_key, e.audio_parts);
    const ups = await env.DB.prepare("SELECT id, parts FROM episode_uploads WHERE episode_id = ?").bind(e.id).all<{ id: string; parts: number }>();
    for (const u of ups.results) await dropAudio(env, `pod/${e.id}/${u.id}`, u.parts);
  }
  return [
    env.DB.prepare("DELETE FROM episode_upload_parts WHERE upload_id IN (SELECT u.id FROM episode_uploads u JOIN episodes e ON e.id = u.episode_id WHERE e.publication_id = ?)").bind(pubId),
    env.DB.prepare("DELETE FROM episode_uploads WHERE episode_id IN (SELECT id FROM episodes WHERE publication_id = ?)").bind(pubId),
    env.DB.prepare("DELETE FROM episode_downloads WHERE episode_id IN (SELECT id FROM episodes WHERE publication_id = ?)").bind(pubId),
    env.DB.prepare("DELETE FROM episodes WHERE publication_id = ?").bind(pubId),
    env.DB.prepare("DELETE FROM podcast_feeds WHERE publication_id = ?").bind(pubId),
    env.DB.prepare("DELETE FROM podcasts WHERE publication_id = ?").bind(pubId),
  ];
}
