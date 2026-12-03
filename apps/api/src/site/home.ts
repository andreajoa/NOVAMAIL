// Home page: high-converting monochrome B&W narrative answering every buyer objection
// (1-click domain setup for non-technical users, ActiveCampaign-grade automation + CRM,
// store revenue attribution, cost savings calculator, 5 self-test previews/day, 14-day guarantee).
// Animations & interactive tabs are 100% CSS-only (CSP-safe, zero external JS).
import { API_DOCS, esc } from "./layout";
import { pricingCards, savingsCalculator } from "./pricing";

export const HOME_CSS = `
.topdark{background:#09090b;color:#fafafa}.topdark nav.m{color:#a1a1aa}.topdark .logo i{background:#fafafa;color:#09090b}
.hero-dark{background:#09090b;color:#fafafa;margin-inline:calc(50% - 50vw);padding-inline:calc(50vw - 50%);padding-bottom:44px}
.hero-dark .h-lead,.hero-dark .h-proof{color:#a1a1aa}.hero-dark .h-proof span::before{color:#fafafa}
.hero-dark .eyebrow{background:rgba(255,255,255,.08);color:#fafafa}.hero-dark .eyebrow i{background:#fafafa}
.hero-dark .btn{background:#fafafa;color:#09090b}.hero-dark .btn.g{background:transparent;color:#fafafa;border-color:#3f3f46}

.hero-dark .inbox{--fg:#18181b;--mut:#71717a;--card:#fff;--line:#e4e4e7;--bg:#fafafa;--accent-soft:#f4f4f5;color:#18181b;box-shadow:0 40px 120px -40px rgba(255,255,255,.18)}
.hero-dark .float{background:#fafafa;color:#09090b}
.twbox{display:inline-grid;justify-items:start;vertical-align:bottom}.twbox>*{grid-area:1/1}.twghost{visibility:hidden;white-space:nowrap;pointer-events:none}.tw{white-space:nowrap}.tw.typing{border-right:.08em solid currentColor;padding-right:.04em;animation:caret 1s step-end infinite}
@keyframes caret{50%{border-color:transparent}}
.h-grid>*,.two>*,.steps>*,.big>*{min-width:0}pre{max-width:100%}html,body{overflow-x:clip}
:root{--accent:var(--fg);--accent-soft:#f4f4f5;--ok:var(--fg)}
@media(prefers-color-scheme:dark){:root{--accent-soft:#27272a}}
.h-grid{display:grid;gap:48px;align-items:center;padding:48px 0 24px}@media(min-width:960px){.h-grid{grid-template-columns:1.05fr .95fr;padding:72px 0 40px}}
.eyebrow{display:inline-flex;align-items:center;gap:8px;font-size:13px;font-weight:600;color:var(--accent);background:var(--accent-soft);padding:6px 12px;border-radius:999px;margin-bottom:22px}
.eyebrow i{width:7px;height:7px;border-radius:50%;background:var(--accent);animation:pulse 2s ease-in-out infinite}
.h-title{font-size:clamp(38px,6.4vw,68px);line-height:1.02;letter-spacing:-.035em;margin:0 0 22px;font-weight:720}
.h-title em{font-style:normal}.h-title .tw{background:linear-gradient(currentColor,currentColor) no-repeat left 94%/100% 6px;padding-bottom:4px}
.h-lead{font-size:clamp(17px,2.1vw,20px);color:var(--mut);max-width:620px;margin:0 0 30px}
.h-proof{display:flex;flex-wrap:wrap;gap:18px;margin-top:26px;font-size:14px;color:var(--mut)}.h-proof span::before{content:"✓";color:var(--ok);font-weight:700;margin-right:6px}
.in{opacity:0;animation:rise .8s cubic-bezier(.2,.7,.2,1) forwards}.d1{animation-delay:.08s}.d2{animation-delay:.18s}.d3{animation-delay:.3s}.d4{animation-delay:.42s}

.trust-bar{max-width:1040px;margin:18px auto 0;padding:18px 20px 0;border-top:1px solid #27272a;text-align:center}
.trust-bar small{display:block;font-size:11.5px;letter-spacing:.09em;text-transform:uppercase;color:#71717a;margin-bottom:12px;font-weight:650}
.trust-logos{display:flex;flex-wrap:wrap;justify-content:center;gap:12px 26px;color:#d4d4d8;font-size:13.5px;font-weight:650;letter-spacing:-.01em}
.trust-logos span{display:inline-flex;align-items:center;gap:7px;opacity:.86}
.trust-logos span i{font-style:normal;font-size:11px;padding:2px 6px;border-radius:999px;border:1px solid #3f3f46;color:#a1a1aa;font-weight:500}

.band{border:1px solid var(--line);border-radius:24px;background:var(--card);margin:40px 0;padding:0 clamp(20px,4vw,48px)}
.story{padding:68px 0}.story .k{font-size:13px;font-weight:650;letter-spacing:.08em;text-transform:uppercase;color:var(--accent);margin:0 0 10px}
.story h2{font-size:clamp(28px,4.2vw,44px);line-height:1.08;letter-spacing:-.03em;margin:0 0 16px;max-width:780px}.story .sub{font-size:18px;color:var(--mut);max-width:680px;margin:0 0 34px}
.big{display:grid;gap:18px;grid-template-columns:repeat(auto-fit,minmax(220px,1fr))}.big div{border:1px solid var(--line);border-radius:16px;padding:22px;background:var(--bg)}.big b{display:block;font-size:38px;letter-spacing:-.03em;line-height:1.05;margin-bottom:6px}.big span{color:var(--mut);font-size:15px}
.steps{display:grid;gap:18px;grid-template-columns:repeat(auto-fit,minmax(235px,1fr));counter-reset:s}.steps div{position:relative;border:1px solid var(--line);border-radius:16px;padding:24px;background:var(--card)}
.steps div::before{counter-increment:s;content:counter(s);display:grid;place-items:center;width:34px;height:34px;border-radius:10px;background:var(--fg);color:var(--bg);font-weight:700;margin-bottom:14px}.steps h3{margin:0 0 6px;font-size:18px}.steps p{margin:0}
.two{display:grid;gap:40px;align-items:center}@media(min-width:900px){.two{grid-template-columns:1fr 1fr}}

/* Pure-CSS 5-Tab Interactive Product Showcase */
.tabs-box{border:1px solid var(--line);border-radius:22px;background:var(--card);padding:clamp(18px,3vw,32px);box-shadow:0 28px 70px -38px rgba(0,0,0,.35)}
.tabs-box>input{position:absolute;opacity:0;pointer-events:none}
.tab-nav{display:flex;flex-wrap:wrap;gap:8px;border-bottom:1px solid var(--line);padding-bottom:16px;margin-bottom:24px}
.tab-nav label{cursor:pointer;padding:9px 15px;border-radius:999px;border:1px solid var(--line);font-size:13.5px;font-weight:650;color:var(--mut);background:var(--bg);transition:all .15s ease}
.tabs-box:has(#tb-dns:checked) label[for=tb-dns],
.tabs-box:has(#tb-fn:checked) label[for=tb-fn],
.tabs-box:has(#tb-ed:checked) label[for=tb-ed],
.tabs-box:has(#tb-crm:checked) label[for=tb-crm],
.tabs-box:has(#tb-ec:checked) label[for=tb-ec]{background:var(--fg);color:var(--bg);border-color:var(--fg)}
.tab-pane{display:none}
.tabs-box:has(#tb-dns:checked) .tp-dns,
.tabs-box:has(#tb-fn:checked) .tp-fn,
.tabs-box:has(#tb-ed:checked) .tp-ed,
.tabs-box:has(#tb-crm:checked) .tp-crm,
.tabs-box:has(#tb-ec:checked) .tp-ec{display:grid;gap:28px;align-items:center}
@media(min-width:880px){
  .tabs-box:has(#tb-dns:checked) .tp-dns,
  .tabs-box:has(#tb-fn:checked) .tp-fn,
  .tabs-box:has(#tb-ed:checked) .tp-ed,
  .tabs-box:has(#tb-crm:checked) .tp-crm,
  .tabs-box:has(#tb-ec:checked) .tp-ec{grid-template-columns:1fr 1.08fr}
}
.mock-win{border:1px solid var(--line);border-radius:16px;background:var(--bg);padding:18px;font-size:13.5px}
.mock-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding-bottom:12px;margin-bottom:14px;border-bottom:1px solid var(--line);font-size:12px;color:var(--mut)}
.mock-pill{display:inline-block;padding:3px 9px;border-radius:999px;background:var(--fg);color:var(--bg);font-weight:650;font-size:11px}
.mock-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border:1px solid var(--line);border-radius:11px;background:var(--card);margin-top:8px}
.mock-row code{font-size:12px;color:var(--fg)}
.branch-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px}
.branch-card{border:1px solid var(--line);border-radius:12px;padding:11px;background:var(--card)}
.branch-card b{display:block;font-size:12.5px;margin-bottom:3px}
.branch-card span{font-size:12px;color:var(--mut);display:block}

.ed{border:1px solid var(--line);border-radius:18px;background:var(--card);display:grid;grid-template-columns:110px 1fr;overflow:hidden;box-shadow:0 24px 60px -30px rgba(15,23,42,.3)}
.ed-pal{border-right:1px solid var(--line);padding:12px;display:grid;gap:8px;align-content:start}.ed-pal span{font-size:12px;border:1px solid var(--line);border-radius:8px;padding:7px 8px;color:var(--mut)}
.ed-pal span.drag{color:var(--fg);border-color:var(--accent);animation:dragit 4s ease-in-out infinite}
.ed-can{padding:16px;background:var(--bg);display:grid;gap:10px}.ed-can .blk{border-radius:10px;background:var(--card);border:1px solid var(--line);padding:12px}
.ed-can .hero-img{height:92px;border-radius:10px;background:linear-gradient(120deg,#e4e4e7,#a1a1aa,#e4e4e7);background-size:200% 200%;animation:grad 6s ease infinite}
.ed-can .l{height:10px;border-radius:6px;background:var(--line);margin:6px 0}.ed-can .l.s{width:60%}.ed-can .btnm{display:inline-block;background:var(--fg);color:var(--bg);font-size:12px;font-weight:600;padding:7px 12px;border-radius:8px}
.ed-can .drop{border:2px dashed var(--accent);border-radius:10px;height:34px;opacity:0;transform:scaleY(.2);animation:dropz 4s ease-in-out infinite}
ul.ticks{list-style:none;padding:0;margin:0;display:grid;gap:11px}ul.ticks li{padding-left:30px;position:relative;color:var(--mut)}ul.ticks li strong{color:var(--fg)}ul.ticks li::before{content:"✓";position:absolute;left:0;top:1px;width:20px;height:20px;border-radius:6px;display:grid;place-items:center;font-size:12px;background:var(--accent-soft);color:var(--accent);font-weight:700}
.funnel svg{width:100%;height:auto;max-width:880px;display:block;margin:0 auto}.flow{stroke:var(--accent);stroke-width:3;fill:none;stroke-dasharray:8 10;animation:flow 1.2s linear infinite}
.node rect{fill:var(--card);stroke:var(--line)}.node text{fill:var(--fg);font:600 15px ui-sans-serif,system-ui,-apple-system,sans-serif}.node .t2{fill:var(--mut);font-weight:400;font-size:13px}.node.acc rect{stroke:var(--accent);stroke-width:2}
.pkt{fill:var(--accent);animation:travel 4s linear infinite}
.seals{display:flex;flex-wrap:wrap;gap:12px}.seal{display:flex;align-items:center;gap:10px;border:1px solid var(--line);background:var(--card);border-radius:14px;padding:14px 16px;font-weight:600}.seal i{width:26px;height:26px;border-radius:8px;display:grid;place-items:center;background:var(--fg);color:var(--bg);font-style:normal;font-size:13px}
.final{text-align:center;padding:88px 0 40px}.final h2{margin-left:auto;margin-right:auto}.final .sub{margin-left:auto;margin-right:auto}.final .cta{justify-content:center}
.reveal{opacity:1}
@supports (animation-timeline: view()){.reveal{animation:rise linear both;animation-timeline:view();animation-range:entry 5% cover 28%}}
@keyframes rise{from{opacity:0;transform:translateY(22px)}to{opacity:1;transform:none}}
@keyframes pop{from{opacity:0;transform:scale(.85) translateY(10px)}to{opacity:1;transform:none}}
@keyframes pulse{50%{opacity:.35}}
@keyframes grad{50%{background-position:100% 50%}}
@keyframes flow{to{stroke-dashoffset:-36}}
@keyframes dragit{0%,15%{transform:none}45%,60%{transform:translate(140px,64px) rotate(-2deg);box-shadow:0 10px 24px -8px rgba(0,0,0,.3)}80%,100%{transform:none}}
@keyframes dropz{0%,35%{transform:scaleY(.2);opacity:0}45%,62%{transform:none;opacity:1}75%,100%{transform:scaleY(.2);opacity:0}}
@keyframes travel{0%{transform:translateX(0);opacity:0}6%{opacity:1}94%{opacity:1}100%{transform:translateX(720px);opacity:0}}

.topdark{position:relative}.topdark::after{content:"";position:absolute;left:0;right:0;bottom:0;height:1px;background:linear-gradient(90deg,transparent,#27272a 12%,#27272a 88%,transparent)}
.topdark::before{content:"";position:absolute;bottom:-1px;left:0;height:3px;width:220px;z-index:2;background:radial-gradient(ellipse at center,rgba(255,255,255,.95),rgba(255,255,255,.35) 35%,transparent 70%);filter:blur(.6px);animation:sweep 6s cubic-bezier(.45,0,.55,1) infinite}
@keyframes sweep{0%{transform:translateX(-240px);opacity:0}8%{opacity:1}92%{opacity:1}100%{transform:translateX(calc(100vw + 20px));opacity:0}}
.story h2{background:linear-gradient(var(--fg),var(--fg)) no-repeat left bottom/0 3px;padding-bottom:6px}
@supports (animation-timeline: view()){.story h2{animation:draw linear both;animation-timeline:view();animation-range:entry 20% cover 40%}
.big>div,.steps>div,.seals>.seal{animation:lift linear both;animation-timeline:view();animation-range:entry 0% cover 30%}}
@keyframes draw{to{background-size:120px 3px}}
@keyframes lift{from{opacity:0;transform:translateY(28px) scale(.97)}to{opacity:1;transform:none}}
.big>div,.steps>div{transition:transform .25s ease,box-shadow .25s ease}.big>div:hover,.steps>div:hover{transform:translateY(-4px);box-shadow:0 18px 40px -20px rgba(0,0,0,.35)}
.seals{position:relative}.seal{position:relative;overflow:hidden}.seal::after{content:"";position:absolute;top:0;bottom:0;width:60px;left:-80px;background:linear-gradient(90deg,transparent,rgba(255,255,255,.65),transparent);animation:glint 5s ease-in-out infinite}
@media(prefers-color-scheme:dark){.seal::after{background:linear-gradient(90deg,transparent,rgba(255,255,255,.12),transparent)}}
@keyframes glint{0%,60%{left:-80px}85%,100%{left:calc(100% + 20px)}}
pre{position:relative;overflow:hidden}pre::after{content:"";position:absolute;left:0;right:0;height:38px;top:-40px;background:linear-gradient(180deg,transparent,rgba(255,255,255,.07),transparent);animation:scan 4.5s linear infinite}
@keyframes scan{to{top:110%}}
.final .btn{position:relative;overflow:hidden}.final .btn::after{content:"";position:absolute;top:0;bottom:0;width:40px;left:-60px;background:linear-gradient(90deg,transparent,rgba(255,255,255,.55),transparent);transform:skewX(-20deg);animation:shinebtn 3.2s ease-in-out infinite}
@keyframes shinebtn{0%,55%{left:-60px}85%,100%{left:calc(100% + 20px)}}

.h-grid>div:first-child{position:relative;z-index:3}.scene{position:relative;z-index:1;height:520px;perspective:1100px;perspective-origin:50% 40%;touch-action:pan-y}
.world{position:absolute;inset:0;transform-style:preserve-3d;transform:rotateX(calc(-12deg + var(--rx,0deg))) rotateY(var(--ry,0deg));transition:transform .2s ease-out}
.floor{position:absolute;left:50%;top:50%;width:560px;height:560px;margin:-280px 0 0 -280px;transform:translateY(210px) rotateX(90deg);border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,.16),transparent 62%),repeating-radial-gradient(circle,rgba(255,255,255,.07) 0 1px,transparent 1px 34px)}
.logo3d{position:absolute;left:50%;top:34%;width:170px;height:170px;margin:-85px 0 0 -85px;transform-style:preserve-3d;animation:sway 7s ease-in-out infinite alternate}
@keyframes sway{0%{transform:rotateY(-40deg) rotateX(10deg)}100%{transform:rotateY(40deg) rotateX(-8deg)}}
.logo3d .lyr{position:absolute;inset:0;border-radius:36px;transform:translateZ(calc(var(--z) - 17px));background:hsl(0 0% calc(18% + var(--l) * 1.6%));box-shadow:0 0 0 1px rgba(255,255,255,.04)}
.logo3d .face{position:absolute;inset:0;border-radius:36px;transform:translateZ(17px);background:linear-gradient(145deg,#ffffff,#d4d4d8);color:#09090b;display:grid;place-items:center;box-shadow:inset 0 0 0 1px rgba(0,0,0,.08)}
.logo3d .face svg{width:96px;height:96px}
.logo3d::after{content:"";position:absolute;inset:0;border-radius:36px;transform:translateZ(-18px) rotateY(180deg);background:#27272a}
.ring{position:absolute;left:50%;top:70%;transform-style:preserve-3d;animation:spin3d 28s linear infinite reverse}
.orb{position:absolute;left:-98px;top:-46px;transform-style:preserve-3d;transform:rotateY(calc(var(--i) * 45deg)) translateZ(var(--r,330px)) rotateY(calc(var(--i) * -45deg))}
.orb:nth-child(odd){top:-74px}.orb:nth-child(even){top:-8px}
.em{width:196px;padding:10px 12px;border-radius:14px;background:#ffffff;color:#18181b;box-shadow:0 18px 40px -16px rgba(0,0,0,.55);animation:spin3d 28s linear infinite}
.em-h{display:flex;align-items:center;gap:8px;font-size:12px}.em-h i{width:22px;height:22px;border-radius:7px;background:#18181b}.em-h b{flex:1;font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.em .ok{font-size:10.5px;font-weight:700;background:#18181b;color:#fff;border-radius:999px;padding:2px 7px}
.em p{margin:8px 0 6px;font-size:13px;font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#18181b}.em .ln{height:6px;border-radius:4px;background:#e4e4e7;margin-top:5px}.em .ln.s{width:62%}
@keyframes spin3d{to{transform:rotateY(360deg)}}

.h-grid{grid-template-columns:1fr!important;justify-items:center;text-align:center;gap:8px;padding:64px 0 0}
.h-grid>div:first-child{max-width:1040px}
.h-title{font-size:clamp(42px,7.6vw,92px);line-height:1;letter-spacing:-.045em;margin-bottom:24px}
.h-lead{margin:0 auto 30px;max-width:680px}.h-grid .cta{justify-content:center}.h-proof{justify-content:center}
.scene{width:100%;max-width:1100px;height:520px;margin-top:4px;--r:340px}
.logo3d{top:40%!important}.ring{top:66%!important}
@media(max-width:1023px){.scene{height:480px;--r:250px}.em{width:176px}}
@media(max-width:640px){.h-grid{padding-top:40px}.scene{height:390px;--r:120px;transform:scale(.8);margin:-10px 0 -60px}.em{width:132px;padding:7px 9px}.em p{font-size:12px}.em .ok{font-size:9.5px}.h-proof{flex-direction:column;align-items:center;gap:8px}}

.crm-card{border:1px solid var(--line);border-radius:20px;background:var(--card);padding:22px;box-shadow:0 30px 70px -36px rgba(0,0,0,.45);animation:floaty 6s ease-in-out infinite}
.cc-top{display:flex;align-items:center;gap:12px}.cc-av{width:46px;height:46px;border-radius:14px;background:var(--fg);color:var(--bg);display:grid;place-items:center;font-weight:700}.cc-top b{display:block}.cc-top small{color:var(--mut)}.cc-tier{margin-left:auto;font-size:12px;font-weight:700;border:1px solid var(--fg);border-radius:999px;padding:3px 10px}
.cc-score{height:8px;border-radius:99px;background:var(--line);margin:18px 0 14px;overflow:hidden}.cc-score i{display:block;height:100%;width:0;background:var(--fg);border-radius:99px;animation:fill 2.4s .3s cubic-bezier(.2,.7,.2,1) forwards}
.cc-tags{display:flex;gap:6px;flex-wrap:wrap}.cc-tags span{font-size:12px;font-weight:600;border:1px solid var(--line);border-radius:8px;padding:3px 8px;opacity:0;animation:pop .5s cubic-bezier(.2,.9,.3,1.3) forwards}
.cc-tl{list-style:none;margin:16px 0 0;padding:0 0 0 16px;border-left:2px solid var(--line);display:grid;gap:10px}.cc-tl li{position:relative;font-size:14px;color:var(--mut);opacity:0;transform:translateX(-8px);animation:slidein .5s ease forwards}.cc-tl li::before{content:"";position:absolute;left:-22px;top:5px;width:10px;height:10px;border-radius:50%;background:var(--fg)}.cc-tl b{color:var(--fg)}
@keyframes fill{to{width:88%}}@keyframes slidein{to{opacity:1;transform:none}}@keyframes floaty{50%{transform:translateY(-8px)}}
@media(prefers-reduced-motion:reduce){.world{transform:rotateX(-12deg) rotateY(-18deg)!important}*,*::before,*::after{animation:none!important}.in,.cc-tags span,.cc-tl li{opacity:1;transform:none}.cc-score i{width:88%}.ed-can .drop{display:none}}
`;

