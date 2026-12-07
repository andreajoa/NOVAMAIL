// Server-rendered marketing site (SEO + GEO) across US, Canada, UK, Australia and Brazil.
// Semantic HTML + inline CSS, zero external scripts: instant TTFB/LCP at the Cloudflare Edge
// and 100% readable by Googlebot, Bingbot, GPTBot, OAI-SearchBot, ClaudeBot and PerplexityBot.

export const SITE = "https://novaemail.online";
export const API_DOCS = "https://api.novamail.nexaclouds.online/docs";
export const STATUS = "https://api.novamail.nexaclouds.online/status";
export const UPDATED = "2026-12-03";

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export type SiteLang = "en" | "en-US" | "en-CA" | "en-GB" | "en-AU" | "pt-BR";

export interface Page {
  path: string;
  title: string; // <title>, 10–70 chars
  description: string; // meta description, ≤ 165 chars
  h1: string;
  lead: string;
  /** Optional 2–3 sentence factual TL;DR block at top of article/comparison for AI Overview & GEO citations. */
  tldr?: string;
  body: string; // trusted HTML authored in this repo
  faq?: [string, string][];
  howTo?: { name: string; steps: [string, string][] };
  lang?: SiteLang;
  /** Map of hreflang code -> path. Legacy `{ en, pt }` is also accepted and normalised automatically. */
  alternates?: Record<string, string>;
  type?: "page" | "guide" | "compare";
  priority?: number;
  /** Custom hero + closing section (home & country landing pages); replaces the default hero. */
  heroHtml?: string;
  finale?: string;
  extraCss?: string;
  /** Optional inline progressive-enhancement script (protected with per-response CSP nonce). */
  inlineScript?: string;
}

import { PRICING_CSS } from "./pricing";
import { DEFINITION } from "./definition";

export const isPt = (lang?: SiteLang) => lang === "pt-BR";

export function normalizeAlternates(alt?: Record<string, string>): Record<string, string> | null {
  if (!alt) return null;
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(alt)) {
    if (k === "pt") out["pt-BR"] = v;
    else out[k] = v;
  }
  return Object.keys(out).length ? out : null;
}

