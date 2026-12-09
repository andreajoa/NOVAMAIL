// Visual blocks shared by the marketing pages:
// - hookMarquee(): two rows of large sign-up hooks that scroll across the page (rendered twice per page by layout).
// - showcase(): product cards, each with a drawn screen of the real NovaMail tool (pure HTML/CSS, CSP-safe).
// - planTable(): "Compare plans" table built from lib/plans (every feature on every plan; limits differ).
// No competitor is named anywhere in these blocks.
import { PLANS } from "../lib/plans";
import { SI } from "./integration-logos";

type L = "en" | "pt";
const e = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const HOOKS: Record<L, [string[], string[]]> = {
  // Band 1 = everything NovaMail does (people must see it is far more than a newsletter). Band 2 = reasons to sign up.
  en: [
    ["Newsletter", "Podcast", "E-mail marketing", "Community", "Your own website", "Paid subscriptions", "Sponsorships", "Digital products", "Referrals & Boosts", "Automations", "And much more"],
    ["Start today from $12", "Keep 100% of what you earn", "0% fees on paid subscriptions", "Unlimited subscribers", "Your first edition can go out tonight", "Move your list in 3 minutes"],
  ],
  pt: [
    ["Newsletter", "Podcast", "E-mail marketing", "Comunidade", "Seu próprio site", "Assinatura paga", "Patrocínios", "Produtos digitais", "Indicações e Boosts", "Automações", "E muito mais"],
    ["Comece hoje por US$12", "Fique com 100% do que ganhar", "0% de taxa na assinatura paga", "Assinantes ilimitados", "Sua primeira edição pode sair hoje", "Traga sua lista em 3 minutos"],
  ],
};

/** One marquee band. `second` picks the other set of hooks and scrolls the other way. */
export function hookMarquee(l: L, second = false) {
  const hooks = HOOKS[l][second ? 1 : 0];
  const items = (hidden: boolean) =>
    `<div class="hm-set"${hidden ? ' aria-hidden="true"' : ""}>${hooks.map((h, i) => `<span class="hm-i${i % 2 ? " o" : ""}">${e(h)}</span><span class="hm-d" aria-hidden="true">✦</span>`).join("")}</div>`;
  return `<a class="hm${second ? " r" : ""}" href="/login" aria-label="${e(hooks.join(" · "))}"><div class="hm-track">${items(false)}${items(true)}</div></a>`;
}

export const HOOK_CSS = `
.hm{display:block;position:relative;width:100vw;margin:34px calc(50% - 50vw);overflow:hidden;padding:14px 0;text-decoration:none;color:var(--fg);-webkit-mask-image:linear-gradient(90deg,transparent,#000 9%,#000 91%,transparent);mask-image:linear-gradient(90deg,transparent,#000 9%,#000 91%,transparent)}
.hm-track{display:flex;width:max-content}
.hm-set{display:flex;align-items:center;flex:none}
.hm-i{font:800 clamp(30px,5.2vw,68px)/1.05 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;letter-spacing:-.035em;white-space:nowrap;padding:0 .35em}
.hm-i.o{color:transparent;-webkit-text-stroke:1.5px var(--fg)}
.hm-d{font-size:clamp(18px,2.4vw,30px);color:var(--acc);padding:0 .3em}
.hm:hover .hm-i:not(.o){color:var(--acc)}
@media(prefers-reduced-motion:no-preference){.hm-track{animation:hmgo 48s linear infinite}.hm.r .hm-track{animation-direction:reverse;animation-duration:56s}.hm:hover .hm-track,.hm:focus-visible .hm-track{animation-play-state:paused}@keyframes hmgo{to{transform:translateX(-50%)}}}
`;

