// Newsletter websites (beehiiv parity, phase 2) — dashboard/API side.
// A publication is a public site with the archive of web posts, custom pages and a link-in-bio page.
// Sign-ups go through a normal NovaMail form (bot protection, double opt-in, consent proof).
import { DEFAULT_FORM, sanitizeHtml, type FormConfig } from "@novamail/email";
import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv, Env } from "../env";
import { prefixedId } from "../lib/crypto";
import { ApiError, errors, zodMessage } from "../lib/http";
import { planOf } from "../lib/plans";
import { emailToWeb, excerpt, htmlToText, RESERVED_SLUGS, SLUG_RE, slugify, textToHtml, validHostname } from "../lib/webpost";
import { INDEXNOW_KEY } from "../site/index";
import { autoConfigureDns, extractRootDomain, inspectDomainDns, signDomainShareToken } from "../lib/dns-autoconfig";
import type { DnsRecord } from "../lib/postal";
import { layout, sendSystemEmail } from "../lib/system-mail";
import { autoSchema } from "./domains";
import { assertSender } from "./forms";
import { renderPollsForWeb } from "../lib/growth";

export interface PublicationRow {
  id: string;
  account_id: string;
  slug: string;
  name: string;
  tagline: string | null;
  description: string | null;
  language: string;
  logo_url: string | null;
  cover_url: string | null;
  accent: string;
  audience_id: string;
  form_id: string | null;
  links: string;
  socials: string;
  custom_domain: string | null;
  domain_status: string | null;
  domain_ref: string | null;
  domain_error: string | null;
  status: string;
  created_at: number;
  updated_at: number;
}

export interface PostRow {
  id: string;
  account_id: string;
  publication_id: string;
  kind: "post" | "page";
  slug: string;
  title: string;
  subtitle: string | null;
  cover_url: string | null;
  html: string;
  text: string | null;
  broadcast_id: string | null;
  status: "draft" | "published";
  /** Website access: everyone, or paid subscribers only (others see a preview and the upgrade box). */
  access: "free" | "paid";
  seo_title: string | null;
  seo_description: string | null;
  views: number;
  published_at: number | null;
  created_at: number;
  updated_at: number;
}