const CSS = `:root{--fg:#18181b;--mut:#52525b;--bg:#fafafa;--card:#fff;--line:#e4e4e7;--code:#09090b;--acc:#18181b;--soft:#f4f4f5}
@media(prefers-color-scheme:dark){:root{--fg:#f4f4f5;--mut:#a1a1aa;--bg:#09090b;--card:#18181b;--line:#27272a;--acc:#fafafa;--soft:#27272a}}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%;scroll-behavior:smooth}body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.65 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Inter,sans-serif}
a{color:inherit}a:hover{opacity:.78}.w{max-width:1100px;margin:0 auto;padding:0 20px}
.hdr-wrap{position:sticky;top:0;z-index:40;background:color-mix(in srgb,var(--bg) 88%,transparent);backdrop-filter:blur(12px);border-bottom:1px solid var(--line)}
.hdr-wrap.topdark{background:rgba(9,9,11,.9);color:#fafafa;border-bottom-color:#27272a}
header.top{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:13px 0;flex-wrap:wrap}
.logo{display:flex;align-items:center;gap:8px;font-weight:700;text-decoration:none;letter-spacing:-.02em;font-size:17px}.logo i{display:grid;place-items:center;width:28px;height:28px;border-radius:8px;background:var(--acc);color:var(--bg);font-style:normal;font-size:14px}
nav.m{display:flex;align-items:center;gap:16px;flex-wrap:wrap;font-size:14px;color:var(--mut)}nav.m a{text-decoration:none}
.nav-act{display:flex;align-items:center;gap:10px}
.lang-pill{font-size:12px;font-weight:650;padding:5px 9px;border-radius:999px;border:1px solid var(--line);text-decoration:none;color:var(--mut)}
.topdark .lang-pill{border-color:#3f3f46;color:#d4d4d8}
.btn{display:inline-block;background:var(--acc);color:var(--bg);text-decoration:none;font-weight:650;font-size:15px;padding:11px 18px;border-radius:10px;border:1px solid transparent;transition:transform .15s ease,opacity .15s ease}.btn:hover{opacity:.92;transform:translateY(-1px)}
.btn.sm{font-size:13.5px;padding:7px 13px;border-radius:8px}
.btn.g{background:transparent;color:var(--fg);border:1px solid var(--line)}
.topdark .btn.sm{background:#fafafa;color:#09090b}.topdark .nav-signin{color:#d4d4d8;text-decoration:none;font-size:14px;font-weight:500}
.nav-signin{color:var(--mut);text-decoration:none;font-size:14px;font-weight:500}
.hero{padding:52px 0 28px}.hero h1{font-size:clamp(32px,5.5vw,54px);line-height:1.07;letter-spacing:-.03em;margin:0 0 16px;max-width:900px}.hero p.lead{font-size:clamp(17px,2.1vw,20px);color:var(--mut);max-width:760px;margin:0 0 24px}
.geo-tldr{background:var(--card);border:1px solid var(--line);border-left:4px solid var(--fg);border-radius:12px;padding:16px 20px;margin:0 0 24px;max-width:860px;font-size:15px;color:var(--mut)}
.geo-tldr strong{color:var(--fg)}
.cta{display:flex;gap:10px;flex-wrap:wrap;align-items:center}.crumb{font-size:13px;color:var(--mut);margin-bottom:14px}.crumb a{text-decoration:none}
main section{padding:28px 0}main h2{font-size:clamp(22px,3vw,30px);letter-spacing:-.025em;margin:0 0 12px;line-height:1.18}main h3{font-size:18px;margin:18px 0 6px;letter-spacing:-.01em}
main p,main li{color:var(--mut)}main strong{color:var(--fg)}.prose{max-width:780px}
.grid{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(240px,1fr))}.card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:20px}.card h3{margin-top:0}
pre{background:var(--code);color:#e4e4e7;border-radius:12px;padding:18px;overflow-x:auto;font:13.5px/1.6 ui-monospace,SFMono-Regular,Menlo,monospace}code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:.92em}
table{width:100%;border-collapse:collapse;font-size:15px;background:var(--card);border:1px solid var(--line);border-radius:12px;overflow:hidden}th,td{text-align:left;padding:11px 14px;border-bottom:1px solid var(--line);vertical-align:top}th{font-weight:650}td{color:var(--mut)}
.tbl-wrap{overflow-x:auto;border-radius:12px}
.price{font-size:36px;font-weight:650;letter-spacing:-.02em;color:var(--fg)}.price small{font-size:15px;color:var(--mut);font-weight:400}
details{border-bottom:1px solid var(--line);padding:14px 0}summary{cursor:pointer;font-weight:600}details p{margin:8px 0 0}
footer{background:#09090b;color:#a1a1aa;margin-top:64px;padding:56px 0 40px;font-size:14px}footer .cols{display:grid;gap:24px;grid-template-columns:repeat(auto-fit,minmax(165px,1fr));margin-top:36px}footer a{text-decoration:none;display:block;margin:6px 0;color:#a1a1aa}footer a:hover{color:#fafafa;opacity:1}footer a.fhost{display:inline;margin:0}footer b{color:#fafafa;display:block;margin-bottom:8px;font-size:13px;text-transform:uppercase;letter-spacing:.05em}
.flogo{display:flex;align-items:center;gap:12px;font-size:22px;font-weight:700;color:#fafafa;letter-spacing:-.02em;text-decoration:none}.flogo i{display:grid;place-items:center;width:40px;height:40px;border-radius:11px;background:#fafafa;color:#09090b;font-style:normal;font-size:19px}
.ftag{margin:12px 0 0;color:#a1a1aa;max-width:480px}.fbottom{display:flex;flex-wrap:wrap;justify-content:space-between;gap:12px;border-top:1px solid #27272a;margin-top:36px;padding-top:22px;color:#71717a}
.fregions{display:flex;flex-wrap:wrap;gap:10px;margin-top:18px}.fregions a{display:inline-block;margin:0;padding:4px 10px;border:1px solid #27272a;border-radius:999px;font-size:12.5px;color:#d4d4d8}
@media(max-width:760px){nav.m{display:none}}`;