// ---------- product showcase (drawn screens of NovaMail's own tools) ----------
const S = {
  en: {
    k: "The platform", h: "Everything a newsletter needs. Already inside.", go: "Get started →",
    cards: [
      ["Newsletters", "A drag-and-drop editor with 30 designs, AI help and stats built in."],
      ["Websites", "Every edition becomes a page on your own website, ready for search."],
      ["Podcasts", "Host episodes, publish to Apple and Spotify, lock premium shows."],
      ["Community", "Comments, replies and member profiles under every post."],
      ["Monetization", "Paid subscriptions and sponsorships. 0% fee, paid to your Stripe."],
      ["Digital products", "Sell guides, templates and courses. Delivered by e-mail."],
    ],
    ed: ["New post", "Add a subtitle…", "Ana Costa · Dec 6", "Turn into", "Text", "Quote", "Bullet list", "Button", "Poll"],
    web: ["yourname.com", "The Weekly Ledger", "Subscribe", "How to price your first product", "The 3 numbers I check"],
    pod: ["Podcast shows", "Cash Flow, Simply", "Weekly · 12 episodes", "Live", "downloads", "Ep 12 · Pricing without fear", "Ep 11 · Your first hire"],
    com: ["Comments", "Marcos", "This changed how I price. Thank you!", "Reply", "Author", "Glad it helped — next week: discounts.", "12 likes"],
    mon: ["Paid subscriptions", "MRR", "Active", "Trials", "Revenue", "NovaMail fee"],
    dig: ["Choose product type", "File / Download", "Sell PDFs, guides, templates", "Link / Media", "Sell access to a page or video", "Tip jar", "Readers thank you with any amount"],
  },
  pt: {
    k: "A plataforma", h: "Tudo o que uma newsletter precisa. Já dentro.", go: "Começar agora →",
    cards: [
      ["Newsletters", "Editor de arrastar com 30 modelos, ajuda de IA e estatísticas."],
      ["Sites", "Cada edição vira uma página no seu site, pronta para o Google."],
      ["Podcasts", "Hospede episódios, publique na Apple e no Spotify, feche episódios pagos."],
      ["Comunidade", "Comentários, respostas e perfis de membros em cada post."],
      ["Monetização", "Assinatura paga e patrocínios. 0% de taxa, direto na sua Stripe."],
      ["Produtos digitais", "Venda guias, modelos e cursos. Entrega por e-mail."],
    ],
    ed: ["Novo post", "Adicione um subtítulo…", "Ana Costa · 6 dez", "Transformar em", "Texto", "Citação", "Lista", "Botão", "Enquete"],
    web: ["seunome.com.br", "Caixa em Dia", "Assinar", "Como dar preço ao seu primeiro produto", "Os 3 números que eu olho"],
    pod: ["Programas", "Caixa Sem Drama", "Semanal · 12 episódios", "No ar", "downloads", "Ep 12 · Preço sem medo", "Ep 11 · Sua primeira contratação"],
    com: ["Comentários", "Marcos", "Mudou meu jeito de cobrar. Obrigado!", "Responder", "Autor", "Que bom! Semana que vem: descontos.", "12 curtidas"],
    mon: ["Assinaturas pagas", "Receita/mês", "Ativos", "Em teste", "Receita", "Taxa NovaMail"],
    dig: ["Tipo de produto", "Arquivo / Download", "Venda PDFs, guias, modelos", "Link / Mídia", "Venda acesso a página ou vídeo", "Gorjeta", "O leitor agradece com qualquer valor"],
  },
};

