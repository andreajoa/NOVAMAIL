// Public open-pixel, click-redirect and lightweight first-party Site & Event Tracking (/t/site.js, /t/site).
import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv, Env } from "../env";
import { sha256Hex } from "../lib/crypto";
import { PIXEL, readTrackToken } from "../lib/tracking";
import { enqueueCustomerEvent } from "../lib/webhooks";
import { emit } from "../lib/events";
import { onPageVisited } from "./funnels";

const RANK: Record<string, number> = { queued: 0, delayed: 1, held: 1, delivered: 2, opened: 3, clicked: 4, bounced: 5, complained: 6 };

// Security scanners (Microsoft Safe Links, Proofpoint, Mimecast, Barracuda…) and scripts fetch every
// link before the person does. Their hits are kept (flagged) but never count as engagement.
const SCANNER = /(bot|crawler|spider|scan|barracuda|proofpoint|mimecast|forcepoint|symantec|messagelabs|trend ?micro|fortinet|sophos|ironport|cisco|safelinks|python|curl|wget|go-http|okhttp|java\/|headless|phantom|slurp|preview|monitor|check)/i;
const SCAN_WINDOW_MS = 10_000; // nobody reads and clicks within 10 s of the send

/** 0 = person, 1 = scanner/bot, 2 = privacy proxy (Apple Mail Privacy Protection prefetch). */
export function classify(ua: string, msSinceSend: number, kind: "open" | "click"): 0 | 1 | 2 {
  if (!ua || SCANNER.test(ua)) return 1;
  if (kind === "click" && msSinceSend < SCAN_WINDOW_MS) return 1;
  if (kind === "open" && ua.trim() === "Mozilla/5.0") return 2; // Apple's proxy sends a bare UA
  return 0;
}

async function record(env: Env, emailId: string, type: "email.opened" | "email.clicked", eventId: string, data: Record<string, unknown>, ua: string) {
  const em = await env.DB.prepare("SELECT id, account_id, last_event, from_addr, to_addrs, subject, created_at FROM emails WHERE id = ?").bind(emailId).first<Record<string, string> & { created_at: number }>();
  if (!em) return;
  const machine = classify(ua, Date.now() - em.created_at, type === "email.opened" ? "open" : "click");
  // Machine hits get their own ids so the person's real open/click is still recorded later.
  const id = machine === 1 ? `m${eventId}` : eventId;
  const ins = await env.DB.prepare("INSERT OR IGNORE INTO email_events (id, email_id, account_id, type, recipient, data, created_at, machine) VALUES (?,?,?,?,?,?,?,?)")
    .bind(id, em.id, em.account_id, type, JSON.parse(em.to_addrs!)[0] ?? null, JSON.stringify({ ...data, userAgent: ua.slice(0, 200) }), Date.now(), machine)
    .run();
  if (!ins.meta.changes || machine === 1) return; // already counted, or a scanner
  const next = type === "email.opened" ? "opened" : "clicked";
  if ((RANK[next] ?? 0) > (RANK[em.last_event!] ?? 0) && em.last_event !== "bounced" && em.last_event !== "complained") {
    await env.DB.prepare("UPDATE emails SET last_event = ? WHERE id = ?").bind(next, em.id).run();
  }
  await enqueueCustomerEvent(env, em.account_id!, type, { email_id: em.id, from: em.from_addr, to: JSON.parse(em.to_addrs!), subject: em.subject, ...data });
}

export const track = new Hono<AppEnv>();

track.get("/o/:token", async (c) => {
  const t = await readTrackToken(c.env, c.req.param("token").replace(/\.gif$/, ""));
  if (t) c.executionCtx.waitUntil(record(c.env, t.e, "email.opened", `open:${t.e}`, {}, c.req.header("user-agent") ?? ""));
  return new Response(PIXEL, { headers: { "content-type": "image/gif", "cache-control": "no-store, max-age=0", "x-content-type-options": "nosniff" } });
});

