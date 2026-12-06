// Growth tools API (beehiiv parity, phase 3): referral program, recommendations between newsletters, polls/surveys.
import type { FormConfig } from "@novamail/email";
import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv, Env } from "../env";
import { errors, zodMessage } from "../lib/http";
import { planOf } from "../lib/plans";
import { parseMilestones, parseQuestions, pollResults, programFor, shortId, type PollRow } from "../lib/growth";
import { assertSender } from "./forms";
import { ownPub, siteUrl, type PublicationRow } from "./publications";

const body = async <T extends z.ZodTypeAny>(req: Request, schema: T): Promise<z.infer<T>> => {
  const r = schema.safeParse(await req.json().catch(() => null));
  if (!r.success) throw errors.validation(zodMessage(r.error));
  return r.data;
};
const https = z.string().url().startsWith("https://").max(500);

// ---------------------------------------------------------------- referral program

const milestoneSchema = z
  .object({
    count: z.number().int().min(1).max(100000),
    name: z.string().trim().min(1).max(120),
    description: z.string().trim().max(500).optional(),
    image_url: https.optional().or(z.literal("").transform(() => undefined)),
    kind: z.enum(["link", "code", "manual"]),
    value: z.string().trim().max(500).optional(),
  })
  .superRefine((m, ctx) => {
    if (m.kind === "link" && !(m.value && /^https:\/\/\S+$/.test(m.value))) ctx.addIssue({ code: "custom", message: `Reward "${m.name}": paste the https:// link people will receive.`, path: ["value"] });
    if (m.kind === "code" && !m.value) ctx.addIssue({ code: "custom", message: `Reward "${m.name}": type the code people will receive.`, path: ["value"] });
  });
const programSchema = z
  .object({
    enabled: z.boolean().optional(),
    milestones: z.array(milestoneSchema).max(10).optional(),
    from: z.string().trim().max(200).optional(),
    notify_each: z.boolean().optional(),
  })
  .superRefine((p, ctx) => {
    const counts = (p.milestones ?? []).map((m) => m.count);
    if (new Set(counts).size !== counts.length) ctx.addIssue({ code: "custom", message: "Two rewards have the same number of referrals.", path: ["milestones"] });
  });

async function formOf(env: Env, pub: PublicationRow) {
  if (!pub.form_id) return null;
  const f = await env.DB.prepare("SELECT id, config, double_optin FROM forms WHERE id = ? AND account_id = ?").bind(pub.form_id, pub.account_id).first<{ id: string; config: string; double_optin: number }>();
  return f ? { ...f, cfg: JSON.parse(f.config) as FormConfig } : null;
}

async function programView(env: Env, pub: PublicationRow) {
  const prog = await env.DB.prepare("SELECT * FROM referral_programs WHERE publication_id = ?").bind(pub.id).first<{ enabled: number; milestones: string; from_addr: string | null; notify_each: number; updated_at: number }>();
  const f = await formOf(env, pub);
  const stats = await env.DB.prepare(
    `SELECT COUNT(DISTINCT referrer_email) AS referrers, SUM(status = 'confirmed') AS confirmed, SUM(status = 'rejected') AS rejected FROM referrals WHERE publication_id = ?`,
  ).bind(pub.id).first<{ referrers: number; confirmed: number | null; rejected: number | null }>();
  const top = await env.DB.prepare(
    `SELECT r.referrer_email AS email, COUNT(*) AS count FROM referrals r JOIN contacts c ON c.audience_id = ? AND c.email = r.referred_email AND c.unsubscribed = 0
      WHERE r.publication_id = ? AND r.status = 'confirmed' GROUP BY r.referrer_email ORDER BY count DESC, MIN(r.created_at) LIMIT 20`,
  ).bind(pub.audience_id, pub.id).all<{ email: string; count: number }>();
  const rewards = await env.DB.prepare("SELECT email, milestone, name, kind, status, created_at, fulfilled_at FROM referral_rewards WHERE publication_id = ? ORDER BY (status = 'pending') DESC, created_at DESC LIMIT 100").bind(pub.id).all();
  const root = siteUrl(env, pub);
  return {
    object: "referral_program",
    publication_id: pub.id,
    enabled: !!prog?.enabled,
    milestones: parseMilestones(prog?.milestones),
    from: prog?.from_addr ?? f?.cfg.from ?? null,
    notify_each: prog ? !!prog.notify_each : true,
    double_optin: !!f?.double_optin,
    stats: { referrers: stats?.referrers ?? 0, confirmed: stats?.confirmed ?? 0, rejected: stats?.rejected ?? 0 },
    top: top.results,
    rewards: rewards.results,
    merge_tags: ["{{referral_url}}", "{{referral_hub_url}}", "{{referral_count}}", "{{referral_next_reward}}", "{{referral_next_left}}"],
    example_link: `${root}/?ref=abc123`,
  };
}