const ui = {
  ed: (t: string[]) => `<div class="sc-ui sc-ed"><div class="sc-side">${"<i></i>".repeat(7)}</div><div class="sc-doc"><b class="t">${e(t[0]!)}</b><span class="m">${e(t[1]!)}</span><span class="a"><i></i>${e(t[2]!)}</span><p class="ln"></p><p class="ln s"></p><p class="ln"></p>
<div class="sc-menu"><small>${e(t[3]!)}</small>${t.slice(4).map((x, i) => `<span${i === 1 ? ' class="on"' : ""}>${e(x)}</span>`).join("")}</div><span class="sc-cur"></span></div></div>`,
  web: (t: string[]) => `<div class="sc-ui sc-web"><div class="sc-bar"><i></i><i></i><i></i><b>${e(t[0]!)}</b></div><div class="sc-wb"><div class="sc-hero2"><b>${e(t[1]!)}</b><span class="sc-sub">${e(t[2]!)}</span></div><div class="sc-cards"><div><span class="ph a"></span><b>${e(t[3]!)}</b></div><div><span class="ph b"></span><b>${e(t[4]!)}</b></div></div></div></div>`,
  pod: (t: string[]) => `<div class="sc-ui sc-pod"><b class="t">${e(t[0]!)}</b><div class="sc-show"><span class="cv"></span><div><b>${e(t[1]!)}</b><small>${e(t[2]!)}</small><span class="sc-live">${e(t[3]!)}</span> <small class="dl">↓ 4,560 ${e(t[4]!)}</small></div></div><div class="sc-wave">${Array.from({ length: 40 }, (_, i) => `<i style="height:${18 + ((i * 37) % 60)}%"></i>`).join("")}</div><div class="sc-ep">${e(t[5]!)}</div><div class="sc-ep">${e(t[6]!)}</div></div>`,
  com: (t: string[]) => `<div class="sc-ui sc-com"><b class="t">${e(t[0]!)}</b><div class="sc-c"><span class="av">M</span><div><b>${e(t[1]!)}</b><p>${e(t[2]!)}</p><small>♥ ${e(t[6]!)} · ${e(t[3]!)}</small></div></div><div class="sc-c rp"><span class="av au">A</span><div><b>Ana <em>${e(t[4]!)}</em></b><p>${e(t[5]!)}</p></div></div></div>`,
  mon: (t: string[]) => `<div class="sc-ui sc-mon"><b class="t">${e(t[0]!)}</b><div class="sc-kpi"><div><small>${e(t[1]!)}</small><b>$6,456</b></div><div><small>${e(t[2]!)}</small><b>807</b></div><div><small>${e(t[3]!)}</small><b>46</b></div></div><div class="sc-rev"><small>${e(t[4]!)}</small><b>$14,678 <span>+15.9%</span></b><svg viewBox="0 0 200 50" preserveAspectRatio="none" aria-hidden="true"><path d="M0 44 L20 40 L40 41 L60 33 L80 35 L100 26 L120 28 L140 18 L160 20 L180 10 L200 6" fill="none" stroke="currentColor" stroke-width="2.5"/></svg></div><div class="sc-fee"><span>${e(t[5]!)}</span><b>$0.00</b></div></div>`,
  dig: (t: string[]) => `<div class="sc-ui sc-dig"><b class="t">${e(t[0]!)}</b>${[[1, 2], [3, 4], [5, 6]].map(([a, b], i) => `<div class="sc-opt${i === 0 ? " on" : ""}"><span class="ic">${["⇩", "↗", "♥"][i]}</span><div><b>${e(t[a!]!)}</b><small>${e(t[b!]!)}</small></div><span class="ck"></span></div>`).join("")}</div>`,
};

export function showcase(l: L) {
  const s = S[l];
  const kinds = ["ed", "web", "pod", "com", "mon", "dig"] as const;
  return `<section class="sc"><div class="sc-head"><p class="nh-k">${e(s.k)}</p><h2>${e(s.h)}</h2></div><div class="sc-grid">${kinds
    .map((k, i) => `<article class="sc-card${i === 0 || i === 4 ? " w" : ""}"><div class="sc-txt"><h3>${e(s.cards[i]![0]!)}</h3><p>${e(s.cards[i]![1]!)}</p><a href="/login">${e(s.go)}</a></div><div class="sc-stage" aria-hidden="true">${ui[k](s[k])}</div></article>`)
    .join("")}</div></section>`;
}

