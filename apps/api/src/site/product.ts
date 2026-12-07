// Menu pages (Features, How it works, Monetization) in EN and pt-BR. Real pages, not anchors on the home,
// so each one can rank for its own searches and the sticky menu always leads somewhere complete.
import { HOME2_CSS } from "./home2";
import { PLAN_CSS, planTable, SHOWCASE_CSS, showcase } from "./showcase";
import type { Page } from "./layout";

const feat = (items: [string, string][]) => `<div class="nh-panel">${items.map(([h, p]) => `<div class="nh-feat"><h3>${h}</h3><p>${p}</p></div>`).join("")}</div>`;
const steps = (items: [string, string, string][]) =>
  `<div class="nh-steps">${items.map(([t, h, p]) => `<div class="nh-step"><div class="n"><b></b><small>${t}</small></div><h3>${h}</h3><p>${p}</p></div>`).join("")}</div>`;
const sec = (k: string, h: string, inner: string, sub = "") => `<section class="nh"><div class="nh-head"><p class="nh-k">${k}</p><h2>${h}</h2>${sub ? `<p class="nh-sub">${sub}</p>` : ""}</div>${inner}</section>`;
const cta = (pt: boolean) =>
  `<section class="nh-final"><p class="nh-k">${pt ? "Comece hoje" : "Start today"}</p><h2>${pt ? "Sua primeira edição pode sair hoje à noite." : "Your first edition can go out tonight."}</h2><p class="nh-sub">${pt ? "Grátis para configurar. Assinantes ilimitados. 0% de taxa." : "Free to set up. Unlimited subscribers. 0% fees."}</p><div class="nh-stepscta" style="justify-content:center"><a class="nh-btn" href="/login">${pt ? "Começar agora →" : "Get started →"}</a></div></section>`;

const ALT = (en: string, pt: string) => ({ en, "en-US": en, "pt-BR": pt });