const httpsUrl = z.string().max(2000).regex(/^https:\/\//, "must start with https://");
const color = z.string().regex(/^#[0-9a-fA-F]{6}$/, "must be a hex color like #18181b");
const linkSchema = z.object({ label: z.string().min(1).max(80), url: z.string().max(2000).regex(/^(https:\/\/|mailto:|tel:)/, "must start with https://, mailto: or tel:") });
const socialsSchema = z.object({
  instagram: httpsUrl.optional(),
  x: httpsUrl.optional(),
  facebook: httpsUrl.optional(),
  linkedin: httpsUrl.optional(),
  youtube: httpsUrl.optional(),
  tiktok: httpsUrl.optional(),
  website: httpsUrl.optional(),
});

const pubInput = z.object({
  name: z.string().min(1).max(100),
  slug: z.string().max(80).optional(),
  tagline: z.string().max(200).optional().nullable(),
  description: z.string().max(2000).optional().nullable(),
  language: z.enum(["en", "pt-BR", "es"]).optional(),
  logo_url: httpsUrl.optional().nullable(),
  cover_url: httpsUrl.optional().nullable(),
  accent: color.optional(),
  audience_id: z.string().max(64).optional(),
  /** Sender used for the double opt-in confirmation email (must be on a verified domain). Without it, sign-ups are single opt-in with consent proof. */
  confirm_from: z.string().max(320).optional(),
  links: z.array(linkSchema).max(30).optional(),
  socials: socialsSchema.optional(),
});

const postInput = z
  .object({
    kind: z.enum(["post", "page"]).optional(),
    title: z.string().min(1).max(200),
    subtitle: z.string().max(300).optional().nullable(),
    slug: z.string().max(80).optional(),
    cover_url: httpsUrl.optional().nullable(),
    /** Body: one of html (any HTML, sanitized), text (simple writing format) or template_id / broadcast_id. */
    html: z.string().max(1_000_000).optional(),
    text: z.string().max(500_000).optional(),
    template_id: z.string().max(64).optional(),
    broadcast_id: z.string().max(64).optional(),
    status: z.enum(["draft", "published"]).optional(),
    access: z.enum(["free", "paid"]).optional(),
    /** Publish later: the post appears on the site only from this moment (ms or ISO date). */
    published_at: z.union([z.number().int(), z.iso.datetime({ offset: true })]).optional(),
    seo_title: z.string().max(70).optional().nullable(),
    seo_description: z.string().max(170).optional().nullable(),
  });

const T = {
  en: { title: (n: string) => `Subscribe to ${n}`, text: "Get every new edition in your inbox. Free, and you can unsubscribe anytime.", button: "Subscribe", success: "Thanks! You're subscribed.", successConfirm: "Almost there: check your inbox to confirm.", consent: "By subscribing you agree to receive emails from this newsletter. You can unsubscribe at any time." },
  "pt-BR": { title: (n: string) => `Assine ${n}`, text: "Receba cada nova edição no seu e-mail. É grátis e você sai quando quiser.", button: "Assinar", success: "Pronto! Sua assinatura está confirmada.", successConfirm: "Quase lá: confirme no seu e-mail.", consent: "Ao assinar, você concorda em receber e-mails desta newsletter. Você pode sair a qualquer momento." },
  es: { title: (n: string) => `Suscríbete a ${n}`, text: "Recibe cada nueva edición en tu correo. Es gratis y puedes darte de baja cuando quieras.", button: "Suscribirme", success: "¡Listo! Ya estás suscrito.", successConfirm: "Casi listo: revisa tu correo para confirmar.", consent: "Al suscribirte aceptas recibir correos de este boletín. Puedes darte de baja en cualquier momento." },
} as const;

/** Public base URL of a publication: its own domain when active, else novaemail.online/n/<slug>. */
export function siteUrl(env: Env, p: Pick<PublicationRow, "slug" | "custom_domain" | "domain_status">): string {
  if (p.custom_domain && p.domain_status === "active") return `https://${p.custom_domain}`;
  return `${(env.APP_URL ?? env.PUBLIC_URL).replace(/\/$/, "")}/n/${p.slug}`;
}

export function postUrl(env: Env, p: Pick<PublicationRow, "slug" | "custom_domain" | "domain_status">, post: Pick<PostRow, "kind" | "slug">) {
  return `${siteUrl(env, p)}/${post.kind === "page" ? "" : "p/"}${post.slug}`;
}

export function toPublic(env: Env, p: PublicationRow) {
  return {
    object: "publication",
    id: p.id,
    slug: p.slug,
    name: p.name,
    tagline: p.tagline,
    description: p.description,
    language: p.language,
    logo_url: p.logo_url,
    cover_url: p.cover_url,
    accent: p.accent,
    audience_id: p.audience_id,
    form_id: p.form_id,
    links: JSON.parse(p.links || "[]"),
    socials: JSON.parse(p.socials || "{}"),
    custom_domain: p.custom_domain,
    domain_status: p.domain_status,
    domain_error: p.domain_error,
    status: p.status,
    url: siteUrl(env, p),
    default_url: `${(env.APP_URL ?? env.PUBLIC_URL).replace(/\/$/, "")}/n/${p.slug}`,
    created_at: p.created_at,
    updated_at: p.updated_at,
  };
}

function postPublic(env: Env, pub: PublicationRow, r: PostRow, withBody = false) {
  const live = r.status === "published" && (r.published_at ?? 0) <= Date.now();
  return {
    object: r.kind,
    id: r.id,
    publication_id: r.publication_id,
    kind: r.kind,
    slug: r.slug,
    title: r.title,
    subtitle: r.subtitle,
    cover_url: r.cover_url,
    broadcast_id: r.broadcast_id,
    status: r.status,
    access: r.access ?? "free",
    live,
    url: postUrl(env, pub, r),
    seo_title: r.seo_title,
    seo_description: r.seo_description,
    excerpt: excerpt(r.html),
    views: r.views,
    published_at: r.published_at,
    created_at: r.created_at,
    updated_at: r.updated_at,
    ...(withBody ? { html: r.html } : {}),
  };
}

export async function ownPub(env: Env, id: string, accountId: string) {
  const p = await env.DB.prepare("SELECT * FROM publications WHERE id = ? AND account_id = ?").bind(id, accountId).first<PublicationRow>();
  if (!p) throw errors.notFound("Publication");
  return p;
}

async function uniqueSlug(env: Env, base: string): Promise<string> {
  let s = slugify(base, "newsletter");
  if (RESERVED_SLUGS.has(s)) s = `${s}-news`;
  for (let i = 0; i < 50; i++) {
    const cand = i === 0 ? s : `${s.slice(0, 74)}-${i + 1}`;
    if (!(await env.DB.prepare("SELECT 1 FROM publications WHERE slug = ?").bind(cand).first())) return cand;
  }
  return `${s.slice(0, 60)}-${Date.now().toString(36)}`;
}

async function uniquePostSlug(env: Env, pubId: string, kind: string, base: string, exceptId?: string): Promise<string> {
  let s = slugify(base, kind === "page" ? "page" : "post");
  if (kind === "page" && RESERVED_SLUGS.has(s)) s = `${s}-page`;
  for (let i = 0; i < 200; i++) {
    const cand = i === 0 ? s : `${s.slice(0, 74)}-${i + 1}`;
    const hit = await env.DB.prepare("SELECT id FROM posts WHERE publication_id = ? AND kind = ? AND slug = ?").bind(pubId, kind, cand).first<{ id: string }>();
    if (!hit || hit.id === exceptId) return cand;
  }
  return `${s.slice(0, 60)}-${Date.now().toString(36)}`;
}

/** Body + text from whichever source the request used. */
async function resolveBody(env: Env, accountId: string, b: { html?: string; text?: string; template_id?: string; broadcast_id?: string }) {
  if (b.html !== undefined) {
    const looksLikeEmail = /<(table|body)\b/i.test(b.html);
    const html = looksLikeEmail ? emailToWeb(b.html) : sanitizeHtml(b.html);
    return { html, text: htmlToText(html) };
  }
  if (b.text !== undefined) {
    const html = textToHtml(b.text);
    return { html, text: b.text };
  }
  if (b.template_id) {
    const t = await env.DB.prepare("SELECT html FROM templates WHERE id = ? AND account_id = ?").bind(b.template_id, accountId).first<{ html: string }>();
    if (!t) throw errors.notFound("Template");
    const html = emailToWeb(t.html);
    return { html, text: htmlToText(html) };
  }
  if (b.broadcast_id) {
    const bc = await env.DB.prepare("SELECT html, text FROM broadcasts WHERE id = ? AND account_id = ?").bind(b.broadcast_id, accountId).first<{ html: string | null; text: string | null }>();
    if (!bc) throw errors.notFound("Campaign");
    const html = bc.html ? emailToWeb(await renderPollsForWeb(env, accountId, bc.html)) : textToHtml(bc.text ?? "");
    return { html, text: htmlToText(html) };
  }
  return null;
}

const parseWhen = (v: number | string | undefined) => (v === undefined ? undefined : typeof v === "number" ? v : Date.parse(v));


/** Tells Bing/Yandex/Seznam/Naver (IndexNow) about new or updated public URLs. Bing also feeds ChatGPT search. */
export async function pingIndexNow(env: Env, urls: string[], fetcher: typeof fetch = fetch) {
  if (env.INDEXNOW_DISABLED || !urls.length) return;
  const host = new URL(urls[0]!).host;
  const same = urls.filter((u) => new URL(u).host === host);
  await fetcher("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "content-type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host, key: INDEXNOW_KEY, keyLocation: `https://${host}/${INDEXNOW_KEY}.txt`, urlList: same }),
  }).catch(() => null);
}

type Waiter = { waitUntil(p: Promise<unknown>): void } | undefined;
const later = (ctx: Waiter, p: Promise<unknown>) => (ctx ? ctx.waitUntil(p) : p.catch(() => null));

