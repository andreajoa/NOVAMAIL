// AI assistant (Cloudflare Workers AI): full email drafts as editor blocks, subject lines +
// preheaders, rewrites, and ActiveCampaign-style Prompt-to-Funnel builder (graph + templates).
import { DEFAULT_THEME, validateGraph, type FunnelEdge, type FunnelGraph, type FunnelNode } from "@novamail/email";
import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv, Env } from "../env";
import { prefixedId } from "../lib/crypto";
import { ApiError, errors, zodMessage } from "../lib/http";
import { isUnlimited, planOf } from "../lib/plans";
import { buildTemplate } from "./templates";

export const AI_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
const DAILY = { free: 15, paid: 200 };

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
/** Plain text → safe HTML paragraph (only **bold** survives, as <strong>). */
const para = (s: string) => esc(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\{\{\s*(first_name|last_name|email|company)\s*\}\}/g, "{{$1}}");
const uid = () => Math.random().toString(36).slice(2, 10);

async function quota(env: Env, accountId: string) {
  const a = await env.DB.prepare("SELECT plan FROM accounts WHERE id = ?").bind(accountId).first<{ plan: string }>();
  const plan = planOf(a?.plan ?? "free");
  if (isUnlimited(plan)) return;
  const limit = plan.id === "free" ? DAILY.free : DAILY.paid;
  const w = Math.floor(Date.now() / 86_400_000);
  const r = await env.DB.prepare("INSERT INTO rate_limits (key_id, window, count) VALUES (?,?,1) ON CONFLICT(key_id, window) DO UPDATE SET count = count + 1 RETURNING count").bind(`ai:${accountId}`, w).first<{ count: number }>();
  if ((r?.count ?? 0) > limit) throw errors.quota(`Daily AI limit reached (${limit}/day on your plan).`);
}

/** Runs the model and returns parsed JSON (tolerates prose around the object). */
export async function askJson<T>(env: Env, system: string, user: string, maxTokens = 900): Promise<T> {
  if (!env.AI) throw new ApiError(503, "ai_unavailable", "AI is not available right now.");
  let out: any;
  try {
    out = await env.AI.run(AI_MODEL, { messages: [{ role: "system", content: system }, { role: "user", content: user }], max_tokens: maxTokens, temperature: 0.7, response_format: { type: "json_object" } });
  } catch (e) {
    throw new ApiError(503, "ai_unavailable", `AI is busy — try again in a moment. (${String(e).slice(0, 80)})`);
  }
  const raw = out?.response;
  if (raw && typeof raw === "object") return raw as T;
  const text = String(raw ?? "");
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) throw new ApiError(502, "ai_bad_output", "The AI returned an unexpected answer. Try again.");
  try { return JSON.parse(m[0]) as T; } catch { throw new ApiError(502, "ai_bad_output", "The AI returned an unexpected answer. Try again."); }
}

const RULES = `Rules: write like a skilled human copywriter for small businesses. Concrete, specific, warm, no hype words ("revolutionary", "game-changer"), no ALL CAPS, at most one emoji per subject, never invent prices, discounts, dates or facts that are not in the brief. Avoid spam triggers ("free!!!", "act now", "$$$"). You may use {{first_name}} once for personalization.`;
const lang = (l?: string) => (l ? `Write in ${l}.` : "Write in the same language as the brief.");

export const ai = new Hono<AppEnv>();

