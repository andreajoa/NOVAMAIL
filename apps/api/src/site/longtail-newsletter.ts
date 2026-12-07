// Long-tail newsletter guides per market (US, CA, UK, AU, NZ, BR): each page answers one question people
// type into search, with a short citable answer first (GEO), numbered steps, local rules and an FAQ.
// No competitor is named. Prices are NovaMail's real plans (billed in USD); readers pay in the creator's currency via Stripe.
import type { Page, SiteLang } from "./layout";
import { HOME2_CSS } from "./home2";
import { PLAN_CSS, planTable } from "./showcase";

type Guide = {
  path: string;
  lang: SiteLang;
  title: string;
  description: string;
  h1: string;
  lead: string;
  answer: string;
  steps: [string, string][];
  rules: [string, string][];
  faq: [string, string][];
};

const pt = (g: Guide) => g.lang === "pt-BR";
const body = (g: Guide) => {
  const p = pt(g);
  return `<section class="nh"><div class="nh-head"><p class="nh-k">${p ? "Passo a passo" : "Step by step"}</p><h2>${p ? "Como fazer" : "How to do it"}</h2></div>
<div class="nh-steps">${g.steps.map(([h, d], i) => `<div class="nh-step"><div class="n"><b></b><small>${p ? "Passo" : "Step"} ${i + 1}</small></div><h3>${h}</h3><p>${d}</p></div>`).join("")}</div></section>
<section class="nh"><div class="nh-head"><p class="nh-k">${p ? "Regras locais" : "Local rules"}</p><h2>${p ? "O que a lei pede" : "What the rules ask"}</h2></div>
<div class="nh-panel">${g.rules.map(([h, d]) => `<div class="nh-feat"><h3>${h}</h3><p>${d}</p></div>`).join("")}</div>
<p class="nh-src">${p ? "Informação geral, não é aconselhamento jurídico ou contábil. Confirme com seu contador." : "General information, not legal or tax advice. Check with your accountant."}</p></section>
${planTable(p ? "pt" : "en")}`;
};

const toPage = (g: Guide, alternates: Record<string, string>, priority = 0.75): Page => ({
  path: g.path,
  lang: g.lang,
  title: g.title,
  description: g.description,
  h1: g.h1,
  lead: g.lead,
  tldr: g.answer,
  alternates,
  priority,
  extraCss: HOME2_CSS + PLAN_CSS,
  howTo: { name: g.h1, steps: g.steps.map(([h, d]) => [h, d.replace(/<[^>]+>/g, "")] as [string, string]) },
  body: body(g),
  faq: g.faq,
});

const STEPS_EN = (cur: string, domain: string): [string, string][] => [
  ["Create your NovaMail account", `Name your newsletter. Your website goes live at <code>novaemail.online/n/your-name</code>; connect your own <code>${domain}</code> address in one click whenever you like.`],
  ["Connect your Stripe account", `Paste your Stripe secret key. Readers pay you directly in ${cur}; NovaMail takes 0%.`],
  ["Create a paid plan", `Set a monthly and a yearly price in ${cur}, an optional free trial and what paying readers get.`],
  ["Lock premium posts and send", "Mark editions or podcast episodes as paid. Free readers see a preview and a button to upgrade."],
];

const PAID_ALT = { "en-US": "/newsletter/start-a-paid-newsletter", "en-CA": "/ca/start-a-paid-newsletter", "en-GB": "/uk/start-a-paid-newsletter", "en-AU": "/au/start-a-paid-newsletter", "en-NZ": "/nz/start-a-paid-newsletter", "pt-BR": "/pt/como-criar-newsletter-paga", en: "/newsletter/start-a-paid-newsletter" };