/** Creates the web post for a campaign that was sent with "also publish on the website". Idempotent. */
export async function publishBroadcastToWeb(env: Env, broadcastId: string, at = Date.now(), ctx?: Waiter) {
  const bc = await env.DB.prepare("SELECT id, account_id, subject, name, html, text, web_publication_id FROM broadcasts WHERE id = ?")
    .bind(broadcastId)
    .first<{ id: string; account_id: string; subject: string; name: string | null; html: string | null; text: string | null; web_publication_id: string | null }>();
  if (!bc?.web_publication_id) return null;
  const pub = await env.DB.prepare("SELECT * FROM publications WHERE id = ? AND account_id = ?").bind(bc.web_publication_id, bc.account_id).first<PublicationRow>();
  if (!pub) return null;
  const existing = await env.DB.prepare("SELECT id FROM posts WHERE broadcast_id = ? AND publication_id = ?").bind(bc.id, pub.id).first<{ id: string }>();
  if (existing) return existing.id;
  const html = bc.html ? emailToWeb(await renderPollsForWeb(env, bc.account_id, bc.html, pub.accent)) : textToHtml(bc.text ?? "");
  const title = bc.subject.replace(/\s*\{\{[^{}]*\}\}/g, "").replace(/\s+([,.!?;:])/g, "$1").replace(/\s{2,}/g, " ").replace(/^[\s,.;:]+|[\s,;:]+$/g, "") || bc.name || "Newsletter";
  const id = prefixedId("post");
  const now = Date.now();
  await env.DB.prepare(
    "INSERT INTO posts (id, account_id, publication_id, kind, slug, title, html, text, broadcast_id, status, published_at, created_at, updated_at) VALUES (?,?,?, 'post', ?,?,?,?,?, 'published', ?,?,?)",
  )
    .bind(id, bc.account_id, pub.id, await uniquePostSlug(env, pub.id, "post", title), title.slice(0, 200), html, htmlToText(html), bc.id, at, now, now)
    .run();
  if (at <= now) {
    const row = await env.DB.prepare("SELECT kind, slug FROM posts WHERE id = ?").bind(id).first<Pick<PostRow, "kind" | "slug">>();
    if (row) later(ctx, pingIndexNow(env, [postUrl(env, pub, row), `${siteUrl(env, pub)}/`]));
  }
  return id;
}

// ---------------- Cloudflare for SaaS (customer domains) ----------------

type CfHostname = { id: string; hostname: string; status: string; ssl?: { status?: string; validation_errors?: { message: string }[] }; verification_errors?: string[]; ownership_verification?: { type: string; name: string; value: string } };

const saasReady = (env: Env) => !!(env.CF_SAAS_TOKEN && env.CF_SAAS_ZONE_ID);

