import { PLAN_CSS, planTable } from "./showcase";
// Páginas de SEO + GEO de cauda longa para o Brasil (pt-BR):
// Hubs (/pt/precos, /pt/solucoes, /pt/modelos, /pt/comparar, /pt/guias),
// Alternativas (RD Station, ActiveCampaign, Mailchimp, Klaviyo, LeadLovers, Brevo),
// Verticais (E-commerce, Infoprodutores Hotmart/Kiwify, Agências, SaaS, Negócios Locais),
// Modelos, Guias técnicos (SPF/DKIM/DMARC Registro.br, Spam, LGPD) e Teste Grátis Anti-Spam.
import { EXPLAIN_CSS } from "./explainers";
import { esc, type Page } from "./layout";
import { pricingCards, savingsCalculator } from "./pricing";

const cards = (items: [string, string][]) =>
  `<div class="grid">${items.map(([h, p]) => `<div class="card"><h3>${h}</h3><p>${p}</p></div>`).join("")}</div>`;

const linkCards = (items: [string, string, string][]) =>
  `<div class="grid">${items.map(([href, h, p]) => `<a class="card" href="${href}" style="text-decoration:none"><h3>${esc(h)}</h3><p>${esc(p)}</p></a>`).join("")}</div>`;

const SPAM_PT_CSS = `
.sp-wrap{display:grid;gap:20px;margin:18px 0}@media(min-width:880px){.sp-wrap{grid-template-columns:1.1fr .9fr}}
.sp-form{display:grid;gap:12px;background:var(--card);border:1px solid var(--line);border-radius:18px;padding:22px}
.sp-form label{display:block;font-size:13px;font-weight:650;color:var(--fg)}
.sp-form input,.sp-form textarea{width:100%;margin-top:5px;font:inherit;font-size:14px;padding:10px 12px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--fg)}
.sp-form textarea{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12.5px}
.sp-out{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:22px;display:flex;flex-direction:column;justify-content:space-between}
.sp-score{font-size:56px;font-weight:750;letter-spacing:-.04em;line-height:1}
.sp-list{list-style:none;padding:0;margin:14px 0;display:grid;gap:8px;font-size:13.5px}
.sp-list li{padding:9px 12px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--fg)}
`;

const SPAM_PT_SCRIPT = `(()=>{
  const f=document.getElementById("sp-f");if(!f)return;
  const sc=document.getElementById("sp-sc"),st=document.getElementById("sp-st"),ls=document.getElementById("sp-ls"),bt=document.getElementById("sp-bt");
  f.addEventListener("submit",async e=>{
    e.preventDefault();bt.disabled=true;bt.textContent="Analisando…";
    try{
      const fd=new FormData(f);
      const r=await fetch("/api/public/tools/preflight",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({from:fd.get("from")||"",subject:fd.get("subject")||"",html:fd.get("html")||""})});
      const j=await r.json();
      if(!r.ok)throw new Error(j.message||"Falha na análise");
      sc.textContent=j.score+"/100";
      const hasErr=(j.findings||[]).some(x=>x.severity==="error");
      st.textContent=(!hasErr&&j.score>=80?"Pronto para a caixa principal":"Ajustes recomendados antes de enviar")+" · "+(j.stats?.html_kb??0)+" KB (Gmail corta acima de 102 KB) · "+(j.stats?.links??0)+" links · "+(j.stats?.images??0)+" imagens";
      ls.innerHTML="";
      if(!(j.findings||[]).length){const li=document.createElement("li");li.textContent="✓ Nenhum problema de spam ou formatação encontrado.";ls.appendChild(li);}
      else{for(const x of j.findings){const li=document.createElement("li");li.textContent=(x.severity==="error"?"✕ ":x.severity==="warning"?"! ":"i ")+x.message+" — "+x.fix;ls.appendChild(li);}}
    }catch(err){st.textContent=err.message||"Não foi possível testar";}
    finally{bt.disabled=false;bt.textContent="Testar Nota 0–100 Agora →";}
  });
})();`;

function comparePt(o: {
  slug: string;
  name: string;
  enPath?: string;
  title: string;
  description: string;
  h1: string;
  lead: string;
  tldr: string;
  why: [string, string][];
  faq: [string, string][];
}): Page {
  return {
    path: `/pt/${o.slug}`,
    lang: "pt-BR",
    type: "compare",
    priority: 0.85,
    alternates: o.enPath ? { en: o.enPath, "pt-BR": `/pt/${o.slug}` } : undefined,
    title: o.title,
    description: o.description,
    h1: o.h1,
    lead: o.lead,
    tldr: o.tldr,
    extraCss: EXPLAIN_CSS,
    body: `<section>${savingsCalculator("pt-BR")}</section>
<section><h2>Por que empresas trocam o ${esc(o.name)} pelo NovaMail</h2>${cards(o.why)}</section>
<section><h2>O que já vem incluso em todos os planos (a partir de US$12/mês)</h2>
<div class="tbl-wrap"><table><thead><tr><th>Recurso</th><th>NovaMail (Starter, Pro e Scale)</th><th>${esc(o.name)}</th></tr></thead><tbody>
<tr><th>Modelo de cobrança</th><td><strong>Por e-mails enviados — contatos ilimitados</strong></td><td>Cobra por tamanho da base ou trava recursos em planos altos</td></tr>
<tr><th>Conexão de domínio para leigos</th><td>✓ 1 clique (Cloudflare, GoDaddy, Hostinger, DigitalOcean, Porkbun) + link WhatsApp p/ técnico</td><td>Configuração manual de DNS</td></tr>
<tr><th>Funis visuais + Reentrada + Metas</th><td>✓ Sim/Não, Split 50/50, horário comercial e saída imediata ao comprar</td><td>Limitado nos planos iniciais</td></tr>
<tr><th>CRM + Pipeline Kanban + Pixel de Site</th><td>✓ Incluso em todos os planos</td><td>Cobrado à parte ou restrito ao plano Pro</td></tr>
<tr><th>Hotmart, Kiwify, Asaas, Stripe e Shopify</th><td>✓ Webhooks nativos com recuperação de Pix, boleto e carrinho</td><td>Exige integrações externas ou planos avançados</td></tr>
<tr><th>API Transacional (padrão Resend)</th><td>✓ Inclusa no mesmo plano e domínio</td><td>Serviço separado</td></tr>
<tr><th>Fidelidade obrigatória</th><td>✓ Nenhuma — cancele quando quiser + 14 dias de garantia</td><td>Frequentemente exige contrato anual</td></tr>
</tbody></table></div></section>
<section>${pricingCards("pt-BR")}</section>`,
    faq: o.faq,
  };
}

