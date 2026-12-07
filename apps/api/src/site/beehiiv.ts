// "NovaMail vs beehiiv" (EN + pt-BR): a side-by-side of the newsletter-creator features both have, written
// in plain language. beehiiv facts come from beehiiv.com/pricing (checked December 2026); keep them dated.
import { EXPLAIN_CSS } from "./explainers";
import type { Page } from "./layout";
import { pricingCards } from "./pricing";

const CHECKED = { en: "December 2026", pt: "dezembro de 2026" };

const cards = (items: [string, string][]) => `<div class="grid">${items.map(([h, p]) => `<div class="card"><h3>${h}</h3><p>${p}</p></div>`).join("")}</div>`;
const table = (head: [string, string, string], rows: [string, string, string][]) =>
  `<div class="tbl-wrap"><table><thead><tr><th>${head[0]}</th><th>${head[1]}</th><th>${head[2]}</th></tr></thead><tbody>${rows.map(([a, b, c]) => `<tr><th>${a}</th><td>${b}</td><td>${c}</td></tr>`).join("")}</tbody></table></div>`;

const EN_ROWS: [string, string, string][] = [
  ["How you pay", "<strong>By e-mails sent</strong>: unlimited subscribers on every plan (Starter $12/mo for 10,000 e-mails, Pro $25 for 30,000, Scale $79 for 100,000)", "By number of subscribers: Free up to 2,500; Lite from $49/mo and Pro from $95/mo (annual) for up to 1,000, rising with your list"],
  ["Newsletter website", "✓ Archive, pages, link-in-bio, RSS, sitemap, SEO and AI-search data, your own domain on every paid plan", "✓ Website builder; own domain from Lite"],
  ["Remove the platform's branding", "✓ Scale plan", "Pro plan"],
  ["Paid subscriptions", "✓ Monthly/yearly plans, free trials, coupons, paywall — on <strong>your own Stripe</strong>, 0% NovaMail fee", "✓ From Lite, 0% beehiiv fee (Stripe fees apply)"],
  ["Digital products and tips", "✓ Unlimited products (file or link) and tips, paid to your Stripe, 0% fee", "✓ Digital products (number limited by plan)"],
  ["Sponsorships / ads", "✓ Your own media kit page with verified numbers, advertisers book and pay you directly, you approve each ad, automatic report; public directory of newsletters that accept sponsors", "✓ beehiiv Ad Network (brands come through beehiiv; not in every region)"],
  ["Boosts (paid growth between newsletters)", "✓ Pay per new subscriber, straight to the partner's Stripe, <strong>0% fee</strong>; only people still subscribed after 7 days count; the rest is refunded automatically", "✓ Boosts, with a beehiiv fee taken from each subscriber's price (independent reviews report 20%)"],
  ["Referral program and recommendations", "✓ Milestones with rewards, referral page per reader, recommendations with one-tap sign-up", "✓"],
  ["Polls", "✓ In e-mails and on the website, with tags on voters", "✓"],
  ["Podcast", "✓ Upload or link, player on the website, Apple/Spotify feed, private feed for paid subscribers, download stats — <strong>no download limit</strong> (storage by plan)", "✓ Free: 1 show and 5,000 downloads/mo; Lite 15,000; Pro 50,000"],
  ["Community / comments", "✓ Comments on posts and episodes, replies, likes, reports, moderation queue, bans, rules, reply e-mails", "✓ Community"],
  ["Beyond newsletters", "✓ Visual automations, CRM and pipeline, e-commerce webhooks (Shopify, Hotmart, Kiwify…), transactional e-mail API, WhatsApp/SMS, AI agents (MCP) — same plan", "Focused on newsletters"],
  ["Free plan", "No free sending plan (14-day money-back guarantee)", "✓ Free up to 2,500 subscribers"],
];

