// Public newsletter websites: novaemail.online/n/<slug>/... and customers' own domains.
// Server-rendered, zero JavaScript (CSP script-src 'none'), SEO/GEO ready (canonical, Open Graph,
// JSON-LD BlogPosting, RSS, sitemap). Only paid, active accounts are publicly visible.
import type { Env } from "../env";
import { planOf } from "../lib/plans";
import { excerpt } from "../lib/webpost";
import { INDEXNOW_KEY } from "../site/index";
import { postUrl, siteUrl, type PostRow, type PublicationRow } from "./publications";
import { parseMilestones, programFor, referralCount } from "../lib/growth";
import { recommendationsFor } from "./growth-public";

type Pub = PublicationRow & { plan: string; account_status: string };

const PAGE_SIZE = 12;

const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const xml = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]!);

const L = {
  en: { latest: "Latest editions", subscribe: "Subscribe", email: "Your email", read: "Read", older: "Older editions", newer: "Newer editions", links: "Links", home: "Home", notFound: "Page not found", notFoundText: "This page doesn't exist or was removed.", back: "Back to the newsletter", empty: "No editions published yet. Subscribe to get the first one.", more: "More editions", share: "Share", rss: "RSS", views: "views", powered: "Powered by", invited: "A friend invited you. Subscribe below — it's free.", hubTitle: "Your referral link", hubLead: "Share your link. When a friend subscribes and confirms the e-mail, it counts for you.", referrals: (n: number) => `${n} ${n === 1 ? "referral" : "referrals"}`, unlocked: "Unlocked", left: (n: number) => `${n} to go`, recs: "Recommendations", recsLead: "Newsletters we read and recommend.", visit: "Visit", hubFor: "Progress of" },
  "pt-BR": { latest: "Últimas edições", subscribe: "Assinar", email: "Seu e-mail", read: "Ler", older: "Edições anteriores", newer: "Edições mais novas", links: "Links", home: "Início", notFound: "Página não encontrada", notFoundText: "Esta página não existe ou foi removida.", back: "Voltar para a newsletter", empty: "Nenhuma edição publicada ainda. Assine para receber a primeira.", more: "Mais edições", share: "Compartilhar", rss: "RSS", views: "visualizações", powered: "Powered by", invited: "Um amigo convidou você. Assine abaixo — é grátis.", hubTitle: "Seu link de indicação", hubLead: "Compartilhe seu link. Quando um amigo assinar e confirmar o e-mail, conta para você.", referrals: (n: number) => `${n} ${n === 1 ? "indicação" : "indicações"}`, unlocked: "Liberado", left: (n: number) => `faltam ${n}`, recs: "Recomendações", recsLead: "Newsletters que lemos e recomendamos.", visit: "Visitar", hubFor: "Progresso de" },
  es: { latest: "Últimas ediciones", subscribe: "Suscribirme", email: "Tu correo", read: "Leer", older: "Ediciones anteriores", newer: "Ediciones más nuevas", links: "Enlaces", home: "Inicio", notFound: "Página no encontrada", notFoundText: "Esta página no existe o fue eliminada.", back: "Volver al boletín", empty: "Aún no hay ediciones publicadas. Suscríbete para recibir la primera.", more: "Más ediciones", share: "Compartir", rss: "RSS", views: "vistas", powered: "Powered by", invited: "Un amigo te invitó. Suscríbete abajo — es gratis.", hubTitle: "Tu enlace de referencia", hubLead: "Comparte tu enlace. Cuando un amigo se suscribe y confirma el correo, cuenta para ti.", referrals: (n: number) => `${n} ${n === 1 ? "referencia" : "referencias"}`, unlocked: "Desbloqueado", left: (n: number) => `faltan ${n}`, recs: "Recomendaciones", recsLead: "Boletines que leemos y recomendamos.", visit: "Visitar", hubFor: "Progreso de" },
} as const;
type Lang = keyof typeof L;
const langOf = (p: Pick<PublicationRow, "language">): Lang => (p.language in L ? (p.language as Lang) : "en");