ai.post("/write", async (c) => {
  const p = c.get("principal");
  const b = z.object({ brief: z.string().min(5).max(2000), tone: z.enum(["friendly", "professional", "playful", "urgent", "luxury"]).default("friendly"), language: z.string().max(30).optional(), cta_url: z.string().url().startsWith("https://").optional() }).safeParse(await c.req.json().catch(() => null));
  if (!b.success) throw errors.validation(zodMessage(b.error));
  await quota(c.env, p.accountId);
  const r = await askJson<{ subject?: string; preheader?: string; headline?: string; paragraphs?: string[]; cta?: string; ps?: string }>(
    c.env,
    `You write marketing emails. ${RULES} Tone: ${b.data.tone}. ${lang(b.data.language)} Return ONLY JSON: {"subject": string (max 60 chars), "preheader": string (max 90 chars, complements the subject), "headline": string (max 70 chars), "paragraphs": string[] (2-3 paragraphs of 25-60 words each: open with the reader's situation, then what's new and why it matters, then what to do), "cta": string (2-4 words, starts with a verb), "ps": string (a one-line P.S. ONLY if it restates a fact that is literally in the brief; otherwise "")}. Every claim must come from the brief — no guarantees, prices, trials, "no credit card", shipping or deadlines unless the brief says so.`,
    `Brief: ${b.data.brief}`,
  );
  const blocks = [
    r.headline && { id: uid(), type: "heading", text: String(r.headline).slice(0, 120) },
    ...(Array.isArray(r.paragraphs) ? r.paragraphs.slice(0, 5) : []).map((t) => ({ id: uid(), type: "text", html: `<p>${para(String(t).slice(0, 800))}</p>` })),
    r.cta && { id: uid(), type: "button", text: String(r.cta).slice(0, 40), href: b.data.cta_url ?? "https://" },
    r.ps && { id: uid(), type: "text", html: `<p><em>P.S. ${para(String(r.ps).replace(/^P\.?S\.?:?\s*/i, "").slice(0, 300))}</em></p>` },
  ].filter(Boolean);
  if (!blocks.length) throw new ApiError(502, "ai_bad_output", "The AI returned an empty draft. Try a more detailed brief.");
  return c.json({ object: "ai_draft", subject: String(r.subject ?? "").slice(0, 120), preheader: String(r.preheader ?? "").slice(0, 150), blocks });
});

ai.post("/subjects", async (c) => {
  const p = c.get("principal");
  const b = z.object({ brief: z.string().min(3).max(4000), n: z.number().int().min(2).max(6).default(5), language: z.string().max(30).optional(), current: z.string().max(200).optional() }).safeParse(await c.req.json().catch(() => null));
  if (!b.success) throw errors.validation(zodMessage(b.error));
  await quota(c.env, p.accountId);
  const brief = b.data.brief.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").slice(0, 2500);
  const r = await askJson<{ subjects?: { subject: string; preheader?: string; angle?: string }[] }>(
    c.env,
    `You write email subject lines that get opened. ${RULES} ${lang(b.data.language)} Give ${b.data.n} clearly different angles (curiosity, benefit, urgency without hype, personal, question, number). Max 55 characters each. Return ONLY JSON: {"subjects":[{"subject": string, "preheader": string (max 90 chars), "angle": string (one word)}]}.`,
    `${b.data.current ? `Current subject: ${b.data.current}\n` : ""}Email content: ${brief}`,
    600,
  );
  const list = (r.subjects ?? []).filter((x) => x?.subject).slice(0, b.data.n).map((x) => ({ subject: String(x.subject).slice(0, 120), preheader: String(x.preheader ?? "").slice(0, 150), angle: String(x.angle ?? "").slice(0, 20) }));
  if (!list.length) throw new ApiError(502, "ai_bad_output", "No subject lines came back. Try again.");
  return c.json({ object: "ai_subjects", subjects: list });
});

ai.post("/rewrite", async (c) => {
  const p = c.get("principal");
  const b = z.object({ text: z.string().min(1).max(4000), action: z.enum(["shorter", "longer", "friendlier", "more_professional", "more_urgent", "fix_grammar", "translate"]), language: z.string().max(30).optional() }).safeParse(await c.req.json().catch(() => null));
  if (!b.success) throw errors.validation(zodMessage(b.error));
  if (b.data.action === "translate" && !b.data.language) throw errors.validation("`language` is required to translate.");
  await quota(c.env, p.accountId);
  const what = { shorter: "Make it about 40% shorter, same meaning.", longer: "Expand it a little with one concrete detail from the text itself (invent nothing).", friendlier: "Make it warmer and more conversational.", more_professional: "Make it more polished and professional.", more_urgent: "Add gentle urgency without hype or invented deadlines.", fix_grammar: "Fix grammar, spelling and punctuation only.", translate: `Translate it to ${b.data.language}, natural and idiomatic.` }[b.data.action];
  const plain = b.data.text.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  const r = await askJson<{ text?: string }>(c.env, `You edit marketing email copy. ${RULES} ${what} Keep {{merge_tags}} unchanged. Return ONLY JSON: {"text": string}.`, plain, 700);
  if (!r.text) throw new ApiError(502, "ai_bad_output", "The AI returned an empty answer. Try again.");
  return c.json({ object: "ai_rewrite", text: String(r.text).slice(0, 6000), html: `<p>${para(String(r.text).slice(0, 6000))}</p>` });
});

