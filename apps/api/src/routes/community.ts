// Phase 6b: community. Dashboard/API (settings, moderation queue, author replies, bans) and the public form
// endpoints the newsletter website posts to (comment, like, report, delete, reader profile).
import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv, Env } from "../env";
import { prefixedId } from "../lib/crypto";
import { errors } from "../lib/http";
import { readReaderToken } from "../lib/monetize";
import { addComment, afterComment, BODY_MAX, communityFor, findTarget, REPORTS_TO_HIDE, type CommentRow, type CommunityRow } from "../lib/community";
import { hit } from "./forms";
import { body } from "./monetize";
import { ownPub, siteUrl, type PublicationRow } from "./publications";

export const communityPublications = new Hono<AppEnv>();
export const publicCommunity = new Hono<AppEnv>();

const settingsInput = z.object({
  enabled: z.boolean().optional(),
  who: z.enum(["subscribers", "paid"]).optional(),
  moderation: z.enum(["auto", "first", "all"]).optional(),
  notify_owner: z.boolean().optional(),
  blocked_words: z.array(z.string().trim().min(1).max(60)).max(200).optional(),
  guidelines: z.string().trim().max(3000).nullable().optional(),
});

const settingsPublic = (env: Env, pub: PublicationRow, s: CommunityRow | null, counts: { pending: number; reported: number; published: number }) => ({
  object: "community_settings",
  publication_id: pub.id,
  enabled: !!s?.enabled,
  who: s?.who ?? "subscribers",
  moderation: s?.moderation ?? "first",
  notify_owner: s ? !!s.notify_owner : true,
  blocked_words: JSON.parse(s?.blocked_words ?? "[]") as string[],
  guidelines: s?.guidelines ?? null,
  page_url: `${siteUrl(env, pub)}/community`,
  counts,
});

async function counts(env: Env, pubId: string) {
  const r = await env.DB.prepare("SELECT COUNT(CASE WHEN status = 'pending' THEN 1 END) AS pending, COUNT(CASE WHEN status = 'hidden' AND reports >= ?2 THEN 1 END) AS reported, COUNT(CASE WHEN status = 'published' THEN 1 END) AS published FROM comments WHERE publication_id = ?1").bind(pubId, REPORTS_TO_HIDE).first<{ pending: number; reported: number; published: number }>();
  return { pending: r?.pending ?? 0, reported: r?.reported ?? 0, published: r?.published ?? 0 };
}

communityPublications.get("/:id/community", async (c) => {
  const pub = await ownPub(c.env, c.req.param("id"), c.get("principal").accountId);
  return c.json(settingsPublic(c.env, pub, await communityFor(c.env, pub.id), await counts(c.env, pub.id)));
});

communityPublications.put("/:id/community", async (c) => {
  const p = c.get("principal");
  const pub = await ownPub(c.env, c.req.param("id"), p.accountId);
  const b = await body(c.req.raw, settingsInput);
  const cur = await communityFor(c.env, pub.id);
  const now = Date.now();
  const n = {
    enabled: b.enabled ?? !!cur?.enabled,
    who: b.who ?? cur?.who ?? "subscribers",
    moderation: b.moderation ?? cur?.moderation ?? "first",
    notify_owner: b.notify_owner ?? (cur ? !!cur.notify_owner : true),
    blocked_words: b.blocked_words ? JSON.stringify([...new Set(b.blocked_words.map((w) => w.toLowerCase()))]) : cur?.blocked_words ?? "[]",
    guidelines: b.guidelines !== undefined ? b.guidelines || null : cur?.guidelines ?? null,
  };
  await c.env.DB.prepare(
    `INSERT INTO community_settings (publication_id, account_id, enabled, who, moderation, notify_owner, blocked_words, guidelines, created_at, updated_at) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?9)
     ON CONFLICT(publication_id) DO UPDATE SET enabled = ?3, who = ?4, moderation = ?5, notify_owner = ?6, blocked_words = ?7, guidelines = ?8, updated_at = ?9`,
  )
    .bind(pub.id, p.accountId, n.enabled ? 1 : 0, n.who, n.moderation, n.notify_owner ? 1 : 0, n.blocked_words, n.guidelines, now)
    .run();
  return c.json(settingsPublic(c.env, pub, await communityFor(c.env, pub.id), await counts(c.env, pub.id)));
});