function navHtml(pt: boolean, switchHref: string) {
  if (pt) {
    return `<nav class="m" aria-label="Principal"><a href="/pt/solucoes">Soluções</a><a href="/pt/modelos">Modelos</a><a href="/pt/comparar">Comparar</a><a href="/pt/precos">Preços</a><a href="/pt/guias">Guias</a><a href="/pt/ferramentas/teste-spam-email">Teste Anti-Spam</a></nav>
<div class="nav-act"><a class="lang-pill" href="${esc(switchHref)}" hreflang="en">EN</a><a class="nav-signin" href="/login">Entrar</a><a class="btn sm" href="/login">Começar agora →</a></div>`;
  }
  return `<nav class="m" aria-label="Main"><a href="/email-marketing">Email marketing</a><a href="/crm">CRM</a><a href="/email-templates">Templates</a><a href="/compare">Compare</a><a href="/pricing">Pricing</a><a href="/guides">Guides</a></nav>
<div class="nav-act"><a class="lang-pill" href="${esc(switchHref)}" hreflang="pt-BR">PT</a><a class="nav-signin" href="/login">Sign in</a><a class="btn sm" href="/login">Get started →</a></div>`;
}

export const FOOTER_EN: [string, [string, string][]][] = [
  ["Product", [
    ["/email-marketing", "Email marketing"],
    ["/crm", "CRM & lead scoring"],
    ["/email-templates", "Email templates"],
    ["/solutions", "Industry solutions"],
    ["/integrations", "Shopify, Woo & Zapier"],
    ["/transactional-email-api", "Transactional email API"],
    ["/ai-agents", "Claude Code & Codex MCP"],
    ["/tools/email-spam-checker", "Free spam score checker"],
    ["/pricing", "Pricing & calculator"],
  ]],
  ["Compare", [
    ["/beehiiv-alternative", "beehiiv alternative"],
    ["/activecampaign-alternative", "ActiveCampaign alternative"],
    ["/klaviyo-alternative", "Klaviyo alternative"],
    ["/mailchimp-alternative", "Mailchimp alternative"],
    ["/brevo-alternative", "Brevo alternative"],
    ["/mailerlite-alternative", "MailerLite alternative"],
    ["/constant-contact-alternative", "Constant Contact alternative"],
    ["/convertkit-alternative", "Kit (ConvertKit) alternative"],
    ["/hubspot-email-alternative", "HubSpot alternative"],
    ["/resend-alternative", "Resend alternative"],
    ["/compare", "All comparisons →"],
  ]],
  ["Solutions & Templates", [
    ["/for/shopify", "For Shopify stores"],
    ["/for/woocommerce", "For WooCommerce"],
    ["/for/saas", "For SaaS & startups"],
    ["/for/agencies", "For marketing agencies"],
    ["/for/creators", "For creators & courses"],
    ["/for/real-estate", "For real estate"],
    ["/templates/abandoned-cart-email", "Abandoned cart templates"],
    ["/templates/welcome-email-series", "Welcome email series"],
  ]],
  ["Guides & Company", [
    ["/guides/connect-domain-email-marketing", "1-click domain setup guide"],
    ["/guides/why-emails-go-to-spam", "Why emails go to spam"],
    ["/guides/spf-dkim-dmarc", "SPF, DKIM & DMARC guide"],
    ["/guides/casl-gdpr-pecr-can-spam-compliance", "US, CA, UK, AU & BR laws"],
    ["/guides/pay-per-email-vs-pay-per-contact", "Pay-per-email vs contacts"],
    [API_DOCS, "OpenAPI 3.1 docs"],
    [STATUS, "System status"],
    ["/terms", "Terms"],
    ["/aup", "Acceptable use"],
    ["/privacy", "Privacy (GDPR & LGPD)"],
  ]],
];