const GUIDES: Guide[] = [
  {
    path: "/newsletter/start-a-paid-newsletter",
    lang: "en-US",
    title: "How to Start a Paid Newsletter in 2026 (Step by Step) | NovaMail",
    description: "Start a paid newsletter in 4 steps: create it, connect Stripe, set a price and lock premium posts. 0% platform fees, unlimited subscribers from $12/month.",
    h1: "How to start a paid newsletter",
    lead: "Four steps, about 15 minutes, and you keep every dollar your readers pay.",
    answer: "To start a paid newsletter: create the newsletter on a platform with a paywall, connect your own Stripe account, set a monthly and yearly price, and mark your premium editions as paid. On NovaMail this takes about 15 minutes, readers pay you directly through Stripe, the platform fee is 0%, and plans start at $12 a month with unlimited subscribers.",
    steps: STEPS_EN("US dollars", "yourname.com"),
    rules: [
      ["CAN-SPAM", "Every marketing e-mail needs your real sender identity, a postal address and a working unsubscribe honored within 10 business days. NovaMail adds the unsubscribe link and header for you."],
      ["Automatic renewal laws", "Several states require clear renewal terms and easy online cancellation. Readers cancel in one click from the Stripe customer portal."],
      ["Sales tax", "Some states tax digital subscriptions. Stripe Tax can calculate it on your Stripe account if you need it."],
    ],
    faq: [
      ["How much should I charge for a paid newsletter?", "Most paid newsletters charge between $5 and $10 a month, with a yearly plan around 10 months' price. Start with one price, watch how many free readers upgrade, then adjust."],
      ["How many subscribers do I need before charging?", "There is no minimum. Many writers turn on paid plans with a few hundred engaged readers and keep most editions free to keep growing."],
      ["What does it cost to run?", "NovaMail plans start at $12 a month for 10,000 e-mails with unlimited subscribers and 0% fees on what you earn. Stripe charges its own card fee."],
    ],
  },
  {
    path: "/ca/start-a-paid-newsletter",
    lang: "en-CA",
    title: "How to Start a Paid Newsletter in Canada (CASL, CAD) | NovaMail",
    description: "Start a paid newsletter in Canada: charge readers in CAD through your own Stripe, follow CASL consent rules, and keep 100% with 0% platform fees.",
    h1: "How to start a paid newsletter in Canada",
    lead: "Charge readers in Canadian dollars, follow CASL, and keep what you earn.",
    answer: "To start a paid newsletter in Canada: create your newsletter on NovaMail, connect a Canadian Stripe account so readers pay in CAD, set your monthly and yearly price, and lock premium editions. Collect express consent for every subscriber to meet CASL. NovaMail charges 0% on subscriptions; plans start at $12 USD a month with unlimited subscribers.",
    steps: STEPS_EN("Canadian dollars (CAD)", "yourname.ca"),
    rules: [
      ["CASL consent", "You need express (or valid implied) consent before sending commercial e-mail. NovaMail's forms record the date, time and form for each sign-up."],
      ["Identify and unsubscribe", "Include your name, mailing address and a working unsubscribe, processed within 10 business days. NovaMail processes it immediately."],
      ["GST/HST", "Once your worldwide taxable sales pass $30,000 CAD in four consecutive quarters you generally must register for GST/HST."],
    ],
    faq: [
      ["Can Canadian readers pay in CAD?", "Yes. Payments go through your own Stripe account, so you set prices in CAD and receive CAD in your Canadian bank account."],
      ["Is a newsletter covered by CASL?", "Paid-newsletter promotions and other commercial e-mails are. Keep consent records and a working unsubscribe in every e-mail; NovaMail does both automatically."],
      ["How is NovaMail billed in Canada?", "Your NovaMail plan is billed in US dollars ($12, $25 or $79 a month). Your bank converts the charge."],
    ],
  },
  {
    path: "/uk/start-a-paid-newsletter",
    lang: "en-GB",
    title: "How to Start a Paid Newsletter in the UK (PECR, GBP) | NovaMail",
    description: "Start a paid newsletter in the UK: charge readers in pounds through your own Stripe, follow UK GDPR and PECR, and keep 100% with 0% platform fees.",
    h1: "How to start a paid newsletter in the UK",
    lead: "Charge in pounds, follow PECR and UK GDPR, and keep what you earn.",
    answer: "To start a paid newsletter in the UK: create your newsletter on NovaMail, connect a UK Stripe account so readers pay in GBP, set a monthly and yearly price, and lock premium editions. Get clear opt-in consent under PECR and UK GDPR. NovaMail takes 0% of subscriptions; plans start at $12 USD a month with unlimited subscribers.",
    steps: STEPS_EN("pounds (GBP)", "yourname.co.uk"),
    rules: [
      ["PECR consent", "Marketing e-mails to individuals need opt-in consent (or the soft opt-in for existing customers). NovaMail keeps a consent record for every sign-up."],
      ["UK GDPR", "Tell subscribers how you use their data and let them access, correct or delete it. You can export or delete a subscriber in seconds."],
      ["VAT", "You must register for VAT once your taxable turnover passes £90,000 in a rolling 12 months."],
    ],
    faq: [
      ["Can UK readers pay in pounds?", "Yes. Payments go through your own Stripe account, so you price in GBP and get paid in pounds."],
      ["Do I need double opt-in in the UK?", "It is not required by law, but it is the easiest way to prove consent and keep your list clean. NovaMail forms support it."],
      ["How is NovaMail billed in the UK?", "Plans are billed in US dollars ($12, $25 or $79 a month); your bank converts the charge."],
    ],
  },
  {
    path: "/au/start-a-paid-newsletter",
    lang: "en-AU",
    title: "How to Start a Paid Newsletter in Australia (Spam Act) | NovaMail",
    description: "Start a paid newsletter in Australia: charge readers in AUD through your own Stripe, follow the Spam Act 2003, and keep 100% with 0% platform fees.",
    h1: "How to start a paid newsletter in Australia",
    lead: "Charge in Australian dollars, follow the Spam Act, and keep what you earn.",
    answer: "To start a paid newsletter in Australia: create your newsletter on NovaMail, connect an Australian Stripe account so readers pay in AUD, set your monthly and yearly price, and lock premium editions. Follow the Spam Act 2003: consent, identify yourself and include a working unsubscribe. NovaMail takes 0%; plans start at $12 USD a month with unlimited subscribers.",
    steps: STEPS_EN("Australian dollars (AUD)", "yourname.com.au"),
    rules: [
      ["Consent", "Send commercial e-mail only with consent. NovaMail records where and when each subscriber signed up."],
      ["Identify", "Include accurate details of who sent the message and how to contact you."],
      ["Unsubscribe and GST", "Honour unsubscribes within 5 business days (NovaMail does it instantly). Register for GST once your turnover reaches A$75,000."],
    ],
    faq: [
      ["Can Australian readers pay in AUD?", "Yes. Payments go through your own Stripe account, so you set AUD prices and receive AUD."],
      ["Who enforces the Spam Act?", "The Australian Communications and Media Authority (ACMA)."],
      ["How is NovaMail billed in Australia?", "Plans are billed in US dollars ($12, $25 or $79 a month); your bank converts the charge."],
    ],
  },
  {
    path: "/nz/start-a-paid-newsletter",
    lang: "en-NZ",
    title: "How to Start a Paid Newsletter in New Zealand | NovaMail",
    description: "Start a paid newsletter in New Zealand: charge readers in NZD through your own Stripe, follow the Unsolicited Electronic Messages Act, keep 100% of revenue.",
    h1: "How to start a paid newsletter in New Zealand",
    lead: "Charge in New Zealand dollars, follow the UEMA, and keep what you earn.",
    answer: "To start a paid newsletter in New Zealand: create your newsletter on NovaMail, connect a New Zealand Stripe account so readers pay in NZD, set a monthly and yearly price, and lock premium editions. Follow the Unsolicited Electronic Messages Act 2007: consent, accurate sender details and a working unsubscribe. NovaMail takes 0%; plans start at $12 USD a month.",
    steps: STEPS_EN("New Zealand dollars (NZD)", "yourname.co.nz"),
    rules: [
      ["Consent", "Commercial e-mail needs express, inferred or deemed consent. NovaMail records it for every sign-up."],
      ["Sender details", "Include accurate information about who sent the message and how to reach you."],
      ["Unsubscribe and GST", "Honour unsubscribes within 5 working days (NovaMail does it instantly). Register for GST once turnover passes NZ$60,000 in 12 months."],
    ],
    faq: [
      ["Can New Zealand readers pay in NZD?", "Yes. Payments go through your own Stripe account, so you set NZD prices and receive NZD."],
      ["Who enforces the anti-spam law in New Zealand?", "The Department of Internal Affairs (DIA)."],
      ["How is NovaMail billed in New Zealand?", "Plans are billed in US dollars ($12, $25 or $79 a month); your bank converts the charge."],
    ],
  },
  {
    path: "/pt/como-criar-newsletter-paga",
    lang: "pt-BR",
    title: "Como criar uma newsletter paga no Brasil (passo a passo) | NovaMail",
    description: "Crie uma newsletter paga em 4 passos: conecte sua Stripe, defina o preço em reais, feche as edições premium e fique com 100%. Planos desde US$12/mês.",
    h1: "Como criar uma newsletter paga no Brasil",
    lead: "Quatro passos, uns 15 minutos, e todo real que o leitor pagar fica com você.",
    answer: "Para criar uma newsletter paga no Brasil: crie a newsletter no NovaMail, conecte sua própria conta Stripe para o leitor pagar em reais, defina o preço mensal e anual e marque as edições premium como pagas. O NovaMail fica com 0% das assinaturas, o dinheiro cai direto na sua Stripe e os planos começam em US$12 por mês com assinantes ilimitados.",
    steps: [
      ["Crie sua conta no NovaMail", "Dê um nome à newsletter. O site entra no ar em <code>novaemail.online/n/seu-nome</code>; conecte seu <code>seunome.com.br</code> com um clique quando quiser."],
      ["Conecte sua Stripe", "Cole a chave secreta da sua conta Stripe. O leitor paga em reais direto para você; o NovaMail fica com 0%."],
      ["Crie o plano pago", "Defina preço mensal e anual em reais, teste grátis opcional e o que o pagante recebe."],
      ["Feche as edições premium e envie", "Marque edições ou episódios do podcast como pagos. Quem não paga vê uma prévia e o botão para assinar."],
    ],
    rules: [
      ["LGPD", "Tenha uma base legal (normalmente o consentimento) para cada assinante e deixe ele acessar, corrigir ou apagar os dados. O NovaMail guarda o registro de cada inscrição."],
      ["Código de Defesa do Consumidor", "Deixe claro o que a assinatura inclui, a renovação e como cancelar. O leitor cancela em um clique no portal da Stripe."],
      ["Impostos", "A receita é sua: como pessoa física declare no carnê-leão; como empresa (MEI ou ME), emita nota quando exigido. Fale com seu contador."],
    ],
    faq: [
      ["Quanto cobrar por uma newsletter paga?", "No Brasil, muitas newsletters pagas cobram entre R$ 10 e R$ 30 por mês, com plano anual perto de 10 meses. Comece com um preço, veja quantos leitores gratuitos assinam e ajuste."],
      ["O leitor pode pagar com Pix?", "O leitor paga pelo Checkout da sua conta Stripe, que mostra os meios que sua conta aceita no Brasil, como cartão e, se ativado na Stripe, Pix."],
      ["Quanto custa usar o NovaMail?", "Os planos começam em US$12 por mês para 10.000 e-mails, com assinantes ilimitados e 0% de taxa sobre o que você ganha. A Stripe cobra a taxa dela por pagamento."],
    ],
  },
];