export const PRODUCT_PAGES: Page[] = [
  {
    path: "/features",
    title: "Newsletter Platform Features: Website, Podcast, Paid Subs | NovaMail",
    description: "Everything to run a newsletter in one plan: editor, newsletter website, podcast, community, referrals, Boosts, paid subscriptions and sponsorships. 0% fees.",
    h1: "Every tool a newsletter needs, in one plan",
    lead: "Write, publish, grow and earn without stitching tools together. Every feature below is included on every paid plan, from $12/month, with unlimited subscribers.",
    tldr: "NovaMail is an all-in-one newsletter platform: a drag-and-drop editor with 30 designs, a newsletter website on your own domain, podcast hosting, comments and community, referral program, recommendations, Boosts, polls, paid subscriptions, digital products, tips and sponsorships, with 0% platform fees and payments going to the creator's own Stripe account.",
    alternates: ALT("/features", "/pt/recursos"),
    priority: 0.9,
    extraCss: HOME2_CSS + SHOWCASE_CSS + PLAN_CSS,
    body:
      showcase("en") +
      sec("Create", "Write once. It goes to the inbox and to your website.", feat([
        ["Editor and 30 designs", "Drag blocks for text, images, buttons, polls and products. Preview on phone and in dark mode before you send."],
        ["Newsletter website", "Every edition becomes a page with SEO, an archive, custom pages, link in bio, RSS and a sitemap. Paid posts stay locked for free readers."],
        ["Your own domain", "Connect yourname.com in one click with Cloudflare, GoDaddy, Hostinger, DigitalOcean or Porkbun. SPF, DKIM and DMARC are set for you."],
        ["Podcast hosting", "Upload episodes up to 300 MB or link existing audio. Players on your site, an RSS feed for Apple Podcasts, Spotify, YouTube Music and Amazon Music, private feeds for paid subscribers."],
        ["Community and comments", "Readers comment on posts and episodes, reply and like. You choose who can comment, approve first comments, block words and reply as the author."],
        ["AI writer", "Draft an edition, write subject lines and summaries, or translate a block. You edit it in your own voice."],
      ])) +
      sec("Grow", "Turn readers into your growth channel.", feat([
        ["Referral program", "Each reader gets a personal link and a page with progress. Rewards unlock at the milestones you set."],
        ["Recommendations", "Recommend newsletters you like. Readers subscribe to them in one tap, and they can recommend you back."],
        ["Boosts", "Pay another newsletter a fixed price per new reader. Only readers still subscribed after 7 days count; the rest is refunded automatically."],
        ["Forms and pop-ups", "Embed sign-up forms anywhere or show an exit-intent pop-up, with double opt-in and consent records."],
        ["Polls", "Ask a question inside the e-mail. Every answer tags the reader so you can segment and follow up."],
        ["Segments and automations", "Welcome series, re-engagement and tag-based sequences with Yes/No branches, waits and goals."],
      ])) +
      sec("Monetize", "Get paid. Keep all of it.", feat([
        ["Paid subscriptions", "Monthly and yearly plans, free trials, coupons and a paywall for posts and episodes. Readers manage their plan in a Stripe portal."],
        ["Sponsorships", "A public media kit with measured numbers. Advertisers choose a date, pay you directly and get a report. You approve every ad."],
        ["Digital products and tips", "Sell files or links with delivery by e-mail, and accept one-time tips."],
        ["Earn from Boosts", "Recommend other newsletters through Boosts and get paid for every reader who stays."],
        ["0% platform fee", "All payments go to your own Stripe account. NovaMail never holds your money. Only Stripe's card fee applies."],
        ["Sales and payouts report", "See every sale, subscription and refund, and export it as CSV."],
      ])) +
      sec("Built in", "The infrastructure you'd otherwise pay for separately.", feat([
        ["Deliverability", "Dedicated sending domains, automatic bounce and complaint handling, and one-click unsubscribe headers that Gmail and Yahoo require."],
        ["Stats", "Opens, clicks, growth by source, top readers and revenue per edition."],
        ["Team", "Invite editors and admins with their own login."],
        ["API and webhooks", "Add subscribers, send e-mails and react to events like new comment, purchase or Boost from your own code."],
        ["Stores and CRM", "Shopify, WooCommerce, Hotmart and Kiwify, abandoned carts, a CRM and pipeline when your newsletter is part of a business."],
        ["AI agents", "Manage NovaMail from Claude Code or Codex through MCP."],
      ])) +
      planTable("en") +
      cta(false),
    faq: [
      ["Are all features included on every plan?", "Yes. Starter ($12/month), Pro ($25) and Scale ($79) include every feature. Plans differ only in how many e-mails you send per month and whether the small \"Powered by NovaMail\" line appears (removed on Scale)."],
      ["Do I need my own website?", "No. Your newsletter website is created with your account at novaemail.online/n/your-name. You can connect your own domain at any time."],
      ["Can I host a podcast and a newsletter together?", "Yes. Episodes live on the same website, can be paid-only, and can be sent as an e-mail edition. There is no download limit."],
    ],
  },
  {
    path: "/pt/recursos",
    lang: "pt-BR",
    title: "Recursos da plataforma de newsletter: site, podcast, assinatura | NovaMail",
    description: "Tudo para tocar uma newsletter num plano só: editor, site da newsletter, podcast, comunidade, indicação, Boosts, assinatura paga e patrocínios. 0% de taxa.",
    h1: "Todas as ferramentas que uma newsletter precisa, num plano só",
    lead: "Escreva, publique, cresça e ganhe dinheiro sem juntar várias ferramentas. Tudo abaixo vem em todo plano pago, a partir de US$12/mês, com assinantes ilimitados.",
    tldr: "O NovaMail é uma plataforma de newsletter completa: editor com 30 modelos, site da newsletter no seu domínio, hospedagem de podcast, comentários e comunidade, programa de indicação, recomendações, Boosts, enquetes, assinatura paga, produtos digitais, gorjetas e patrocínios, com 0% de taxa e pagamentos direto na Stripe do criador.",
    alternates: ALT("/features", "/pt/recursos"),
    priority: 0.85,
    extraCss: HOME2_CSS + SHOWCASE_CSS + PLAN_CSS,
    body:
      showcase("pt") +
      sec("Criar", "Escreva uma vez. Vai para a caixa de entrada e para o seu site.", feat([
        ["Editor e 30 modelos", "Arraste blocos de texto, imagem, botão, enquete e produto. Veja no celular e no modo escuro antes de enviar."],
        ["Site da newsletter", "Cada edição vira uma página com SEO, arquivo, páginas próprias, link na bio, RSS e sitemap. Posts pagos ficam fechados para quem não paga."],
        ["Seu próprio domínio", "Conecte seunome.com.br com um clique na Cloudflare, GoDaddy, Hostinger e outros. SPF, DKIM e DMARC configurados para você."],
        ["Hospedagem de podcast", "Envie episódios de até 300 MB ou use um link. Player no site, feed RSS para Apple Podcasts, Spotify, YouTube Music e Amazon Music, feed privado para pagantes."],
        ["Comunidade e comentários", "Leitores comentam nos posts e episódios, respondem e curtem. Você escolhe quem comenta, aprova o primeiro comentário, bloqueia palavras e responde como autor."],
        ["Redator com IA", "Rascunho da edição, assuntos, resumos e tradução de blocos. Você ajusta com a sua voz."],
      ])) +
      sec("Crescer", "Transforme leitores no seu canal de crescimento.", feat([
        ["Programa de indicação", "Cada leitor tem link próprio e uma página de progresso. Os prêmios liberam nas metas que você definir."],
        ["Recomendações", "Recomende newsletters que você gosta. O leitor assina com um toque, e elas podem te recomendar de volta."],
        ["Boosts", "Pague a outra newsletter um preço fixo por leitor novo. Só conta quem continua depois de 7 dias; o resto volta sozinho."],
        ["Formulários e pop-ups", "Formulário em qualquer site ou pop-up de saída, com confirmação dupla e registro de consentimento (LGPD)."],
        ["Enquetes", "Pergunte dentro do e-mail. Cada resposta etiqueta o leitor para você segmentar depois."],
        ["Segmentos e automações", "Boas-vindas, reconquista e sequências por etiqueta com caminhos Sim/Não, esperas e metas."],
      ])) +
      sec("Ganhar", "Receba. Fique com tudo.", feat([
        ["Assinatura paga", "Planos mensal e anual, teste grátis, cupons e conteúdo fechado. O leitor gerencia o plano num portal da Stripe."],
        ["Patrocínios", "Mídia kit público com números medidos. O anunciante escolhe a data, paga direto a você e recebe relatório. Você aprova cada anúncio."],
        ["Produtos digitais e gorjetas", "Venda arquivos ou links com entrega por e-mail e receba gorjetas avulsas."],
        ["Ganhe com Boosts", "Recomende outras newsletters pelos Boosts e receba por cada leitor que ficar."],
        ["0% de taxa da plataforma", "Todo pagamento vai para a sua conta Stripe. O NovaMail nunca segura seu dinheiro. Só existe a taxa de cartão da Stripe."],
        ["Relatório de vendas", "Cada venda, assinatura e reembolso, com exportação em CSV."],
      ])) +
      planTable("pt") +
      cta(true),
    faq: [
      ["Todos os recursos vêm em todos os planos?", "Sim. Starter (US$12/mês), Pro (US$25) e Scale (US$79) têm todos os recursos. Muda só a quantidade de e-mails por mês e se aparece a linha \"Powered by NovaMail\" (sai no Scale)."],
      ["Preciso ter um site?", "Não. O site da newsletter é criado com a sua conta em novaemail.online/n/seu-nome. Você pode conectar seu domínio quando quiser."],
      ["Dá para ter podcast e newsletter juntos?", "Dá. Os episódios ficam no mesmo site, podem ser só para pagantes e podem ser enviados como edição por e-mail. Sem limite de downloads."],
    ],
  },
  {
    path: "/how-it-works",
    title: "How to Start a Newsletter in 10 Minutes (Step by Step) | NovaMail",
    description: "Step by step: create your newsletter, connect your domain, import subscribers, send your first edition, then turn on paid subscriptions, podcast and sponsors.",
    h1: "How to start your newsletter, step by step",
    lead: "From zero to your first edition in about 10 minutes, then the steps to grow it and get paid. Each step has a guide inside the app.",
    tldr: "To start a newsletter on NovaMail: create a free account and name your newsletter (your website goes live at novaemail.online/n/your-name), connect your domain in one click, import subscribers from a CSV or share your sign-up page, and write and send your first edition. Then turn on referrals, paid subscriptions, sponsorships, podcast and community when you are ready.",
    alternates: ALT("/how-it-works", "/pt/como-funciona"),
    priority: 0.9,
    extraCss: HOME2_CSS + SHOWCASE_CSS + PLAN_CSS,
    howTo: { name: "How to start a newsletter on NovaMail", steps: [["Create your account", "Sign up free and name your newsletter. Your website goes live at novaemail.online/n/your-name."], ["Connect your domain", "Pick your DNS provider and connect in one click so e-mails and your site use your own address."], ["Bring your readers", "Upload a CSV from the platform you use today, or share your sign-up page and forms."], ["Send your first edition", "Write in the editor, send a test to yourself, then send it. It is published on your website too."]] },
    body:
      sec("Launch", "Part 1: your first edition (about 10 minutes)", steps([
        ["~1 min", "Create your account", "Sign up with your e-mail. Name your newsletter and pick its language. Your website goes live at <code>novaemail.online/n/your-name</code>."],
        ["~2 min", "Connect your domain", "Choose your DNS provider (Cloudflare, GoDaddy, Hostinger and others) and approve. No DNS records to copy by hand."],
        ["~3 min", "Bring your readers", "Export a CSV from your old platform and upload it. Tags and custom fields map automatically. Or share your sign-up page."],
        ["~4 min", "Write and send", "Pick a design, write, send a test to yourself, then send to everyone. The edition also appears on your website."],
      ])) +
      sec("Grow", "Part 2: grow every week", steps([
        ["Week 1", "Turn on referrals", "Set 2–3 rewards (for example a guide at 3 referrals). Every edition shows each reader their own link."],
        ["Week 1", "Add sign-up forms", "Put a form on your site and in your link in bio. Use double opt-in to keep your list clean."],
        ["Week 2", "Recommend and get recommended", "Pick 3 newsletters your readers would like. Invite them to recommend you back."],
        ["When ready", "Try Boosts", "Offer a price per reader to newsletters in your niche. You only pay for readers who stay 7 days."],
      ])) +
      sec("Earn", "Part 3: get paid", steps([
        ["~2 min", "Connect Stripe", "Paste your Stripe secret key. Payments go to your account; NovaMail takes 0%."],
        ["~3 min", "Create a paid plan", "Set a monthly and yearly price, an optional free trial, and what paid readers get."],
        ["Any time", "Lock premium posts", "Mark an edition or episode as paid. Free readers see a preview and an upgrade button."],
        ["When you have numbers", "Open your media kit", "Turn on sponsorships. Advertisers see your real stats, book a date and pay you directly."],
      ])) +
      cta(false),
    faq: [
      ["How long does it take to start a newsletter?", "About 10 minutes to create the account, connect a domain, import readers and send the first edition. You can skip the domain and import at first and add them later."],
      ["Do I need technical skills?", "No. Domain connection is one click for the common DNS providers, and every step has a guide in the app. For other providers NovaMail shows the exact records and can send them to your developer."],
      ["Can I move from another platform without losing subscribers?", "Yes. Export your subscribers as CSV and import them. Only import people who agreed to receive your e-mails."],
    ],
  },
  {
    path: "/pt/como-funciona",
    lang: "pt-BR",
    title: "Como criar uma newsletter em 10 minutos (passo a passo) | NovaMail",
    description: "Passo a passo: crie sua newsletter, conecte o domínio, importe assinantes, envie a primeira edição e depois ligue assinatura paga, podcast e patrocínios.",
    h1: "Como criar sua newsletter, passo a passo",
    lead: "Do zero à primeira edição em uns 10 minutos, e depois os passos para crescer e ganhar dinheiro. Cada passo tem um guia dentro do app.",
    tldr: "Para criar uma newsletter no NovaMail: crie a conta grátis e dê um nome à newsletter (o site entra no ar em novaemail.online/n/seu-nome), conecte seu domínio com um clique, importe assinantes de um CSV ou divulgue sua página de inscrição e escreva e envie a primeira edição. Depois ligue indicação, assinatura paga, patrocínios, podcast e comunidade quando quiser.",
    alternates: ALT("/how-it-works", "/pt/como-funciona"),
    priority: 0.85,
    extraCss: HOME2_CSS + SHOWCASE_CSS + PLAN_CSS,
    howTo: { name: "Como criar uma newsletter no NovaMail", steps: [["Crie sua conta", "Cadastre-se grátis e dê um nome à newsletter. O site entra no ar em novaemail.online/n/seu-nome."], ["Conecte seu domínio", "Escolha seu provedor de DNS e conecte com um clique."], ["Traga seus leitores", "Envie um CSV da plataforma que você usa hoje, ou divulgue sua página de inscrição."], ["Envie a primeira edição", "Escreva no editor, mande um teste para você e envie. A edição também vai para o site."]] },
    body:
      sec("Lançar", "Parte 1: sua primeira edição (uns 10 minutos)", steps([
        ["~1 min", "Crie sua conta", "Cadastre-se com seu e-mail. Dê nome e idioma à newsletter. O site entra no ar em <code>novaemail.online/n/seu-nome</code>."],
        ["~2 min", "Conecte seu domínio", "Escolha seu provedor (Cloudflare, GoDaddy, Hostinger e outros) e aprove. Sem copiar registros de DNS na mão."],
        ["~3 min", "Traga seus leitores", "Exporte um CSV da plataforma antiga e envie. Etiquetas e campos vêm junto. Ou divulgue sua página de inscrição."],
        ["~4 min", "Escreva e envie", "Escolha um modelo, escreva, mande um teste para você e envie para todos. A edição também aparece no site."],
      ])) +
      sec("Crescer", "Parte 2: crescer toda semana", steps([
        ["Semana 1", "Ligue a indicação", "Defina 2 ou 3 prêmios (por exemplo, um guia com 3 indicações). Cada edição mostra ao leitor o link dele."],
        ["Semana 1", "Coloque formulários", "Formulário no site e no link da bio, com confirmação dupla para manter a lista limpa."],
        ["Semana 2", "Recomende e seja recomendado", "Escolha 3 newsletters que seus leitores gostariam e convide-as a te recomendar de volta."],
        ["Quando quiser", "Teste os Boosts", "Ofereça um preço por leitor a newsletters do seu nicho. Você só paga por quem fica 7 dias."],
      ])) +
      sec("Ganhar", "Parte 3: começar a receber", steps([
        ["~2 min", "Conecte a Stripe", "Cole a chave secreta da sua Stripe. O dinheiro cai na sua conta; o NovaMail fica com 0%."],
        ["~3 min", "Crie um plano pago", "Defina preço mensal e anual, teste grátis opcional e o que o pagante recebe."],
        ["Quando quiser", "Feche conteúdos", "Marque uma edição ou episódio como pago. Quem não paga vê uma prévia e o botão para assinar."],
        ["Com números", "Abra o mídia kit", "Ligue os patrocínios. O anunciante vê seus números reais, escolhe a data e paga direto a você."],
      ])) +
      cta(true),
    faq: [
      ["Quanto tempo leva para criar uma newsletter?", "Uns 10 minutos para criar a conta, conectar o domínio, importar leitores e enviar a primeira edição. Dá para pular o domínio e a importação no começo e fazer depois."],
      ["Preciso saber de tecnologia?", "Não. A conexão do domínio é um clique nos provedores mais usados, e cada passo tem guia no app. Nos outros, o NovaMail mostra os registros exatos e pode mandar para o seu técnico."],
      ["Consigo trazer minha newsletter de outra plataforma sem perder assinantes?", "Consegue. Exporte os assinantes em CSV e importe. Traga só quem aceitou receber seus e-mails (LGPD)."],
    ],
  },
  {
    path: "/monetization",
    title: "How to Monetize a Newsletter: Paid Subs, Sponsors, Boosts | NovaMail",
    description: "Make money from your newsletter with paid subscriptions, sponsorships, digital products, tips and Boosts. 0% platform fee; payments go to your own Stripe.",
    h1: "Make money from your newsletter and keep 100%",
    lead: "Five ways to earn, all in the same plan. Every payment goes to your own Stripe account. NovaMail takes 0%.",
    tldr: "On NovaMail a newsletter can earn from paid subscriptions (monthly or yearly, trials, coupons, paywall), sponsorships booked through a public media kit, digital products, tips and Boosts. All payments go directly to the creator's own Stripe account with a 0% platform fee; only Stripe's processing fee applies.",
    alternates: ALT("/monetization", "/pt/monetizar"),
    priority: 0.9,
    extraCss: HOME2_CSS + SHOWCASE_CSS + PLAN_CSS,
    body:
      sec("5 ways to earn", "Pick one to start. Add the others as you grow.", feat([
        ["1. Paid subscriptions", "Best when readers want more depth: a weekly premium edition, archives or a private podcast feed. Typical prices are $5 to $15 a month."],
        ["2. Sponsorships", "Best once you have steady opens. Your media kit shows measured subscribers, open and click rates. Advertisers book and pay you directly."],
        ["3. Digital products", "Guides, templates, spreadsheets or courses delivered by e-mail. Works with any list size."],
        ["4. Tips", "A simple way for readers to say thanks. Set suggested amounts or let them choose."],
        ["5. Boosts", "Recommend other newsletters and earn for each reader who subscribes and stays 7 days."],
      ])) +
      sec("The math", "What 0% means at different sizes", `<div class="nh-tbl"><table><thead><tr><th>Paid subscribers × $8/month</th><th>Monthly revenue</th><th>NovaMail fee</th><th>On a 10% platform</th></tr></thead><tbody>
<tr><td>50</td><td>$400</td><td>$0</td><td>$40</td></tr><tr><td>250</td><td>$2,000</td><td>$0</td><td>$200</td></tr><tr><td>1,000</td><td>$8,000</td><td>$0</td><td>$800</td></tr></tbody></table></div><p class="nh-src">Stripe's processing fee applies on every platform and is not included. Some platforms take 10% of paid subscriptions.</p>`) +
      sec("Set up", "Turn on paid subscriptions in 5 minutes", steps([
        ["~2 min", "Connect Stripe", "Paste your Stripe secret key or a restricted key. NovaMail creates the webhook it needs."],
        ["~2 min", "Create your plan", "Name, monthly and yearly price, free trial and benefits."],
        ["~1 min", "Mark paid content", "Lock posts or episodes. Free readers see a preview and an upgrade button."],
        ["Ongoing", "Watch revenue", "Subscribers, MRR, cancellations and refunds in one report."],
      ])) +
      cta(false),
    faq: [
      ["Does NovaMail take a cut of my revenue?", "No. Paid subscriptions, products, tips, sponsorships and Boosts are paid into your own Stripe account with a 0% NovaMail fee."],
      ["How many subscribers do I need to make money?", "You can sell products or accept tips from day one. Paid subscriptions usually start working with a few hundred engaged readers, and sponsors look for steady open rates more than list size."],
      ["Can readers pay with local methods?", "Readers pay through Stripe Checkout, which shows the payment methods your Stripe account supports in their country."],
    ],
  },
  {
    path: "/pt/monetizar",
    lang: "pt-BR",
    title: "Como ganhar dinheiro com newsletter: assinatura, patrocínio, Boosts | NovaMail",
    description: "Ganhe dinheiro com sua newsletter com assinatura paga, patrocínios, produtos digitais, gorjetas e Boosts. 0% de taxa; o dinheiro cai na sua Stripe.",
    h1: "Ganhe dinheiro com sua newsletter e fique com 100%",
    lead: "Cinco jeitos de ganhar, todos no mesmo plano. Todo pagamento cai na sua própria conta Stripe. O NovaMail fica com 0%.",
    tldr: "No NovaMail uma newsletter ganha com assinatura paga (mensal ou anual, teste grátis, cupons, conteúdo fechado), patrocínios reservados por um mídia kit público, produtos digitais, gorjetas e Boosts. Todo pagamento vai direto para a conta Stripe do criador, com 0% de taxa da plataforma; só existe a taxa de processamento da Stripe.",
    alternates: ALT("/monetization", "/pt/monetizar"),
    priority: 0.85,
    extraCss: HOME2_CSS + SHOWCASE_CSS + PLAN_CSS,
    body:
      sec("5 jeitos de ganhar", "Comece por um. Some os outros conforme cresce.", feat([
        ["1. Assinatura paga", "Melhor quando o leitor quer mais profundidade: edição premium semanal, arquivo ou feed privado de podcast."],
        ["2. Patrocínios", "Melhor quando as aberturas estão estáveis. O mídia kit mostra assinantes, taxa de abertura e de clique medidos. O anunciante reserva e paga direto a você."],
        ["3. Produtos digitais", "Guias, modelos, planilhas ou cursos entregues por e-mail. Funciona com qualquer tamanho de lista."],
        ["4. Gorjetas", "Um jeito simples de o leitor agradecer. Defina valores sugeridos ou deixe livre."],
        ["5. Boosts", "Recomende outras newsletters e receba por cada leitor que assina e fica 7 dias."],
      ])) +
      sec("A conta", "O que 0% significa em cada tamanho", `<div class="nh-tbl"><table><thead><tr><th>Pagantes × US$8/mês</th><th>Receita por mês</th><th>Taxa do NovaMail</th><th>Numa plataforma de 10%</th></tr></thead><tbody>
<tr><td>50</td><td>US$400</td><td>US$0</td><td>US$40</td></tr><tr><td>250</td><td>US$2.000</td><td>US$0</td><td>US$200</td></tr><tr><td>1.000</td><td>US$8.000</td><td>US$0</td><td>US$800</td></tr></tbody></table></div><p class="nh-src">A taxa de processamento da Stripe existe em qualquer plataforma e não está na conta. Algumas plataformas ficam com 10% das assinaturas pagas.</p>`) +
      sec("Configurar", "Ligue a assinatura paga em 5 minutos", steps([
        ["~2 min", "Conecte a Stripe", "Cole a chave secreta ou uma chave restrita da sua Stripe. O NovaMail cria sozinho o aviso de pagamentos."],
        ["~2 min", "Crie o plano", "Nome, preço mensal e anual, teste grátis e benefícios."],
        ["~1 min", "Feche conteúdos", "Feche posts ou episódios. Quem não paga vê uma prévia e o botão para assinar."],
        ["Sempre", "Acompanhe a receita", "Assinantes, receita mensal, cancelamentos e reembolsos num relatório."],
      ])) +
      cta(true),
    faq: [
      ["O NovaMail fica com parte da minha receita?", "Não. Assinatura paga, produtos, gorjetas, patrocínios e Boosts caem na sua conta Stripe com 0% de taxa do NovaMail."],
      ["Quantos assinantes preciso para ganhar dinheiro?", "Produtos e gorjetas funcionam desde o primeiro dia. Assinatura paga costuma funcionar a partir de algumas centenas de leitores engajados, e patrocinadores olham mais a abertura estável do que o tamanho da lista."],
      ["O leitor pode pagar com meios locais?", "O leitor paga pelo Checkout da Stripe, que mostra os meios de pagamento que a sua conta Stripe aceita no país dele."],
    ],
  },
];
