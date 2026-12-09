// The e-mail layout approved by André on 07/12/2026 — EVERY NovaMail e-mail uses it, unchanged
// ("nada mais nada a menos"; only the promotion, texts and offers change). APPROVED is the approved file as-is;
// approvedEmail() swaps only the texts. Same mold as prospector-orquestra/prospectores/novamail/layout_aprovado.html.

export const APPROVED = "<!doctype html>\n<html lang=\"en\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">\n<meta name=\"x-apple-disable-message-reformatting\">\n<title>NovaMail Promo Email</title>\n<meta name=\"color-scheme\" content=\"light\">\n<link href=\"https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,700;12..96,800&family=Instrument+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@500;600&display=swap\" rel=\"stylesheet\">\n<style>\n  body{margin:0;padding:0;background:#F6F7F4}\n  a{text-decoration:none}\n  @media (max-width:620px){\n    .w{width:100%!important}\n    .px{padding-left:20px!important;padding-right:20px!important}\n    .hero{font-size:64px!important;line-height:60px!important}\n    .stack{display:block!important;width:100%!important;border:0!important;padding:10px 0!important}\n    .pill{width:46%!important}\n  }\n</style>\n</head>\n<body style=\"margin:0;padding:0;background:#F6F7F4\">\n<div style=\"display:none;max-height:0;overflow:hidden;opacity:0\">Unlimited subscribers, your own website and 0% fees on what you earn. From $12 a month.</div>\n\n<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\" style=\"background:#F6F7F4\">\n<tr><td align=\"center\" style=\"padding:24px 0\">\n<table role=\"presentation\" class=\"w\" width=\"600\" cellpadding=\"0\" cellspacing=\"0\" border=\"0\" style=\"width:600px;max-width:600px\">\n\n<!-- 1. Offer bar -->\n<tr><td style=\"background:#2846E8;padding:18px 22px\">\n  <table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\"><tr>\n    <td width=\"130\" valign=\"middle\">\n      <!-- \"gift card\": NovaMail price card drawn in HTML -->\n      <table role=\"presentation\" cellpadding=\"0\" cellspacing=\"0\" style=\"transform:rotate(-6deg)\"><tr><td style=\"background:#F2C94C;background-image:linear-gradient(135deg,#F2C94C,#0F8A5F);border-radius:10px;width:118px;height:74px;text-align:center;vertical-align:middle;border:3px solid #14181F\">\n        <span style=\"font-family:'Bricolage Grotesque',Arial,Helvetica,sans-serif;font-weight:800;font-size:38px;line-height:38px;color:#ffffff;text-shadow:0 2px 0 rgba(20,24,31,.35)\">$12</span>\n      </td></tr></table>\n    </td>\n    <td valign=\"middle\" align=\"right\" style=\"font-family:'Instrument Sans',Arial,Helvetica,sans-serif;font-weight:800;font-size:17px;line-height:24px;color:#ffffff;letter-spacing:.3px;text-transform:uppercase\">\n      Unlimited subscribers + 0% fees<br>+ your own website from <span style=\"color:#F2C94C\">$12/MO</span>\n    </td>\n  </tr></table>\n</td></tr>\n\n<!-- 2. Hero -->\n<tr><td class=\"px\" align=\"center\" style=\"background:#F6F7F4;padding:34px 30px 10px\">\n  <div style=\"font-family:'Bricolage Grotesque',Arial,Helvetica,sans-serif;font-weight:700;font-size:34px;line-height:40px;color:#2846E8\">novamail</div>\n  <div class=\"hero\" style=\"font-family:'Bricolage Grotesque',Arial,Helvetica,sans-serif;font-weight:800;font-size:92px;line-height:86px;color:#2846E8;letter-spacing:-1px;padding-top:12px\">Start Your Newsletter</div>\n  <div style=\"font-family:'Instrument Sans',Arial,Helvetica,sans-serif;font-size:18px;line-height:27px;color:#14181F;padding:18px 10px 6px\">Write it, publish it on your own website, grow it with referrals and get paid by readers and sponsors. <b>NovaMail keeps 0%.</b></div>\n</td></tr>\n\n<!-- 3. Offer card -->\n<tr><td class=\"px\" align=\"center\" style=\"background:#F6F7F4;padding:22px 40px 8px\">\n  <table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" style=\"background:#2846E8;border-radius:16px;border:4px solid #ffffff\"><tr>\n    <td class=\"stack\" width=\"46%\" valign=\"middle\" style=\"padding:26px 10px 26px 26px;font-family:'Instrument Sans',Arial,Helvetica,sans-serif;color:#ffffff\">\n      <div style=\"font-weight:800;font-size:20px;line-height:24px\">KEEP</div>\n      <div style=\"font-family:'Bricolage Grotesque',Arial,Helvetica,sans-serif;font-weight:800;font-size:62px;line-height:58px;color:#F2C94C\">100%</div>\n      <div style=\"font-family:'Bricolage Grotesque',Arial,Helvetica,sans-serif;font-weight:800;font-size:34px;line-height:36px;color:#F2C94C\">EARNED</div>\n    </td>\n    <td class=\"stack\" width=\"8%\" align=\"center\" valign=\"middle\" style=\"border-left:2px solid rgba(255,255,255,.75)\">\n      <div style=\"width:36px;height:36px;border-radius:50%;background:#ffffff;color:#2846E8;font:800 26px/36px Arial,sans-serif;text-align:center;margin-left:-19px\">+</div>\n    </td>\n    <td class=\"stack\" width=\"46%\" valign=\"middle\" style=\"padding:26px 22px 26px 6px;font-family:'Instrument Sans',Arial,Helvetica,sans-serif;color:#ffffff\">\n      <div style=\"font-weight:800;font-size:20px;line-height:24px\">+ YOUR OWN</div>\n      <div style=\"font-family:'Bricolage Grotesque',Arial,Helvetica,sans-serif;font-weight:800;font-size:46px;line-height:46px;color:#F2C94C\">WEBSITE</div>\n      <div style=\"font-weight:800;font-size:16px;line-height:21px\">+ PODCAST + COMMUNITY<br>IN EVERY PLAN</div>\n    </td>\n  </tr></table>\n</td></tr>\n\n<!-- 4. Dashed note -->\n<tr><td class=\"px\" align=\"center\" style=\"background:#F6F7F4;padding:16px 70px 6px\">\n  <div style=\"border:3px dashed #2846E8;border-radius:12px;padding:16px 10px;font-family:'Instrument Sans',Arial,Helvetica,sans-serif;font-weight:800;font-size:20px;line-height:26px;color:#2846E8\">Pay yearly: 10 months, get 12</div>\n</td></tr>\n\n<!-- 5. Big CTA -->\n<tr><td class=\"px\" align=\"center\" style=\"background:#F6F7F4;padding:26px 40px 36px\">\n  <a href=\"https://novaemail.online/login\" style=\"display:block;background:#F2C94C;border:3px solid #14181F;border-radius:8px;box-shadow:6px 6px 0 #14181F;padding:18px 10px;font-family:'Bricolage Grotesque',Arial,Helvetica,sans-serif;font-weight:800;font-size:30px;line-height:34px;color:#14181F;text-align:center;text-transform:uppercase\">Start my newsletter</a>\n</td></tr>\n\n<!-- wave: light -> blue -->\n<tr><td style=\"background:#F6F7F4;line-height:0;font-size:0\"><div style=\"height:44px;background:#2846E8;border-radius:55% 45% 0 0 / 100% 100% 0 0\"></div></td></tr>\n\n<!-- 6. Facts bar -->\n<tr><td class=\"px\" align=\"center\" style=\"background:#2846E8;padding:18px 30px 6px;font-family:'Instrument Sans',Arial,Helvetica,sans-serif;color:#ffffff\">\n  <div style=\"font-family:'JetBrains Mono',Menlo,monospace;font-weight:600;font-size:13px;letter-spacing:1.5px;color:#E8ECFE\">BUILT FOR CREATORS EVERYWHERE</div>\n  <table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" style=\"margin-top:14px\"><tr>\n    <td width=\"50%\" align=\"center\" style=\"border-right:1px solid rgba(255,255,255,.45);padding:6px 0 14px\">\n      <div style=\"font-size:26px;line-height:30px;color:#F2C94C\">\u2605\u2605\u2605\u2605\u2605</div>\n      <div style=\"font-weight:800;font-size:24px;line-height:30px\">0% FEES</div>\n    </td>\n    <td width=\"50%\" align=\"center\" style=\"padding:6px 0 14px\">\n      <div style=\"font-weight:800;font-size:34px;line-height:34px\">\u221e</div>\n      <div style=\"font-weight:800;font-size:24px;line-height:30px\">SUBSCRIBERS</div>\n    </td>\n  </tr></table>\n</td></tr>\n\n<!-- 7. All-in-one + icons -->\n<tr><td class=\"px\" align=\"center\" style=\"background:#2846E8;padding:6px 30px 10px;font-family:'Instrument Sans',Arial,Helvetica,sans-serif;color:#ffffff\">\n  <div style=\"border-top:1px solid rgba(255,255,255,.45);padding-top:26px;font-family:'Bricolage Grotesque',Arial,Helvetica,sans-serif;font-weight:700;font-size:38px;line-height:44px\">All-in-One</div>\n  <div style=\"font-size:17px;line-height:24px;color:#E8ECFE;padding-top:6px\">Write, grow and get paid without stitching tools together.</div>\n  <table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" style=\"margin-top:22px\"><tr>\n    <td class=\"stack\" width=\"33%\" align=\"center\" valign=\"top\" style=\"padding:0 8px\">\n      <div style=\"width:56px;height:56px;border-radius:14px;background:#E3F4EC;color:#0F8A5F;font:800 30px/56px Arial,sans-serif;text-align:center\">\u2709</div>\n      <div style=\"font-weight:800;font-size:17px;line-height:22px;padding-top:12px\">Newsletter &amp; Website</div>\n      <div style=\"font-size:14px;line-height:19px;color:#E8ECFE;padding-top:6px\">30 designs, an editor and a site on your own domain.</div>\n    </td>\n    <td class=\"stack\" width=\"33%\" align=\"center\" valign=\"top\" style=\"padding:0 8px\">\n      <div style=\"width:56px;height:56px;border-radius:14px;background:#E3F4EC;color:#0F8A5F;font:800 30px/56px Arial,sans-serif;text-align:center\">\u2197</div>\n      <div style=\"font-weight:800;font-size:17px;line-height:22px;padding-top:12px\">Grow on Autopilot</div>\n      <div style=\"font-size:14px;line-height:19px;color:#E8ECFE;padding-top:6px\">Referrals, recommendations and Boosts bring new readers.</div>\n    </td>\n    <td class=\"stack\" width=\"33%\" align=\"center\" valign=\"top\" style=\"padding:0 8px\">\n      <div style=\"width:56px;height:56px;border-radius:14px;background:#E3F4EC;color:#0F8A5F;font:800 28px/56px Arial,sans-serif;text-align:center\">$</div>\n      <div style=\"font-weight:800;font-size:17px;line-height:22px;padding-top:12px\">Get Paid Directly</div>\n      <div style=\"font-size:14px;line-height:19px;color:#E8ECFE;padding-top:6px\">Paid plans and sponsors, straight to your Stripe.</div>\n    </td>\n  </tr></table>\n</td></tr>\n\n<!-- 8. Pills -->\n<tr><td class=\"px\" align=\"center\" style=\"background:#2846E8;padding:24px 30px 8px;font-family:'Instrument Sans',Arial,Helvetica,sans-serif\">\n  <div style=\"border-top:1px solid rgba(255,255,255,.45);padding-top:24px;font-family:'JetBrains Mono',Menlo,monospace;font-weight:600;font-size:13px;letter-spacing:1.5px;color:#E8ECFE\">WHAT YOU CAN BUILD</div>\n  <table role=\"presentation\" cellpadding=\"0\" cellspacing=\"0\" style=\"margin-top:16px\"><tr>\n    <td class=\"pill\" style=\"padding:6px\"><a href=\"https://novaemail.online/features\" style=\"display:block;width:190px;background:#0F8A5F;border-radius:999px;padding:12px 0;text-align:center;font-weight:800;font-size:17px;color:#ffffff\">NEWSLETTER</a></td>\n    <td class=\"pill\" style=\"padding:6px\"><a href=\"https://novaemail.online/features\" style=\"display:block;width:190px;background:#0F8A5F;border-radius:999px;padding:12px 0;text-align:center;font-weight:800;font-size:17px;color:#ffffff\">PODCAST</a></td>\n  </tr><tr>\n    <td class=\"pill\" style=\"padding:6px\"><a href=\"https://novaemail.online/features\" style=\"display:block;width:190px;background:#0F8A5F;border-radius:999px;padding:12px 0;text-align:center;font-weight:800;font-size:17px;color:#ffffff\">COMMUNITY</a></td>\n    <td class=\"pill\" style=\"padding:6px\"><a href=\"https://novaemail.online/monetization\" style=\"display:block;width:190px;background:#0F8A5F;border-radius:999px;padding:12px 0;text-align:center;font-weight:800;font-size:17px;color:#ffffff\">PAID PLANS</a></td>\n  </tr></table>\n</td></tr>\n\n<!-- 9. Promise card -->\n<tr><td class=\"px\" align=\"center\" style=\"background:#2846E8;padding:30px 40px 10px\">\n  <table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" style=\"background:#FFFFFF;border:5px solid #0F8A5F;border-radius:22px\"><tr>\n    <td class=\"stack\" width=\"42%\" valign=\"middle\" style=\"padding:22px 6px 22px 20px\">\n      <!-- drawn newsletter preview instead of a product photo -->\n      <table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" style=\"background:#ffffff;border-radius:12px;transform:rotate(-4deg);box-shadow:0 10px 24px rgba(20,24,31,.25)\"><tr><td style=\"padding:12px;font-family:'Instrument Sans',Arial,Helvetica,sans-serif\">\n        <div style=\"font-family:'Bricolage Grotesque',Arial,Helvetica,sans-serif;font-weight:800;font-size:17px;color:#14181F\">The Weekly Ledger</div>\n        <div style=\"height:56px;border-radius:8px;background:#F2C94C;background-image:linear-gradient(135deg,#F2C94C,#0F8A5F);margin:8px 0\"></div>\n        <div style=\"height:7px;border-radius:4px;background:#E2E5E0;margin:6px 0\"></div>\n        <div style=\"height:7px;width:70%;border-radius:4px;background:#E2E5E0;margin:6px 0\"></div>\n        <div style=\"display:inline-block;margin-top:8px;background:#2846E8;color:#fff;border-radius:6px;padding:5px 10px;font-size:11px;font-weight:800\">SUBSCRIBE</div>\n        <div style=\"float:right;margin-top:10px;font-size:11px;font-weight:800;color:#0F8A5F\">+1 PAID \u00b7 $8/mo</div>\n      </td></tr></table>\n    </td>\n    <td class=\"stack\" width=\"58%\" valign=\"middle\" style=\"padding:22px 20px 22px 14px;font-family:'Instrument Sans',Arial,Helvetica,sans-serif;color:#2846E8\">\n      <div style=\"font-family:'Bricolage Grotesque',Arial,Helvetica,sans-serif;font-weight:800;font-size:32px;line-height:36px\">Our Promise. Every Single Time.</div>\n      <div style=\"font-size:18px;line-height:31px;padding-top:10px;color:#2846E8\">\n        <span style=\"color:#0F8A5F\">\u2714</span> No cut of your revenue<br>\n        <span style=\"color:#0F8A5F\">\u2714</span> No price per subscriber<br>\n        <span style=\"color:#0F8A5F\">\u2714</span> No contract<br>\n        <span style=\"color:#0F8A5F\">\u2714</span> Your list, export anytime<br>\n        <span style=\"color:#0F8A5F\">\u2714</span> 14-day money-back\n      </div>\n    </td>\n  </tr></table>\n</td></tr>\n\n<tr><td class=\"px\" align=\"center\" style=\"background:#2846E8;padding:28px 40px 34px\">\n  <a href=\"https://novaemail.online/pricing\" style=\"display:block;background:#F2C94C;border:3px solid #14181F;border-radius:8px;box-shadow:6px 6px 0 #14181F;padding:16px 10px;font-family:'Bricolage Grotesque',Arial,Helvetica,sans-serif;font-weight:800;font-size:30px;line-height:34px;color:#14181F;text-align:center;text-transform:uppercase\">See plans from $12</a>\n</td></tr>\n\n<!-- wave: blue -> light -->\n<tr><td style=\"background:#2846E8;line-height:0;font-size:0\"><div style=\"height:44px;background:#F6F7F4;border-radius:45% 55% 0 0 / 100% 100% 0 0\"></div></td></tr>\n\n<!-- 10. Taped note -->\n<tr><td class=\"px\" align=\"center\" style=\"background:#F6F7F4;padding:10px 50px 8px\">\n  <table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" style=\"transform:rotate(-1.5deg)\"><tr><td style=\"position:relative;background:#2846E8;border-radius:10px;padding:26px 24px;font-family:'Instrument Sans',Arial,Helvetica,sans-serif;font-size:21px;line-height:30px;color:#ffffff;text-align:center\">\n    <div style=\"position:absolute;left:-14px;top:-12px;width:70px;height:22px;background:rgba(242,201,76,.75);transform:rotate(-35deg)\"></div>\n    Every plan includes <span style=\"color:#F2C94C;font-weight:800\">EVERYTHING</span>: website, podcast, community, referrals and paid subscriptions\n  </td></tr></table>\n</td></tr>\n\n<!-- 11. Gift card -->\n<tr><td class=\"px\" align=\"center\" style=\"background:#F6F7F4;padding:26px 40px 0\">\n  <div style=\"font-family:'Bricolage Grotesque',Arial,Helvetica,sans-serif;font-weight:800;font-size:40px;line-height:44px;color:#2846E8\">Your Fee On Every Sale</div>\n  <table role=\"presentation\" cellpadding=\"0\" cellspacing=\"0\" style=\"margin:22px auto 0;transform:rotate(-5deg)\"><tr><td style=\"position:relative;width:300px;height:170px;border-radius:18px;background:#F2C94C;background-image:linear-gradient(160deg,#0F8A5F,#F2C94C);text-align:center;vertical-align:middle;box-shadow:0 14px 30px rgba(20,24,31,.25)\">\n    <div style=\"position:absolute;left:70px;top:0;bottom:0;width:22px;background:#2846E8\"></div>\n    <div style=\"position:absolute;left:0;right:0;top:44px;height:22px;background:#2846E8\"></div>\n    <div style=\"position:relative;font-family:'Bricolage Grotesque',Arial,Helvetica,sans-serif;font-weight:800;font-size:84px;line-height:84px;color:#ffffff;text-shadow:0 3px 0 rgba(20,24,31,.3);padding-left:60px\">$0</div>\n    <div style=\"position:relative;font-family:'Bricolage Grotesque',Arial,Helvetica,sans-serif;font-weight:800;font-size:30px;line-height:32px;color:#ffffff;padding-left:60px\">FEES</div>\n  </td></tr></table>\n</td></tr>\n\n<tr><td class=\"px\" align=\"center\" style=\"background:#F6F7F4;padding:34px 40px 10px\">\n  <a href=\"https://novaemail.online/login\" style=\"display:block;background:#0F8A5F;border:3px solid #14181F;border-radius:8px;box-shadow:6px 6px 0 #14181F;padding:16px 10px;font-family:'Bricolage Grotesque',Arial,Helvetica,sans-serif;font-weight:800;font-size:30px;line-height:34px;color:#FFFFFF;text-align:center;text-transform:uppercase\">Create my newsletter</a>\n</td></tr>\n<tr><td class=\"px\" align=\"center\" style=\"background:#F6F7F4;padding:18px 40px 36px;font-family:'Bricolage Grotesque',Arial,Helvetica,sans-serif;font-weight:800;font-size:30px;line-height:36px;color:#2846E8\">Your first edition can go out tonight.</td></tr>\n\n<!-- 12. Footer -->\n<tr><td class=\"px\" align=\"center\" style=\"background:#2846E8;padding:34px 30px;font-family:'Instrument Sans',Arial,Helvetica,sans-serif;color:#ffffff\">\n  <div style=\"font-family:'Bricolage Grotesque',Arial,Helvetica,sans-serif;font-weight:700;font-size:36px;line-height:40px\">NovaMail</div>\n  <div style=\"font-size:17px;line-height:24px;color:#E8ECFE;padding-top:6px\">Write. Grow. Get paid.</div>\n  <table role=\"presentation\" cellpadding=\"0\" cellspacing=\"0\" style=\"margin:20px auto 0\"><tr>\n    <td style=\"padding:0 7px\"><a href=\"https://novaemail.online/\" style=\"display:block;width:44px;height:44px;border-radius:50%;background:#ffffff;color:#2846E8;font:800 20px/44px Arial,sans-serif;text-align:center\">\u2709</a></td>\n    <td style=\"padding:0 7px\"><a href=\"https://novaemail.online/support\" style=\"display:block;width:44px;height:44px;border-radius:50%;background:#ffffff;color:#2846E8;font:800 20px/44px Arial,sans-serif;text-align:center\">?</a></td>\n    <td style=\"padding:0 7px\"><a href=\"https://novaemail.online/newsletter\" style=\"display:block;width:44px;height:44px;border-radius:50%;background:#ffffff;color:#2846E8;font:800 20px/44px Arial,sans-serif;text-align:center\">\u2605</a></td>\n  </tr></table>\n  <div style=\"font-size:12px;line-height:20px;padding-top:22px\">\u00a9 2026 NovaMail \u00b7 [postal address required by law]</div>\n  <div style=\"font-size:12px;line-height:20px;padding-top:12px\">Want fewer e-mails? <a href=\"{{preferences_url}}\" style=\"color:#ffffff;font-weight:700;text-decoration:underline\">Manage preferences</a><br>Don't want e-mails at all? <a href=\"{{unsubscribe_url}}\" style=\"color:#ffffff;font-weight:700;text-decoration:underline\">Unsubscribe</a></div>\n</td></tr>\n\n</table>\n</td></tr>\n</table>\n</body>\n</html>\n";

