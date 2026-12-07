// Phase 6a: podcast hosting for newsletter websites (beehiiv parity).
// Audio lives in the MEDIA store in parts of up to 20 MB (the store's per-value limit is 25 MB) and is served
// by the Worker with byte ranges, so every podcast app can seek. Episodes may instead point to an audio link
// the creator already has; the Worker then counts the download and redirects (like a measurement prefix).
import type { Env } from "../env";
import { randomToken, sha256Hex } from "./crypto";
import { siteUrl, type PublicationRow } from "../routes/publications";

export interface PodcastRow {
  publication_id: string;
  account_id: string;
  enabled: number;
  title: string | null;
  author: string | null;
  owner_email: string | null;
  description: string | null;
  cover_url: string | null;
  cover_width: number | null;
  cover_height: number | null;
  category: string;
  explicit: number;
  show_type: "episodic" | "serial";
  copyright: string | null;
  guid: string;
  links: string;
  created_at: number;
  updated_at: number;
}

export interface EpisodeRow {
  id: string;
  account_id: string;
  publication_id: string;
  guid: string;
  slug: string;
  title: string;
  summary: string | null;
  notes: string | null;
  cover_url: string | null;
  audio_key: string | null;
  audio_parts: number | null;
  audio_url: string | null;
  audio_type: string | null;
  audio_size: number | null;
  audio_name: string | null;
  duration: number | null;
  season: number | null;
  number: number | null;
  episode_type: "full" | "trailer" | "bonus";
  explicit: number;
  access: "free" | "paid";
  status: "draft" | "published";
  published_at: number | null;
  downloads: number;
  created_at: number;
  updated_at: number;
}

/** Part size of uploaded audio (MEDIA values are limited to 25 MB). */
export const PART_BYTES = 20 * 1024 * 1024;
export const MAX_AUDIO_BYTES = 300 * 1024 * 1024;
export const UPLOAD_TTL_MS = 24 * 3_600_000;

/** Apple Podcasts categories (also used by Spotify, YouTube Music and Amazon). "Top" or "Top > Sub". */
export const CATEGORIES: Record<string, string[]> = {
  Arts: ["Books", "Design", "Fashion & Beauty", "Food", "Performing Arts", "Visual Arts"],
  Business: ["Careers", "Entrepreneurship", "Investing", "Management", "Marketing", "Non-Profit"],
  Comedy: ["Comedy Interviews", "Improv", "Stand-Up"],
  Education: ["Courses", "How To", "Language Learning", "Self-Improvement"],
  Fiction: ["Comedy Fiction", "Drama", "Science Fiction"],
  Government: [],
  History: [],
  "Health & Fitness": ["Alternative Health", "Fitness", "Medicine", "Mental Health", "Nutrition", "Sexuality"],
  "Kids & Family": ["Education for Kids", "Parenting", "Pets & Animals", "Stories for Kids"],
  Leisure: ["Animation & Manga", "Automotive", "Aviation", "Crafts", "Games", "Hobbies", "Home & Garden", "Video Games"],
  Music: ["Music Commentary", "Music History", "Music Interviews"],
  News: ["Business News", "Daily News", "Entertainment News", "News Commentary", "Politics", "Sports News", "Tech News"],
  "Religion & Spirituality": ["Buddhism", "Christianity", "Hinduism", "Islam", "Judaism", "Religion", "Spirituality"],
  Science: ["Astronomy", "Chemistry", "Earth Sciences", "Life Sciences", "Mathematics", "Natural Sciences", "Nature", "Physics", "Social Sciences"],
  "Society & Culture": ["Documentary", "Personal Journals", "Philosophy", "Places & Travel", "Relationships"],
  Sports: ["Baseball", "Basketball", "Cricket", "Fantasy Sports", "Football", "Golf", "Hockey", "Rugby", "Running", "Soccer", "Swimming", "Tennis", "Volleyball", "Wilderness", "Wrestling"],
  Technology: [],
  "True Crime": [],
  "TV & Film": ["After Shows", "Film History", "Film Interviews", "Film Reviews", "TV Reviews"],
};
export const CATEGORY_LIST = Object.entries(CATEGORIES).flatMap(([top, subs]) => [top, ...subs.map((s) => `${top} > ${s}`)]);