type Listed = CommentRow & { post_title: string | null; post_slug: string | null; ep_title: string | null; ep_slug: string | null; parent_name: string | null; parent_body: string | null };
function commentPublic(env: Env, pub: PublicationRow, r: Listed) {
  const path = r.target_type === "post" ? (r.post_slug ? `/p/${r.post_slug}` : null) : r.ep_slug ? `/podcast/${r.ep_slug}` : null;
  return {
    object: "comment",
    id: r.id,
    target: { type: r.target_type, id: r.target_id, title: r.post_title ?? r.ep_title, url: path ? `${siteUrl(env, pub)}${path}#c-${r.id}` : null },
    parent: r.parent_id ? { id: r.parent_id, name: r.parent_name, body: r.parent_body?.slice(0, 200) ?? null } : null,
    name: r.name,
    email: r.email,
    body: r.body,
    is_author: !!r.is_author,
    status: r.status,
    held_reason: r.held_reason,
    likes: r.likes,
    reports: r.reports,
    created_at: new Date(r.created_at).toISOString(),
  };
}
const LIST_SQL = "SELECT c.*, p.title AS post_title, p.slug AS post_slug, e.title AS ep_title, e.slug AS ep_slug, pc.name AS parent_name, pc.body AS parent_body FROM comments c LEFT JOIN posts p ON c.target_type = 'post' AND p.id = c.target_id LEFT JOIN episodes e ON c.target_type = 'episode' AND e.id = c.target_id LEFT JOIN comments pc ON pc.id = c.parent_id";

communityPublications.get("/:id/comments", async (c) => {
  const pub = await ownPub(c.env, c.req.param("id"), c.get("principal").accountId);
  const status = c.req.query("status") ?? "pending";
  const q = (c.req.query("q") ?? "").trim().toLowerCase().slice(0, 100);
  const binds: unknown[] = [pub.id];
  let where = "c.status != 'deleted'";
  if (status === "reported") where = "c.reports > 0 AND c.status != 'deleted'";
  else if (["pending", "published", "hidden"].includes(status)) (binds.push(status), (where = `c.status = ?${binds.length}`));
  if (q) (binds.push(`%${q}%`), (where += ` AND (LOWER(c.body) LIKE ?${binds.length} OR LOWER(c.name) LIKE ?${binds.length} OR LOWER(COALESCE(c.email,'')) LIKE ?${binds.length})`));
  const rows = await c.env.DB.prepare(`${LIST_SQL} WHERE c.publication_id = ?1 AND ${where} ORDER BY c.created_at DESC LIMIT 200`)
    .bind(...binds)
    .all<Listed>();
  return c.json({ object: "list", data: rows.results.map((r) => commentPublic(c.env, pub, r)), counts: await counts(c.env, pub.id) });
});

async function ownComment(env: Env, pubId: string, id: string) {
  const r = await env.DB.prepare(`${LIST_SQL} WHERE c.id = ? AND c.publication_id = ?`).bind(id, pubId).first<Listed>();
  if (!r) throw errors.notFound("Comment");
  return r;
}

/** The author answers (or starts a thread) from the dashboard: always live, marked "Author". */
communityPublications.post("/:id/comments", async (c) => {
  const pub = await ownPub(c.env, c.req.param("id"), c.get("principal").accountId);
  const b = await body(c.req.raw, z.object({ target_type: z.enum(["post", "episode"]), target_id: z.string().max(60), parent_id: z.string().max(60).nullable().optional(), body: z.string().trim().min(1).max(BODY_MAX) }));
  const target = await findTarget(c.env, pub.id, b.target_type, b.target_id);
  if (!target) throw errors.notFound("Post or episode");
  let parent: CommentRow | null = null;
  if (b.parent_id) {
    parent = await c.env.DB.prepare("SELECT * FROM comments WHERE id = ? AND target_type = ? AND target_id = ?").bind(b.parent_id, target.type, target.id).first<CommentRow>();
    if (!parent) throw errors.notFound("Comment");
    if (parent.parent_id) parent = await c.env.DB.prepare("SELECT * FROM comments WHERE id = ?").bind(parent.parent_id).first<CommentRow>();
  }
  const now = Date.now();
  const row: CommentRow = { id: prefixedId("cm"), account_id: pub.account_id, publication_id: pub.id, target_type: target.type, target_id: target.id, parent_id: parent?.id ?? null, email: null, name: pub.name, body: b.body, is_author: 1, status: "published", held_reason: null, likes: 0, reports: 0, created_at: now, updated_at: now };
  await c.env.DB.prepare("INSERT INTO comments (id, account_id, publication_id, target_type, target_id, parent_id, email, name, body, is_author, status, created_at, updated_at) VALUES (?,?,?,?,?,?,NULL,?,?,1,'published',?,?)").bind(row.id, row.account_id, pub.id, row.target_type, row.target_id, row.parent_id, row.name, row.body, now, now).run();
  // Answering a pending comment approves it.
  if (parent?.status === "pending") await approve(c.env, pub, parent.id);
  await afterComment(c.env, pub, null, row, target, parent);
  return c.json(commentPublic(c.env, pub, await ownComment(c.env, pub.id, row.id)), 201);
});

