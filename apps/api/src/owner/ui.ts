// Owner dashboard UI (served as /dashboard/app.js, same origin, no third-party code). Approved dark palette.

export const PANEL_CSS = `:root{color-scheme:dark;--bg:#0E1116;--card:#161A21;--card2:#1B2029;--fg:#EEF0F3;--mut:#9AA3B2;--line:#262C36;--acc:#7D93FF;--ok:#4CC796;--hi:#E8C25A;--bad:#FF7A7A}
*{box-sizing:border-box}html,body{margin:0;background:var(--bg);color:var(--fg);font:14px/1.5 "Instrument Sans",ui-sans-serif,system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
a{color:var(--acc)}.mut{color:var(--mut)}.pad{padding:24px}
.mono{font-family:"JetBrains Mono",ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px}
body.login{display:grid;place-items:center;min-height:100vh;padding:16px}
.login .card{width:100%;max-width:380px;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:28px;display:grid;gap:14px}
.brand{font-weight:700;font-size:18px;display:flex;gap:8px;align-items:center}.brand i{font-style:normal;color:var(--acc)}.brand span{color:var(--mut);font-weight:500;font-size:13px}
label{display:grid;gap:6px;color:var(--mut);font-size:13px}
input,select{background:#0B0E13;border:1px solid var(--line);color:var(--fg);border-radius:8px;padding:10px 12px;font:inherit}
button{background:var(--acc);color:#0E1116;border:0;border-radius:8px;padding:10px 14px;font:600 14px/1 inherit;cursor:pointer}
button.ghost{background:transparent;color:var(--fg);border:1px solid var(--line)}button:disabled{opacity:.5;cursor:default}
.err{color:var(--bad);margin:0}
header.top{position:sticky;top:0;z-index:5;background:rgba(14,17,22,.92);backdrop-filter:blur(8px);border-bottom:1px solid var(--line)}
.bar{max-width:1280px;margin:0 auto;padding:12px 16px;display:flex;gap:12px;align-items:center;flex-wrap:wrap}
.bar .brand{margin-right:auto}.live{display:inline-flex;gap:6px;align-items:center;color:var(--ok);font-weight:600}
.live:before{content:"";width:8px;height:8px;border-radius:50%;background:var(--ok);box-shadow:0 0 0 0 rgba(76,199,150,.6);animation:pulse 1.6s infinite}
@keyframes pulse{70%{box-shadow:0 0 0 8px rgba(76,199,150,0)}100%{box-shadow:0 0 0 0 rgba(76,199,150,0)}}
nav.tabs{max-width:1280px;margin:0 auto;padding:0 16px;display:flex;gap:4px;overflow-x:auto}
nav.tabs button{background:transparent;color:var(--mut);border-radius:0;border-bottom:2px solid transparent;padding:12px 10px;white-space:nowrap}
nav.tabs button.on{color:var(--fg);border-color:var(--acc)}
main{max-width:1280px;margin:0 auto;padding:20px 16px 60px;display:grid;gap:16px}
.kpis{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:12px}
.kpi{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:14px}
.kpi b{display:block;font:700 26px/1.1 "Bricolage Grotesque",inherit;margin-top:4px}.kpi small{color:var(--mut)}
.kpi.ok b{color:var(--ok)}.kpi.hi b{color:var(--hi)}.kpi.acc b{color:var(--acc)}
.grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:16px}
.box{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:16px;min-width:0}
.box h3{margin:0 0 12px;font:600 15px/1.3 inherit;display:flex;justify-content:space-between;gap:8px;align-items:center}
.box h3 small{color:var(--mut);font-weight:400}
.tw{overflow-x:auto}table{width:100%;border-collapse:collapse}
th,td{text-align:left;padding:8px 10px;border-bottom:1px solid var(--line);vertical-align:top;white-space:nowrap}
th{color:var(--mut);font-weight:500;font-size:12px;position:sticky;top:0;background:var(--card)}
td.wrap{white-space:normal;min-width:180px}tr.click{cursor:pointer}tr.click:hover td{background:var(--card2)}
.pill{display:inline-block;padding:2px 8px;border-radius:99px;font-size:12px;background:var(--card2);border:1px solid var(--line)}
.pill.ok{color:var(--ok);border-color:rgba(76,199,150,.4)}.pill.hi{color:var(--hi);border-color:rgba(232,194,90,.4)}.pill.bad{color:var(--bad);border-color:rgba(255,122,122,.4)}.pill.acc{color:var(--acc);border-color:rgba(125,147,255,.4)}
.hbar{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 10px;align-items:center}
.hbar .t{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.hbar .n{color:var(--mut);font-variant-numeric:tabular-nums}
.hbar .b{grid-column:1/-1;height:4px;background:var(--card2);border-radius:4px;margin-bottom:6px}.hbar .b i{display:block;height:100%;background:var(--acc);border-radius:4px}
.funnel{display:grid;gap:8px}.funnel .r{display:grid;grid-template-columns:200px 1fr 90px;gap:10px;align-items:center}
.funnel .r .b{height:26px;background:var(--card2);border-radius:6px;overflow:hidden}.funnel .r .b i{display:block;height:100%;background:linear-gradient(90deg,var(--acc),#5E75E8)}
@media(max-width:640px){.funnel .r{grid-template-columns:1fr 70px}.funnel .r .b{grid-column:1/-1;grid-row:2}}
svg.chart{width:100%;height:200px;display:block}
.feed{display:grid;gap:8px;max-height:420px;overflow:auto}.feed div{display:flex;gap:10px;align-items:baseline}.feed time{color:var(--mut);font-size:12px;min-width:92px}
.drawer{position:fixed;inset:0;background:rgba(0,0,0,.55);display:none;z-index:20}.drawer.on{display:block}
.drawer .in{position:absolute;right:0;top:0;bottom:0;width:min(560px,100%);background:var(--bg);border-left:1px solid var(--line);padding:20px;overflow:auto}
.tools{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.tools input{flex:1;min-width:200px}
.toast{position:fixed;bottom:20px;left:50%;transform:translateX(-50%);background:var(--card2);border:1px solid var(--line);padding:10px 16px;border-radius:10px;display:none;z-index:30}.toast.on{display:block}`;