export const podcastFor = (env: Env, pubId: string) => env.DB.prepare("SELECT * FROM podcasts WHERE publication_id = ?").bind(pubId).first<PodcastRow>();

/** Published episodes visible now (newest first). */
export async function liveEpisodes(env: Env, pubId: string, opts: { limit?: number; offset?: number; freeOnly?: boolean } = {}) {
  const r = await env.DB.prepare(`SELECT * FROM episodes WHERE publication_id = ? AND status = 'published' AND published_at <= ? AND (audio_key IS NOT NULL OR audio_url IS NOT NULL) ${opts.freeOnly ? "AND access = 'free'" : ""} ORDER BY published_at DESC LIMIT ? OFFSET ?`)
    .bind(pubId, Date.now(), opts.limit ?? 300, opts.offset ?? 0)
    .all<EpisodeRow>();
  return r.results;
}

/** Podcast shown on the website: switched on, with at least one episode out. */
export async function livePodcast(env: Env, pubId: string) {
  const pod = await podcastFor(env, pubId);
  if (!pod?.enabled) return null;
  const one = await env.DB.prepare("SELECT 1 AS x FROM episodes WHERE publication_id = ? AND status = 'published' AND published_at <= ? AND (audio_key IS NOT NULL OR audio_url IS NOT NULL) LIMIT 1").bind(pubId, Date.now()).first();
  return one ? pod : null;
}

// ---------------------------------------------------------------- audio files

/** Recognises the audio formats podcast apps accept: MP3 and AAC in an MP4 container (.m4a). */
export function sniffAudio(b: Uint8Array): "audio/mpeg" | "audio/mp4" | null {
  const s = (o: number, str: string) => [...str].every((ch, i) => b[o + i] === ch.charCodeAt(0));
  if (s(0, "ID3") || (b[0] === 0xff && (b[1]! & 0xe0) === 0xe0)) return "audio/mpeg";
  if (s(4, "ftyp")) return "audio/mp4";
  return null;
}
export const audioExt = (type: string | null, url?: string | null) => (type === "audio/mp4" || /\.m4a(\?|$)/i.test(url ?? "") ? "m4a" : "mp3");
export const partKey = (key: string, n: number) => `${key}/${n}`;

/** Deletes an uploaded file's parts (best effort). */
export async function dropAudio(env: Env, key: string | null, parts: number | null) {
  if (!key || !env.MEDIA) return;
  await Promise.all(Array.from({ length: Math.max(1, parts ?? 1) }, (_, n) => env.MEDIA!.delete(partKey(key, n)).catch(() => null)));
}

const CACHE_HOST = "https://podcast-parts.novamail.internal/";
async function readPart(env: Env, key: string, ctx?: { waitUntil(p: Promise<unknown>): void }): Promise<ArrayBuffer | null> {
  const cache = (globalThis as unknown as { caches?: { default?: Cache } }).caches?.default;
  const req = new Request(CACHE_HOST + encodeURIComponent(key));
  const hit = await cache?.match(req).catch(() => undefined);
  if (hit) return hit.arrayBuffer();
  const buf = await env.MEDIA?.get(key, "arrayBuffer");
  if (!buf) return null;
  // Parts never change (a new upload gets new keys), so the edge can keep them.
  const put = cache?.put(req, new Response(buf, { headers: { "cache-control": "public, max-age=604800" } })).catch(() => null);
  if (put) ctx?.waitUntil(put);
  return buf;
}

/** Parses a single "bytes=" range against the file size. null = whole file, "bad" = not satisfiable. */
export function parseRange(header: string | null, size: number): { start: number; end: number } | null | "bad" {
  if (!header) return null;
  const m = header.trim().match(/^bytes=(\d*)-(\d*)$/);
  if (!m || (m[1] === "" && m[2] === "")) return null;
  let start: number, end: number;
  if (m[1] === "") {
    const n = Number(m[2]);
    if (!n) return "bad";
    start = Math.max(0, size - n);
    end = size - 1;
  } else {
    start = Number(m[1]);
    end = m[2] === "" ? size - 1 : Math.min(Number(m[2]), size - 1);
  }
  return start > end || start >= size ? "bad" : { start, end };
}