export const SHOWCASE_CSS = `
.sc{margin:64px 0}.sc-head{max-width:720px;margin-bottom:26px}.sc-head h2{font-size:clamp(28px,4vw,44px);letter-spacing:-.03em;line-height:1.08;margin:6px 0 0}
.sc-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:18px}
.sc-card{grid-column:span 2;position:relative;overflow:hidden;border-radius:22px;background:#0d0f1a;color:#f4f5fb;border:1px solid #232742;min-height:400px;display:flex;flex-direction:column;isolation:isolate}
.sc-card.w{grid-column:span 3}
.sc-card::before{content:"";position:absolute;inset:auto -20% -40% -20%;height:80%;background:radial-gradient(closest-side,rgba(101,74,255,.55),transparent);z-index:-1;filter:blur(10px)}
.sc-txt{padding:26px 28px 0}.sc-txt h3{font-size:26px;letter-spacing:-.02em;margin:0 0 6px}.sc-txt p{margin:0 0 10px;color:#c9cbe0;max-width:44ch}.sc-txt a{color:#ff5fb7;font-weight:650;text-decoration:none}.sc-txt a:hover{text-decoration:underline}
.sc-stage{flex:1;position:relative;margin-top:22px;padding-left:28px;min-height:240px}
.sc-ui{position:absolute;left:28px;right:-30px;bottom:-24px;top:0;background:#fff;color:#18181b;border-radius:14px 0 0 0;box-shadow:0 30px 70px -20px rgba(0,0,0,.6);padding:16px 18px;font:13px/1.4 ui-sans-serif,system-ui,-apple-system,sans-serif;overflow:hidden}
.sc-ui .t{font-size:17px;display:block;margin-bottom:10px}
.sc-ed{display:flex;gap:14px;padding:0}.sc-side{width:38px;border-right:1px solid #eee;padding:12px 0;display:grid;gap:12px;justify-items:center;align-content:start}.sc-side i{width:16px;height:16px;border-radius:5px;background:#ececf1}.sc-side i:first-child{background:#18181b}
.sc-doc{position:relative;padding:18px 0;flex:1}.sc-doc .t{font-size:22px;margin:0}.sc-doc .m{display:block;color:#a1a1aa;margin:2px 0 8px}.sc-doc .a{display:flex;gap:6px;align-items:center;color:#71717a;font-size:12px}.sc-doc .a i{width:16px;height:16px;border-radius:50%;background:#d4d4d8}
.ln{height:8px;border-radius:4px;background:#ececf1;margin:10px 0;width:86%}.ln.s{width:58%;background:#ffd6ec}
.sc-menu{position:absolute;left:30px;top:118px;width:160px;background:#fff;border:1px solid #e4e4e7;border-radius:10px;box-shadow:0 12px 30px -10px rgba(0,0,0,.25);padding:6px}.sc-menu small{display:block;color:#a1a1aa;padding:4px 8px}.sc-menu span{display:block;padding:5px 8px;border-radius:6px}.sc-menu span.on{background:#f4f4f5}
.sc-cur{position:absolute;left:150px;top:176px;width:0;height:0;border-left:9px solid transparent;border-right:9px solid transparent;border-bottom:16px solid #18181b;transform:rotate(-28deg)}
.sc-web{padding:0}.sc-bar{display:flex;gap:6px;align-items:center;padding:9px 12px;border-bottom:1px solid #eee}.sc-bar i{width:9px;height:9px;border-radius:50%;background:#e4e4e7}.sc-bar b{margin-left:8px;font-weight:500;color:#71717a;font-size:12px}
.sc-wb{padding:16px}.sc-hero2{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:14px}.sc-hero2 b{font-size:20px;letter-spacing:-.02em}.sc-sub{background:#18181b;color:#fff;border-radius:8px;padding:6px 12px;font-weight:600;font-size:12px}
.sc-cards{display:grid;grid-template-columns:1fr 1fr;gap:12px}.sc-cards b{display:block;margin-top:8px;font-size:13px}.ph{display:block;height:92px;border-radius:10px}.ph.a{background:linear-gradient(135deg,#ffd27a,#ff7aa8)}.ph.b{background:linear-gradient(135deg,#7ad7ff,#6a5cff)}
.sc-show{display:flex;gap:12px;border:1px solid #eee;border-radius:12px;padding:10px}.sc-show .cv{width:64px;height:64px;border-radius:10px;background:linear-gradient(135deg,#4cc796,#2846e8);flex:none}.sc-show b{display:block}.sc-show small{color:#71717a}.sc-live{display:inline-block;background:#dcfce7;color:#15803d;border-radius:6px;padding:1px 7px;font-size:11px;font-weight:700;margin-top:4px}
.sc-wave{display:flex;align-items:center;gap:3px;height:44px;margin:12px 0;color:#8b5cf6}.sc-wave i{flex:1;background:currentColor;border-radius:2px;opacity:.75}
.sc-ep{border-top:1px solid #f0f0f0;padding:7px 0;color:#3f3f46}
.sc-c{display:flex;gap:10px;margin-bottom:12px}.sc-c.rp{margin-left:34px}.av{width:28px;height:28px;border-radius:50%;background:#e0e7ff;color:#3730a3;display:grid;place-items:center;font-weight:700;flex:none}.av.au{background:#18181b;color:#fff}.sc-c p{margin:2px 0}.sc-c small{color:#71717a}.sc-c em{font-style:normal;font-size:11px;background:#f4f4f5;border-radius:5px;padding:1px 6px;margin-left:4px}
.sc-kpi{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.sc-kpi div{border:1px solid #eee;border-radius:10px;padding:8px}.sc-kpi small,.sc-rev small{color:#71717a;display:block}.sc-kpi b{font-size:20px}
.sc-rev{border:1px solid #eee;border-radius:10px;padding:10px;margin-top:10px;color:#16a34a}.sc-rev b{font-size:22px;color:#18181b}.sc-rev b span{font-size:11px;background:#dcfce7;color:#15803d;border-radius:5px;padding:2px 6px;vertical-align:middle}.sc-rev svg{width:100%;height:50px;display:block}
.sc-fee{display:flex;justify-content:space-between;margin-top:10px;font-family:ui-monospace,Menlo,monospace}
.sc-opt{display:flex;gap:10px;align-items:center;border:1px solid #eee;border-radius:10px;padding:10px;margin-bottom:8px}.sc-opt.on{border-color:#ff5fb7;box-shadow:0 0 0 3px rgba(255,95,183,.15)}.sc-opt .ic{width:28px;height:28px;border-radius:8px;background:#f4f4f5;display:grid;place-items:center}.sc-opt b{display:block}.sc-opt small{color:#71717a}.sc-opt .ck{margin-left:auto;width:16px;height:16px;border-radius:4px;border:1.5px solid #d4d4d8}.sc-opt.on .ck{background:#ff5fb7;border-color:#ff5fb7}
@media(max-width:900px){.sc-grid{grid-template-columns:1fr}.sc-card,.sc-card.w{grid-column:auto;min-height:380px}}
@media(prefers-reduced-motion:no-preference){.sc-ui{transition:transform .5s cubic-bezier(.2,.8,.2,1)}.sc-card:hover .sc-ui{transform:translate(-8px,-8px)}.sc-cur{animation:sccur 3.2s ease-in-out infinite}@keyframes sccur{0%,100%{translate:0 0}50%{translate:-10px -30px}}.sc-wave i{animation:scw 1.4s ease-in-out infinite alternate}.sc-wave i:nth-child(3n){animation-delay:.3s}.sc-wave i:nth-child(4n){animation-delay:.6s}@keyframes scw{to{transform:scaleY(.55)}}}
`;

