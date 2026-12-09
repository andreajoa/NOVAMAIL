// Pricing cards + zero-JS CSS (:has) interactive Contact Savings Calculator vs typical per-contact platforms
// (competitors are never named on the site). 100% monochrome black/white/gray palette.
import { EXTRA_PACK, PLANS } from "../lib/plans";
import { esc } from "./layout";

export const PRICING_CSS = `
.pr{margin-top:8px}.pr-sw{display:inline-flex;border:1px solid var(--line);border-radius:999px;padding:4px;background:var(--card);margin:6px 0 22px;flex-wrap:wrap}
.pr-sw input{position:absolute;opacity:0;pointer-events:none}.pr-sw label{cursor:pointer;padding:10px 18px;border-radius:999px;font-weight:600;font-size:15px;color:var(--mut);display:flex;gap:8px;align-items:center}
.pr-sw label small{font-size:12px;font-weight:700;border:1px solid currentColor;border-radius:999px;padding:1px 7px}
.pr:has(#pr-m:checked) label[for=pr-m],.pr:has(#pr-y:checked) label[for=pr-y]{background:var(--fg);color:var(--bg)}
.pr-cards{display:grid;gap:18px;grid-template-columns:repeat(auto-fit,minmax(250px,1fr))}
.pr-card{position:relative;border:1px solid var(--line);border-radius:18px;padding:26px;background:var(--card);display:flex;flex-direction:column}
.pr-card.hot{border:2px solid var(--fg)}.pr-card .hot-b{position:absolute;top:-12px;left:22px;background:var(--fg);color:var(--bg);font-size:12px;font-weight:700;padding:4px 10px;border-radius:999px}
.pr-card h3{margin:0 0 4px;font-size:20px}.pr-card .amt{font-size:42px;font-weight:720;letter-spacing:-.03em;color:var(--fg);line-height:1.1}.pr-card .amt small{font-size:16px;font-weight:500;color:var(--mut)}
.pr-card .bill{min-height:22px;font-size:14px;color:var(--mut);margin:4px 0 16px}.pr-card ul{list-style:none;padding:0;margin:0 0 22px;display:grid;gap:9px;flex:1}.pr-card li{color:var(--mut);padding-left:24px;position:relative}.pr-card li::before{content:"✓";position:absolute;left:0;color:var(--fg);font-weight:700}
.pr-card .btn{text-align:center}.pr .y{display:none}.pr:has(#pr-y:checked) .y{display:inline}.pr:has(#pr-y:checked) .m{display:none}.pr .yb{display:none}.pr:has(#pr-y:checked) .yb{display:block}.pr:has(#pr-y:checked) .mb{display:none}
.pr-note{margin-top:14px;font-size:14px;color:var(--mut)}
.pr-guar{margin-top:18px;padding:16px 20px;border-radius:14px;border:1px solid var(--line);background:var(--card);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;font-size:14.5px}
.pr-guar b{color:var(--fg)}
.calc{border:1px solid var(--line);border-radius:20px;padding:26px;background:var(--card);margin:24px 0}
.calc-pills{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0 22px}
.calc input{position:absolute;opacity:0;pointer-events:none}
.calc-pills label{cursor:pointer;padding:9px 15px;border-radius:999px;border:1px solid var(--line);font-weight:650;font-size:14px;color:var(--mut);background:var(--bg);transition:all .15s ease}
.calc:has(#sz-2k:checked) label[for=sz-2k],.calc:has(#sz-10k:checked) label[for=sz-10k],.calc:has(#sz-25k:checked) label[for=sz-25k],.calc:has(#sz-50k:checked) label[for=sz-50k],.calc:has(#sz-100k:checked) label[for=sz-100k]{background:var(--fg);color:var(--bg);border-color:var(--fg)}
.calc-pane{display:none}
.calc:has(#sz-2k:checked) .cp-2k,.calc:has(#sz-10k:checked) .cp-10k,.calc:has(#sz-25k:checked) .cp-25k,.calc:has(#sz-50k:checked) .cp-50k,.calc:has(#sz-100k:checked) .cp-100k{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(195px,1fr))}
.c-box{border:1px solid var(--line);border-radius:14px;padding:16px;background:var(--bg)}
.c-box.nm{border:2px solid var(--fg);background:var(--card)}
.c-box small{display:block;font-size:12px;text-transform:uppercase;letter-spacing:.05em;color:var(--mut);font-weight:650}
.c-box b{display:block;font-size:28px;letter-spacing:-.02em;margin:4px 0;color:var(--fg)}
.c-box span{font-size:13px;color:var(--mut);display:block}
.c-save{grid-column:1/-1;padding:12px 16px;border-radius:12px;background:var(--fg);color:var(--bg);font-size:14.5px;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px}`;

