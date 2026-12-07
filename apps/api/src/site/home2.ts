// New home (December 2026), built from the conversion pattern of the leading newsletter platforms:
// one promise with an inline sign-up, real facts instead of vanity numbers, the four steps to launch,
// Create / Grow / Monetize, a price calculator on the real plans, a comparison, FAQ and a closing sign-up.
// Everything here is something NovaMail does today; keep it that way when editing.
import { esc as escRaw } from "./layout";

const esc = (s: string | undefined) => escRaw(s ?? "");
import { INTEG_CSS, PLAN_CSS, SHOWCASE_CSS, integrations, planTable, showcase } from "./showcase";

type L = "en" | "pt";

const T = {
  en: {
    eyebrow: "All-in-one creator platform · 0% fees",
    h1: ["Newsletter, podcast, e-mail marketing and community in ", "one place", "."],
    lead: "Send newsletters and e-mail campaigns, host your podcast, run a community on your own website, automate, grow with referrals and Boosts, and get paid by readers and sponsors. Every payment goes straight to your Stripe. NovaMail takes 0%.",
    offers: [["Newsletter", "/features"], ["Podcast", "/features"], ["E-mail marketing", "/email-marketing"], ["Community", "/features"], ["Website", "/features"], ["Paid subscriptions", "/monetization"], ["Sponsorships", "/monetization"], ["Digital products", "/monetization"], ["Referrals & Boosts", "/features"], ["Automations", "/email-marketing"], ["And much more →", "/features"]] as [string, string][],
    placeholder: "you@yourname.com",
    start: "Get started →",
    micro: ["Free to set up", "Card only when you pick a plan", "Unlimited subscribers"],
    alt: ["Not sure yet?", "See how it works, step by step →"],
    site: ["The Weekly Ledger", "Money news for small business owners · every Tuesday", "How to price your first product", "Tue · 6 min read", "The 3 numbers I check every Monday", "Tue · 8 min read", "Podcast #12: cash flow, simply", "24 min · episode", "PAID"],
    stats: ["Paid subscribers", "example month", "NovaMail fee", "Paid to your Stripe"],
    fly: ["Edition #48 sent", "to 4,812 readers · 61% opened", "+1 subscriber · referral", "+1 paid · $8/mo", "+1 subscriber · Boost"],
    facts: [["0%", "fee on paid subscriptions, products, tips, sponsors and Boosts"], ["$12", "a month to start, with every feature included"], ["∞", "subscribers on every plan. You pay for e-mails sent."], ["14 days", "to ask for your money back"]],
    howK: "How it works",
    howH: "Your newsletter, live in about 10 minutes.",
    howP: "No code and no designer. Each step has a guide inside the app, and you can stop and come back anytime.",
    steps: [
      ["~1 min", "Create your account", "Pick a name. Your website goes live right away at <code>novaemail.online/n/your-name</code>."],
      ["~2 min", "Connect your domain", "One click for Cloudflare, GoDaddy, Hostinger and others. Your e-mails and site use your own address."],
      ["~3 min", "Bring your readers", "Upload a CSV from the platform you use today, or share your sign-up page. Tags come along."],
      ["~4 min", "Write and send", "Write in the editor, preview it in your inbox, then send it. It also appears on your website."],
    ],
    stepsCta: ["Start step 1 now", "Turn on paid plans, podcast and community whenever you're ready."],
    toolsK: "Everything in one place",
    toolsH: "Write. Grow. Get paid.",
    toolsP: "The tools a newsletter needs, in the same plan, with nothing extra to install.",
    tabs: ["Create", "Grow", "Monetize"],
    groups: [
      [["Editor and 30 designs", "Drag blocks, add images and buttons, and check how it looks on phones and in dark mode."], ["Newsletter website", "Archive, pages, link in bio, RSS and a sitemap. Search engines and AI answers can find every edition."], ["Podcast", "Upload episodes, get a player on your site and a feed for Apple Podcasts and Spotify. No download limit."], ["Community", "Readers comment on posts and episodes. You approve, reply as the author and keep it friendly."], ["Automations", "Welcome series, re-engagement and tag-based e-mails that run on their own."], ["AI writer", "Get a first draft, subject lines and summaries to edit in your own voice."]],
      [["Referral program", "Readers get their own link and earn rewards you choose at each milestone."], ["Recommendations", "Recommend other newsletters and get recommended back. New readers join in one tap."], ["Boosts", "Pay other newsletters for each new reader who stays 7 days. If they deliver fewer, you get the rest back."], ["Sign-up forms and pop-ups", "Embed a form anywhere, or show a pop-up when someone is about to leave."], ["Polls", "Ask a question in the e-mail. Each answer tags the reader so you can follow up."], ["Stats you can act on", "See opens, clicks, growth by source and who your most engaged readers are."]],
      [["Paid subscriptions", "Monthly or yearly plans, free trials and coupons. Paid posts and episodes stay locked for free readers."], ["Sponsorships", "A media kit page with your real numbers. Advertisers book a date and pay you directly."], ["Digital products and tips", "Sell guides, templates or courses, and accept tips from readers who want to support you."], ["Earn from Boosts", "Recommend other newsletters and get paid for each reader you send them."], ["Your Stripe, your money", "Connect your own Stripe account. Money never passes through NovaMail."], ["Sales report", "Who paid, for what and when, ready to export as a spreadsheet."]],
    ],
    priceK: "Pricing",
    priceH: "See what you'd pay.",
    priceP: "NovaMail charges for e-mails sent, never for the size of your list. Move the slider to your list size.",
    subs: "Subscribers",
    often: "How often you send",
    freq: ["Monthly", "Twice a month", "Weekly", "Twice a week"],
    keep: "You keep 100% of paid subscriptions. Stripe's card fee still applies.",
    planK: "Your NovaMail plan",
    month: " /month",
    rows: ["E-mails a month", "Plan", "Extra packs", "Paying yearly (pay 10 months, get 12)"],
    none: "None",
    year: " /year",
    emails: "e-mails",
    priceCta: "Set up now, pick a plan later",
    priceNote: 'Plans: Starter $12 (10,000 e-mails), Pro $25 (30,000), Scale $79 (100,000, removes "Powered by NovaMail"). Above that, extra packs of 10,000 e-mails for $10. <a href="/pricing">All plan details →</a>',
    finalK: "Start today",
    finalH: "Your first edition can go out tonight.",
    finalP: "Free to set up. Your own website. Every dollar your readers pay goes to you.",
    finalMicro: ["Card only when you pick a plan", "Cancel anytime", "14-day money-back"],
    business: ["Running a store or a business instead?", "NovaMail also sends promotions, abandoned-cart and order e-mails for Shopify, WooCommerce, Hotmart and Kiwify.", "/email-marketing", "See e-mail marketing for businesses →"],
  },
  pt: {
    eyebrow: "Plataforma tudo-em-um para criadores · 0% de taxa",
    h1: ["Newsletter, podcast, e-mail marketing e comunidade em ", "um só lugar", "."],
    lead: "Envie newsletters e campanhas de e-mail, hospede seu podcast, tenha uma comunidade no seu próprio site, automatize, cresça com indicações e Boosts e receba de leitores e patrocinadores. Todo pagamento cai direto na sua Stripe. O NovaMail fica com 0%.",
    offers: [["Newsletter", "/pt/recursos"], ["Podcast", "/pt/recursos"], ["E-mail marketing", "/pt/email-marketing"], ["Comunidade", "/pt/recursos"], ["Site próprio", "/pt/recursos"], ["Assinatura paga", "/pt/monetizar"], ["Patrocínios", "/pt/monetizar"], ["Produtos digitais", "/pt/monetizar"], ["Indicações e Boosts", "/pt/recursos"], ["Automações", "/pt/email-marketing"], ["E muito mais →", "/pt/recursos"]] as [string, string][],
    placeholder: "voce@seunome.com",
    start: "Começar agora →",
    micro: ["Configuração grátis", "Cartão só ao escolher o plano", "Assinantes ilimitados"],
    alt: ["Ainda em dúvida?", "Veja como funciona, passo a passo →"],
    site: ["Caderno de Finanças", "Notícias de dinheiro para pequenos negócios · toda terça", "Como dar preço ao seu primeiro produto", "Ter · 6 min de leitura", "Os 3 números que olho toda segunda", "Ter · 8 min de leitura", "Podcast #12: fluxo de caixa sem mistério", "24 min · episódio", "PAGO"],
    stats: ["Assinantes pagos", "mês de exemplo", "Taxa do NovaMail", "Pago na sua Stripe"],
    fly: ["Edição #48 enviada", "para 4.812 leitores · 61% abriram", "+1 assinante · indicação", "+1 pagante · US$8/mês", "+1 assinante · Boost"],
    facts: [["0%", "de taxa em assinatura paga, produtos, gorjetas, patrocínios e Boosts"], ["US$12", "por mês para começar, com todos os recursos"], ["∞", "assinantes em todo plano. Você paga pelos e-mails enviados."], ["14 dias", "para pedir seu dinheiro de volta"]],
    howK: "Como funciona",
    howH: "Sua newsletter no ar em uns 10 minutos.",
    howP: "Sem programar e sem designer. Cada passo tem um guia dentro do app, e você pode parar e voltar quando quiser.",
    steps: [
      ["~1 min", "Crie sua conta", "Escolha um nome. Seu site já entra no ar em <code>novaemail.online/n/seu-nome</code>."],
      ["~2 min", "Conecte seu domínio", "Um clique para Cloudflare, GoDaddy, Hostinger e outros. Seus e-mails e seu site usam o seu endereço."],
      ["~3 min", "Traga seus leitores", "Envie um CSV da plataforma que você usa hoje, ou divulgue sua página de inscrição. As etiquetas vêm junto."],
      ["~4 min", "Escreva e envie", "Escreva no editor, veja a prévia no seu e-mail e envie. A edição também aparece no seu site."],
    ],
    stepsCta: ["Começar o passo 1 agora", "Ligue assinatura paga, podcast e comunidade quando quiser."],
    toolsK: "Tudo num lugar só",
    toolsH: "Escreva. Cresça. Receba.",
    toolsP: "As ferramentas que uma newsletter precisa, no mesmo plano, sem instalar nada a mais.",
    tabs: ["Criar", "Crescer", "Ganhar"],
    groups: [
      [["Editor e 30 modelos", "Arraste blocos, coloque imagens e botões e veja como fica no celular e no modo escuro."], ["Site da newsletter", "Arquivo, páginas, link na bio, RSS e sitemap. Buscadores e respostas de IA encontram cada edição."], ["Podcast", "Envie episódios, ganhe um player no site e um feed para Apple Podcasts e Spotify. Sem limite de downloads."], ["Comunidade", "Leitores comentam nos posts e episódios. Você aprova, responde como autor e mantém o clima bom."], ["Automações", "Boas-vindas, reconquista e e-mails por etiqueta que rodam sozinhos."], ["Redator com IA", "Primeiro rascunho, assuntos e resumos para você ajustar com a sua voz."]],
      [["Programa de indicação", "Cada leitor ganha o próprio link e recebe os prêmios que você escolher em cada meta."], ["Recomendações", "Recomende outras newsletters e seja recomendado de volta. O leitor novo entra com um toque."], ["Boosts", "Pague outras newsletters por cada leitor novo que fica 7 dias. Se entregarem menos, o resto volta para você."], ["Formulários e pop-ups", "Coloque um formulário em qualquer lugar ou mostre um pop-up quando a pessoa for sair."], ["Enquetes", "Faça uma pergunta no e-mail. Cada resposta etiqueta o leitor para você continuar a conversa."], ["Números que ajudam", "Aberturas, cliques, crescimento por origem e quem são seus leitores mais engajados."]],
      [["Assinatura paga", "Planos mensais ou anuais, teste grátis e cupons. Posts e episódios pagos ficam fechados para quem não paga."], ["Patrocínios", "Uma página de mídia kit com seus números reais. O anunciante escolhe a data e paga direto a você."], ["Produtos digitais e gorjetas", "Venda guias, modelos ou cursos e receba gorjetas de leitores que querem te apoiar."], ["Ganhe com Boosts", "Recomende outras newsletters e receba por cada leitor que você mandar."], ["Sua Stripe, seu dinheiro", "Conecte a sua própria conta Stripe. O dinheiro nunca passa pelo NovaMail."], ["Relatório de vendas", "Quem pagou, o quê e quando, pronto para exportar em planilha."]],
    ],
    priceK: "Preços",
    priceH: "Veja quanto você pagaria.",
    priceP: "O NovaMail cobra pelos e-mails enviados, nunca pelo tamanho da sua lista. Arraste até o tamanho da sua lista.",
    subs: "Assinantes",
    often: "Com que frequência você envia",
    freq: ["Mensal", "2× por mês", "Semanal", "2× por semana"],
    keep: "Você fica com 100% da assinatura paga. Só existe a taxa de cartão da Stripe.",
    planK: "Seu plano NovaMail",
    month: " /mês",
    rows: ["E-mails por mês", "Plano", "Pacotes extras", "Pagando por ano (paga 10 meses, leva 12)"],
    none: "Nenhum",
    year: " /ano",
    emails: "e-mails",
    priceCta: "Configure agora, escolha o plano depois",
    priceNote: 'Planos: Starter US$12 (10.000 e-mails), Pro US$25 (30.000), Scale US$79 (100.000, tira o "Powered by NovaMail"). Acima disso, pacotes de 10.000 e-mails por US$10. <a href="/pt/precos">Detalhes dos planos →</a>',
    finalK: "Comece hoje",
    finalH: "Sua primeira edição pode sair hoje à noite.",
    finalP: "Grátis para configurar. Seu próprio site. Cada real que seus leitores pagam vai para você.",
    finalMicro: ["Cartão só ao escolher o plano", "Cancele quando quiser", "Garantia de 14 dias"],
    business: ["Tem uma loja ou empresa?", "O NovaMail também envia promoções, carrinho abandonado, Pix não pago e e-mails de pedido para Shopify, WooCommerce, Hotmart e Kiwify.", "/pt/email-marketing", "Ver e-mail marketing para empresas →"],
  },
};