function productShowcase(en: boolean) {
  return `<div class="tabs-box" role="region" aria-label="${en ? "Interactive product tour" : "Tour interativo do produto"}">
  <input type="radio" name="nm-tb" id="tb-dns" checked>
  <input type="radio" name="nm-tb" id="tb-fn">
  <input type="radio" name="nm-tb" id="tb-ed">
  <input type="radio" name="nm-tb" id="tb-crm">
  <input type="radio" name="nm-tb" id="tb-ec">
  <div class="tab-nav">
    <label for="tb-dns">${en ? "1. 1-Click Domain DNS" : "1. Domínio em 1 Clique"}</label>
    <label for="tb-fn">${en ? "2. Visual Funnels & Goals" : "2. Funis Visuais e Metas"}</label>
    <label for="tb-ed">${en ? "3. Editor, AI & 30 Templates" : "3. Editor, IA e 30 Modelos"}</label>
    <label for="tb-crm">${en ? "4. CRM, Site Pixel & Deals" : "4. CRM, Pixel do Site e Vendas"}</label>
    <label for="tb-ec">${en ? "5. Shopify, Stripe & Hotmart" : "5. Shopify, Stripe, Hotmart e Kiwify"}</label>
  </div>

  <div class="tab-pane tp-dns">
    <div>
      <h3 style="margin:0 0 10px;font-size:24px">${en ? "Connect your domain in 1 click — zero DNS headaches" : "Conecte seu domínio em 1 clique — sem dor de cabeça com DNS"}</h3>
      <p style="margin:0 0 16px">${en ? "Just type your website URL. NovaMail isolates sending on mail.yourbrand.com (so your Google Workspace or Microsoft 365 inbox is never touched), detects where your domain is hosted and configures SPF, 2048-bit DKIM and DMARC automatically." : "Digite apenas o endereço do seu site. O NovaMail isola os disparos em mail.suamarca.com (sem tocar no seu Google Workspace ou Microsoft 365), detecta onde o domínio está hospedado e publica SPF, DKIM 2048 bits e DMARC sozinho."}</p>
      <ul class="ticks">
        <li><strong>${en ? "1-Click Auto-Setup" : "Configuração automática em 1 clique"}</strong> — ${en ? "Cloudflare, GoDaddy, Hostinger, DigitalOcean & Porkbun (token used once in memory, never saved)." : "Cloudflare, GoDaddy, Hostinger, DigitalOcean e Porkbun (token usado só em memória, nunca salvo)."}</li>
        <li><strong>${en ? "15 DNS hosts detected live" : "15 provedores detectados na hora"}</strong> — ${en ? "Namecheap, Squarespace, Wix, Route53, Registro.br, Locaweb, HostGator & BIND zone import." : "Registro.br, Hostinger, Cloudflare, GoDaddy, Locaweb, HostGator, Wix e arquivo BIND."}</li>
        <li><strong>${en ? "Send to my webmaster" : "Link mágico no WhatsApp"}</strong> — ${en ? "1-click read-only setup link you can forward on WhatsApp or Slack without sharing account access." : "Gere um link somente leitura de 7 dias para mandar ao técnico no WhatsApp sem dar senha."}</li>
      </ul>
    </div>
    <div class="mock-win" aria-hidden="true">
      <div class="mock-bar"><span><b>mail.yourstore.com</b> · Cloudflare DNS detected</span><span class="mock-pill">✓ Verified in 18s</span></div>
      <div class="mock-row"><div><b>DKIM 2048-bit</b><br><span style="font-size:12px;color:var(--mut)">3× CNAME · cryptographic signature</span></div><code>✓ Active</code></div>
      <div class="mock-row"><div><b>SPF + Bounce Envelope</b><br><span style="font-size:12px;color:var(--mut)">Isolated subdomain · Gmail inbox safe</span></div><code>✓ Aligned</code></div>
      <div class="mock-row"><div><b>DMARC + RFC 8058 Unsubscribe</b><br><span style="font-size:12px;color:var(--mut)">Bulk sender compliance</span></div><code>✓ Active</code></div>
      <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap"><span class="mock-pill">${en ? "⚡ 1-Click Cloudflare Applied" : "⚡ 1 Clique Cloudflare Aplicado"}</span><span style="font-size:12px;color:var(--mut);padding:3px 6px">${en ? "or Share WhatsApp Setup Link →" : "ou Enviar link por WhatsApp →"}</span></div>
    </div>
  </div>

  <div class="tab-pane tp-fn">
    <div>
      <h3 style="margin:0 0 10px;font-size:24px">${en ? "ActiveCampaign-grade automations — without the complexity" : "Automações do nível do ActiveCampaign — simples de montar"}</h3>
      <p style="margin:0 0 16px">${en ? "Describe your goal in plain words and let AI build the funnel, or drag nodes onto the visual canvas. Contacts can re-enter on repeat orders and exit the instant they buy." : "Descreva seu objetivo em uma frase para a IA montar o funil completo, ou arraste os blocos no quadro visual. O cliente pode reentrar em novas compras e sai na hora em que paga."}</p>
      <ul class="ticks">
        <li><strong>${en ? "7 smart triggers" : "7 gatilhos inteligentes"}</strong> — ${en ? "Joined list, Tag added, Form submitted, Order paid, Visited URL (/pricing), Deal stage or API." : "Entrou na lista, Etiqueta, Formulário, Pedido pago, Visitou URL (/precos), Etapa do negócio ou API."}</li>
        <li><strong>${en ? "Re-entry + Conversion Goals" : "Reentrada + Meta de saída automática"}</strong> — ${en ? "Stop sending cart-recovery reminders the second tag 'purchased' hits." : "Para de cobrar carrinho/Pix no exato segundo em que a etiqueta 'purchased' entra."}</li>
        <li><strong>${en ? "Yes/No, 50/50 Split, CRM & Webhooks" : "Sim/Não, Split A/B, CRM e Webhooks"}</strong> — ${en ? "Wait for business hours, split traffic, auto-create sales deals, send SMS/WhatsApp or POST to any HTTPS webhook." : "Espere horário comercial, divida caminhos A/B, crie negócios no CRM, envie SMS/WhatsApp ou chame qualquer webhook."}</li>
      </ul>
    </div>
    <div class="mock-win" aria-hidden="true">
      <div class="mock-bar"><span><b>${en ? "Abandoned Cart + VIP Split" : "Recuperação de Carrinho / Pix"}</b></span><span class="mock-pill">${en ? "Goal: purchased" : "Meta: purchased"}</span></div>
      <div class="mock-row"><span>1. ${en ? "Trigger: Tag 'cart-abandoned' (Re-entry ON)" : "Gatilho: Etiqueta 'cart-abandoned' (Reentrada ON)"}</span><code>Active</code></div>
      <div class="mock-row"><span>2. ${en ? "Wait 1 hour · Business hours Mon–Fri" : "Esperar 1 hora · Horário comercial"}</span><code>9am–6pm</code></div>
      <div class="branch-grid">
        <div class="branch-card"><b>${en ? "YES · Score ≥ 60 (Hot)" : "SIM · Engajamento ≥ 60"}</b><span>${en ? "Send personal check-in + Create CRM Deal" : "Envia oferta VIP + Cria negócio no CRM"}</span></div>
        <div class="branch-card"><b>${en ? "NO · Didn't click" : "NÃO · Não clicou"}</b><span>${en ? "50/50 Split: Free shipping vs 10% coupon" : "Split 50/50: Frete grátis vs Cupom 10%"}</span></div>
      </div>
    </div>
  </div>

  <div class="tab-pane tp-ed">
    <div>
      <h3 style="margin:0 0 10px;font-size:24px">${en ? "30 ready-made templates, AI writer & conditional blocks" : "30 modelos prontos, escritor de IA e blocos condicionais"}</h3>
      <p style="margin:0 0 16px">${en ? "Build gorgeous campaigns with your mouse, show VIP sections only to tagged buyers, and send up to 5 real preview emails/day to your own inbox before you even pick a plan." : "Monte e-mails impecáveis com o mouse, mostre blocos exclusivos só para quem tem etiqueta VIP e envie até 5 testes reais por dia para o seu próprio e-mail antes mesmo de assinar."}</p>
      <ul class="ticks">
        <li><strong>${en ? "Conditional content" : "Conteúdo condicional"}</strong> — ${en ? "Use {{#if tag:vip}}...{{else}}...{{/if}} and custom CRM fields like {{city}} or {{company}}." : "Use {{#if tag:vip}}...{{else}}...{{/if}} e campos do CRM como {{city}} e {{company}}."}</li>
        <li><strong>${en ? "A/B test + Smart Send Time" : "Teste A/B + Melhor horário por contato"}</strong> — ${en ? "Test up to 4 subjects automatically and deliver at the hour each subscriber normally opens." : "Teste até 4 assuntos sozinho e entregue na hora em que cada pessoa costuma abrir."}</li>
        <li><strong>${en ? "0–100 Spam Score & Dark Mode check" : "Nota 0–100 Anti-Spam e Modo Escuro"}</strong> — ${en ? "Catch broken links, Gmail 102 KB clipping and spam triggers before pressing Send." : "Detecte links quebrados, corte de 102 KB do Gmail e gatilhos de spam antes de enviar."}</li>
      </ul>
    </div>
    <div class="mock-win" aria-hidden="true">
      <div class="mock-bar"><span><b>${en ? "Pre-send Deliverability Check" : "Checagem antes do envio"}</b></span><span class="mock-pill">98 / 100 · Ready</span></div>
      <div class="mock-row"><span>SPF · DKIM 2048-bit · DMARC · One-Click Unsubscribe</span><code>PASS</code></div>
      <div class="mock-row"><span><code>{{#if tag:vip}}</code> Early 25% VIP code <code>{{else}}</code> 10% Welcome <code>{{/if}}</code></span><code>Dynamic</code></div>
      <div class="mock-row"><span>${en ? "Gmail clipping check (34 KB of 102 KB)" : "Tamanho no Gmail (34 KB de 102 KB)"}</span><code>PASS</code></div>
    </div>
  </div>

  <div class="tab-pane tp-crm">
    <div>
      <h3 style="margin:0 0 10px;font-size:24px">${en ? "Living CRM, site tracking & dynamic send-time segments" : "CRM vivo, pixel de site e segmentos calculados na hora do envio"}</h3>
      <p style="margin:0 0 16px">${en ? "Know who opened, clicked, visited your pricing page and bought — with bot clicks filtered out and Apple Mail Privacy opens separated." : "Saiba quem abriu, clicou, visitou sua página de preços e comprou — filtrando cliques falsos de antivírus e separando aberturas automáticas da Apple."}</p>
      <ul class="ticks">
        <li><strong>${en ? "Live dynamic segments + tag exclusions" : "Segmentos vivos + exclusão de etiquetas"}</strong> — ${en ? "Target 'Hot leads in Toronto' and exclude 'purchased' at the exact second the campaign fires." : "Envie para um segmento vivo e exclua a etiqueta 'purchased' no minuto exato do disparo."}</li>
        <li><strong>${en ? "Custom Form fields & Lead Magnets" : "Formulários com campos do CRM e Isca Digital"}</strong> — ${en ? "Inline forms, exit-intent popups and hosted pages that deliver PDFs/coupons and log GDPR/CASL/LGPD consent." : "Pop-ups de saída e páginas que entregam PDF/cupom na confirmação e guardam prova LGPD."}</li>
        <li><strong>${en ? "1-Click Migration" : "Migração em 1 clique"}</strong> — ${en ? "Pull active contacts, tags and fields straight from ActiveCampaign, Mailchimp or Brevo." : "Puxe contatos ativos, etiquetas e campos direto do ActiveCampaign, Mailchimp ou Brevo."}</li>
      </ul>
    </div>
    <div class="mock-win" aria-hidden="true">
      <div class="mock-bar"><span><b>Sarah Jenkins</b> · sarah@northstar.ca</span><span class="mock-pill">● Hot · 92</span></div>
      <div class="mock-row"><span>${en ? "Visited page" : "Visitou página"} <code>/pricing</code> (Site Pixel)</span><code>2m ago</code></div>
      <div class="mock-row"><span>${en ? "Clicked campaign (bot-verified human click)" : "Clicou na campanha (clique humano verificado)"}</span><code>1d ago</code></div>
      <div class="mock-row"><span>${en ? "Deal moved → Proposal Sent ($2,400)" : "Negócio movido → Proposta Enviada (R$ 4.800)"}</span><code>Pipeline</code></div>
    </div>
  </div>

  <div class="tab-pane tp-ec">
    <div>
      <h3 style="margin:0 0 10px;font-size:24px">${en ? "Native revenue attribution for stores, SaaS & creators" : "Vendas atribuídas na Shopify, WooCommerce, Stripe, Hotmart, Kiwify e Asaas"}</h3>
      <p style="margin:0 0 16px">${en ? "Connect your checkout in two minutes. NovaMail recovers abandoned carts, unpaid Pix and pending invoices, inserts real store products into emails and shows exact revenue per campaign." : "Conecte seu checkout em dois minutos. O NovaMail recupera carrinhos, Pix gerados e boletos vencendo, puxa fotos de produtos para o e-mail e mostra quanto cada campanha faturou."}</p>
      <ul class="ticks">
        <li><strong>Shopify &amp; WooCommerce</strong> — ${en ? "Signed order, checkout and product sync with {{cart_items_html}} merge blocks." : "Sincronização assinada de pedidos, checkouts e produtos com bloco {{cart_items_html}}."}</li>
        <li><strong>Stripe, Hotmart, Kiwify &amp; Asaas</strong> — ${en ? "Auto-tag pending checkouts/Pix/invoices and remove recovery tags the moment payment clears." : "Etiqueta Pix/boleto pendente na hora e encerra a cobrança assim que o pagamento aprova."}</li>
        <li><strong>Resend-compatible API + Claude/Codex MCP</strong> — ${en ? "Send transactional receipts from the same domain and let AI agents draft campaigns safely." : "Dispare recibos transacionais pelo mesmo domínio e use agentes de IA via MCP."}</li>
      </ul>
    </div>
    <div class="mock-win" aria-hidden="true">
      <div class="mock-bar"><span><b>${en ? "Attributed Store Revenue (30 days)" : "Receita atribuída (últimos 30 dias)"}</b></span><span class="mock-pill">+38.4% ROI</span></div>
      <div class="mock-row"><span><b>Abandoned Cart Funnel</b> · 412 orders recovered</span><code>$28,490</code></div>
      <div class="mock-row"><span><b>Friday VIP Drop</b> · Dynamic segment (-purchased)</span><code>$14,220</code></div>
      <div class="mock-row"><span><b>Welcome 3-Step Series</b> · Form lead magnet</span><code>$9,180</code></div>
    </div>
  </div>
</div>`;
}