export function pricingCards(lang: "en" | "pt-BR") {
  const en = lang === "en";
  const n = (v: number) => v.toLocaleString(en ? "en-US" : "pt-BR");
  const t = en
    ? {
        m: "Monthly",
        y: "Yearly",
        save: "pay 10 months, get 12",
        mo: "/mo",
        billed: (v: string) => `billed ${v} per year`,
        sub: (p: string) => `Subscribe to ${p}`,
        pop: "Most popular",
        guarTitle: "14-day money-back guarantee · Test before paying",
        guarSub: "Sign up for free, send up to 5 test emails a day to yourself, and if a plan is not for you, ask for your money back within 14 days.",
        note: `Every plan includes: ready-made email designs, emails that send themselves, sign-up forms and pop-ups, contact history (who opened, clicked and bought), store connection (Shopify, WooCommerce, Stripe), AI writer, team members and unlimited contacts. Need more emails? Add +${n(EXTRA_PACK.monthly)} emails/month for $${EXTRA_PACK.priceUsd}/month. Charged in US dollars. No contract, cancel anytime.`,
      }
    : {
        m: "Mensal",
        y: "Anual",
        save: "pague 10 meses, use 12",
        mo: "/mês",
        billed: (v: string) => `cobrado ${v} por ano`,
        sub: (p: string) => `Assinar ${p}`,
        pop: "Mais escolhido",
        guarTitle: "Garantia de reembolso de 14 dias · Teste no seu e-mail antes de pagar",
        guarSub: "Cadastre-se grátis, mande até 5 e-mails de teste por dia para você mesmo e, se o plano não servir, peça seu dinheiro de volta em até 14 dias.",
        note: `Todos os planos incluem: modelos de e-mail prontos, e-mails que se enviam sozinhos, formulários e pop-ups, histórico de cada contato (quem abriu, clicou e comprou), conexão com a loja (Shopify, WooCommerce, Stripe, Hotmart, Kiwify), IA que escreve, equipe e contatos ilimitados. Precisa de mais e-mails? Adicione +${n(EXTRA_PACK.monthly)} e-mails/mês por US$${EXTRA_PACK.priceUsd}/mês. Cobrado em dólar. Sem fidelidade, cancele quando quiser.`,
      };
  const feats = (id: "starter" | "pro" | "scale") => {
    const p = PLANS[id];
    const badge = p.whiteLabel
      ? en ? "No NovaMail logo: 100% your brand" : "Sem a marca NovaMail: 100% sua marca"
      : en ? "Small “Powered by NovaMail” line at the bottom" : "Linha pequena “Powered by NovaMail” no rodapé";
    return en
      ? [`${n(p.monthly)} emails per month`, `up to ${n(p.daily)} emails per day`, `${n(p.domains)} company addresses (domains)`, "Unlimited contacts", "Every feature included", badge]
      : [`${n(p.monthly)} e-mails por mês`, `até ${n(p.daily)} e-mails por dia`, `${n(p.domains)} endereços de empresa (domínios)`, "Contatos ilimitados", "Todos os recursos incluídos", badge];
  };
  const card = (id: "starter" | "pro" | "scale", hot = false) => {
    const { label: name, priceUsd: month } = PLANS[id];
    const yearTotal = month * 10;
    const perMonthYearly = (yearTotal / 12).toFixed(2).replace(/\.00$/, "");
    const price = `<div class="amt"><span class="m">$${month}</span><span class="y">$${perMonthYearly}</span><small>${t.mo}</small></div><div class="bill"><span class="y">${t.billed(`$${yearTotal}`)} · ${t.save}</span></div>`;
    const btn = `<a class="btn${hot ? "" : " g"} mb" href="/login?plan=${id}&interval=month">${esc(t.sub(name))}</a><a class="btn${hot ? "" : " g"} yb" href="/login?plan=${id}&interval=year">${esc(t.sub(name))}</a>`;
    return `<div class="pr-card${hot ? " hot" : ""}">${hot ? `<span class="hot-b">${t.pop}</span>` : ""}<h3>${name}</h3>${price}<ul>${feats(id).map((i) => `<li>${esc(i)}</li>`).join("")}</ul>${btn}</div>`;
  };
  return `<div class="pr"><div class="pr-sw" role="radiogroup"><input type="radio" name="pr" id="pr-m" checked><label for="pr-m">${t.m}</label><input type="radio" name="pr" id="pr-y"><label for="pr-y">${t.y} <small>${t.save}</small></label></div>
<div class="pr-cards">${card("starter")}${card("pro", true)}${card("scale")}</div>
<div class="pr-guar"><div><b>✓ ${esc(t.guarTitle)}</b><br><span style="color:var(--mut)">${esc(t.guarSub)}</span></div><a class="btn sm" href="/login">${en ? "Try in my inbox →" : "Testar no meu e-mail →"}</a></div>
<p class="pr-note">${esc(t.note)}</p></div>`;
}