const PT_ROWS: [string, string, string][] = [
  ["Como você paga", "<strong>Pelos e-mails enviados</strong>: assinantes ilimitados em todos os planos (Starter US$12/mês com 10.000 e-mails, Pro US$25 com 30.000, Scale US$79 com 100.000)", "Pelo número de assinantes: grátis até 2.500; Lite a partir de US$49/mês e Pro a partir de US$95/mês (anual) para até 1.000, subindo com a lista"],
  ["Site da newsletter", "✓ Arquivo, páginas, link na bio, RSS, sitemap, SEO e dados para buscas com IA, domínio próprio em todo plano pago", "✓ Construtor de site; domínio próprio a partir do Lite"],
  ["Tirar a marca da plataforma", "✓ Plano Scale", "Plano Pro"],
  ["Assinatura paga", "✓ Planos mensal/anual, teste grátis, cupons, conteúdo fechado — na <strong>sua própria Stripe</strong>, 0% de taxa do NovaMail", "✓ A partir do Lite, 0% de taxa da beehiiv (taxa da Stripe à parte)"],
  ["Produtos digitais e gorjetas", "✓ Produtos ilimitados (arquivo ou link) e gorjetas, pagos na sua Stripe, 0% de taxa", "✓ Produtos digitais (quantidade limitada por plano)"],
  ["Patrocínios / anúncios", "✓ Página de mídia kit com números verificados, o anunciante reserva e paga direto a você, você aprova cada anúncio, relatório automático; lista pública de newsletters que aceitam patrocínio", "✓ Rede de anúncios da beehiiv (as marcas vêm pela beehiiv; não em todas as regiões)"],
  ["Boosts (crescimento pago entre newsletters)", "✓ Paga por assinante novo, direto na Stripe do parceiro, <strong>0% de taxa</strong>; só conta quem continua inscrito depois de 7 dias; o resto volta sozinho", "✓ Boosts, com uma taxa da beehiiv tirada do preço de cada assinante (avaliações independentes citam 20%)"],
  ["Indicação e recomendações", "✓ Metas com prêmios, página de indicação por leitor, recomendações com inscrição em um toque", "✓"],
  ["Enquetes", "✓ No e-mail e no site, com etiqueta em quem votou", "✓"],
  ["Podcast", "✓ Upload ou link, player no site, feed para Apple/Spotify, feed privado para assinantes pagos, estatísticas de downloads — <strong>sem limite de downloads</strong> (espaço por plano)", "✓ Grátis: 1 programa e 5.000 downloads/mês; Lite 15.000; Pro 50.000"],
  ["Comunidade / comentários", "✓ Comentários em posts e episódios, respostas, curtidas, denúncias, fila de moderação, banimento, regras e aviso por e-mail", "✓ Comunidade"],
  ["Além da newsletter", "✓ Automações visuais, CRM e funil de vendas, webhooks de e-commerce (Shopify, Hotmart, Kiwify…), API de e-mail transacional, WhatsApp/SMS, agentes de IA (MCP) — no mesmo plano", "Focada em newsletter"],
  ["Plano grátis", "Sem plano grátis de envio (garantia de 14 dias)", "✓ Grátis até 2.500 assinantes"],
];