/** Streams an uploaded episode (or part of it), reading only the parts that cover the requested bytes. */
export function streamAudio(env: Env, ep: Pick<EpisodeRow, "audio_key" | "audio_size" | "audio_type">, range: { start: number; end: number } | null, ctx?: { waitUntil(p: Promise<unknown>): void }) {
  const size = ep.audio_size!;
  const { start, end } = range ?? { start: 0, end: size - 1 };
  let n = Math.floor(start / PART_BYTES);
  const last = Math.floor(end / PART_BYTES);
  const body = new ReadableStream<Uint8Array>({
    async pull(controller) {
      if (n > last) return controller.close();
      const buf = await readPart(env, partKey(ep.audio_key!, n), ctx);
      if (!buf) return controller.error(new Error("audio part missing"));
      const from = n === Math.floor(start / PART_BYTES) ? start - n * PART_BYTES : 0;
      const to = n === last ? end - n * PART_BYTES + 1 : buf.byteLength;
      controller.enqueue(new Uint8Array(buf, from, to - from));
      n++;
    },
  });
  return { body, start, end, length: end - start + 1 };
}

// ---------------------------------------------------------------- downloads

const BOTS = /bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|monitor|uptime|curl|wget|python|httpclient|headless|lighthouse|okhttp|go-http|feedfetcher|scanner/i;
const APPS: [RegExp, string][] = [
  [/AppleCoreMedia|Podcasts\/|iTunes|AppleTV|watchOS/i, "Apple Podcasts"],
  [/Spotify/i, "Spotify"],
  [/Overcast/i, "Overcast"],
  [/Pocket ?Casts/i, "Pocket Casts"],
  [/Castbox/i, "Castbox"],
  [/PodcastAddict|Podcast Addict/i, "Podcast Addict"],
  [/Castro/i, "Castro"],
  [/YouTube ?Music|GoogleChirp|Google-Podcast|com\.google\.android\.apps\.podcasts/i, "YouTube Music / Google"],
  [/AmazonMusic|Alexa|Echo\//i, "Amazon Music"],
  [/Deezer/i, "Deezer"],
  [/Podbean/i, "Podbean"],
  [/AntennaPod/i, "AntennaPod"],
  [/Podverse|Fountain|Breez|Podfriend|CurioCaster/i, "Podcasting 2.0 apps"],
  [/Mozilla|Chrome|Safari|Firefox|Edg\//i, "Web browser"],
];
export const appOf = (ua: string) => APPS.find(([re]) => re.test(ua))?.[1] ?? "Other";

/**
 * Counts a download once per listener (hashed IP + app) per episode per day. App probes of the first
 * bytes (Apple asks for bytes 0-1) and bots don't count; neither does a request that starts mid-file.
 */
export async function countDownload(env: Env, ep: Pick<EpisodeRow, "id">, req: Request) {
  if (req.method !== "GET") return false;
  const ua = req.headers.get("user-agent") ?? "";
  if (!ua || BOTS.test(ua)) return false;
  const r = parseRange(req.headers.get("range"), Number.MAX_SAFE_INTEGER);
  if (r === "bad" || (r && (r.start > 0 || r.end - r.start + 1 < 64 * 1024))) return false;
  const ip = req.headers.get("cf-connecting-ip") ?? "0.0.0.0";
  const app = appOf(ua);
  const fp = (await sha256Hex(`${ip}|${ua}|${env.ENCRYPTION_KEY ?? ""}`)).slice(0, 24);
  const day = new Date().toISOString().slice(0, 10);
  const country = (req as unknown as { cf?: { country?: string } }).cf?.country ?? req.headers.get("cf-ipcountry") ?? null;
  const ins = await env.DB.prepare("INSERT OR IGNORE INTO episode_downloads (episode_id, day, fp, app, country) VALUES (?,?,?,?,?)").bind(ep.id, day, fp, app, country).run();
  if (!ins.meta.changes) return false;
  await env.DB.prepare("UPDATE episodes SET downloads = downloads + 1 WHERE id = ?").bind(ep.id).run();
  return true;
}

export async function episodeStats(env: Env, epId: string, days = 30) {
  const since = new Date(Date.now() - (days - 1) * 86_400_000).toISOString().slice(0, 10);
  const [byDay, apps, countries] = await Promise.all([
    env.DB.prepare("SELECT day, COUNT(*) AS n FROM episode_downloads WHERE episode_id = ? AND day >= ? GROUP BY day ORDER BY day").bind(epId, since).all<{ day: string; n: number }>(),
    env.DB.prepare("SELECT app, COUNT(*) AS n FROM episode_downloads WHERE episode_id = ? GROUP BY app ORDER BY n DESC LIMIT 10").bind(epId).all<{ app: string; n: number }>(),
    env.DB.prepare("SELECT COALESCE(country, '??') AS country, COUNT(*) AS n FROM episode_downloads WHERE episode_id = ? GROUP BY country ORDER BY n DESC LIMIT 10").bind(epId).all<{ country: string; n: number }>(),
  ]);
  return { by_day: byDay.results, apps: apps.results, countries: countries.results };
}

// ---------------------------------------------------------------- private feeds

export async function feedToken(env: Env, pubId: string, email: string) {
  const cur = await env.DB.prepare("SELECT token FROM podcast_feeds WHERE publication_id = ? AND email = ?").bind(pubId, email).first<{ token: string }>();
  if (cur) return cur.token;
  const token = `pf_${randomToken(18)}`;
  await env.DB.prepare("INSERT INTO podcast_feeds (token, publication_id, email, created_at) VALUES (?,?,?,?) ON CONFLICT(publication_id, email) DO NOTHING").bind(token, pubId, email, Date.now()).run();
  return (await env.DB.prepare("SELECT token FROM podcast_feeds WHERE publication_id = ? AND email = ?").bind(pubId, email).first<{ token: string }>())!.token;
}
export async function resetFeedToken(env: Env, pubId: string, email: string) {
  await env.DB.prepare("DELETE FROM podcast_feeds WHERE publication_id = ? AND email = ?").bind(pubId, email).run();
  return feedToken(env, pubId, email);
}
export async function readFeedToken(env: Env, token: string) {
  if (!/^pf_[A-Za-z0-9_-]{20,40}$/.test(token)) return null;
  return env.DB.prepare("SELECT * FROM podcast_feeds WHERE token = ?").bind(token).first<{ token: string; publication_id: string; email: string; last_used_at: number | null }>();
}

// ---------------------------------------------------------------- URLs, notes and the RSS feed

const api = (env: Env) => env.PUBLIC_URL.replace(/\/$/, "");
/** Where podcast apps download the audio (through NovaMail, so downloads are counted). */
export const enclosureUrl = (env: Env, ep: Pick<EpisodeRow, "id" | "audio_type" | "audio_url">, token?: string | null) => `${api(env)}/g/pod/${ep.id}${token ? `/${token}` : ""}.${audioExt(ep.audio_type, ep.audio_url)}`;
export const episodeUrl = (env: Env, pub: Pick<PublicationRow, "slug" | "custom_domain" | "domain_status">, ep: Pick<EpisodeRow, "slug">) => `${siteUrl(env, pub)}/podcast/${ep.slug}`;
export const feedUrl = (env: Env, pub: Pick<PublicationRow, "slug" | "custom_domain" | "domain_status">, token?: string) => `${siteUrl(env, pub)}/${token ? `podcast/feed/${token}.xml` : "podcast.xml"}`;

const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const xml = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]!);
const cdata = (s: string) => `<![CDATA[${s.replace(/]]>/g, "]]]]><![CDATA[>")}]]>`;