export const growthPublications = new Hono<AppEnv>();

growthPublications.get("/:id/referral", async (c) => c.json(await programView(c.env, await ownPub(c.env, c.req.param("id"), c.get("principal").accountId))));

growthPublications.put("/:id/referral", async (c) => {
  const p = c.get("principal");
  const pub = await ownPub(c.env, c.req.param("id"), p.accountId);
  const body_ = await body(c.req.raw, programSchema);
  const f = await formOf(c.env, pub);
  // Fields left out keep their current value (sending only {"enabled": false} must not erase the rewards).
  const cur = await programFor(c.env, pub.id);
  const d = {
    enabled: body_.enabled ?? !!cur?.enabled,
    milestones: body_.milestones ?? parseMilestones(cur?.milestones),
    notify_each: body_.notify_each ?? (cur ? !!cur.notify_each : true),
  };
  const from = body_.from || cur?.from_addr || f?.cfg.from || null;
  if (d.enabled) {
    if (!from) throw errors.validation("Choose the sender (an address on one of your verified domains). Rewards and the confirmation e-mail go out from it.");
    if (!d.milestones.length) throw errors.validation("Add at least one reward.");
    await assertSender(c.env, p.accountId, from);
    // Referrals only count after the friend confirms the e-mail, so the website form must ask for confirmation.
    if (f && (!f.double_optin || f.cfg.from !== from)) {
      const cfg = { ...f.cfg, from };
      await c.env.DB.prepare("UPDATE forms SET config = ?, double_optin = 1, updated_at = ? WHERE id = ?").bind(JSON.stringify(cfg), Date.now(), f.id).run();
    }
  } else if (from) await assertSender(c.env, p.accountId, from);
  await c.env.DB.prepare(
    `INSERT INTO referral_programs (publication_id, account_id, enabled, milestones, from_addr, notify_each, updated_at) VALUES (?1,?2,?3,?4,?5,?6,?7)
     ON CONFLICT(publication_id) DO UPDATE SET enabled = ?3, milestones = ?4, from_addr = ?5, notify_each = ?6, updated_at = ?7`,
  ).bind(pub.id, p.accountId, d.enabled ? 1 : 0, JSON.stringify([...d.milestones].sort((a, b) => a.count - b.count)), from, d.notify_each ? 1 : 0, Date.now()).run();
  return c.json(await programView(c.env, pub));
});

growthPublications.post("/:id/referral/rewards/fulfill", async (c) => {
  const pub = await ownPub(c.env, c.req.param("id"), c.get("principal").accountId);
  const d = await body(c.req.raw, z.object({ email: z.email().transform((e) => e.toLowerCase()), milestone: z.number().int().min(1), fulfilled: z.boolean().optional() }));
  const done = d.fulfilled !== false;
  const r = await c.env.DB.prepare("UPDATE referral_rewards SET status = ?, fulfilled_at = ? WHERE publication_id = ? AND email = ? AND milestone = ?")
    .bind(done ? "fulfilled" : "pending", done ? Date.now() : null, pub.id, d.email, d.milestone).run();
  if (!r.meta.changes) throw errors.notFound("Reward");
  return c.json(await programView(c.env, pub));
});

// ---------------------------------------------------------------- recommendations

