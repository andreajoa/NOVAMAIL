// Home page in plain language (André, 05/12/2026): anyone who lands here must understand in
// seconds WHAT NovaMail is, WHO it is for, WHAT they get, HOW it is charged and HOW MUCH it costs.
// No jargon in the main text (no DKIM/RFC/MCP/"contact tax"); technical detail lives on deeper pages.
// The same plain definition is used in llms.txt and JSON-LD so AI assistants describe it correctly.
import { esc } from "./layout";
import { PLANS } from "../lib/plans";
import { DEFINITION } from "./definition";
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
.def{font-size:clamp(19px,2.4vw,23px);line-height:1.55;max-width:860px;margin:0 0 26px;color:var(--fg)}
.cards{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(240px,1fr))}.cards>div{border:1px solid var(--line);border-radius:16px;padding:22px;background:var(--card);min-width:0}
.cards h3{margin:0 0 8px;font-size:18px;letter-spacing:-.01em}.cards p{margin:0;color:var(--mut)}.cards .ic{font-size:24px;line-height:1;margin-bottom:12px;display:block}
.tbl{width:100%;overflow-x:auto;border:1px solid var(--line);border-radius:16px;background:var(--card)}
.tbl table{width:100%;border-collapse:collapse;min-width:620px;font-size:15px}.tbl th,.tbl td{text-align:left;padding:13px 16px;border-bottom:1px solid var(--line);vertical-align:top}.tbl tr:last-child td{border-bottom:0}.tbl th{font-size:13px;color:var(--mut);font-weight:650}.tbl td.nm{font-weight:700;background:var(--accent-soft)}
@media(max-width:640px){.tbl{overflow:visible;border:0;background:transparent}.tbl table{min-width:0}.tbl thead{display:none}.tbl tr{display:block;border:1px solid var(--line);border-radius:14px;background:var(--card);margin-bottom:12px;overflow:hidden}.tbl td{display:flex;justify-content:space-between;gap:14px;padding:10px 14px;text-align:right}.tbl td::before{content:attr(data-label);color:var(--mut);font-size:13px;font-weight:600;text-align:left;flex:0 0 42%}.tbl td:first-child{font-size:17px;justify-content:flex-start}.tbl td:first-child::before{display:none}.tbl tr:last-child td{border-bottom:1px solid var(--line)}.tbl tr td:last-child{border-bottom:0}}
.example{border-left:4px solid var(--fg);padding:14px 18px;background:var(--card);border-radius:0 12px 12px 0;margin:18px 0 26px;font-size:16.5px}
.nots{display:flex;flex-wrap:wrap;gap:10px;margin:18px 0 0}.nots span{border:1px solid var(--line);border-radius:999px;padding:7px 14px;font-size:14px;background:var(--card)}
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