/** Show notes are plain text: paragraphs, line breaks and https links become HTML. */
export function notesHtml(text: string | null | undefined) {
  if (!text?.trim()) return "";
  return text
    .trim()
    .split(/\n{2,}/)
    .map((p) => `<p>${esc(p).replace(/https:\/\/[^\s<]+[^\s<.,;:!?)"'\]]/g, (u) => `<a href="${u}" rel="noopener">${u}</a>`).replace(/\n/g, "<br>")}</p>`)
    .join("");
}

export const fmtDuration = (s: number | null | undefined) => {
  if (!s) return "";
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}` : `${m}:${String(sec).padStart(2, "0")}`;
};
export const isoDuration = (s: number | null | undefined) => (s ? `PT${Math.floor(s / 3600) ? `${Math.floor(s / 3600)}H` : ""}${Math.floor((s % 3600) / 60)}M${s % 60}S` : undefined);

/** The podcast's display values, falling back to the newsletter's. */
export function showInfo(pub: PublicationRow, pod: PodcastRow) {
  return {
    title: pod.title || pub.name,
    author: pod.author || pub.name,
    description: pod.description || pub.description || pub.tagline || pub.name,
    cover: pod.cover_url || pub.logo_url || pub.cover_url,
  };
}

/** RSS 2.0 with the iTunes and Podcasting 2.0 tags every directory reads. */
export function podcastRss(env: Env, pub: PublicationRow, pod: PodcastRow, episodes: EpisodeRow[], opts: { token?: string; email?: string } = {}) {
  const show = showInfo(pub, pod);
  const root = siteUrl(env, pub);
  const lang = pub.language || "en";
  const [top, sub] = pod.category.split(" > ");
  const cat = sub ? `<itunes:category text="${xml(top)}"><itunes:category text="${xml(sub)}"/></itunes:category>` : `<itunes:category text="${xml(top)}"/>`;
  const items = episodes
    .map((ep) => {
      const link = episodeUrl(env, pub, ep);
      const notes = notesHtml(ep.notes) || `<p>${esc(ep.summary ?? ep.title)}</p>`;
      const size = ep.audio_size ?? 0;
      return `<item><title>${xml(ep.title)}</title><link>${xml(link)}</link><guid isPermaLink="false">${xml(ep.guid)}</guid><pubDate>${new Date(ep.published_at!).toUTCString()}</pubDate><description>${cdata(notes)}</description><content:encoded>${cdata(notes)}</content:encoded>${ep.summary ? `<itunes:subtitle>${xml(ep.summary.slice(0, 250))}</itunes:subtitle>` : ""}<enclosure url="${xml(enclosureUrl(env, ep, ep.access === "paid" ? opts.token : null))}" length="${size}" type="${xml(ep.audio_type ?? "audio/mpeg")}"/>${ep.duration ? `<itunes:duration>${ep.duration}</itunes:duration>` : ""}<itunes:episodeType>${ep.episode_type}</itunes:episodeType>${ep.season ? `<itunes:season>${ep.season}</itunes:season>` : ""}${ep.number ? `<itunes:episode>${ep.number}</itunes:episode>` : ""}<itunes:explicit>${ep.explicit ? "true" : "false"}</itunes:explicit>${ep.cover_url ? `<itunes:image href="${xml(ep.cover_url)}"/>` : ""}</item>`;
    })
    .join("");
  const self = feedUrl(env, pub, opts.token);
  const priv = !!opts.token;
  const title = priv ? `${show.title} (${opts.email ?? "private"})` : show.title;
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd" xmlns:podcast="https://podcastindex.org/namespace/1.0" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${xml(title)}</title><link>${xml(root)}/podcast</link><atom:link href="${xml(self)}" rel="self" type="application/rss+xml"/><language>${xml(lang)}</language><description>${cdata(show.description)}</description><itunes:summary>${xml(show.description)}</itunes:summary><itunes:author>${xml(show.author)}</itunes:author>${pod.owner_email ? `<itunes:owner><itunes:name>${xml(show.author)}</itunes:name><itunes:email>${xml(pod.owner_email)}</itunes:email></itunes:owner>` : ""}${show.cover ? `<itunes:image href="${xml(show.cover)}"/><image><url>${xml(show.cover)}</url><title>${xml(show.title)}</title><link>${xml(root)}/podcast</link></image>` : ""}${cat}<itunes:explicit>${pod.explicit ? "true" : "false"}</itunes:explicit><itunes:type>${pod.show_type}</itunes:type>${pod.copyright ? `<copyright>${xml(pod.copyright)}</copyright>` : ""}<podcast:guid>${xml(pod.guid)}</podcast:guid><podcast:locked${pod.owner_email ? ` owner="${xml(pod.owner_email)}"` : ""}>yes</podcast:locked>${priv ? "<itunes:block>Yes</itunes:block>" : ""}<generator>NovaMail</generator>${items}</channel></rss>`;
}