async function approve(env: Env, pub: PublicationRow, id: string) {
  const cur = await env.DB.prepare("SELECT * FROM comments WHERE id = ?").bind(id).first<CommentRow>();
  if (!cur) return;
  const wasLive = cur.status === "published";
  await env.DB.prepare("UPDATE comments SET status = 'published', held_reason = NULL, updated_at = ? WHERE id = ?").bind(Date.now(), id).run();
  // Approving someone once lets their next comments in (with "first comment" moderation).
  if (cur.email) await env.DB.prepare("UPDATE community_members SET approved = 1, updated_at = ? WHERE publication_id = ? AND email = ?").bind(Date.now(), pub.id, cur.email).run();
  if (!wasLive && cur.status === "pending") {
    const target = await findTarget(env, pub.id, cur.target_type, cur.target_id);
    const parent = cur.parent_id ? await env.DB.prepare("SELECT * FROM comments WHERE id = ?").bind(cur.parent_id).first<CommentRow>() : null;
    if (target) await afterComment(env, pub, null, { ...cur, status: "published" }, target, parent);
  }
}

communityPublications.post("/:id/comments/:cm/:action{approve|hide}", async (c) => {
  const pub = await ownPub(c.env, c.req.param("id"), c.get("principal").accountId);
  const cur = await ownComment(c.env, pub.id, c.req.param("cm"));
  if (cur.status === "deleted") throw errors.conflict("This comment was deleted by its writer.");
  if (c.req.param("action") === "approve") await approve(c.env, pub, cur.id);
  else await c.env.DB.prepare("UPDATE comments SET status = 'hidden', updated_at = ? WHERE id = ?").bind(Date.now(), cur.id).run();
  return c.json(commentPublic(c.env, pub, await ownComment(c.env, pub.id, cur.id)));
});

/** Removes a comment for good (and its replies). */
communityPublications.delete("/:id/comments/:cm", async (c) => {
  const pub = await ownPub(c.env, c.req.param("id"), c.get("principal").accountId);
  const cur = await ownComment(c.env, pub.id, c.req.param("cm"));
  await c.env.DB.batch([
    c.env.DB.prepare("DELETE FROM comment_likes WHERE comment_id IN (SELECT id FROM comments WHERE id = ?1 OR parent_id = ?1)").bind(cur.id),
    c.env.DB.prepare("DELETE FROM comment_reports WHERE comment_id IN (SELECT id FROM comments WHERE id = ?1 OR parent_id = ?1)").bind(cur.id),
    c.env.DB.prepare("DELETE FROM comments WHERE id = ?1 OR parent_id = ?1").bind(cur.id),
  ]);
  return c.json({ object: "comment", id: cur.id, deleted: true });
});

communityPublications.get("/:id/community/members", async (c) => {
  const pub = await ownPub(c.env, c.req.param("id"), c.get("principal").accountId);
  const banned = c.req.query("banned") === "1";
  const rows = await c.env.DB.prepare(`SELECT m.*, (SELECT COUNT(*) FROM comments x WHERE x.publication_id = m.publication_id AND x.email = m.email AND x.status = 'published') AS comments FROM community_members m WHERE m.publication_id = ? ${banned ? "AND m.banned = 1" : ""} ORDER BY m.updated_at DESC LIMIT 500`).bind(pub.id).all<{ email: string; name: string | null; banned: number; approved: number; comments: number; created_at: number }>();
  return c.json({ object: "list", data: rows.results.map((m) => ({ object: "community_member", email: m.email, name: m.name, banned: !!m.banned, approved: !!m.approved, comments: m.comments, since: new Date(m.created_at).toISOString() })) });
});