export const LONGTAIL_PT: Page[] = [
  // ======================== HUBS & PREÇOS ========================
  {
    path: "/pt/precos",
    lang: "pt-BR",
    priority: 0.9,
    alternates: { en: "/pricing", "pt-BR": "/pt/precos" },
    title: "Preços NovaMail — A partir de US$12/mês | Sem Cobrar Contatos",
    description: "Planos do NovaMail: Starter US$12/mês (10.000 e-mails), Pro US$25/mês (30.000), Scale US$79/mês (100.000). Contatos ilimitados, CRM, funis e IA inclusos.",
    h1: "Preços simples: pague pelos e-mails enviados, nunca pelos contatos",
    lead: "Você paga um valor fixo por mês pelos e-mails que envia. Um e-mail = uma mensagem entregue para uma pessoa. Contatos ilimitados e todos os recursos em todos os planos. Starter e Pro mostram uma linha pequena “Powered by NovaMail”; o Scale tira. Sem fidelidade e com 14 dias de garantia.",
    extraCss: PLAN_CSS,
    body: `<section>${savingsCalculator("pt-BR")}${pricingCards("pt-BR")}</section>${planTable("pt")}`,
    faq: [
      ["Preciso de fidelidade anual?", "Não. Você pode assinar no plano mensal e cancelar a qualquer momento direto pelo painel, ou escolher o plano anual (pague 10 meses, use 12)."],
      ["Posso testar antes de pagar?", "Sim. Ao criar sua conta, você pode conectar seu domínio em 1 clique, importar contatos e enviar até 5 prévias reais [TEST] por dia para o seu próprio e-mail. Na primeira assinatura, você ainda tem 14 dias de garantia total."],
    ],
  },
  {
    path: "/pt/solucoes",
    lang: "pt-BR",
    priority: 0.85,
    alternates: { en: "/solutions", "pt-BR": "/pt/solucoes" },
    title: "Soluções de E-mail Marketing e CRM por Segmento | NovaMail",
    description: "E-mail marketing, funis visuais, CRM e recuperação de Pix/carrinho para E-commerce, Infoprodutores (Hotmart/Kiwify), Agências, SaaS e Negócios Locais.",
    h1: "E-mail marketing e automação prontos para o seu modelo de negócio",
    lead: "Conecte seu domínio em 1 clique (sem mexer no seu e-mail atual) e ative receitas prontas de vendas, recuperação de Pix/carrinho e relacionamento.",
    body: `<section>${linkCards([
      ["/pt/para/ecommerce", "Para E-commerce e Lojas Virtuais", "Shopify, WooCommerce e Stripe: recupere carrinhos abandonados, puxe produtos reais para o e-mail e meça a receita atribuída."],
      ["/pt/para/infoprodutores", "Para Infoprodutores (Hotmart & Kiwify)", "Recupere Pix e boletos pendentes na hora, encerre a cobrança quando o pagamento aprovar e entregue iscas digitais."],
      ["/pt/para/agencias", "Para Agências e Gestores de Tráfego", "Até 100 domínios de clientes no plano Scale, link mágico de DNS para mandar no WhatsApp do cliente e relatórios limpos."],
      ["/pt/para/saas-devs", "Para SaaS e Desenvolvedores", "API transacional compatível com Resend + funis de onboarding, pixel de site e servidor MCP para Claude Code e Codex."],
      ["/pt/para/negocios-locais", "Para Clínicas, Imobiliárias e Serviços", "Cobranças Asaas, campos personalizados no CRM, funil Kanban de orçamentos e acompanhamento em horário comercial."],
    ])}</section><section>${pricingCards("pt-BR")}</section>`,
  },
  {
    path: "/pt/modelos",
    lang: "pt-BR",
    priority: 0.8,
    alternates: { en: "/email-templates", "pt-BR": "/pt/modelos" },
    title: "30 Modelos Prontos de E-mail Marketing | NovaMail",
    description: "30 modelos responsivos prontos para enviar: carrinho abandonado, recuperação de Pix, boas-vindas, promoções sazonais, newsletter e recibos.",
    h1: "30 modelos de e-mail marketing prontos para converter no celular e modo escuro",
    lead: "Escolha um modelo pronto, ajuste com o mouse ou peça para a IA escrever o texto completo para a sua marca — com blocos condicionais para clientes VIP.",
    body: `<section>${linkCards([
      ["/pt/modelos/carrinho-abandonado", "Modelo de Carrinho Abandonado e Pix Pendente", "Sequência de 3 passos (1h, 24h e 48h) com saída automática assim que o pedido é pago."],
      ["/pt/modelos/boas-vindas", "Sequência de Boas-Vindas e Entrega de Isca Digital", "Entregue seu PDF ou cupom na confirmação e conduza o novo inscrito até a primeira compra."],
      ["/pt/modelos/reativacao-clientes", "Modelo de Reativação de Clientes Inativos", "Recupere compradores antigos sem pagar mensalidade extra por guardar a base histórica no CRM."],
    ])}</section>`,
  },
  {
    path: "/pt/comparar",
    lang: "pt-BR",
    priority: 0.85,
    alternates: { en: "/compare", "pt-BR": "/pt/comparar" },
    title: "Comparar NovaMail vs RD Station, ActiveCampaign e Mais",
    description: "Compare recursos e preços do NovaMail contra RD Station, ActiveCampaign, Mailchimp, Klaviyo, LeadLovers e Brevo.",
    h1: "Compare o NovaMail com as ferramentas tradicionais de e-mail e CRM",
    lead: "Veja quanto você economiza ao sair da cobrança por contato e da fidelidade anual obrigatória — mantendo funis visuais completos, CRM e integrações brasileiras.",
    body: `<section>${savingsCalculator("pt-BR")}</section>
<section>${linkCards([
      ["/pt/alternativa-rd-station", "NovaMail vs RD Station Marketing", "Sem fidelidade de 12 meses, sem saltos por faixa de leads e com CRM Kanban + API transacional inclusos."],
      ["/pt/alternativa-activecampaign", "NovaMail vs ActiveCampaign", "Funis Sim/Não, metas de saída, reentrada, CRM e migração em 1 clique pagando uma fração em dólar."],
      ["/pt/alternativa-mailchimp", "NovaMail vs Mailchimp", "Contatos ilimitados, suporte nativo a Pix/Hotmart/Kiwify e todos os recursos desde US$12/mês."],
      ["/pt/alternativa-klaviyo", "NovaMail vs Klaviyo", "Recuperação de carrinho Shopify/WooCommerce e segmentos dinâmicos sem pagar caro por perfis armazenados."],
      ["/pt/alternativa-leadlovers", "NovaMail vs LeadLovers", "Editor rápido, alta entregabilidade Amazon SES, webhooks Hotmart/Kiwify/Asaas e IA criadora de funis."],
      ["/pt/alternativa-brevo", "NovaMail vs Brevo", "CRM completo e WhatsApp/SMS direto na sua conta Meta/Twilio sem margem por mensagem."],
    ])}</section>`,
  },
  {
    path: "/pt/guias",
    lang: "pt-BR",
    priority: 0.75,
    alternates: { en: "/guides", "pt-BR": "/pt/guias" },
    title: "Guias de Entregabilidade, DNS e LGPD | NovaMail",
    description: "Guias práticos em português: como conectar domínio Registro.br/Hostinger/Cloudflare em 1 clique, sair do spam no Gmail e cumprir a LGPD.",
    h1: "Guias práticos para colocar seus e-mails na caixa principal",
    lead: "Passo a passo direto ao ponto — mesmo para quem nunca mexeu em DNS.",
    body: `<section>${linkCards([
      ["/pt/guias/como-conectar-dominio-spf-dkim-dmarc", "Como conectar seu domínio em 1 clique (Registro.br, Hostinger, Cloudflare)", "Configure SPF, DKIM 2048 bits e DMARC sem tocar nos seus e-mails profissionais atuais."],
      ["/pt/guias/por-que-email-cai-no-spam", "Por que seus e-mails caem no Spam no Gmail e Outlook", "Os 9 fatores técnicos e de conteúdo que definem a entrega em 2026 — e como corrigir na hora."],
      ["/pt/guias/lgpd-email-marketing", "LGPD no E-mail Marketing: Guia Prático para Empresas", "Dupla confirmação, prova de consentimento, descadastro em 1 clique e exclusão de dados."],
    ])}</section>`,
  },

  // ======================== TESTE GRÁTIS ANTI-SPAM ========================
  {
    path: "/pt/ferramentas/teste-spam-email",
    lang: "pt-BR",
    priority: 0.9,
    alternates: { en: "/tools/email-spam-checker", "pt-BR": "/pt/ferramentas/teste-spam-email" },
    title: "Teste Grátis Anti-Spam de E-mail (Nota 0–100) | NovaMail",
    description: "Analise seu assunto, remetente e HTML antes de disparar: descubra sua nota de 0 a 100, risco de corte no Gmail (102 KB), links e palavras de spam.",
    h1: "Teste Grátis Anti-Spam e Entregabilidade de E-mail (0 a 100)",
    lead: "Cole seu assunto e conteúdo abaixo para rodar o mesmo verificador pré-envio embutido no NovaMail — conferindo palavras-gatilho, remetente gratuito, limite de 102 KB do Gmail, encurtadores e link de descadastro.",
    extraCss: SPAM_PT_CSS,
    inlineScript: SPAM_PT_SCRIPT,
    tldr: "O verificador gratuito Anti-Spam do NovaMail avalia qualquer e-mail de 0 a 100 em 9 critérios exigidos por Gmail, Outlook e Yahoo: domínio próprio no remetente, caixa alta excessiva, termos de spam, peso em bytes frente ao corte de 102 KB do Gmail, proporção texto/imagem, encurtadores públicos, links HTTPS, texto alternativo e link de descadastro.",
    body: `<section><div class="sp-wrap">
<form id="sp-f" class="sp-form">
  <div><label>Remetente<input name="from" value="Sua Marca <contato@mail.suamarca.com.br>" placeholder="contato@mail.suamarca.com.br"></label></div>
  <div><label>Assunto do e-mail<input name="subject" value="Seu acesso antecipado à nova coleção + frete especial" required></label></div>
  <div><label>HTML ou texto do e-mail<textarea name="html" rows="8" required><p>Olá {{first_name}},</p>
<p>Liberamos seu acesso antecipado às novidades da semana com envio em até 24 horas para todo o Brasil.</p>
<p><a href="https://suamarca.com.br/novidades">Conferir novidades</a></p>
<p style="font-size:12px;color:#71717a"><a href="{{unsubscribe_url}}">Cancelar inscrição</a> · Av. Paulista, São Paulo - SP</p></textarea></label></div>
  <button id="sp-bt" type="submit" class="btn" style="cursor:pointer;width:fit-content">Testar Nota 0–100 Agora →</button>
</form>
<div class="sp-out" aria-live="polite">
  <div>
    <small style="text-transform:uppercase;letter-spacing:.07em;font-weight:700;color:var(--mut);font-size:12px">Nota de Entregabilidade</small>
    <div id="sp-sc" class="sp-score">100/100</div>
    <p id="sp-st" style="margin:6px 0 0;font-size:14px;color:var(--mut)">Clique no botão para analisar seu e-mail em tempo real.</p>
    <ul id="sp-ls" class="sp-list"><li>✓ Verifica remetente, assunto, limite de 102 KB do Gmail, links HTTP/encurtados, alt em imagens e descadastro.</li></ul>
  </div>
  <div style="border-top:1px solid var(--line);padding-top:14px;margin-top:12px">
    <p style="margin:0 0 10px;font-size:13.5px">Quer SPF + DKIM 2048 bits + DMARC configurados em 1 clique em todos os seus envios?</p>
    <a class="btn sm" href="/login">Conectar meu domínio agora →</a>
  </div>
</div>
</div></section>`,
  },

  // ======================== ALTERNATIVAS (PT-BR) ========================
  comparePt({
    slug: "alternativa-rd-station",
    name: "RD Station",
    title: "Alternativa ao RD Station Sem Fidelidade | NovaMail",
    description: "Procurando alternativa ao RD Station Marketing? Tenha funis visuais, CRM Kanban, scoring, Hotmart/Kiwify/Asaas e contatos ilimitados desde US$12/mês.",
    h1: "A alternativa ao RD Station sem fidelidade anual e sem cobrar por lead",
    lead: "O RD Station trava automações avançadas e scoring no plano Pro, cobra mais caro a cada faixa de contatos e exige contrato de 12 meses. No NovaMail você tem todos os recursos liberados desde US$12/mês e cancela quando quiser.",
    tldr: "O NovaMail substitui o RD Station Marketing + CRM básico em uma única plataforma sem fidelidade anual: contatos ilimitados, funis visuais com condição Sim/Não e metas de saída, pontuação de leads 0–100, formulários e pop-ups LGPD, webhooks nativos para Hotmart, Kiwify, Asaas e Shopify, e planos a partir de US$12/mês.",
    why: [
      ["Zero multa ou fidelidade de 12 meses", "Assine mensalmente ou economize no anual (pague 10 meses, use 12), podendo cancelar a qualquer instante pelo painel."],
      ["Automações e Lead Scoring já no plano inicial", "Nada de pagar plano Pro caro apenas para liberar ramificações Sim/Não, testes A/B ou pontuação automática de leads."],
      ["Contatos ilimitados no CRM", "Guarde 30.000 ou 100.000 leads históricos sem mudar de faixa; pague estritamente pelos e-mails disparados."],
      ["Hotmart, Kiwify, Asaas e Shopify nativos", "Recupere Pix e boletos gerados e saia do funil automaticamente no segundo em que o pagamento compensa."],
    ],
    faq: [
      ["Como migrar meus leads do RD Station para o NovaMail?", "Exporte sua base de leads com consentimento em CSV no RD Station e suba em Contatos → Importar CSV. E-mail, nome, telefone, empresa, tags e campos personalizados são mapeados na hora."],
      ["O NovaMail tem pop-ups e landing pages de captura como o RD?", "Sim. Formulários embutidos, pop-ups por intenção de saída/rolagem e páginas hospedadas com entrega de isca digital e prova de consentimento LGPD já vêm inclusos."],
    ],
  }),
  comparePt({
    slug: "alternativa-activecampaign",
    name: "ActiveCampaign",
    enPath: "/activecampaign-alternative",
    title: "Alternativa ao ActiveCampaign Mais Barata | NovaMail",
    description: "Migre do ActiveCampaign em 1 clique: funis visuais com metas e reentrada, segmentos vivos, CRM Kanban e contatos ilimitados a partir de US$12/mês.",
    h1: "O poder de automação do ActiveCampaign — sem a conta subir a cada 1.000 contatos",
    lead: "Traga seus contatos, etiquetas e campos personalizados do ActiveCampaign em 1 clique via API e mantenha funis com reentrada, metas de compra, blocos condicionais e CRM pagando só pelos envios.",
    tldr: "O NovaMail entrega paridade nos recursos essenciais do ActiveCampaign — funis visuais com Sim/Não, Split 50/50, reentrada, metas de saída automática, segmentos avaliados na hora do disparo, pixel de site, blocos {{#if tag:vip}} e pipeline Kanban de vendas — com migração em 1 clique via API e contatos ilimitados a partir de US$12/mês.",
    why: [
      ["Migração em 1 clique via API", "Cole sua URL e chave do ActiveCampaign (usadas só em memória) para puxar contatos ativos, tags e campos em 60 segundos."],
      ["Economia de até 90% em bases médias e grandes", "Com 25.000 contatos, você paga US$25/mês no plano Pro (30k e-mails) em vez de centenas de dólares por faixa de contatos."],
      ["CRM e API Transacional já inclusos", "Sem precisar pagar add-on de pipeline de vendas nem contratar Postmark separado."],
      ["Feito também para o Brasil", "Webhooks prontos para Hotmart, Kiwify e Asaas (Pix e boleto) além de Shopify, WooCommerce e Stripe."],
    ],
    faq: [
      ["A migração em 1 clique traz minhas tags do ActiveCampaign?", "Sim. O importador via API copia contatos ativos, todas as etiquetas (tags) e campos personalizados, ignorando automaticamente descadastrados e bounces."],
      ["O NovaMail tem metas de automação (Goals) igual ao ActiveCampaign?", "Sim. Configure uma etiqueta de meta (como 'purchased') em qualquer funil para encerrar o fluxo no instante em que o cliente comprar."],
    ],
  }),
  comparePt({
    slug: "alternativa-mailchimp",
    name: "Mailchimp",
    enPath: "/mailchimp-alternative",
    title: "Alternativa ao Mailchimp com Contatos Ilimitados | NovaMail",
    description: "Saia da cobrança por audiência do Mailchimp: migre em 1 clique, conecte seu domínio facilmente e tenha CRM, IA e funis desde US$12/mês.",
    h1: "Alternativa ao Mailchimp em português e sem cobrar contatos repetidos",
    lead: "Pare de pagar em dólar por contatos inativos ou duplicados entre audiências. Migre do Mailchimp em 1 clique e tenha painel em português, funis visuais e CRM unificado.",
    tldr: "O NovaMail importa sua audiência ativa do Mailchimp em 1 clique, unifica cada pessoa em um único perfil de CRM sem cobrar duplicados e libera automações visuais, IA e testes A/B desde o plano de US$12/mês.",
    why: [
      ["Importação direta do Mailchimp em 1 clique", "Basta colar sua API Key do Mailchimp para importar inscritos ativos, nomes e tags sem planilhas."],
      ["Um único perfil por pessoa (sem pagar dobrado)", "Um contato em 4 listas conta como uma pessoa só — e contatos são ilimitados em todos os planos."],
      ["Painel em português + suporte a Pix/lojas BR", "Interface clara para equipes brasileiras com integração nativa a Hotmart, Kiwify, Asaas, Shopify e WooCommerce."],
      ["Domínio configurado em 1 clique", "Autentique SPF, DKIM e DMARC sem complicação técnica."],
    ],
    faq: [["Consigo puxar meus contatos do Mailchimp automaticamente?", "Sim, em Contatos → Migrar em 1 clique → Mailchimp, basta informar sua chave de API para trazer os inscritos ativos."]],
  }),
  comparePt({
    slug: "alternativa-klaviyo",
    name: "Klaviyo",
    enPath: "/klaviyo-alternative",
    title: "Alternativa ao Klaviyo para E-commerce | NovaMail",
    description: "Recupere carrinhos na Shopify e WooCommerce, atribua receita por campanha e mantenha contatos ilimitados sem os aumentos de faixa do Klaviyo.",
    h1: "A alternativa ao Klaviyo para lojas virtuais que querem margem de lucro",
    lead: "Recupere carrinhos abandonados, insira fotos dinâmicas dos produtos nos e-mails e acompanhe a receita atribuída de cada campanha pagando apenas pelos disparos.",
    tldr: "O NovaMail oferece sincronização assinada com Shopify, WooCommerce e Stripe, blocos dinâmicos de carrinho ({{cart_items_html}}), saída automática ao comprar e segmentos dinâmicos com exclusão de compradores recentes — sem cobrar por perfil ativo armazenado.",
    why: [
      ["Sem aumento automático por perfis ativos", "Sua base de clientes de Black Friday pode crescer o ano inteiro sem inflar sua fatura mensal."],
      ["Recuperação de carrinho com Meta de Compra", "Interrompe os lembretes de carrinho no exato segundo em que o pedido é aprovado."],
      ["Segmentos avaliados no minuto do envio", "Exclua quem acabou de comprar (-purchased) automaticamente na hora de disparar promoções."],
      ["Nota 0–100 Anti-Spam antes de enviar", "Evite cair na aba de Spam em datas críticas de vendas."],
    ],
    faq: [["Funciona com Shopify no Brasil?", "Sim, basta conectar os webhooks da Shopify e escolher BRL para acompanhar toda a receita recuperada em reais."]],
  }),
  comparePt({
    slug: "alternativa-leadlovers",
    name: "LeadLovers",
    title: "Alternativa Moderna ao LeadLovers | NovaMail",
    description: "Troque máquinas antigas por funis visuais rápidos, IA criadora de sequências, alta entregabilidade Amazon SES e webhooks Hotmart, Kiwify e Asaas.",
    h1: "A alternativa moderna ao LeadLovers para infoprodutores e lançamentos",
    lead: "Entregabilidade de ponta via Amazon SES com DKIM 2048 bits, funis visuais gerados por IA e recuperação automática de Pix, boleto e carrinho na Hotmart e Kiwify.",
    tldr: "Para produtores digitais que buscam mais velocidade e entrega na caixa principal que o LeadLovers, o NovaMail reúne funis visuais modernos, webhooks nativos Hotmart/Kiwify/Asaas, entregabilidade AWS SES autenticada em 1 clique e planos a partir de US$12/mês com contatos ilimitados.",
    why: [
      ["Webhooks nativos Hotmart, Kiwify e Asaas", "Identifique Pix gerado, boleto impresso, abandono de checkout e compra aprovada sem gambiarras."],
      ["IA que monta o funil inteiro", "Digite o objetivo do seu lançamento ou perpétuo e receba o funil visual + e-mails prontos para revisar."],
      ["Entregabilidade limpa e monitorada", "Infraestrutura AWS SES dedicada a contas pagas, com cabeçalhos RFC 8058 exigidos pelo Gmail."],
      ["Sem limites artificiais de contatos", "Mantenha leads de todos os seus lançamentos anteriores para reofertas futuras sem custo por contato."],
    ],
    faq: [["O NovaMail recupera Pix e boleto da Hotmart e Kiwify?", "Sim. Ao receber o evento de Pix/boleto aguardando pagamento, o NovaMail aplica a etiqueta automaticamente para iniciar o funil e remove assim que o pagamento aprova."]],
  }),
  comparePt({
    slug: "alternativa-brevo",
    name: "Brevo",
    enPath: "/brevo-alternative",
    title: "Alternativa ao Brevo (Sendinblue) Completa | NovaMail",
    description: "E-mail marketing, CRM Kanban, funis visuais, API transacional e WhatsApp/SMS direto na sua conta oficial sem margem por mensagem.",
    h1: "Alternativa ao Brevo com todos os recursos liberados desde US$12/mês",
    lead: "Migre do Brevo em 1 clique via API, use sua própria conta Meta Cloud API ou Twilio para WhatsApp/SMS sem pagar pacotes inflados de créditos e tenha CRM + funis completos.",
    tldr: "O NovaMail importa contatos do Brevo em 1 clique e entrega editor drag-and-drop, testes A/B, melhor horário de envio, CRM Kanban e WhatsApp/SMS pelo preço direto da Meta/Twilio em todos os planos.",
    why: [
      ["Migração em 1 clique do Brevo", "Cole sua chave xkeysib-... do Brevo e traga seus contatos ativos imediatamente."],
      ["Teste A/B e Melhor Horário já no Starter", "No Brevo, recursos avançados exigem upgrade; no NovaMail tudo vem liberado desde US$12/mês."],
      ["WhatsApp e SMS a preço de custo", "Conecte direto sua conta Meta Cloud API ou Twilio sem intermediários."],
      ["API compatível com Resend", "Dispare e-mails transacionais do seu sistema com extrema simplicidade."],
    ],
    faq: [["Consigo importar minha base do Brevo sem CSV?", "Sim, em Contatos → Migrar em 1 clique → Brevo, cole sua chave de API e o NovaMail importa todos os contatos inscritos."]],
  }),

  // ======================== VERTICAIS (PT-BR) ========================
  {
    path: "/pt/para/ecommerce",
    lang: "pt-BR",
    priority: 0.85,
    alternates: { en: "/for/shopify", "pt-BR": "/pt/para/ecommerce" },
    title: "E-mail Marketing para E-commerce e Shopify | NovaMail",
    description: "Recupere carrinhos abandonados, envie vitrines de produtos, acompanhe a receita em R$ de cada campanha e tenha contatos ilimitados.",
    h1: "E-mail marketing para e-commerce que recupera vendas no piloto automático",
    lead: "Conecte Shopify, WooCommerce ou API própria em minutos. Mostre os itens exatos esquecidos no carrinho, pare de cobrar assim que o pedido for pago e veja quanto cada e-mail vendeu.",
    body: `<section>${cards([
      ["Carrinho abandonado com saída automática", "Envia lembretes em 1h, 24h e 48h com foto e preço dos produtos — e encerra na hora em que o cliente paga."],
      ["Pop-up de 1ª compra sem travar a loja", "Capture visitantes com cupom de boas-vindas por intenção de saída ou tempo de tela."],
      ["Exclusão de compradores na hora do disparo", "Dispare promoções para a base inteira excluindo ao vivo quem já comprou nas últimas horas."],
      ["Atribuição real de receita em R$", "Saiba exatamente quantos reais cada campanha e cada funil geraram."],
    ])}</section><section>${savingsCalculator("pt-BR")}${pricingCards("pt-BR")}</section>`,
  },
  {
    path: "/pt/para/infoprodutores",
    lang: "pt-BR",
    priority: 0.85,
    alternates: { en: "/for/creators", "pt-BR": "/pt/para/infoprodutores" },
    title: "E-mail Marketing para Hotmart e Kiwify | NovaMail",
    description: "Feito para infoprodutores, cursos e perpétuos: recupere Pix, boleto e carrinho na Hotmart e Kiwify, entregue iscas digitais e escale lançamentos.",
    h1: "E-mail marketing para infoprodutores: Hotmart, Kiwify e lançamentos sem pagar por lead",
    lead: "Em lançamentos você capta milhares de leads em poucos dias. No NovaMail você guarda toda a sua base histórica para sempre sem pagar mensalidade por contato — e recupera Pix/boletos automaticamente.",
    tldr: "O NovaMail possui integração nativa via webhook assinado com Hotmart (Hottok) e Kiwify, etiquetando automaticamente Pix gerado, boleto impresso, carrinho abandonado e compra aprovada para rodar funis de recuperação com meta de saída imediata.",
    body: `<section>${cards([
      ["Recuperação automática de Pix e Boleto", "Receba eventos nativos da Hotmart e Kiwify, dispare e-mail + WhatsApp e encerre o funil assim que o pagamento compensar."],
      ["Páginas e Pop-ups com Isca Digital", "Entregue e-books, checklists ou aulas gratuitas automaticamente após a confirmação do e-mail."],
      ["Blocos condicionais para alunos vs leads", "Use <code>{{#unless tag:purchased}}</code> para exibir oferta do curso apenas para quem ainda não é aluno."],
      ["Base histórica de lançamentos sem custo fixo", "Mantenha 50.000 leads captados em lançamentos passados pagando só quando disparar."],
    ])}</section><section>${savingsCalculator("pt-BR")}${pricingCards("pt-BR")}</section>`,
  },
  {
    path: "/pt/para/agencias",
    lang: "pt-BR",
    priority: 0.8,
    alternates: { en: "/for/agencies", "pt-BR": "/pt/para/agencias" },
    title: "Plataforma de E-mail Marketing para Agências | NovaMail",
    description: "Gerencie até 100 domínios de clientes no plano Scale, envie link mágico de DNS por WhatsApp e comprove vendas com relatórios sem cliques de robôs.",
    h1: "A plataforma de alta margem para agências de marketing e gestores de CRM",
    lead: "Chega de perder dias pedindo senha do Registro.br ou Cloudflare para o cliente. Gere um link somente leitura de 1 clique para mandar no WhatsApp e suba campanhas e funis com IA em minutos.",
    body: `<section>${cards([
      ["Link mágico de DNS no WhatsApp", "Envie as instruções prontas para o técnico do cliente sem precisar pedir login de hospedagem."],
      ["Até 100 domínios verificados no Scale", "Atenda dezenas de contas com isolamento de reputação por subdomínio e permissões de equipe."],
      ["IA criadora de funis e e-mails", "Monte sequências completas de boas-vindas, nutrição e recuperação em uma fração do tempo."],
      ["Relatórios honestos para apresentar resultado", "Cliques falsos de antivírus corporativos filtrados e receita atribuída transparente."],
    ])}</section><section>${pricingCards("pt-BR")}</section>`,
  },
  {
    path: "/pt/para/saas-devs",
    lang: "pt-BR",
    priority: 0.8,
    alternates: { en: "/for/saas", "pt-BR": "/pt/para/saas-devs" },
    title: "API de E-mail Transacional + Funis para SaaS | NovaMail",
    description: "API REST compatível com SDK do Resend + funis de onboarding, pixel de site, cobranças Stripe/Asaas e servidor MCP para Claude Code e Codex.",
    h1: "API transacional compatível com Resend + funis de ativação e CRM no mesmo lugar",
    lead: "Troque apenas a baseUrl no SDK oficial do Resend para enviar códigos OTP, notas e alertas — enquanto o time de crescimento opera funis de trial, Stripe e Asaas no painel visual.",
    body: `<section>${cards([
      ["Compatível com SDK Resend", "<code>POST /emails</code> e <code>/emails/batch</code> com <code>Idempotency-Key</code> e webhooks Standard Webhooks."],
      ["Eventos de produto + Pixel de site", "Dispare <code>POST /contacts/events</code> quando o usuário criar conta ou visitar <code>/precos</code>."],
      ["Integração nativa Stripe & Asaas", "Recupere faturas vencidas no Asaas/Stripe e cancele cobranças no segundo em que pagar."],
      ["Servidor MCP para Claude Code e Codex", "Deixe seu agente de IA criar templates e funis com chave restrita e segura."],
    ])}</section><section>${pricingCards("pt-BR")}</section>`,
  },
  {
    path: "/pt/para/negocios-locais",
    lang: "pt-BR",
    priority: 0.75,
    alternates: { en: "/for/real-estate", "pt-BR": "/pt/para/negocios-locais" },
    title: "CRM e E-mail Marketing para Clínicas e Negócios | NovaMail",
    description: "Organize orçamentos no Kanban, automatize retornos em horário comercial, integre cobranças Asaas e mantenha relacionamento com seus clientes.",
    h1: "CRM simples e acompanhamento automático para clínicas, imobiliárias e escritórios",
    lead: "Capture contatos no site com campos personalizados, acompanhe cada orçamento em colunas Kanban e envie lembretes por e-mail e WhatsApp apenas em horário comercial.",
    body: `<section>${cards([
      ["Quadro Kanban de orçamentos e vendas", "Visualize Novo Contato → Avaliação Agendada → Orçamento Enviado → Fechado."],
      ["Disparos só em horário comercial", "Configure esperas de funil restritas de segunda a sexta (9h às 18h)."],
      ["Webhooks nativos do Asaas", "Avise sobre cobranças geradas ou vencidas e marque como pago automaticamente."],
      ["Configuração guiada para quem não é técnico", "Domínio em 1 clique e 30 modelos prontos para começar no mesmo dia."],
    ])}</section><section>${pricingCards("pt-BR")}</section>`,
  },

  // ======================== MODELOS (PT-BR) ========================
  {
    path: "/pt/modelos/carrinho-abandonado",
    lang: "pt-BR",
    priority: 0.8,
    alternates: { en: "/templates/abandoned-cart-email", "pt-BR": "/pt/modelos/carrinho-abandonado" },
    title: "Modelo de E-mail de Carrinho Abandonado e Pix | NovaMail",
    description: "Roteiro pronto de 3 e-mails para recuperar carrinhos abandonados, Pix e boletos pendentes na Shopify, WooCommerce, Hotmart e Kiwify.",
    h1: "Modelos de e-mail para recuperar carrinhos abandonados, Pix e boletos",
    lead: "Ative em 2 minutos a receita pronta do NovaMail com fotos dinâmicas dos produtos e saída imediata quando o pagamento é confirmado.",
    body: `<section>${cards([
      ["E-mail 1 · 1 hora depois · Ajuda rápida", "Mostra os itens exatos com <code>{{cart_items_html}}</code> e link direto <code>{{cart_url}}</code> sem queimar margem com cupom logo de cara."],
      ["E-mail 2 · 24 horas depois · Quebra de objeções", "Reforça garantia, prazo de entrega e suporte para quem abriu mas ainda não finalizou."],
      ["E-mail 3 · 48 horas depois · Split 50/50", "Teste automaticamente frete grátis vs 10% OFF apenas para quem continua sem comprar."],
    ])}</section>`,
  },
  {
    path: "/pt/modelos/boas-vindas",
    lang: "pt-BR",
    priority: 0.75,
    alternates: { en: "/templates/welcome-email-series", "pt-BR": "/pt/modelos/boas-vindas" },
    title: "Sequência de E-mails de Boas-Vindas Pronta | NovaMail",
    description: "Transforme novos inscritos em clientes já na primeira semana com nossa sequência visual pronta de 3 e-mails de boas-vindas.",
    h1: "Sequência de boas-vindas: o funil que multiplica a primeira compra",
    lead: "As primeiras 48 horas após o cadastro concentram a maior taxa de abertura que um contato terá. Use a receita pronta do NovaMail para entregar sua promessa e vender.",
    body: `<section>${cards([
      ["Passo 1 · Imediato · Entrega do cupom ou material", "Envia o benefício prometido assim que a inscrição é confirmada."],
      ["Passo 2 · +2 dias · Produtos campeões e prova social", "Apresenta sua história e os itens mais vendidos com <code>{{products_html}}</code>."],
      ["Passo 3 · +3 dias · Condição Sim/Não por clique", "Quem clicou recebe convite direto; quem não clicou recebe um novo ângulo curto."],
    ])}</section>`,
  },
  {
    path: "/pt/modelos/reativacao-clientes",
    lang: "pt-BR",
    priority: 0.75,
    title: "Modelo de E-mail para Reativar Clientes Inativos | NovaMail",
    description: "Recupere clientes que não compram há 60 ou 90 dias usando segmentos inteligentes e higienize sua lista para proteger a entregabilidade.",
    h1: "Modelos de reativação de clientes inativos (Win-back)",
    lead: "Como o NovaMail não cobra por contato guardado, manter clientes antigos custa zero — e reativá-los custa muito menos do que pagar anúncios novos.",
    body: `<section>${cards([
      ["Segmento automático de 60 dias", "Filtre quem tem etiqueta <code>customer</code> mas não clica há 60 dias em 2 cliques."],
      ["Oferta personalizada com nome e cidade", "Use variáveis do CRM e blocos condicionais para mostrar novidades relevantes."],
      ["Higiene automática de reputação", "Quem não interagir após a sequência pode receber etiqueta de pausa para manter sua taxa de abertura lá no alto."],
    ])}</section>`,
  },

  // ======================== GUIAS (PT-BR) ========================
  {
    path: "/pt/guias/como-conectar-dominio-spf-dkim-dmarc",
    lang: "pt-BR",
    type: "guide",
    priority: 0.85,
    alternates: { en: "/guides/connect-domain-email-marketing", "pt-BR": "/pt/guias/como-conectar-dominio-spf-dkim-dmarc" },
    title: "Como Conectar Domínio no E-mail Marketing em 1 Clique",
    description: "Guia para iniciantes: configure Registro.br, Hostinger, Cloudflare ou GoDaddy com SPF, DKIM e DMARC sem mexer nos seus e-mails atuais.",
    h1: "Como conectar seu domínio (Registro.br, Hostinger, Cloudflare ou GoDaddy) sem risco",
    lead: "Você não precisa entender de DNS para enviar e-mails profissionais com a sua marca. Veja como o isolamento por subdomínio e o 1-Click DNS resolvem tudo em minutos.",
    tldr: "Ao usar um subdomínio dedicado como mail.suaempresa.com.br, o NovaMail autentica SPF, DKIM de 2048 bits e DMARC sem alterar nenhum registro MX do seu Google Workspace, Microsoft 365, Titan ou Locaweb — com configuração automática em 1 clique para Cloudflare, GoDaddy, Hostinger, DigitalOcean e Porkbun, ou link pronto de WhatsApp para Registro.br.",
    howTo: {
      name: "Como autenticar seu domínio para e-mail marketing no NovaMail",
      steps: [
        ["Digite o site da sua empresa", "Cole https://suaempresa.com.br em Domínios; o sistema sugere automaticamente mail.suaempresa.com.br."],
        ["Detecção automática do provedor", "O NovaMail consulta os servidores DNS e identifica na hora Cloudflare, Hostinger, GoDaddy, Registro.br, Locaweb ou HostGator."],
        ["Ative em 1 clique ou compartilhe no WhatsApp", "Use a configuração automática em 1 clique nos provedores compatíveis ou clique em 'Enviar para meu técnico no WhatsApp'."],
        ["Verifique e envie um teste para você mesmo", "Clique em Verificar DNS e mande uma prévia real [TEST] direto para a sua caixa de entrada."],
      ],
    },
    body: `<section class="prose"><h2>Por que seus e-mails atuais nunca param de funcionar?</h2>
<p>Os e-mails da sua equipe (como <code>contato@suaempresa.com.br</code> no Google Workspace, Zoho, Titan ou Locaweb) usam os registros da raiz do domínio. O NovaMail configura apenas o subdomínio <code>mail.suaempresa.com.br</code>, mantendo o endereço de resposta no seu e-mail principal e deixando sua caixa de entrada 100% intocada.</p>
<h2>E se meu domínio estiver no Registro.br?</h2>
<p>O NovaMail detecta os servidores <code>dns.br</code> automaticamente e mostra exatamente os 6 campos prontos com botão de copiar linha por linha — ou gera um link somente leitura de 7 dias para você encaminhar no WhatsApp de quem cuida do seu site, sem precisar passar senha.</p></section>`,
  },
  {
    path: "/pt/guias/por-que-email-cai-no-spam",
    lang: "pt-BR",
    type: "guide",
    priority: 0.85,
    alternates: { en: "/guides/why-emails-go-to-spam", "pt-BR": "/pt/guias/por-que-email-cai-no-spam" },
    title: "Por Que E-mail Cai no Spam em 2026 (9 Causas e Soluções)",
    description: "Descubra os 9 motivos que fazem campanhas caírem no spam do Gmail, Hotmail/Outlook e Yahoo — e como corrigir cada ponto.",
    h1: "Por que seus e-mails caem na caixa de Spam — e como ir para a caixa principal",
    lead: "Desde as novas regras do Gmail e Yahoo, enviar sem autenticação completa ou com HTML mal estruturado bloqueia suas vendas silenciosamente.",
    tldr: "Os principais motivos que jogam e-mails no spam são falta de alinhamento SPF/DKIM/DMARC, envio por @gmail.com gratuito, ausência de cabeçalho RFC 8058 de descadastro em 1 clique, listas compradas ou sem engajamento, imagem única sem texto, encurtadores públicos (bit.ly) e HTML acima de 102 KB.",
    body: `<section><div class="tbl-wrap"><table><thead><tr><th>Erro comum</th><th>Impacto no Gmail / Outlook</th><th>Como o NovaMail resolve</th></tr></thead><tbody>
<tr><th>1. Enviar sem DKIM 2048 bits e DMARC</th><td>Rejeitado ou enviado direto ao Spam</td><td>Configuração em 1 clique + verificação em tempo real</td></tr>
<tr><th>2. Usar remetente @gmail.com / @hotmail.com</th><td>Reprova no alinhamento DMARC</td><td>Envio sempre com o domínio da sua marca</td></tr>
<tr><th>3. Falta de descadastro em 1 clique</th><td>Leitor clica em "Denunciar spam"</td><td>Cabeçalhos RFC 8058 automáticos em toda campanha</td></tr>
<tr><th>4. E-mail feito de 1 imagem gigante só</th><td>Filtro interpreta como panfleto de spam</td><td>30 modelos equilibrados + alerta no verificador pré-envio</td></tr>
<tr><th>5. HTML passando de 102 KB</th><td>Gmail corta o rodapé e esconde o descadastro</td><td>Medidor exato de KB no <a href="/pt/ferramentas/teste-spam-email">Teste Anti-Spam</a></td></tr>
<tr><th>6. Vizinhos spammers em planos gratuitos</th><td>Queima a reputação dos IPs compartilhados</td><td>Plataforma 100% paga + trava automática acima de 0,3% de denúncias</td></tr>
</tbody></table></div></section>`,
  },
  {
    path: "/pt/guias/lgpd-email-marketing",
    lang: "pt-BR",
    type: "guide",
    priority: 0.8,
    title: "LGPD no E-mail Marketing: Guia Prático (2026) | NovaMail",
    description: "Como enviar e-mail marketing em conformidade com a LGPD no Brasil: bases legais, dupla confirmação, registro de prova, descadastro e exclusão.",
    h1: "LGPD no e-mail marketing: o checklist prático para empresas brasileiras",
    lead: "Cumprir a Lei Geral de Proteção de Dados (Lei nº 13.709/2018) aumenta a confiança da sua marca e melhora diretamente sua taxa de entrega no Gmail.",
    tldr: "Para cumprir a LGPD no e-mail marketing, colete consentimento claro (ou documente o legítimo interesse com clientes ativos), armazene data/hora e texto aceito na inscrição, ofereça descadastro imediato em 1 clique em todas as mensagens comerciais e permita a exclusão definitiva dos dados pessoais mediante solicitação.",
    body: `<section>${cards([
      ["1. Prova de consentimento nos formulários", "Os formulários e pop-ups do NovaMail salvam data, hora, hash de IP e texto exato de consentimento aceito pelo titular."],
      ["2. Confirmação dupla (Double Opt-in)", "Garante que o dono real do e-mail pediu para entrar na lista, eliminando e-mails falsos e armadilhas de spam."],
      ["3. Descadastro imediato e global", "Quando alguém clica em sair, o endereço vai para a lista global de supressão da sua conta instantaneamente."],
      ["4. Exclusão LGPD em 1 clique no CRM", "Na ficha de qualquer contato, o botão 'Apagar contato (LGPD)' remove perfil, campos, notas e histórico de todas as listas."],
    ])}</section>`,
  },
];