export const HOME2_CSS = `
:root{--nh-acc:#7D93FF;--nh-acc-soft:#1C2340;--nh-ok:#4CC796;--nh-ok-soft:#13291F;--nh-hi:#E8C25A;--nh-ink:#EEF0F3;--nh-paper:#0E1116}
.nh-k{font:600 12px/1 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.12em;text-transform:uppercase;color:var(--nh-acc);margin:0}
.nh-sub{color:var(--mut);font-size:18px;max-width:60ch;margin:0}
main section.nh{padding:64px 0 0}
.nh-head{display:grid;gap:12px;margin-bottom:32px;max-width:720px}
main .nh-head h2,.nh-final h2{font-size:clamp(28px,4vw,42px);line-height:1.08;letter-spacing:-.03em;font-weight:800;margin:0;text-wrap:balance}
.nh-hero{display:grid;gap:44px;grid-template-columns:1.05fr .95fr;align-items:center;padding:48px 0 36px}
@media(max-width:940px){.nh-hero{grid-template-columns:1fr}}
.nh-hero h1{font-size:clamp(36px,5.2vw,60px);line-height:1;letter-spacing:-.035em;font-weight:800;margin:14px 0 0;text-wrap:balance}
.nh-hero h1 mark{background:none;color:var(--nh-acc);position:relative;white-space:nowrap}
.nh-hero h1 mark::after{content:"";position:absolute;left:0;right:0;bottom:.04em;height:.14em;background:var(--nh-hi);z-index:-1;border-radius:2px}
.nh-hero .nh-sub{margin-top:18px}
.nh-offers{list-style:none;display:flex;flex-wrap:wrap;gap:8px;margin:22px 0 0;padding:0}.nh-offers a{display:inline-block;padding:7px 13px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--fg);font-size:14px;font-weight:650;text-decoration:none}.nh-offers li:nth-child(-n+4) a{border-color:color-mix(in srgb,var(--nh-acc) 55%,transparent);background:var(--nh-acc-soft);color:var(--nh-ink)}.nh-offers a:hover{border-color:var(--nh-acc);opacity:1}
.nh-form{display:flex;gap:8px;margin-top:26px;max-width:500px;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:6px}
.nh-form input{flex:1;min-width:0;border:0;background:transparent;color:var(--fg);font:500 16px inherit;font-family:inherit;padding:0 12px;outline:none}
.nh-form button,.nh-btn{display:inline-flex;align-items:center;justify-content:center;height:46px;padding:0 20px;border-radius:12px;border:0;background:var(--nh-acc);color:#fff;font:650 15px/1 inherit;font-family:inherit;text-decoration:none;cursor:pointer;white-space:nowrap}
.nh-form button,.nh-btn{color:#0B0F1F}
.nh-form:focus-within{border-color:var(--nh-acc)}
.nh-form button:focus-visible,.nh-btn:focus-visible,.nh-tabs button:focus-visible,.nh-seg button:focus-visible{outline:3px solid color-mix(in srgb,var(--nh-acc) 55%,transparent);outline-offset:2px}
@media(max-width:480px){.nh-form{flex-direction:column}.nh-form input{height:46px}}
.nh-micro{display:flex;flex-wrap:wrap;gap:6px 16px;margin-top:14px;font-size:13.5px;color:var(--mut)}
.nh-micro span::before{content:"✓ ";color:var(--nh-ok);font-weight:700}
.nh-alt{margin-top:16px;font-size:14.5px;color:var(--mut)}.nh-alt a{color:var(--nh-acc);font-weight:600;text-decoration:none}
.nh-stage{position:relative}
.nh-site{background:var(--card);border:1px solid var(--line);border-radius:18px;overflow:hidden;box-shadow:0 30px 80px -40px rgba(20,24,31,.35)}
.nh-bar{display:flex;align-items:center;gap:6px;padding:10px 14px;border-bottom:1px solid var(--line);font:500 12px ui-monospace,Menlo,monospace;color:var(--mut)}
.nh-bar i{width:9px;height:9px;border-radius:50%;background:var(--line)}.nh-bar b{margin-left:10px;font-weight:500}
.nh-in{padding:22px 22px 26px;display:grid;gap:12px}
.nh-pub{font-weight:800;font-size:22px;letter-spacing:-.02em;line-height:1.1}.nh-tag{font-size:13px;color:var(--mut)}
.nh-post{display:grid;grid-template-columns:64px 1fr;gap:12px;align-items:center;padding:10px;border:1px solid var(--line);border-radius:12px}
.nh-th{height:52px;border-radius:9px;background:linear-gradient(135deg,var(--nh-acc-soft),var(--nh-ok-soft))}
.nh-post b{font-size:14px;display:block;line-height:1.3}.nh-post small{color:var(--mut);font-size:12px}
.nh-lock{font:600 10.5px ui-monospace,Menlo,monospace;color:var(--nh-acc);background:var(--nh-acc-soft);padding:2px 7px;border-radius:99px;margin-left:6px}
.nh-stats{position:absolute;right:-6px;bottom:-14px;width:min(270px,70%);background:var(--card);border:1px solid var(--line);border-radius:16px;padding:14px;box-shadow:0 24px 60px -30px rgba(20,24,31,.45);display:grid;gap:8px}
.nh-row{display:flex;justify-content:space-between;font-size:12.5px;gap:8px}.nh-row span{color:var(--mut)}
.nh-big{font:700 26px/1 ui-monospace,Menlo,monospace;font-variant-numeric:tabular-nums}
.nh-chip{justify-self:start;font:600 11px ui-monospace,Menlo,monospace;color:var(--nh-ok);background:var(--nh-ok-soft);padding:3px 8px;border-radius:99px}
@media(max-width:520px){.nh-stats{position:relative;right:auto;bottom:auto;width:100%;margin-top:12px}}
.nh-facts{display:grid;grid-template-columns:repeat(4,1fr);border:1px solid var(--line);border-radius:18px;background:var(--card);margin-top:28px}
.nh-fact{padding:24px 20px;display:grid;gap:4px;border-left:1px solid var(--line)}.nh-fact:first-child{border-left:0}
.nh-fact strong{font-size:30px;font-weight:800;letter-spacing:-.03em;line-height:1}.nh-fact span{color:var(--mut);font-size:14px}
@media(max-width:780px){.nh-facts{grid-template-columns:1fr 1fr}.nh-fact:nth-child(3){border-left:0}.nh-fact:nth-child(n+3){border-top:1px solid var(--line)}}
.nh-steps{display:grid;grid-template-columns:repeat(4,1fr);gap:16px;counter-reset:s}
@media(max-width:940px){.nh-steps{grid-template-columns:1fr 1fr}}@media(max-width:560px){.nh-steps{grid-template-columns:1fr}}
.nh-step{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:22px;display:grid;gap:10px;align-content:start}
.nh-step .n{display:flex;justify-content:space-between;align-items:center}
.nh-step .n b{counter-increment:s;font:700 14px ui-monospace,Menlo,monospace;width:32px;height:32px;display:grid;place-items:center;border-radius:9px;background:var(--fg);color:var(--bg)}
.nh-step .n b::before{content:counter(s)}.nh-step .n small{font:600 12px ui-monospace,Menlo,monospace;color:var(--mut)}
main .nh-step h3{margin:0;font-size:19px}.nh-step p{color:var(--mut);font-size:15px;margin:0}
.nh-step code{font-size:12.5px;background:var(--nh-acc-soft);color:var(--nh-acc);padding:2px 6px;border-radius:6px;word-break:break-all}
.nh-stepscta{margin-top:24px;display:flex;flex-wrap:wrap;gap:12px;align-items:center;color:var(--mut);font-size:15px}
.nh-tabs{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:22px}
.nh-tabs button{font:650 15px inherit;font-family:inherit;padding:10px 18px;border-radius:99px;border:1px solid var(--line);background:var(--card);color:var(--mut);cursor:pointer}
.nh-tabs button[aria-selected="true"]{background:var(--fg);color:var(--bg);border-color:var(--fg)}
.nh-panel{display:grid;grid-template-columns:repeat(3,1fr);gap:22px 18px;margin-bottom:8px}
.nh-panel[hidden]{display:none}
.nh-panel .g{grid-column:1/-1;font:600 12px ui-monospace,Menlo,monospace;letter-spacing:.1em;text-transform:uppercase;color:var(--mut);margin:8px 0 -6px}
.nh-js .nh-panel .g{display:none}
@media(max-width:860px){.nh-panel{grid-template-columns:1fr 1fr}}@media(max-width:560px){.nh-panel{grid-template-columns:1fr}}
.nh-feat{border-top:2px solid var(--fg);padding-top:14px;display:grid;gap:6px;align-content:start}
main .nh-feat h3{margin:0;font-size:18px}.nh-feat p{color:var(--mut);font-size:15px;margin:0}
.nh-calc{display:grid;grid-template-columns:1fr 1fr;gap:20px}
@media(max-width:860px){.nh-calc{grid-template-columns:1fr}}
.nh-box{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:26px;display:grid;gap:22px;min-width:0;align-content:start}
.nh-field{display:grid;gap:10px}
.nh-field label,.nh-field .lb{font-weight:600;font-size:15px;display:flex;justify-content:space-between;gap:12px}
.nh-field output{font:600 15px ui-monospace,Menlo,monospace;color:var(--nh-acc);font-variant-numeric:tabular-nums}
.nh-field input[type=range]{width:100%;accent-color:var(--nh-acc)}
.nh-seg{display:flex;gap:6px;flex-wrap:wrap}
.nh-seg button{flex:1;min-width:72px;font:600 14px inherit;font-family:inherit;height:40px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--fg);cursor:pointer}
.nh-seg button[aria-pressed="true"]{border-color:var(--nh-acc);background:var(--nh-acc-soft);color:var(--nh-acc)}
.nh-price{font-size:clamp(44px,6vw,60px);font-weight:800;letter-spacing:-.03em;line-height:1;font-variant-numeric:tabular-nums}
.nh-price small{font-size:16px;font-weight:500;color:var(--mut);letter-spacing:0}
.nh-li{display:flex;justify-content:space-between;gap:12px;font-size:14.5px;padding:10px 0;border-top:1px solid var(--line)}
.nh-li span:first-child{color:var(--mut)}.nh-li span:last-child{font:600 14px ui-monospace,Menlo,monospace;font-variant-numeric:tabular-nums;text-align:right}
.nh-keep{background:var(--nh-ok-soft);color:var(--nh-ok);border-radius:12px;padding:12px 14px;font-weight:600;font-size:14.5px}
.nh-src{margin-top:12px;font-size:13px;color:var(--mut)}.nh-src a{color:var(--nh-acc)}
.nh-tbl{overflow-x:auto;border:1px solid var(--line);border-radius:16px;background:var(--card)}
.nh-tbl table{min-width:620px;border:0;border-radius:0}
.nh-tbl td:nth-child(2){font-weight:600}.nh-tbl td:nth-child(3){color:var(--mut)}
.nh-biz{margin-top:56px;display:flex;flex-wrap:wrap;gap:10px 24px;align-items:center;justify-content:space-between;border:1px dashed var(--line);border-radius:16px;padding:18px 22px}
.nh-biz p{margin:0;color:var(--mut);max-width:70ch}.nh-biz b{color:var(--fg)}.nh-biz a{color:var(--nh-acc);font-weight:600;text-decoration:none;white-space:nowrap}
.nh-final{margin-top:56px;background:var(--nh-ink);color:var(--nh-paper);border-radius:24px;display:grid;gap:16px;justify-items:center;text-align:center;padding:72px 20px}
.nh-final h2{color:var(--nh-paper);max-width:16ch}
.nh-final .nh-sub{color:color-mix(in srgb,var(--nh-paper) 72%,transparent)}
.nh-final .nh-k{color:var(--nh-hi)}
.nh-final .nh-form{width:100%;background:color-mix(in srgb,var(--nh-paper) 8%,transparent);border-color:color-mix(in srgb,var(--nh-paper) 22%,transparent)}
.nh-final .nh-form input{color:var(--nh-paper)}.nh-final .nh-form input::placeholder{color:color-mix(in srgb,var(--nh-paper) 55%,transparent)}
.nh-final .nh-micro{justify-content:center;color:color-mix(in srgb,var(--nh-paper) 72%,transparent)}
.nh-stage{position:relative;perspective:1400px;min-height:440px;--rx:6deg;--ry:-14deg}
.nh-scene{position:relative;transform-style:preserve-3d;transform:rotateX(var(--rx)) rotateY(var(--ry));transition:transform .5s cubic-bezier(.2,.8,.2,1)}
.nh-scene .nh-site{transform:translateZ(0)}
.nh-scene .nh-stats{transform:translateZ(90px)}
.nh-mail{position:absolute;left:-28px;top:42%;display:flex;gap:10px;align-items:center;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:10px 14px;box-shadow:0 20px 50px -28px rgba(20,24,31,.5);transform:translateZ(130px);font-size:12.5px;max-width:250px}
.nh-mail b{display:block;font-size:13px}.nh-mail small{color:var(--mut)}
.nh-env{flex:none;width:30px;height:22px;border-radius:5px;background:var(--nh-acc);position:relative}
.nh-env::after{content:"";position:absolute;inset:3px 4px auto;height:9px;border:2px solid #fff;border-top:0;border-right-color:transparent;border-left-color:transparent;transform:skewY(0)}
.nh-toast{position:absolute;right:8%;font:600 12px ui-monospace,Menlo,monospace;color:var(--nh-ok);background:var(--nh-ok-soft);border:1px solid color-mix(in srgb,var(--nh-ok) 30%,transparent);padding:6px 10px;border-radius:99px;transform:translateZ(160px);white-space:nowrap}
.nh-toast.t1{top:8%}.nh-toast.t2{top:22%;right:-4%;color:var(--nh-acc);background:var(--nh-acc-soft);border-color:color-mix(in srgb,var(--nh-acc) 30%,transparent)}.nh-toast.t3{top:-2%;right:30%}
.nh-orbit{position:absolute;inset:-8% -4%;pointer-events:none}
.nh-orbit i{position:absolute;width:8px;height:8px;border-radius:50%;background:var(--nh-acc);opacity:.35}
.nh-orbit i:nth-child(1){left:6%;top:12%}.nh-orbit i:nth-child(2){left:92%;top:30%;background:var(--nh-hi)}.nh-orbit i:nth-child(3){left:14%;top:88%;background:var(--nh-ok)}.nh-orbit i:nth-child(4){left:70%;top:96%}.nh-orbit i:nth-child(5){left:98%;top:76%;background:var(--nh-ok)}.nh-orbit i:nth-child(6){left:40%;top:-2%;background:var(--nh-hi)}
@media(max-width:940px){.nh-stage{--ry:-8deg;min-height:0}.nh-mail{left:4px}}
@media(max-width:520px){.nh-stage{perspective:none}.nh-scene{transform:none}.nh-scene>*{transform:none!important}.nh-mail{position:relative;left:auto;top:auto;margin-top:12px;max-width:none}.nh-toast{display:none}}
@media(prefers-reduced-motion:no-preference){
.nh-scene{animation:nhfloat 9s ease-in-out infinite}
@keyframes nhfloat{0%,100%{translate:0 0}50%{translate:0 -10px}}
.nh-mail{animation:nhfly 6s cubic-bezier(.3,.7,.2,1) infinite}
@keyframes nhfly{0%{opacity:0;transform:translateZ(130px) translate(-40px,30px) scale(.9)}12%,70%{opacity:1;transform:translateZ(130px) translate(0,0) scale(1)}85%,100%{opacity:0;transform:translateZ(170px) translate(140px,-70px) scale(.8)}}
.nh-toast{opacity:0;animation:nhpop 6s ease-out infinite}
.nh-toast.t2{animation-delay:2s}.nh-toast.t3{animation-delay:4s}
@keyframes nhpop{0%{opacity:0;transform:translateZ(160px) translateY(14px) scale(.9)}8%,30%{opacity:1;transform:translateZ(160px) translateY(0) scale(1)}42%,100%{opacity:0;transform:translateZ(160px) translateY(-18px) scale(.95)}}
.nh-orbit i{animation:nhtw 4s ease-in-out infinite}.nh-orbit i:nth-child(2n){animation-delay:1.3s}.nh-orbit i:nth-child(3n){animation-delay:2.6s}
@keyframes nhtw{0%,100%{opacity:.15;transform:scale(.8)}50%{opacity:.6;transform:scale(1.3)}}
.nh-step,.nh-fact,.nh-feat{animation:nhin .7s both cubic-bezier(.2,.8,.2,1)}
.nh-step:nth-child(2),.nh-fact:nth-child(2),.nh-feat:nth-child(3){animation-delay:.08s}.nh-step:nth-child(3),.nh-fact:nth-child(3),.nh-feat:nth-child(4){animation-delay:.16s}.nh-step:nth-child(4),.nh-fact:nth-child(4),.nh-feat:nth-child(5){animation-delay:.24s}
@keyframes nhin{from{opacity:.35;transform:translateY(10px)}}
.nh-panel:not([hidden]) .nh-feat{animation:nhin .45s both}
.nh-price{transition:color .2s}
}
`;