// ---------- compare plans ----------
type Cell = string | boolean;
const P = ["starter", "pro", "scale"] as const;
const n = (x: number, l: L) => x.toLocaleString(l === "en" ? "en-US" : "pt-BR");

export function planTable(l: L) {
  const en = l === "en";
  const pl = P.map((id) => PLANS[id]);
  const yes = true;
  const sections: [string, [string, Cell[]][]][] = [
    [en ? "Plan limits" : "Limites do plano", [
      [en ? "Price" : "Preço", pl.map((p) => `US$${p.priceUsd}${en ? "/mo" : "/mês"}`)],
      [en ? "Subscribers" : "Assinantes", pl.map(() => (en ? "Unlimited" : "Ilimitados"))],
      [en ? "E-mails per month" : "E-mails por mês", pl.map((p) => n(p.monthly, l))],
      [en ? "Extra e-mails" : "E-mails extras", pl.map(() => (en ? "$10 per 10,000" : "US$10 a cada 10.000"))],
      [en ? "Newsletters (publications)" : "Newsletters (publicações)", pl.map((p) => String(p.publications))],
      [en ? "Sending domains" : "Domínios de envio", pl.map((p) => String(p.domains))],
      [en ? 'Remove "Powered by NovaMail"' : 'Tirar "Powered by NovaMail"', pl.map((p) => p.whiteLabel)],
    ]],
    [en ? "Newsletter & website" : "Newsletter e site", [
      [en ? "Editor with 30 designs" : "Editor com 30 modelos", [yes, yes, yes]],
      [en ? "Newsletter website on your domain" : "Site da newsletter no seu domínio", [yes, yes, yes]],
      [en ? "SEO, archive, RSS and sitemap" : "SEO, arquivo, RSS e sitemap", [yes, yes, yes]],
      [en ? "AI writer" : "Redator com IA", [yes, yes, yes]],
      [en ? "Polls inside e-mails" : "Enquetes dentro do e-mail", [yes, yes, yes]],
    ]],
    [en ? "Podcast & community" : "Podcast e comunidade", [
      [en ? "Podcast hosting (Apple, Spotify feed)" : "Hospedagem de podcast (feed Apple, Spotify)", [yes, yes, yes]],
      [en ? "Monthly downloads" : "Downloads por mês", pl.map(() => (en ? "Unlimited" : "Ilimitados"))],
      [en ? "Private feed for paid subscribers" : "Feed privado para pagantes", [yes, yes, yes]],
      [en ? "Comments, replies and moderation" : "Comentários, respostas e moderação", [yes, yes, yes]],
    ]],
    [en ? "Growth" : "Crescimento", [
      [en ? "Referral program with rewards" : "Programa de indicação com prêmios", [yes, yes, yes]],
      [en ? "Recommendations" : "Recomendações", [yes, yes, yes]],
      ["Boosts", [yes, yes, yes]],
      [en ? "Forms, pop-ups and double opt-in" : "Formulários, pop-ups e confirmação dupla", [yes, yes, yes]],
      [en ? "Automations and segments" : "Automações e segmentos", [yes, yes, yes]],
    ]],
    [en ? "Monetization" : "Monetização", [
      [en ? "Fee on what you earn" : "Taxa sobre o que você ganha", ["0%", "0%", "0%"]],
      [en ? "Paid subscriptions, trials and coupons" : "Assinatura paga, teste grátis e cupons", [yes, yes, yes]],
      [en ? "Sponsorships with media kit" : "Patrocínios com mídia kit", [yes, yes, yes]],
      [en ? "Digital products and tips" : "Produtos digitais e gorjetas", [yes, yes, yes]],
    ]],
    [en ? "Platform" : "Plataforma", [
      [en ? "Team members" : "Pessoas na equipe", [yes, yes, yes]],
      [en ? "API, webhooks and AI agents (MCP)" : "API, webhooks e agentes de IA (MCP)", [yes, yes, yes]],
      [en ? "Help by chat and e-mail" : "Ajuda por chat e e-mail", [yes, yes, yes]],
      [en ? "14-day money-back guarantee" : "Garantia de 14 dias", [yes, yes, yes]],
    ]],
  ];
  const cell = (c: Cell) => (c === true ? `<span class="pt-y" aria-label="${en ? "Included" : "Incluído"}">✓</span>` : c === false ? `<span class="pt-n" aria-label="${en ? "Not included" : "Não incluído"}">—</span>` : e(c));
  return `<section class="pt" id="compare-plans"><div class="pt-scroll"><table><thead><tr><th class="pt-h">${en ? "Compare plans" : "Compare os planos"}</th>${pl.map((p) => `<th><b>${e(p.label)}</b><a class="pt-btn${p.id === "pro" ? " hi" : ""}" href="/login">${en ? "Get started" : "Começar agora"}</a></th>`).join("")}</tr></thead>${sections
    .map(([h, rows]) => `<tbody><tr class="pt-sec"><th colspan="4">${e(h)}</th></tr>${rows.map(([r, cs]) => `<tr><th scope="row">${e(r)}</th>${cs.map((c) => `<td>${cell(c)}</td>`).join("")}</tr>`).join("")}</tbody>`)
    .join("")}</table></div><p class="pt-note">${en ? "Every feature is on every plan. Plans only change how many e-mails you send, how many newsletters and domains you run, and the small \"Powered by\" line." : "Todos os recursos estão em todos os planos. Muda só quantos e-mails você envia, quantas newsletters e domínios usa e a linha \"Powered by\"."}</p></section>`;
}

