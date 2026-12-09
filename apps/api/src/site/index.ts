// Marketing site router: server-rendered pages + crawler files (robots, sitemap, llms.txt, IndexNow).
import { CHAT_JS } from "./chat";
import { PRODUCT_PAGES } from "./product";
import { LEGAL_PAGES } from "./legal";
import { SUPPORT_PAGES } from "./support";
import { NEWSLETTER_GUIDES } from "./longtail-newsletter";
import { DEFINITION, KEY_FACTS_EN } from "./definition";
import { API_DOCS, esc, normalizeAlternates, render, SITE, UPDATED, type Page } from "./layout";
import { GEO_PAGES } from "./geo-pages";
import { LONGTAIL_EN } from "./longtail-en";
import { LONGTAIL_PT } from "./longtail-pt";
import { PAGES } from "./pages";
import { PAGES2 } from "./pages2";

export const ALL: Page[] = [...PAGES, ...PAGES2, ...GEO_PAGES, ...LONGTAIL_EN, ...LONGTAIL_PT, ...PRODUCT_PAGES, ...LEGAL_PAGES, ...SUPPORT_PAGES, ...NEWSLETTER_GUIDES];
const BY_PATH = new Map(ALL.map((p) => [p.path, p]));

// IndexNow key (public by design: the key file proves we own the host).
export const INDEXNOW_KEY = "7c1f3a9e5b2d4c8a9f0e1d2c3b4a5f6e";

const AI_BOTS = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "Claude-User", "PerplexityBot", "Perplexity-User", "Google-Extended", "Applebot-Extended", "Bingbot", "DuckAssistBot", "meta-externalagent", "CCBot"];

function robots() {
  return `# NovaMail — crawlers welcome on the public site; the dashboard API is private.
User-agent: *
Allow: /
Disallow: /api/
Disallow: /login

${AI_BOTS.map((b) => `User-agent: ${b}\nAllow: /\nDisallow: /api/`).join("\n\n")}

Sitemap: ${SITE}/sitemap.xml
Sitemap: ${SITE}/n/sitemap.xml
`;
}

function sitemap() {
  const urls = ALL.map((p) => {
    const norm = normalizeAlternates(p.alternates);
    const alt = norm
      ? Object.entries(norm)
          .map(([code, href]) => `<xhtml:link rel="alternate" hreflang="${esc(code)}" href="${SITE}${esc(href)}"/>`)
          .join("") +
        (norm["x-default"] ? "" : `<xhtml:link rel="alternate" hreflang="x-default" href="${SITE}${esc(norm.en ?? norm["en-US"] ?? "/")}"/>`)
      : "";
    return `<url><loc>${SITE}${p.path}</loc><lastmod>${UPDATED}</lastmod><priority>${(p.priority ?? 0.5).toFixed(2)}</priority>${alt}</url>`;
  }).join("");
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls}</urlset>`;
}

export const strip = (html: string) => html.replace(/<pre><code>([\s\S]*?)<\/code><\/pre>/g, "\n```\n$1\n```\n").replace(/<li>/g, "\n- ").replace(/<(h2|h3)[^>]*>/g, "\n\n## ").replace(/<[^>]+>/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&").replace(/[ \t]+/g, " ").replace(/\n /g, "\n").trim();

// https://llmstxt.org — a concise, factual map for AI assistants (ChatGPT, Claude, Perplexity, Gemini).
function llms() {
  const en = ALL.filter((p) => (p.lang ?? "en").startsWith("en"));
  const pt = ALL.filter((p) => p.lang === "pt-BR");
  return `# NovaMail (novaemail.online)

> ${DEFINITION.en}

## Key facts (plain language)
${KEY_FACTS_EN.map((f) => `- ${f}`).join("\n")}