/** Ban (hides everything they wrote) or unban someone. */
communityPublications.post("/:id/community/members/ban", async (c) => {
  const pub = await ownPub(c.env, c.req.param("id"), c.get("principal").accountId);
  const b = await body(c.req.raw, z.object({ email: z.string().trim().toLowerCase().max(200).regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/), banned: z.boolean() }));
  const now = Date.now();
  await c.env.DB.prepare("INSERT INTO community_members (publication_id, email, banned, created_at, updated_at) VALUES (?1,?2,?3,?4,?4) ON CONFLICT(publication_id, email) DO UPDATE SET banned = ?3, approved = CASE WHEN ?3 = 1 THEN 0 ELSE approved END, updated_at = ?4").bind(pub.id, b.email, b.banned ? 1 : 0, now).run();
  if (b.banned) await c.env.DB.prepare("UPDATE comments SET status = 'hidden', held_reason = 'banned', updated_at = ? WHERE publication_id = ? AND email = ? AND status IN ('published', 'pending')").bind(now, pub.id, b.email).run();
  else await c.env.DB.prepare("UPDATE comments SET status = 'published', held_reason = NULL, updated_at = ? WHERE publication_id = ? AND email = ? AND status = 'hidden' AND held_reason = 'banned'").bind(now, pub.id, b.email).run();
  return c.json({ object: "community_member", email: b.email, banned: b.banned });
});

/** Rows to delete with a newsletter website. */
export const deleteCommunity = (env: Env, pubId: string) => [
  env.DB.prepare("DELETE FROM comment_likes WHERE comment_id IN (SELECT id FROM comments WHERE publication_id = ?)").bind(pubId),
  env.DB.prepare("DELETE FROM comment_reports WHERE comment_id IN (SELECT id FROM comments WHERE publication_id = ?)").bind(pubId),
  env.DB.prepare("DELETE FROM comments WHERE publication_id = ?").bind(pubId),
  env.DB.prepare("DELETE FROM community_members WHERE publication_id = ?").bind(pubId),
  env.DB.prepare("DELETE FROM community_settings WHERE publication_id = ?").bind(pubId),
];

// ---------------------------------------------------------------- website forms (/g/comments/...)

type Ctx = import("hono").Context<AppEnv>;
/** Reads the form, checks the signed token and gives back the reader, the website and where to return. */
async function formCtx(c: Ctx) {
  const pub = await c.env.DB.prepare("SELECT * FROM publications WHERE id = ? AND status = 'active'").bind(c.req.param("pub")).first<PublicationRow>();
  if (!pub) return null;
  const fd = await c.req.raw.formData().catch(() => new FormData());
  const back = String(fd.get("back") ?? "");
  const safeBack = /^\/(p|podcast)\/[a-z0-9-]{1,80}$/.test(back) ? back : "/";
  const email = await readReaderToken(c.env, String(fd.get("t") ?? ""), pub.id, "action");
  const root = siteUrl(c.env, pub);
  const go = (code: string, anchor = "comments") => c.redirect(`${root}${safeBack}?c=${code}#${anchor}`, 303);
  return { pub, fd, email, root, back: safeBack, go, s: await communityFor(c.env, pub.id) };
}
const limiter = (env: Env) => (key: string, limit: number, windowMs?: number) => hit(env, key, limit, windowMs);

publicCommunity.post("/comments/:pub{pub_[A-Za-z0-9_-]+}", async (c) => {
  const x = await formCtx(c);
  if (!x) return c.text("Not found", 404);
  if (String(x.fd.get("website") ?? "")) return x.go("posted"); // bots fill the hidden field
  if (!x.email) return x.go("expired");
  if (!x.s?.enabled) return x.go("gone");
  const r = await addComment(c.env, x.pub, x.s, x.email, { target_type: String(x.fd.get("target_type") ?? ""), target_id: String(x.fd.get("target_id") ?? ""), parent_id: String(x.fd.get("parent_id") ?? "") || null, body: String(x.fd.get("body") ?? "") }, limiter(c.env));
  if (!r.ok) return x.go(r.code);
  return x.go(r.comment.status === "published" ? "posted" : "held", r.comment.status === "published" ? `c-${r.comment.id}` : "comments");
});

async function readerComment(c: Ctx, x: NonNullable<Awaited<ReturnType<typeof formCtx>>>) {
  return c.env.DB.prepare("SELECT * FROM comments WHERE id = ? AND publication_id = ?").bind(c.req.param("cm"), x.pub.id).first<CommentRow>();
}

