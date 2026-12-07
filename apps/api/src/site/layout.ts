// Server-rendered marketing site (SEO + GEO) across US, Canada, UK, Australia and Brazil.
// Semantic HTML + inline CSS, zero external scripts: instant TTFB/LCP at the Cloudflare Edge
// and 100% readable by Googlebot, Bingbot, GPTBot, OAI-SearchBot, ClaudeBot and PerplexityBot.

export const SITE = "https://novaemail.online";
export const API_DOCS = "https://api.novamail.nexaclouds.online/docs";
export const STATUS = "https://api.novamail.nexaclouds.online/status";
export const UPDATED = "2026-12-03";

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export type SiteLang = "en" | "en-US" | "en-CA" | "en-GB" | "en-AU" | "en-NZ" | "pt-BR";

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
  /** Keep the light header even with a custom hero (the new home). */
  lightHeader?: boolean;
}

import { HOOK_CSS, hookMarquee } from "./showcase";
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

const CSS = `:root{color-scheme:dark;--fg:#EEF0F3;--mut:#9AA3B2;--bg:#0E1116;--card:#161A21;--line:#262C36;--code:#0B0E13;--acc:#7D93FF;--soft:#161A21}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%;scroll-behavior:smooth}body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.65 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Inter,sans-serif}
a{color:inherit}a:hover{opacity:.78}.w{max-width:1100px;margin:0 auto;padding:0 20px}
.ribbon{display:block;background:#E8C25A;color:#1A1500;font:600 12.5px/1.4 ui-monospace,SFMono-Regular,Menlo,"JetBrains Mono",monospace;text-align:center;text-decoration:none;padding:8px max(16px,env(safe-area-inset-left,0px))}.ribbon:hover{opacity:1;background:#F2D06A}
.hdr-wrap{position:sticky;top:0;z-index:40;background:color-mix(in srgb,var(--bg) 88%,transparent);backdrop-filter:blur(12px);border-bottom:1px solid var(--line)}
.hdr-wrap.topdark{background:rgba(14,17,22,.9);color:#EEF0F3;border-bottom-color:#262C36}
header.top{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:13px 0;flex-wrap:wrap}
.logo{display:flex;align-items:center;gap:8px;font-weight:700;text-decoration:none;letter-spacing:-.02em;font-size:17px}.logo i{display:grid;place-items:center;width:28px;height:28px;border-radius:8px;background:var(--acc);color:var(--bg);font-style:normal;font-size:14px}
nav.m{display:flex;align-items:center;gap:16px;flex-wrap:wrap;font-size:14px;color:var(--mut)}nav.m a{text-decoration:none}.mm{display:flex;align-items:center;gap:2px;font-size:14.5px;margin-right:auto;margin-left:18px}
.mm-l,.mm-t{display:inline-flex;align-items:center;gap:5px;padding:8px 11px;border-radius:9px;color:inherit;text-decoration:none;background:none;border:0;font:inherit;font-weight:550;cursor:pointer;opacity:.88}
.mm-t span{font-size:10px;opacity:.6;transition:transform .2s}
.mm-l:hover,.mm-t:hover,.mm-i:focus-within .mm-t{opacity:1;background:color-mix(in srgb,currentColor 8%,transparent)}
.mm-i{position:static}header.top{position:relative}
.mm-p{position:absolute;left:50%;transform:translateX(-50%);top:calc(100% - 16px);padding-top:22px;display:none;z-index:60}
.mm-i:hover .mm-p,.mm-i:focus-within .mm-p{display:block}
.mm-i:hover .mm-t span,.mm-i:focus-within .mm-t span{transform:rotate(180deg)}
.mm-g{display:grid;grid-template-columns:repeat(var(--cols),minmax(200px,1fr));gap:6px 22px;background:var(--card);color:var(--fg);border:1px solid var(--line);border-radius:16px;padding:18px 20px;box-shadow:0 24px 70px -24px rgba(9,9,11,.35);width:max-content;max-width:min(980px,calc(100vw - 40px))}
.mm-h{font:600 11px/1 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.1em;text-transform:uppercase;color:var(--mut);margin:4px 0 8px}
.mm-g a{display:grid;gap:1px;padding:8px 10px;margin:0 -10px;border-radius:10px;text-decoration:none;color:var(--fg)}
.mm-g a:hover,.mm-g a:focus-visible{background:var(--accent-soft,rgba(127,127,127,.12))}
.mm-g a b{font-size:14px;font-weight:650}.mm-g a small{font-size:12.5px;color:var(--mut);line-height:1.35}
.mm-mob{display:none;position:relative}
.mm-mob>summary{list-style:none;cursor:pointer;font-size:20px;line-height:1;padding:8px 10px;border:1px solid var(--line);border-radius:10px}
.mm-mob>summary::-webkit-details-marker{display:none}
.mm-mp{position:absolute;right:0;top:calc(100% + 8px);width:min(320px,calc(100vw - 32px));max-height:75vh;overflow:auto;background:var(--card);color:var(--fg);border:1px solid var(--line);border-radius:14px;padding:10px 14px;box-shadow:0 24px 70px -24px rgba(9,9,11,.4);z-index:60}
.mm-mp details{border-bottom:1px solid var(--line);padding:10px 0}.mm-mp summary{font-weight:650}
.mm-mp a{display:block;padding:6px 0;text-decoration:none;color:var(--fg);font-size:14.5px}
.mm-mp .mm-ml{font-weight:650;padding:10px 0;border-bottom:1px solid var(--line)}
@media(max-width:980px){.mm{display:none}.mm-mob{display:block;margin-left:auto;order:3}}@media(max-width:560px){.nav-signin,.lang-pill{display:none}}body{overflow-x:clip}
.nav-act{display:flex;align-items:center;gap:10px}
.lang-pill{font-size:12px;font-weight:650;padding:5px 9px;border-radius:999px;border:1px solid var(--line);text-decoration:none;color:var(--mut)}
.topdark .lang-pill{border-color:#262C36;color:#9AA3B2}
.btn{display:inline-block;background:var(--acc);color:var(--bg);text-decoration:none;font-weight:650;font-size:15px;padding:11px 18px;border-radius:10px;border:1px solid transparent;transition:transform .15s ease,opacity .15s ease}.btn:hover{opacity:.92;transform:translateY(-1px)}
.btn.sm{font-size:13.5px;padding:7px 13px;border-radius:8px}
.btn.g{background:transparent;color:var(--fg);border:1px solid var(--line)}
.topdark .btn.sm{background:#7D93FF;color:#0E1116}.topdark .nav-signin{color:#EEF0F3;text-decoration:none;font-size:14px;font-weight:500}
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
footer{background:#0B0E13;border-top:1px solid #262C36;color:#a1a1aa;margin-top:64px;padding:56px 0 40px;font-size:14px}footer .cols{display:grid;gap:24px;grid-template-columns:repeat(auto-fit,minmax(165px,1fr));margin-top:36px}footer a{text-decoration:none;display:block;margin:6px 0;color:#a1a1aa}footer a:hover{color:#fafafa;opacity:1}footer a.fhost{display:inline;margin:0}footer b{color:#fafafa;display:block;margin-bottom:8px;font-size:13px;text-transform:uppercase;letter-spacing:.05em}
.flogo{display:flex;align-items:center;gap:12px;font-size:22px;font-weight:700;color:#fafafa;letter-spacing:-.02em;text-decoration:none}.flogo i{display:grid;place-items:center;width:40px;height:40px;border-radius:11px;background:#7D93FF;color:#0E1116;font-style:normal;font-size:19px}
.ftag{margin:12px 0 0;color:#a1a1aa;max-width:480px}.fbottom{display:flex;flex-wrap:wrap;justify-content:space-between;gap:12px;border-top:1px solid #27272a;margin-top:36px;padding-top:22px;color:#71717a}
.fregions{display:flex;flex-wrap:wrap;gap:10px;margin-top:18px}.fregions a{display:inline-block;margin:0;padding:4px 10px;border:1px solid #27272a;border-radius:999px;font-size:12.5px;color:#d4d4d8}
@media(max-width:760px){nav.m{display:none}}`;