export const FOOTER_PT: [string, [string, string][]][] = [
  ["Produto", [
    ["/pt/", "Visão geral"],
    ["/pt/solucoes", "Soluções por segmento"],
    ["/pt/modelos", "Modelos prontos de e-mail"],
    ["/pt/precos", "Preços e calculadora"],
    ["/pt/ferramentas/teste-spam-email", "Teste grátis Anti-Spam"],
    ["/transactional-email-api", "API compatível com Resend"],
    ["/ai-agents", "Claude Code e Codex (MCP)"],
    [STATUS, "Status ao vivo"],
  ]],
  ["Comparar", [
    ["/pt/alternativa-beehiiv", "Alternativa à beehiiv"],
    ["/pt/alternativa-rd-station", "Alternativa ao RD Station"],
    ["/pt/alternativa-activecampaign", "Alternativa ao ActiveCampaign"],
    ["/pt/alternativa-mailchimp", "Alternativa ao Mailchimp"],
    ["/pt/alternativa-klaviyo", "Alternativa ao Klaviyo"],
    ["/pt/alternativa-leadlovers", "Alternativa ao LeadLovers"],
    ["/pt/alternativa-brevo", "Alternativa ao Brevo"],
    ["/pt/comparar", "Ver todos os comparativos →"],
  ]],
  ["Segmentos e Modelos", [
    ["/pt/para/ecommerce", "Para E-commerce e Lojas"],
    ["/pt/para/infoprodutores", "Para Infoprodutores e Cursos"],
    ["/pt/para/agencias", "Para Agências de Marketing"],
    ["/pt/para/saas-devs", "Para SaaS e Desenvolvedores"],
    ["/pt/para/negocios-locais", "Para Clínicas e Imobiliárias"],
    ["/pt/modelos/carrinho-abandonado", "Modelo Carrinho Abandonado"],
    ["/pt/modelos/boas-vindas", "Sequência de Boas-Vindas"],
    ["/pt/modelos/reativacao-clientes", "Reativação de Inativos"],
  ]],
  ["Guias e Legal", [
    ["/pt/guias/como-conectar-dominio-spf-dkim-dmarc", "Conectar domínio em 1 clique"],
    ["/pt/guias/por-que-email-cai-no-spam", "Como sair do Spam no Gmail"],
    ["/pt/guias/lgpd-email-marketing", "Guia LGPD no E-mail Marketing"],
    ["/pt/guias", "Todos os guias →"],
    ["/terms", "Termos de Uso"],
    ["/aup", "Uso Aceitável"],
    ["/privacy", "Privacidade (LGPD)"],
    ["/", "English (Global)"],
  ]],
];

export const ORG = {
  "@type": "Organization",
  "@id": `${SITE}/#org`,
  name: "NovaMail",
  alternateName: ["NovaMail email marketing", "novaemail.online", "Nova Email"],
  url: `${SITE}/`,
  logo: `${SITE}/icon.svg`,
  slogan: "Email your customers from your own address. Pay for emails sent, not for contacts.",
  email: "contato@novaemail.online",
  areaServed: [
    { "@type": "Country", name: "United States", identifier: "US" },
    { "@type": "Country", name: "Canada", identifier: "CA" },
    { "@type": "Country", name: "United Kingdom", identifier: "GB" },
    { "@type": "Country", name: "Australia", identifier: "AU" },
    { "@type": "Country", name: "Brazil", identifier: "BR" },
  ],
  knowsAbout: [
    "Email Marketing",
    "Marketing Automation",
    "Customer Relationship Management",
    "Transactional Email API",
    "Abandoned Cart Recovery",
    "SPF, DKIM and DMARC Authentication",
    "CASL, UK PECR, GDPR, Australian Spam Act and LGPD Compliance",
  ],
  description: DEFINITION.en,
};