const PT: [string, string][] = [
[
"Unlimited subscribers + 0% fees<br>+ your own website from <span style=\"color:#F2C94C\">$12/MO</span>",
"Assinantes ilimitados + 0% de taxa<br>+ site próprio desde <span style=\"color:#F2C94C\">US$12/MÊS</span>"
],
[
">KEEP<",
">FIQUE COM<"
],
[
">EARNED<",
">DO QUE GANHAR<"
],
[
">+ YOUR OWN<",
">+ SEU PRÓPRIO<"
],
[
">WEBSITE<",
">SITE<"
],
[
"+ PODCAST + COMMUNITY<br>IN EVERY PLAN",
"+ PODCAST + COMUNIDADE<br>EM TODO PLANO"
],
[
"BUILT FOR CREATORS EVERYWHERE",
"FEITO PARA CRIADORES DE TODO LUGAR"
],
[
">0% FEES<",
">0% DE TAXA<"
],
[
">SUBSCRIBERS<",
">ASSINANTES<"
],
[
">All-in-One<",
">Tudo em um<"
],
[
"Write, grow and get paid without stitching tools together.",
"Escreva, cresça e receba sem juntar várias ferramentas."
],
[
"Newsletter &amp; Website",
"Newsletter e site"
],
[
"30 designs, an editor and a site on your own domain.",
"30 modelos, editor e site no seu próprio domínio."
],
[
"Grow on Autopilot",
"Cresça no automático"
],
[
"Referrals, recommendations and Boosts bring new readers.",
"Indicações, recomendações e Boosts trazem novos leitores."
],
[
"Get Paid Directly",
"Receba direto"
],
[
"Paid plans and sponsors, straight to your Stripe.",
"Assinatura paga e patrocínios, direto na sua Stripe."
],
[
"WHAT YOU CAN BUILD",
"O QUE VOCÊ PODE CRIAR"
],
[
">COMMUNITY<",
">COMUNIDADE<"
],
[
">PAID PLANS<",
">ASSINATURA PAGA<"
],
[
"Our Promise. Every Single Time.",
"Nossa promessa. Sempre."
],
[
"+1 PAID · $8/mo",
"+1 PAGO · US$8/mês"
],
[
">SUBSCRIBE<",
">ASSINAR<"
],
[
"See plans from $12",
"Ver planos desde US$12"
],
[
"Your Fee On Every Sale",
"Sua taxa em cada venda"
],
[
">FEES<",
">DE TAXA<"
],
[
"Create my newsletter",
"Criar minha newsletter"
],
[
"Your first edition can go out tonight.",
"Sua primeira edição pode sair hoje."
],
[
"Write. Grow. Get paid.",
"Escreva. Cresça. Receba."
],
[
"No cut of your revenue",
"Nenhuma parte da sua receita"
],
[
"No price per subscriber",
"Sem preço por assinante"
],
[
"No contract",
"Sem fidelidade"
],
[
"Your list, export anytime",
"Sua lista, exporte quando quiser"
],
[
"14-day money-back",
"Garantia de 14 dias"
],
[
"Pay yearly: 10 months, get 12",
"No anual: pague 10 meses, use 12"
],
[
"Every plan includes <span style=\"color:#F2C94C;font-weight:800\">EVERYTHING</span>: website, podcast, community, referrals and paid subscriptions",
"Todo plano inclui <span style=\"color:#F2C94C;font-weight:800\">TUDO</span>: site, podcast, comunidade, indicações e assinatura paga"
],
[
"https://novaemail.online/features",
"https://novaemail.online/pt/recursos"
],
[
"https://novaemail.online/monetization",
"https://novaemail.online/pt/monetizar"
],
[
"https://novaemail.online/pricing",
"https://novaemail.online/pt/precos"
],
[
"https://novaemail.online/support",
"https://novaemail.online/pt/suporte"
],
[
"https://novaemail.online/newsletter",
"https://novaemail.online/pt/newsletter"
]
];

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
function swap(s: string, from: string, to: string) {
  if (!s.includes(from)) throw new Error(`approved layout changed: missing ${from.slice(0, 50)}`);
  return s.replace(from, () => to);
}