type MenuCol = [string, [string, string, string][]];
type MenuItem = [string, MenuCol[]] | [string, string];
const MENU_EN: MenuItem[] = [
  ["Product", [
    ["Create", [["/features", "Newsletter editor", "30 designs, AI writer, polls"], ["/features", "Newsletter website", "Archive, pages, SEO, your domain"], ["/features", "Podcast hosting", "Apple & Spotify feed, no download limit"], ["/features", "Community", "Comments, replies, moderation"]]],
    ["Grow", [["/features", "Referral program", "Rewards at every milestone"], ["/features", "Recommendations & Boosts", "Grow with other newsletters"], ["/email-marketing", "Forms, pop-ups & automations", "Welcome series and segments"], ["/integrations", "Integrations", "Shopify, WooCommerce, Zapier"]]],
    ["Monetize", [["/monetization", "Paid subscriptions", "0% fee, your own Stripe"], ["/monetization", "Sponsorships", "Media kit with real numbers"], ["/monetization", "Digital products & tips", "Sell guides, accept tips"], ["/sponsors", "Sponsor directory", "Newsletters open to sponsors"]]],
    ["Platform", [["/crm", "CRM & pipeline", "Lead scoring and deals"], ["/transactional-email-api", "E-mail API", "Order, receipt and login e-mails"], ["/ai-agents", "AI agents (MCP)", "Run NovaMail from Claude or Codex"], ["/features", "All features →", "Everything in one plan"]]],
  ]],
  ["How it works", "/how-it-works"],
  ["Solutions", [
    ["Creators", [["/for/creators", "Creators & writers", "Start and grow a newsletter"], ["/monetization", "Paid newsletters", "Turn readers into income"], ["/how-it-works", "Start in 10 minutes", "Step-by-step launch"]]],
    ["Businesses", [["/for/shopify", "Shopify stores", "Abandoned carts and promos"], ["/for/woocommerce", "WooCommerce", "Orders and win-back"], ["/for/saas", "SaaS & startups", "Onboarding and product e-mail"], ["/for/agencies", "Agencies", "Manage client workspaces"]]],
    ["Regions", [["/", "United States", "CAN-SPAM"], ["/ca", "Canada", "CASL ready"], ["/uk", "United Kingdom", "UK GDPR & PECR"], ["/au", "Australia", "Spam Act 2003"], ["/nz", "New Zealand", "UEMA 2007"], ["/pt/", "Brasil", "LGPD"]]],
  ]],
  ["Resources", [
    ["Learn", [["/guides", "Guides", "Deliverability, DNS, compliance"], ["/email-templates", "E-mail templates", "Ready-made designs"], ["/tools/email-spam-checker", "Spam checker", "Free score for any e-mail"]]],
    ["Company", [["/legal", "Legal & trust", "Terms, privacy, DPA, security"], ["/support", "Support", "Chat and e-mail help"], ["/pricing", "Pricing", "Plans and calculator"]]],
  ]],
  ["Pricing", "/pricing"],
];
const MENU_PT: MenuItem[] = [
  ["Produto", [
    ["Criar", [["/pt/recursos", "Editor de newsletter", "30 modelos, IA, enquetes"], ["/pt/recursos", "Site da newsletter", "Arquivo, páginas, SEO, seu domínio"], ["/pt/recursos", "Podcast", "Feed Apple e Spotify, sem limite"], ["/pt/recursos", "Comunidade", "Comentários e moderação"]]],
    ["Crescer", [["/pt/recursos", "Programa de indicação", "Prêmios em cada meta"], ["/pt/recursos", "Recomendações e Boosts", "Cresça com outras newsletters"], ["/pt/solucoes", "Formulários e automações", "Boas-vindas e segmentos"], ["/pt/para/ecommerce", "Integrações", "Shopify, Hotmart, Kiwify"]]],
    ["Ganhar", [["/pt/monetizar", "Assinatura paga", "0% de taxa, sua Stripe"], ["/pt/monetizar", "Patrocínios", "Mídia kit com números reais"], ["/pt/monetizar", "Produtos e gorjetas", "Venda guias, receba gorjetas"], ["/sponsors", "Diretório de patrocínio", "Newsletters abertas a anúncios"]]],
    ["Plataforma", [["/pt/solucoes", "CRM e funil", "Pontuação e negócios"], ["/pt/para/saas-devs", "API de e-mail", "Pedido, recibo e login"], ["/pt/guias", "Guias", "Entregabilidade e LGPD"], ["/pt/recursos", "Todos os recursos →", "Tudo num plano só"]]],
  ]],
  ["Como funciona", "/pt/como-funciona"],
  ["Soluções", [
    ["Criadores", [["/pt/para/infoprodutores", "Criadores e infoprodutores", "Newsletter, Hotmart e Kiwify"], ["/pt/monetizar", "Newsletter paga", "Transforme leitores em renda"], ["/pt/como-funciona", "Comece em 10 minutos", "Passo a passo"]]],
    ["Empresas", [["/pt/para/ecommerce", "Lojas virtuais", "Carrinho abandonado e Pix"], ["/pt/para/agencias", "Agências", "Contas de clientes"], ["/pt/para/negocios-locais", "Negócios locais", "Clínicas, escolas, serviços"], ["/pt/para/saas-devs", "SaaS e devs", "E-mails do produto"]]],
  ]],
  ["Recursos", [
    ["Aprender", [["/pt/guias", "Guias", "Domínio, spam, LGPD"], ["/pt/modelos", "Modelos de e-mail", "Prontos para usar"], ["/pt/ferramentas/teste-spam-email", "Teste de spam", "Nota grátis do seu e-mail"]]],
    ["Empresa", [["/pt/legal", "Jurídico e confiança", "Termos, privacidade, segurança"], ["/pt/suporte", "Suporte", "Chat e e-mail"], ["/pt/precos", "Preços", "Planos e calculadora"]]],
  ]],
  ["Preços", "/pt/precos"],
];