export const PLAN_CSS = `
.pt{margin:56px 0;background:#0b0c16;color:#ecedf6;border-radius:22px;padding:26px 24px;border:1px solid #20233a}
.pt-scroll{overflow-x:auto}
.pt table{width:100%;border-collapse:collapse;min-width:640px}
.pt th,.pt td{text-align:left;padding:13px 10px;border-bottom:1px solid #20233a;font-size:14.5px;font-weight:400}
.pt thead th{vertical-align:bottom;border-bottom:1px solid #2c3050}
.pt thead th b{display:block;font-size:22px;font-weight:650;margin-bottom:10px}
.pt-h{font:900 clamp(26px,3.4vw,38px)/1 ui-sans-serif,system-ui,sans-serif!important;letter-spacing:-.02em;text-transform:uppercase;max-width:6ch}
.pt-btn{display:block;text-align:center;padding:11px 12px;border-radius:9px;background:#231c4d;color:#fff;font-weight:650;text-decoration:none}.pt-btn.hi{background:#4a1fd6}.pt-btn:hover{filter:brightness(1.15)}
.pt-sec th{padding-top:26px;font-size:18px;font-weight:500}
.pt tbody th[scope=row]{color:#c5c7da;width:38%}
.pt-y{font-size:17px;color:#fff}.pt-n{color:#5b5f7a}
.pt-note{color:#a3a6bf;font-size:13.5px;margin:14px 0 0}
`;