const fmtDate = (ms: number | null, lang: Lang) => (ms ? new Intl.DateTimeFormat(lang, { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" }).format(new Date(ms)) : "");

/** Text colour that stays readable on the accent background. */
function onAccent(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return 0.299 * r + 0.587 * g + 0.114 * b > 160 ? "#09090b" : "#ffffff";
}

const css = (accent: string) => `:root{--fg:#18181b;--mut:#52525b;--bg:#ffffff;--soft:#f4f4f5;--line:#e4e4e7;--acc:${accent};--on:${onAccent(accent)}}
@media(prefers-color-scheme:dark){:root{--fg:#f4f4f5;--mut:#a1a1aa;--bg:#09090b;--soft:#18181b;--line:#27272a}}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}body{margin:0;background:var(--bg);color:var(--fg);font:17px/1.7 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}
a{color:inherit}.w{max-width:760px;margin:0 auto;padding:0 18px}
header.top{border-bottom:1px solid var(--line)}header.top .w{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 18px;flex-wrap:wrap}
.brand{display:flex;align-items:center;gap:10px;text-decoration:none;font-weight:750;font-size:18px;letter-spacing:-.01em}.brand img{width:34px;height:34px;border-radius:9px;object-fit:cover}
nav.top{display:flex;gap:16px;flex-wrap:wrap;font-size:15px;color:var(--mut)}nav.top a{text-decoration:none}nav.top a:hover{color:var(--fg)}
.btn{display:inline-block;background:var(--acc);color:var(--on);border:0;border-radius:10px;padding:11px 18px;font:inherit;font-weight:650;font-size:15px;text-decoration:none;cursor:pointer}
.hero{padding:48px 0 28px;text-align:center}.hero img.cover{width:100%;max-height:300px;object-fit:cover;border-radius:16px;margin-bottom:26px}
.hero h1{font-size:clamp(32px,6vw,48px);line-height:1.1;letter-spacing:-.03em;margin:0 0 12px}.hero p{color:var(--mut);font-size:19px;margin:0 auto 22px;max-width:580px}
form.sub{display:flex;gap:8px;max-width:460px;margin:0 auto;flex-wrap:wrap}form.sub input[type=email]{flex:1 1 220px;min-width:0;border:1px solid var(--line);background:var(--bg);color:var(--fg);border-radius:10px;padding:11px 14px;font:inherit;font-size:16px}
form.sub .hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}.legal{font-size:12.5px;color:var(--mut);margin:10px auto 0;max-width:460px}
.box{border:1px solid var(--line);border-radius:16px;padding:26px 20px;background:var(--soft);text-align:center;margin:40px 0}.box h2{margin:0 0 6px;font-size:22px}.box p{margin:0 0 16px;color:var(--mut)}
h2.sec{font-size:14px;text-transform:uppercase;letter-spacing:.08em;color:var(--mut);margin:34px 0 8px}
.list{display:grid;gap:4px}.item{display:grid;grid-template-columns:1fr auto;gap:16px;padding:18px 0;border-bottom:1px solid var(--line);text-decoration:none}.item:last-child{border-bottom:0}
.item h3{margin:0 0 4px;font-size:20px;line-height:1.3;letter-spacing:-.01em}.item p{margin:0;color:var(--mut);font-size:15.5px}.item small{color:var(--mut);font-size:13.5px}
.item img{width:120px;height:84px;object-fit:cover;border-radius:10px}@media(max-width:560px){.item{grid-template-columns:1fr}.item img{width:100%;height:auto;max-height:200px}}
.pager{display:flex;justify-content:space-between;gap:12px;margin:24px 0;font-size:15px}
article{padding:40px 0 8px}article header h1{font-size:clamp(30px,5.6vw,44px);line-height:1.12;letter-spacing:-.03em;margin:0 0 12px}article header p.sub{font-size:20px;color:var(--mut);margin:0 0 14px}
article header .meta{font-size:14px;color:var(--mut);margin-bottom:24px}article header img{width:100%;border-radius:14px;margin:0 0 26px}
.content{overflow-wrap:anywhere}.content img{max-width:100%;height:auto}.content table{max-width:100%!important}.content h2{font-size:26px;line-height:1.25;margin:34px 0 10px}.content h3{font-size:21px;margin:28px 0 8px}
.content blockquote{margin:22px 0;padding:4px 0 4px 18px;border-left:4px solid var(--acc);color:var(--mut)}.content figure{margin:22px 0}.content a{color:var(--acc)}
@media(prefers-color-scheme:dark){.content a{color:inherit}}
.mail{background:#f4f4f5;border-radius:14px;padding:8px 0;color:#18181b}
.share{display:flex;gap:10px;flex-wrap:wrap;font-size:14px;color:var(--mut);margin:26px 0}.share a{border:1px solid var(--line);border-radius:999px;padding:6px 12px;text-decoration:none}
.links{max-width:460px;margin:0 auto;display:grid;gap:12px;padding:8px 0 30px}.links a{display:block;text-align:center;border:1px solid var(--line);border-radius:14px;padding:15px;font-weight:650;text-decoration:none;background:var(--soft)}.links a:hover{border-color:var(--acc)}
footer.bot{border-top:1px solid var(--line);margin-top:48px}footer.bot .w{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:22px 18px;font-size:14px;color:var(--mut)}footer.bot a{text-decoration:none}
.badge{display:inline-flex;align-items:center;gap:6px}.badge b{color:var(--fg)}
.nf{text-align:center;padding:80px 0}`;

function shell(o: { pub: Pub; base: string; lang: Lang; title: string; description: string; canonical: string; body: string; image?: string | null; type?: string; jsonld?: unknown[]; noindex?: boolean; pages: { slug: string; title: string }[]; recs?: boolean }) {
  const t = L[o.lang];
  const links = JSON.parse(o.pub.links || "[]") as unknown[];
  const socials = JSON.parse(o.pub.socials || "{}") as Record<string, string>;
  const nav = [
    `<a href="${esc(o.base)}/">${t.home}</a>`,
    ...o.pages.map((p) => `<a href="${esc(o.base)}/${esc(p.slug)}">${esc(p.title)}</a>`),
    ...(links.length ? [`<a href="${esc(o.base)}/links">${t.links}</a>`] : []),
    ...(o.recs ? [`<a href="${esc(o.base)}/recommendations">${t.recs}</a>`] : []),
  ].join("");
  const socialHtml = Object.entries(socials)
    .filter(([, u]) => /^https:\/\//.test(u))
    .map(([k, u]) => `<a href="${esc(u)}" rel="me noopener">${esc(k === "x" ? "X" : k[0]!.toUpperCase() + k.slice(1))}</a>`)
    .join(" · ");
  const badge = planOf(o.pub.plan).whiteLabel
    ? ""
    : `<a class="badge" href="https://novaemail.online/?ref=site&utm_source=newsletter_site&utm_medium=badge">${t.powered} <b>NovaMail</b></a>`;
  const ld = (o.jsonld ?? []).map((j) => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, "\\u003c")}</script>`).join("");
  return `<!doctype html><html lang="${o.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(o.title)}</title><meta name="description" content="${esc(o.description)}"><link rel="canonical" href="${esc(o.canonical)}">
${o.noindex ? '<meta name="robots" content="noindex">' : ""}<meta property="og:site_name" content="${esc(o.pub.name)}"><meta property="og:title" content="${esc(o.title)}"><meta property="og:description" content="${esc(o.description)}"><meta property="og:url" content="${esc(o.canonical)}"><meta property="og:type" content="${o.type ?? "website"}">${o.image ? `<meta property="og:image" content="${esc(o.image)}"><meta name="twitter:card" content="summary_large_image">` : '<meta name="twitter:card" content="summary">'}
<link rel="alternate" type="application/rss+xml" title="${esc(o.pub.name)}" href="${esc(o.base)}/rss.xml">${o.pub.logo_url ? `<link rel="icon" href="${esc(o.pub.logo_url)}">` : ""}
<meta name="color-scheme" content="light dark"><style>${css(o.pub.accent)}</style>${ld}</head>
<body><header class="top"><div class="w"><a class="brand" href="${esc(o.base)}/">${o.pub.logo_url ? `<img src="${esc(o.pub.logo_url)}" alt="">` : ""}${esc(o.pub.name)}</a><nav class="top">${nav}</nav></div></header>
<main class="w">${o.body}</main>
<footer class="bot"><div class="w"><span>© ${new Date().getUTCFullYear()} ${esc(o.pub.name)}${socialHtml ? ` · ${socialHtml}` : ""} · <a href="${esc(o.base)}/rss.xml">${t.rss}</a></span>${badge}</div></footer></body></html>`;
}

function subscribeForm(env: Env, pub: Pub, lang: Lang, ref?: string | null) {
  if (!pub.form_id) return "";
  const t = L[lang];
  const refInput = ref ? `<input type="hidden" name="ref" value="${esc(ref)}">` : "";
  const action = `${env.PUBLIC_URL.replace(/\/$/, "")}/f/${pub.form_id}/submit`;
  return `<form class="sub" method="post" action="${esc(action)}"><label class="hp" aria-hidden="true">Website<input type="text" name="website" tabindex="-1" autocomplete="off"></label><input type="hidden" name="t" value="${Date.now()}"><input type="hidden" name="page" value="${esc(siteUrl(env, pub))}">${refInput}<input type="email" name="email" required maxlength="200" placeholder="${esc(t.email)}" aria-label="${esc(t.email)}" autocomplete="email"><button class="btn" type="submit">${esc(t.subscribe)}</button></form>`;
}

function headers(env: Env, extra: Record<string, string> = {}) {
  const formOrigin = new URL(env.PUBLIC_URL).origin;
  return {
    "content-type": "text/html; charset=utf-8",
    "content-security-policy": `default-src 'none'; img-src https: data:; style-src 'unsafe-inline'; font-src https: data:; form-action ${formOrigin}; base-uri 'none'; frame-ancestors 'none'`,
    "x-content-type-options": "nosniff",
    "referrer-policy": "strict-origin-when-cross-origin",
    "cache-control": "public, max-age=60, s-maxage=120",
    ...extra,
  };
}

async function livePages(env: Env, pubId: string, now: number) {
  const r = await env.DB.prepare("SELECT slug, title FROM posts WHERE publication_id = ? AND kind = 'page' AND status = 'published' AND published_at <= ? ORDER BY published_at LIMIT 8").bind(pubId, now).all<{ slug: string; title: string }>();
  return r.results;
}

function notFound(env: Env, pub: Pub, base: string, lang: Lang, pages: { slug: string; title: string }[]) {
  const t = L[lang];
  return new Response(
    shell({ pub, base, lang, title: `${t.notFound} · ${pub.name}`, description: t.notFoundText, canonical: `${siteUrl(env, pub)}/`, noindex: true, pages, body: `<div class="nf"><h1>${t.notFound}</h1><p>${t.notFoundText}</p><p><a class="btn" href="${esc(base)}/">${t.back}</a></p></div>` }),
    { status: 404, headers: headers(env, { "cache-control": "no-store" }) },
  );
}

const isVisible = (p: Pub | null): p is Pub => !!p && p.status === "active" && p.account_status === "active" && planOf(p.plan).canSend;

const PUB_SQL = "SELECT p.*, a.plan AS plan, a.status AS account_status FROM publications p JOIN accounts a ON a.id = p.account_id";

export async function publicationByHost(env: Env, host: string): Promise<Pub | null> {
  const p = await env.DB.prepare(`${PUB_SQL} WHERE p.custom_domain = ? AND p.domain_status = 'active'`).bind(host.toLowerCase()).first<Pub>();
  return isVisible(p) ? p : null;
}

/**
 * Serves one publication. `base` is the public prefix ("" on a custom domain, "/n/<slug>" on
 * novaemail.online) and `rest` is the path after it.
 */
/** Crawlers, link previews and monitors don't count as views (and don't spend database writes). */
const BOT_UA = /bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|monitor|uptime|curl|wget|python|httpclient|headless|lighthouse|okhttp|go-http/i;

export async function renderPublication(env: Env, pub: Pub, base: string, rest: string, url: URL, req?: Request): Promise<Response> {
  const lang = langOf(pub);
  const t = L[lang];
  const now = Date.now();
  const root = siteUrl(env, pub);
  const pages = await livePages(env, pub.id, now);
  const path = rest.replace(/\/+$/, "") || "/";
  const recList = await recommendationsFor(env, pub.id).catch(() => []);
  const recs = recList.length > 0;
  // ?ref=<code>: someone shared their referral link. Keep the code on the sign-up forms of this visit.
  const refParam = (url.searchParams.get("ref") ?? "").toLowerCase();
  const ref = /^[a-z0-9]{4,16}$/.test(refParam) && (await env.DB.prepare("SELECT 1 AS x FROM referral_codes WHERE code = ? AND publication_id = ?").bind(refParam, pub.id).first()) ? refParam : null;
  const invited = ref ? `<p class="invited" style="margin:0 0 14px;padding:10px 14px;border-radius:10px;background:var(--soft);font-weight:600">🎁 ${esc(t.invited)}</p>` : "";

  if (path === "/robots.txt") return new Response(`User-agent: *\nAllow: /\n\nSitemap: ${root}/sitemap.xml\n`, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } });
  if (path === `/${INDEXNOW_KEY}.txt`) return new Response(INDEXNOW_KEY, { headers: { "content-type": "text/plain; charset=utf-8" } });

  if (path === "/rss.xml" || path === "/feed") {
    const posts = await env.DB.prepare("SELECT * FROM posts WHERE publication_id = ? AND kind = 'post' AND status = 'published' AND published_at <= ? ORDER BY published_at DESC LIMIT 30").bind(pub.id, now).all<PostRow>();
    const items = posts.results
      .map((p) => {
        const link = postUrl(env, pub, p);
        return `<item><title>${xml(p.title)}</title><link>${xml(link)}</link><guid isPermaLink="true">${xml(link)}</guid><pubDate>${new Date(p.published_at!).toUTCString()}</pubDate><description>${xml(p.subtitle || excerpt(p.html, 300))}</description><content:encoded><![CDATA[${p.html.replace(/]]>/g, "]]]]><![CDATA[>")}]]></content:encoded></item>`;
      })
      .join("");
    const body = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${xml(pub.name)}</title><link>${xml(root)}/</link><atom:link href="${xml(root)}/rss.xml" rel="self" type="application/rss+xml"/><description>${xml(pub.tagline || pub.description || pub.name)}</description><language>${xml(lang)}</language>${pub.logo_url ? `<image><url>${xml(pub.logo_url)}</url><title>${xml(pub.name)}</title><link>${xml(root)}/</link></image>` : ""}${items}</channel></rss>`;
    return new Response(body, { headers: { "content-type": "application/rss+xml; charset=utf-8", "cache-control": "public, max-age=300" } });
  }

  if (path === "/sitemap.xml") {
    const rows = await env.DB.prepare("SELECT kind, slug, published_at, updated_at FROM posts WHERE publication_id = ? AND status = 'published' AND published_at <= ? ORDER BY published_at DESC LIMIT 5000").bind(pub.id, now).all<Pick<PostRow, "kind" | "slug" | "published_at" | "updated_at">>();
    const urls = [`<url><loc>${xml(root)}/</loc></url>`, ...rows.results.map((p) => `<url><loc>${xml(postUrl(env, pub, p))}</loc><lastmod>${new Date(Math.max(p.updated_at, p.published_at ?? 0)).toISOString()}</lastmod></url>`)];
    if (JSON.parse(pub.links || "[]").length) urls.push(`<url><loc>${xml(root)}/links</loc></url>`);
    return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join("")}</urlset>`, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=300" } });
  }

  const publisher = { "@type": "Organization", name: pub.name, url: `${root}/`, ...(pub.logo_url ? { logo: pub.logo_url } : {}) };

  if (path === "/") {
    const page = Math.max(1, Math.min(1000, parseInt(url.searchParams.get("page") ?? "1", 10) || 1));
    const rows = await env.DB.prepare("SELECT * FROM posts WHERE publication_id = ? AND kind = 'post' AND status = 'published' AND published_at <= ? ORDER BY published_at DESC LIMIT ? OFFSET ?")
      .bind(pub.id, now, PAGE_SIZE + 1, (page - 1) * PAGE_SIZE)
      .all<PostRow>();
    const posts = rows.results.slice(0, PAGE_SIZE);
    const items = posts
      .map((p) => `<a class="item" href="${esc(base)}/p/${esc(p.slug)}"><div><h3>${esc(p.title)}</h3><p>${esc(p.subtitle || excerpt(p.html, 170))}</p><small>${esc(fmtDate(p.published_at, lang))}</small></div>${p.cover_url ? `<img src="${esc(p.cover_url)}" alt="" loading="lazy">` : ""}</a>`)
      .join("");
    const pager = `<div class="pager"><span>${page > 1 ? `<a href="${esc(base)}/${page > 2 ? `?page=${page - 1}` : ""}">← ${t.newer}</a>` : ""}</span><span>${rows.results.length > PAGE_SIZE ? `<a href="${esc(base)}/?page=${page + 1}">${t.older} →</a>` : ""}</span></div>`;
    const hero =
      page === 1
        ? `<section class="hero">${pub.cover_url ? `<img class="cover" src="${esc(pub.cover_url)}" alt="">` : ""}<h1>${esc(pub.name)}</h1>${pub.tagline ? `<p>${esc(pub.tagline)}</p>` : ""}${invited}${subscribeForm(env, pub, lang, ref)}</section>`
        : "";
    const about = page === 1 && pub.description ? `<p style="color:var(--mut)">${esc(pub.description)}</p>` : "";
    const body = `${hero}${about}<h2 class="sec">${t.latest}</h2>${posts.length ? `<div class="list">${items}</div>` : `<p style="color:var(--mut)">${t.empty}</p>`}${pager}`;
    const desc = pub.tagline || pub.description || `${pub.name} newsletter`;
    const canonical = page > 1 ? `${root}/?page=${page}` : `${root}/`;
    return new Response(
      shell({
        pub,
        base,
        lang,
        pages,
        recs,
        body,
        title: page > 1 ? `${pub.name} · ${t.older} (${page})` : pub.tagline ? `${pub.name} — ${pub.tagline}` : pub.name,
        description: desc.slice(0, 160),
        canonical,
        image: pub.cover_url ?? pub.logo_url,
        jsonld: [{ "@context": "https://schema.org", "@type": "Blog", name: pub.name, description: desc, url: `${root}/`, inLanguage: lang, publisher, blogPost: posts.slice(0, 10).map((p) => ({ "@type": "BlogPosting", headline: p.title, url: postUrl(env, pub, p), datePublished: new Date(p.published_at!).toISOString() })) }],
      }),
      { headers: headers(env) },
    );
  }

  // Referral hub: the person's link, progress and rewards (private-ish: not indexed, not cached).
  const hubMatch = path.match(/^\/r\/([a-z0-9]{4,16})$/i);
  if (hubMatch) {
    const code = hubMatch[1]!.toLowerCase();
    const owner = await env.DB.prepare("SELECT email FROM referral_codes WHERE code = ? AND publication_id = ?").bind(code, pub.id).first<{ email: string }>();
    const program = owner ? await programFor(env, pub.id) : null;
    if (!owner || !program?.enabled) return notFound(env, pub, base, lang, pages);
    const n = await referralCount(env, pub, owner.email);
    const ms = parseMilestones(program.milestones);
    const link = `${root}/?ref=${code}`;
    const masked = owner.email.replace(/^(.)(.*)(@.*)$/, (_m, a: string, b: string, d: string) => `${a}${"•".repeat(Math.min(6, Math.max(2, b.length)))}${d}`);
    const shareText = encodeURIComponent(`${pub.name}${pub.tagline ? ` — ${pub.tagline}` : ""}`);
    const shareUrl = encodeURIComponent(link);
    const steps = ms
      .map((m) => {
        const done = n >= m.count;
        const pct = Math.min(100, Math.round((n / m.count) * 100));
        return `<div class="ms" style="border:1px solid var(--line);border-radius:12px;padding:14px;margin:10px 0${done ? ";border-color:var(--acc)" : ""}"><div style="display:flex;justify-content:space-between;gap:10px;align-items:baseline"><b>${esc(m.name)}</b><small style="color:var(--mut)">${done ? `✓ ${t.unlocked}` : `${esc(t.referrals(m.count))} · ${esc(t.left(m.count - n))}`}</small></div>${m.description ? `<p style="margin:6px 0 0;color:var(--mut);font-size:14px">${esc(m.description)}</p>` : ""}<div style="height:8px;border-radius:99px;background:var(--soft);margin-top:10px;overflow:hidden"><div style="height:100%;width:${pct}%;background:var(--acc)"></div></div></div>`;
      })
      .join("");
    const body = `<section class="hero"><h1>${esc(t.hubTitle)}</h1><p>${esc(t.hubLead)}</p></section><p style="color:var(--mut);font-size:14px;margin:0 0 6px">${esc(t.hubFor)} ${esc(masked)}</p><p style="font-size:28px;font-weight:800;margin:0 0 12px">${esc(t.referrals(n))}</p><input readonly value="${esc(link)}" aria-label="${esc(t.hubTitle)}" style="width:100%;box-sizing:border-box;padding:12px;border:1px solid var(--line);border-radius:10px;font:inherit;background:var(--soft);color:inherit"><div class="share"><span>${t.share}:</span><a href="https://wa.me/?text=${shareText}%20${shareUrl}" rel="noopener">WhatsApp</a><a href="https://x.com/intent/post?url=${shareUrl}&text=${shareText}" rel="noopener">X</a><a href="https://www.facebook.com/sharer/sharer.php?u=${shareUrl}" rel="noopener">Facebook</a><a href="https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}" rel="noopener">LinkedIn</a><a href="mailto:?subject=${shareText}&body=${shareUrl}">E-mail</a></div>${steps}`;
    return new Response(shell({ pub, base, lang, pages, recs, title: `${t.hubTitle} · ${pub.name}`, description: t.hubLead, canonical: `${root}/`, noindex: true, body }), { headers: headers(env, { "cache-control": "no-store" }) });
  }

  if (path === "/recommendations" && recs) {
    const cards = recList
      .map((r) => `<a class="item" href="${esc(siteUrl(env, r))}/" rel="noopener"><div><h3>${esc(r.name)}</h3><p>${esc(r.blurb || r.tagline || "")}</p><small>${esc(t.visit)} →</small></div>${r.logo_url ? `<img src="${esc(r.logo_url)}" alt="" loading="lazy" style="width:72px;height:72px;border-radius:16px;object-fit:cover">` : ""}</a>`)
      .join("");
    const body = `<section class="hero"><h1>${esc(t.recs)}</h1><p>${esc(t.recsLead)}</p></section><div class="list">${cards}</div>`;
    return new Response(shell({ pub, base, lang, pages, recs, title: `${t.recs} · ${pub.name}`, description: `${t.recsLead} ${pub.name}`.slice(0, 160), canonical: `${root}/recommendations`, body }), { headers: headers(env) });
  }

  if (path === "/links") {
    const links = JSON.parse(pub.links || "[]") as { label: string; url: string }[];
    if (!links.length) return notFound(env, pub, base, lang, pages);
    const body = `<section class="hero">${pub.logo_url ? `<img src="${esc(pub.logo_url)}" alt="" style="width:84px;height:84px;border-radius:22px;object-fit:cover;margin-bottom:14px">` : ""}<h1 style="font-size:30px">${esc(pub.name)}</h1>${pub.tagline ? `<p>${esc(pub.tagline)}</p>` : ""}</section><div class="links"><a href="${esc(base)}/" style="background:var(--acc);color:var(--on);border-color:var(--acc)">${esc(t.subscribe)} · ${esc(pub.name)}</a>${links.map((l) => `<a href="${esc(l.url)}" rel="noopener">${esc(l.label)}</a>`).join("")}</div>`;
    return new Response(shell({ pub, base, lang, pages, recs, title: `${pub.name} · ${t.links}`, description: (pub.tagline || pub.name).slice(0, 160), canonical: `${root}/links`, image: pub.logo_url, body }), { headers: headers(env) });
  }

  const postMatch = path.match(/^\/p\/([a-z0-9-]{1,80})$/);
  const pageMatch = !postMatch ? path.match(/^\/([a-z0-9-]{1,80})$/) : null;
  if (!postMatch && !pageMatch) return notFound(env, pub, base, lang, pages);
  const kind = postMatch ? "post" : "page";
  const slug = (postMatch ?? pageMatch)![1]!;
  const post = await env.DB.prepare("SELECT * FROM posts WHERE publication_id = ? AND kind = ? AND slug = ? AND status = 'published' AND published_at <= ?").bind(pub.id, kind, slug, now).first<PostRow>();
  if (!post) return notFound(env, pub, base, lang, pages);
  const ua = req?.headers.get("user-agent") ?? "";
  if (req && req.method === "GET" && ua && !BOT_UA.test(ua)) await env.DB.prepare("UPDATE posts SET views = views + 1 WHERE id = ?").bind(post.id).run();

  const canonical = postUrl(env, pub, post);
  const isEmailLayout = /<table\b/i.test(post.html);
  const content = `<div class="content${isEmailLayout ? " mail" : ""}">${post.html}</div>`;
  const shareUrl = encodeURIComponent(canonical);
  const shareText = encodeURIComponent(post.title);
  const share =
    kind === "post"
      ? `<div class="share"><span>${t.share}:</span><a href="https://wa.me/?text=${shareText}%20${shareUrl}" rel="noopener">WhatsApp</a><a href="https://x.com/intent/post?url=${shareUrl}&text=${shareText}" rel="noopener">X</a><a href="https://www.facebook.com/sharer/sharer.php?u=${shareUrl}" rel="noopener">Facebook</a><a href="https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}" rel="noopener">LinkedIn</a><a href="mailto:?subject=${shareText}&body=${shareUrl}">E-mail</a></div>`
      : "";
  let more = "";
  if (kind === "post") {
    const others = await env.DB.prepare("SELECT * FROM posts WHERE publication_id = ? AND kind = 'post' AND status = 'published' AND published_at <= ? AND id != ? ORDER BY published_at DESC LIMIT 3").bind(pub.id, now, post.id).all<PostRow>();
    if (others.results.length) more = `<h2 class="sec">${t.more}</h2><div class="list">${others.results.map((p) => `<a class="item" href="${esc(base)}/p/${esc(p.slug)}"><div><h3>${esc(p.title)}</h3><small>${esc(fmtDate(p.published_at, lang))}</small></div></a>`).join("")}</div>`;
  }
  const sub = pub.form_id ? `<div class="box"><h2>${esc(pub.name)}</h2>${pub.tagline ? `<p>${esc(pub.tagline)}</p>` : ""}${invited}${subscribeForm(env, pub, lang, ref)}</div>` : "";
  const description = (post.seo_description || post.subtitle || excerpt(post.html, 160)).slice(0, 170);
  const body = `<article><header><h1>${esc(post.title)}</h1>${post.subtitle ? `<p class="sub">${esc(post.subtitle)}</p>` : ""}${kind === "post" ? `<div class="meta">${esc(fmtDate(post.published_at, lang))}</div>` : ""}${post.cover_url ? `<img src="${esc(post.cover_url)}" alt="">` : ""}</header>${content}</article>${share}${sub}${more}`;
  const jsonld =
    kind === "post"
      ? [
          { "@context": "https://schema.org", "@type": "BlogPosting", headline: post.title, description, url: canonical, mainEntityOfPage: canonical, inLanguage: lang, datePublished: new Date(post.published_at!).toISOString(), dateModified: new Date(post.updated_at).toISOString(), author: publisher, publisher, ...(post.cover_url ? { image: post.cover_url } : {}) },
          { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: pub.name, item: `${root}/` }, { "@type": "ListItem", position: 2, name: post.title, item: canonical }] },
        ]
      : [{ "@context": "https://schema.org", "@type": "WebPage", name: post.title, description, url: canonical, inLanguage: lang, publisher }];
  return new Response(
    shell({ pub, base, lang, pages, recs, title: `${post.seo_title || post.title} · ${pub.name}`.slice(0, 120), description, canonical, image: post.cover_url ?? pub.cover_url ?? pub.logo_url, type: kind === "post" ? "article" : "website", jsonld, body }),
    { headers: headers(env) },
  );
}

/** novaemail.online/n/<slug>/<rest>. Redirects to the customer's own domain once it is active. */
export async function serveNewsletterPath(env: Env, url: URL, req?: Request): Promise<Response> {
  const m = url.pathname.match(/^\/n\/([a-z0-9-]{1,80})(\/.*)?$/);
  const slug = m?.[1];
  const pub = slug ? await env.DB.prepare(`${PUB_SQL} WHERE p.slug = ?`).bind(slug).first<Pub>() : null;
  if (!isVisible(pub)) {
    return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Newsletter not found</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;font:16px/1.6 system-ui,sans-serif;background:#fafafa;color:#18181b;padding:16px;text-align:center}</style></head><body><main><h1>Newsletter not found</h1><p>This newsletter doesn't exist or isn't public.</p><p><a href="/">NovaMail</a></p></main></body></html>`, {
      status: 404,
      headers: headers(env, { "cache-control": "no-store" }),
    });
  }
  if (!m![2] && !url.pathname.endsWith("/")) return new Response(null, { status: 301, headers: { location: `/n/${slug}/${url.search}` } });
  if (pub.custom_domain && pub.domain_status === "active") {
    return new Response(null, { status: 301, headers: { location: `https://${pub.custom_domain}${m![2] ?? "/"}${url.search}`, "cache-control": "public, max-age=3600" } });
  }
  return renderPublication(env, pub, `/n/${pub.slug}`, m![2] ?? "/", url, req);
}

/** novaemail.online/n/sitemap.xml: one child sitemap per public newsletter website (path-hosted ones). */
export async function serveNewsletterSitemapIndex(env: Env): Promise<Response> {
  const rows = await env.DB.prepare(`${PUB_SQL} WHERE p.status = 'active' AND a.status = 'active' AND (p.custom_domain IS NULL OR p.domain_status != 'active') ORDER BY p.updated_at DESC LIMIT 5000`).all<Pub>();
  const base = (env.APP_URL ?? env.PUBLIC_URL).replace(/\/$/, "");
  const items = rows.results.filter(isVisible).map((p) => `<sitemap><loc>${xml(`${base}/n/${p.slug}/sitemap.xml`)}</loc><lastmod>${new Date(p.updated_at).toISOString()}</lastmod></sitemap>`);
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${items.join("")}</sitemapindex>`, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=600" } });
}