function menuHtml(items: MenuItem[], label: string) {
  const desk = items
    .map(([name, v]) =>
      typeof v === "string"
        ? `<a class="mm-l" href="${v}">${esc(name)}</a>`
        : `<div class="mm-i"><button class="mm-t" type="button" aria-haspopup="true">${esc(name)}<span aria-hidden="true">▾</span></button><div class="mm-p"><div class="mm-g" style="--cols:${v.length}">${v
            .map(([h, links]) => `<div><p class="mm-h">${esc(h)}</p>${links.map(([href, t, d]) => `<a href="${href}"><b>${esc(t)}</b><small>${esc(d)}</small></a>`).join("")}</div>`)
            .join("")}</div></div></div>`,
    )
    .join("");
  const mob = items
    .map(([name, v]) =>
      typeof v === "string"
        ? `<a class="mm-ml" href="${v}">${esc(name)}</a>`
        : `<details><summary>${esc(name)}</summary>${v.map(([h, links]) => `<p class="mm-h">${esc(h)}</p>${links.map(([href, t]) => `<a href="${href}">${esc(t)}</a>`).join("")}`).join("")}</details>`,
    )
    .join("");
  return `<nav class="mm" aria-label="${label}">${desk}</nav><details class="mm-mob"><summary aria-label="${label}">☰</summary><div class="mm-mp">${mob}</div></details>`;
}