/** Prompt-to-Funnel Builder: turns a plain-English/Portuguese goal into real email templates + a visual node automation. */
ai.post("/funnel", async (c) => {
  const p = c.get("principal");
  const b = z.object({
    brief: z.string().min(8).max(2000),
    audience_id: z.string().max(64).optional(),
    from: z.string().max(320).optional(),
    cta_url: z.string().url().startsWith("https://").optional(),
    language: z.string().max(30).optional(),
  }).safeParse(await c.req.json().catch(() => null));
  if (!b.success) throw errors.validation(zodMessage(b.error));
  await quota(c.env, p.accountId);

  type AiFunnelStep = { name?: string; wait_hours?: number; subject?: string; preheader?: string; headline?: string; paragraphs?: string[]; cta?: string };
  const r = await askJson<{
    funnel_name?: string;
    trigger?: "audience" | "tag" | "order" | "form";
    trigger_tag?: string;
    allow_reentry?: boolean;
    exit_tag?: string;
    branch_on_click?: boolean;
    steps?: AiFunnelStep[];
  }>(
    c.env,
    `You design high-converting automated email funnels. ${RULES} ${lang(b.data.language)} Return ONLY JSON:
{"funnel_name": string (max 60 chars), "trigger": "audience" | "tag" | "order" | "form", "trigger_tag": string (lowercase slug if trigger is "tag", e.g. "cart-abandoned" or "pix-pending"), "allow_reentry": boolean (true for cart/order/billing), "exit_tag": string (optional goal tag that stops the funnel, e.g. "purchased"), "branch_on_click": boolean (true if last step should check whether previous email was clicked), "steps": [{"name": string, "wait_hours": number (0 for first step, 1-168 for later steps), "subject": string, "preheader": string, "headline": string, "paragraphs": string[] (2 concise paragraphs), "cta": string}]} (2 to 4 steps).`,
    `Goal: ${b.data.brief}`,
    1400,
  );

  const rawSteps = (Array.isArray(r.steps) ? r.steps : []).filter((s) => s?.subject || s?.headline).slice(0, 4);
  if (!rawSteps.length) throw new ApiError(502, "ai_bad_output", "The AI could not build steps from that prompt. Try adding more detail.");

  // Resolve default sender & audience if available.
  let fromAddr = b.data.from?.trim() || "";
  if (!fromAddr) {
    const dom = await c.env.DB.prepare("SELECT name FROM domains WHERE account_id = ? AND status = 'verified' LIMIT 1").bind(p.accountId).first<{ name: string }>();
    fromAddr = dom ? `hello@${dom.name}` : "hello@example.com";
  }
  let audId = b.data.audience_id ?? "";
  if (!audId) {
    const aud = await c.env.DB.prepare("SELECT id FROM audiences WHERE account_id = ? ORDER BY created_at LIMIT 1").bind(p.accountId).first<{ id: string }>();
    audId = aud?.id ?? "";
  }

  const now = Date.now();
  const createdTemplates: string[] = [];
  for (const [idx, st] of rawSteps.entries()) {
    const tplName = String(st.name || `Step ${idx + 1}`).slice(0, 100);
    const subject = String(st.subject || tplName).slice(0, 120);
    const design = {
      version: 1 as const,
      preheader: String(st.preheader ?? "").slice(0, 150),
      theme: DEFAULT_THEME,
      blocks: [
        { id: uid(), type: "heading" as const, text: String(st.headline || subject).slice(0, 120) },
        ...(Array.isArray(st.paragraphs) ? st.paragraphs.slice(0, 3) : ["Hi {{first_name}},"]).map((txt) => ({
          id: uid(),
          type: "text" as const,
          html: `<p>${para(String(txt).slice(0, 700))}</p>`,
        })),
        { id: uid(), type: "button" as const, text: String(st.cta || "Learn more").slice(0, 40), href: b.data.cta_url ?? "https://example.com" },
        { id: uid(), type: "footer" as const, html: "You are receiving this email because you subscribed.", unsubscribe: true },
      ],
    };
    const built = buildTemplate({ name: tplName, design });
    const tid = prefixedId("tpl");
    await c.env.DB.prepare("INSERT INTO templates (id, account_id, name, subject, design, html, text, created_by, created_at, updated_at) VALUES (?,?,?,?,?,?,?, 'ai', ?, ?)")
      .bind(tid, p.accountId, tplName, subject, built.design, built.html, built.text, now + idx, now + idx)
      .run();
    createdTemplates.push(tid);
  }

  const trigKind = r.trigger === "tag" || r.trigger === "order" || r.trigger === "form" ? r.trigger : "audience";
  const trigTag = trigKind === "tag" ? (String(r.trigger_tag || "cart-abandoned").toLowerCase().replace(/[^a-z0-9_.:-]/g, "-").slice(0, 40) || "cart-abandoned") : undefined;
  const nodes: FunnelNode[] = [
    {
      id: "t",
      type: "trigger",
      x: 0,
      y: 0,
      data: { kind: trigKind, ...(trigKind === "audience" && audId ? { audience_id: audId } : {}), ...(trigTag ? { tag: trigTag } : {}) },
    },
  ];
  const edges: FunnelEdge[] = [];
  let prev = "t";
  let y = 0;

  createdTemplates.forEach((tid, idx) => {
    const waitHrs = Math.max(0, Math.min(720, Math.round(Number(rawSteps[idx]?.wait_hours ?? (idx === 0 ? 0 : 24)))));
    if (waitHrs > 0) {
      const wid = `w${idx}`;
      nodes.push({ id: wid, type: "wait", x: 0, y: (y += 140), data: { minutes: waitHrs * 60 } });
      edges.push({ id: `e_${prev}_${wid}`, from: prev, handle: "next", to: wid });
      prev = wid;
    }
    if (r.branch_on_click && idx === createdTemplates.length - 1 && idx > 0) {
      const cid = "cond_click";
      const tagId = "tag_engaged";
      const yesEnd = "end_yes";
      const eid = `e${idx}`;
      const noEnd = "end_no";
      nodes.push({ id: cid, type: "condition", x: 0, y: (y += 140), data: { kind: "clicked" } });
      edges.push({ id: `e_${prev}_${cid}`, from: prev, handle: "next", to: cid });
      nodes.push({ id: tagId, type: "tag", x: -160, y: y + 150, data: { action: "add", tag: "engaged" } });
      nodes.push({ id: yesEnd, type: "end", x: -160, y: y + 290, data: {} });
      edges.push({ id: `e_${cid}_${tagId}`, from: cid, handle: "yes", to: tagId });
      edges.push({ id: `e_${tagId}_${yesEnd}`, from: tagId, handle: "next", to: yesEnd });
      nodes.push({ id: eid, type: "email", x: 160, y: y + 150, data: { template_id: tid } });
      nodes.push({ id: noEnd, type: "end", x: 160, y: y + 290, data: {} });
      edges.push({ id: `e_${cid}_${eid}`, from: cid, handle: "no", to: eid });
      edges.push({ id: `e_${eid}_${noEnd}`, from: eid, handle: "next", to: noEnd });
      prev = "";
      return;
    }
    const eid = `e${idx}`;
    nodes.push({ id: eid, type: "email", x: 0, y: (y += 140), data: { template_id: tid } });
    edges.push({ id: `e_${prev}_${eid}`, from: prev, handle: "next", to: eid });
    prev = eid;
  });
  if (prev) {
    nodes.push({ id: "end", type: "end", x: 0, y: (y += 140), data: {} });
    edges.push({ id: `e_${prev}_end`, from: prev, handle: "next", to: "end" });
  }

  const exitTag = r.exit_tag ? String(r.exit_tag).toLowerCase().replace(/[^a-z0-9_.:-]/g, "-").slice(0, 40) : undefined;
  const graph: FunnelGraph = {
    version: 1,
    nodes,
    edges,
    ...(r.allow_reentry ? { allow_reentry: true } : {}),
    ...(exitTag ? { exit_tag: exitTag } : {}),
  };

  const fid = prefixedId("fn");
  const funnelName = String(r.funnel_name || "AI Funnel").slice(0, 100);
  await c.env.DB.prepare(
    "INSERT INTO funnels (id, account_id, name, trigger, audience_id, trigger_tag, trigger_ref, from_addr, reply_to, status, graph, created_by, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?, 'draft', ?, 'ai', ?, ?)",
  )
    .bind(fid, p.accountId, funnelName, trigKind, trigKind === "audience" ? (audId || null) : null, trigTag ?? null, null, fromAddr, null, JSON.stringify(graph), now, now)
    .run();

  return c.json({
    object: "funnel",
    id: fid,
    name: funnelName,
    templates_created: createdTemplates.length,
    issues: validateGraph(graph),
  }, 201);
});