const PLATFORM: Guide[] = [
  {
    path: "/newsletter/newsletter-platform-with-no-fees",
    lang: "en-US",
    title: "Newsletter Platform With No Fees on Paid Subscriptions | NovaMail",
    description: "A newsletter platform that takes 0% of your paid subscriptions, sponsorships and products. Payments go to your own Stripe. Unlimited subscribers from $12/month.",
    h1: "A newsletter platform that takes 0% of what you earn",
    lead: "Some newsletter platforms keep up to 10% of every paid subscription. NovaMail keeps nothing.",
    answer: "NovaMail is a newsletter platform with 0% fees on paid subscriptions, sponsorships, digital products, tips and Boosts. Readers pay through the creator's own Stripe account, so money never passes through NovaMail; only Stripe's card fee applies. Plans start at $12 a month for 10,000 e-mails with unlimited subscribers.",
    steps: [
      ["Compare the real cost", "Add the platform's monthly price to the share it keeps of your revenue. At $2,000 a month in subscriptions, a 10% fee is $200 a month."],
      ["Check who holds the money", "On NovaMail payments go straight to your Stripe account, and you can export your subscribers any time."],
      ["Check how the price grows", "NovaMail charges for e-mails sent, never for list size, so growing your list does not change your plan by itself."],
      ["Move your list", "Export a CSV from your current platform and import it. Paying subscribers keep paying through Stripe."],
    ],
    rules: [
      ["What 0% covers", "Paid subscriptions, sponsorships, digital products, tips and Boosts."],
      ["What you still pay", "Your NovaMail plan ($12, $25 or $79 a month) and Stripe's processing fee."],
      ["No lock-in", "Monthly plans, cancel any time, 14-day money-back guarantee for first-time subscribers."],
    ],
    faq: [
      ["Does NovaMail take a percentage of paid subscriptions?", "No. NovaMail takes 0% of subscriptions, sponsorships, products, tips and Boosts."],
      ["Why is there still a fee on each payment?", "That is Stripe's card processing fee, which applies on every platform that uses Stripe."],
      ["Is it cheaper than a platform that is free but takes 10%?", "Once you earn more than about $120 a month, a 10% fee costs more than NovaMail's Starter plan ($12/month)."],
    ],
  },
  {
    path: "/pt/plataforma-de-newsletter-sem-taxa",
    lang: "pt-BR",
    title: "Plataforma de newsletter sem taxa sobre assinatura paga | NovaMail",
    description: "Plataforma de newsletter que fica com 0% das assinaturas pagas, patrocínios e produtos. O dinheiro cai na sua Stripe. Assinantes ilimitados desde US$12/mês.",
    h1: "Plataforma de newsletter que fica com 0% do que você ganha",
    lead: "Algumas plataformas ficam com até 10% de cada assinatura paga. O NovaMail não fica com nada.",
    answer: "O NovaMail é uma plataforma de newsletter com 0% de taxa sobre assinatura paga, patrocínios, produtos digitais, gorjetas e Boosts. O leitor paga pela conta Stripe do próprio criador, então o dinheiro nunca passa pelo NovaMail; só existe a taxa de cartão da Stripe. Os planos começam em US$12 por mês para 10.000 e-mails, com assinantes ilimitados.",
    steps: [
      ["Compare o custo real", "Some o preço mensal da plataforma com a parte que ela fica da sua receita. Com R$ 10.000 por mês em assinaturas, 10% de taxa são R$ 1.000 por mês."],
      ["Veja quem segura o dinheiro", "No NovaMail o pagamento vai direto para a sua Stripe, e você exporta os assinantes quando quiser."],
      ["Veja como o preço cresce", "O NovaMail cobra pelos e-mails enviados, nunca pelo tamanho da lista."],
      ["Traga sua lista", "Exporte um CSV da plataforma atual e importe. Quem já paga continua pagando pela Stripe."],
    ],
    rules: [
      ["O que o 0% cobre", "Assinatura paga, patrocínios, produtos digitais, gorjetas e Boosts."],
      ["O que você ainda paga", "O plano do NovaMail (US$12, US$25 ou US$79 por mês) e a taxa da Stripe."],
      ["Sem fidelidade", "Plano mensal, cancele quando quiser, garantia de 14 dias na primeira assinatura."],
    ],
    faq: [
      ["O NovaMail fica com uma porcentagem da assinatura paga?", "Não. O NovaMail fica com 0% das assinaturas, patrocínios, produtos, gorjetas e Boosts."],
      ["Por que ainda existe uma taxa em cada pagamento?", "É a taxa de processamento de cartão da Stripe, que existe em qualquer plataforma que usa Stripe."],
      ["Sai mais barato que uma plataforma gratuita que fica com 10%?", "Quando você passa de uns US$120 por mês de receita, 10% de taxa custam mais que o plano Starter do NovaMail (US$12/mês)."],
    ],
  },
];