/** Podcast GUID (Podcasting 2.0): a UUIDv5 of the feed URL without the scheme. */
export async function podcastGuid(feed: string) {
  const ns = "ead4c236-bf58-58c6-a2c6-a6b28d128cb6";
  const nsBytes = new Uint8Array(ns.replace(/-/g, "").match(/../g)!.map((h) => parseInt(h, 16)));
  const name = new TextEncoder().encode(feed.replace(/^https?:\/\//, "").replace(/\/$/, ""));
  const buf = new Uint8Array(nsBytes.length + name.length);
  buf.set(nsBytes);
  buf.set(name, nsBytes.length);
  const h = new Uint8Array(await crypto.subtle.digest("SHA-1", buf)).slice(0, 16);
  h[6] = (h[6]! & 0x0f) | 0x50;
  h[8] = (h[8]! & 0x3f) | 0x80;
  const hex = [...h].map((b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

// ---------------------------------------------------------------- cover art check

/** Width and height of a PNG or JPEG from its first bytes. */
export function imageSize(b: Uint8Array): { width: number; height: number; type: string } | null {
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 && b.length >= 24) {
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
    return { width: v.getUint32(16), height: v.getUint32(20), type: "image/png" };
  }
  if (b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) { i++; continue; }
      const marker = b[i + 1]!;
      const len = (b[i + 2]! << 8) | b[i + 3]!;
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return { height: (b[i + 5]! << 8) | b[i + 6]!, width: (b[i + 7]! << 8) | b[i + 8]!, type: "image/jpeg" };
      i += 2 + len;
    }
  }
  return null;
}

/** Reads the cover's size (NovaMail media straight from the store; other links with a short ranged fetch). */
export async function coverSize(env: Env, url: string, fetcher: typeof fetch = fetch) {
  try {
    const own = url.match(/\/m\/(m_[\w-]{10,40}\.(?:png|jpg|webp|gif))$/);
    if (own && url.startsWith(api(env)) && env.MEDIA) {
      const buf = await env.MEDIA.get(own[1]!, "arrayBuffer");
      return buf ? imageSize(new Uint8Array(buf)) : null;
    }
    const r = await fetcher(url, { headers: { range: "bytes=0-131071", "user-agent": "NovaMail-Podcast/1.0" }, signal: AbortSignal.timeout(6000) });
    if (!r.ok) return null;
    const buf = new Uint8Array(await r.arrayBuffer());
    return imageSize(buf.slice(0, 131072));
  } catch {
    return null;
  }
}

/** What's still missing before Apple/Spotify will accept the feed. */
export function readiness(pub: PublicationRow, pod: PodcastRow | null, episodes: number) {
  const cover = pod ? showInfo(pub, pod).cover : null;
  const coverOk = !!pod?.cover_url && !!pod.cover_width && pod.cover_width === pod.cover_height && pod.cover_width >= 1400 && pod.cover_width <= 3000;
  return [
    { key: "enabled", ok: !!pod?.enabled },
    { key: "cover", ok: coverOk, detail: pod?.cover_width ? `${pod.cover_width}×${pod.cover_height}` : cover ? "unknown" : null },
    { key: "owner_email", ok: !!pod?.owner_email },
    { key: "description", ok: !!(pod?.description || pub.description) },
    { key: "episode", ok: episodes > 0 },
  ];
}

// ---------------------------------------------------------------- housekeeping (cron)

/** Removes uploads that were never finished (their parts would otherwise use storage forever). */
export async function processPodcasts(env: Env) {
  const stale = await env.DB.prepare("SELECT * FROM episode_uploads WHERE created_at < ? LIMIT 20").bind(Date.now() - UPLOAD_TTL_MS).all<{ id: string; episode_id: string; parts: number }>();
  for (const u of stale.results) {
    await dropAudio(env, `pod/${u.episode_id}/${u.id}`, u.parts);
    await env.DB.batch([env.DB.prepare("DELETE FROM episode_upload_parts WHERE upload_id = ?").bind(u.id), env.DB.prepare("DELETE FROM episode_uploads WHERE id = ?").bind(u.id)]);
  }
  return stale.results.length;
}