track.get("/c/:token", async (c) => {
  const t = await readTrackToken(c.env, c.req.param("token"));
  if (!t?.u || !/^https?:\/\//i.test(t.u)) return c.text("Link expired or invalid.", 404);
  const ua = c.req.header("user-agent") ?? "";
  // A click implies an open; one click event per link per email.
  c.executionCtx.waitUntil(
    (async () => {
      await record(c.env, t.e, "email.opened", `open:${t.e}`, {}, ua);
      await record(c.env, t.e, "email.clicked", `click:${t.e}:${(await sha256Hex(t.u!)).slice(0, 16)}`, { click: { link: t.u } }, ua);
    })(),
  );
  return c.redirect(t.u, 302);
});

// ---------------- Lightweight Site & Event Tracking (ActiveCampaign Site Tracking parity) ----------------

track.get("/site.js", (c) => {
  const acc = (c.req.query("a") ?? "").replace(/[^A-Za-z0-9_-]/g, "");
  const base = c.env.PUBLIC_URL;
  const js = `(function(){var B=${JSON.stringify(base)},s=document.currentScript,A=${JSON.stringify(acc)}||(s&&s.getAttribute("data-account"))||"";if(!A)return;
function getE(){try{var q=new URLSearchParams(location.search).get("nm_email");if(q&&q.indexOf("@")>0){localStorage.setItem("nm_e",q.trim().toLowerCase());return q.trim().toLowerCase()}return localStorage.getItem("nm_e")||""}catch(e){return""}}
function send(ev,d){var em=getE();if(!em)return;var p=JSON.stringify({account_id:A,email:em,event:ev||"page_visit",url:location.href,data:d||{}});try{if(navigator.sendBeacon)navigator.sendBeacon(B+"/t/site",new Blob([p],{type:"application/json"}));else fetch(B+"/t/site",{method:"POST",headers:{"content-type":"application/json"},body:p,keepalive:true})}catch(e){}}
window.novamail={identify:function(e){if(e&&e.indexOf("@")>0){try{localStorage.setItem("nm_e",e.trim().toLowerCase())}catch(x){}send("page_visit")}},track:function(ev,d){send(ev,d)},page:function(){send("page_visit")}};
if(getE())send("page_visit");})();`;
  return c.body(js, 200, { "content-type": "application/javascript; charset=utf-8", "cache-control": "public, max-age=3600" });
});

const siteSchema = z.object({
  account_id: z.string().min(4).max(64),
  email: z.email().max(254).transform((e) => e.trim().toLowerCase()),
  event: z.string().min(1).max(60).default("page_visit"),
  url: z.string().max(500).optional(),
  data: z.record(z.string().max(40), z.union([z.string().max(200), z.number(), z.boolean()])).optional(),
});

track.post("/site", async (c) => {
  const b = siteSchema.safeParse(await c.req.json().catch(() => null));
  if (!b.success) return c.json({ ok: false }, 422);
  const ip = c.req.header("cf-connecting-ip") ?? "0.0.0.0";
  const w = Math.floor(Date.now() / 60_000);
  const rl = await c.env.DB.prepare("INSERT INTO rate_limits (key_id, window, count) VALUES (?,?,1) ON CONFLICT(key_id, window) DO UPDATE SET count = count + 1 RETURNING count")
    .bind(`site:${ip}:${b.data.account_id}`, w)
    .first<{ count: number }>();
  if ((rl?.count ?? 0) > 60) return c.json({ ok: false }, 429);

  // Only record site activity for opted-in contacts that already exist in this account.
  const known = await c.env.DB.prepare("SELECT 1 AS x FROM contacts WHERE account_id = ? AND email = ? AND unsubscribed = 0 LIMIT 1")
    .bind(b.data.account_id, b.data.email)
    .first();
  if (!known) return c.body(null, 204);

  const now = Date.now();
  const actType = b.data.event === "page_visit" ? "page_visit" : `event:${b.data.event}`;
  await c.env.DB.prepare("INSERT INTO activities (account_id, email, type, data, created_at) VALUES (?,?,?,?,?)")
    .bind(b.data.account_id, b.data.email, actType, JSON.stringify({ event: b.data.event, url: b.data.url ?? null, ...(b.data.data ?? {}) }), now)
    .run();
  c.executionCtx.waitUntil(
    (async () => {
      await emit(c.env, b.data.account_id, "contact.page_visited", { email: b.data.email, event: b.data.event, url: b.data.url ?? null });
      if (b.data.url) await onPageVisited(c.env, b.data.account_id, b.data.email, b.data.url);
    })(),
  );
  return c.body(null, 204);
});
