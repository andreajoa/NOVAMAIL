// Floating support chat for every marketing page, served as /chat.js (same origin, cacheable).
// It talks to /api/support/chat (Llama 3.3 over NovaMail's own pages) and falls back to e-mail.
export const CHAT_JS = `(function(){
if(window.__nmChat)return;window.__nmChat=1;
var d=document,pt=(d.documentElement.lang||"").toLowerCase().indexOf("pt")===0;
var T=pt?{open:"Ajuda",title:"Ben · Suporte NovaMail",sub:"Assistente com IA · respostas na hora · ou e-mail contato@novaemail.online",hi:"Oi! Eu sou o Ben, o assistente com IA do NovaMail. Posso explicar planos, como criar sua newsletter, assinatura paga, domínio e mais. Como posso ajudar?",ph:"Escreva sua pergunta…",send:"Enviar",think:"Pensando…",err:"Não consegui responder agora. Escreva para contato@novaemail.online.",chips:["Como começo?","Quanto custa?","Como recebo pagamentos?","Como conecto meu domínio?"],more:"Saiba mais",close:"Fechar",email:"Prefere e-mail? contato@novaemail.online"}
:{open:"Help",title:"Ben · NovaMail support",sub:"AI assistant · instant answers · or e-mail contato@novaemail.online",hi:"Hi! I'm Ben, NovaMail's AI assistant. I can explain plans, how to start your newsletter, paid subscriptions, domains and more. How can I help?",ph:"Type your question…",send:"Send",think:"Thinking…",err:"I couldn't answer right now. Please e-mail contato@novaemail.online.",chips:["How do I start?","How much does it cost?","How do I get paid?","How do I connect my domain?"],more:"More",close:"Close",email:"Prefer e-mail? contato@novaemail.online"};
var css=".nmc-b{position:fixed;right:calc(18px + env(safe-area-inset-right,0px));bottom:calc(18px + env(safe-area-inset-bottom,0px));z-index:80;display:flex;align-items:center;gap:8px;height:50px;padding:0 18px 0 14px;border-radius:99px;border:0;background:#7D93FF;color:#0E1116;font:650 15px/1 ui-sans-serif,system-ui,-apple-system,sans-serif;box-shadow:0 14px 40px -12px rgba(40,70,232,.6);cursor:pointer}"
+".nmc-b:focus-visible,.nmc-p button:focus-visible,.nmc-p textarea:focus-visible{outline:3px solid rgba(40,70,232,.45);outline-offset:2px}"
+".nmc-b svg{width:22px;height:22px}"
+".nmc-p{position:fixed;right:calc(18px + env(safe-area-inset-right,0px));bottom:calc(80px + env(safe-area-inset-bottom,0px));z-index:81;width:min(380px,calc(100vw - 24px));height:min(560px,calc(100vh - 120px));display:flex;flex-direction:column;background:var(--card,#fff);color:var(--fg,#18181b);border:1px solid var(--line,#e4e4e7);border-radius:18px;box-shadow:0 30px 80px -24px rgba(9,9,11,.45);overflow:hidden;font:15px/1.5 ui-sans-serif,system-ui,-apple-system,sans-serif}"
+".nmc-p[hidden]{display:none}"
+".nmc-h{display:flex;align-items:center;gap:10px;padding:14px 16px;background:#0B0E13;color:#EEF0F3;border-bottom:1px solid #262C36}.nmc-h b{display:block;font-size:15px}.nmc-h small{opacity:.7;font-size:12px}.nmc-h button{margin-left:auto;background:none;border:0;color:inherit;font-size:20px;cursor:pointer;line-height:1;padding:4px}"
+".nmc-dot{width:9px;height:9px;border-radius:50%;background:#4CC796;flex:none}"
+".nmc-m{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:10px}"
+".nmc-m .u,.nmc-m .a{max-width:86%;padding:9px 12px;border-radius:14px;white-space:pre-wrap;word-wrap:break-word}"
+".nmc-m .u{align-self:flex-end;background:#7D93FF;color:#0E1116;border-bottom-right-radius:4px}"
+".nmc-m .a{align-self:flex-start;background:var(--soft,#f4f4f5);border-bottom-left-radius:4px}"
+".nmc-m .a a{color:#7D93FF;font-weight:600}"
+".nmc-m .s{align-self:flex-start;font-size:12.5px;display:flex;flex-wrap:wrap;gap:6px}.nmc-m .s a{color:inherit;opacity:.75;border:1px solid var(--line,#e4e4e7);border-radius:99px;padding:3px 9px;text-decoration:none}"
+".nmc-c{display:flex;flex-wrap:wrap;gap:6px;padding:0 14px 10px}.nmc-c button{font:600 13px inherit;font-family:inherit;border:1px solid var(--line,#e4e4e7);background:var(--card,#fff);color:inherit;border-radius:99px;padding:6px 11px;cursor:pointer}"
+".nmc-f{display:flex;gap:8px;padding:10px;border-top:1px solid var(--line,#e4e4e7)}.nmc-f textarea{flex:1;min-width:0;resize:none;height:44px;border:1px solid var(--line,#e4e4e7);border-radius:12px;padding:10px 12px;font:inherit;background:var(--bg,#fff);color:inherit}"
+".nmc-f button{border:0;border-radius:12px;background:#7D93FF;color:#0E1116;font:650 14px inherit;font-family:inherit;padding:0 16px;cursor:pointer}.nmc-f button:disabled{opacity:.5}"
+".nmc-e{font-size:12px;opacity:.7;padding:0 14px 10px;user-select:all}"
+"@media(prefers-reduced-motion:no-preference){.nmc-p:not([hidden]){animation:nmcin .25s ease-out}@keyframes nmcin{from{opacity:0;transform:translateY(10px)}}}";
var st=d.createElement("style");st.textContent=css;d.head.appendChild(st);
var btn=d.createElement("button");btn.type="button";btn.className="nmc-b";btn.setAttribute("aria-haspopup","dialog");
btn.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg><span></span>';btn.lastChild.textContent=T.open;
var p=d.createElement("div");p.className="nmc-p";p.hidden=true;p.setAttribute("role","dialog");p.setAttribute("aria-label",T.title);
p.innerHTML='<div class="nmc-h"><span class="nmc-dot"></span><div><b></b><small></small></div><button type="button" aria-label="">×</button></div><div class="nmc-m" aria-live="polite"></div><div class="nmc-c"></div><div class="nmc-e"></div><form class="nmc-f"><label for="nmc-q" style="position:absolute;left:-9999px"></label><textarea id="nmc-q" maxlength="2000"></textarea><button type="submit"></button></form>';
p.querySelector(".nmc-h b").textContent=T.title;p.querySelector(".nmc-h small").textContent=T.sub;p.querySelector(".nmc-h button").setAttribute("aria-label",T.close);
p.querySelector(".nmc-e").textContent=T.email;p.querySelector("label").textContent=T.ph;var ta=p.querySelector("textarea");ta.placeholder=T.ph;var sb=p.querySelector(".nmc-f button");sb.textContent=T.send;
d.body.appendChild(p);d.body.appendChild(btn);
var box=p.querySelector(".nmc-m"),chips=p.querySelector(".nmc-c"),hist=[];
try{hist=JSON.parse(sessionStorage.getItem("nm-chat")||"[]")||[];}catch(e){hist=[];}
function save(){try{sessionStorage.setItem("nm-chat",JSON.stringify(hist.slice(-16)));}catch(e){}}
function linkify(el,text){var re=/https:\\/\\/(?:www\\.)?novaemail\\.online[^\\s)]*/g,last=0,m;while((m=re.exec(text))){el.appendChild(d.createTextNode(text.slice(last,m.index)));var a=d.createElement("a");a.href=m[0].replace(/[.,]$/,"");a.textContent=T.more+" →";el.appendChild(a);last=m.index+m[0].length;}el.appendChild(d.createTextNode(text.slice(last)));}
function add(role,text,sources){var el=d.createElement("div");el.className=role==="user"?"u":"a";if(role==="user")el.textContent=text;else linkify(el,text);box.appendChild(el);
if(sources&&sources.length){var s=d.createElement("div");s.className="s";sources.forEach(function(x){var a=d.createElement("a");a.href=x.url;a.textContent=x.title.length>40?x.title.slice(0,38)+"…":x.title;s.appendChild(a);});box.appendChild(s);}
box.scrollTop=box.scrollHeight;return el;}
function render(){box.textContent="";add("assistant",T.hi);hist.forEach(function(m){add(m.role,m.content,m.sources);});chips.style.display=hist.length?"none":"flex";}
T.chips.forEach(function(c){var b=d.createElement("button");b.type="button";b.textContent=c;b.addEventListener("click",function(){ask(c);});chips.appendChild(b);});
var busy=false;
function ask(q){q=(q||"").trim();if(!q||busy)return;busy=true;sb.disabled=true;chips.style.display="none";
hist.push({role:"user",content:q});add("user",q);ta.value="";var wait=add("assistant",T.think);wait.style.opacity=".6";
fetch("/api/support/chat",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({lang:pt?"pt":"en",messages:hist.map(function(m){return{role:m.role,content:m.content};})})})
.then(function(r){return r.json();}).then(function(j){wait.remove();var t=(j&&j.reply)||T.err;hist.push({role:"assistant",content:t,sources:j&&j.sources});add("assistant",t,j&&j.sources);save();})
.catch(function(){wait.remove();add("assistant",T.err);})
.then(function(){busy=false;sb.disabled=false;ta.focus();});}
function open(){p.hidden=false;btn.setAttribute("aria-expanded","true");if(!box.childNodes.length)render();setTimeout(function(){ta.focus();},30);}
function close(){p.hidden=true;btn.setAttribute("aria-expanded","false");btn.focus();}
btn.addEventListener("click",function(){p.hidden?open():close();});
p.querySelector(".nmc-h button").addEventListener("click",close);
d.addEventListener("keydown",function(e){if(e.key==="Escape"&&!p.hidden)close();});
p.querySelector("form").addEventListener("submit",function(e){e.preventDefault();ask(ta.value);});
ta.addEventListener("keydown",function(e){if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();ask(ta.value);}});
[].slice.call(d.querySelectorAll("[data-open-chat]")).forEach(function(b){b.addEventListener("click",function(e){e.preventDefault();open();});});
})();`;