export function home(lang: "en" | "pt-BR") {
  const en = lang === "en";
  const n = (v: number) => v.toLocaleString(en ? "en-US" : "pt-BR");
  const { starter, pro, scale } = PLANS;
  const words = en ? ["sell more", "win them back", "recover sales"] : ["venda mais", "fidelize", "recupere vendas"];
  const title: [string, string, string] = en
    ? ["Send emails to your customers and ", "sell more", "."]
    : ["Mande e-mails para seus clientes e ", "venda mais", "."];
  const mails: [string, string][] = en
    ? [
        ["Your Store", "20% off ends tonight, Ana"],
        ["Your Store", "Welcome! Here's your gift"],
        ["Your Store", "You left something in your cart"],
        ["Your Store", "Order #4821 confirmed"],
      ]
    : [
        ["Sua Loja", "20% OFF termina hoje, Ana"],
        ["Sua Loja", "Boas-vindas! Seu presente chegou"],
        ["Sua Loja", "Você esqueceu algo no carrinho"],
        ["Sua Loja", "Pedido #4821 confirmado"],
      ];

  const heroHtml = `<div class="hero-dark"><section class="h-grid">
<div>
  <div class="eyebrow in"><i></i>${esc(en ? "Email marketing for businesses · from $12/month · unlimited contacts" : "E-mail marketing para empresas · a partir de US$12/mês · contatos ilimitados")}</div>
  <h1 class="h-title in d1">${esc(title[0])}<em><span class="tw" data-words='${esc(JSON.stringify(words))}'>${esc(title[1])}</span></em>${esc(title[2])}</h1>
  <p class="h-lead in d2">${esc(
    en
      ? "NovaMail sends your newsletters, promotions and automatic emails (like “you forgot something in your cart”) from your own company address. You pay a fixed price for the emails you send each month. Your contact list can be any size."
      : "O NovaMail envia suas newsletters, promoções e e-mails automáticos (como “você esqueceu algo no carrinho”) com o endereço da sua empresa. Você paga um valor fixo pelos e-mails que envia no mês. Sua lista de contatos pode ter qualquer tamanho.",
  )}</p>
  <div class="cta in d3"><a class="btn" href="/login">${esc(en ? "Create my account →" : "Criar minha conta →")}</a><a class="btn g" href="#pricing">${esc(en ? "See prices" : "Ver preços")}</a></div>
  <div class="h-proof in d4">${(en
    ? ["From $12/month", "Unlimited contacts", "Cancel anytime", "14-day money-back guarantee"]
    : ["A partir de US$12/mês", "Contatos ilimitados", "Cancele quando quiser", "14 dias de garantia"]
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
  <small>${esc(en ? "Used every day by these businesses" : "Usado todos os dias por estas empresas")}</small>
  <div class="trust-logos">
    <span>AMB Boutique <i>${en ? "Online store" : "Loja virtual"}</i></span>
    <span>Trilha Aprova <i>${en ? "Education" : "Educação"}</i></span>
    <span>FlowNexa <i>${en ? "Software" : "Software"}</i></span>
    <span>Atenza <i>${en ? "Software" : "Software"}</i></span>
    <span>Gilberto Souza <i>${en ? "Author" : "Autor"}</i></span>
    <span>NexaCloud <i>${en ? "Hosting" : "Hospedagem"}</i></span>
  </div>
</div></div>`;

  const card = (ic: string, h: string, p: string) => `<div><span class="ic" aria-hidden="true">${ic}</span><h3>${esc(h)}</h3><p>${esc(p)}</p></div>`;

  const who = en
    ? [
        ["🛍️", "Online stores", "Send promotions and new arrivals, remind people about the cart they left behind, and see how much each email sold. Works with Shopify and WooCommerce."],
        ["🏪", "Small businesses and service providers", "Clinics, schools, agencies, consultants, restaurants: keep in touch with your clients and send news and offers without hiring anyone."],
        ["✍️", "Creators and newsletter writers", "Send your newsletter to any number of readers. Your bill doesn't go up just because your list got bigger."],
        ["💻", "Apps and software companies", "Send welcome emails, receipts and password-reset emails from your system, and your marketing emails, all in one place."],
      ]
    : [
        ["🛍️", "Lojas virtuais", "Mande promoções e lançamentos, lembre o cliente do carrinho que ficou para trás e veja quanto cada e-mail vendeu. Funciona com Shopify, WooCommerce, Hotmart, Kiwify e Stripe."],
        ["🏪", "Pequenas empresas e prestadores de serviço", "Clínicas, escolas, agências, consultores, restaurantes: fale com seus clientes e mande novidades e ofertas sem contratar ninguém."],
        ["✍️", "Criadores e autores de newsletter", "Mande sua newsletter para quantos leitores quiser. Sua conta não fica mais cara só porque a lista cresceu."],
        ["💻", "Aplicativos e empresas de software", "Mande e-mails de boas-vindas, recibos e redefinição de senha pelo seu sistema, junto com o e-mail marketing, tudo num lugar só."],
      ];

  const get = en
    ? [
        ["🎨", "30 ready-made email designs", "Pick a design, change the text and pictures with your mouse. No designer needed."],
        ["📣", "Send to everyone in one click", "Write once, pick who receives it and press send, now or at the time you choose."],
        ["⚙️", "Emails that send themselves", "Set them up once: welcome email, “you left your cart”, “we miss you”. NovaMail sends them at the right moment."],
        ["👀", "See who is interested", "Know who opened, who clicked and who bought. Each contact gets a hot, warm or cold label."],
        ["📝", "Sign-up forms and pop-ups", "Put a form on your website or a page of its own so new people can join your list."],
        ["🛒", "Connect your store", "Shopify, WooCommerce, Stripe, Hotmart and Kiwify. Recover carts and see how much each email made."],
        ["🏷️", "Your own address", "Emails go out as you@yourcompany.com. We set up the technical part for you in 1 click."],
        ["📥", "Built to land in the inbox", "We remove addresses that bounce and people who unsubscribed, and we don't accept spammers."],
        ["🤖", "AI that writes for you", "Tell it what you want (“3 emails to welcome new customers”) and it writes and sets them up."],
        ["📦", "Bring your contacts", "Import from Mailchimp, ActiveCampaign or Brevo in 1 click, or upload a spreadsheet."],
      ]
    : [
        ["🎨", "30 modelos de e-mail prontos", "Escolha um modelo e troque textos e fotos com o mouse. Não precisa de designer."],
        ["📣", "Envie para todos em 1 clique", "Escreva uma vez, escolha quem recebe e clique em enviar, agora ou no horário que você marcar."],
        ["⚙️", "E-mails que se enviam sozinhos", "Configure uma vez: boas-vindas, “você esqueceu o carrinho”, “sentimos sua falta”. O NovaMail envia na hora certa."],
        ["👀", "Veja quem está interessado", "Saiba quem abriu, quem clicou e quem comprou. Cada contato ganha uma etiqueta de quente, morno ou frio."],
        ["📝", "Formulários e pop-ups de cadastro", "Coloque um formulário no seu site ou numa página própria para novas pessoas entrarem na sua lista."],
        ["🛒", "Conecte sua loja", "Shopify, WooCommerce, Stripe, Hotmart e Kiwify. Recupere carrinhos e Pix e veja quanto cada e-mail vendeu."],
        ["🏷️", "Seu próprio endereço", "Os e-mails saem como voce@suaempresa.com. A parte técnica nós configuramos para você em 1 clique."],
        ["📥", "Feito para cair na caixa de entrada", "Tiramos da lista quem devolve e-mail e quem pediu para sair, e não aceitamos spammers."],
        ["🤖", "Inteligência artificial que escreve", "Diga o que quer (“3 e-mails de boas-vindas para novos clientes”) e ela escreve e deixa tudo pronto."],
        ["📦", "Traga seus contatos", "Importe do Mailchimp, ActiveCampaign ou Brevo em 1 clique, ou suba uma planilha."],
      ];

  const steps: [string, string][] = en
    ? [
        ["Create your account", "Type your email and the 6-digit code we send you. No password needed."],
        ["Connect your company address", "Type your website address. NovaMail sets up the rest in 1 click (or sends a ready link to whoever looks after your website)."],
        ["Add your contacts", "Upload a spreadsheet or import from the tool you use today."],
        ["Choose a plan and send", "Pick a design, write your message and send. Plans from $12/month."],
      ]
    : [
        ["Crie sua conta", "Digite seu e-mail e o código de 6 números que mandamos. Sem senha."],
        ["Conecte o endereço da sua empresa", "Digite o endereço do seu site. O NovaMail configura o resto em 1 clique (ou manda um link pronto para quem cuida do seu site)."],
        ["Coloque seus contatos", "Suba uma planilha ou importe da ferramenta que você usa hoje."],
        ["Escolha um plano e envie", "Escolha um modelo, escreva a mensagem e envie. Planos a partir de US$12/mês."],
      ];

  const L = en
    ? { plan: "Plan", price: "Price", emails: "Emails per month", good: "Good for", badge: "“Powered by NovaMail” on your emails?" }
    : { plan: "Plano", price: "Preço", emails: "E-mails por mês", good: "Bom para", badge: "“Powered by NovaMail” nos seus e-mails?" };
  const planRow = (p: typeof starter, who: string) =>
    `<tr><td><strong>${p.label}</strong></td><td data-label="${esc(L.price)}">${en ? `$${p.priceUsd}/month` : `US$${p.priceUsd}/mês`}</td><td data-label="${esc(L.emails)}">${n(p.monthly)}</td><td data-label="${esc(L.good)}">${esc(who)}</td><td data-label="${esc(L.badge)}">${esc(p.whiteLabel ? (en ? "No — 100% your brand" : "Não — 100% sua marca") : en ? "Yes, a small line at the bottom" : "Sim, uma linha pequena no rodapé")}</td></tr>`;

  const body = `
<section class="story reveal" id="what">
  <p class="k">${esc(en ? "What is NovaMail?" : "O que é o NovaMail?")}</p>
  <h2>${esc(en ? "A simple tool to email your customers from your own company address." : "Uma ferramenta simples para mandar e-mails aos seus clientes com o endereço da sua empresa.")}</h2>
  <p class="def">${esc(en ? DEFINITION.en : DEFINITION.pt)}</p>
  <div class="cards">${(en
    ? [
        ["📰", "Newsletters and promotions", "News, offers, launches and coupons for your whole list or just part of it."],
        ["⏱️", "Automatic emails", "Welcome, abandoned cart, unpaid order, “we miss you”: they go out on their own."],
        ["🧾", "Order and account emails", "Order confirmations, receipts and password resets sent by your website or app."],
      ]
    : [
        ["📰", "Newsletters e promoções", "Novidades, ofertas, lançamentos e cupons para toda a lista ou só uma parte dela."],
        ["⏱️", "E-mails automáticos", "Boas-vindas, carrinho abandonado, Pix não pago, “sentimos sua falta”: saem sozinhos."],
        ["🧾", "E-mails de pedido e de conta", "Confirmação de pedido, recibo e redefinição de senha enviados pelo seu site ou aplicativo."],
      ]
  )
    .map(([i, h, p]) => card(i!, h!, p!))
    .join("")}</div>
</section>

<section class="story reveal" id="who">
  <p class="k">${esc(en ? "Who is it for?" : "Para quem é?")}</p>
  <h2>${esc(en ? "For any business that wants to sell more to the people who already know it." : "Para qualquer negócio que quer vender mais para quem já conhece a marca.")}</h2>
  <div class="cards">${who.map(([i, h, p]) => card(i!, h!, p!)).join("")}</div>
</section>

<section class="story reveal" id="features">
  <p class="k">${esc(en ? "What you get" : "O que você recebe")}</p>
  <h2>${esc(en ? "Everything below is included in every plan." : "Tudo isto está incluído em todos os planos.")}</h2>
  <div class="cards">${get.map(([i, h, p]) => card(i!, h!, p!)).join("")}</div>
</section>

<section class="story reveal" id="how">
  <p class="k">${esc(en ? "How it works" : "Como funciona")}</p>
  <h2>${esc(en ? "Four steps, about 10 minutes." : "Quatro passos, uns 10 minutos.")}</h2>
  <div class="steps">${steps.map(([h, p]) => `<div><h3>${esc(h)}</h3><p>${esc(p)}</p></div>`).join("")}</div>
</section>

<section class="story reveal" id="pricing">
  <p class="k">${esc(en ? "How much it costs" : "Quanto custa")}</p>
  <h2>${esc(en ? "You pay for the emails you send. Not for the size of your list." : "Você paga pelos e-mails que envia. Não pelo tamanho da sua lista.")}</h2>
  <p class="sub">${esc(
    en
      ? "Choose a plan by how many emails you send per month. One email = one message delivered to one person. Contacts are unlimited on every plan, and every feature is included."
      : "Escolha o plano pela quantidade de e-mails que você envia no mês. Um e-mail = uma mensagem entregue para uma pessoa. Os contatos são ilimitados em todos os planos e todos os recursos estão incluídos.",
  )}</p>
  <div class="example">${esc(
    en
      ? `Example: you have 2,000 customers and send them 4 emails a month. That is 2,000 × 4 = 8,000 emails, so the Starter plan ($${starter.priceUsd}/month, ${n(starter.monthly)} emails) is enough.`
      : `Exemplo: você tem 2.000 clientes e manda 4 e-mails por mês para eles. São 2.000 × 4 = 8.000 e-mails, então o plano Starter (US$${starter.priceUsd}/mês, ${n(starter.monthly)} e-mails) atende.`,
  )}</div>
  <div class="tbl"><table><thead><tr><th>${en ? "Plan" : "Plano"}</th><th>${en ? "Price" : "Preço"}</th><th>${en ? "Emails per month" : "E-mails por mês"}</th><th>${en ? "Good for" : "Bom para"}</th><th>${en ? "“Powered by NovaMail” at the bottom of your emails?" : "“Powered by NovaMail” no rodapé dos seus e-mails?"}</th></tr></thead><tbody>
  ${planRow(starter, en ? "Up to ~2,500 contacts with 4 emails a month" : "Até ~2.500 contatos com 4 e-mails por mês")}
  ${planRow(pro, en ? "Up to ~7,500 contacts with 4 emails a month" : "Até ~7.500 contatos com 4 e-mails por mês")}
  ${planRow(scale, en ? "Up to ~25,000 contacts with 4 emails a month" : "Até ~25.000 contatos com 4 e-mails por mês")}
  </tbody></table></div>
  <div class="nots">${(en
    ? ["✓ Charged in US dollars to your card", "✓ Yearly: pay 10 months, get 12", "✓ Need more? +10,000 emails for $10/month", "✓ No setup fee", "✓ No contract, cancel anytime", "✓ 14-day money-back guarantee"]
    : ["✓ Cobrado em dólar (US$) no cartão", "✓ Anual: pague 10 meses e use 12", "✓ Precisa de mais? +10.000 e-mails por US$10/mês", "✓ Sem taxa de adesão", "✓ Sem fidelidade, cancele quando quiser", "✓ 14 dias de garantia de reembolso"]
  )
    .map((x) => `<span>${esc(x)}</span>`)
    .join("")}</div>
  <div style="margin-top:34px">${pricingCards(lang)}</div>
  ${savingsCalculator(lang)}
</section>

<section class="story reveal" id="compare">
  <p class="k">${esc(en ? "Why NovaMail instead of the others" : "Por que o NovaMail e não os outros")}</p>
  <h2>${esc(en ? "The others charge more as your list grows. NovaMail doesn't." : "Os outros cobram mais conforme sua lista cresce. O NovaMail não.")}</h2>
  <p class="sub">${esc(en ? "Approximate monthly price for a business with 10,000 contacts, based on each company's public price page (December 2026)." : "Preço mensal aproximado para uma empresa com 10.000 contatos, segundo a página de preços de cada empresa (dezembro de 2026).")}</p>
  <div class="tbl"><table><thead><tr><th></th><th>${en ? "How the price is calculated" : "Como o preço é calculado"}</th><th>${en ? "10,000 contacts, per month" : "10.000 contatos, por mês"}</th></tr></thead><tbody>
  <tr><td class="nm">NovaMail</td><td class="nm" data-label="${en ? "How the price is calculated" : "Como o preço é calculado"}">${en ? "By emails sent · contacts unlimited" : "Por e-mails enviados · contatos ilimitados"}</td><td class="nm" data-label="${en ? "10,000 contacts, per month" : "10.000 contatos, por mês"}">${en ? `$${pro.priceUsd} (Pro, ${n(pro.monthly)} emails)` : `US$${pro.priceUsd} (Pro, ${n(pro.monthly)} e-mails)`}</td></tr>
  <tr><td>ActiveCampaign</td><td data-label="${en ? "How the price is calculated" : "Como o preço é calculado"}">${en ? "By number of contacts" : "Pelo número de contatos"}</td><td data-label="${en ? "10,000 contacts, per month" : "10.000 contatos, por mês"}">~$375</td></tr>
  <tr><td>Klaviyo</td><td data-label="${en ? "How the price is calculated" : "Como o preço é calculado"}">${en ? "By number of contacts" : "Pelo número de contatos"}</td><td data-label="${en ? "10,000 contacts, per month" : "10.000 contatos, por mês"}">~$175</td></tr>
  <tr><td>beehiiv (Lite)</td><td data-label="${en ? "How the price is calculated" : "Como o preço é calculado"}">${en ? "By number of subscribers" : "Pelo número de assinantes"}</td><td data-label="${en ? "10,000 contacts, per month" : "10.000 contatos, por mês"}">~$139</td></tr>
  <tr><td>Mailchimp</td><td data-label="${en ? "How the price is calculated" : "Como o preço é calculado"}">${en ? "By number of contacts" : "Pelo número de contatos"}</td><td data-label="${en ? "10,000 contacts, per month" : "10.000 contatos, por mês"}">~$135</td></tr>
  </tbody></table></div>
  <p style="margin-top:16px;font-size:14.5px"><a href="${en ? "/compare" : "/pt/comparar"}">${esc(en ? "See the full comparisons →" : "Ver as comparações completas →")}</a></p>
</section>`;

  const finale = `<section class="final reveal"><h2 style="font-size:clamp(30px,4.6vw,48px);letter-spacing:-.03em;line-height:1.05;max-width:760px">${esc(en ? "Create your account and send a test to your own inbox today." : "Crie sua conta e mande um teste para o seu próprio e-mail hoje.")}</h2><p class="sub" style="font-size:18px;color:var(--mut);max-width:600px">${esc(en ? "Signing up is free and takes 30 seconds. You can send up to 5 test emails a day to yourself before choosing a plan. Plans from $12/month, with 14 days to get your money back." : "O cadastro é grátis e leva 30 segundos. Você pode mandar até 5 e-mails de teste por dia para você mesmo antes de escolher um plano. Planos a partir de US$12/mês, com 14 dias para pedir seu dinheiro de volta.")}</p><div class="cta"><a class="btn" href="/login">${esc(en ? "Create my account →" : "Criar minha conta →")}</a><a class="btn g" href="#pricing">${esc(en ? "See prices" : "Ver preços")}</a></div></section>`;
  return { heroHtml, body, finale };
}