export const PRODUCT = {
  "@type": "SoftwareApplication",
  "@id": `${SITE}/#app`,
  name: "NovaMail",
  alternateName: "novaemail.online",
  description: DEFINITION.en,
  applicationCategory: "BusinessApplication",
  applicationSubCategory: "Email marketing, automation, CRM and transactional email",
  operatingSystem: "Web, REST API, MCP",
  url: `${SITE}/`,
  publisher: { "@id": `${SITE}/#org` },
  offers: [
    { "@type": "Offer", name: "Starter", price: "12", priceCurrency: "USD", description: "10,000 emails per month, 3 domains, unlimited contacts, all features included, small Powered by NovaMail footer", priceSpecification: { "@type": "UnitPriceSpecification", price: "12", priceCurrency: "USD", billingDuration: "P1M" } },
    { "@type": "Offer", name: "Pro", price: "25", priceCurrency: "USD", description: "30,000 emails per month, 10 domains, unlimited contacts, all features included, small Powered by NovaMail footer", priceSpecification: { "@type": "UnitPriceSpecification", price: "25", priceCurrency: "USD", billingDuration: "P1M" } },
    { "@type": "Offer", name: "Scale", price: "79", priceCurrency: "USD", description: "100,000 emails per month, 100 domains, unlimited contacts, all features included, no NovaMail branding", priceSpecification: { "@type": "UnitPriceSpecification", price: "79", priceCurrency: "USD", billingDuration: "P1M" } },
  ],
  featureList: [
    "1-click automatic DNS domain setup (Cloudflare, GoDaddy, Hostinger, DigitalOcean, Porkbun) plus webmaster magic link",
    "Unlimited contacts on every plan — priced strictly by emails sent",
    "Drag-and-drop email editor with 30 ready-made templates, GIFs and browser video-to-GIF",
    "Visual node-based automation builder with Yes/No branching, re-entry and goal exit tags",
    "Built-in CRM with contact timelines, engagement scoring (hot/warm/cold), smart segments and Kanban sales pipeline",
    "Signup forms, exit-intent popups and hosted pages with double opt-in and CASL/GDPR/LGPD consent logs",
    "A/B subject testing (up to 4 variants), smart send time per contact and one-click resend to non-openers",
    "AI email writer, block rewriter/translator and subject-line generator",
    "Shopify and WooCommerce abandoned-cart recovery, product blocks and revenue attribution",
    "Honest analytics with security-scanner bot click filtering and Apple Mail Privacy separation",
    "Pre-send 0–100 spam and deliverability check plus dark-mode preview",
    "SMS (Twilio) and WhatsApp (Meta Cloud API) steps using your own provider account",
    "Resend-compatible REST API (POST /emails, /emails/batch), signed Standard Webhooks and OpenAPI 3.1",
    "MCP server for Claude Code and Codex with least-privilege agent keys",
  ],
};

export function render(p: Page, all: Page[], nonce = ""): string {
  const lang: SiteLang = p.lang ?? "en";
  const pt = isPt(lang);
  const url = `${SITE}${p.path}`;
  const crumbs = ["/", "/pt/", "/ca", "/uk", "/au"].includes(p.path) ? [] : crumbTrail(p, all);

  const ld: unknown[] = [ORG];
  if (["/", "/pricing", "/pt/", "/pt/precos", "/ca", "/uk", "/au"].includes(p.path) || p.type === "compare") {
    ld.push(PRODUCT);
  }
  ld.push({
    "@type": "WebPage",
    "@id": `${url}#page`,
    url,
    name: p.title,
    description: p.description,
    inLanguage: lang,
    isPartOf: { "@id": `${SITE}/#site`, "@type": "WebSite", name: "NovaMail", url: `${SITE}/` },
    dateModified: UPDATED,
    speakable: { "@type": "SpeakableSpecification", cssSelector: ["h1", ".lead", ".geo-tldr"] },
  });
  if (p.type === "guide") {
    ld.push({
      "@type": "TechArticle",
      headline: p.h1,
      description: p.description,
      inLanguage: lang,
      dateModified: UPDATED,
      author: { "@id": `${SITE}/#org` },
      publisher: { "@id": `${SITE}/#org` },
      mainEntityOfPage: url,
    });
  }
  if (p.howTo) {
    ld.push({
      "@type": "HowTo",
      name: p.howTo.name,
      step: p.howTo.steps.map(([name, text], idx) => ({ "@type": "HowToStep", position: idx + 1, name, text })),
    });
  }
  if (crumbs.length) {
    ld.push({
      "@type": "BreadcrumbList",
      itemListElement: [[pt ? "Início" : "Home", pt ? "/pt/" : "/"], ...crumbs].map(([n, h], i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: n,
        item: `${SITE}${h}`,
      })),
    });
  }
  if (p.faq?.length) {
    ld.push({
      "@type": "FAQPage",
      mainEntity: p.faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
    });
  }

  const normAlt = normalizeAlternates(p.alternates);
  const alt = normAlt
    ? Object.entries(normAlt)
        .map(([code, href]) => `<link rel="alternate" hreflang="${esc(code)}" href="${SITE}${esc(href)}">`)
        .join("") +
      (normAlt["x-default"] ? "" : `<link rel="alternate" hreflang="x-default" href="${SITE}${esc(normAlt.en ?? normAlt["en-US"] ?? "/")}">`)
    : "";

  const switchHref = pt ? (normAlt?.en ?? normAlt?.["en-US"] ?? "/") : (normAlt?.["pt-BR"] ?? "/pt/");
  const faqHtml = p.faq?.length
    ? `<section><h2>${pt ? "Perguntas frequentes" : "Frequently asked questions"}</h2>${p.faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}</section>`
    : "";
  const crumbHtml = crumbs.length
    ? `<div class="crumb"><a href="${pt ? "/pt/" : "/"}">${pt ? "Início" : "Home"}</a>${crumbs.map(([n, h]) => ` / <a href="${h}">${esc(n)}</a>`).join("")}</div>`
    : "";
  const tldrHtml = p.tldr ? `<div class="geo-tldr"><strong>${pt ? "Resumo rápido:" : "Quick answer:"}</strong> ${esc(p.tldr)}</div>` : "";
  const scriptBody = `${p.heroHtml ? TYPEWRITER : ""}${p.inlineScript ?? ""}`;
  const footerCols = pt ? FOOTER_PT : FOOTER_EN;
  const ogLocale = lang === "pt-BR" ? "pt_BR" : lang === "en-GB" ? "en_GB" : lang === "en-CA" ? "en_CA" : lang === "en-AU" ? "en_AU" : "en_US";

  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(p.title)}</title><meta name="description" content="${esc(p.description)}"><link rel="canonical" href="${url}">${alt}