// ---------- integrations: two rows of app tiles, top row drifts left, bottom row drifts right ----------
// Only integrations that exist in the code (routes/commerce, integrations, messaging, domains, podcast feeds).
// Each tile shows the real brand mark (Simple Icons, CC0) in its brand colour on a dark tile.
// Brands without a Simple Icons mark get their wordmark in brand colour; CSV and webhooks get a drawn glyph.
type Mark = { si: string; color?: string } | { word: string; color: string; size?: number } | { svg: string; color: string };
type Tile = [name: string, mark: Mark];
const CSV_SVG = '<path d="M5 2h10l5 5v15H5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M15 2v5h5M8 11h9M8 14.5h9M8 18h9M11.5 11v7" fill="none" stroke="currentColor" stroke-width="1.6"/>';
const HOOK_SVG = '<path d="M8.5 4.5 3.5 12l5 7.5M15.5 4.5l5 7.5-5 7.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/>';
const ROW1: Tile[] = [
  ["Shopify", { si: "shopify", color: "#95BF47" }], ["WooCommerce", { word: "woo", color: "#A46BD6", size: 20 }],
  ["Hotmart", { word: "hotmart", color: "#F04E23", size: 13 }], ["Kiwify", { word: "kiwify", color: "#22C55E", size: 14 }],
  ["Stripe", { si: "stripe", color: "#7A73FF" }], ["Zapier", { si: "zapier" }], ["Make", { si: "make", color: "#A64DFF" }], ["n8n", { si: "n8n" }],
  ["WhatsApp", { si: "whatsapp" }], ["Twilio SMS", { si: "twilio" }], ["RSS", { si: "rss" }], ["CSV import", { svg: CSV_SVG, color: "#21A366" }],
];
const ROW2: Tile[] = [
  ["Cloudflare", { si: "cloudflare" }], ["GoDaddy", { si: "godaddy" }], ["Hostinger", { si: "hostinger", color: "#7B57F0" }], ["DigitalOcean", { si: "digitalocean" }],
  ["Porkbun", { si: "porkbun" }], ["Registro.br", { word: ".br", color: "#22B455", size: 21 }], ["Apple Podcasts", { si: "applepodcasts", color: "#B150E2" }], ["Spotify", { si: "spotify" }],
  ["YouTube Music", { si: "youtubemusic" }], ["Amazon Music", { si: "amazonmusic" }], ["Claude (MCP)", { si: "claude" }], ["Webhooks & API", { svg: HOOK_SVG, color: "#7D93FF" }],
];
function markHtml(m: Mark): string {
  if ("si" in m) {
    const icon = SI[m.si]!;
    return `<svg viewBox="0 0 24 24" aria-hidden="true" fill="${m.color ?? icon.hex}"><path d="${icon.path}"/></svg>`;
  }
  if ("svg" in m) return `<svg viewBox="0 0 24 24" aria-hidden="true" style="color:${m.color}">${m.svg}</svg>`;
  return `<em style="color:${m.color};font-size:${m.size ?? 16}px">${e(m.word)}</em>`;
}
const INTEG = {
  en: { h: "Powerful integrations.", p: "Your store, payments, automations, domain and podcast apps connect in a few clicks.", cta: "Get started →" },
  pt: { h: "Integrações poderosas.", p: "Sua loja, pagamentos, automações, domínio e apps de podcast se conectam em poucos cliques.", cta: "Começar agora →" },
};