async function cf<T>(env: Env, method: string, path: string, body?: unknown, fetcher: typeof fetch = fetch): Promise<T> {
  const r = await fetcher(`https://api.cloudflare.com/client/v4/zones/${env.CF_SAAS_ZONE_ID}${path}`, {
    method,
    headers: { authorization: `Bearer ${env.CF_SAAS_TOKEN}`, "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const j = (await r.json().catch(() => ({}))) as { success?: boolean; result?: T; errors?: { message: string }[] };
  if (!r.ok || !j.success) throw new ApiError(502, "domain_provider_error", j.errors?.map((e) => e.message).join("; ") || `Domain provider error (HTTP ${r.status}).`);
  return j.result as T;
}

function domainState(h: CfHostname): { status: "active" | "pending" | "failed"; error: string | null } {
  if (h.status === "active" && h.ssl?.status === "active") return { status: "active", error: null };
  const errs = [...(h.verification_errors ?? []), ...(h.ssl?.validation_errors ?? []).map((e) => e.message)].filter(Boolean);
  if (/blocked|moved|deleted/.test(h.status)) return { status: "failed", error: errs.join("; ") || h.status };
  return { status: "pending", error: errs.join("; ") || null };
}

const cnameTarget = (env: Env) => env.SITES_CNAME_TARGET ?? "sites.novaemail.online";
const siteRecord = (env: Env, domain: string): DnsRecord => ({ record: "site", type: "CNAME", name: domain, value: cnameTarget(env), required: true });

function dnsInstructions(env: Env, domain: string) {
  return [{ type: "CNAME", name: domain, value: cnameTarget(env), note: "Point this name to NovaMail. If your DNS is on Cloudflare, leave the proxy (orange cloud) OFF." }];
}

/** Everything the dashboard needs to connect the domain without the customer touching DNS by hand. */
async function domainSetup(env: Env, p: Pick<PublicationRow, "id" | "custom_domain">) {
  if (!p.custom_domain) return null;
  const rec = siteRecord(env, p.custom_domain);
  const live = await inspectDomainDns(p.custom_domain, [rec]).catch(() => null);
  const tok = await signDomainShareToken(env.ENCRYPTION_KEY, p.id);
  const pv = live?.provider;
  return {
    record: { type: rec.type, name: rec.name, value: rec.value },
    propagated: live?.live_records[`CNAME:${rec.name}`] === "propagated",
    provider: pv ? { id: pv.id, name: pv.name, autoconfig: pv.autoconfig, token_url: pv.token_url, panel_url: pv.panel_url, steps_en: pv.steps_en, steps_pt: pv.steps_pt } : null,
    share_url: `${(env.APP_URL ?? env.PUBLIC_URL).replace(/\/$/, "")}/d/${tok}`,
  };
}

/**
 * Re-checks one website domain with Cloudflare for SaaS (creates the hostname if it was saved before
 * activation) and e-mails the owner the moment it goes live. Used by the dashboard, the share page and the cron.
 */
export async function refreshSiteDomain(env: Env, pubId: string): Promise<PublicationRow | null> {
  const p = await env.DB.prepare("SELECT * FROM publications WHERE id = ?").bind(pubId).first<PublicationRow>();
  if (!p?.custom_domain || !saasReady(env)) return p;
  const before = p.domain_status;
  let ref = p.domain_ref;
  if (!ref) ref = (await cf<CfHostname>(env, "POST", "/custom_hostnames", { hostname: p.custom_domain, ssl: { method: "http", type: "dv", settings: { min_tls_version: "1.2" } } })).id;
  const st = domainState(await cf<CfHostname>(env, "GET", `/custom_hostnames/${ref}`));
  await env.DB.prepare("UPDATE publications SET domain_ref = ?, domain_status = ?, domain_error = ?, updated_at = ? WHERE id = ?").bind(ref, st.status, st.error, Date.now(), p.id).run();
  if (st.status === "active" && before !== "active") await notifyDomainLive(env, p).catch((e) => console.log(JSON.stringify({ level: "warn", site_domain_mail: String(e) })));
  return { ...p, domain_ref: ref, domain_status: st.status, domain_error: st.error };
}

async function notifyDomainLive(env: Env, p: PublicationRow) {
  const acc = await env.DB.prepare("SELECT email FROM accounts WHERE id = ?").bind(p.account_id).first<{ email: string }>();
  if (!acc?.email) return;
  const url = `https://${p.custom_domain}`;
  const e = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
  const pt = p.language === "pt-BR";
  const subject = pt ? `Seu site já está no ar em ${p.custom_domain}` : `Your website is live at ${p.custom_domain}`;
  const text = pt
    ? `Pronto! O site da newsletter ${p.name} já abre no seu domínio, com cadeado de segurança:\n${url}\n\nO endereço antigo passa a levar automaticamente para o novo.`
    : `Done! The ${p.name} newsletter website now opens on your own domain, with a security padlock:\n${url}\n\nThe old address now redirects to the new one automatically.`;
  const html = layout({
    preheader: subject,
    title: subject,
    body: `<p style="margin:0 0 14px">${pt ? `Pronto! O site da newsletter <strong>${e(p.name)}</strong> já abre no seu domínio, com cadeado de segurança:` : `Done! The <strong>${e(p.name)}</strong> newsletter website now opens on your own domain, with a security padlock:`}</p>
<p style="margin:0 0 18px"><a href="${e(url)}" style="display:inline-block;background:#18181b;color:#ffffff;text-decoration:none;border-radius:10px;padding:11px 18px;font-weight:600">${e(p.custom_domain!)}</a></p>
<p style="margin:0;color:#52525b">${pt ? "O endereço antigo passa a levar automaticamente para o novo." : "The old address now redirects to the new one automatically."}</p>`,
    footer: pt ? "Você recebeu este aviso porque conectou um domínio ao seu site no NovaMail." : "You received this because you connected a domain to your NovaMail website.",
  });
  await sendSystemEmail(env, acc.email, { subject, html, text }, "site-domain");
  await pingIndexNow(env, [`${url}/`]);
}

/** Cron (every 5 min): websites whose domain is waiting for DNS go live by themselves — nobody has to click "Check". */
export async function refreshPendingSiteDomains(env: Env, limit = 25) {
  if (!saasReady(env)) return 0;
  const rows = await env.DB.prepare(
    "SELECT id FROM publications WHERE custom_domain IS NOT NULL AND domain_status IN ('pending', 'awaiting_setup') AND updated_at < ? ORDER BY updated_at LIMIT ?",
  )
    .bind(Date.now() - 4 * 60_000, limit)
    .all<{ id: string }>();
  let live = 0;
  for (const r of rows.results) {
    const p = await refreshSiteDomain(env, r.id).catch(() => null);
    if (p?.domain_status === "active") live++;
  }
  return live;
}

/** Read-only setup page for whoever manages the customer's DNS (/d/:token, 7 days, no login). */
export async function renderSiteDomainShare(env: Env, pubId: string, token: string, pt: boolean, checked: boolean): Promise<Response> {
  const p = await env.DB.prepare("SELECT * FROM publications WHERE id = ?").bind(pubId).first<PublicationRow>();
  const e = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
  const head = (t: string) => `<!doctype html><html lang="${pt ? "pt-BR" : "en"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${e(t)}</title><style>*{box-sizing:border-box}body{margin:0;background:#fafafa;color:#18181b;font:15px/1.6 ui-sans-serif,system-ui,-apple-system,sans-serif;padding:32px 16px}main{max-width:680px;margin:0 auto}.card{background:#fff;border:1px solid #e4e4e7;border-radius:16px;padding:22px;margin-bottom:16px}h1{font-size:23px;margin:0 0 6px;letter-spacing:-.02em}h2{font-size:16px;margin:0 0 10px}p{margin:0 0 10px;color:#52525b}table{width:100%;border-collapse:collapse;font:13px ui-monospace,Menlo,monospace}td,th{border-top:1px solid #e4e4e7;padding:9px 8px;text-align:left;word-break:break-all}th{font:600 12px system-ui;color:#71717a;border-top:0}ol{margin:0;padding-left:20px;color:#3f3f46}button{background:#18181b;color:#fff;border:0;border-radius:10px;padding:11px 18px;font:600 15px system-ui;cursor:pointer}.ok{color:#047857;font-weight:600}.wait{color:#b45309;font-weight:600}</style></head><body><main>`;
  const html = (b: string, status = 200) => new Response(b, { status, headers: { "content-type": "text/html; charset=utf-8", "x-robots-tag": "noindex", "cache-control": "no-store", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'" } });
  if (!p?.custom_domain) return html(`${head("NovaMail")}<div class="card"><h1>${pt ? "Link sem domínio" : "No domain on this link"}</h1><p>${pt ? "O domínio foi desconectado. Peça um novo link a quem usa o NovaMail." : "The domain was disconnected. Ask the NovaMail account owner for a new link."}</p></div></main></body></html>`, 404);
  const s = await domainSetup(env, p);
  const active = p.domain_status === "active";
  const steps = (pt ? s?.provider?.steps_pt : s?.provider?.steps_en) ?? [];
  const body = `${head(`DNS · ${p.custom_domain}`)}
<div class="card"><h1>${pt ? `Ligar ${e(p.custom_domain)} ao site da newsletter` : `Point ${e(p.custom_domain)} to the newsletter website`}</h1>
<p>${pt ? `Pedido feito por <strong>${e(p.name)}</strong> pelo NovaMail. Basta criar <strong>1 registro</strong> no DNS. O certificado de segurança (cadeado) é gerado sozinho.` : `Requested by <strong>${e(p.name)}</strong> via NovaMail. Just create <strong>1 DNS record</strong>. The security certificate (padlock) is issued automatically.`}</p>
<p class="${active ? "ok" : "wait"}">${active ? (pt ? "✓ Tudo certo: o site já está no ar neste domínio." : "✓ All set: the website is live on this domain.") : s?.propagated ? (pt ? "Registro encontrado. Ativando o cadeado (alguns minutos)…" : "Record found. Issuing the padlock (a few minutes)…") : (pt ? "Aguardando o registro abaixo." : "Waiting for the record below.")}${checked && !active ? (pt ? " (verificado agora)" : " (checked just now)") : ""}</p></div>
<div class="card"><h2>${pt ? "Registro para criar" : "Record to create"}</h2>
<table><tr><th>${pt ? "Tipo" : "Type"}</th><th>${pt ? "Nome" : "Name"}</th><th>${pt ? "Valor / destino" : "Value / target"}</th></tr><tr><td>CNAME</td><td>${e(p.custom_domain)}</td><td>${e(s?.record.value)}</td></tr></table>
<p style="margin-top:10px;font-size:13px">${pt ? "Se o DNS estiver na Cloudflare, deixe a nuvem laranja (proxy) DESLIGADA. Se o painel pedir só o nome curto, use" : "If the DNS is on Cloudflare, keep the orange cloud (proxy) OFF. If the panel asks for the short name only, use"} <code>${e(p.custom_domain.slice(0, -(extractRootDomain(p.custom_domain).length + 1)) || "@")}</code>.</p></div>
${steps.length ? `<div class="card"><h2>${e(s?.provider?.name)}</h2><ol>${steps.map((x) => `<li>${e(x)}</li>`).join("")}</ol></div>` : ""}
<form method="post" action="/d/${encodeURIComponent(token)}/verify"><button type="submit">${pt ? "Já criei, verificar agora" : "Done, check now"}</button></form>
<p style="margin-top:14px;font-size:12px">${pt ? "O NovaMail também verifica sozinho a cada 5 minutos." : "NovaMail also checks automatically every 5 minutes."}</p>
</main></body></html>`;
  return html(body);
}

// ---------------- routes ----------------

export const publications = new Hono<AppEnv>();

publications.get("/", async (c) => {
  const p = c.get("principal");
  const rows = await c.env.DB.prepare("SELECT * FROM publications WHERE account_id = ? ORDER BY created_at").bind(p.accountId).all<PublicationRow>();
  const acc = await c.env.DB.prepare("SELECT plan FROM accounts WHERE id = ?").bind(p.accountId).first<{ plan: string }>();
  const plan = planOf(acc?.plan ?? "free");
  return c.json({ object: "list", data: rows.results.map((r) => toPublic(c.env, r)), limit: plan.publications, public: plan.canSend, custom_domains_available: saasReady(c.env) });
});

publications.post("/", async (c) => {
  const p = c.get("principal");
  const parsed = pubInput.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) throw errors.validation(zodMessage(parsed.error));
  // Defaults live here (not in the schema) so a PATCH never resets fields it didn't send.
  const b = { data: { ...parsed.data, language: parsed.data.language ?? "en", accent: parsed.data.accent ?? "#18181b", links: parsed.data.links ?? [], socials: parsed.data.socials ?? {} } };
  const acc = await c.env.DB.prepare("SELECT plan FROM accounts WHERE id = ?").bind(p.accountId).first<{ plan: string }>();
  const max = planOf(acc?.plan ?? "free").publications;
  const n = await c.env.DB.prepare("SELECT COUNT(*) AS n FROM publications WHERE account_id = ?").bind(p.accountId).first<{ n: number }>();
  if ((n?.n ?? 0) >= max) throw new ApiError(403, "plan_limit", `Your plan includes ${max} newsletter website${max === 1 ? "" : "s"}. Upgrade to add more.`);

  let slug: string;
  if (b.data.slug) {
    slug = slugify(b.data.slug, "");
    if (!SLUG_RE.test(slug) || RESERVED_SLUGS.has(slug)) throw errors.validation("slug: use 1–80 lowercase letters, numbers and dashes.");
    if (await c.env.DB.prepare("SELECT 1 FROM publications WHERE slug = ?").bind(slug).first()) throw errors.conflict(`The address /n/${slug} is taken. Try another one.`);
  } else slug = await uniqueSlug(c.env, b.data.name);

  const now = Date.now();
  let audienceId = b.data.audience_id;
  if (audienceId) {
    if (!(await c.env.DB.prepare("SELECT 1 FROM audiences WHERE id = ? AND account_id = ?").bind(audienceId, p.accountId).first())) throw errors.notFound("List");
  } else {
    audienceId = prefixedId("aud");
    await c.env.DB.prepare("INSERT INTO audiences (id, account_id, name, created_at) VALUES (?,?,?,?)").bind(audienceId, p.accountId, `${b.data.name} — subscribers`.slice(0, 120), now).run();
  }
  if (b.data.confirm_from) await assertSender(c.env, p.accountId, b.data.confirm_from);

  // The site's sign-up box is a regular NovaMail form, so it gets bot protection, consent proof and funnel triggers.
  const t = T[b.data.language];
  const cfg: FormConfig = {
    ...DEFAULT_FORM,
    title: t.title(b.data.name),
    text: b.data.tagline || t.text,
    button: t.button,
    success: b.data.confirm_from ? t.successConfirm : t.success,
    fields: ["email"],
    consent_text: t.consent,
    theme: { ...DEFAULT_FORM.theme, accent: b.data.accent },
    tags: ["newsletter-site"],
    ...(b.data.confirm_from ? { from: b.data.confirm_from } : {}),
  };
  const formId = prefixedId("frm");
  await c.env.DB.prepare("INSERT INTO forms (id, account_id, name, kind, audience_id, config, double_optin, status, created_at, updated_at) VALUES (?,?,?, 'embed', ?,?,?, 'active', ?,?)")
    .bind(formId, p.accountId, `Website · ${b.data.name}`.slice(0, 100), audienceId, JSON.stringify(cfg), b.data.confirm_from ? 1 : 0, now, now)
    .run();

  const id = prefixedId("pub");
  await c.env.DB.prepare(
    "INSERT INTO publications (id, account_id, slug, name, tagline, description, language, logo_url, cover_url, accent, audience_id, form_id, links, socials, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
  )
    .bind(id, p.accountId, slug, b.data.name, b.data.tagline ?? null, b.data.description ?? null, b.data.language, b.data.logo_url ?? null, b.data.cover_url ?? null, b.data.accent, audienceId, formId, JSON.stringify(b.data.links), JSON.stringify(b.data.socials), now, now)
    .run();
  return c.json(toPublic(c.env, (await ownPub(c.env, id, p.accountId))), 201);
});

publications.get("/:id", async (c) => c.json(toPublic(c.env, await ownPub(c.env, c.req.param("id"), c.get("principal").accountId))));

publications.patch("/:id", async (c) => {
  const p = c.get("principal");
  const cur = await ownPub(c.env, c.req.param("id"), p.accountId);
  const b = pubInput.partial().extend({ status: z.enum(["active", "paused"]).optional() }).safeParse(await c.req.json().catch(() => null));
  if (!b.success) throw errors.validation(zodMessage(b.error));
  const d = b.data;
  let slug = cur.slug;
  if (d.slug !== undefined && d.slug !== cur.slug) {
    slug = slugify(d.slug, "");
    if (!SLUG_RE.test(slug) || RESERVED_SLUGS.has(slug)) throw errors.validation("slug: use 1–80 lowercase letters, numbers and dashes.");
    if (await c.env.DB.prepare("SELECT 1 FROM publications WHERE slug = ? AND id != ?").bind(slug, cur.id).first()) throw errors.conflict(`The address /n/${slug} is taken. Try another one.`);
  }
  if (d.audience_id && !(await c.env.DB.prepare("SELECT 1 FROM audiences WHERE id = ? AND account_id = ?").bind(d.audience_id, p.accountId).first())) throw errors.notFound("List");
  const next = {
    name: d.name ?? cur.name,
    tagline: d.tagline !== undefined ? d.tagline : cur.tagline,
    description: d.description !== undefined ? d.description : cur.description,
    language: d.language ?? cur.language,
    logo_url: d.logo_url !== undefined ? d.logo_url : cur.logo_url,
    cover_url: d.cover_url !== undefined ? d.cover_url : cur.cover_url,
    accent: d.accent ?? cur.accent,
    audience_id: d.audience_id ?? cur.audience_id,
    links: d.links ? JSON.stringify(d.links) : cur.links,
    socials: d.socials ? JSON.stringify(d.socials) : cur.socials,
    status: d.status ?? cur.status,
  };
  await c.env.DB.prepare("UPDATE publications SET slug = ?, name = ?, tagline = ?, description = ?, language = ?, logo_url = ?, cover_url = ?, accent = ?, audience_id = ?, links = ?, socials = ?, status = ?, updated_at = ? WHERE id = ?")
    .bind(slug, next.name, next.tagline, next.description, next.language, next.logo_url, next.cover_url, next.accent, next.audience_id, next.links, next.socials, next.status, Date.now(), cur.id)
    .run();
  // Keep the site's sign-up form in step with the list, colour and (optionally) the double opt-in sender.
  if (cur.form_id) {
    const f = await c.env.DB.prepare("SELECT config, double_optin FROM forms WHERE id = ? AND account_id = ?").bind(cur.form_id, p.accountId).first<{ config: string; double_optin: number }>();
    if (f) {
      const cfg = JSON.parse(f.config) as FormConfig;
      cfg.theme = { ...cfg.theme, accent: next.accent };
      let dbl = f.double_optin;
      if (d.confirm_from !== undefined) {
        if (d.confirm_from) {
          await assertSender(c.env, p.accountId, d.confirm_from);
          cfg.from = d.confirm_from;
          dbl = 1;
        } else {
          delete cfg.from;
          dbl = 0;
        }
      }
      await c.env.DB.prepare("UPDATE forms SET audience_id = ?, config = ?, double_optin = ?, updated_at = ? WHERE id = ?").bind(next.audience_id, JSON.stringify(cfg), dbl, Date.now(), cur.form_id).run();
    }
  }
  return c.json(toPublic(c.env, await ownPub(c.env, cur.id, p.accountId)));
});

publications.delete("/:id", async (c) => {
  const p = c.get("principal");
  const cur = await ownPub(c.env, c.req.param("id"), p.accountId);
  // Paid sponsorships that haven't gone out yet can never go out now: refund them first (the advertiser is e-mailed).
  const owed = await c.env.DB.prepare("SELECT * FROM ad_bookings WHERE publication_id = ? AND status IN ('pending_review', 'approved')").bind(cur.id).all<import("../lib/ads").BookingRow>();
  if (owed.results.length) {
    const { refundBooking } = await import("../lib/ads");
    for (const b of owed.results) {
      try {
        await refundBooking(c.env, b, "expired", "newsletter website deleted");
      } catch {
        throw errors.conflict(`${owed.results.length} paid sponsorship(s) couldn't be refunded automatically. Check your Stripe connection (Monetize → Stripe), then delete the website again.`);
      }
    }
  }
  // Boosts on either side end now: the part not delivered goes back to the grower.
  const running = await c.env.DB.prepare("SELECT * FROM boosts WHERE (grower_pub_id = ?1 OR partner_pub_id = ?1) AND status IN ('active', 'filled')").bind(cur.id).all<import("../lib/boosts").BoostRow>();
  if (running.results.length) {
    const { finishBoost } = await import("../lib/boosts");
    for (const b of running.results) {
      try {
        await finishBoost(c.env, b, "canceled", "newsletter website deleted");
      } catch {
        throw errors.conflict(`${running.results.length} Boost(s) couldn't be refunded automatically. Check the Stripe connection (Monetize → Stripe), then delete the website again.`);
      }
    }
  }
  await c.env.DB.prepare("UPDATE boosts SET status = 'withdrawn', reason = 'newsletter website deleted', closed_at = ?2, updated_at = ?2 WHERE (grower_pub_id = ?1 OR partner_pub_id = ?1) AND status IN ('applied', 'pending_payment')").bind(cur.id, Date.now()).run();
  if (cur.domain_ref && saasReady(c.env)) await cf(c.env, "DELETE", `/custom_hostnames/${cur.domain_ref}`).catch(() => null);
  // Digital product files live in the private media store; the sales records stay for the creator's books.
  const files = await c.env.DB.prepare("SELECT file_key FROM digital_products WHERE publication_id = ? AND file_key IS NOT NULL").bind(cur.id).all<{ file_key: string }>();
  await Promise.all(files.results.map((f) => c.env.MEDIA?.delete(f.file_key).catch(() => null)));
  await c.env.DB.batch([
    c.env.DB.prepare("DELETE FROM posts WHERE publication_id = ?").bind(cur.id),
    c.env.DB.prepare("UPDATE broadcasts SET web_publication_id = NULL WHERE web_publication_id = ?").bind(cur.id),
    c.env.DB.prepare("UPDATE forms SET status = 'paused' WHERE id = ?").bind(cur.form_id ?? ""),
    // Growth data belongs to the website: referral program, recommendations both ways; polls stay (neutral look).
    ...["referral_rewards", "referrals", "referral_codes", "referral_programs"].map((t) => c.env.DB.prepare(`DELETE FROM ${t} WHERE publication_id = ?`).bind(cur.id)),
    c.env.DB.prepare("DELETE FROM recommendation_signups WHERE recommendation_id IN (SELECT id FROM recommendations WHERE publication_id = ? OR recommended_id = ?)").bind(cur.id, cur.id),
    c.env.DB.prepare("DELETE FROM recommendations WHERE publication_id = ? OR recommended_id = ?").bind(cur.id, cur.id),
    c.env.DB.prepare("UPDATE polls SET publication_id = NULL WHERE publication_id = ?").bind(cur.id),
    c.env.DB.prepare("DELETE FROM digital_products WHERE publication_id = ?").bind(cur.id),
    c.env.DB.prepare("DELETE FROM tip_settings WHERE publication_id = ?").bind(cur.id),
    c.env.DB.prepare("DELETE FROM sponsor_settings WHERE publication_id = ?").bind(cur.id),
    c.env.DB.prepare("DELETE FROM boost_offers WHERE publication_id = ?").bind(cur.id),
    ...(await (await import("./podcast")).deletePodcast(c.env, cur.id)),
    ...(await import("./community")).deleteCommunity(c.env, cur.id),
    c.env.DB.prepare("DELETE FROM ad_bookings WHERE publication_id = ? AND status = 'pending_payment'").bind(cur.id),
    c.env.DB.prepare("DELETE FROM publications WHERE id = ?").bind(cur.id),
  ]);
  return c.json({ object: "publication", id: cur.id, deleted: true });
});

// ----- custom domain -----

publications.post("/:id/domain", async (c) => {
  const p = c.get("principal");
  const cur = await ownPub(c.env, c.req.param("id"), p.accountId);
  const b = z.object({ domain: z.string().min(3).max(253) }).safeParse(await c.req.json().catch(() => null));
  if (!b.success) throw errors.validation(zodMessage(b.error));
  const domain = b.data.domain.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "").replace(/\.$/, "");
  if (!validHostname(domain)) throw errors.validation("Use a domain you own, like news.yourbrand.com.");
  const taken = await c.env.DB.prepare("SELECT id FROM publications WHERE custom_domain = ? AND id != ?").bind(domain, cur.id).first();
  if (taken) throw errors.conflict("This domain is already connected to another newsletter website.");
  // The main domain (brand.com) can only point elsewhere on providers with CNAME flattening (Cloudflare).
  const rootDomain = extractRootDomain(domain);
  if (domain === rootDomain) {
    const pv = (await inspectDomainDns(domain).catch(() => null))?.provider;
    if (pv?.id !== "cloudflare") throw errors.validation(`Use a sub-address like www.${rootDomain} or news.${rootDomain}: most providers don't let the main domain point to another service.`);
  }
  if (cur.domain_ref && saasReady(c.env)) await cf(c.env, "DELETE", `/custom_hostnames/${cur.domain_ref}`).catch(() => null);
  let ref: string | null = null;
  let status = "awaiting_setup";
  let error: string | null = null;
  if (saasReady(c.env)) {
    const h = await cf<CfHostname>(c.env, "POST", "/custom_hostnames", { hostname: domain, ssl: { method: "http", type: "dv", settings: { min_tls_version: "1.2" } } });
    ref = h.id;
    const st = domainState(h);
    status = st.status;
    error = st.error;
  }
  await c.env.DB.prepare("UPDATE publications SET custom_domain = ?, domain_ref = ?, domain_status = ?, domain_error = ?, updated_at = ? WHERE id = ?").bind(domain, ref, status, error, Date.now(), cur.id).run();
  return c.json({ ...toPublic(c.env, await ownPub(c.env, cur.id, p.accountId)), dns: dnsInstructions(c.env, domain), setup: await domainSetup(c.env, { id: cur.id, custom_domain: domain }) });
});

/** Domain status + live DNS check + detected provider (the dashboard polls this while waiting). */
publications.get("/:id/domain", async (c) => {
  const p = c.get("principal");
  let cur = await ownPub(c.env, c.req.param("id"), p.accountId);
  if (cur.custom_domain && cur.domain_status !== "active" && saasReady(c.env)) cur = (await refreshSiteDomain(c.env, cur.id).catch(() => null)) ?? cur;
  return c.json({ ...toPublic(c.env, cur), dns: cur.custom_domain ? dnsInstructions(c.env, cur.custom_domain) : [], setup: await domainSetup(c.env, cur) });
});

/** 1-click: creates the CNAME at the customer's DNS provider with a key they paste once (used in memory, never stored). */
publications.post("/:id/domain/autoconfig", async (c) => {
  const p = c.get("principal");
  const cur = await ownPub(c.env, c.req.param("id"), p.accountId);
  if (!cur.custom_domain) throw errors.validation("Connect a domain first.");
  const body = autoSchema.safeParse(await c.req.json().catch(() => null));
  if (!body.success) throw errors.validation(zodMessage(body.error));
  const configured = await autoConfigureDns(body.data, cur.custom_domain, [siteRecord(c.env, cur.custom_domain)]);
  const kept = configured.results.some((r) => r.status === "kept_existing");
  const fresh = saasReady(c.env) ? ((await refreshSiteDomain(c.env, cur.id).catch(() => null)) ?? cur) : cur;
  return c.json({
    ...toPublic(c.env, fresh),
    autoconfig: configured,
    conflict: kept ? `${cur.custom_domain} already points to another service. Remove that record (or pick another address, like news.${extractRootDomain(cur.custom_domain)}) and try again.` : null,
    setup: await domainSetup(c.env, fresh),
  });
});

publications.post("/:id/domain/verify", async (c) => {
  const p = c.get("principal");
  const cur = await ownPub(c.env, c.req.param("id"), p.accountId);
  if (!cur.custom_domain) throw errors.validation("Connect a domain first.");
  if (!saasReady(c.env)) return c.json({ ...toPublic(c.env, cur), dns: dnsInstructions(c.env, cur.custom_domain), setup: await domainSetup(c.env, cur) });
  const fresh = (await refreshSiteDomain(c.env, cur.id)) ?? cur;
  return c.json({ ...toPublic(c.env, fresh), dns: dnsInstructions(c.env, cur.custom_domain), setup: await domainSetup(c.env, fresh) });
});

publications.delete("/:id/domain", async (c) => {
  const p = c.get("principal");
  const cur = await ownPub(c.env, c.req.param("id"), p.accountId);
  if (cur.domain_ref && saasReady(c.env)) await cf(c.env, "DELETE", `/custom_hostnames/${cur.domain_ref}`).catch(() => null);
  await c.env.DB.prepare("UPDATE publications SET custom_domain = NULL, domain_ref = NULL, domain_status = NULL, domain_error = NULL, updated_at = ? WHERE id = ?").bind(Date.now(), cur.id).run();
  return c.json(toPublic(c.env, await ownPub(c.env, cur.id, p.accountId)));
});

// ----- posts & pages -----

publications.get("/:id/posts", async (c) => {
  const p = c.get("principal");
  const pub = await ownPub(c.env, c.req.param("id"), p.accountId);
  const kind = c.req.query("kind") === "page" ? "page" : "post";
  const rows = await c.env.DB.prepare("SELECT * FROM posts WHERE publication_id = ? AND kind = ? ORDER BY COALESCE(published_at, created_at) DESC LIMIT 500").bind(pub.id, kind).all<PostRow>();
  return c.json({ object: "list", data: rows.results.map((r) => postPublic(c.env, pub, r)) });
});

publications.post("/:id/posts", async (c) => {
  const p = c.get("principal");
  const pub = await ownPub(c.env, c.req.param("id"), p.accountId);
  const b = postInput.safeParse(await c.req.json().catch(() => null));
  if (!b.success) throw errors.validation(zodMessage(b.error));
  const body = await resolveBody(c.env, p.accountId, b.data);
  if (!body) throw errors.validation("Provide the post body: `text`, `html`, `template_id` or `broadcast_id`.");
  const d = { ...b.data, kind: b.data.kind ?? "post", status: b.data.status ?? "draft" };
  const slug = await uniquePostSlug(c.env, pub.id, d.kind, d.slug || d.title);
  const now = Date.now();
  const when = parseWhen(d.published_at);
  if (when !== undefined && !Number.isFinite(when)) throw errors.validation("published_at must be a date.");
  const publishedAt = d.status === "published" ? (when ?? now) : (when ?? null);
  const id = prefixedId("post");
  await c.env.DB.prepare(
    "INSERT INTO posts (id, account_id, publication_id, kind, slug, title, subtitle, cover_url, html, text, broadcast_id, status, access, seo_title, seo_description, published_at, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
  )
    .bind(id, p.accountId, pub.id, d.kind, slug, d.title, d.subtitle ?? null, d.cover_url ?? null, body.html, body.text, d.broadcast_id ?? null, d.status, d.access ?? "free", d.seo_title ?? null, d.seo_description ?? null, publishedAt, now, now)
    .run();
  const row = await c.env.DB.prepare("SELECT * FROM posts WHERE id = ?").bind(id).first<PostRow>();
  const out = postPublic(c.env, pub, row!, true);
  if (out.live) later(c.executionCtx, pingIndexNow(c.env, [out.url, `${siteUrl(c.env, pub)}/`]));
  return c.json(out, 201);
});

async function ownPost(env: Env, pubId: string, postId: string) {
  const r = await env.DB.prepare("SELECT * FROM posts WHERE id = ? AND publication_id = ?").bind(postId, pubId).first<PostRow>();
  if (!r) throw errors.notFound("Post");
  return r;
}

publications.get("/:id/posts/:postId", async (c) => {
  const pub = await ownPub(c.env, c.req.param("id"), c.get("principal").accountId);
  return c.json(postPublic(c.env, pub, await ownPost(c.env, pub.id, c.req.param("postId")), true));
});

publications.patch("/:id/posts/:postId", async (c) => {
  const p = c.get("principal");
  const pub = await ownPub(c.env, c.req.param("id"), p.accountId);
  const cur = await ownPost(c.env, pub.id, c.req.param("postId"));
  const b = postInput.partial().safeParse(await c.req.json().catch(() => null));
  if (!b.success) throw errors.validation(zodMessage(b.error));
  const d = b.data;
  const body = await resolveBody(c.env, p.accountId, d);
  const slug = d.slug !== undefined && d.slug !== cur.slug ? await uniquePostSlug(c.env, pub.id, cur.kind, d.slug || d.title || cur.title, cur.id) : cur.slug;
  const status = d.status ?? cur.status;
  const when = parseWhen(d.published_at);
  if (when !== undefined && !Number.isFinite(when)) throw errors.validation("published_at must be a date.");
  const publishedAt = when ?? (status === "published" ? (cur.published_at ?? Date.now()) : cur.published_at);
  await c.env.DB.prepare(
    "UPDATE posts SET slug = ?, title = ?, subtitle = ?, cover_url = ?, html = ?, text = ?, status = ?, access = ?, seo_title = ?, seo_description = ?, published_at = ?, updated_at = ? WHERE id = ?",
  )
    .bind(
      slug,
      d.title ?? cur.title,
      d.subtitle !== undefined ? d.subtitle : cur.subtitle,
      d.cover_url !== undefined ? d.cover_url : cur.cover_url,
      body?.html ?? cur.html,
      body?.text ?? cur.text,
      status,
      d.access ?? cur.access ?? "free",
      d.seo_title !== undefined ? d.seo_title : cur.seo_title,
      d.seo_description !== undefined ? d.seo_description : cur.seo_description,
      publishedAt,
      Date.now(),
      cur.id,
    )
    .run();
  const out = postPublic(c.env, pub, await ownPost(c.env, pub.id, cur.id), true);
  if (out.live) later(c.executionCtx, pingIndexNow(c.env, [out.url]));
  return c.json(out);
});

publications.delete("/:id/posts/:postId", async (c) => {
  const pub = await ownPub(c.env, c.req.param("id"), c.get("principal").accountId);
  const cur = await ownPost(c.env, pub.id, c.req.param("postId"));
  await c.env.DB.prepare("DELETE FROM posts WHERE id = ?").bind(cur.id).run();
  return c.json({ object: cur.kind, id: cur.id, deleted: true });
});