const hub = (p: boolean): Page => ({
  path: p ? "/pt/newsletter" : "/newsletter",
  ...(p ? { lang: "pt-BR" as SiteLang } : {}),
  title: p ? "Guias de newsletter: como criar, crescer e ganhar | NovaMail" : "Newsletter Guides: Start, Grow and Get Paid | NovaMail",
  description: p ? "Guias práticos para criar uma newsletter paga, escolher a plataforma certa e seguir as regras do Brasil." : "Practical guides to start a paid newsletter in the US, Canada, the UK, Australia and New Zealand, and choose a platform with no fees.",
  h1: p ? "Guias de newsletter" : "Newsletter guides",
  lead: p ? "Respostas curtas e passo a passo para criar e monetizar sua newsletter." : "Short answers and step-by-step guides to start and monetize your newsletter, by country.",
  alternates: { en: "/newsletter", "pt-BR": "/pt/newsletter" },
  priority: 0.7,
  body: `<section><div class="grid">${[...GUIDES, ...PLATFORM]
    .filter((g) => pt(g) === p)
    .map((g) => `<a class="card" href="${g.path}" style="text-decoration:none;color:inherit"><h3>${g.h1}</h3><p>${g.description}</p></a>`)
    .join("")}</div></section>`,
});

export const NEWSLETTER_GUIDES: Page[] = [
  hub(false),
  hub(true),
  ...GUIDES.map((g) => toPage(g, PAID_ALT, g.lang === "en-US" || g.lang === "pt-BR" ? 0.85 : 0.75)),
  ...PLATFORM.map((g) => toPage(g, { en: "/newsletter/newsletter-platform-with-no-fees", "en-US": "/newsletter/newsletter-platform-with-no-fees", "pt-BR": "/pt/plataforma-de-newsletter-sem-taxa" }, 0.85)),
];