export function integrations(l: L) {
  const t = INTEG[l];
  const tiles = (row: Tile[], hidden: boolean) =>
    `<div class="ig-set"${hidden ? ' aria-hidden="true"' : ""}>${row
      .map(([n, m]) => `<span class="ig-t" title="${e(n)}"><i>${markHtml(m)}</i></span>`)
      .join("")}</div>`;
  const row = (r: Tile[], cls: string) => `<div class="ig-row ${cls}"><div class="ig-track">${tiles(r, false)}${tiles(r, true)}</div></div>`;
  return `<section class="ig" aria-label="${e(t.h)}"><div class="ig-head"><div><h2>${e(t.h)}</h2><p>${e(t.p)}</p></div><a class="ig-cta" href="/login">${e(t.cta)}</a></div>
<p class="ig-sr">${e([...ROW1, ...ROW2].map(([n]) => n).join(", "))}.</p>
${row(ROW1, "l")}${row(ROW2, "r")}</section>`;
}

export const INTEG_CSS = `
.ig{margin:72px 0 8px}
.ig-head{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:18px 32px;margin-bottom:34px}
.ig-head h2{font-size:clamp(34px,5vw,58px);line-height:.98;letter-spacing:-.035em;font-weight:900;text-transform:uppercase;margin:0;max-width:12ch}
.ig-head p{color:var(--mut);font-size:18px;max-width:46ch;margin:14px 0 0}
.ig-cta{display:inline-flex;align-items:center;height:48px;padding:0 22px;border-radius:10px;background:var(--acc);color:var(--bg);font-weight:700;text-decoration:none;white-space:nowrap}
.ig-cta:hover{opacity:.9}
.ig-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.ig-row{width:100vw;margin:0 calc(50% - 50vw);overflow:hidden;padding:7px 0;-webkit-mask-image:linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent);mask-image:linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent)}
.ig-track{display:flex;width:max-content}
.ig-set{display:flex;gap:14px;padding-right:14px;flex:none}
.ig-t{display:block;flex:none}
.ig-t i{display:grid;place-items:center;width:64px;height:64px;border-radius:12px;background:#0B0D12;border:1px solid #2A303B;font-style:normal;transition:border-color .2s}
.ig-t:hover i{border-color:#4A5262}
.ig-t svg{width:34px;height:34px;display:block}
.ig-t em{font:800 16px/1 ui-sans-serif,system-ui,sans-serif;font-style:normal;letter-spacing:-.03em}
@media(prefers-reduced-motion:no-preference){.ig-row.l .ig-track{animation:iggo 42s linear infinite}.ig-row.r .ig-track{animation:iggo 46s linear infinite reverse}.ig-row:hover .ig-track{animation-play-state:paused}@keyframes iggo{to{transform:translateX(-50%)}}}
`;