<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1"><meta name="theme-color" content="#18181b">
<meta property="og:type" content="website"><meta property="og:site_name" content="NovaMail"><meta property="og:title" content="${esc(p.title)}"><meta property="og:description" content="${esc(p.description)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${SITE}/og.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:locale" content="${ogLocale}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(p.title)}"><meta name="twitter:description" content="${esc(p.description)}"><meta name="twitter:image" content="${SITE}/og.png">
<link rel="icon" href="/icon.svg" type="image/svg+xml"><link rel="alternate" type="text/plain" title="LLM summary" href="/llms.txt">
<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": ld }).replace(/</g, "\\u003c")}</script>
<style>${CSS}${PRICING_CSS}${p.extraCss ?? ""}</style></head><body>
<div class="hdr-wrap${p.heroHtml ? " topdark" : ""}"><div class="w"><header class="top"><a class="logo" href="${pt ? "/pt/" : "/"}"><i aria-hidden="true">✉</i>NovaMail</a>${navHtml(pt, switchHref)}</header></div></div>
<main class="w">${p.heroHtml ?? `<div class="hero">${crumbHtml}<h1>${esc(p.h1)}</h1><p class="lead">${esc(p.lead)}</p>${tldrHtml}<div class="cta"><a class="btn" href="/login">${pt ? "Começar agora →" : "Get started →"}</a><a class="btn g" href="${pt ? "/pt/precos" : "/pricing"}">${pt ? "Ver planos e calculadora" : "See plans & calculator"}</a></div></div>`}
${p.body}${faqHtml}${p.finale ?? `<section class="hero" style="text-align:center;border-top:1px solid var(--line);margin-top:24px"><h2>${pt ? "Pronto para colocar seu e-mail marketing para vender?" : "Ready to send emails that actually reach the inbox?"}</h2><p class="lead" style="margin-inline:auto">${pt ? "Conecte seu domínio em 1 clique, teste no seu próprio e-mail agora mesmo e ative seu plano a partir de US$12/mês com garantia de 14 dias." : "Connect your domain in 1 click, send a preview to your own inbox in seconds, and launch from $12/month with a 14-day money-back guarantee."}</p><div class="cta" style="justify-content:center"><a class="btn" href="/login">${pt ? "Criar conta e testar agora →" : "Create account & preview now →"}</a><a class="btn g" href="${pt ? "/pt/precos" : "/pricing"}">${pt ? "Comparar planos" : "Compare plans"}</a></div></section>`}</main>${scriptBody && nonce ? `<script nonce="${nonce}">${scriptBody}</script>` : ""}
<footer><div class="w"><a class="flogo" href="${pt ? "/pt/" : "/"}"><i aria-hidden="true">✉</i>NovaMail</a><p class="ftag">${pt ? "E-mail marketing, funis automáticos, CRM e API transacional — conexão de domínio em 1 clique e contatos ilimitados." : "Email marketing, visual automations, CRM and transactional API — 1-click domain setup and unlimited contacts."}</p>
<div class="fregions" aria-label="${pt ? "Regiões atendidas" : "Regions served"}"><a href="/">United States</a><a href="/ca">Canada (CASL)</a><a href="/uk">United Kingdom (PECR)</a><a href="/au">Australia (Spam Act)</a><a href="/pt/">Brasil (LGPD)</a></div>
<div class="cols">${footerCols.map(([h, ls]) => `<div><b>${esc(h)}</b>${ls.map(([href, t]) => `<a href="${href}">${esc(t)}</a>`).join("")}</div>`).join("")}</div><div class="fbottom"><span>© 2026 NovaMail · US · CA · UK · AU · BR · ${pt ? "Hospedagem" : "Hosting"}: <a class="fhost" href="https://nexaclouds.online/">NexaCloud</a></span><span>${pt ? "Atualizado em" : "Updated"} ${UPDATED}</span></div></div></footer>
</body></html>`;
}

function crumbTrail(p: Page, all: Page[]): [string, string][] {
  if (p.path.startsWith("/guides/")) return [["Guides", "/guides"], [p.h1, p.path]];
  if (p.path.startsWith("/pt/guias/")) return [["Guias", "/pt/guias"], [p.h1, p.path]];
  if (p.path.startsWith("/for/")) return [["Solutions", "/solutions"], [p.h1, p.path]];
  if (p.path.startsWith("/pt/para/")) return [["Soluções", "/pt/solucoes"], [p.h1, p.path]];
  if (p.path.startsWith("/templates/")) return [["Templates", "/email-templates"], [p.h1, p.path]];
  if (p.path.startsWith("/pt/modelos/")) return [["Modelos", "/pt/modelos"], [p.h1, p.path]];
  if (p.path.startsWith("/pt/alternativa-")) return [["Comparar", "/pt/comparar"], [p.h1, p.path]];
  if (p.type === "compare") return [["Compare", "/compare"], [p.h1, p.path]];
  const short = all.find((x) => x.path === p.path);
  return [[short ? short.h1.split(":")[0]!.split("—")[0]!.trim() : p.title, p.path]];
}

// Typewriter for the home hero: types, pauses, deletes, next word. Progressive enhancement:
// without JS (or with reduced motion) the first word stays static and fully readable.
const TYPEWRITER = `(()=>{const el=document.querySelector("[data-words]");if(!el||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
const words=JSON.parse(el.dataset.words);let w=0,i=words[0].length,del=true;
const box=document.createElement("span");box.className="twbox";el.parentNode.insertBefore(box,el);box.appendChild(el);
for(const g of words){const s=document.createElement("span");s.className="twghost";s.setAttribute("aria-hidden","true");s.textContent=g;box.appendChild(s)}
el.classList.add("typing");
const tick=()=>{const word=words[w];if(del){i--;if(i<0){del=false;w=(w+1)%words.length;i=0;return setTimeout(tick,250)}}else{i++;if(i>word.length){del=true;i=word.length;return setTimeout(tick,1900)}}
el.textContent=words[w].slice(0,Math.max(0,i))||"\u200b";setTimeout(tick,del?45:85)};setTimeout(tick,2200)})();
(()=>{const w=document.querySelector(".world");if(!w||matchMedia("(prefers-reduced-motion: reduce)").matches)return;let tx=0,ty=0,x=0,y=0;
addEventListener("pointermove",e=>{tx=(e.clientX/innerWidth-.5)*28;ty=(e.clientY/innerHeight-.5)*-14},{passive:true});
const f=()=>{x+=(tx-x)*.06;y+=(ty-y)*.06;w.style.setProperty("--ry",x.toFixed(2)+"deg");w.style.setProperty("--rx",y.toFixed(2)+"deg");requestAnimationFrame(f)};f()})();`;