export function home(lang: "en" | "pt-BR") {
  const en = lang === "en";
  const words = en ? ["sales", "repeat customers", "loyal fans", "revenue"] : ["vendas", "clientes fiéis", "recompra", "faturamento"];
  const title: [string, string, string] = en
    ? ["Turn your customer list into ", "sales", " — with emails that reach the inbox."]
    : ["Transforme sua lista de clientes em ", "vendas", " — com e-mails que chegam na caixa de entrada."];
  const mails: [string, string][] = en
    ? [
        ["Your Store", "20% off ends tonight, Ana"],
        ["Your Store", "Welcome aboard — here's your gift"],
        ["Your Store", "You left something in your cart"],
        ["Your Store", "Order #4821 confirmed"],
      ]
    : [
        ["Sua Loja", "20% OFF termina hoje, Ana"],
        ["Sua Loja", "Boas-vindas — seu presente chegou"],
        ["Sua Loja", "Seu Pix / carrinho ainda está reservado"],
        ["Sua Loja", "Pedido #4821 confirmado"],
      ];

  const heroHtml = `<div class="hero-dark"><section class="h-grid">
<div>
  <div class="eyebrow in"><i></i>${esc(en ? "Email marketing + Automations + CRM · from $12/mo · Unlimited contacts" : "E-mail marketing + Automações + CRM · a partir de US$12/mês · Contatos ilimitados")}</div>
  <h1 class="h-title in d1">${esc(title[0])}<em><span class="tw" data-words='${esc(JSON.stringify(words))}'>${esc(title[1])}</span></em>${esc(title[2])}</h1>
  <p class="h-lead in d2">${esc(
    en
      ? "Connect your domain in 1 click, import from ActiveCampaign or Mailchimp in 60 seconds, and run visual funnels, CRM, store recovery and transactional API emails — paying only for emails sent, never for list size."
      : "Conecte seu domínio em 1 clique, migre do RD Station, ActiveCampaign ou Mailchimp em 60 segundos e rode funis visuais, CRM, recuperação de loja/Pix e API transacional — pagando só pelos e-mails enviados, nunca pelo tamanho da lista.",
  )}</p>
  <div class="cta in d3"><a class="btn" href="/login">${esc(en ? "Create account & test in my inbox →" : "Criar conta e testar no meu e-mail →")}</a><a class="btn g" href="#pricing">${esc(en ? "Calculate your savings" : "Calcular minha economia")}</a></div>
  <div class="h-proof in d4">${(en
    ? ["1-click domain DNS setup", "Unlimited contacts on all plans", "5 test previews/day before paying", "14-day money-back guarantee"]
    : ["Domínio configurado em 1 clique", "Contatos ilimitados em todo plano", "5 envios de teste/dia antes de pagar", "Garantia de reembolso de 14 dias"]
  )
    .map((p) => `<span>${esc(p)}</span>`)
    .join("")}</div>
</div>
<div class="scene in d2" aria-hidden="true"><div class="world">
  <div class="floor"></div>
  <div class="logo3d">${Array.from({ length: 16 }, (_, k) => `<div class="lyr" style="--z:${k * 2.2}px;--l:${k}"></div>`).join("")}<div class="face"><svg viewBox="0 0 64 64"><path d="M14 22l18 13 18-13M14 22v22h36V22" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"/></svg></div></div>
  <div class="ring">${mails.map(([from, sub], k) => `<div class="orb" style="--i:${k}"><div class="em"><div class="em-h"><i></i><b>${esc(from)}</b><span class="ok">✓ ${en ? "Delivered" : "Entregue"}</span></div><p>${esc(sub)}</p><div class="ln"></div><div class="ln s"></div></div></div>`).join("")}${mails.map(([from, sub], k) => `<div class="orb" style="--i:${k + 4}"><div class="em"><div class="em-h"><i></i><b>${esc(from)}</b><span class="ok">✓ ${en ? "Opened" : "Aberto"}</span></div><p>${esc(sub)}</p><div class="ln"></div><div class="ln s"></div></div></div>`).join("")}</div>
</div></div>
</section>
<div class="trust-bar">
  <small>${esc(en ? "Powering campaigns, automations & transactional receipts in production across US, CA, UK, AU & BR" : "Rodando campanhas, funis e e-mails transacionais em produção nos EUA, Canadá, Reino Unido, Austrália e Brasil")}</small>
  <div class="trust-logos">
    <span>AMB Boutique <i>E-commerce</i></span>
    <span>Trilha Aprova <i>EdTech</i></span>
    <span>FlowNexa <i>SaaS</i></span>
    <span>Atenza <i>AI Ops</i></span>
    <span>Gilberto Souza <i>Publishing</i></span>
    <span>NexaCloud <i>Cloud</i></span>
  </div>
</div></div>`;

  const steps: [string, string][] = en
    ? [
        ["Create your account & preview", "Sign in with a 6-digit email code. Send up to 5 real [TEST] previews/day to your own inbox right away."],
        ["Connect your domain in 1 click", "Paste your website URL. Auto-configure Cloudflare, GoDaddy, Hostinger, DigitalOcean or Porkbun in 1 click — or share a WhatsApp link with your webmaster."],
        ["1-click migrate or upload CSV", "Pull active contacts, tags and custom fields straight from ActiveCampaign, Mailchimp or Brevo, or drop a spreadsheet."],
        ["Launch campaigns & funnels", "Pick from 30 templates or ask AI to build a multi-step funnel with conversion goals. Subscribe from $12/mo when ready."],
      ]
    : [
        ["Crie a conta e teste na sua caixa", "Entre com código de 6 dígitos no e-mail. Envie até 5 prévias reais [TEST]/dia para o seu próprio e-mail na hora."],
        ["Conecte seu domínio em 1 clique", "Digite o site da sua empresa. Configure Cloudflare, GoDaddy, Hostinger, DigitalOcean ou Porkbun em 1 clique — ou mande o link pronto no WhatsApp do técnico."],
        ["Migre em 1 clique ou suba CSV", "Puxe contatos ativos, etiquetas e campos do ActiveCampaign, Mailchimp ou Brevo, ou cole sua planilha."],
        ["Ative campanhas e funis", "Escolha entre 30 modelos ou peça para a IA montar um funil completo com meta de compra. Assine a partir de US$12/mês."],
      ];

  const seals = en
    ? ["SPF + Isolated Subdomain", "DKIM 2048-bit", "DMARC Alignment", "RFC 8058 1-Click Unsubscribe", "Bot-Click Filtering", "CASL · GDPR · PECR · Spam Act · LGPD"]
    : ["SPF + Subdomínio Isolado", "DKIM 2048 bits", "Alinhamento DMARC", "Descadastro em 1 Clique (RFC 8058)", "Filtro de Cliques de Robôs", "LGPD · GDPR · CASL · CAN-SPAM"];

  const body = `
<section class="story reveal" id="tour">
  <p class="k">${esc(en ? "Everything buyers ask before switching" : "Tudo o que você precisa em uma única plataforma")}</p>
  <h2>${esc(en ? "Built so anyone can launch in 5 minutes — with power you never outgrow." : "Simples para qualquer leigo começar em 5 minutos — completo para nunca ficar pequeno.")}</h2>
  <p class="sub">${esc(en ? "Most tools force an ugly choice: easy tools lack real automations and CRM, while enterprise tools charge $300+/month and require an IT team. NovaMail gives you both on every plan." : "A maioria das ferramentas força uma escolha ruim: as fáceis não têm funil de verdade nem CRM, e as avançadas cobram caro por contato e exigem técnico. O NovaMail entrega os dois em todos os planos.")}</p>
  ${productShowcase(en)}
</section>

<section class="story reveal" id="how">
  <p class="k">${esc(en ? "Zero-friction onboarding" : "Passo a passo sem complicação")}</p>
  <h2>${esc(en ? "From sign-up to verified inbox delivery in four steps." : "Do cadastro ao primeiro envio na caixa principal em quatro passos.")}</h2>
  <p class="sub">${esc(en ? "No designer, no DNS guesswork, no annual lock-in. Every feature is unlocked from day one." : "Sem designer, sem adivinhar DNS e sem fidelidade anual obrigatória. Todos os recursos liberados desde o plano inicial.")}</p>
  <div class="steps">${steps.map(([h, p]) => `<div><h3>${esc(h)}</h3><p>${esc(p)}</p></div>`).join("")}</div>
</section>

<section class="story reveal">
  <p class="k">${esc(en ? "Why businesses switch" : "Por que empresas migram para o NovaMail")}</p>
  <h2>${esc(en ? "Stop paying the 'contact tax' for subscribers you didn't even email this week." : "Pare de pagar 'imposto por contato' por pessoas que nem receberam e-mail esta semana.")}</h2>
  <p class="sub">${esc(en ? "ActiveCampaign, Klaviyo and Mailchimp charge by contact tier — penalizing you for growing your audience. NovaMail charges strictly for emails sent." : "ActiveCampaign, RD Station, Klaviyo e Mailchimp sobem sua mensalidade conforme a lista cresce. No NovaMail seus contatos são ilimitados e você paga só pelo volume enviado.")}</p>
  <div class="big">
    <div><b>$12<span style="font-size:16px;font-weight:500">${en ? "/mo" : "/mês"}</span></b><span>${en ? "Starter: 10,000 emails, 3 domains, unlimited contacts & full CRM + automations" : "Starter: 10.000 e-mails, 3 domínios, contatos ilimitados + CRM e funis completos"}</span></div>
    <div><b>100%</b><span>${en ? "Features unlocked on every plan — no locking branching funnels or A/B tests behind 'Pro/Enterprise'" : "Recursos liberados em todos os planos — sem travar funis Sim/Não, IA ou A/B em planos caros"}</span></div>
    <div><b>2-in-1</b><span>${en ? "Marketing campaigns + Resend-compatible transactional API sharing one domain & suppression list" : "Campanhas de marketing + API transacional compatível com Resend no mesmo domínio e plano"}</span></div>
  </div>
</section>

<div class="band"><section class="story reveal w" style="padding-left:0;padding-right:0">
  <p class="k">${esc(en ? "Deliverability & Global Compliance" : "Entregabilidade e Conformidade Global")}</p>
  <h2>${esc(en ? "Engineered for Gmail, Outlook & Yahoo — compliant across 5 countries." : "Projetado para a caixa principal do Gmail, Outlook e Yahoo — pronto para 5 países.")}</h2>
  <p class="sub">${esc(en ? "Paid-only sender reputation (keeps spammers off shared SES pools), automatic hard-bounce & complaint suppression, and built-in consent proof for US CAN-SPAM, Canada CASL, UK GDPR/PECR, Australia Spam Act 2003 and Brazil LGPD." : "Plataforma 100% paga (barra spammers e protege a reputação de envio), bloqueio automático de bounces/reclamações e registro de consentimento para LGPD, GDPR, CASL e CAN-SPAM.")}</p>
  <div class="seals">${seals.map((s) => `<div class="seal"><i>✓</i>${esc(s)}</div>`).join("")}</div>
  <p style="margin-top:18px;font-size:14.5px"><a href="${en ? "/tools/email-spam-checker" : "/pt/ferramentas/teste-spam-email"}">${esc(en ? "Try our free 0–100 Email Spam Score Checker →" : "Testar grátis nossa Calculadora 0–100 Anti-Spam →")}</a> · <a href="${en ? "/activecampaign-alternative" : "/pt/alternativa-activecampaign"}">${esc(en ? "Compare NovaMail vs ActiveCampaign →" : "Comparar NovaMail vs ActiveCampaign e RD Station →")}</a></p>
</section></div>

<section class="story reveal"><div class="two"><div>
  <p class="k">${esc(en ? "For developers & AI agents" : "Para desenvolvedores e agentes de IA")}</p>
  <h2>${esc(en ? "Resend-compatible REST API + Claude Code & Codex MCP." : "API REST compatível com Resend + MCP para Claude Code e Codex.")}</h2>
  <p class="sub">${esc(en ? "Send order confirmations, OTP codes and password resets from your app by changing a single baseUrl — and let your AI coding agent build templates and funnels safely." : "Envie confirmações de pedido, códigos de acesso e notas pelo seu sistema trocando apenas a baseUrl — e conecte seu agente de IA via MCP com chave restrita.")}</p>
  <ul class="ticks">
    <li><strong>${esc(en ? "Drop-in Resend SDK support" : "Compatível com SDK oficial do Resend")}</strong> — ${esc(en ? "POST /emails and /emails/batch with Idempotency-Key." : "POST /emails e /emails/batch com chave de idempotência.")}</li>
    <li><strong>${esc(en ? "Signed Standard Webhooks" : "Webhooks assinados")}</strong> — ${esc(en ? "Real-time delivered, bounced, complained, order and CRM events." : "Eventos em tempo real de entrega, bounce, pedido e CRM.")}</li>
    <li><strong>${esc(en ? "Zapier, Make & n8n" : "Zapier, Make e n8n")}</strong> — ${esc(en ? "Instant REST hook triggers + outbound webhook nodes inside any funnel." : "Gatilhos instantâneos + nó de webhook HTTP dentro de qualquer funil.")}</li>
  </ul>
  <p style="margin-top:20px"><a href="${API_DOCS}">${en ? "OpenAPI 3.1 Reference" : "Documentação OpenAPI 3.1"} →</a> · <a href="/ai-agents">Claude Code &amp; Codex MCP →</a></p>
</div>
<pre><code>${esc(`import { Resend } from "resend";

const nova = new Resend(process.env.NOVAMAIL_API_KEY, {
  baseUrl: "https://api.novamail.nexaclouds.online",
});

await nova.emails.send({
  from: "Your Brand <hello@mail.yourstore.com>",
  to: "customer@example.com",
  subject: "Your order #4821 is confirmed",
  html: "<p>Thanks for your purchase!</p>",
});`)}</code></pre></div></section>

<section class="story reveal" id="pricing">
  <p class="k">${esc(en ? "Transparent pricing" : "Preços transparentes")}</p>
  <h2>${esc(en ? "Priced by emails sent — never by how many contacts you have." : "Você paga pelos e-mails enviados — nunca pelo tamanho da sua lista.")}</h2>
  ${savingsCalculator(lang)}
  ${pricingCards(lang)}
</section>`;

  const finale = `<section class="final reveal"><h2 style="font-size:clamp(30px,4.6vw,48px);letter-spacing:-.03em;line-height:1.05;max-width:760px">${esc(en ? "Connect your domain in 1 click and test in your inbox today." : "Conecte seu domínio em 1 clique e teste no seu e-mail agora.")}</h2><p class="sub" style="font-size:18px;color:var(--mut);max-width:600px">${esc(en ? "Create your account in 30 seconds, send up to 5 real preview emails/day to yourself, and activate your plan from $12/month backed by our 14-day money-back guarantee." : "Crie sua conta em 30 segundos, mande até 5 prévias reais/dia para o seu próprio e-mail e ative seu plano a partir de US$12/mês com 14 dias de garantia.")}</p><div class="cta"><a class="btn" href="/login">${esc(en ? "Get started now →" : "Começar agora →")}</a><a class="btn g" href="${en ? "/activecampaign-alternative" : "/pt/comparar"}">${esc(en ? "Compare vs ActiveCampaign" : "Comparar concorrentes")}</a></div></section>`;
  return { heroHtml, body, finale };
}