type Visible = PublicationRow & { plan: string; account_status: string };
const isVisible = (p: Visible | null): p is Visible => !!p && p.status === "active" && p.account_status === "active" && planOf(p.plan).canSend && !!p.form_id;
const PUB_SQL = "SELECT p.*, a.plan AS plan, a.status AS account_status FROM publications p JOIN accounts a ON a.id = p.account_id";
const card = (env: Env, p: PublicationRow) => ({ id: p.id, name: p.name, tagline: p.tagline, logo_url: p.logo_url, url: siteUrl(env, p) });

/** Finds a public newsletter by its NovaMail address, its own domain or its short name. */
async function findPublication(env: Env, target: string): Promise<Visible | null> {
  const t = target.trim();
  let host = "";
  let slug = "";
  try {
    const u = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`);
    host = u.hostname.toLowerCase();
    slug = u.pathname.match(/^\/n\/([a-z0-9-]+)/)?.[1] ?? "";
  } catch {
    /* plain name */
  }
  if (!slug && /^[a-z0-9-]{1,80}$/.test(t)) slug = t;
  const appHost = new URL(env.APP_URL ?? "https://novaemail.online").hostname;
  if (slug) {
    const p = await env.DB.prepare(`${PUB_SQL} WHERE p.slug = ?`).bind(slug).first<Visible>();
    if (p) return p;
  }
  if (host && host !== appHost && host.includes(".")) {
    const p = await env.DB.prepare(`${PUB_SQL} WHERE p.custom_domain = ? AND p.domain_status = 'active'`).bind(host.replace(/^www\./, "")).first<Visible>()
      ?? await env.DB.prepare(`${PUB_SQL} WHERE p.custom_domain = ? AND p.domain_status = 'active'`).bind(host).first<Visible>();
    if (p) return p;
  }
  return null;
}

async function recommendationsView(env: Env, pub: PublicationRow) {
  const items = await env.DB.prepare(
    `SELECT r.id, r.blurb, r.position, r.created_at, p.*, r.id AS rec_id,
            (SELECT COUNT(*) FROM recommendation_signups s WHERE s.recommendation_id = r.id AND s.status = 'confirmed') AS confirmed,
            (SELECT COUNT(*) FROM recommendation_signups s WHERE s.recommendation_id = r.id AND s.status = 'pending') AS pending
       FROM recommendations r JOIN publications p ON p.id = r.recommended_id WHERE r.publication_id = ? ORDER BY r.position, r.created_at`,
  ).bind(pub.id).all<PublicationRow & { rec_id: string; blurb: string | null; position: number; confirmed: number; pending: number }>();
  const received = await env.DB.prepare(
    `SELECT p.*, (SELECT COUNT(*) FROM recommendation_signups s WHERE s.recommendation_id = r.id AND s.status = 'confirmed') AS confirmed
       FROM recommendations r JOIN publications p ON p.id = r.publication_id WHERE r.recommended_id = ? ORDER BY confirmed DESC LIMIT 50`,
  ).bind(pub.id).all<PublicationRow & { confirmed: number }>();
  return {
    object: "list",
    data: items.results.map((r) => ({ id: r.rec_id, blurb: r.blurb, position: r.position, publication: card(env, r), signups: { confirmed: r.confirmed, pending: r.pending }, live: r.status === "active" })),
    received: received.results.map((r) => ({ publication: card(env, r), signups: r.confirmed })),
  };
}

growthPublications.get("/:id/recommendations", async (c) => c.json(await recommendationsView(c.env, await ownPub(c.env, c.req.param("id"), c.get("principal").accountId))));

/** Public newsletters on NovaMail that can be recommended (search by name). */
growthPublications.get("/:id/recommendations/directory", async (c) => {
  const pub = await ownPub(c.env, c.req.param("id"), c.get("principal").accountId);
  const q = (c.req.query("q") ?? "").trim().slice(0, 60);
  const like = `%${q.replace(/[%_]/g, "")}%`;
  const r = await c.env.DB.prepare(`${PUB_SQL} WHERE p.id != ? AND p.status = 'active' AND (p.name LIKE ? OR p.tagline LIKE ? OR p.slug LIKE ?) ORDER BY p.created_at DESC LIMIT 40`).bind(pub.id, like, like, like).all<Visible>();
  const taken = new Set((await c.env.DB.prepare("SELECT recommended_id FROM recommendations WHERE publication_id = ?").bind(pub.id).all<{ recommended_id: string }>()).results.map((x) => x.recommended_id));
  return c.json({ object: "list", data: r.results.filter(isVisible).slice(0, 20).map((p) => ({ ...card(c.env, p), recommended: taken.has(p.id), own: p.account_id === pub.account_id })) });
});

growthPublications.post("/:id/recommendations", async (c) => {
  const pub = await ownPub(c.env, c.req.param("id"), c.get("principal").accountId);
  const d = await body(c.req.raw, z.object({ target: z.string().trim().min(1).max(300), blurb: z.string().trim().max(200).optional() }));
  const target = await findPublication(c.env, d.target);
  if (!isVisible(target)) throw errors.validation("We couldn't find a public NovaMail newsletter at that address. Paste its website link (e.g. novaemail.online/n/name).");
  if (target.id === pub.id) throw errors.validation("A newsletter can't recommend itself.");
  const n = await c.env.DB.prepare("SELECT COUNT(*) AS n FROM recommendations WHERE publication_id = ?").bind(pub.id).first<{ n: number }>();
  if ((n?.n ?? 0) >= 10) throw errors.validation("You can recommend up to 10 newsletters. Remove one first.");
  const ins = await c.env.DB.prepare("INSERT OR IGNORE INTO recommendations (id, account_id, publication_id, recommended_id, blurb, position, created_at) VALUES (?,?,?,?,?,?,?)")
    .bind(`rec_${shortId(12)}`, pub.account_id, pub.id, target.id, d.blurb || null, n?.n ?? 0, Date.now()).run();
  if (!ins.meta.changes) throw errors.conflict("You already recommend this newsletter.");
  return c.json(await recommendationsView(c.env, pub), 201);
});

growthPublications.patch("/:id/recommendations/:rec", async (c) => {
  const pub = await ownPub(c.env, c.req.param("id"), c.get("principal").accountId);
  const d = await body(c.req.raw, z.object({ blurb: z.string().trim().max(200).nullable().optional(), position: z.number().int().min(0).max(100).optional() }));
  const cur = await c.env.DB.prepare("SELECT * FROM recommendations WHERE id = ? AND publication_id = ?").bind(c.req.param("rec"), pub.id).first<{ blurb: string | null; position: number }>();
  if (!cur) throw errors.notFound("Recommendation");
  await c.env.DB.prepare("UPDATE recommendations SET blurb = ?, position = ? WHERE id = ?").bind(d.blurb === undefined ? cur.blurb : d.blurb || null, d.position ?? cur.position, c.req.param("rec")).run();
  return c.json(await recommendationsView(c.env, pub));
});

growthPublications.delete("/:id/recommendations/:rec", async (c) => {
  const pub = await ownPub(c.env, c.req.param("id"), c.get("principal").accountId);
  const boost = await c.env.DB.prepare("SELECT 1 AS x FROM boosts WHERE rec_id = ? AND partner_pub_id = ? AND status IN ('active', 'filled')").bind(c.req.param("rec"), pub.id).first();
  if (boost) throw errors.conflict("This recommendation is part of a paid Boost. To stop it, end the Boost (Boosts → End); the part not delivered is refunded.");
  const r = await c.env.DB.prepare("DELETE FROM recommendations WHERE id = ? AND publication_id = ?").bind(c.req.param("rec"), pub.id).run();
  if (!r.meta.changes) throw errors.notFound("Recommendation");
  return c.json(await recommendationsView(c.env, pub));
});

// ---------------------------------------------------------------- polls & surveys

const questionSchema = z
  .object({
    id: z.string().regex(/^q\d{1,2}$/).optional(),
    type: z.enum(["choice", "text"]),
    label: z.string().trim().min(1).max(300),
    options: z.array(z.string().trim().min(1).max(120)).max(10).optional(),
    required: z.boolean().optional(),
  })
  .superRefine((q, ctx) => {
    if (q.type === "choice" && (q.options?.length ?? 0) < 2) ctx.addIssue({ code: "custom", message: `"${q.label}": give at least 2 options.`, path: ["options"] });
  });
const pollFields = {
  title: z.string().trim().min(1).max(200),
  questions: z.array(questionSchema).min(1).max(10),
  publication_id: z.string().max(64).nullable(),
  thank_you: z.string().trim().max(300).nullable(),
  tag_voters: z.boolean(),
  show_results: z.boolean(),
  status: z.enum(["open", "closed"]),
};
const pollCreate = z.object({ ...pollFields, publication_id: pollFields.publication_id.optional(), thank_you: pollFields.thank_you.optional(), tag_voters: pollFields.tag_voters.optional(), show_results: pollFields.show_results.optional(), status: pollFields.status.optional() });
const pollPatch = z.object(pollFields).partial();

const withIds = (qs: z.infer<typeof questionSchema>[]) => qs.map((q, i) => ({ id: `q${i + 1}`, type: q.type, label: q.label, ...(q.type === "choice" ? { options: q.options } : {}), ...(q.required ? { required: true } : {}) }));

async function ownPoll(env: Env, id: string, accountId: string) {
  const p = await env.DB.prepare("SELECT * FROM polls WHERE id = ? AND account_id = ?").bind(id, accountId).first<PollRow>();
  if (!p) throw errors.notFound("Poll");
  return p;
}

function pollPublic(env: Env, p: PollRow) {
  const qs = parseQuestions(p.questions);
  return {
    object: "poll",
    id: p.id,
    title: p.title,
    kind: qs.length > 1 ? "survey" : "poll",
    questions: qs,
    publication_id: p.publication_id,
    thank_you: p.thank_you,
    tag_voters: !!p.tag_voters,
    show_results: !!p.show_results,
    status: p.status,
    responses: p.responses,
    merge_tag: `{{poll:${p.id}}}`,
    url: `${env.PUBLIC_URL.replace(/\/$/, "")}/g/poll/${p.id}`,
    created_at: p.created_at,
    updated_at: p.updated_at,
  };
}

export const polls = new Hono<AppEnv>();

polls.get("/", async (c) => {
  const r = await c.env.DB.prepare("SELECT * FROM polls WHERE account_id = ? ORDER BY created_at DESC LIMIT 200").bind(c.get("principal").accountId).all<PollRow>();
  return c.json({ object: "list", data: r.results.map((p) => pollPublic(c.env, p)) });
});

polls.post("/", async (c) => {
  const p = c.get("principal");
  const d = await body(c.req.raw, pollCreate);
  if (d.publication_id) await ownPub(c.env, d.publication_id, p.accountId);
  const id = `poll_${shortId(10)}`;
  const now = Date.now();
  await c.env.DB.prepare("INSERT INTO polls (id, account_id, publication_id, title, questions, thank_you, tag_voters, show_results, status, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)")
    .bind(id, p.accountId, d.publication_id ?? null, d.title, JSON.stringify(withIds(d.questions)), d.thank_you ?? null, d.tag_voters === false ? 0 : 1, d.show_results === false ? 0 : 1, d.status ?? "open", now, now)
    .run();
  return c.json(pollPublic(c.env, await ownPoll(c.env, id, p.accountId)), 201);
});

polls.get("/:id", async (c) => {
  const poll = await ownPoll(c.env, c.req.param("id"), c.get("principal").accountId);
  return c.json({ ...pollPublic(c.env, poll), results: await pollResults(c.env, poll) });
});

polls.patch("/:id", async (c) => {
  const p = c.get("principal");
  const cur = await ownPoll(c.env, c.req.param("id"), p.accountId);
  const d = await body(c.req.raw, pollPatch);
  if (d.publication_id) await ownPub(c.env, d.publication_id, p.accountId);
  let questions = cur.questions;
  if (d.questions) {
    const next = withIds(d.questions);
    const shape = (qs: { type: string; options?: string[] }[]) => qs.map((q) => `${q.type}:${q.options?.length ?? 0}`).join("|");
    // Answers are stored by position, so once people answered, only the wording can change.
    if (cur.responses > 0 && shape(next) !== shape(parseQuestions(cur.questions))) throw errors.validation("People already answered: you can fix the wording, but not add or remove questions or options. Create a new poll instead.");
    questions = JSON.stringify(next);
  }
  await c.env.DB.prepare("UPDATE polls SET title = ?, questions = ?, publication_id = ?, thank_you = ?, tag_voters = ?, show_results = ?, status = ?, updated_at = ? WHERE id = ?")
    .bind(
      d.title ?? cur.title,
      questions,
      d.publication_id === undefined ? cur.publication_id : d.publication_id,
      d.thank_you === undefined ? cur.thank_you : d.thank_you || null,
      d.tag_voters === undefined ? cur.tag_voters : d.tag_voters ? 1 : 0,
      d.show_results === undefined ? cur.show_results : d.show_results ? 1 : 0,
      d.status ?? cur.status,
      Date.now(),
      cur.id,
    )
    .run();
  const poll = await ownPoll(c.env, cur.id, p.accountId);
  return c.json({ ...pollPublic(c.env, poll), results: await pollResults(c.env, poll) });
});

polls.delete("/:id", async (c) => {
  const poll = await ownPoll(c.env, c.req.param("id"), c.get("principal").accountId);
  await c.env.DB.batch([c.env.DB.prepare("DELETE FROM poll_responses WHERE poll_id = ?").bind(poll.id), c.env.DB.prepare("DELETE FROM polls WHERE id = ?").bind(poll.id)]);
  return c.json({ object: "poll", id: poll.id, deleted: true });
});

/** Every answer, newest first (JSON pages or a CSV file with ?format=csv). */
polls.get("/:id/responses", async (c) => {
  const poll = await ownPoll(c.env, c.req.param("id"), c.get("principal").accountId);
  const qs = parseQuestions(poll.questions);
  const csv = c.req.query("format") === "csv";
  const limit = csv ? 50000 : Math.min(500, Math.max(1, parseInt(c.req.query("limit") ?? "100", 10) || 100));
  const before = parseInt(c.req.query("before") ?? "", 10);
  const r = await c.env.DB.prepare(`SELECT voter, email, answers, source, created_at, updated_at FROM poll_responses WHERE poll_id = ?${Number.isFinite(before) ? " AND updated_at < ?" : ""} ORDER BY updated_at DESC LIMIT ?`)
    .bind(...(Number.isFinite(before) ? [poll.id, before, limit] : [poll.id, limit]))
    .all<{ voter: string; email: string | null; answers: string; source: string | null; created_at: number; updated_at: number }>();
  const rows = r.results.map((x) => {
    const a = JSON.parse(x.answers) as Record<string, string | number>;
    return { email: x.email, source: x.source, answered_at: new Date(x.updated_at).toISOString(), answers: Object.fromEntries(qs.map((q) => [q.id, a[q.id] === undefined ? null : q.type === "choice" ? q.options![a[q.id] as number] ?? null : a[q.id]])) };
  });
  if (!csv) return c.json({ object: "list", questions: qs, data: rows, next_before: r.results.length === limit ? r.results.at(-1)!.updated_at : null });
  const cell = (v: unknown) => {
    const s = v == null ? "" : String(v);
    return /[",\n;]/.test(s) || /^[=+\-@]/.test(s) ? `"${s.replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"` : s;
  };
  const lines = [["email", "source", "answered_at", ...qs.map((q) => q.label)].map(cell).join(","), ...rows.map((x) => [x.email ?? "(website)", x.source ?? "", x.answered_at, ...qs.map((q) => x.answers[q.id])].map(cell).join(","))];
  return new Response(`﻿${lines.join("\n")}\n`, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="${poll.id}.csv"` } });
});