publicCommunity.post("/comments/:pub{pub_[A-Za-z0-9_-]+}/like/:cm{cm_[A-Za-z0-9_-]+}", async (c) => {
  const x = await formCtx(c);
  if (!x) return c.text("Not found", 404);
  if (!x.email) return x.go("expired");
  const cm = await readerComment(c, x);
  if (!cm || cm.status !== "published" || !x.s?.enabled) return x.go("gone");
  if (!(await hit(c.env, `comment-like:${x.pub.id}:${x.email}`, 30))) return x.go("rate");
  const ins = await c.env.DB.prepare("INSERT OR IGNORE INTO comment_likes (comment_id, email, created_at) VALUES (?,?,?)").bind(cm.id, x.email, Date.now()).run();
  if (ins.meta.changes) await c.env.DB.prepare("UPDATE comments SET likes = likes + 1 WHERE id = ?").bind(cm.id).run();
  else {
    // Second tap takes the like back.
    await c.env.DB.prepare("DELETE FROM comment_likes WHERE comment_id = ? AND email = ?").bind(cm.id, x.email).run();
    await c.env.DB.prepare("UPDATE comments SET likes = MAX(0, likes - 1) WHERE id = ?").bind(cm.id).run();
  }
  return c.redirect(`${x.root}${x.back}#c-${cm.id}`, 303);
});

publicCommunity.post("/comments/:pub{pub_[A-Za-z0-9_-]+}/report/:cm{cm_[A-Za-z0-9_-]+}", async (c) => {
  const x = await formCtx(c);
  if (!x) return c.text("Not found", 404);
  if (!x.email) return x.go("expired");
  const cm = await readerComment(c, x);
  if (!cm || cm.status !== "published" || cm.is_author) return x.go("gone");
  const ins = await c.env.DB.prepare("INSERT OR IGNORE INTO comment_reports (comment_id, email, created_at) VALUES (?,?,?)").bind(cm.id, x.email, Date.now()).run();
  if (ins.meta.changes) {
    const r = await c.env.DB.prepare("UPDATE comments SET reports = reports + 1, updated_at = ? WHERE id = ? RETURNING reports").bind(Date.now(), cm.id).first<{ reports: number }>();
    if ((r?.reports ?? 0) >= REPORTS_TO_HIDE) await c.env.DB.prepare("UPDATE comments SET status = 'hidden', held_reason = 'reports' WHERE id = ? AND status = 'published'").bind(cm.id).run();
  }
  return x.go("reported");
});

publicCommunity.post("/comments/:pub{pub_[A-Za-z0-9_-]+}/delete/:cm{cm_[A-Za-z0-9_-]+}", async (c) => {
  const x = await formCtx(c);
  if (!x) return c.text("Not found", 404);
  if (!x.email) return x.go("expired");
  const cm = await readerComment(c, x);
  if (!cm || cm.email !== x.email) return x.go("gone");
  // Keep the thread readable: a deleted comment with replies leaves a "Comment deleted." line.
  await c.env.DB.prepare("UPDATE comments SET status = 'deleted', body = '', updated_at = ? WHERE id = ?").bind(Date.now(), cm.id).run();
  return c.redirect(`${x.root}${x.back}#comments`, 303);
});

/** Reader profile (name in the comments, reply e-mails), from the account page. */
publicCommunity.post("/community/:pub{pub_[A-Za-z0-9_-]+}/profile", async (c) => {
  const x = await formCtx(c);
  if (!x) return c.text("Not found", 404);
  if (!x.email) return c.redirect(`${x.root}/login?next=/account`, 303);
  const name = String(x.fd.get("name") ?? "").replace(/\s+/g, " ").trim().slice(0, 60) || null;
  const notify = x.fd.get("notify") ? 1 : 0;
  const now = Date.now();
  await c.env.DB.prepare("INSERT INTO community_members (publication_id, email, name, notify_replies, created_at, updated_at) VALUES (?1,?2,?3,?4,?5,?5) ON CONFLICT(publication_id, email) DO UPDATE SET name = ?3, notify_replies = ?4, updated_at = ?5").bind(x.pub.id, x.email, name, notify, now).run();
  // Their published comments show the new name too.
  if (name) await c.env.DB.prepare("UPDATE comments SET name = ? WHERE publication_id = ? AND email = ?").bind(name, x.pub.id, x.email).run();
  return c.redirect(`${x.root}/account?profile=saved#community`, 303);
});

