// Legal and trust pages (EN + pt-BR): hub, terms, privacy, acceptable use, cookies, refunds, creator terms,
// DPA, sub-processors, security and copyright. Plain language; facts only (no invented company details).
import type { Page } from "./layout";

const UPDATED_EN = "Updated 6 December 2026.";
const UPDATED_PT = "Atualizado em 6 de dezembro de 2026.";
const MAIL = `<a href="mailto:contato@novaemail.online">contato@novaemail.online</a>`;
const prose = (html: string) => `<section class="prose">${html}</section>`;

type L = { en: string; pt: string; titleEn: string; titlePt: string; descEn: string; descPt: string; h1En: string; h1Pt: string; leadEn: string; leadPt: string; bodyEn: string; bodyPt: string };

const DOCS: L[] = [
  {
    en: "/terms", pt: "/pt/termos",
    titleEn: "Terms of Service | NovaMail", titlePt: "Termos de Uso | NovaMail",
    descEn: "NovaMail Terms of Service: accounts, plans and billing, newsletter websites, monetization, limits, availability, liability and termination.",
    descPt: "Termos de Uso do NovaMail: conta, planos e cobrança, site da newsletter, monetização, limites, disponibilidade, responsabilidade e encerramento.",
    h1En: "Terms of Service", h1Pt: "Termos de Uso",
    leadEn: `The rules for using NovaMail. ${UPDATED_EN}`, leadPt: `As regras para usar o NovaMail. ${UPDATED_PT}`,
    bodyEn: prose(`<h3>1. The service</h3><p>NovaMail is a newsletter and e-mail marketing platform. It includes e-mail campaigns and automations, contact lists and CRM, a newsletter website, podcast hosting, comments and community, growth tools (referrals, recommendations, Boosts, polls), monetization tools (paid subscriptions, sponsorships, digital products, tips), an e-mail API and delivery reporting. By creating an account you accept these Terms, the <a href="/aup">Acceptable Use Policy</a>, the <a href="/privacy">Privacy Policy</a> and, if you earn money with NovaMail, the <a href="/creator-terms">Creator Terms</a>.</p>
<h3>2. Your account</h3><p>You must give a real e-mail address and keep your login and API keys safe. You are responsible for everything sent or published from your account, including by team members you invite. Before subscribing you may send up to 5 test messages per day, only to your own account e-mail.</p>
<h3>3. Plans and billing</h3><p>Creating an account and setting up is free; sending to your contacts requires a paid plan. Plans (Starter, Pro, Scale) are billed monthly or yearly in US dollars through Stripe, renew automatically and can be cancelled at any time from the Plan page; access continues until the end of the paid period. Extra e-mail packs are one-time purchases. Prices may change with at least 30 days' notice; the change applies from your next renewal. Refunds follow the <a href="/refund-policy">Refund Policy</a>.</p>
<h3>4. Your content</h3><p>You keep all rights to your newsletters, posts, podcasts, files and lists. You give NovaMail only the permission needed to host, send, display and back up that content to run the service. You confirm you have the rights to everything you publish. Readers' comments on your site belong to them; you may moderate them.</p>
<h3>5. Newsletter websites</h3><p>Your website is public unless content is marked paid or private. We may remove content that breaks the law or the Acceptable Use Policy and will tell you why. Custom domains must be domains you control.</p>
<h3>6. Monetization</h3><p>Payments from your readers, sponsors and buyers go directly to your own Stripe account. NovaMail is not the seller and is not part of those transactions; see the <a href="/creator-terms">Creator Terms</a>.</p>
<h3>7. Limits and suspension</h3><p>To protect every customer's delivery, accounts above a 5% bounce rate or 0.3% spam-complaint rate are paused automatically. We may suspend or close accounts that break these Terms or the Acceptable Use Policy. When possible we warn first and explain what to fix.</p>
<h3>8. Availability</h3><p>We work to keep NovaMail available and to back up data, but the service is provided "as is". Inbox placement depends on receiving providers we do not control.</p>
<h3>9. Liability</h3><p>To the extent the law allows, NovaMail is not liable for indirect losses or lost profits, and our total liability is limited to what you paid in the 3 months before the event. Nothing here limits rights you have as a consumer that cannot be waived.</p>
<h3>10. Ending</h3><p>You can close your account at any time. You can export your contacts and content before closing. We delete account data as described in the Privacy Policy.</p>
<h3>11. Changes and contact</h3><p>If we change these Terms we update this page and, for important changes, tell you by e-mail. These Terms are governed by the laws of Brazil. Questions: ${MAIL}.</p>`),
    bodyPt: prose(`<h3>1. O serviço</h3><p>O NovaMail é uma plataforma de newsletter e e-mail marketing. Inclui campanhas e automações de e-mail, listas de contatos e CRM, site da newsletter, hospedagem de podcast, comentários e comunidade, ferramentas de crescimento (indicação, recomendações, Boosts, enquetes), ferramentas de monetização (assinatura paga, patrocínios, produtos digitais, gorjetas), API de e-mail e relatórios de entrega. Ao criar uma conta você aceita estes Termos, a <a href="/pt/uso-aceitavel">Política de Uso Aceitável</a>, a <a href="/pt/privacidade">Política de Privacidade</a> e, se ganhar dinheiro com o NovaMail, os <a href="/pt/termos-criadores">Termos para Criadores</a>.</p>
<h3>2. Sua conta</h3><p>Use um e-mail real e guarde bem seu login e suas chaves de API. Você responde por tudo o que for enviado ou publicado pela sua conta, inclusive por pessoas da equipe que você convidar. Antes de assinar, você pode enviar até 5 e-mails de teste por dia, só para o e-mail da sua conta.</p>
<h3>3. Planos e cobrança</h3><p>Criar a conta e configurar é grátis; enviar para seus contatos exige um plano pago. Os planos (Starter, Pro, Scale) são cobrados por mês ou por ano em dólar pela Stripe, renovam sozinhos e podem ser cancelados a qualquer momento na página Plano; o acesso continua até o fim do período pago. Pacotes extras de e-mail são compras avulsas. Os preços podem mudar com pelo menos 30 dias de aviso, valendo a partir da próxima renovação. Reembolsos seguem a <a href="/pt/reembolso">Política de Reembolso</a>.</p>
<h3>4. Seu conteúdo</h3><p>Você continua dono das suas newsletters, posts, podcasts, arquivos e listas. O NovaMail recebe só a permissão necessária para hospedar, enviar, exibir e fazer cópia de segurança desse conteúdo para o serviço funcionar. Você confirma que tem os direitos de tudo o que publica. Os comentários dos leitores no seu site são deles; você pode moderá-los.</p>
<h3>5. Site da newsletter</h3><p>Seu site é público, exceto o conteúdo marcado como pago ou privado. Podemos tirar do ar conteúdo ilegal ou que viole a Política de Uso Aceitável e avisaremos o motivo. Domínios próprios precisam ser seus.</p>
<h3>6. Monetização</h3><p>Os pagamentos de leitores, patrocinadores e compradores vão direto para a sua conta Stripe. O NovaMail não é o vendedor e não faz parte dessas transações; veja os <a href="/pt/termos-criadores">Termos para Criadores</a>.</p>
<h3>7. Limites e suspensão</h3><p>Para proteger a entrega de todos, contas acima de 5% de devoluções (bounce) ou 0,3% de reclamações de spam são pausadas automaticamente. Podemos suspender ou encerrar contas que descumpram estes Termos ou a Política de Uso Aceitável. Sempre que possível avisamos antes e explicamos o que corrigir.</p>
<h3>8. Disponibilidade</h3><p>Trabalhamos para manter o NovaMail no ar e com cópias de segurança, mas o serviço é oferecido "no estado em que se encontra". A chegada na caixa de entrada depende de provedores que não controlamos.</p>
<h3>9. Responsabilidade</h3><p>No limite permitido pela lei, o NovaMail não responde por perdas indiretas ou lucros cessantes, e nossa responsabilidade total fica limitada ao que você pagou nos 3 meses anteriores ao fato. Nada aqui reduz direitos do consumidor que não podem ser renunciados (Código de Defesa do Consumidor).</p>
<h3>10. Encerramento</h3><p>Você pode encerrar a conta quando quiser e exportar contatos e conteúdo antes. Apagamos os dados da conta como descrito na Política de Privacidade.</p>
<h3>11. Mudanças e contato</h3><p>Se mudarmos estes Termos, atualizamos esta página e, nas mudanças importantes, avisamos por e-mail. Estes Termos seguem as leis do Brasil. Dúvidas: ${MAIL}.</p>`),
  },
  {
    en: "/privacy", pt: "/pt/privacidade",
    titleEn: "Privacy Policy (GDPR & LGPD) | NovaMail", titlePt: "Política de Privacidade (LGPD) | NovaMail",
    descEn: "How NovaMail handles account data, your subscribers' data, newsletter readers and the support chat: what we collect, why, for how long, sub-processors and your rights.",
    descPt: "Como o NovaMail trata os dados da conta, dos seus assinantes, dos leitores da newsletter e do chat de suporte: o que coletamos, por quê, por quanto tempo e seus direitos.",
    h1En: "Privacy Policy", h1Pt: "Política de Privacidade",
    leadEn: `How we handle your data and your subscribers' data. ${UPDATED_EN}`, leadPt: `Como tratamos seus dados e os dos seus assinantes. ${UPDATED_PT}`,
    bodyEn: prose(`<h3>Who is responsible</h3><p>NovaMail is the controller of your account data. For your subscribers, contacts, readers and the e-mails you send, you are the controller and NovaMail is a processor acting on your instructions (see the <a href="/dpa">DPA</a>).</p>
<h3>What we collect</h3><ul><li><b>Account:</b> login e-mail, name, team members, sign-in records and API keys (stored only as hashes).</li><li><b>Billing:</b> handled by Stripe; we never see or store card numbers.</li><li><b>Sending:</b> recipients, delivery events, opens and clicks (a pixel and signed links) so you can measure results and run automations. Not used for advertising.</li><li><b>Newsletter websites:</b> readers who sign in get a session cookie; comments, likes and community profiles they choose to post; purchases are processed by the creator's Stripe.</li><li><b>Support chat:</b> the questions you type are sent to our AI model (running on Cloudflare) to answer and are not stored with your identity. A hashed network address is counted for one hour to stop abuse.</li><li><b>Site:</b> no advertising or third-party analytics. Our own first-party statistics record pages viewed, buttons clicked, time on page, the site or campaign you came from, device and approximate city (from the network, without storing your IP address), so we can improve the site and follow up on sign-ups and checkouts you started. Not shared or sold. You can turn it off anytime (see <a href="/cookies">Cookies</a>).</li></ul>
<h3>Why</h3><p>To provide the service you asked for (contract), to prevent abuse and keep e-mail delivery healthy (legitimate interest), and to meet legal duties such as tax records.</p>
<h3>How long</h3><p>Delivery events up to 90 days; bodies of API e-mails are not kept after sending; campaigns, posts and lists stay until you delete them; unsubscribes and suppressions while the account exists (so they are never e-mailed again); account data until closure plus legal retention.</p>
<h3>Who processes it</h3><p>Only the providers listed on <a href="/subprocessors">Sub-processors</a>. We do not sell or rent data.</p>
<h3>International transfers</h3><p>Data may be processed in the United States and other countries where our providers operate, with safeguards such as standard contractual clauses.</p>
<h3>Your rights</h3><p>Access, correction, portability, deletion, objection and information about sharing, under GDPR, UK GDPR, Brazil's LGPD, Canada's PIPEDA, Australia's and New Zealand's Privacy Acts and US state laws. Subscribers of a newsletter should contact that newsletter first; we help the creator answer. Write to ${MAIL}; we reply within 15 days.</p>`),
    bodyPt: prose(`<h3>Quem é responsável</h3><p>O NovaMail é o controlador dos dados da sua conta. Para seus assinantes, contatos, leitores e os e-mails que você envia, você é o controlador e o NovaMail é o operador, agindo conforme suas instruções (veja o <a href="/pt/dpa">DPA</a>).</p>
<h3>O que coletamos</h3><ul><li><b>Conta:</b> e-mail de login, nome, pessoas da equipe, registros de acesso e chaves de API (guardadas só como hash).</li><li><b>Cobrança:</b> feita pela Stripe; nunca vemos nem guardamos número de cartão.</li><li><b>Envios:</b> destinatários, eventos de entrega, aberturas e cliques (pixel e links assinados) para você medir resultados e rodar automações. Nada é usado para publicidade.</li><li><b>Site da newsletter:</b> leitores que entram recebem um cookie de sessão; comentários, curtidas e perfis da comunidade que eles decidem publicar; compras são processadas pela Stripe do criador.</li><li><b>Chat de suporte:</b> as perguntas digitadas vão para o nosso modelo de IA (rodando na Cloudflare) para serem respondidas e não ficam guardadas com sua identidade. Um código (hash) do endereço de rede é contado por uma hora para evitar abuso.</li><li><b>Site:</b> sem publicidade e sem análise de terceiros. Nossa estatística própria registra páginas vistas, botões clicados, tempo na página, o site ou campanha de onde você veio, aparelho e cidade aproximada (pela rede, sem guardar seu IP), para melhorar o site e dar sequência a cadastros e pagamentos que você começou. Não é compartilhada nem vendida. Você pode desligar quando quiser (veja <a href="/pt/cookies">Cookies</a>).</li></ul>
<h3>Por quê</h3><p>Para prestar o serviço contratado (execução de contrato), evitar abuso e manter a boa entrega de e-mails (legítimo interesse) e cumprir obrigações legais, como registros fiscais.</p>
<h3>Por quanto tempo</h3><p>Eventos de entrega até 90 dias; o corpo dos e-mails da API não fica guardado depois do envio; campanhas, posts e listas ficam até você apagar; descadastros e bloqueios enquanto a conta existir (para nunca mais receberem e-mail); dados da conta até o encerramento, mais o prazo legal.</p>
<h3>Quem processa</h3><p>Só os fornecedores listados em <a href="/pt/subprocessadores">Suboperadores</a>. Não vendemos nem alugamos dados.</p>
<h3>Transferência internacional</h3><p>Os dados podem ser processados nos Estados Unidos e em outros países onde nossos fornecedores atuam, com garantias como cláusulas contratuais padrão (art. 33 da LGPD).</p>
<h3>Seus direitos (LGPD)</h3><p>Confirmação e acesso, correção, portabilidade, eliminação, oposição e informação sobre compartilhamento. Assinantes de uma newsletter devem falar primeiro com ela; ajudamos o criador a responder. Escreva para ${MAIL}; respondemos em até 15 dias.</p>`),
  },
  {
    en: "/aup", pt: "/pt/uso-aceitavel",
    titleEn: "Acceptable Use Policy (Anti-Spam) | NovaMail", titlePt: "Política de Uso Aceitável (Antispam) | NovaMail",
    descEn: "What you can and cannot send or publish with NovaMail: opt-in only, no bought or scraped lists, honest content, one-click unsubscribe.",
    descPt: "O que pode e o que não pode ser enviado ou publicado no NovaMail: só quem aceitou receber, sem listas compradas, conteúdo honesto e descadastro em um clique.",
    h1En: "Acceptable Use Policy", h1Pt: "Política de Uso Aceitável",
    leadEn: `NovaMail is for e-mail people asked for. ${UPDATED_EN}`, leadPt: `O NovaMail é para e-mail que as pessoas pediram. ${UPDATED_PT}`,
    bodyEn: prose(`<h3>Allowed</h3><p>Newsletters, marketing and transactional e-mail to people who clearly opted in and can leave at any time; public posts, podcasts and products you have the rights to.</p>
<h3>Not allowed</h3><ul><li>Bought, rented, scraped, shared or generated lists, and bulk cold e-mail.</li><li>Phishing, malware, scams, fake giveaways, pyramid schemes and misleading claims (including health and income promises).</li><li>Illegal content, hate or harassment, sexual content involving minors, non-consensual intimate content, terrorism.</li><li>Content that infringes copyright or trademarks (see <a href="/copyright">Copyright</a>).</li><li>Forged senders, hidden or broken unsubscribe, and sending from domains you do not control.</li><li>Using Boosts or referrals with fake, incentivized-only or bot sign-ups.</li></ul>
<h3>Required</h3><p>A verified sending domain (SPF, DKIM, DMARC), a working unsubscribe in every marketing e-mail, honouring unsubscribes immediately and keeping complaints below 0.1%. Follow the laws where your subscribers live: CAN-SPAM (US), CASL (Canada), UK GDPR and PECR, the EU GDPR, the Spam Act 2003 (Australia), the Unsolicited Electronic Messages Act 2007 (New Zealand) and the LGPD (Brazil).</p>
<h3>Enforcement</h3><p>We watch bounces, complaints and blocklists. Breaking this policy can lead to immediate pausing, content removal or closing the account.</p>
<h3>Report abuse</h3><p>Send the e-mail you received (with headers if possible) or the page link to ${MAIL}.</p>`),
    bodyPt: prose(`<h3>Pode</h3><p>Newsletters, marketing e e-mails transacionais para pessoas que aceitaram receber e podem sair a qualquer momento; posts, podcasts e produtos públicos sobre os quais você tem direitos.</p>
<h3>Não pode</h3><ul><li>Listas compradas, alugadas, raspadas, compartilhadas ou geradas, e e-mail frio em massa.</li><li>Phishing, vírus, golpes, sorteios falsos, pirâmides e promessas enganosas (inclusive de saúde e de renda).</li><li>Conteúdo ilegal, ódio ou assédio, conteúdo sexual envolvendo menores, conteúdo íntimo sem consentimento, terrorismo.</li><li>Conteúdo que viole direito autoral ou marca (veja <a href="/pt/direitos-autorais">Direitos autorais</a>).</li><li>Remetente falso, descadastro escondido ou quebrado e envio por domínio que não é seu.</li><li>Boosts ou indicações com cadastros falsos, de robôs ou só por recompensa.</li></ul>
<h3>Obrigatório</h3><p>Domínio de envio verificado (SPF, DKIM, DMARC), descadastro funcionando em todo e-mail de marketing, respeitar descadastros na hora e manter reclamações abaixo de 0,1%. Seguir a LGPD e as leis do país dos seus assinantes.</p>
<h3>Consequências</h3><p>Acompanhamos devoluções, reclamações e listas de bloqueio. Descumprir esta política pode levar a pausa imediata, remoção de conteúdo ou encerramento da conta.</p>
<h3>Denunciar abuso</h3><p>Envie o e-mail recebido (com cabeçalhos, se possível) ou o link da página para ${MAIL}.</p>`),
  },
  {
    en: "/cookies", pt: "/pt/cookies",
    titleEn: "Cookie Policy | NovaMail", titlePt: "Política de Cookies | NovaMail",
    descEn: "NovaMail uses essential cookies to keep you signed in and one first-party statistics cookie. No advertising or third-party cookies.",
    descPt: "O NovaMail usa cookies essenciais para manter você conectado e um cookie próprio de estatística. Sem cookies de publicidade ou de terceiros.",
    h1En: "Cookie Policy", h1Pt: "Política de Cookies",
    leadEn: `Sign-in cookies and one first-party statistics cookie. ${UPDATED_EN}`, leadPt: `Cookies para você entrar e um cookie próprio de estatística. ${UPDATED_PT}`,
    bodyEn: prose(`<p>NovaMail does not use advertising cookies or third-party analytics. The sign-in cookies are strictly necessary; the statistics cookie is our own, is never shared and can be turned off with one click below. Browsers that send Do Not Track or Global Privacy Control are not counted.</p>
<div class="tbl-wrap"><table><thead><tr><th>Cookie</th><th>Where</th><th>Why</th><th>How long</th></tr></thead><tbody>
<tr><td><code>nm_session</code></td><td>Dashboard (novaemail.online)</td><td>Keeps you signed in to your account</td><td>30 days</td></tr>
<tr><td><code>nm_reader</code></td><td>Newsletter websites</td><td>Keeps a reader signed in to see paid posts, comment and manage a subscription</td><td>90 days</td></tr>
<tr><td><code>nm_vid</code></td><td>novaemail.online</td><td>First-party statistics: a random id so we count visits, pages and clicks once per browser (no IP stored, no third party)</td><td>1 year</td></tr>
<tr><td><code>nm_ign</code></td><td>novaemail.online</td><td>Remembers that you turned statistics off</td><td>1 year</td></tr>
</tbody></table></div>
<p><a href="/stats-off?back=/cookies">Turn off statistics in this browser</a>.</p>
<p>The sign-in cookies are HttpOnly and Secure and are not readable by scripts. The site may keep small preferences (such as the support chat conversation during a visit) in your browser's session storage, which is cleared when you close the tab. Payments open on Stripe, which sets its own cookies under <a href="https://stripe.com/cookie-settings" rel="noopener">Stripe's policy</a>.</p>`),
    bodyPt: prose(`<p>O NovaMail não usa cookies de publicidade nem análise de terceiros. Os cookies de acesso são estritamente necessários; o cookie de estatística é nosso, nunca é compartilhado e pode ser desligado com um clique abaixo. Navegadores que enviam Do Not Track ou Global Privacy Control não são contados.</p>
<div class="tbl-wrap"><table><thead><tr><th>Cookie</th><th>Onde</th><th>Para quê</th><th>Duração</th></tr></thead><tbody>
<tr><td><code>nm_session</code></td><td>Painel (novaemail.online)</td><td>Mantém você conectado à sua conta</td><td>30 dias</td></tr>
<tr><td><code>nm_reader</code></td><td>Sites das newsletters</td><td>Mantém o leitor conectado para ver posts pagos, comentar e gerenciar a assinatura</td><td>90 dias</td></tr>
<tr><td><code>nm_vid</code></td><td>novaemail.online</td><td>Estatística própria: um código aleatório para contar visitas, páginas e cliques uma vez por navegador (sem guardar IP, sem terceiros)</td><td>1 ano</td></tr>
<tr><td><code>nm_ign</code></td><td>novaemail.online</td><td>Lembra que você desligou a estatística</td><td>1 ano</td></tr>
</tbody></table></div>
<p><a href="/stats-off?back=/pt/cookies">Desligar a estatística neste navegador</a>.</p>
<p>Os cookies de acesso são HttpOnly e Secure e não podem ser lidos por scripts. O site pode guardar pequenas preferências (como a conversa do chat de suporte durante a visita) no armazenamento de sessão do navegador, que é apagado ao fechar a aba. Pagamentos abrem na Stripe, que usa os próprios cookies conforme a <a href="https://stripe.com/cookie-settings" rel="noopener">política da Stripe</a>.</p>`),
  },
  {
    en: "/refund-policy", pt: "/pt/reembolso",
    titleEn: "Refund Policy: 14-Day Money-Back Guarantee | NovaMail", titlePt: "Política de Reembolso: garantia de 14 dias | NovaMail",
    descEn: "NovaMail's 14-day money-back guarantee, how cancellation works and how to request a refund.",
    descPt: "Garantia de 14 dias do NovaMail, como funciona o cancelamento e como pedir reembolso.",
    h1En: "Refund Policy", h1Pt: "Política de Reembolso",
    leadEn: `Try NovaMail with a 14-day money-back guarantee. ${UPDATED_EN}`, leadPt: `Teste o NovaMail com garantia de 14 dias. ${UPDATED_PT}`,
    bodyEn: prose(`<h3>14-day money-back guarantee</h3><p>If it is your first NovaMail subscription, you can ask for a full refund within 14 calendar days of your first payment, as long as the account has sent fewer than 1,000 e-mails and has not broken the <a href="/aup">Acceptable Use Policy</a>.</p>
<h3>How to ask</h3><p>E-mail ${MAIL} from your account e-mail with the subject "Refund". We reply within 1 business day and the refund goes back to the same card through Stripe (banks usually take 5–10 days to show it).</p>
<h3>Cancelling</h3><p>Cancel any time on the Plan page. You keep access until the end of the paid period and are not charged again. Outside the guarantee, partial months or years are not refunded, except where the law requires it.</p>
<h3>Extra e-mail packs</h3><p>Unused packs can be refunded within 14 days of purchase.</p>
<h3>Your readers' payments</h3><p>Paid subscriptions, products, tips and sponsorships sold by a newsletter are refunded by that creator from their own Stripe account; see the <a href="/creator-terms">Creator Terms</a>.</p>`),
    bodyPt: prose(`<h3>Garantia de 14 dias</h3><p>Se for sua primeira assinatura do NovaMail, você pode pedir o reembolso total em até 14 dias corridos do primeiro pagamento, desde que a conta tenha enviado menos de 1.000 e-mails e não tenha descumprido a <a href="/pt/uso-aceitavel">Política de Uso Aceitável</a>. Isso também atende ao direito de arrependimento do Código de Defesa do Consumidor (7 dias).</p>
<h3>Como pedir</h3><p>Escreva para ${MAIL} pelo e-mail da conta com o assunto "Reembolso". Respondemos em até 1 dia útil e o valor volta para o mesmo cartão pela Stripe (o banco costuma levar de 5 a 10 dias para mostrar).</p>
<h3>Cancelamento</h3><p>Cancele quando quiser na página Plano. O acesso continua até o fim do período pago e não há nova cobrança. Fora da garantia, meses ou anos parciais não são devolvidos, salvo quando a lei exigir.</p>
<h3>Pacotes extras de e-mail</h3><p>Pacotes não usados podem ser reembolsados em até 14 dias da compra.</p>
<h3>Pagamentos dos seus leitores</h3><p>Assinaturas pagas, produtos, gorjetas e patrocínios vendidos por uma newsletter são reembolsados pelo próprio criador, na conta Stripe dele; veja os <a href="/pt/termos-criadores">Termos para Criadores</a>.</p>`),
  },
  {
    en: "/creator-terms", pt: "/pt/termos-criadores",
    titleEn: "Creator Terms: Paid Subscriptions, Sponsors & Boosts | NovaMail", titlePt: "Termos para Criadores: assinatura, patrocínio e Boosts | NovaMail",
    descEn: "Rules for earning with NovaMail: payments to your own Stripe, 0% platform fee, refunds, taxes, sponsorships and how Boosts are paid.",
    descPt: "Regras para ganhar dinheiro com o NovaMail: pagamentos na sua Stripe, 0% de taxa, reembolsos, impostos, patrocínios e como os Boosts são pagos.",
    h1En: "Creator Terms", h1Pt: "Termos para Criadores",
    leadEn: `For creators who earn money with NovaMail. ${UPDATED_EN}`, leadPt: `Para criadores que ganham dinheiro com o NovaMail. ${UPDATED_PT}`,
    bodyEn: prose(`<h3>1. You are the seller</h3><p>Paid subscriptions, digital products, tips and sponsorships are sold by you, through your own Stripe account. NovaMail provides the software and is not the merchant of record, a payment facilitator or a party to the sale. You accept <a href="https://stripe.com/legal/ssa" rel="noopener">Stripe's terms</a> directly with Stripe.</p>
<h3>2. Fees</h3><p>NovaMail takes 0% of what you earn. Stripe charges its own processing fees. Your NovaMail plan is billed separately.</p>
<h3>3. Your responsibilities</h3><p>Describe clearly what buyers get, deliver it, answer your buyers, handle refunds and disputes in Stripe, and collect and pay any taxes (sales tax, VAT, GST, ISS/IR). Follow consumer law where your buyers live, including clear cancellation for subscriptions.</p>
<h3>4. Sponsorships</h3><p>Your media kit shows numbers measured by NovaMail; you may not alter them. Ads must be clearly labelled as sponsored and follow the <a href="/aup">Acceptable Use Policy</a> and local advertising rules (such as FTC, ASA, ACCC or CONAR). You approve every ad before it runs and deal with the advertiser directly.</p>
<h3>5. Boosts</h3><p>The newsletter offering a Boost pays a fixed price per new subscriber. A subscriber counts only if confirmed and still subscribed after 7 days; the rest is refunded to the offering newsletter automatically. Boosts are charged and paid through Stripe. Fake, bot or incentivized-only sign-ups are forbidden and lead to reversal and suspension.</p>
<h3>6. Your readers' data</h3><p>Buyers and subscribers are your customers; you are the controller of their data under the <a href="/privacy">Privacy Policy</a> and <a href="/dpa">DPA</a>.</p>
<h3>7. Removal</h3><p>We may disable monetization on accounts that break these terms or receive high dispute or complaint rates, after telling you why when possible.</p>`),
    bodyPt: prose(`<h3>1. Você é o vendedor</h3><p>Assinaturas pagas, produtos digitais, gorjetas e patrocínios são vendidos por você, pela sua própria conta Stripe. O NovaMail fornece o software e não é o vendedor, intermediador de pagamento nem parte da venda. Você aceita os <a href="https://stripe.com/br/legal/ssa" rel="noopener">termos da Stripe</a> diretamente com a Stripe.</p>
<h3>2. Taxas</h3><p>O NovaMail fica com 0% do que você ganha. A Stripe cobra a própria taxa de processamento. O seu plano do NovaMail é cobrado à parte.</p>
<h3>3. Suas responsabilidades</h3><p>Descrever com clareza o que o comprador recebe, entregar, atender os compradores, cuidar de reembolsos e contestações na Stripe e recolher os impostos devidos (ISS, IR, emissão de nota quando exigida). Seguir o Código de Defesa do Consumidor, inclusive cancelamento fácil de assinaturas.</p>
<h3>4. Patrocínios</h3><p>O mídia kit mostra números medidos pelo NovaMail; você não pode alterá-los. Anúncios devem aparecer como patrocinados e seguir a <a href="/pt/uso-aceitavel">Política de Uso Aceitável</a> e as regras do CONAR. Você aprova cada anúncio antes de ir ao ar e trata direto com o anunciante.</p>
<h3>5. Boosts</h3><p>A newsletter que oferece o Boost paga um preço fixo por assinante novo. Só conta o assinante confirmado e que continua inscrito depois de 7 dias; o resto volta automaticamente para quem ofereceu. Os Boosts são cobrados e pagos pela Stripe. Cadastros falsos, de robôs ou só por recompensa são proibidos e geram estorno e suspensão.</p>
<h3>6. Dados dos seus leitores</h3><p>Compradores e assinantes são seus clientes; você é o controlador dos dados deles, conforme a <a href="/pt/privacidade">Política de Privacidade</a> e o <a href="/pt/dpa">DPA</a>.</p>
<h3>7. Remoção</h3><p>Podemos desligar a monetização de contas que descumpram estes termos ou tenham muitas contestações ou reclamações, explicando o motivo sempre que possível.</p>`),
  },
  {
    en: "/dpa", pt: "/pt/dpa",
    titleEn: "Data Processing Agreement (DPA) | NovaMail", titlePt: "Acordo de Tratamento de Dados (DPA) | NovaMail",
    descEn: "NovaMail's Data Processing Agreement for GDPR, UK GDPR and LGPD: roles, instructions, security, sub-processors, breaches and deletion.",
    descPt: "Acordo de Tratamento de Dados do NovaMail para LGPD e GDPR: papéis, instruções, segurança, suboperadores, incidentes e exclusão.",
    h1En: "Data Processing Agreement", h1Pt: "Acordo de Tratamento de Dados (DPA)",
    leadEn: `Applies automatically to every account. ${UPDATED_EN}`, leadPt: `Vale automaticamente para toda conta. ${UPDATED_PT}`,
    bodyEn: prose(`<h3>1. Roles</h3><p>You (the customer) are the controller of personal data in your lists, subscribers, readers and messages. NovaMail is the processor and processes it only to provide the service and on your documented instructions (your settings, sends and API calls).</p>
<h3>2. Confidentiality</h3><p>People with access to customer data are bound by confidentiality and access only what is needed.</p>
<h3>3. Security</h3><p>Measures are described on <a href="/security">Security</a>, including encryption in transit, hashed API keys, access control and backups.</p>
<h3>4. Sub-processors</h3><p>You authorize the sub-processors on <a href="/subprocessors">Sub-processors</a>. We give at least 30 days' notice of new ones by updating that page and e-mailing account owners; you may object and close the account with a pro-rata refund.</p>
<h3>5. Help with rights and incidents</h3><p>We help you answer data subject requests (export, delete, suppress) through the product and support. We notify you without undue delay, and within 72 hours of becoming aware, of a personal data breach affecting your data.</p>
<h3>6. Transfers</h3><p>Where data leaves the EU, UK or Brazil, the Standard Contractual Clauses (and the UK Addendum) or the clauses approved by Brazil's ANPD apply and are incorporated by reference.</p>
<h3>7. Deletion</h3><p>When you close the account we delete customer data within 30 days, except suppressions needed to honour unsubscribes and data we must keep by law.</p>
<h3>8. Audits</h3><p>We answer reasonable written security questionnaires once a year. Questions: ${MAIL}.</p>`),
    bodyPt: prose(`<h3>1. Papéis</h3><p>Você (cliente) é o controlador dos dados pessoais das suas listas, assinantes, leitores e mensagens. O NovaMail é o operador e trata esses dados só para prestar o serviço e conforme suas instruções documentadas (configurações, envios e chamadas de API).</p>
<h3>2. Sigilo</h3><p>Quem tem acesso aos dados de clientes tem dever de sigilo e acessa só o necessário.</p>
<h3>3. Segurança</h3><p>As medidas estão em <a href="/pt/seguranca">Segurança</a>, incluindo criptografia em trânsito, chaves de API com hash, controle de acesso e cópias de segurança.</p>
<h3>4. Suboperadores</h3><p>Você autoriza os suboperadores listados em <a href="/pt/subprocessadores">Suboperadores</a>. Avisamos com pelo menos 30 dias de antecedência sobre novos, atualizando a página e mandando e-mail aos donos das contas; você pode se opor e encerrar a conta com reembolso proporcional.</p>
<h3>5. Direitos dos titulares e incidentes</h3><p>Ajudamos você a atender pedidos dos titulares (exportar, apagar, bloquear) pelo produto e pelo suporte. Avisamos sem demora, em até 72 horas depois de saber, sobre incidente de segurança que afete seus dados (art. 48 da LGPD).</p>
<h3>6. Transferências</h3><p>Quando os dados saem do Brasil, valem as cláusulas-padrão aprovadas pela ANPD (e, para dados da UE/Reino Unido, as Cláusulas Contratuais Padrão), incorporadas por referência.</p>
<h3>7. Exclusão</h3><p>Ao encerrar a conta apagamos os dados em até 30 dias, exceto os bloqueios necessários para respeitar descadastros e o que a lei manda guardar.</p>
<h3>8. Auditorias</h3><p>Respondemos uma vez por ano questionários de segurança razoáveis por escrito. Dúvidas: ${MAIL}.</p>`),
  },
  {
    en: "/subprocessors", pt: "/pt/subprocessadores",
    titleEn: "Sub-processors | NovaMail", titlePt: "Suboperadores | NovaMail",
    descEn: "The companies that process data for NovaMail: Cloudflare, Amazon Web Services (SES), Stripe and Resend.",
    descPt: "As empresas que tratam dados para o NovaMail: Cloudflare, Amazon Web Services (SES), Stripe e Resend.",
    h1En: "Sub-processors", h1Pt: "Suboperadores",
    leadEn: `Who helps us run NovaMail. ${UPDATED_EN}`, leadPt: `Quem nos ajuda a rodar o NovaMail. ${UPDATED_PT}`,
    bodyEn: prose(`<div class="tbl-wrap"><table><thead><tr><th>Company</th><th>What for</th><th>Where</th></tr></thead><tbody>
<tr><td>Cloudflare, Inc.</td><td>Hosting of the app, websites and API; database and file storage; the AI model behind the AI writer and support chat</td><td>Global network; United States</td></tr>
<tr><td>Amazon Web Services, Inc.</td><td>E-mail delivery (Amazon SES)</td><td>United States (us-east-2)</td></tr>
<tr><td>Stripe, Inc.</td><td>Billing for NovaMail plans and Boosts (creators' sales run on their own Stripe accounts)</td><td>United States, global</td></tr>
<tr><td>Resend, Inc.</td><td>System e-mails such as sign-in links and invitations</td><td>United States</td></tr>
</tbody></table></div><p>Changes are announced here and by e-mail at least 30 days in advance (see the <a href="/dpa">DPA</a>).</p>`),
    bodyPt: prose(`<div class="tbl-wrap"><table><thead><tr><th>Empresa</th><th>Para quê</th><th>Onde</th></tr></thead><tbody>
<tr><td>Cloudflare, Inc.</td><td>Hospedagem do app, dos sites e da API; banco de dados e arquivos; o modelo de IA do redator e do chat de suporte</td><td>Rede global; Estados Unidos</td></tr>
<tr><td>Amazon Web Services, Inc.</td><td>Entrega dos e-mails (Amazon SES)</td><td>Estados Unidos (us-east-2)</td></tr>
<tr><td>Stripe, Inc.</td><td>Cobrança dos planos do NovaMail e dos Boosts (as vendas dos criadores ficam nas contas Stripe deles)</td><td>Estados Unidos, global</td></tr>
<tr><td>Resend, Inc.</td><td>E-mails do sistema, como link de acesso e convites</td><td>Estados Unidos</td></tr>
</tbody></table></div><p>Mudanças são anunciadas aqui e por e-mail com pelo menos 30 dias de antecedência (veja o <a href="/pt/dpa">DPA</a>).</p>`),
  },
  {
    en: "/security", pt: "/pt/seguranca",
    titleEn: "Security at NovaMail", titlePt: "Segurança no NovaMail",
    descEn: "How NovaMail protects your account, subscribers and sending reputation: encryption, hashed keys, access control, backups and abuse prevention.",
    descPt: "Como o NovaMail protege sua conta, seus assinantes e sua reputação de envio: criptografia, chaves com hash, controle de acesso, backups e combate a abuso.",
    h1En: "Security", h1Pt: "Segurança",
    leadEn: "How we protect your account, your subscribers and your sending reputation.", leadPt: "Como protegemos sua conta, seus assinantes e sua reputação de envio.",
    bodyEn: prose(`<ul><li><b>Encryption:</b> every page, API call and webhook uses HTTPS (TLS). E-mails are sent over TLS whenever the receiving server supports it.</li><li><b>Sign-in:</b> passwordless sign-in links; sessions are HttpOnly, Secure cookies.</li><li><b>Keys:</b> API keys are stored only as hashes and can be limited to sending. Webhooks are signed.</li><li><b>Isolation:</b> every account's data is separated; team members get roles.</li><li><b>Pages:</b> strict Content Security Policy, no third-party scripts on the marketing site.</li><li><b>Payments:</b> card data never touches NovaMail; it goes to Stripe (PCI DSS Level 1).</li><li><b>Deliverability protection:</b> automatic pausing above bounce or complaint limits, suppression lists and one-click unsubscribe headers protect every sender.</li><li><b>Backups:</b> data is replicated by Cloudflare's storage.</li></ul>
<h3>Report a vulnerability</h3><p>Write to ${MAIL} with the details. Please give us time to fix before sharing publicly; we reply within 2 business days.</p>`),
    bodyPt: prose(`<ul><li><b>Criptografia:</b> toda página, chamada de API e webhook usa HTTPS (TLS). Os e-mails saem com TLS sempre que o servidor de destino aceita.</li><li><b>Acesso:</b> login por link, sem senha; sessões em cookies HttpOnly e Secure.</li><li><b>Chaves:</b> chaves de API guardadas só como hash e que podem ser limitadas a envio. Webhooks assinados.</li><li><b>Isolamento:</b> os dados de cada conta ficam separados; a equipe tem papéis.</li><li><b>Páginas:</b> Content Security Policy rígida, sem scripts de terceiros no site.</li><li><b>Pagamentos:</b> dados de cartão nunca passam pelo NovaMail; vão para a Stripe (PCI DSS nível 1).</li><li><b>Proteção da entrega:</b> pausa automática acima dos limites de devolução ou reclamação, listas de bloqueio e descadastro em um clique protegem todos os remetentes.</li><li><b>Cópias de segurança:</b> os dados são replicados pelo armazenamento da Cloudflare.</li></ul>
<h3>Relatar uma falha</h3><p>Escreva para ${MAIL} com os detalhes. Dê um tempo para corrigirmos antes de divulgar; respondemos em até 2 dias úteis.</p>`),
  },
  {
    en: "/copyright", pt: "/pt/direitos-autorais",
    titleEn: "Copyright & DMCA Policy | NovaMail", titlePt: "Direitos Autorais | NovaMail",
    descEn: "How to report content on a NovaMail newsletter, website or podcast that infringes your copyright, and how creators can respond.",
    descPt: "Como denunciar conteúdo de uma newsletter, site ou podcast no NovaMail que viole seus direitos autorais, e como o criador pode responder.",
    h1En: "Copyright & DMCA Policy", h1Pt: "Direitos Autorais",
    leadEn: `How to report content that uses your work without permission. ${UPDATED_EN}`, leadPt: `Como denunciar conteúdo que usa sua obra sem permissão. ${UPDATED_PT}`,
    bodyEn: prose(`<h3>Send a notice</h3><p>E-mail ${MAIL} with the subject "Copyright notice" and include: your name and contact details; the work you own; the exact link to the content; a statement that you believe in good faith the use is not authorized; a statement, under penalty of perjury, that the information is accurate and you are the owner or authorized to act; and your physical or electronic signature.</p>
<h3>What we do</h3><p>We remove or disable the content quickly and tell the creator. Repeat infringers lose their account.</p>
<h3>Counter-notice</h3><p>If your content was removed by mistake, reply with the link, a statement under penalty of perjury that it was removed by mistake or misidentification, your contact details and consent to the jurisdiction of your address. We may restore it after 10 business days unless the claimant tells us they went to court.</p>`),
    bodyPt: prose(`<h3>Enviar uma denúncia</h3><p>Escreva para ${MAIL} com o assunto "Direitos autorais" e informe: seu nome e contato; a obra que é sua; o link exato do conteúdo; uma declaração de boa-fé de que o uso não foi autorizado; uma declaração de que as informações são verdadeiras e de que você é o titular ou está autorizado a agir; e sua assinatura (pode ser eletrônica).</p>
<h3>O que fazemos</h3><p>Removemos ou bloqueamos o conteúdo rapidamente e avisamos o criador. Quem infringir repetidamente perde a conta. Seguimos a Lei 9.610/98 e o Marco Civil da Internet.</p>
<h3>Contestação</h3><p>Se seu conteúdo foi removido por engano, responda com o link, a explicação do engano e seus contatos. Podemos restaurar depois de 10 dias úteis, salvo se quem denunciou informar que levou o caso à Justiça.</p>`),
  },
];