/** Interactive zero-JS cost comparison across 5 list sizes (2.5k to 100k contacts). */
export function savingsCalculator(lang: "en" | "pt-BR") {
  const en = lang === "en";
  // Realistic published contact-tier benchmarks when automations + CRM + predictive sending are needed (sending ~2x/month to engaged list).
  const tiers = [
    { id: "2k", label: en ? "2,500 contacts" : "2.500 contatos", sends: "10,000", nm: "$12", nmPlan: "Starter (10k emails)", ac: "$99", kl: "$70", mc: "$60", saveYr: "$1,044" },
    { id: "10k", label: en ? "10,000 contacts" : "10.000 contatos", sends: "30,000", nm: "$25", nmPlan: "Pro (30k emails)", ac: "$375", kl: "$150", mc: "$135", saveYr: "$4,200", checked: true },
    { id: "25k", label: en ? "25,000 contacts" : "25.000 contatos", sends: "30,000", nm: "$25", nmPlan: "Pro (30k emails)", ac: "$580", kl: "$400", mc: "$310", saveYr: "$6,660" },
    { id: "50k", label: en ? "50,000 contacts" : "50.000 contatos", sends: "100,000", nm: "$79", nmPlan: "Scale (100k emails)", ac: "$930", kl: "$720", mc: "$450", saveYr: "$10,212" },
    { id: "100k", label: en ? "100,000 contacts" : "100.000 contatos", sends: "100,000", nm: "$79", nmPlan: "Scale (100k emails)", ac: "$1,390", kl: "$1,300", mc: "$800", saveYr: "$15,732" },
  ];
  return `<div class="calc" role="region" aria-label="${en ? "Email marketing cost calculator" : "Calculadora de economia"}">
<h3 style="margin:0 0 4px;font-size:21px">${en ? "How much would you pay elsewhere?" : "Quanto você pagaria em outro lugar?"}</h3>
<p style="margin:0;font-size:14.5px;color:var(--mut)">${en ? "Click the size of your list. Other tools charge for every contact you keep, even people who rarely open. On NovaMail, contacts are unlimited and you pay only for emails sent. Prices are approximate, from each company's public price page." : "Clique no tamanho da sua lista. Outras ferramentas cobram por cada contato guardado, até quem quase nunca abre. No NovaMail os contatos são ilimitados e você paga só pelos e-mails enviados. Preços aproximados, da página de preços de cada empresa."}</p>
${tiers.map((x) => `<input type="radio" name="nm-sz" id="sz-${x.id}"${x.checked ? " checked" : ""}>`).join("")}
<div class="calc-pills">${tiers.map((x) => `<label for="sz-${x.id}">${esc(x.label)}</label>`).join("")}</div>
${tiers
  .map(
    (x) => `<div class="calc-pane cp-${x.id}">
  <div class="c-box nm"><small>★ NovaMail (${esc(x.nmPlan)})</small><b>${x.nm}<span style="display:inline;font-size:14px;font-weight:500">${en ? "/month" : "/mês"}</span></b><span>${en ? "Unlimited contacts · CRM + Funnels + AI included" : "Contatos ilimitados · CRM + Funis + IA inclusos"}</span></div>
  <div class="c-box"><small>${en ? "Automation platform (pro tier)" : "Plataforma de automação (plano pro)"}</small><b>~${x.ac}<span style="display:inline;font-size:14px;font-weight:500">${en ? "/month" : "/mês"}</span></b><span>${en ? "Priced by contact tier + paid add-ons" : "Cobra por faixa de contatos + extras pagos"}</span></div>
  <div class="c-box"><small>${en ? "E-commerce e-mail platform" : "Plataforma de e-mail para lojas"}</small><b>~${x.kl}<span style="display:inline;font-size:14px;font-weight:500">${en ? "/month" : "/mês"}</span></b><span>${en ? "Auto-upgrades bill as profiles grow" : "Sobe de faixa conforme a base cresce"}</span></div>
  <div class="c-box"><small>${en ? "Popular e-mail marketing tool" : "Ferramenta popular de e-mail marketing"}</small><b>~${x.mc}<span style="display:inline;font-size:14px;font-weight:500">${en ? "/month" : "/mês"}</span></b><span>${en ? "Counts contacts across audiences" : "Cobra por tamanho de audiência"}</span></div>
  <div class="c-save"><span><b>${en ? `Estimated savings vs. a typical per-contact platform at ${x.label}: up to ${x.saveYr}/year` : `Economia estimada vs. uma plataforma que cobra por contato com ${x.label}: até ${x.saveYr}/ano`}</b> (${en ? `assuming ${x.sends} emails/month` : `enviando até ${x.sends} e-mails/mês`})</span><a href="/login" style="color:inherit;font-weight:700;text-decoration:underline">${en ? "Switch in 5 minutes →" : "Migrar em 5 minutos →"}</a></div>
</div>`,
  )
  .join("")}
</div>`;
}