const form = (l: L, id: string) => {
  const t = T[l];
  return `<form class="nh-form" method="get" action="/login"><label for="${id}" style="position:absolute;left:-9999px">${l === "en" ? "Your e-mail" : "Seu e-mail"}</label><input id="${id}" name="email" type="email" required placeholder="${esc(t.placeholder)}" autocomplete="email"><button type="submit">${esc(t.start)}</button></form>`;
};

export function home2(l: L) {
  const t = T[l];
  const [a, b, c] = t.h1;
  const heroHtml = `<div class="nh-hero">
<div><p class="nh-k">${esc(t.eyebrow)}</p><h1>${esc(a)}<mark>${esc(b)}</mark>${esc(c)}</h1><ul class="nh-offers">${t.offers.map(([n, h]) => `<li><a href="${h}">${esc(n)}</a></li>`).join("")}</ul><p class="nh-sub">${esc(t.lead)}</p>${form(l, "nh-email-top")}
<div class="nh-micro">${t.micro.map((m) => `<span>${esc(m)}</span>`).join("")}</div>
<p class="nh-alt">${esc(t.alt[0])} <a href="${l === "en" ? "/how-it-works" : "/pt/como-funciona"}">${esc(t.alt[1])}</a></p></div>
<div class="nh-stage" aria-hidden="true"><div class="nh-orbit"><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="nh-scene">
<div class="nh-site"><div class="nh-bar"><i></i><i></i><i></i><b>yourname.com</b></div><div class="nh-in">
<div class="nh-pub">${esc(t.site[0])}</div><div class="nh-tag">${esc(t.site[1])}</div>
<div class="nh-post"><div class="nh-th"></div><div><b>${esc(t.site[2])}</b><small>${esc(t.site[3])}</small></div></div>
<div class="nh-post"><div class="nh-th"></div><div><b>${esc(t.site[4])}<span class="nh-lock">${esc(t.site[8])}</span></b><small>${esc(t.site[5])}</small></div></div>
<div class="nh-post"><div class="nh-th"></div><div><b>${esc(t.site[6])}</b><small>${esc(t.site[7])}</small></div></div>
</div></div>
<div class="nh-mail"><span class="nh-env"></span><div><b>${esc(t.fly[0])}</b><small>${esc(t.fly[1])}</small></div></div>
<div class="nh-toast t1">${esc(t.fly[2])}</div><div class="nh-toast t2">${esc(t.fly[3])}</div><div class="nh-toast t3">${esc(t.fly[4])}</div>
<div class="nh-stats"><div class="nh-row"><span>${esc(t.stats[0])}</span><span>${esc(t.stats[1])}</span></div><div class="nh-big" id="nh-rev">$1,284</div><div class="nh-row"><span>${esc(t.stats[2])}</span><b style="font-family:ui-monospace,Menlo,monospace">$0.00</b></div><span class="nh-chip">${esc(t.stats[3])}</span></div>
</div></div></div>
<div class="nh-facts">${t.facts.map(([n, s]) => `<div class="nh-fact"><strong>${esc(n)}</strong><span>${esc(s)}</span></div>`).join("")}</div>`;

  const body = `<section class="nh" id="how"><div class="nh-head"><p class="nh-k">${esc(t.howK)}</p><h2>${esc(t.howH)}</h2><p class="nh-sub">${esc(t.howP)}</p></div>
<div class="nh-steps">${t.steps.map(([time, h, p]) => `<div class="nh-step"><div class="n"><b></b><small>${esc(time)}</small></div><h3>${esc(h)}</h3><p>${p}</p></div>`).join("")}</div>
<div class="nh-stepscta"><a class="nh-btn" href="/login">${esc(t.stepsCta[0])}</a><span>${esc(t.stepsCta[1])}</span></div></section>

<section class="nh" id="tools"><div class="nh-head"><p class="nh-k">${esc(t.toolsK)}</p><h2>${esc(t.toolsH)}</h2><p class="nh-sub">${esc(t.toolsP)}</p></div>
<div class="nh-tabs" role="tablist">${t.tabs.map((x, i) => `<button type="button" role="tab" id="nh-t${i}" aria-controls="nh-p${i}" aria-selected="${i === 0}">${esc(x)}</button>`).join("")}</div>
${t.groups.map((g, i) => `<div class="nh-panel" role="tabpanel" id="nh-p${i}" aria-labelledby="nh-t${i}"><p class="g">${esc(t.tabs[i]!)}</p>${g.map(([h, p]) => `<div class="nh-feat"><h3>${esc(h)}</h3><p>${esc(p)}</p></div>`).join("")}</div>`).join("")}</section>

<section class="nh" id="pricing"><div class="nh-head"><p class="nh-k">${esc(t.priceK)}</p><h2>${esc(t.priceH)}</h2><p class="nh-sub">${esc(t.priceP)}</p></div>
<div class="nh-calc"><div class="nh-box">
<div class="nh-field"><label for="nh-subs">${esc(t.subs)} <output id="nh-subs-out" for="nh-subs">5,000</output></label><input id="nh-subs" type="range" min="500" max="100000" step="500" value="5000"></div>
<div class="nh-field"><span class="lb">${esc(t.often)}</span><div class="nh-seg" id="nh-freq">${t.freq.map((f, i) => `<button type="button" data-f="${[1, 2, 4, 8][i]}" aria-pressed="${i === 2}">${esc(f)}</button>`).join("")}</div></div>
<div class="nh-keep">${esc(t.keep)}</div></div>
<div class="nh-box" aria-live="polite"><p class="nh-k">${esc(t.planK)}</p><div class="nh-price" id="nh-price">$25<small>${esc(t.month)}</small></div>
<div><div class="nh-li"><span>${esc(t.rows[0]!)}</span><span id="nh-emails">20,000</span></div><div class="nh-li"><span>${esc(t.rows[1]!)}</span><span id="nh-plan">Pro · 30,000 ${esc(t.emails)}</span></div><div class="nh-li"><span>${esc(t.rows[2]!)}</span><span id="nh-packs">${esc(t.none)}</span></div><div class="nh-li"><span>${esc(t.rows[3]!)}</span><span id="nh-yearly">$250${esc(t.year)}</span></div></div>
<a class="nh-btn" href="/login">${esc(t.priceCta)}</a></div></div>
<p class="nh-src">${t.priceNote}</p></section>

${showcase(l)}
${integrations(l)}
${planTable(l)}
<section class="nh"><div class="nh-biz"><p><b>${esc(t.business[0])}</b> ${esc(t.business[1])}</p><a href="${t.business[2]}">${esc(t.business[3])}</a></div></section>`;

  const finale = `<section class="nh-final"><p class="nh-k">${esc(t.finalK)}</p><h2>${esc(t.finalH)}</h2><p class="nh-sub">${esc(t.finalP)}</p>${form(l, "nh-email-bottom")}<div class="nh-micro">${t.finalMicro.map((m) => `<span>${esc(m)}</span>`).join("")}</div></section>`;

  const loc = l === "en" ? "en-US" : "pt-BR";
  const inlineScript = `(function(){var d=document;d.documentElement.classList.add("nh-js");
var tabs=[].slice.call(d.querySelectorAll('.nh-tabs [role="tab"]'));
function show(t){tabs.forEach(function(x){var on=x===t;x.setAttribute("aria-selected",on?"true":"false");d.getElementById(x.getAttribute("aria-controls")).hidden=!on;});}
tabs.forEach(function(t){t.addEventListener("click",function(){show(t);});});if(tabs[0])show(tabs[0]);
var P=[["Starter",10000,12],["Pro",30000,25],["Scale",100000,79]],f=4,s=d.getElementById("nh-subs");if(!s)return;
function n(x){return x.toLocaleString("${loc}");}
function calc(){var e=+s.value*f,b=null;d.getElementById("nh-subs-out").textContent=n(+s.value);
P.forEach(function(p){var k=Math.max(0,Math.ceil((e-p[1])/10000)),t=p[2]+k*10;if(!b||t<b.t)b={p:p,k:k,t:t};});
d.getElementById("nh-price").innerHTML="$"+n(b.t)+"<small>${t.month}</small>";
d.getElementById("nh-emails").textContent=n(e);
d.getElementById("nh-plan").textContent=b.p[0]+" · "+n(b.p[1])+" ${t.emails}";
d.getElementById("nh-packs").textContent=b.k?b.k+" × "+n(10000)+" (+$"+b.k*10+")":"${t.none}";
d.getElementById("nh-yearly").textContent="$"+n(b.p[2]*10+b.k*100)+"${t.year}";}
s.addEventListener("input",calc);
[].slice.call(d.querySelectorAll("#nh-freq button")).forEach(function(btn,i,all){btn.addEventListener("click",function(){f=+btn.getAttribute("data-f");all.forEach(function(x){x.setAttribute("aria-pressed",x===btn?"true":"false");});calc();});});
calc();
var st=d.querySelector(".nh-stage"),rm=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
if(st&&!rm&&window.matchMedia&&matchMedia("(pointer:fine)").matches){st.addEventListener("pointermove",function(e){var r=st.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;st.style.setProperty("--ry",(-14+x*16).toFixed(1)+"deg");st.style.setProperty("--rx",(6-y*10).toFixed(1)+"deg");});st.addEventListener("pointerleave",function(){st.style.removeProperty("--ry");st.style.removeProperty("--rx");});}
var rv=d.getElementById("nh-rev"),v=1284;if(rv&&!rm)setInterval(function(){v+=8;rv.textContent="$"+n(v);},2000);
})();`;

  return { heroHtml, body, finale, inlineScript, extraCss: HOME2_CSS + SHOWCASE_CSS + INTEG_CSS + PLAN_CSS, lightHeader: true };
}