function navHtml(pt: boolean, switchHref: string) {
  if (pt) {
    return `${menuHtml(MENU_PT, "Principal")}
<div class="nav-act"><a class="lang-pill" href="${esc(switchHref)}" hreflang="en">EN</a><a class="nav-signin" href="/login">Entrar</a><a class="btn sm" href="/login">Começar agora →</a></div>`;
  }
  return `${menuHtml(MENU_EN, "Main")}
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
  ["Newsletter", [
    ["/features", "All features"],
    ["/how-it-works", "How to start a newsletter"],
    ["/monetization", "Make money with a newsletter"],
    ["/newsletter", "Newsletter guides by country"],
    ["/sponsors", "Sponsor directory"],
    ["/pricing#compare-plans", "Compare plans"],
    ["/support", "Support & chat"],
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
    ["/legal", "Legal center"],
    ["/terms", "Terms"],
    ["/privacy", "Privacy (GDPR & LGPD)"],
    ["/cookies", "Cookies"],
    ["/refund-policy", "Refund policy"],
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
  ["Newsletter", [
    ["/pt/recursos", "Todos os recursos"],
    ["/pt/como-funciona", "Como criar uma newsletter"],
    ["/pt/monetizar", "Ganhar dinheiro com newsletter"],
    ["/pt/como-criar-newsletter-paga", "Como criar newsletter paga"],
    ["/sponsors", "Diretório de patrocínio"],
    ["/pt/precos#compare-plans", "Comparar planos"],
    ["/pt/suporte", "Suporte e chat"],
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
    ["/pt/legal", "Central jurídica"],
    ["/pt/termos", "Termos de Uso"],
    ["/pt/privacidade", "Privacidade (LGPD)"],
    ["/pt/cookies", "Cookies"],
    ["/pt/reembolso", "Reembolso"],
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
  const ogLocale = lang === "pt-BR" ? "pt_BR" : lang === "en-GB" ? "en_GB" : lang === "en-CA" ? "en_CA" : lang === "en-AU" ? "en_AU" : lang === "en-NZ" ? "en_NZ" : "en_US";

  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(p.title)}</title><meta name="description" content="${esc(p.description)}"><link rel="canonical" href="${url}">${alt}
<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1"><meta name="color-scheme" content="dark"><meta name="theme-color" content="#0E1116">
<meta property="og:type" content="website"><meta property="og:site_name" content="NovaMail"><meta property="og:title" content="${esc(p.title)}"><meta property="og:description" content="${esc(p.description)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${SITE}/og.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:locale" content="${ogLocale}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(p.title)}"><meta name="twitter:description" content="${esc(p.description)}"><meta name="twitter:image" content="${SITE}/og.png">
<link rel="icon" href="/icon.svg" type="image/svg+xml"><link rel="alternate" type="text/plain" title="LLM summary" href="/llms.txt">
<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": ld }).replace(/</g, "\\u003c")}</script>
<style>${CSS}${PRICING_CSS}${HOOK_CSS}${p.extraCss ?? ""}</style></head><body>
<a class="ribbon" href="/login">${pt ? "Newsletter · Podcast · E-mail marketing · Comunidade — tudo num lugar só, 0% de taxa, desde US$12/mês. Começar agora →" : "Newsletter · Podcast · E-mail marketing · Community — all in one place, 0% fees, from $12/mo. Get started →"}</a>
<div class="hdr-wrap${p.heroHtml && !p.lightHeader ? " topdark" : ""}"><div class="w"><header class="top"><a class="logo" href="${pt ? "/pt/" : "/"}"><i aria-hidden="true">✉</i>NovaMail</a>${navHtml(pt, switchHref)}</header></div></div>
<main class="w">${p.heroHtml ?? `<div class="hero">${crumbHtml}<h1>${esc(p.h1)}</h1><p class="lead">${esc(p.lead)}</p>${tldrHtml}<div class="cta"><a class="btn" href="/login">${pt ? "Começar agora →" : "Get started →"}</a><a class="btn g" href="${pt ? "/pt/precos" : "/pricing"}">${pt ? "Ver planos e calculadora" : "See plans & calculator"}</a></div></div>`}
${hookMarquee(pt ? "pt" : "en")}${p.body}${faqHtml}${hookMarquee(pt ? "pt" : "en", true)}${p.finale ?? `<section class="hero" style="text-align:center;border-top:1px solid var(--line);margin-top:24px"><h2>${pt ? "Pronto para colocar seu e-mail marketing para vender?" : "Ready to send emails that actually reach the inbox?"}</h2><p class="lead" style="margin-inline:auto">${pt ? "Conecte seu domínio em 1 clique, teste no seu próprio e-mail agora mesmo e ative seu plano a partir de US$12/mês com garantia de 14 dias." : "Connect your domain in 1 click, send a preview to your own inbox in seconds, and launch from $12/month with a 14-day money-back guarantee."}</p><div class="cta" style="justify-content:center"><a class="btn" href="/login">${pt ? "Criar conta e testar agora →" : "Create account & preview now →"}</a><a class="btn g" href="${pt ? "/pt/precos" : "/pricing"}">${pt ? "Comparar planos" : "Compare plans"}</a></div></section>`}</main>${scriptBody && nonce ? `<script nonce="${nonce}">${scriptBody}</script>` : ""}<script src="/chat.js" defer></script><script src="/t.js" defer></script>
<footer><div class="w"><a class="flogo" href="${pt ? "/pt/" : "/"}"><i aria-hidden="true">✉</i>NovaMail</a><p class="ftag">${pt ? "E-mail marketing, funis automáticos, CRM e API transacional — conexão de domínio em 1 clique e contatos ilimitados." : "Email marketing, visual automations, CRM and transactional API — 1-click domain setup and unlimited contacts."}</p>
<div class="fregions" aria-label="${pt ? "Regiões atendidas" : "Regions served"}"><a href="/">United States</a><a href="/ca">Canada (CASL)</a><a href="/uk">United Kingdom (PECR)</a><a href="/au">Australia (Spam Act)</a><a href="/nz">New Zealand (UEMA)</a><a href="/pt/">Brasil (LGPD)</a></div>
<div class="cols">${footerCols.map(([h, ls]) => `<div><b>${esc(h)}</b>${ls.map(([href, t]) => `<a href="${href}">${esc(t)}</a>`).join("")}</div>`).join("")}</div><div class="fbottom"><span>© 2026 NovaMail · US · CA · UK · AU · NZ · BR · ${pt ? "Hospedagem" : "Hosting"}: <a class="fhost" href="https://nexaclouds.online/">NexaCloud</a></span><span>${pt ? "Atualizado em" : "Updated"} ${UPDATED}</span></div></div></footer>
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
