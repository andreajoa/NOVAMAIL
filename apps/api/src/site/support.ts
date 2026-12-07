// Support pages (EN + pt-BR): open the AI chat, e-mail support, and the most asked questions answered in place.
import type { Page } from "./layout";

const card = (h: string, p: string, cta: string) => `<div class="card"><h3>${h}</h3><p>${p}</p>${cta}</div>`;

export const SUPPORT_PAGES: Page[] = [
  {
    path: "/support",
    title: "NovaMail Support: Chat and E-mail Help",
    description: "Get help with NovaMail: instant answers in the chat, e-mail support at contato@novaemail.online within 1 business day, and step-by-step guides.",
    h1: "How can we help?",
    lead: "Ask the chat for an instant answer, or e-mail us and a person replies within 1 business day.",
    tldr: "NovaMail support has two channels: an AI chat on every page of novaemail.online that answers from NovaMail's own pages, and e-mail at contato@novaemail.online, answered within 1 business day. Billing, account and delivery problems should go by e-mail from the account's e-mail address.",
    alternates: { en: "/support", "pt-BR": "/pt/suporte" },
    priority: 0.6,
    body: `<section><div class="grid">
${card("Chat now", "Instant answers about plans, starting a newsletter, domains, paid subscriptions and more.", `<a class="btn" href="#chat" data-open-chat>Open the chat →</a>`)}
${card("E-mail us", "For your account, billing, a blocked send or anything the chat can't solve. Write from your account e-mail.", `<a class="btn g" href="mailto:contato@novaemail.online">contato@novaemail.online</a>`)}
${card("Step-by-step guides", "Start a newsletter, connect your domain, turn on paid subscriptions.", `<a class="btn g" href="/how-it-works">How it works →</a>`)}
</div></section>
<section class="prose"><h2>Popular answers</h2><ul><li><a href="/how-it-works">How to start a newsletter in 10 minutes</a></li><li><a href="/guides/connect-domain-email-marketing">Connect your domain in one click</a></li><li><a href="/monetization">Turn on paid subscriptions</a></li><li><a href="/guides/why-emails-go-to-spam">Why e-mails go to spam</a></li><li><a href="/pricing">Plans and prices</a></li><li><a href="/refund-policy">Refunds</a></li></ul></section>`,
    faq: [
      ["How fast does support reply?", "The chat answers instantly. E-mails to contato@novaemail.online are answered within 1 business day."],
      ["Is there phone support?", "No. Support is by chat and e-mail so every answer is written down and easy to follow."],
      ["Can support access my account?", "Only if you ask us to look into a problem. We never ask for your password, API keys or Stripe keys."],
    ],
  },
  {
    path: "/pt/suporte",
    lang: "pt-BR",
    title: "Suporte NovaMail: chat e e-mail",
    description: "Ajuda com o NovaMail: respostas na hora pelo chat, suporte por e-mail em contato@novaemail.online em até 1 dia útil e guias passo a passo.",
    h1: "Como podemos ajudar?",
    lead: "Pergunte ao chat e receba a resposta na hora, ou mande um e-mail e uma pessoa responde em até 1 dia útil.",
    tldr: "O suporte do NovaMail tem dois canais: um chat com IA em todas as páginas de novaemail.online, que responde com base nas páginas do próprio NovaMail, e o e-mail contato@novaemail.online, respondido em até 1 dia útil. Problemas de cobrança, conta e envio devem ir por e-mail, a partir do e-mail da conta.",
    alternates: { en: "/support", "pt-BR": "/pt/suporte" },
    priority: 0.55,
    body: `<section><div class="grid">
${card("Falar no chat", "Respostas na hora sobre planos, como criar a newsletter, domínio, assinatura paga e mais.", `<a class="btn" href="#chat" data-open-chat>Abrir o chat →</a>`)}
${card("Mandar e-mail", "Para conta, cobrança, envio bloqueado ou o que o chat não resolver. Escreva pelo e-mail da conta.", `<a class="btn g" href="mailto:contato@novaemail.online">contato@novaemail.online</a>`)}
${card("Guias passo a passo", "Crie a newsletter, conecte o domínio, ligue a assinatura paga.", `<a class="btn g" href="/pt/como-funciona">Como funciona →</a>`)}
</div></section>
<section class="prose"><h2>Respostas mais procuradas</h2><ul><li><a href="/pt/como-funciona">Como criar uma newsletter em 10 minutos</a></li><li><a href="/pt/guias/como-conectar-dominio-spf-dkim-dmarc">Conectar seu domínio</a></li><li><a href="/pt/monetizar">Ligar a assinatura paga</a></li><li><a href="/pt/guias/por-que-email-cai-no-spam">Por que o e-mail cai no spam</a></li><li><a href="/pt/precos">Planos e preços</a></li><li><a href="/pt/reembolso">Reembolso</a></li></ul></section>`,
    faq: [
      ["Em quanto tempo o suporte responde?", "O chat responde na hora. E-mails para contato@novaemail.online são respondidos em até 1 dia útil."],
      ["Tem suporte por telefone?", "Não. O suporte é por chat e e-mail para que toda resposta fique por escrito e fácil de seguir."],
      ["O suporte entra na minha conta?", "Só se você pedir para olharmos um problema. Nunca pedimos sua senha, chaves de API ou chaves da Stripe."],
    ],
  },
];