export const PANEL_JS = `(function(){
"use strict";
var S={days:7,tab:"overview",d:null,q:""},app=document.getElementById("app");
function e(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function n(x){return Number(x||0).toLocaleString("pt-BR")}
function dt(t){if(!t)return"—";var d=new Date(Number(t));return d.toLocaleDateString("pt-BR",{day:"2-digit",month:"2-digit"})+" "+d.toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"})}
function ago(t){if(!t)return"—";var s=(Date.now()-Number(t))/1e3;if(s<60)return"agora";if(s<3600)return Math.floor(s/60)+" min";if(s<86400)return Math.floor(s/3600)+" h";return Math.floor(s/86400)+" d"}
function dur(ms){ms=Number(ms||0);if(!ms)return"—";var s=Math.round(ms/1e3);return s<60?s+"s":Math.floor(s/60)+"min "+(s%60)+"s"}
var FLAG={BR:"🇧🇷",US:"🇺🇸",PT:"🇵🇹",CA:"🇨🇦",GB:"🇬🇧",AU:"🇦🇺",ES:"🇪🇸",MX:"🇲🇽",AR:"🇦🇷",DE:"🇩🇪",FR:"🇫🇷",IT:"🇮🇹",IE:"🇮🇪",NZ:"🇳🇿",IN:"🇮🇳",CO:"🇨🇴",CL:"🇨🇱"};
function place(r){var p=[r.city,r.region,r.country].filter(Boolean);return p.length?(FLAG[r.country]||"")+" "+e(p.join(", ")):'<span class="mut">—</span>'}
var PLAN={free:"Sem plano",starter:"Starter",pro:"Pro",scale:"Scale",internal:"Interno"};
function toast(m){var t=document.querySelector(".toast");t.textContent=m;t.classList.add("on");setTimeout(function(){t.classList.remove("on")},3200)}
function load(){fetch("/dashboard/api/data?days="+S.days,{credentials:"same-origin"}).then(function(r){if(r.status===401){location.reload();throw 0}return r.json()}).then(function(d){S.d=d;draw()}).catch(function(){})}
function hbars(rows,key,lab){var max=Math.max.apply(null,rows.map(function(r){return r[key]}).concat([1]));if(!rows.length)return'<p class="mut">Sem dados ainda.</p>';
return'<div class="hbar">'+rows.map(function(r){return'<div class="t" title="'+e(lab(r,true))+'">'+lab(r)+'</div><div class="n">'+n(r[key])+'</div><div class="b"><i style="width:'+(100*r[key]/max).toFixed(1)+'%"></i></div>'}).join("")+"</div>"}
function chart(d){var day=d.days>1,buckets=day?d.days:24,step=day?864e5:36e5,pts=[];var m={};d.series.forEach(function(s){m[s.b]=s});for(var i=0;i<buckets;i++){var s=m[i]||{v:0,pv:0};pts.push({t:d.since+i*step,v:s.v,pv:s.pv})}
var W=800,H=200,P=28,max=Math.max.apply(null,pts.map(function(p){return p.pv}).concat([1])),bw=(W-P)/pts.length;
var bars=pts.map(function(p,i){var h=(H-P)*p.pv/max,hv=(H-P)*p.v/max,x=P+i*bw;return'<rect x="'+(x+1)+'" y="'+(H-P-h)+'" width="'+Math.max(bw-2,1)+'" height="'+h+'" fill="#262C36"><title>'+dt(p.t)+": "+p.pv+" páginas, "+p.v+' pessoas</title></rect><rect x="'+(x+bw*.2)+'" y="'+(H-P-hv)+'" width="'+Math.max(bw*.6,1)+'" height="'+hv+'" fill="#7D93FF" rx="2"><title>'+p.v+" pessoas</title></rect>"}).join("");
var lab=pts.map(function(p,i){if(pts.length>14&&i%Math.ceil(pts.length/10))return"";var d0=new Date(p.t);return'<text x="'+(P+i*bw+bw/2)+'" y="'+(H-8)+'" fill="#9AA3B2" font-size="11" text-anchor="middle">'+(day?d0.getDate()+"/"+(d0.getMonth()+1):d0.getHours()+"h")+"</text>"}).join("");
return'<svg class="chart" viewBox="0 0 '+W+" "+H+'" preserveAspectRatio="none"><text x="0" y="12" fill="#9AA3B2" font-size="11">'+max+"</text>"+bars+lab+"</svg>"}
var EV={code:["pediu código","acc"],signup:["criou conta","ok"],login:["entrou","acc"],checkout:["abriu checkout","hi"],paid:["PAGOU","ok"]};
function overview(d){var k=d.kpi,f=d.funnel,top=Math.max(f[0][1],1);
return'<div class="kpis">'+[["Pessoas no site agora",k.live,"ok"],["Visitantes",k.visitors,"acc"],["Páginas vistas",k.views,""],["Tempo médio na página",dur(k.avg_ms),""],["Rolagem média",k.avg_scroll+"%",""],["Pediram código",k.codes,""],["Não terminaram cadastro",k.incomplete,"hi"],["Contas novas",k.signups,"ok"],["Contas enviando e-mail",k.senders,"acc"],["Assinantes pagos",k.paying,"ok"],["Receita mensal (MRR)","US$ "+n(k.mrr),"ok"],["Pagamentos no período",k.paid,"ok"],["Checkout abandonado",k.abandoned,"hi"]].map(function(x){return'<div class="kpi '+x[2]+'"><small>'+x[0]+"</small><b>"+(typeof x[1]==="number"?n(x[1]):x[1])+"</b></div>"}).join("")+"</div>"+
'<div class="box"><h3>Visitas <small>barra azul = pessoas · cinza = páginas vistas</small></h3>'+chart(d)+"</div>"+
'<div class="grid2"><div class="box"><h3>Funil</h3><div class="funnel">'+f.map(function(r){return'<div class="r"><span>'+e(r[0])+'</span><div class="b"><i style="width:'+(100*r[1]/top).toFixed(1)+'%"></i></div><b>'+n(r[1])+' <small class="mut">'+(r[1]&&top?Math.round(100*r[1]/top)+"%":"")+"</small></b></div>"}).join("")+"</div></div>"+
'<div class="box"><h3>Acontecendo agora <small>cadastros, logins e pagamentos</small></h3><div class="feed">'+(d.feed.length?d.feed.map(function(x){var t=EV[x.kind]||[x.kind,""];return"<div><time>"+dt(x.ts)+'</time><span class="pill '+t[1]+'">'+t[0]+"</span><span>"+e(x.label||"")+'</span><span class="mut">'+e([x.city,x.country].filter(Boolean).join(", "))+"</span></div>"}).join(""):'<p class="mut">Nada ainda.</p>')+"</div></div></div>"+
'<div class="grid2"><div class="box"><h3>De onde vieram</h3>'+hbars(d.sources.slice(0,10),"n",function(r){return e(r.src)})+'</div><div class="box"><h3>Cidades</h3>'+hbars(d.cities.slice(0,10),"n",function(r,t){return t?[r.city,r.region,r.country].join(", "):place(r)})+"</div></div>"}
function filt(rows,keys){var q=S.q.toLowerCase();if(!q)return rows;return rows.filter(function(r){return keys.some(function(k){return String(r[k]||"").toLowerCase().indexOf(q)>=0})})}
function search(ph,csv){return'<div class="tools"><input id="q" placeholder="'+ph+'" value="'+e(S.q)+'">'+(csv?'<a href="/dashboard/clientes.csv"><button class="ghost">Baixar planilha (CSV)</button></a>':"")+"</div>"}
function visitors(d){var rows=filt(d.visitors,["city","country","source","landing","email","device","browser"]);
return'<div class="box"><h3>Visitantes <small>clique numa linha para ver tudo que a pessoa fez</small></h3>'+search("Buscar cidade, origem, página, e-mail…")+'<div class="tw"><table><thead><tr><th>Última vez</th><th>Quem</th><th>Cidade</th><th>Origem</th><th>Entrou por</th><th>Páginas</th><th>Cliques</th><th>Tempo</th><th>Rolagem</th><th>Aparelho</th></tr></thead><tbody>'+
rows.map(function(v){return'<tr class="click" data-vid="'+e(v.vid)+'"><td>'+ago(v.last)+"</td><td>"+(v.email?'<span class="pill ok">'+e(v.email)+"</span>":'<span class="mut">anônimo</span>')+"</td><td>"+place(v)+"</td><td>"+e(v.source||"(direto)")+(v.campaign?' <span class="pill">'+e(v.campaign)+"</span>":"")+'</td><td class="mono">'+e(v.landing||"")+"</td><td>"+n(v.views)+"</td><td>"+n(v.clicks)+"</td><td>"+dur(v.ms)+"</td><td>"+(v.scroll!=null?v.scroll+"%":"—")+"</td><td>"+e(v.device||"")+' <span class="mut">'+e((v.browser||"")+" · "+(v.os||""))+"</span></td></tr>"}).join("")+"</tbody></table></div></div>"}
function accounts(d){var rows=filt(d.accounts,["email","name","city","source","plan"]);
return'<div class="box"><h3>Cadastrados <small>'+n(d.accounts.length)+' contas</small></h3>'+search("Buscar e-mail, nome, cidade, origem, plano…",true)+'<div class="tw"><table><thead><tr><th>Criou em</th><th>Nome / e-mail</th><th>Plano</th><th>Último login</th><th>E-mails enviados</th><th>Domínios</th><th>Contatos</th><th>Cidade</th><th>Veio de</th><th>Entrou por</th></tr></thead><tbody>'+
rows.map(function(a){var pl=a.subscribed?'<span class="pill ok">'+e(PLAN[a.plan]||a.plan)+(a.interval==="year"?" · anual":"")+"</span>":a.plan==="internal"?'<span class="pill acc">Interno</span>':'<span class="pill">Sem plano</span>';
return"<tr"+(a.vid?' class="click" data-vid="'+e(a.vid)+'"':"")+"><td>"+dt(a.created_at)+'</td><td class="wrap"><b>'+e(a.name)+'</b><br><span class="mut">'+e(a.email)+"</span>"+(a.status!=="active"?' <span class="pill bad">'+e(a.status)+"</span>":"")+"</td><td>"+pl+"</td><td>"+ago(a.last_login)+"</td><td>"+n(a.sent_total)+(a.sent_range?' <small class="mut">('+n(a.sent_range)+" no período)</small>":"")+"</td><td>"+n(a.domains)+"</td><td>"+n(a.contacts)+"</td><td>"+place(a)+"</td><td>"+e(a.source||"—")+(a.campaign?' <span class="pill">'+e(a.campaign)+"</span>":"")+'</td><td class="mono">'+e(a.landing||"")+"</td></tr>"}).join("")+"</tbody></table></div></div>"}
function recovery(d){var ab=d.checkouts.filter(function(c){return c.status==="open"}),pd=d.checkouts.filter(function(c){return c.status==="paid"});
return'<div class="box"><h3>Checkout abandonado <small>abriu o pagamento e não pagou · o e-mail usa o layout aprovado</small></h3><div class="tw"><table><thead><tr><th>Quando</th><th>Quem</th><th>Plano</th><th>Lembrete</th><th></th></tr></thead><tbody>'+
(ab.length?ab.map(function(c){return"<tr><td>"+dt(c.created_at)+" <small class=mut>("+ago(c.created_at)+")</small></td><td><b>"+e(c.name||"")+"</b><br><span class=mut>"+e(c.email||"")+"</span></td><td>"+e(PLAN[c.plan]||c.plan)+" · "+(c.interval==="year"?"anual":"mensal")+"</td><td>"+(c.recovery_at?'<span class="pill ok">enviado '+ago(c.recovery_at)+"</span>":'<span class="mut">—</span>')+'</td><td><button data-rec="checkout" data-id="'+e(c.session_id)+'"'+(c.email?"":" disabled")+">"+(c.recovery_at?"Enviar de novo":"Enviar e-mail de recuperação")+"</button></td></tr>"}).join(""):'<tr><td colspan="5" class="mut">Ninguém abandonou o checkout.</td></tr>')+"</tbody></table></div></div>"+
'<div class="box"><h3>Não terminaram o cadastro <small>pediram o código de acesso e não entraram</small></h3><div class="tw"><table><thead><tr><th>Último pedido</th><th>E-mail</th><th>Tentativas</th><th>Cidade</th><th>Lembrete</th><th></th></tr></thead><tbody>'+
(d.attempts.length?d.attempts.map(function(s){return"<tr"+(s.vid?' class="click" data-vid="'+e(s.vid)+'"':"")+"><td>"+dt(s.last_at)+"</td><td>"+e(s.email)+"</td><td>"+n(s.tries)+"</td><td>"+place(s)+"</td><td>"+(s.reminder_at?'<span class="pill ok">enviado '+ago(s.reminder_at)+"</span>":'<span class="mut">—</span>')+'</td><td><button data-rec="signup" data-id="'+e(s.email)+'">'+(s.reminder_at?"Enviar de novo":"Enviar lembrete")+"</button></td></tr>"}).join(""):'<tr><td colspan="6" class="mut">Ninguém parou no meio do cadastro.</td></tr>')+"</tbody></table></div></div>"+
'<div class="box"><h3>Pagaram <small>'+n(pd.length)+'</small></h3><div class="tw"><table><thead><tr><th>Pagou em</th><th>Quem</th><th>Plano</th><th>Recuperado?</th></tr></thead><tbody>'+
(pd.length?pd.map(function(c){return"<tr><td>"+dt(c.paid_at)+"</td><td><b>"+e(c.name||"")+"</b><br><span class=mut>"+e(c.email||"")+"</span></td><td>"+e(PLAN[c.plan]||c.plan)+" · "+(c.interval==="year"?"anual":"mensal")+"</td><td>"+(c.recovery_at&&c.recovery_at<c.paid_at?'<span class="pill ok">sim, pelo e-mail</span>':"—")+"</td></tr>"}).join(""):'<tr><td colspan="4" class="mut">Nenhum pagamento ainda.</td></tr>')+"</tbody></table></div></div>"}
function content(d){return'<div class="grid2"><div class="box"><h3>Páginas mais vistas</h3><div class="tw"><table><thead><tr><th>Página</th><th>Vistas</th><th>Pessoas</th><th>Tempo médio</th></tr></thead><tbody>'+
d.pages.map(function(p){return'<tr><td class="mono"><a href="'+e(p.path)+'" target="_blank" rel="noopener">'+e(p.path)+"</a></td><td>"+n(p.views)+"</td><td>"+n(p.people)+"</td><td>"+dur(p.ms)+"</td></tr>"}).join("")+'</tbody></table></div></div><div class="box"><h3>Onde clicaram</h3><div class="tw"><table><thead><tr><th>Botão / link</th><th>Vai para</th><th>Cliques</th><th>Pessoas</th></tr></thead><tbody>'+
d.clicks.map(function(c){return'<tr><td class="wrap">'+e(c.label||"(sem texto)")+'</td><td class="mono">'+e(c.href||"")+"</td><td>"+n(c.n)+"</td><td>"+n(c.people)+"</td></tr>"}).join("")+"</tbody></table></div></div></div>"}
function origin(d){return'<div class="grid2"><div class="box"><h3>Origem (site, rede social, campanha)</h3>'+hbars(d.sources,"n",function(r){return e(r.src)})+'</div><div class="box"><h3>Cidades</h3>'+hbars(d.cities,"n",function(r,t){return t?[r.city,r.region,r.country].join(", "):place(r)})+'</div><div class="box"><h3>Aparelho</h3>'+hbars(d.devices,"n",function(r){return e({mobile:"Celular",desktop:"Computador",tablet:"Tablet"}[r.k]||r.k)})+'</div><div class="box"><h3>Navegador · sistema</h3>'+hbars(d.browsers,"n",function(r){return e(r.k)})+"</div></div>"}
var KIND={view:["viu","acc"],click:["clicou","hi"],leave:["saiu",""],code:["pediu código","acc"],signup:["criou conta","ok"],login:["entrou","acc"],checkout:["abriu checkout","hi"],paid:["PAGOU","ok"]};
function journey(vid){var dr=document.querySelector(".drawer"),inn=dr.querySelector(".in");inn.innerHTML='<p class="mut">Carregando…</p>';dr.classList.add("on");
fetch("/dashboard/api/visitor?vid="+encodeURIComponent(vid),{credentials:"same-origin"}).then(function(r){return r.json()}).then(function(j){var ev=j.events||[],f=ev[ev.length-1]||{};
inn.innerHTML='<div class="tools" style="justify-content:space-between"><h3 style="margin:0">Caminho da pessoa</h3><button class="ghost" data-close>Fechar</button></div><p class="mut">'+place(f)+" · "+e(f.device||"")+" "+e(f.browser||"")+'</p><div class="feed" style="max-height:none">'+
ev.map(function(x){var k=KIND[x.kind]||[x.kind,""];var info=x.kind==="view"?'<span class="mono">'+e(x.path)+"</span>"+(x.ref?' <span class="mut">vindo de '+e(x.ref)+"</span>":"")+(x.utm_source?' <span class="pill">'+e(x.utm_source)+(x.utm_campaign?" · "+e(x.utm_campaign):"")+"</span>":""):x.kind==="click"?"“"+e(x.label||"")+'” <span class="mono mut">'+e(x.href||"")+"</span>":x.kind==="leave"?'<span class="mono">'+e(x.path)+'</span> <span class="mut">'+dur(x.ms)+" · rolou "+(x.scroll||0)+"%</span>":e(x.label||"");
return"<div><time>"+dt(x.ts)+'</time><span class="pill '+k[1]+'">'+k[0]+"</span><span>"+info+"</span></div>"}).join("")+"</div>"})}
var TABS=[["overview","Visão geral"],["visitors","Visitantes"],["accounts","Cadastrados"],["recovery","Checkout e recuperação"],["content","Páginas e cliques"],["origin","Origem e cidades"]];
function draw(){var d=S.d;if(!d)return;var a=document.activeElement&&document.activeElement.id==="q",pos=a?document.activeElement.selectionStart:0;
var body={overview:overview,visitors:visitors,accounts:accounts,recovery:recovery,content:content,origin:origin}[S.tab](d);
app.innerHTML='<header class="top"><div class="bar"><div class="brand"><i>✉</i> NovaMail <span>painel do dono</span></div><span class="live">'+n(d.kpi.live)+' agora</span><select id="days">'+[[1,"Hoje (24 h)"],[7,"7 dias"],[30,"30 dias"],[90,"90 dias"],[365,"1 ano"]].map(function(o){return'<option value="'+o[0]+'"'+(S.days===o[0]?" selected":"")+">"+o[1]+"</option>"}).join("")+'</select><a href="/dashboard/logout"><button class="ghost">Sair</button></a></div><nav class="tabs">'+TABS.map(function(t){return'<button data-tab="'+t[0]+'" class="'+(S.tab===t[0]?"on":"")+'">'+t[1]+(t[0]==="recovery"&&d.kpi.abandoned?' <span class="pill hi">'+d.kpi.abandoned+"</span>":"")+"</button>"}).join("")+"</nav></header><main>"+body+'<p class="mut">Atualiza sozinho a cada 30 s · '+new Date(d.now).toLocaleTimeString("pt-BR")+' · cidade aproximada pela rede, sem guardar IP · suas visitas não contam.</p></main><div class="drawer"><div class="in"></div></div><div class="toast"></div>';
if(a){var q=document.getElementById("q");q.focus();q.setSelectionRange(pos,pos)}}
app.addEventListener("click",function(ev){var t=ev.target;
var tab=t.closest("[data-tab]");if(tab){S.tab=tab.getAttribute("data-tab");S.q="";draw();return}
if(t.closest("[data-close]")||t.classList.contains("drawer")){document.querySelector(".drawer").classList.remove("on");return}
var b=t.closest("[data-rec]");if(b){ev.stopPropagation();b.disabled=true;b.textContent="Enviando…";
fetch("/dashboard/api/recover",{method:"POST",credentials:"same-origin",headers:{"content-type":"application/json"},body:JSON.stringify({type:b.getAttribute("data-rec"),id:b.getAttribute("data-id")})}).then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error(j.error||"erro");toast("E-mail enviado.");load()})}).catch(function(x){toast("Não enviou: "+x.message);b.disabled=false;b.textContent="Tentar de novo"});return}
var row=t.closest("tr[data-vid]");if(row)journey(row.getAttribute("data-vid"))});
app.addEventListener("input",function(ev){if(ev.target.id==="q"){S.q=ev.target.value;draw()}});
app.addEventListener("change",function(ev){if(ev.target.id==="days"){S.days=Number(ev.target.value);load()}});
load();setInterval(function(){if(!document.querySelector(".drawer.on")&&document.visibilityState==="visible")load()},3e4);
})();`;