export const BEEHIIV_PAGES: Page[] = [
  {
    path: "/beehiiv-alternative",
    title: "NovaMail vs beehiiv: the newsletter platform with 0% fees",
    description: "Compare NovaMail and beehiiv: paid subscriptions, Boosts, sponsorships, podcast and community. Unlimited subscribers from $12/mo and 0% fees on your own Stripe.",
    h1: "NovaMail vs beehiiv",
    lead: "Both give newsletter creators a website, paid subscriptions, referrals, Boosts, sponsorships, a podcast and a community. The differences are how you pay, who keeps the money and what else comes in the same plan.",
    tldr: "NovaMail charges by e-mails sent with unlimited subscribers (from $12/month); beehiiv charges by number of subscribers (free up to 2,500, then from $49/month for Lite). On NovaMail every payment — paid subscriptions, products, tips, sponsorships and Boosts — goes straight to the creator's own Stripe account with a 0% platform fee, and podcasts have no download limit.",
    alternates: { en: "/beehiiv-alternative", "pt-BR": "/pt/alternativa-beehiiv" },
    type: "compare",
    priority: 0.9,
    extraCss: EXPLAIN_CSS,
    body: `<section><h2>Who each one is for</h2>${cards([
      ["Pick NovaMail if…", "Your list is growing and you don't want the bill to grow with it; you want every payment in your own Stripe with no platform cut; or you also sell products, run automations or need a CRM in the same place."],
      ["Pick beehiiv if…", "You're starting from zero and want a free plan up to 2,500 subscribers, or you want brands to find you through beehiiv's own ad network."],
    ])}</section>
<section><h2>Feature by feature</h2>${table(["", "NovaMail", "beehiiv"], EN_ROWS)}<p style="font-size:13px;color:var(--mut)">beehiiv information from beehiiv.com/pricing and public reviews, checked in ${CHECKED.en}. Prices in US dollars; plans and limits can change.</p></section>
<section><h2>What "0% fee" means here</h2>${cards([
      ["Your Stripe, your money", "You connect your own Stripe account. Readers, buyers, advertisers and Boost partners pay you directly. NovaMail never holds your money and takes no cut — only Stripe's normal card fee applies."],
      ["Boosts without a middleman cut", "When another newsletter grows yours, you pay them up front for the subscribers you asked for. If they deliver fewer by the 60-day deadline, the difference goes back to you automatically."],
      ["Sponsors book you directly", "Your media kit shows real, measured numbers (subscribers, opens, clicks). Advertisers pick a date and pay; you approve the ad before it goes out; they get a report afterwards."],
    ])}</section>
<section><h2>Moving from beehiiv</h2><ol><li>Export your subscribers (CSV) in beehiiv.</li><li>In NovaMail, create your newsletter website and import the CSV — tags and custom fields come along.</li><li>Connect your domain in one click, paste your Stripe key, and turn on paid plans, Boosts, sponsorships, podcast and community as you need them.</li></ol></section>
<section>${pricingCards("en")}</section>`,
    faq: [
      ["Is NovaMail cheaper than beehiiv?", "It depends on your list and how often you send. NovaMail charges by e-mails sent with unlimited subscribers (Starter $12/month for 10,000 e-mails). beehiiv charges by subscribers: free up to 2,500, then Lite from $49/month. A 5,000-subscriber weekly newsletter sends about 20,000 e-mails a month, which fits NovaMail Pro at $25/month."],
      ["Does NovaMail take a cut of paid subscriptions?", "No. Paid subscriptions, digital products, tips, sponsorships and Boosts are paid into your own Stripe account with a 0% NovaMail fee. Only Stripe's processing fee applies."],
      ["Can I host my podcast on NovaMail?", "Yes. Upload episodes (up to 300 MB each) or link existing audio. Each episode gets a page with a player on your website, the RSS feed works with Apple Podcasts, Spotify, YouTube Music and Amazon Music, paid subscribers get a private feed, and there is no download limit."],
      ["Does NovaMail have a free plan like beehiiv?", "No free sending plan. Every paid plan has a 14-day money-back guarantee and can be canceled anytime."],
    ],
  },
  {
    path: "/pt/alternativa-beehiiv",
    lang: "pt-BR",
    title: "NovaMail vs beehiiv: plataforma de newsletter com 0% de taxa",
    description: "Compare NovaMail e beehiiv: assinatura paga, Boosts, patrocínios, podcast e comunidade. Assinantes ilimitados a partir de US$12/mês e 0% de taxa na sua Stripe.",
    h1: "NovaMail vs beehiiv",
    lead: "Os dois dão a quem faz newsletter um site, assinatura paga, indicação, Boosts, patrocínios, podcast e comunidade. A diferença está em como você paga, quem fica com o dinheiro e o que mais vem no mesmo plano.",
    tldr: "O NovaMail cobra pelos e-mails enviados, com assinantes ilimitados (a partir de US$12/mês); a beehiiv cobra pelo número de assinantes (grátis até 2.500, depois a partir de US$49/mês no Lite). No NovaMail todo pagamento — assinatura paga, produtos, gorjetas, patrocínios e Boosts — cai direto na Stripe do próprio criador com 0% de taxa da plataforma, e o podcast não tem limite de downloads.",
    alternates: { en: "/beehiiv-alternative", "pt-BR": "/pt/alternativa-beehiiv" },
    type: "compare",
    priority: 0.9,
    extraCss: EXPLAIN_CSS,
    body: `<section><h2>Para quem é cada um</h2>${cards([
      ["Escolha o NovaMail se…", "Sua lista está crescendo e você não quer que a conta cresça junto; quer todo pagamento na sua própria Stripe, sem taxa da plataforma; ou também vende produtos, usa automações ou precisa de CRM no mesmo lugar."],
      ["Escolha a beehiiv se…", "Você está começando do zero e quer um plano grátis até 2.500 assinantes, ou quer que marcas te encontrem pela rede de anúncios da própria beehiiv."],
    ])}</section>
<section><h2>Recurso por recurso</h2>${table(["", "NovaMail", "beehiiv"], PT_ROWS)}<p style="font-size:13px;color:var(--mut)">Informações da beehiiv tiradas de beehiiv.com/pricing e de avaliações públicas, conferidas em ${CHECKED.pt}. Preços em dólar; planos e limites podem mudar.</p></section>
<section><h2>O que "0% de taxa" quer dizer aqui</h2>${cards([
      ["Sua Stripe, seu dinheiro", "Você conecta a sua própria conta Stripe. Leitores, compradores, anunciantes e parceiros de Boost pagam direto a você. O NovaMail nunca segura o seu dinheiro e não fica com nenhuma parte — só existe a taxa normal do cartão da Stripe."],
      ["Boosts sem intermediário", "Quando outra newsletter faz a sua crescer, você paga adiantado pelos assinantes que pediu. Se ela entregar menos até o prazo de 60 dias, a diferença volta para você sozinha."],
      ["Patrocinador reserva direto com você", "Seu mídia kit mostra números reais e medidos (assinantes, aberturas, cliques). O anunciante escolhe a data e paga; você aprova o anúncio antes de sair; ele recebe um relatório depois."],
    ])}</section>
<section><h2>Como trazer sua newsletter da beehiiv</h2><ol><li>Exporte seus assinantes (CSV) na beehiiv.</li><li>No NovaMail, crie o site da sua newsletter e importe o CSV — etiquetas e campos personalizados vêm junto.</li><li>Conecte seu domínio com um clique, cole a chave da sua Stripe e ligue assinatura paga, Boosts, patrocínios, podcast e comunidade quando precisar.</li></ol></section>
<section>${pricingCards("pt-BR")}</section>`,
    faq: [
      ["O NovaMail é mais barato que a beehiiv?", "Depende da sua lista e de quantas vezes você envia. O NovaMail cobra pelos e-mails enviados, com assinantes ilimitados (Starter US$12/mês com 10.000 e-mails). A beehiiv cobra por assinante: grátis até 2.500, depois Lite a partir de US$49/mês. Uma newsletter semanal com 5.000 assinantes envia cerca de 20.000 e-mails por mês, o que cabe no NovaMail Pro por US$25/mês."],
      ["O NovaMail fica com parte da assinatura paga?", "Não. Assinatura paga, produtos digitais, gorjetas, patrocínios e Boosts caem na sua própria conta Stripe com 0% de taxa do NovaMail. Só existe a taxa de processamento da Stripe."],
      ["Posso hospedar meu podcast no NovaMail?", "Pode. Envie os episódios (até 300 MB cada) ou use um link de áudio que você já tem. Cada episódio ganha página com player no seu site, o feed RSS funciona no Apple Podcasts, Spotify, YouTube Music e Amazon Music, assinantes pagos recebem um feed privado e não há limite de downloads."],
      ["O NovaMail tem plano grátis como a beehiiv?", "Não há plano grátis de envio. Todo plano pago tem garantia de 14 dias e pode ser cancelado quando quiser."],
    ],
  },
];