export interface ApprovedEmail {
  lang: "en" | "pt";
  subject: string;
  preheader: string;
  /** Big headline (plain text). */
  title: string;
  /** Paragraphs under the headline (trusted HTML). */
  paragraphs: string[];
  /** Main button text and link (also used by the last green button). */
  cta: string;
  url: string;
  /** Dashed box text (plain); default = yearly offer. */
  note?: string;
  /** Checklist in the promise card (plain); default = NovaMail promise. */
  promise?: string[];
  /** Taped note (trusted HTML); default = "every plan includes everything". */
  taped?: string;
  /** Legal footer line (trusted HTML). Must contain the unsubscribe link when the e-mail is promotional. */
  legal: string;
}

export function approvedEmail(m: ApprovedEmail): { subject: string; html: string; text: string } {
  const pt = m.lang === "pt";
  let s = APPROVED;
  if (pt) for (const [a, b] of PT) s = s.split(a).join(b);
  s = swap(s, '<html lang="en">', `<html lang="${pt ? "pt-BR" : "en"}">`);
  s = swap(s, "<title>NovaMail Promo Email</title>", `<title>${esc(m.subject)}</title>`);
  s = swap(s, ">Unlimited subscribers, your own website and 0% fees on what you earn. From $12 a month.</div>", `>${esc(m.preheader)}</div>`);
  const n = m.title.length;
  const [fs, lh] = n <= 22 ? [92, 86] : n <= 34 ? [72, 70] : n <= 52 ? [56, 56] : [44, 46];
  s = swap(s, 'font-size:92px;line-height:86px;color:#2846E8;letter-spacing:-1px;padding-top:12px">Start Your Newsletter</div>',
    `font-size:${fs}px;line-height:${lh}px;color:#2846E8;letter-spacing:-1px;padding-top:12px">${esc(m.title)}</div>`);
  s = swap(s, 'padding:18px 10px 6px">Write it, publish it on your own website, grow it with referrals and get paid by readers and sponsors. <b>NovaMail keeps 0%.</b></div>',
    `padding:18px 10px 6px">${m.paragraphs.map((p) => `<p style="margin:0 0 14px">${p}</p>`).join("")}</div>`);
  if (m.note) s = swap(s, `color:#2846E8">${pt ? "No anual: pague 10 meses, use 12" : "Pay yearly: 10 months, get 12"}</div>`, `color:#2846E8">${esc(m.note)}</div>`);
  s = swap(s, '<a href="https://novaemail.online/login" style="display:block;background:#F2C94C;', `<a href="${esc(m.url)}" style="display:block;background:#F2C94C;`);
  s = swap(s, `text-transform:uppercase">Start my newsletter</a>`, `text-transform:uppercase">${esc(m.cta)}</a>`);
  if (m.promise?.length) {
    s = s.replace(/(<div style="font-size:18px;line-height:31px;padding-top:10px;color:#2846E8">)[\s\S]*?(<\/div>)/, (_x, a: string, b: string) =>
      `${a}\n        ${m.promise!.map((i) => `<span style="color:#0F8A5F">✔</span> ${esc(i)}`).join("<br>\n        ")}\n      ${b}`);
  }
  if (m.taped) {
    const def = pt ? PT.find(([a]) => a.startsWith("Every plan includes"))![1] : PT.find(([a]) => a.startsWith("Every plan includes"))![0];
    s = swap(s, def, m.taped);
  }
  s = swap(s, '<a href="https://novaemail.online/login" style="display:block;background:#0F8A5F;', `<a href="${esc(m.url)}" style="display:block;background:#0F8A5F;`);
  s = swap(s, '<div style="font-size:12px;line-height:20px;padding-top:22px">© 2026 NovaMail · [postal address required by law]</div>',
    `<div style="font-size:12px;line-height:20px;padding-top:22px">© 2026 NovaMail · novaemail.online · contato@novaemail.online</div>`);
  s = s.replace(/<div style="font-size:12px;line-height:20px;padding-top:12px">Want fewer e-mails\?[\s\S]*?<\/div>/, () =>
    `<div style="font-size:12px;line-height:20px;padding-top:12px">${m.legal}</div>`);
  const text = [m.title, ...m.paragraphs.map((p) => p.replace(/<[^>]+>/g, "")), `${m.cta}: ${m.url}`, "—", "NovaMail · novaemail.online", m.legal.replace(/<a [^>]*href="([^"]+)"[^>]*>([^<]*)<\/a>/g, "$2: $1").replace(/<[^>]+>/g, "")].join("\n\n");
  return { subject: m.subject, html: s, text };
}
