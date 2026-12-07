// Phase 6a public endpoints: episode audio (what podcast apps and the website player download) and the
// "new private feed link" button of a paid subscriber's account page.
import { Hono } from "hono";
import type { AppEnv } from "../env";
import { activeSubFor, readReaderToken } from "../lib/monetize";
import { audioExt, countDownload, parseRange, readFeedToken, resetFeedToken, streamAudio, type EpisodeRow } from "../lib/podcast";
import { planOf } from "../lib/plans";
import { siteUrl, type PublicationRow } from "./publications";

export const publicPodcast = new Hono<AppEnv>();

type Ep = EpisodeRow & { pub_status: string; account_status: string; plan: string };

async function serve(c: import("hono").Context<AppEnv>, epId: string, token: string | null, ext: string) {
  const ep = await c.env.DB.prepare("SELECT e.*, p.status AS pub_status, a.status AS account_status, a.plan AS plan FROM episodes e JOIN publications p ON p.id = e.publication_id JOIN accounts a ON a.id = e.account_id WHERE e.id = ?").bind(epId).first<Ep>();
  const gone = () => new Response("Not found", { status: 404, headers: { "cache-control": "no-store" } });
  if (!ep || ep.status !== "published" || (ep.published_at ?? Infinity) > Date.now() || ep.pub_status !== "active" || ep.account_status !== "active" || !planOf(ep.plan).canSend) return gone();
  if (!(ep.audio_key || ep.audio_url) || ext !== audioExt(ep.audio_type, ep.audio_url)) return gone();
  if (ep.access === "paid") {
    const feed = token ? await readFeedToken(c.env, token) : null;
    if (!feed || feed.publication_id !== ep.publication_id || !(await activeSubFor(c.env, ep.publication_id, feed.email))) return new Response("This episode is for paid subscribers.", { status: 403, headers: { "cache-control": "no-store" } });
  }
  const counted = countDownload(c.env, ep, c.req.raw).catch((e) => console.log(JSON.stringify({ level: "warn", pod_count: String(e).slice(0, 200) })));
  c.executionCtx.waitUntil(counted);
  const cache = ep.access === "paid" ? "private, no-store" : "public, max-age=3600";
  if (ep.audio_url) return new Response(null, { status: 302, headers: { location: ep.audio_url, "cache-control": "no-store" } });
  const size = ep.audio_size ?? 0;
  const base = {
    "content-type": ep.audio_type ?? "audio/mpeg",
    "accept-ranges": "bytes",
    "cache-control": cache,
    "access-control-allow-origin": "*",
    "x-content-type-options": "nosniff",
    "content-disposition": `inline; filename="${ep.slug}.${ext}"`,
  };
  const range = parseRange(c.req.header("range") ?? null, size);
  if (range === "bad") return new Response(null, { status: 416, headers: { ...base, "content-range": `bytes */${size}` } });
  if (c.req.method === "HEAD") return new Response(null, { status: range ? 206 : 200, headers: { ...base, "content-length": String(range ? range.end - range.start + 1 : size), ...(range ? { "content-range": `bytes ${range.start}-${range.end}/${size}` } : {}) } });
  const s = streamAudio(c.env, ep, range, c.executionCtx);
  return new Response(s.body, { status: range ? 206 : 200, headers: { ...base, "content-length": String(s.length), ...(range ? { "content-range": `bytes ${s.start}-${s.end}/${size}` } : {}) } });
}

publicPodcast.on(["GET", "HEAD"], "/pod/:file{ep_[A-Za-z0-9_-]+\\.(?:mp3|m4a)}", (c) => {
  const [id, ext] = c.req.param("file").split(".") as [string, string];
  return serve(c, id, null, ext);
});
publicPodcast.on(["GET", "HEAD"], "/pod/:ep{ep_[A-Za-z0-9_-]+}/:file{pf_[A-Za-z0-9_-]+\\.(?:mp3|m4a)}", (c) => {
  const [token, ext] = c.req.param("file").split(".") as [string, string];
  return serve(c, c.req.param("ep"), token, ext);
});

/** A paid subscriber asks for a new private feed link (the old one stops working: e.g. it was shared). */
publicPodcast.post("/pod-feed/reset/:pub{pub_[A-Za-z0-9_-]+}", async (c) => {
  const pub = await c.env.DB.prepare("SELECT * FROM publications WHERE id = ? AND status = 'active'").bind(c.req.param("pub")).first<PublicationRow>();
  if (!pub) return c.text("Not found", 404);
  const fd = await c.req.raw.formData().catch(() => new FormData());
  const email = await readReaderToken(c.env, String(fd.get("t") ?? ""), pub.id, "action");
  const root = siteUrl(c.env, pub);
  if (!email) return c.redirect(`${root}/login?next=/account`, 303);
  await resetFeedToken(c.env, pub.id, email);
  return c.redirect(`${root}/account?feed=new#podcast`, 303);
});