const hub = (pt: boolean) =>
  `<section><div class="grid">${DOCS.map((d) => `<a class="card" href="${pt ? d.pt : d.en}" style="text-decoration:none;color:inherit"><h3>${pt ? d.h1Pt : d.h1En}</h3><p>${pt ? d.descPt : d.descEn}</p></a>`).join("")}</div></section>
<section class="prose"><h3>${pt ? "Contato" : "Contact"}</h3><p>${pt ? `Dúvidas jurídicas, de privacidade ou de segurança: ${MAIL}. Para ajuda com o produto, use o chat ou a página de <a href="/pt/suporte">suporte</a>.` : `Legal, privacy and security questions: ${MAIL}. For product help, use the chat or the <a href="/support">support page</a>.`}</p></section>`;

export const LEGAL_PAGES: Page[] = [
  {
    path: "/legal",
    title: "Legal Center: Terms, Privacy, DPA & Security | NovaMail",
    description: "All NovaMail legal and trust documents in one place: Terms, Privacy, Acceptable Use, Cookies, Refunds, Creator Terms, DPA, Sub-processors, Security and Copyright.",
    h1: "Legal center",
    lead: "Every policy that applies to NovaMail, written in plain language.",
    alternates: { en: "/legal", "pt-BR": "/pt/legal" },
    priority: 0.4,
    body: hub(false),
  },
  {
    path: "/pt/legal",
    lang: "pt-BR",
    title: "Central jurídica: Termos, Privacidade, DPA e Segurança | NovaMail",
    description: "Todos os documentos jurídicos e de confiança do NovaMail: Termos, Privacidade, Uso Aceitável, Cookies, Reembolso, Termos para Criadores, DPA, Suboperadores, Segurança e Direitos autorais.",
    h1: "Central jurídica",
    lead: "Todas as políticas do NovaMail, em linguagem simples.",
    alternates: { en: "/legal", "pt-BR": "/pt/legal" },
    priority: 0.4,
    body: hub(true),
  },
  ...DOCS.flatMap((d): Page[] => [
    { path: d.en, title: d.titleEn, description: d.descEn, h1: d.h1En, lead: d.leadEn, body: d.bodyEn, priority: 0.3, alternates: { en: d.en, "pt-BR": d.pt } },
    { path: d.pt, lang: "pt-BR", title: d.titlePt, description: d.descPt, h1: d.h1Pt, lead: d.leadPt, body: d.bodyPt, priority: 0.3, alternates: { en: d.en, "pt-BR": d.pt } },
  ]),
];