export const HOME2_FAQ: Record<L, [string, string][]> = {
  en: [
    ["What is NovaMail?", "NovaMail is a newsletter and e-mail marketing platform. You write and send newsletters, publish them on your own website, grow with referrals, recommendations and Boosts, and earn from paid subscriptions, sponsorships, digital products and tips, with 0% NovaMail fees. Plans start at $12/month with unlimited subscribers."],
    ["Do I need a website or a domain to start?", "No. Your newsletter website goes live at novaemail.online/n/your-name the moment you create it. You can connect your own domain later in one click."],
    ["Can I bring my subscribers from another platform?", "Yes. Export a CSV there and upload it in NovaMail. Names, tags and custom fields come along. Only bring people who agreed to receive your e-mails."],
    ["How do I get paid?", "Paste your Stripe key once. Readers, buyers and sponsors pay into your own Stripe account. NovaMail never holds your money and takes no cut; only Stripe's card fee applies."],
    ["How does NovaMail charge?", "You pay a fixed monthly price for the number of e-mails you send, never for the size of your list. Starter is $12/month for 10,000 e-mails, Pro $25/month for 30,000 and Scale $79/month for 100,000. You are charged in US dollars, with no setup fee and no contract."],
    ["Is it free to try?", "Setting up is free and you can send up to 5 test e-mails a day to yourself. When you pick a plan, you have 14 days to ask for your money back."],
    ["Who else is NovaMail for?", "Besides newsletter creators: online stores (Shopify, WooCommerce, Hotmart, Kiwify, Stripe), small businesses and service providers, and apps that send order, receipt and password-reset e-mails."],
    ["Do you allow bought lists or cold e-mail?", "No. NovaMail is only for people who agreed to receive your e-mails, and for order and account e-mails. This protects your delivery to the inbox."],
  ],
  pt: [
    ["O que é o NovaMail?", "O NovaMail é uma plataforma de newsletter e e-mail marketing. Você escreve e envia newsletters, publica no seu próprio site, cresce com indicações, recomendações e Boosts, e ganha com assinatura paga, patrocínios, produtos digitais e gorjetas, com 0% de taxa do NovaMail. Planos a partir de US$12/mês com assinantes ilimitados."],
    ["Preciso de site ou domínio para começar?", "Não. O site da sua newsletter entra no ar em novaemail.online/n/seu-nome assim que você cria. Depois você pode conectar seu domínio com um clique."],
    ["Posso trazer meus assinantes de outra plataforma?", "Pode. Exporte um CSV lá e envie no NovaMail. Nomes, etiquetas e campos personalizados vêm junto. Traga só quem aceitou receber seus e-mails (LGPD)."],
    ["Como eu recebo o dinheiro?", "Cole a chave da sua Stripe uma vez. Leitores, compradores e patrocinadores pagam direto na sua conta Stripe. O NovaMail nunca segura seu dinheiro e não fica com nada; só existe a taxa de cartão da Stripe."],
    ["Como o NovaMail cobra?", "Você paga um valor fixo por mês de acordo com quantos e-mails envia, nunca pelo tamanho da lista. Starter custa US$12/mês para 10.000 e-mails, Pro US$25/mês para 30.000 e Scale US$79/mês para 100.000. A cobrança é em dólar, sem taxa de adesão e sem fidelidade."],
    ["Posso testar de graça?", "A configuração é grátis e você manda até 5 e-mails de teste por dia para você mesmo. Quando escolher um plano, tem 14 dias para pedir o dinheiro de volta."],
    ["Para quem mais é o NovaMail?", "Além de quem faz newsletter: lojas virtuais (Shopify, WooCommerce, Hotmart, Kiwify, Stripe), pequenas empresas e prestadores de serviço, e apps que enviam e-mails de pedido, recibo e troca de senha."],
    ["Posso usar listas compradas?", "Não. O NovaMail é só para pessoas que aceitaram receber seus e-mails e para e-mails de pedido e de conta. Isso protege a entrega na caixa de entrada."],
  ],
};