## Technical details (for developers)
- Sign up: ${SITE}/login (passwordless 6-digit code; account setup needs no card, includes up to 5 preview test sends/day to the owner's own email; external sending requires a plan)
- 1-Click Domain DNS: automatic setup for Cloudflare, GoDaddy, Hostinger, DigitalOcean and Porkbun (credentials used once in memory, never stored), live DoH detection for 15 DNS hosts, BIND zone export, and 7-day read-only webmaster share links
- API base URL: https://api.novamail.nexaclouds.online — compatible with official Resend SDKs (set baseUrl)
- Delivery: Amazon SES (us-east-2), 2048-bit DKIM-signed with the customer's isolated sending subdomain (e.g. mail.yourbrand.com)
- Authentication & compliance: SPF, DKIM (2048-bit), DMARC, RFC 8058 one-click unsubscribe; built-in compliance workflows for US CAN-SPAM, Canada CASL, UK GDPR/PECR, Australia Spam Act 2003 and Brazil LGPD
- 1-Click Competitor Migration: direct API import of active contacts, tags and custom fields from ActiveCampaign, Mailchimp and Brevo
- Editor & Conditional Content: drag-and-drop editor, 30 ready-made templates, conditional blocks ({{#if tag:vip}}...{{else}}...{{/if}}), custom CRM merge fields, GIFs, video-to-GIF, raw HTML
- Visual Automations (Funnels): AI Prompt-to-Funnel builder + visual node canvas with 7 triggers (list, tag, form, order, page visit, deal stage, API), re-entry, conversion exit goals, business-hours waits, 50/50 A/B splits, Yes/No conditions, CRM deal/task creation, outbound HTTPS webhooks, email and SMS/WhatsApp steps
- Signup Forms: inline, popup (delay/scroll/exit-intent) and hosted pages; custom CRM fields; instant lead-magnet URL delivery; double opt-in; consent proof logs
- Campaigns: dynamic send-time segments, live tag exclusions (e.g. -purchased), A/B subject tests with automatic winner, smart send time per contact, resend to non-openers
- CRM, Site Tracking & Sales Pipeline: living contact timeline, 0–100 engagement + intent scoring, first-party /t/site.js pixel, Kanban deals, tasks and weighted forecast
- E-commerce & Digital Products: signed webhooks for Shopify, WooCommerce, Stripe, Hotmart, Kiwify and Asaas; abandoned cart/Pix/invoice recovery; last-click revenue attribution
- Reports & Free Tool: bot-filtered click analytics, Apple Mail Privacy separation, and public 0–100 spam score checker (${SITE}/tools/email-spam-checker)
- MCP server for Claude Code & Codex: https://api.novamail.nexaclouds.online/mcp (least-privilege agent keys)
- API reference (OpenAPI 3.1): ${API_DOCS} · spec: https://api.novamail.nexaclouds.online/openapi.json

## Product & Regional Pages (US, CA, UK, AU)
${en.filter((p) => !p.path.startsWith("/guides") && !["/terms", "/aup", "/privacy"].includes(p.path) && p.type !== "compare").map((p) => `- [${p.h1}](${SITE}${p.path}): ${p.description}`).join("\n")}

## Competitor Comparisons
${en.filter((p) => p.type === "compare").map((p) => `- [${p.h1}](${SITE}${p.path}): ${p.description}`).join("\n")}

## Deliverability & Compliance Guides
${en.filter((p) => p.type === "guide").map((p) => `- [${p.h1}](${SITE}${p.path}): ${p.description}`).join("\n")}

## Brasil / Português (pt-BR)
${pt.map((p) => `- [${p.h1}](${SITE}${p.path}): ${p.description}`).join("\n")}

## Optional
- [Full text of every page](${SITE}/llms-full.txt)
- [Terms](${SITE}/terms) · [Acceptable use](${SITE}/aup) · [Privacy](${SITE}/privacy)
`;
}

function llmsFull() {
  return ALL.filter((p) => (p.lang ?? "en").startsWith("en"))
    .map((p) => `# ${p.h1}\nURL: ${SITE}${p.path}\n\n${p.tldr ? `Summary: ${p.tldr}\n\n` : ""}${p.lead}\n\n${strip(p.body)}${p.faq?.length ? `\n\n## FAQ\n${p.faq.map(([q, a]) => `Q: ${q}\nA: ${a}`).join("\n\n")}` : ""}`)
    .join("\n\n---\n\n");
}

const ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#18181b"/><path d="M8 11l8 6 8-6M8 11v10h16V11" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>`;

const text = (body: string, type: string, maxAge = 3600) =>
  new Response(body, { headers: { "content-type": `${type}; charset=utf-8`, "cache-control": `public, max-age=${maxAge}, s-maxage=${maxAge * 6}` } });

/** Returns a response for public-site paths, or null to let the app handle the request. */
export function site(req: Request, hasSession: boolean): Response | null {
  if (req.method !== "GET" && req.method !== "HEAD") return null;
  const path = new URL(req.url).pathname;
  switch (path) {
    case "/robots.txt": return text(robots(), "text/plain");
    case "/sitemap.xml": return text(sitemap(), "application/xml");
    case "/llms.txt": return text(llms(), "text/plain");
    case "/llms-full.txt": return text(llmsFull(), "text/plain");
    case "/icon.svg": return text(ICON, "image/svg+xml", 86400);
    case "/chat.js": return text(CHAT_JS, "text/javascript", 3600);
    case `/${INDEXNOW_KEY}.txt`: return text(INDEXNOW_KEY, "text/plain", 86400);
    // Retired page (NovaMail no longer offers SMTP): send old links to the API page.
    case "/beehiiv-alternative": return new Response(null, { status: 301, headers: { location: `${SITE}/features`, "cache-control": "public, max-age=86400" } });
    case "/pt/alternativa-beehiiv": return new Response(null, { status: 301, headers: { location: `${SITE}/pt/recursos`, "cache-control": "public, max-age=86400" } });
    case "/smtp-relay": return new Response(null, { status: 301, headers: { location: `${SITE}/transactional-email-api`, "cache-control": "public, max-age=86400" } });
  }
  // Signed-in users visiting "/" get the dashboard; everyone else (and every crawler) gets the site.
  if (path === "/" && hasSession) return null;
  const p = BY_PATH.get(path) ?? BY_PATH.get(path.replace(/\/$/, "")) ?? (path === "/pt" ? BY_PATH.get("/pt/") : undefined);
  if (!p) return null;
  const nonce = p.heroHtml || p.inlineScript ? btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16)))) : "";
  const res = text(render(p, ALL, nonce), "text/html", 600);
  // Per-response nonce: only our own inline script may run on the page.
  res.headers.set("content-security-policy", `default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:; script-src 'self'${nonce ? ` 'nonce-${nonce}'` : ""}; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'`);
  if (nonce) res.headers.set("cache-control", "public, max-age=0, s-maxage=0, must-revalidate");
  res.headers.set("x-robots-tag", "index, follow");
  res.headers.set("link", `<${SITE}${p.path}>; rel="canonical"`);
  return res;
}

export function sitemapUrls() {
  return ALL.map((p) => `${SITE}${p.path}`);
}

export { esc };
