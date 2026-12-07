// Public newsletter websites: novaemail.online/n/<slug>/... and customers' own domains.
// Server-rendered, zero JavaScript (CSP script-src 'none'), SEO/GEO ready (canonical, Open Graph,
// JSON-LD BlogPosting, RSS, sitemap). Only paid, active accounts are publicly visible.
import type { Env } from "../env";
import { planOf } from "../lib/plans";
import { excerpt } from "../lib/webpost";
import { INDEXNOW_KEY } from "../site/index";
import { postUrl, siteUrl, type PostRow, type PublicationRow } from "./publications";
import { parseMilestones, programFor, referralCount } from "../lib/growth";
import { recommendationsFor } from "./growth-public";
import { hit } from "./forms";
import { audienceStats, AD_LIMITS, addDays, kitStrings, openSlots, pct, recordAdPayment, reportUrl, slotPrice, sponsorSettings, takenDates, today, type BookingRow } from "../lib/ads";
import { downloadUrl, liveProducts, recordSessionById, tipSettings, type ProductRow } from "../lib/shop";
import { enclosureUrl, episodeUrl, feedToken, feedUrl, fmtDuration, isoDuration, liveEpisodes, livePodcast, notesHtml, podcastFor, podcastRss, readFeedToken, showInfo, type EpisodeRow } from "../lib/podcast";
import { C as CM, cLang, communityFor, memberOf, renderComments } from "../lib/community";
import { activeSubFor, applySubscription, creatorCall, liveTiers, money, payoutAccount, portalConfig, READER_COOKIE, readerFromCookie, readerToken, readReaderToken, SESSION_TTL, type PaidSubRow, type TierRow } from "../lib/monetize";

type Pub = PublicationRow & { plan: string; account_status: string };

const PAGE_SIZE = 12;

const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const xml = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]!);

const L = {
  en: { latest: "Latest editions", subscribe: "Subscribe", email: "Your email", read: "Read", older: "Older editions", newer: "Newer editions", links: "Links", home: "Home", notFound: "Page not found", notFoundText: "This page doesn't exist or was removed.", back: "Back to the newsletter", empty: "No editions published yet. Subscribe to get the first one.", more: "More editions", share: "Share", rss: "RSS", views: "views", powered: "Powered by", invited: "A friend invited you. Subscribe below — it's free.", hubTitle: "Your referral link", hubLead: "Share your link. When a friend subscribes and confirms the e-mail, it counts for you.", referrals: (n: number) => `${n} ${n === 1 ? "referral" : "referrals"}`, unlocked: "Unlocked", left: (n: number) => `${n} to go`, recs: "Recommendations", recsLead: "Newsletters we read and recommend.", visit: "Visit", hubFor: "Progress of" },
  "pt-BR": { latest: "Últimas edições", subscribe: "Assinar", email: "Seu e-mail", read: "Ler", older: "Edições anteriores", newer: "Edições mais novas", links: "Links", home: "Início", notFound: "Página não encontrada", notFoundText: "Esta página não existe ou foi removida.", back: "Voltar para a newsletter", empty: "Nenhuma edição publicada ainda. Assine para receber a primeira.", more: "Mais edições", share: "Compartilhar", rss: "RSS", views: "visualizações", powered: "Powered by", invited: "Um amigo convidou você. Assine abaixo — é grátis.", hubTitle: "Seu link de indicação", hubLead: "Compartilhe seu link. Quando um amigo assinar e confirmar o e-mail, conta para você.", referrals: (n: number) => `${n} ${n === 1 ? "indicação" : "indicações"}`, unlocked: "Liberado", left: (n: number) => `faltam ${n}`, recs: "Recomendações", recsLead: "Newsletters que lemos e recomendamos.", visit: "Visitar", hubFor: "Progresso de" },
  es: { latest: "Últimas ediciones", subscribe: "Suscribirme", email: "Tu correo", read: "Leer", older: "Ediciones anteriores", newer: "Ediciones más nuevas", links: "Enlaces", home: "Inicio", notFound: "Página no encontrada", notFoundText: "Esta página no existe o fue eliminada.", back: "Volver al boletín", empty: "Aún no hay ediciones publicadas. Suscríbete para recibir la primera.", more: "Más ediciones", share: "Compartir", rss: "RSS", views: "vistas", powered: "Powered by", invited: "Un amigo te invitó. Suscríbete abajo — es gratis.", hubTitle: "Tu enlace de referencia", hubLead: "Comparte tu enlace. Cuando un amigo se suscribe y confirma el correo, cuenta para ti.", referrals: (n: number) => `${n} ${n === 1 ? "referencia" : "referencias"}`, unlocked: "Desbloqueado", left: (n: number) => `faltan ${n}`, recs: "Recomendaciones", recsLead: "Boletines que leemos y recomendamos.", visit: "Visitar", hubFor: "Progreso de" },
} as const;
type Lang = keyof typeof L;

/** Shop and tips (phase 4b). */
const S = {
  en: { shop: "Shop", shopLead: (n: string) => `Digital products from ${n}. Pay once, get it by e-mail right away.`, buy: "Buy", details: "Details", tip: "Tip", tipTitle: (n: string) => `Support ${n}`, tipLead: "Enjoy this newsletter? Send a tip. Any amount helps keep it going.", other: "Other amount", send: "Send tip", thanks: "Thank you!", thanksProduct: "Payment confirmed. Your purchase is ready below, and the link is also in your e-mail.", download: "Download", open: "Open your purchase", thanksTip: "Your tip arrived. Thank you for supporting this newsletter!", pending: "Waiting for the payment", pendingText: "Pix and bank slips can take a little while. As soon as it's confirmed, you'll get an e-mail.", unavailable: "Payments are not available right now. Please try again later.", minTip: (v: string) => `The minimum tip is ${v}.`, delivery: { file: "Instant download", link: "Instant access by link" } as Record<string, string>, back: "Back to the shop" },
  "pt-BR": { shop: "Loja", shopLead: (n: string) => `Produtos digitais de ${n}. Pague uma vez e receba na hora por e-mail.`, buy: "Comprar", details: "Detalhes", tip: "Gorjeta", tipTitle: (n: string) => `Apoie ${n}`, tipLead: "Gosta desta newsletter? Mande uma gorjeta. Qualquer valor ajuda a mantê-la.", other: "Outro valor", send: "Enviar gorjeta", thanks: "Obrigado!", thanksProduct: "Pagamento confirmado. Sua compra está aqui embaixo, e o link também foi para o seu e-mail.", download: "Baixar", open: "Abrir sua compra", thanksTip: "Sua gorjeta chegou. Obrigado por apoiar esta newsletter!", pending: "Aguardando o pagamento", pendingText: "Pix e boleto podem levar um tempinho. Assim que confirmar, você recebe um e-mail.", unavailable: "Os pagamentos não estão disponíveis agora. Tente de novo mais tarde.", minTip: (v: string) => `A gorjeta mínima é ${v}.`, delivery: { file: "Download na hora", link: "Acesso na hora por link" } as Record<string, string>, back: "Voltar para a loja" },
  es: { shop: "Tienda", shopLead: (n: string) => `Productos digitales de ${n}. Paga una vez y recíbelo al instante por correo.`, buy: "Comprar", details: "Detalles", tip: "Propina", tipTitle: (n: string) => `Apoya a ${n}`, tipLead: "¿Te gusta este boletín? Envía una propina. Cualquier monto ayuda.", other: "Otro monto", send: "Enviar propina", thanks: "¡Gracias!", thanksProduct: "Pago confirmado. Tu compra está abajo, y el enlace también llegó a tu correo.", download: "Descargar", open: "Abrir tu compra", thanksTip: "Tu propina llegó. ¡Gracias por apoyar este boletín!", pending: "Esperando el pago", pendingText: "Algunos métodos de pago tardan un poco. Cuando se confirme, recibirás un correo.", unavailable: "Los pagos no están disponibles ahora. Inténtalo más tarde.", minTip: (v: string) => `La propina mínima es ${v}.`, delivery: { file: "Descarga inmediata", link: "Acceso inmediato por enlace" } as Record<string, string>, back: "Volver a la tienda" },
} as const;

/** Extra menu entries per request (shop / tip), so every page of the site shows them without threading flags. */
const NAV_EXTRA = new WeakMap<object, { shop: boolean; tip: boolean; sponsor?: boolean; podcast?: boolean; community?: boolean }>();

const M = {
  en: { upgrade: "Upgrade", plans: "Choose your plan", plansLead: "Support this newsletter and read every edition.", month: "month", year: "year", monthly: "Monthly", yearly: "Yearly", save: (n: number) => `save ${n}%`, trial: (n: number) => `${n}-day free trial`, choose: "Subscribe", paid: "Paid", lockedTitle: "This post is for paid subscribers", lockedText: "Subscribe to read the rest and every paid edition.", seePlans: "See the plans", have: "Already a paid subscriber?", signIn: "Sign in", loginTitle: "Sign in", loginLead: "Type the e-mail you used to subscribe. We'll send you a sign-in link.", sendLink: "Send me the link", account: "My subscription", signedAs: "Signed in as", manage: "Manage subscription (card, plan, cancel)", signOut: "Sign out", noSub: "No paid subscription for this e-mail.", renews: "Renews on", ends: "Ends on", trialEnds: "Free trial until", status: { trialing: "Free trial", active: "Active", past_due: "Payment pending", canceled: "Canceled", unpaid: "Unpaid", incomplete: "Incomplete", incomplete_expired: "Expired", paused: "Paused" } as Record<string, string>, welcome: "Welcome aboard!", welcomeText: "Your subscription is active. Paid posts open on this device; on another device, use “Sign in” with the same e-mail.", processing: "Payment received — we're finishing it", processingText: "It takes a few seconds. Refresh this page in a moment.", coupon: (c: string, off: string) => `Coupon ${c}: ${off} off`, unavailable: "Subscriptions are not available right now. Please try again later.", linkExpired: "This sign-in link has expired or was already used. Ask for a new one.", readPost: "Read the post" },
  "pt-BR": { upgrade: "Assinar", plans: "Escolha seu plano", plansLead: "Apoie esta newsletter e leia todas as edições.", month: "mês", year: "ano", monthly: "Mensal", yearly: "Anual", save: (n: number) => `economize ${n}%`, trial: (n: number) => `${n} dias grátis`, choose: "Assinar", paid: "Pago", lockedTitle: "Este post é para assinantes pagos", lockedText: "Assine para ler o resto e todas as edições pagas.", seePlans: "Ver os planos", have: "Já é assinante pago?", signIn: "Entrar", loginTitle: "Entrar", loginLead: "Digite o e-mail que você usou para assinar. Vamos mandar um link de acesso.", sendLink: "Enviar o link", account: "Minha assinatura", signedAs: "Conectado como", manage: "Gerenciar assinatura (cartão, plano, cancelar)", signOut: "Sair", noSub: "Nenhuma assinatura paga neste e-mail.", renews: "Renova em", ends: "Termina em", trialEnds: "Teste grátis até", status: { trialing: "Teste grátis", active: "Ativa", past_due: "Pagamento pendente", canceled: "Cancelada", unpaid: "Não paga", incomplete: "Incompleta", incomplete_expired: "Expirada", paused: "Pausada" } as Record<string, string>, welcome: "Boas-vindas!", welcomeText: "Sua assinatura está ativa. Os posts pagos já abrem neste aparelho; em outro, use “Entrar” com o mesmo e-mail.", processing: "Pagamento recebido — estamos finalizando", processingText: "Leva alguns segundos. Atualize esta página daqui a pouco.", coupon: (c: string, off: string) => `Cupom ${c}: ${off} de desconto`, unavailable: "As assinaturas não estão disponíveis agora. Tente de novo mais tarde.", linkExpired: "Este link de acesso expirou ou já foi usado. Peça um novo.", readPost: "Ler o post" },
  es: { upgrade: "Suscribirme", plans: "Elige tu plan", plansLead: "Apoya este boletín y lee todas las ediciones.", month: "mes", year: "año", monthly: "Mensual", yearly: "Anual", save: (n: number) => `ahorra ${n}%`, trial: (n: number) => `${n} días gratis`, choose: "Suscribirme", paid: "De pago", lockedTitle: "Este post es para suscriptores de pago", lockedText: "Suscríbete para leer el resto y todas las ediciones de pago.", seePlans: "Ver los planes", have: "¿Ya tienes suscripción de pago?", signIn: "Entrar", loginTitle: "Entrar", loginLead: "Escribe el correo con el que te suscribiste. Te enviaremos un enlace de acceso.", sendLink: "Enviar el enlace", account: "Mi suscripción", signedAs: "Conectado como", manage: "Gestionar suscripción (tarjeta, plan, cancelar)", signOut: "Salir", noSub: "No hay suscripción de pago con este correo.", renews: "Se renueva el", ends: "Termina el", trialEnds: "Prueba gratis hasta", status: { trialing: "Prueba gratis", active: "Activa", past_due: "Pago pendiente", canceled: "Cancelada", unpaid: "Impaga", incomplete: "Incompleta", incomplete_expired: "Expirada", paused: "Pausada" } as Record<string, string>, welcome: "¡Bienvenido!", welcomeText: "Tu suscripción está activa. Los posts de pago ya se abren en este dispositivo; en otro, usa “Entrar” con el mismo correo.", processing: "Pago recibido: lo estamos terminando", processingText: "Tarda unos segundos. Actualiza esta página en un momento.", coupon: (c: string, off: string) => `Cupón ${c}: ${off} de descuento`, unavailable: "Las suscripciones no están disponibles ahora. Inténtalo más tarde.", linkExpired: "Este enlace de acceso expiró o ya se usó. Pide uno nuevo.", readPost: "Leer el post" },
} as const;

/** Podcast (phase 6a). */
const P = {
  en: { podcast: "Podcast", lead: (n: string) => `Episodes of ${n}. Listen here or in your favourite podcast app.`, listenOn: "Listen on", rss: "RSS feed", empty: "No episodes yet.", episode: "Episode", season: "S", trailer: "Trailer", bonus: "Bonus", lockedTitle: "This episode is for paid subscribers", lockedText: "Subscribe to listen to this episode and every paid one, here and in your podcast app.", notes: "Show notes", more: "More episodes", all: "All episodes", privateTitle: "Your private podcast feed", privateLead: "Add this link to your podcast app to hear the paid episodes there too. Don't share it: it's tied to your subscription.", apple: "Open in Apple Podcasts", copy: "Other apps (Overcast, Pocket Casts, Castro…): copy the link and use “Add by URL”.", reset: "Create a new link (the old one stops working)", resetDone: "New link created. Replace the old one in your podcast app." },
  "pt-BR": { podcast: "Podcast", lead: (n: string) => `Episódios de ${n}. Ouça aqui ou no seu app de podcast preferido.`, listenOn: "Ouça no", rss: "Feed RSS", empty: "Nenhum episódio ainda.", episode: "Episódio", season: "T", trailer: "Trailer", bonus: "Bônus", lockedTitle: "Este episódio é para assinantes pagos", lockedText: "Assine para ouvir este episódio e todos os pagos, aqui e no seu app de podcast.", notes: "Notas do episódio", more: "Mais episódios", all: "Todos os episódios", privateTitle: "Seu feed privado do podcast", privateLead: "Adicione este link ao seu app de podcast para ouvir os episódios pagos também lá. Não compartilhe: ele está ligado à sua assinatura.", apple: "Abrir no Apple Podcasts", copy: "Outros apps (Overcast, Pocket Casts, Castro…): copie o link e use “Adicionar por URL”.", reset: "Criar um link novo (o antigo para de funcionar)", resetDone: "Link novo criado. Troque o antigo no seu app de podcast." },
  es: { podcast: "Podcast", lead: (n: string) => `Episodios de ${n}. Escucha aquí o en tu app de podcasts favorita.`, listenOn: "Escucha en", rss: "Feed RSS", empty: "Aún no hay episodios.", episode: "Episodio", season: "T", trailer: "Tráiler", bonus: "Extra", lockedTitle: "Este episodio es para suscriptores de pago", lockedText: "Suscríbete para escuchar este episodio y todos los de pago, aquí y en tu app de podcasts.", notes: "Notas del episodio", more: "Más episodios", all: "Todos los episodios", privateTitle: "Tu feed privado del podcast", privateLead: "Añade este enlace a tu app de podcasts para escuchar también allí los episodios de pago. No lo compartas: está ligado a tu suscripción.", apple: "Abrir en Apple Podcasts", copy: "Otras apps (Overcast, Pocket Casts, Castro…): copia el enlace y usa “Añadir por URL”.", reset: "Crear un enlace nuevo (el anterior deja de funcionar)", resetDone: "Enlace nuevo creado. Cambia el anterior en tu app de podcasts." },
} as const;

/** The first blocks of a paid post, shown to everyone (search engines included) before the paywall. */
function teaser(html: string) {
  if (!/<table\b/i.test(html)) {
    const ends = [...html.matchAll(/<\/(?:p|h2|h3|blockquote|ul|ol|figure)>/gi)];
    if (ends.length >= 2) {
      const cut = ends[Math.min(2, ends.length - 2)]!;
      return html.slice(0, cut.index! + cut[0].length);
    }
  }
  return `<p>${esc(excerpt(html, 420))}</p>`;
}

/** What anyone may see of a post: the whole thing, or only the open start of a paid one. */
const openHtml = (p: { access?: string | null; html: string }) => (p.access === "paid" ? teaser(p.html) : p.html);

const readerCookie = (base: string, token: string, maxAge: number) => `${READER_COOKIE}=${token}; Path=${base || "/"}; Max-Age=${Math.floor(maxAge / 1000)}; HttpOnly; Secure; SameSite=Lax`;
const langOf = (p: Pick<PublicationRow, "language">): Lang => (p.language in L ? (p.language as Lang) : "en");

const fmtDate = (ms: number | null, lang: Lang) => (ms ? new Intl.DateTimeFormat(lang, { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" }).format(new Date(ms)) : "");

/** Text colour that stays readable on the accent background. */
function onAccent(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return 0.299 * r + 0.587 * g + 0.114 * b > 160 ? "#09090b" : "#ffffff";
}

const css = (accent: string) => `:root{--fg:#18181b;--mut:#52525b;--bg:#ffffff;--soft:#f4f4f5;--line:#e4e4e7;--acc:${accent};--on:${onAccent(accent)}}
@media(prefers-color-scheme:dark){:root{--fg:#f4f4f5;--mut:#a1a1aa;--bg:#09090b;--soft:#18181b;--line:#27272a}}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}body{margin:0;background:var(--bg);color:var(--fg);font:17px/1.7 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}
a{color:inherit}.w{max-width:760px;margin:0 auto;padding:0 18px}
header.top{border-bottom:1px solid var(--line)}header.top .w{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 18px;flex-wrap:wrap}
.brand{display:flex;align-items:center;gap:10px;text-decoration:none;font-weight:750;font-size:18px;letter-spacing:-.01em}.brand img{width:34px;height:34px;border-radius:9px;object-fit:cover}
nav.top{display:flex;gap:16px;flex-wrap:wrap;font-size:15px;color:var(--mut)}nav.top a{text-decoration:none}nav.top a:hover{color:var(--fg)}
.btn{display:inline-block;background:var(--acc);color:var(--on);border:0;border-radius:10px;padding:11px 18px;font:inherit;font-weight:650;font-size:15px;text-decoration:none;cursor:pointer}
.hero{padding:48px 0 28px;text-align:center}.hero img.cover{width:100%;max-height:300px;object-fit:cover;border-radius:16px;margin-bottom:26px}
.hero h1{font-size:clamp(32px,6vw,48px);line-height:1.1;letter-spacing:-.03em;margin:0 0 12px}.hero p{color:var(--mut);font-size:19px;margin:0 auto 22px;max-width:580px}
form.sub{display:flex;gap:8px;max-width:460px;margin:0 auto;flex-wrap:wrap}form.sub input[type=email]{flex:1 1 220px;min-width:0;border:1px solid var(--line);background:var(--bg);color:var(--fg);border-radius:10px;padding:11px 14px;font:inherit;font-size:16px}
form.sub .hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}.legal{font-size:12.5px;color:var(--mut);margin:10px auto 0;max-width:460px}
.box{border:1px solid var(--line);border-radius:16px;padding:26px 20px;background:var(--soft);text-align:center;margin:40px 0}.box h2{margin:0 0 6px;font-size:22px}.box p{margin:0 0 16px;color:var(--mut)}
h2.sec{font-size:14px;text-transform:uppercase;letter-spacing:.08em;color:var(--mut);margin:34px 0 8px}
.list{display:grid;gap:4px}.item{display:grid;grid-template-columns:1fr auto;gap:16px;padding:18px 0;border-bottom:1px solid var(--line);text-decoration:none}.item:last-child{border-bottom:0}
.item h3{margin:0 0 4px;font-size:20px;line-height:1.3;letter-spacing:-.01em}.item p{margin:0;color:var(--mut);font-size:15.5px}.item small{color:var(--mut);font-size:13.5px}
.item img{width:120px;height:84px;object-fit:cover;border-radius:10px}@media(max-width:560px){.item{grid-template-columns:1fr}.item img{width:100%;height:auto;max-height:200px}}
.pager{display:flex;justify-content:space-between;gap:12px;margin:24px 0;font-size:15px}
article{padding:40px 0 8px}article header h1{font-size:clamp(30px,5.6vw,44px);line-height:1.12;letter-spacing:-.03em;margin:0 0 12px}article header p.sub{font-size:20px;color:var(--mut);margin:0 0 14px}
article header .meta{font-size:14px;color:var(--mut);margin-bottom:24px}article header img{width:100%;border-radius:14px;margin:0 0 26px}
.content{overflow-wrap:anywhere}.content img{max-width:100%;height:auto}.content table{max-width:100%!important}.content h2{font-size:26px;line-height:1.25;margin:34px 0 10px}.content h3{font-size:21px;margin:28px 0 8px}
.content blockquote{margin:22px 0;padding:4px 0 4px 18px;border-left:4px solid var(--acc);color:var(--mut)}.content figure{margin:22px 0}.content a{color:var(--acc)}
@media(prefers-color-scheme:dark){.content a{color:inherit}}
.mail{background:#f4f4f5;border-radius:14px;padding:8px 0;color:#18181b}
.share{display:flex;gap:10px;flex-wrap:wrap;font-size:14px;color:var(--mut);margin:26px 0}.share a{border:1px solid var(--line);border-radius:999px;padding:6px 12px;text-decoration:none}
.links{max-width:460px;margin:0 auto;display:grid;gap:12px;padding:8px 0 30px}.links a{display:block;text-align:center;border:1px solid var(--line);border-radius:14px;padding:15px;font-weight:650;text-decoration:none;background:var(--soft)}.links a:hover{border-color:var(--acc)}
footer.bot{border-top:1px solid var(--line);margin-top:48px}footer.bot .w{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:22px 18px;font-size:14px;color:var(--mut)}footer.bot a{text-decoration:none}
.badge{display:inline-flex;align-items:center;gap:6px}.badge b{color:var(--fg)}
.nf{text-align:center;padding:80px 0}`;

function shell(o: { pub: Pub; base: string; lang: Lang; title: string; description: string; canonical: string; body: string; image?: string | null; type?: string; jsonld?: unknown[]; noindex?: boolean; pages: { slug: string; title: string }[]; recs?: boolean; paid?: boolean; reader?: boolean }) {
  const t = L[o.lang];
  const links = JSON.parse(o.pub.links || "[]") as unknown[];
  const socials = JSON.parse(o.pub.socials || "{}") as Record<string, string>;
  const nav = [
    `<a href="${esc(o.base)}/">${t.home}</a>`,
    ...o.pages.map((p) => `<a href="${esc(o.base)}/${esc(p.slug)}">${esc(p.title)}</a>`),
    ...(links.length ? [`<a href="${esc(o.base)}/links">${t.links}</a>`] : []),
    ...(o.recs ? [`<a href="${esc(o.base)}/recommendations">${t.recs}</a>`] : []),
    ...(NAV_EXTRA.get(o.pub)?.podcast ? [`<a href="${esc(o.base)}/podcast">${P[o.lang].podcast}</a>`] : []),
    ...(NAV_EXTRA.get(o.pub)?.community ? [`<a href="${esc(o.base)}/community">${CM[cLang(o.lang)].community}</a>`] : []),
    ...(NAV_EXTRA.get(o.pub)?.shop ? [`<a href="${esc(o.base)}/shop">${S[o.lang].shop}</a>`] : []),
    ...(NAV_EXTRA.get(o.pub)?.tip ? [`<a href="${esc(o.base)}/tip">${S[o.lang].tip}</a>`] : []),
    ...(o.reader ? [`<a href="${esc(o.base)}/account">${M[o.lang].account}</a>`] : o.paid ? [`<a href="${esc(o.base)}/upgrade" style="color:var(--acc);font-weight:650">${M[o.lang].upgrade}</a>`] : []),
  ].join("");
  const socialHtml = Object.entries(socials)
    .filter(([, u]) => /^https:\/\//.test(u))
    .map(([k, u]) => `<a href="${esc(u)}" rel="me noopener">${esc(k === "x" ? "X" : k[0]!.toUpperCase() + k.slice(1))}</a>`)
    .join(" · ");
  const badge = planOf(o.pub.plan).whiteLabel
    ? ""
    : `<a class="badge" href="https://novaemail.online/?ref=site&utm_source=newsletter_site&utm_medium=badge">${t.powered} <b>NovaMail</b></a>`;
  const ld = (o.jsonld ?? []).map((j) => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, "\\u003c")}</script>`).join("");
  return `<!doctype html><html lang="${o.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(o.title)}</title><meta name="description" content="${esc(o.description)}"><link rel="canonical" href="${esc(o.canonical)}">
${o.noindex ? '<meta name="robots" content="noindex">' : ""}<meta property="og:site_name" content="${esc(o.pub.name)}"><meta property="og:title" content="${esc(o.title)}"><meta property="og:description" content="${esc(o.description)}"><meta property="og:url" content="${esc(o.canonical)}"><meta property="og:type" content="${o.type ?? "website"}">${o.image ? `<meta property="og:image" content="${esc(o.image)}"><meta name="twitter:card" content="summary_large_image">` : '<meta name="twitter:card" content="summary">'}
<link rel="alternate" type="application/rss+xml" title="${esc(o.pub.name)}" href="${esc(o.base)}/rss.xml">${o.pub.logo_url ? `<link rel="icon" href="${esc(o.pub.logo_url)}">` : ""}
<meta name="color-scheme" content="light dark"><style>${css(o.pub.accent)}</style>${ld}</head>
<body><header class="top"><div class="w"><a class="brand" href="${esc(o.base)}/">${o.pub.logo_url ? `<img src="${esc(o.pub.logo_url)}" alt="">` : ""}${esc(o.pub.name)}</a><nav class="top">${nav}</nav></div></header>
<main class="w">${o.body}</main>
<footer class="bot"><div class="w"><span>© ${new Date().getUTCFullYear()} ${esc(o.pub.name)}${socialHtml ? ` · ${socialHtml}` : ""} · <a href="${esc(o.base)}/rss.xml">${t.rss}</a>${NAV_EXTRA.get(o.pub)?.sponsor ? ` · <a href="${esc(o.base)}/sponsor">${esc(kitStrings(o.lang).advertise)}</a>` : ""}</span>${badge}</div></footer></body></html>`;
}

function subscribeForm(env: Env, pub: Pub, lang: Lang, ref?: string | null) {
  if (!pub.form_id) return "";
  const t = L[lang];
  const refInput = ref ? `<input type="hidden" name="ref" value="${esc(ref)}">` : "";
  const action = `${env.PUBLIC_URL.replace(/\/$/, "")}/f/${pub.form_id}/submit`;
  return `<form class="sub" method="post" action="${esc(action)}"><label class="hp" aria-hidden="true">Website<input type="text" name="website" tabindex="-1" autocomplete="off"></label><input type="hidden" name="t" value="${Date.now()}"><input type="hidden" name="page" value="${esc(siteUrl(env, pub))}">${refInput}<input type="email" name="email" required maxlength="200" placeholder="${esc(t.email)}" aria-label="${esc(t.email)}" autocomplete="email"><button class="btn" type="submit">${esc(t.subscribe)}</button></form>`;
}

function headers(env: Env, extra: Record<string, string> = {}) {
  const formOrigin = new URL(env.PUBLIC_URL).origin;
  return {
    "content-type": "text/html; charset=utf-8",
    "content-security-policy": `default-src 'none'; img-src https: data:; media-src https:; style-src 'unsafe-inline'; font-src https: data:; form-action 'self' ${formOrigin}; base-uri 'none'; frame-ancestors 'none'`,
    "x-content-type-options": "nosniff",
    "referrer-policy": "strict-origin-when-cross-origin",
    "cache-control": "public, max-age=60, s-maxage=120",
    ...extra,
  };
}

async function livePages(env: Env, pubId: string, now: number) {
  const r = await env.DB.prepare("SELECT slug, title FROM posts WHERE publication_id = ? AND kind = 'page' AND status = 'published' AND published_at <= ? ORDER BY published_at LIMIT 8").bind(pubId, now).all<{ slug: string; title: string }>();
  return r.results;
}

function notFound(env: Env, pub: Pub, base: string, lang: Lang, pages: { slug: string; title: string }[]) {
  const t = L[lang];
  return new Response(
    shell({ pub, base, lang, title: `${t.notFound} · ${pub.name}`, description: t.notFoundText, canonical: `${siteUrl(env, pub)}/`, noindex: true, pages, body: `<div class="nf"><h1>${t.notFound}</h1><p>${t.notFoundText}</p><p><a class="btn" href="${esc(base)}/">${t.back}</a></p></div>` }),
    { status: 404, headers: headers(env, { "cache-control": "no-store" }) },
  );
}

const isVisible = (p: Pub | null): p is Pub => !!p && p.status === "active" && p.account_status === "active" && planOf(p.plan).canSend;

const PUB_SQL = "SELECT p.*, a.plan AS plan, a.status AS account_status FROM publications p JOIN accounts a ON a.id = p.account_id";

export async function publicationByHost(env: Env, host: string): Promise<Pub | null> {
  const p = await env.DB.prepare(`${PUB_SQL} WHERE p.custom_domain = ? AND p.domain_status = 'active'`).bind(host.toLowerCase()).first<Pub>();
  return isVisible(p) ? p : null;
}

/**
 * Serves one publication. `base` is the public prefix ("" on a custom domain, "/n/<slug>" on
 * novaemail.online) and `rest` is the path after it.
 */
/** Crawlers, link previews and monitors don't count as views (and don't spend database writes). */
const BOT_UA = /bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|monitor|uptime|curl|wget|python|httpclient|headless|lighthouse|okhttp|go-http/i;

export async function renderPublication(env: Env, pub: Pub, base: string, rest: string, url: URL, req?: Request): Promise<Response> {
  const lang = langOf(pub);
  const t = L[lang];
  const now = Date.now();
  const root = siteUrl(env, pub);
  const pages = await livePages(env, pub.id, now);
  const path = rest.replace(/\/+$/, "") || "/";
  const recList = await recommendationsFor(env, pub.id).catch(() => []);
  const recs = recList.length > 0;
  // ?ref=<code>: someone shared their referral link. Keep the code on the sign-up forms of this visit.
  const refParam = (url.searchParams.get("ref") ?? "").toLowerCase();
  const ref = /^[a-z0-9]{4,16}$/.test(refParam) && (await env.DB.prepare("SELECT 1 AS x FROM referral_codes WHERE code = ? AND publication_id = ?").bind(refParam, pub.id).first()) ? refParam : null;
  // Paid newsletter: tiers are on sale once the creator's Stripe account can take payments.
  const pa = await payoutAccount(env, pub.account_id);
  const tiers = pa?.charges_enabled && pa.webhook_id ? await liveTiers(env, pub.id) : [];
  const paidOn = tiers.length > 0;
  const sellOn = !!(pa?.charges_enabled && pa.webhook_id);
  const products = sellOn ? await liveProducts(env, pub.id) : [];
  const tips = sellOn ? await tipSettings(env, pub.id) : null;
  const tipOn = !!tips?.enabled;
  const spons = sellOn ? await sponsorSettings(env, pub.id) : null;
  const sponsorOn = openSlots(spons).length > 0;
  const pod = await livePodcast(env, pub.id);
  const comm = await communityFor(env, pub.id);
  const commOn = !!comm?.enabled;
  NAV_EXTRA.set(pub, { shop: products.length > 0, tip: tipOn, sponsor: sponsorOn, podcast: !!pod, community: commOn });
  const reader = await readReaderToken(env, readerFromCookie(req), pub.id, "session");
  const m = M[lang];
  const invited = ref ? `<p class="invited" style="margin:0 0 14px;padding:10px 14px;border-radius:10px;background:var(--soft);font-weight:600">🎁 ${esc(t.invited)}</p>` : "";

  if (path === "/robots.txt") return new Response(`User-agent: *\nAllow: /\n\nSitemap: ${root}/sitemap.xml\n`, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } });
  if (path === `/${INDEXNOW_KEY}.txt`) return new Response(INDEXNOW_KEY, { headers: { "content-type": "text/plain; charset=utf-8" } });

  if (path === "/rss.xml" || path === "/feed") {
    const posts = await env.DB.prepare("SELECT * FROM posts WHERE publication_id = ? AND kind = 'post' AND status = 'published' AND published_at <= ? ORDER BY published_at DESC LIMIT 30").bind(pub.id, now).all<PostRow>();
    const items = posts.results
      .map((p) => {
        const link = postUrl(env, pub, p);
        return `<item><title>${xml(p.title)}</title><link>${xml(link)}</link><guid isPermaLink="true">${xml(link)}</guid><pubDate>${new Date(p.published_at!).toUTCString()}</pubDate><description>${xml(p.subtitle || excerpt(openHtml(p), 300))}</description><content:encoded><![CDATA[${(p.access === "paid" ? `${teaser(p.html)}<p><a href="${link}">${m.lockedTitle} →</a></p>` : p.html).replace(/]]>/g, "]]]]><![CDATA[>")}]]></content:encoded></item>`;
      })
      .join("");
    const body = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${xml(pub.name)}</title><link>${xml(root)}/</link><atom:link href="${xml(root)}/rss.xml" rel="self" type="application/rss+xml"/><description>${xml(pub.tagline || pub.description || pub.name)}</description><language>${xml(lang)}</language>${pub.logo_url ? `<image><url>${xml(pub.logo_url)}</url><title>${xml(pub.name)}</title><link>${xml(root)}/</link></image>` : ""}${items}</channel></rss>`;
    return new Response(body, { headers: { "content-type": "application/rss+xml; charset=utf-8", "cache-control": "public, max-age=300" } });
  }

  if (path === "/sitemap.xml") {
    const rows = await env.DB.prepare("SELECT kind, slug, published_at, updated_at FROM posts WHERE publication_id = ? AND status = 'published' AND published_at <= ? ORDER BY published_at DESC LIMIT 5000").bind(pub.id, now).all<Pick<PostRow, "kind" | "slug" | "published_at" | "updated_at">>();
    const urls = [`<url><loc>${xml(root)}/</loc></url>`, ...rows.results.map((p) => `<url><loc>${xml(postUrl(env, pub, p))}</loc><lastmod>${new Date(Math.max(p.updated_at, p.published_at ?? 0)).toISOString()}</lastmod></url>`)];
    if (JSON.parse(pub.links || "[]").length) urls.push(`<url><loc>${xml(root)}/links</loc></url>`);
    if (products.length) urls.push(`<url><loc>${xml(root)}/shop</loc></url>`, ...products.map((p) => `<url><loc>${xml(root)}/shop/${xml(p.id)}</loc><lastmod>${new Date(p.updated_at).toISOString()}</lastmod></url>`));
    if (tipOn) urls.push(`<url><loc>${xml(root)}/tip</loc></url>`);
    if (sponsorOn) urls.push(`<url><loc>${xml(root)}/sponsor</loc></url>`);
    if (commOn) urls.push(`<url><loc>${xml(root)}/community</loc></url>`);
    if (pod) urls.push(`<url><loc>${xml(root)}/podcast</loc></url>`, ...(await liveEpisodes(env, pub.id, { limit: 1000 })).map((e) => `<url><loc>${xml(episodeUrl(env, pub, e))}</loc><lastmod>${new Date(Math.max(e.updated_at, e.published_at ?? 0)).toISOString()}</lastmod></url>`));
    return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join("")}</urlset>`, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=300" } });
  }

  const publisher = { "@type": "Organization", name: pub.name, url: `${root}/`, ...(pub.logo_url ? { logo: pub.logo_url } : {}) };

  if (path === "/") {
    const page = Math.max(1, Math.min(1000, parseInt(url.searchParams.get("page") ?? "1", 10) || 1));
    const rows = await env.DB.prepare("SELECT * FROM posts WHERE publication_id = ? AND kind = 'post' AND status = 'published' AND published_at <= ? ORDER BY published_at DESC LIMIT ? OFFSET ?")
      .bind(pub.id, now, PAGE_SIZE + 1, (page - 1) * PAGE_SIZE)
      .all<PostRow>();
    const posts = rows.results.slice(0, PAGE_SIZE);
    const items = posts
      .map((p) => `<a class="item" href="${esc(base)}/p/${esc(p.slug)}"><div><h3>${p.access === "paid" ? `<span style="font-size:12px;vertical-align:middle;border:1px solid var(--acc);color:var(--acc);border-radius:99px;padding:1px 8px;margin-right:6px">🔒 ${esc(m.paid)}</span>` : ""}${esc(p.title)}</h3><p>${esc(p.subtitle || excerpt(openHtml(p), 170))}</p><small>${esc(fmtDate(p.published_at, lang))}</small></div>${p.cover_url ? `<img src="${esc(p.cover_url)}" alt="" loading="lazy">` : ""}</a>`)
      .join("");
    const pager = `<div class="pager"><span>${page > 1 ? `<a href="${esc(base)}/${page > 2 ? `?page=${page - 1}` : ""}">← ${t.newer}</a>` : ""}</span><span>${rows.results.length > PAGE_SIZE ? `<a href="${esc(base)}/?page=${page + 1}">${t.older} →</a>` : ""}</span></div>`;
    const hero =
      page === 1
        ? `<section class="hero">${pub.cover_url ? `<img class="cover" src="${esc(pub.cover_url)}" alt="">` : ""}<h1>${esc(pub.name)}</h1>${pub.tagline ? `<p>${esc(pub.tagline)}</p>` : ""}${invited}${subscribeForm(env, pub, lang, ref)}</section>`
        : "";
    const about = page === 1 && pub.description ? `<p style="color:var(--mut)">${esc(pub.description)}</p>` : "";
    const body = `${hero}${about}<h2 class="sec">${t.latest}</h2>${posts.length ? `<div class="list">${items}</div>` : `<p style="color:var(--mut)">${t.empty}</p>`}${pager}`;
    const desc = pub.tagline || pub.description || `${pub.name} newsletter`;
    const canonical = page > 1 ? `${root}/?page=${page}` : `${root}/`;
    return new Response(
      shell({
        pub,
        base,
        lang,
        pages,
        recs,
        paid: paidOn,
        reader: !!reader,
        body,
        title: page > 1 ? `${pub.name} · ${t.older} (${page})` : pub.tagline ? `${pub.name} — ${pub.tagline}` : pub.name,
        description: desc.slice(0, 160),
        canonical,
        image: pub.cover_url ?? pub.logo_url,
        jsonld: [{ "@context": "https://schema.org", "@type": "Blog", name: pub.name, description: desc, url: `${root}/`, inLanguage: lang, publisher, blogPost: posts.slice(0, 10).map((p) => ({ "@type": "BlogPosting", headline: p.title, url: postUrl(env, pub, p), datePublished: new Date(p.published_at!).toISOString() })) }],
      }),
      { headers: headers(env) },
    );
  }

  // Referral hub: the person's link, progress and rewards (private-ish: not indexed, not cached).
  const hubMatch = path.match(/^\/r\/([a-z0-9]{4,16})$/i);
  if (hubMatch) {
    const code = hubMatch[1]!.toLowerCase();
    const owner = await env.DB.prepare("SELECT email FROM referral_codes WHERE code = ? AND publication_id = ?").bind(code, pub.id).first<{ email: string }>();
    const program = owner ? await programFor(env, pub.id) : null;
    if (!owner || !program?.enabled) return notFound(env, pub, base, lang, pages);
    const n = await referralCount(env, pub, owner.email);
    const ms = parseMilestones(program.milestones);
    const link = `${root}/?ref=${code}`;
    const masked = owner.email.replace(/^(.)(.*)(@.*)$/, (_m, a: string, b: string, d: string) => `${a}${"•".repeat(Math.min(6, Math.max(2, b.length)))}${d}`);
    const shareText = encodeURIComponent(`${pub.name}${pub.tagline ? ` — ${pub.tagline}` : ""}`);
    const shareUrl = encodeURIComponent(link);
    const steps = ms
      .map((m) => {
        const done = n >= m.count;
        const pct = Math.min(100, Math.round((n / m.count) * 100));
        return `<div class="ms" style="border:1px solid var(--line);border-radius:12px;padding:14px;margin:10px 0${done ? ";border-color:var(--acc)" : ""}"><div style="display:flex;justify-content:space-between;gap:10px;align-items:baseline"><b>${esc(m.name)}</b><small style="color:var(--mut)">${done ? `✓ ${t.unlocked}` : `${esc(t.referrals(m.count))} · ${esc(t.left(m.count - n))}`}</small></div>${m.description ? `<p style="margin:6px 0 0;color:var(--mut);font-size:14px">${esc(m.description)}</p>` : ""}<div style="height:8px;border-radius:99px;background:var(--soft);margin-top:10px;overflow:hidden"><div style="height:100%;width:${pct}%;background:var(--acc)"></div></div></div>`;
      })
      .join("");
    const body = `<section class="hero"><h1>${esc(t.hubTitle)}</h1><p>${esc(t.hubLead)}</p></section><p style="color:var(--mut);font-size:14px;margin:0 0 6px">${esc(t.hubFor)} ${esc(masked)}</p><p style="font-size:28px;font-weight:800;margin:0 0 12px">${esc(t.referrals(n))}</p><input readonly value="${esc(link)}" aria-label="${esc(t.hubTitle)}" style="width:100%;box-sizing:border-box;padding:12px;border:1px solid var(--line);border-radius:10px;font:inherit;background:var(--soft);color:inherit"><div class="share"><span>${t.share}:</span><a href="https://wa.me/?text=${shareText}%20${shareUrl}" rel="noopener">WhatsApp</a><a href="https://x.com/intent/post?url=${shareUrl}&text=${shareText}" rel="noopener">X</a><a href="https://www.facebook.com/sharer/sharer.php?u=${shareUrl}" rel="noopener">Facebook</a><a href="https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}" rel="noopener">LinkedIn</a><a href="mailto:?subject=${shareText}&body=${shareUrl}">E-mail</a></div>${steps}`;
    return new Response(shell({ pub, base, lang, pages, recs, paid: paidOn, reader: !!reader, title: `${t.hubTitle} · ${pub.name}`, description: t.hubLead, canonical: `${root}/`, noindex: true, body }), { headers: headers(env, { "cache-control": "no-store" }) });
  }

  if (path === "/recommendations" && recs) {
    const cards = recList
      .map((r) => `<a class="item" href="${esc(siteUrl(env, r))}/" rel="noopener"><div><h3>${esc(r.name)}</h3><p>${esc(r.blurb || r.tagline || "")}</p><small>${esc(t.visit)} →</small></div>${r.logo_url ? `<img src="${esc(r.logo_url)}" alt="" loading="lazy" style="width:72px;height:72px;border-radius:16px;object-fit:cover">` : ""}</a>`)
      .join("");
    const body = `<section class="hero"><h1>${esc(t.recs)}</h1><p>${esc(t.recsLead)}</p></section><div class="list">${cards}</div>`;
    return new Response(shell({ pub, base, lang, pages, recs, paid: paidOn, reader: !!reader, title: `${t.recs} · ${pub.name}`, description: `${t.recsLead} ${pub.name}`.slice(0, 160), canonical: `${root}/recommendations`, body }), { headers: headers(env) });
  }

  // ---------------------------------------------------------------- community (phase 6b)
  if (path === "/community") {
    if (!commOn) return notFound(env, pub, base, lang, pages);
    const cz = CM[cLang(pub.language)];
    const rows = await env.DB.prepare("SELECT c.id, c.name, c.body, c.is_author, c.created_at, c.target_type, p.title AS post_title, p.slug AS post_slug, e.title AS ep_title, e.slug AS ep_slug FROM comments c LEFT JOIN posts p ON c.target_type = 'post' AND p.id = c.target_id AND p.status = 'published' LEFT JOIN episodes e ON c.target_type = 'episode' AND e.id = c.target_id AND e.status = 'published' WHERE c.publication_id = ? AND c.status = 'published' AND (p.id IS NOT NULL OR e.id IS NOT NULL) ORDER BY c.created_at DESC LIMIT 60").bind(pub.id).all<{ id: string; name: string; body: string; is_author: number; created_at: number; target_type: string; post_title: string | null; post_slug: string | null; ep_title: string | null; ep_slug: string | null }>();
    const items = rows.results
      .map((r) => {
        const href = r.target_type === "post" ? `${base}/p/${r.post_slug}#c-${r.id}` : `${base}/podcast/${r.ep_slug}#c-${r.id}`;
        return `<a class="item" href="${esc(href)}" style="grid-template-columns:1fr"><div><small><b style="color:var(--fg)">${esc(r.name)}</b>${r.is_author ? ` · ${esc(cz.author)}` : ""} ${esc(cz.on)} ${esc(r.post_title ?? r.ep_title)} · ${esc(fmtDate(r.created_at, lang))}</small><p style="margin-top:4px">${esc(r.body.length > 280 ? `${r.body.slice(0, 280)}…` : r.body)}</p></div></a>`;
      })
      .join("");
    const body = `<section class="hero" style="padding-bottom:10px"><h1>${esc(cz.community)}</h1><p>${esc(cz.lead(pub.name))}</p></section>${comm!.guidelines ? `<details style="margin:0 0 14px;color:var(--mut)"><summary>${esc(cz.guidelines)}</summary><p>${esc(comm!.guidelines).replace(/\n/g, "<br>")}</p></details>` : ""}${items ? `<div class="list">${items}</div>` : `<p style="color:var(--mut)">${esc(cz.none)}</p>`}`;
    return new Response(shell({ pub, base, lang, pages, recs, paid: paidOn, reader: !!reader, title: `${cz.community} · ${pub.name}`, description: cz.lead(pub.name).slice(0, 160), canonical: `${root}/community`, body }), { headers: headers(env) });
  }

  // ---------------------------------------------------------------- podcast (phase 6a)
  if (path === "/podcast.xml" || path === "/podcast" || path.startsWith("/podcast/")) {
    const pz = P[lang];
    const xmlHeaders = (cache: string) => ({ "content-type": "application/rss+xml; charset=utf-8", "cache-control": cache, "x-content-type-options": "nosniff" });
    if (path === "/podcast.xml") {
      const all = await podcastFor(env, pub.id);
      if (!all?.enabled) return notFound(env, pub, base, lang, pages);
      return new Response(podcastRss(env, pub, all, await liveEpisodes(env, pub.id, { freeOnly: true })), { headers: xmlHeaders("public, max-age=300") });
    }
    const feedMatch = path.match(/^\/podcast\/feed\/(pf_[A-Za-z0-9_-]{20,40})\.xml$/);
    if (feedMatch) {
      const all = await podcastFor(env, pub.id);
      const f = await readFeedToken(env, feedMatch[1]!);
      if (!all?.enabled || !f || f.publication_id !== pub.id) return new Response("Not found", { status: 404, headers: { "cache-control": "no-store" } });
      // Paid episodes only while the subscription is active; free ones stay so the feed never breaks.
      const paidOk = !!(await activeSubFor(env, pub.id, f.email));
      if (!f.last_used_at || now - f.last_used_at > 3_600_000) await env.DB.prepare("UPDATE podcast_feeds SET last_used_at = ? WHERE token = ?").bind(now, f.token).run();
      return new Response(podcastRss(env, pub, all, await liveEpisodes(env, pub.id, { freeOnly: !paidOk }), { token: f.token, email: f.email }), { headers: { ...xmlHeaders("private, no-store"), "x-robots-tag": "noindex" } });
    }
    if (!pod) return notFound(env, pub, base, lang, pages);
    const show = showInfo(pub, pod);
    const subbed = !!reader && !!(await activeSubFor(env, pub.id, reader));
    const token = subbed ? await feedToken(env, pub.id, reader!) : null;
    const player = (e: EpisodeRow) => (e.access === "paid" && !token ? "" : `<audio controls preload="none" src="${esc(enclosureUrl(env, e, e.access === "paid" ? token : null))}" style="width:100%;margin:10px 0 0"></audio>`);
    const meta = (e: EpisodeRow) => [e.episode_type === "trailer" ? pz.trailer : e.episode_type === "bonus" ? pz.bonus : e.number ? `${e.season ? `${pz.season}${e.season} · ` : ""}${pz.episode} ${e.number}` : "", fmtDuration(e.duration), fmtDate(e.published_at, lang)].filter(Boolean).join(" · ");
    const lock = (e: EpisodeRow) => (e.access === "paid" ? `<span style="font-size:12px;vertical-align:middle;border:1px solid var(--acc);color:var(--acc);border-radius:99px;padding:1px 8px;margin-right:6px">🔒 ${esc(m.paid)}</span>` : "");
    const series = { "@type": "PodcastSeries", name: show.title, url: `${root}/podcast`, webFeed: feedUrl(env, pub), ...(show.cover ? { image: show.cover } : {}) };
    if (path === "/podcast") {
      const eps = await liveEpisodes(env, pub.id);
      const links = JSON.parse(pod.links || "{}") as Record<string, string>;
      const names: Record<string, string> = { apple: "Apple Podcasts", spotify: "Spotify", youtube: "YouTube Music", amazon: "Amazon Music" };
      const chips = [...Object.entries(names).filter(([k]) => links[k]).map(([k, n]) => `<a href="${esc(links[k])}" rel="noopener">${esc(n)}</a>`), `<a href="${esc(feedUrl(env, pub))}">${esc(pz.rss)}</a>`].join("");
      const items = eps
        .map((e) => `<div class="item" style="grid-template-columns:1fr"><div><a href="${esc(base)}/podcast/${esc(e.slug)}" style="text-decoration:none"><h3>${lock(e)}${esc(e.title)}</h3></a><small>${esc(meta(e))}</small>${e.summary ? `<p style="margin-top:6px">${esc(e.summary)}</p>` : ""}${player(e)}</div></div>`)
        .join("");
      const body = `<section class="hero" style="padding-bottom:14px">${show.cover ? `<img src="${esc(show.cover)}" alt="" style="width:180px;height:180px;border-radius:22px;object-fit:cover;margin-bottom:18px">` : ""}<h1>${esc(show.title)}</h1><p>${esc(show.description.slice(0, 400))}</p><div class="share" style="justify-content:center"><span>${esc(pz.listenOn)}:</span>${chips}</div></section>${eps.length ? `<div class="list">${items}</div>` : `<p style="color:var(--mut)">${esc(pz.empty)}</p>`}`;
      const jsonld = [{ "@context": "https://schema.org", ...series, description: show.description, author: { "@type": "Person", name: show.author }, inLanguage: lang }];
      return new Response(shell({ pub, base, lang, pages, recs, paid: paidOn, reader: !!reader, title: `${show.title} · ${pz.podcast}`, description: pz.lead(pub.name).slice(0, 160), canonical: `${root}/podcast`, image: show.cover, jsonld, body }), { headers: headers(env, subbed ? { "cache-control": "private, no-store" } : {}) });
    }
    const epMatch = path.match(/^\/podcast\/([a-z0-9-]{1,80})$/);
    const e = epMatch ? await env.DB.prepare("SELECT * FROM episodes WHERE publication_id = ? AND slug = ? AND status = 'published' AND published_at <= ? AND (audio_key IS NOT NULL OR audio_url IS NOT NULL)").bind(pub.id, epMatch[1], now).first<EpisodeRow>() : null;
    if (!e) return notFound(env, pub, base, lang, pages);
    const url2 = episodeUrl(env, pub, e);
    const locked = e.access === "paid" && !token;
    const wall = `<div class="box paywall"><h2>🔒 ${esc(pz.lockedTitle)}</h2><p>${esc(pz.lockedText)}</p>${paidOn ? `<a class="btn" href="${esc(base)}/upgrade">${esc(m.seePlans)}</a>` : ""}<p style="margin:14px 0 0;font-size:15px">${esc(m.have)} <a href="${esc(base)}/login?next=${esc(encodeURIComponent(`/podcast/${e.slug}`))}">${esc(m.signIn)}</a></p></div>`;
    const cover = e.cover_url || show.cover;
    const others = (await liveEpisodes(env, pub.id, { limit: 4 })).filter((x) => x.id !== e.id).slice(0, 3);
    const more = others.length ? `<h2 class="sec">${esc(pz.more)}</h2><div class="list">${others.map((x) => `<a class="item" href="${esc(base)}/podcast/${esc(x.slug)}"><div><h3>${lock(x)}${esc(x.title)}</h3><small>${esc(meta(x))}</small></div></a>`).join("")}</div><p><a href="${esc(base)}/podcast">${esc(pz.all)} →</a></p>` : "";
    const subBox = pub.form_id ? `<div class="box"><h2>${esc(pub.name)}</h2>${pub.tagline ? `<p>${esc(pub.tagline)}</p>` : ""}${subscribeForm(env, pub, lang, ref)}</div>` : "";
    const shareUrl = encodeURIComponent(url2);
    const shareText = encodeURIComponent(e.title);
    const share = `<div class="share"><span>${t.share}:</span><a href="https://wa.me/?text=${shareText}%20${shareUrl}" rel="noopener">WhatsApp</a><a href="https://x.com/intent/post?url=${shareUrl}&text=${shareText}" rel="noopener">X</a><a href="https://www.facebook.com/sharer/sharer.php?u=${shareUrl}" rel="noopener">Facebook</a><a href="https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}" rel="noopener">LinkedIn</a></div>`;
    const notes = notesHtml(e.notes);
    const commentsHtml = commOn && !locked ? await renderComments(env, pub, comm!, { type: "episode", id: e.id, title: e.title, path: `/podcast/${e.slug}`, paid: e.access === "paid" }, reader, base, url.searchParams.get("c")) : "";
    const body = `<article><header>${cover ? `<img src="${esc(cover)}" alt="" style="width:160px;height:160px;border-radius:20px;object-fit:cover">` : ""}<div class="meta" style="margin-bottom:8px">🎧 <a href="${esc(base)}/podcast">${esc(show.title)}</a> · ${esc(meta(e))}</div><h1>${lock(e)}${esc(e.title)}</h1>${e.summary ? `<p class="sub">${esc(e.summary)}</p>` : ""}</header>${locked ? wall : player(e)}${notes ? `<h2 class="sec">${esc(pz.notes)}</h2><div class="content">${notes}</div>` : ""}</article>${share}${commentsHtml}${subBox}${more}`;
    const description = (e.summary || e.notes || show.description).replace(/\s+/g, " ").slice(0, 170);
    const jsonld = [
      { "@context": "https://schema.org", "@type": "PodcastEpisode", name: e.title, description, url: url2, datePublished: new Date(e.published_at!).toISOString(), inLanguage: lang, ...(e.number ? { episodeNumber: e.number } : {}), ...(isoDuration(e.duration) ? { timeRequired: isoDuration(e.duration) } : {}), ...(cover ? { image: cover } : {}), ...(e.access === "paid" ? { isAccessibleForFree: false } : { associatedMedia: { "@type": "MediaObject", contentUrl: enclosureUrl(env, e), encodingFormat: e.audio_type ?? "audio/mpeg" } }), partOfSeries: series },
      { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: pub.name, item: `${root}/` }, { "@type": "ListItem", position: 2, name: pz.podcast, item: `${root}/podcast` }, { "@type": "ListItem", position: 3, name: e.title, item: url2 }] },
    ];
    return new Response(shell({ pub, base, lang, pages, recs, paid: paidOn, reader: !!reader, title: `${e.title} · ${show.title}`.slice(0, 120), description, canonical: url2, image: cover, type: "article", jsonld, body }), { headers: headers(env, e.access === "paid" || subbed || (commentsHtml && reader) || url.searchParams.has("c") ? { "cache-control": "private, no-store" } : {}) });
  }

  // ----- paid newsletter: plans, checkout, welcome, reader sign-in and account -----
  // These open payment sessions or set cookies: only a real GET (a HEAD or prefetch must not).
  if (req && req.method !== "GET" && /^\/(subscribe|welcome|auth|logout|account|buy|tip\/pay|thanks|sponsor\/thanks)(\/|$)/.test(path)) return new Response(null, { status: 405, headers: { allow: "GET" } });
  const page = (title: string, bodyHtml: string, extra: Record<string, string> = {}, status = 200) =>
    new Response(shell({ pub, base, lang, pages, recs, paid: paidOn, reader: !!reader, title: `${title} · ${pub.name}`, description: m.plansLead, canonical: `${root}/upgrade`, noindex: true, body: bodyHtml }), { status, headers: headers(env, { "cache-control": "no-store", ...extra }) });
  const note = (title: string, text: string, link?: [string, string]) => page(title, `<section class="hero"><h1>${esc(title)}</h1><p>${esc(text)}</p>${link ? `<p><a class="btn" href="${esc(link[0])}">${esc(link[1])}</a></p>` : ""}</section>`);

  if (path === "/upgrade") {
    if (!paidOn) return notFound(env, pub, base, lang, pages);
    const code = (url.searchParams.get("coupon") ?? "").toUpperCase();
    const cpn = /^[A-Z0-9_-]{3,30}$/.test(code) ? await env.DB.prepare("SELECT code, percent_off, amount_off_cents, currency FROM paid_coupons WHERE publication_id = ? AND code = ? AND active = 1 AND (expires_at IS NULL OR expires_at > ?)").bind(pub.id, code, now).first<{ code: string; percent_off: number | null; amount_off_cents: number | null; currency: string | null }>() : null;
    const q = cpn ? `&coupon=${encodeURIComponent(cpn.code)}` : "";
    const per = (i: "month" | "year") => (i === "month" ? m.month : m.year);
    const cards = tiers
      .map((t: TierRow) => {
        const opts: ["month" | "year", number][] = [];
        if (t.monthly_cents) opts.push(["month", t.monthly_cents]);
        if (t.yearly_cents) opts.push(["year", t.yearly_cents]);
        const saving = t.monthly_cents && t.yearly_cents ? Math.round((1 - t.yearly_cents / (t.monthly_cents * 12)) * 100) : 0;
        const benefits = (JSON.parse(t.benefits || "[]") as string[]).map((b) => `<li>${esc(b)}</li>`).join("");
        const buttons = opts
          .map(([i, cents]) => `<a class="btn" style="display:block;margin-top:10px;text-align:center" href="${esc(base)}/subscribe/${esc(t.id)}?interval=${i}${q}" rel="nofollow">${esc(m.choose)} · ${esc(money(cents, t.currency, lang))}/${esc(per(i))}${i === "year" && saving > 0 ? ` (${esc(m.save(saving))})` : ""}</a>`)
          .join("");
        return `<div style="border:1px solid var(--line);border-radius:16px;padding:22px;margin:14px 0;text-align:left"><h2 style="margin:0 0 4px;font-size:22px">${esc(t.name)}</h2>${t.description ? `<p style="margin:0 0 10px;color:var(--mut)">${esc(t.description)}</p>` : ""}${t.trial_days ? `<p style="margin:0 0 8px;font-weight:650;color:var(--acc)">🎁 ${esc(m.trial(t.trial_days))}</p>` : ""}${benefits ? `<ul style="margin:8px 0 6px;padding-left:20px">${benefits}</ul>` : ""}${buttons}</div>`;
      })
      .join("");
    const off = cpn ? (cpn.percent_off ? `${cpn.percent_off}%` : money(cpn.amount_off_cents ?? 0, cpn.currency ?? "usd", lang)) : "";
    const body = `<section class="hero" style="padding-bottom:8px"><h1>${esc(m.plans)}</h1><p>${esc(m.plansLead)}</p>${cpn ? `<p style="display:inline-block;padding:8px 14px;border-radius:10px;background:var(--soft);font-weight:650">🏷️ ${esc(m.coupon(cpn.code, off))}</p>` : ""}</section>${cards}<p style="text-align:center;color:var(--mut)">${esc(m.have)} <a href="${esc(base)}/login">${esc(m.signIn)}</a></p>`;
    return new Response(shell({ pub, base, lang, pages, recs, paid: paidOn, reader: !!reader, title: `${m.plans} · ${pub.name}`, description: `${m.plansLead} ${pub.name}`.slice(0, 160), canonical: `${root}/upgrade`, body }), { headers: headers(env, { "cache-control": "no-store" }) });
  }

  const subMatch = path.match(/^\/subscribe\/(tier_[A-Za-z0-9_-]{6,40})$/);
  if (subMatch) {
    const tier = tiers.find((t) => t.id === subMatch[1]);
    const interval = url.searchParams.get("interval") === "year" ? "year" : "month";
    const price = tier ? (interval === "year" ? tier.stripe_price_year : tier.stripe_price_month) : null;
    if (!pa || !tier || !price) return notFound(env, pub, base, lang, pages);
    const ip = req?.headers.get("cf-connecting-ip") ?? "0.0.0.0";
    if (BOT_UA.test(req?.headers.get("user-agent") ?? "") || !(await hit(env, `checkout-ip:${ip}`, 20))) return note(m.plans, m.unavailable, [`${base}/upgrade`, m.seePlans]);
    const code = (url.searchParams.get("coupon") ?? "").toUpperCase();
    const promo = /^[A-Z0-9_-]{3,30}$/.test(code) ? await env.DB.prepare("SELECT stripe_promo FROM paid_coupons WHERE publication_id = ? AND code = ? AND active = 1 AND (expires_at IS NULL OR expires_at > ?)").bind(pub.id, code, now).first<{ stripe_promo: string }>() : null;
    try {
      const session = await creatorCall<{ url: string }>(env, pa, "POST", "/v1/checkout/sessions", {
        body: {
          mode: "subscription",
          "line_items[0][price]": price,
          "line_items[0][quantity]": 1,
          success_url: `${root}/welcome?session_id={CHECKOUT_SESSION_ID}`,
          cancel_url: `${root}/upgrade`,
          customer_email: reader ?? undefined,
          locale: lang === "pt-BR" ? "pt-BR" : lang === "es" ? "es" : "en",
          "metadata[nm_pub]": pub.id,
          "metadata[nm_tier]": tier.id,
          "subscription_data[metadata][nm_pub]": pub.id,
          "subscription_data[metadata][nm_tier]": tier.id,
          "subscription_data[trial_period_days]": tier.trial_days || undefined,
          ...(promo?.stripe_promo ? { "discounts[0][promotion_code]": promo.stripe_promo } : { allow_promotion_codes: "true" }),
        },
      });
      return new Response(null, { status: 303, headers: { location: session.url, "cache-control": "no-store" } });
    } catch (e) {
      console.log(JSON.stringify({ level: "warn", checkout: String(e).slice(0, 300), pub: pub.id }));
      return note(m.plans, m.unavailable, [`${base}/upgrade`, m.seePlans]);
    }
  }

  if (path === "/welcome") {
    const sid = url.searchParams.get("session_id") ?? "";
    if (!pa || !/^cs_[A-Za-z0-9_]{8,200}$/.test(sid)) return notFound(env, pub, base, lang, pages);
    try {
      const s = await creatorCall<{ status: string; subscription: string | null; customer_details?: { email?: string }; metadata?: Record<string, string> }>(env, pa, "GET", `/v1/checkout/sessions/${sid}`);
      if (s.metadata?.nm_pub !== pub.id) return notFound(env, pub, base, lang, pages);
      if (s.status !== "complete" || !s.subscription) return note(m.processing, m.processingText);
      // Don't wait for the webhook: the reader should get in right now.
      const sub = await creatorCall(env, pa, "GET", `/v1/subscriptions/${s.subscription}`);
      const email = await applySubscription(env, pa, sub, s.customer_details?.email ?? null);
      if (!email) return note(m.processing, m.processingText);
      const token = await readerToken(env, { p: pub.id, e: email, k: "session" }, SESSION_TTL);
      return page(m.welcome, `<section class="hero"><h1>🎉 ${esc(m.welcome)}</h1><p>${esc(m.welcomeText)}</p><p><a class="btn" href="${esc(base)}/">${esc(pub.name)}</a></p></section>`, { "set-cookie": readerCookie(base, token, SESSION_TTL) });
    } catch (e) {
      console.log(JSON.stringify({ level: "warn", welcome: String(e).slice(0, 300), pub: pub.id }));
      return note(m.processing, m.processingText);
    }
  }

  if (path === "/login") {
    const next = url.searchParams.get("next") ?? "";
    const action = `${env.PUBLIC_URL.replace(/\/$/, "")}/g/reader/login/${pub.id}`;
    return page(m.loginTitle, `<section class="hero"><h1>${esc(m.loginTitle)}</h1><p>${esc(m.loginLead)}</p><form class="sub" method="post" action="${esc(action)}"><input type="hidden" name="next" value="${esc(/^\/[A-Za-z0-9/_-]{0,200}$/.test(next) ? next : "")}"><input type="email" name="email" required maxlength="200" placeholder="${esc(t.email)}" aria-label="${esc(t.email)}" autocomplete="email"><button class="btn" type="submit">${esc(m.sendLink)}</button></form></section>`);
  }

  if (path === "/auth") {
    const email = await readReaderToken(env, url.searchParams.get("t"), pub.id, "login");
    if (!email) return note(m.loginTitle, m.linkExpired, [`${base}/login`, m.signIn]);
    const token = await readerToken(env, { p: pub.id, e: email, k: "session" }, SESSION_TTL);
    const next = url.searchParams.get("next") ?? "";
    const to = /^\/[A-Za-z0-9/_-]{0,200}$/.test(next) ? `${base}${next}` : `${base}/account`;
    return new Response(null, { status: 303, headers: { location: to, "set-cookie": readerCookie(base, token, SESSION_TTL), "cache-control": "no-store", "referrer-policy": "no-referrer" } });
  }

  if (path === "/logout") return new Response(null, { status: 303, headers: { location: `${base}/`, "set-cookie": readerCookie(base, "", 0), "cache-control": "no-store" } });

  if (path === "/account" || path === "/account/portal") {
    if (!reader) return new Response(null, { status: 303, headers: { location: `${base}/login?next=/account`, "cache-control": "no-store" } });
    const subs = await env.DB.prepare("SELECT s.*, t.name AS tier_name FROM paid_subscriptions s LEFT JOIN paid_tiers t ON t.id = s.tier_id WHERE s.publication_id = ? AND s.email = ? ORDER BY s.created_at DESC LIMIT 10").bind(pub.id, reader).all<PaidSubRow & { tier_name: string | null }>();
    if (path === "/account/portal") {
      const customer = subs.results.find((x) => x.stripe_customer)?.stripe_customer;
      if (!pa || !customer) return note(m.account, m.noSub, [`${base}/upgrade`, m.seePlans]);
      try {
        const portal = await creatorCall<{ url: string }>(env, pa, "POST", "/v1/billing_portal/sessions", { body: { customer, return_url: `${root}/account`, configuration: await portalConfig(env, pa), locale: lang === "pt-BR" ? "pt-BR" : lang === "es" ? "es" : "en" } });
        return new Response(null, { status: 303, headers: { location: portal.url, "cache-control": "no-store" } });
      } catch (e) {
        console.log(JSON.stringify({ level: "warn", portal: String(e).slice(0, 300), pub: pub.id }));
        return note(m.account, m.unavailable);
      }
    }
    const day = (ms: number | null) => (ms ? fmtDate(ms, lang) : "");
    const rows = subs.results
      .map((x) => {
        const when = x.status === "trialing" && x.trial_end ? `${m.trialEnds} ${day(x.trial_end)}` : x.cancel_at_period_end || x.status === "canceled" ? `${m.ends} ${day(x.current_period_end)}` : x.current_period_end ? `${m.renews} ${day(x.current_period_end)}` : "";
        return `<div style="border:1px solid var(--line);border-radius:14px;padding:16px;margin:10px 0"><b>${esc(x.tier_name ?? pub.name)}</b> · ${esc(m.status[x.status] ?? x.status)}<div style="color:var(--mut);font-size:15px">${esc(money(x.amount_cents, x.currency ?? "usd", lang))}/${esc(x.interval === "year" ? m.year : m.month)}${when ? ` · ${esc(when)}` : ""}</div></div>`;
      })
      .join("");
    let podBlock = "";
    if (pod && (await activeSubFor(env, pub.id, reader))) {
      const pz = P[lang];
      const feed = feedUrl(env, pub, await feedToken(env, pub.id, reader));
      const act = await readerToken(env, { p: pub.id, e: reader, k: "action" }, 3_600_000);
      podBlock = `<div id="podcast" class="box" style="text-align:left"><h2>🎧 ${esc(pz.privateTitle)}</h2><p>${esc(pz.privateLead)}</p>${url.searchParams.get("feed") === "new" ? `<p style="font-weight:650;color:var(--acc)">✓ ${esc(pz.resetDone)}</p>` : ""}<input readonly value="${esc(feed)}" aria-label="${esc(pz.privateTitle)}" style="width:100%;box-sizing:border-box;padding:12px;border:1px solid var(--line);border-radius:10px;font:inherit;font-size:14px;background:var(--bg);color:inherit"><p style="margin:14px 0 6px"><a class="btn" href="podcast://${esc(feed.replace(/^https:\/\//, ""))}">${esc(pz.apple)}</a></p><p style="font-size:14px">${esc(pz.copy)}</p><form method="post" action="${esc(env.PUBLIC_URL.replace(/\/$/, ""))}/g/pod-feed/reset/${esc(pub.id)}" style="margin:0"><input type="hidden" name="t" value="${esc(act)}"><button type="submit" style="background:none;border:0;padding:0;color:var(--mut);text-decoration:underline;cursor:pointer;font:inherit;font-size:14px">${esc(pz.reset)}</button></form></div>`;
    }
    let commBlock = "";
    if (commOn) {
      const cz = CM[cLang(pub.language)];
      const me = await memberOf(env, pub.id, reader);
      const act = await readerToken(env, { p: pub.id, e: reader, k: "action" }, 3_600_000);
      commBlock = `<div id="community" class="box" style="text-align:left"><h2>💬 ${esc(cz.profile)}</h2>${url.searchParams.get("profile") === "saved" ? `<p style="font-weight:650;color:var(--acc)">✓ ${esc(cz.saved)}</p>` : ""}<form method="post" action="${esc(env.PUBLIC_URL.replace(/\/$/, ""))}/g/community/${esc(pub.id)}/profile" style="display:grid;gap:10px;margin:0"><input type="hidden" name="t" value="${esc(act)}"><label style="font-size:14px;font-weight:600">${esc(cz.nameLabel)}<input name="name" maxlength="60" value="${esc(me?.name ?? "")}" style="display:block;width:100%;box-sizing:border-box;margin-top:6px;border:1px solid var(--line);background:var(--bg);color:var(--fg);border-radius:10px;padding:10px 12px;font:inherit;font-size:15px;font-weight:400"></label><label style="font-size:14px"><input type="checkbox" name="notify" value="1"${!me || me.notify_replies ? " checked" : ""}> ${esc(cz.notify)}</label><button class="btn" type="submit" style="justify-self:start">${esc(cz.save)}</button></form></div>`;
    }
    const body = `<section class="hero" style="padding-bottom:6px"><h1>${esc(m.account)}</h1><p>${esc(m.signedAs)} <b>${esc(reader)}</b></p></section>${rows || `<p style="text-align:center;color:var(--mut)">${esc(m.noSub)}</p>`}<p style="text-align:center">${subs.results.some((x) => x.stripe_customer) ? `<a class="btn" href="${esc(base)}/account/portal" rel="nofollow">${esc(m.manage)}</a> ` : paidOn ? `<a class="btn" href="${esc(base)}/upgrade">${esc(m.seePlans)}</a> ` : ""}</p>${podBlock}${commBlock}<p style="text-align:center"><a href="${esc(base)}/logout">${esc(m.signOut)}</a></p>`;
    return page(m.account, body);
  }


  // ---------------------------------------------------------------- shop & tips (phase 4b)
  const sm = S[lang];
  const locale = lang === "pt-BR" ? "pt-BR" : lang === "es" ? "es" : "en";
  const checkout = async (body: Record<string, string | number | undefined>, back: string) => {
    const ip = req?.headers.get("cf-connecting-ip") ?? "0.0.0.0";
    if (!pa || BOT_UA.test(req?.headers.get("user-agent") ?? "") || !(await hit(env, `checkout-ip:${ip}`, 20))) return note(sm.shop, sm.unavailable, [back, sm.back]);
    try {
      const session = await creatorCall<{ url: string }>(env, pa, "POST", "/v1/checkout/sessions", {
        body: { mode: "payment", success_url: `${root}/thanks?session_id={CHECKOUT_SESSION_ID}`, cancel_url: back, customer_email: reader ?? undefined, locale, "metadata[nm_pub]": pub.id, "payment_intent_data[metadata][nm_pub]": pub.id, ...body },
      });
      return new Response(null, { status: 303, headers: { location: session.url, "cache-control": "no-store" } });
    } catch (e) {
      console.log(JSON.stringify({ level: "warn", shop_checkout: String(e).slice(0, 300), pub: pub.id }));
      return note(sm.shop, sm.unavailable, [back, sm.back]);
    }
  };
  const productCard = (p: ProductRow) =>
    `<div style="border:1px solid var(--line);border-radius:16px;padding:20px;margin:14px 0;display:grid;gap:14px;grid-template-columns:${p.image_url ? "120px 1fr" : "1fr"};align-items:start;text-align:left">${p.image_url ? `<img src="${esc(p.image_url)}" alt="" style="width:120px;height:120px;object-fit:cover;border-radius:12px">` : ""}<div><h2 style="margin:0 0 4px;font-size:21px"><a href="${esc(base)}/shop/${esc(p.id)}" style="text-decoration:none">${esc(p.name)}</a></h2>${p.description ? `<p style="margin:0 0 8px;color:var(--mut)">${esc(excerpt(p.description, 180))}</p>` : ""}<p style="margin:0 0 12px;font-size:14px;color:var(--mut)">⚡ ${esc(sm.delivery[p.delivery])}</p><a class="btn" href="${esc(base)}/buy/${esc(p.id)}" rel="nofollow">${esc(sm.buy)} · ${esc(money(p.price_cents, p.currency, lang))}</a></div></div>`;

  if (path === "/shop") {
    if (!products.length) return notFound(env, pub, base, lang, pages);
    const body = `<section class="hero" style="padding-bottom:8px"><h1>${esc(sm.shop)}</h1><p>${esc(sm.shopLead(pub.name))}</p></section>${products.map(productCard).join("")}`;
    const jsonld = [{ "@context": "https://schema.org", "@type": "ItemList", itemListElement: products.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: `${root}/shop/${p.id}`, name: p.name })) }];
    return new Response(shell({ pub, base, lang, pages, recs, paid: paidOn, reader: !!reader, title: `${sm.shop} · ${pub.name}`, description: sm.shopLead(pub.name).slice(0, 160), canonical: `${root}/shop`, jsonld, body }), { headers: headers(env) });
  }

  const prodMatch = path.match(/^\/(shop|buy)\/(dp_[A-Za-z0-9_-]{6,40})$/);
  if (prodMatch) {
    const p = products.find((x) => x.id === prodMatch[2]);
    if (!p || !pa) return notFound(env, pub, base, lang, pages);
    if (prodMatch[1] === "buy") return checkout({ "line_items[0][price]": p.stripe_price!, "line_items[0][quantity]": 1, "metadata[nm_kind]": "product", "metadata[nm_product]": p.id, "payment_intent_data[metadata][nm_product]": p.id }, `${root}/shop/${p.id}`);
    const desc = (p.description || sm.shopLead(pub.name)).slice(0, 160);
    const body = `<article><header>${p.image_url ? `<img src="${esc(p.image_url)}" alt="">` : ""}<h1>${esc(p.name)}</h1><p class="sub">${esc(money(p.price_cents, p.currency, lang))} · ${esc(sm.delivery[p.delivery])}</p></header>${p.description ? `<div class="content">${p.description.split(/\n{2,}/).map((x) => `<p>${esc(x).replace(/\n/g, "<br>")}</p>`).join("")}</div>` : ""}<p><a class="btn" href="${esc(base)}/buy/${esc(p.id)}" rel="nofollow">${esc(sm.buy)} · ${esc(money(p.price_cents, p.currency, lang))}</a></p></article>`;
    const jsonld = [{ "@context": "https://schema.org", "@type": "Product", name: p.name, description: desc, ...(p.image_url ? { image: p.image_url } : {}), url: `${root}/shop/${p.id}`, brand: { "@type": "Brand", name: pub.name }, offers: { "@type": "Offer", price: (p.price_cents / 100).toFixed(2), priceCurrency: p.currency.toUpperCase(), availability: "https://schema.org/InStock", url: `${root}/shop/${p.id}` } }];
    return new Response(shell({ pub, base, lang, pages, recs, paid: paidOn, reader: !!reader, title: `${p.name} · ${pub.name}`, description: desc, canonical: `${root}/shop/${p.id}`, image: p.image_url, type: "product", jsonld, body }), { headers: headers(env) });
  }

  if (path === "/tip" || path === "/tip/pay") {
    if (!tipOn || !tips) return notFound(env, pub, base, lang, pages);
    const amounts = JSON.parse(tips.amounts) as number[];
    const min = 100;
    if (path === "/tip/pay") {
      const preset = Number(url.searchParams.get("cents") ?? "");
      const typed = (url.searchParams.get("amount") ?? "").trim().replace(/\s/g, "");
      const cents = Number.isInteger(preset) && preset > 0 ? preset : Math.round(Number(typed.replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".")) * 100);
      if (!Number.isFinite(cents) || cents < min || cents > 1_000_000) return note(sm.tipTitle(pub.name), sm.minTip(money(min, tips.currency, lang)), [`${base}/tip`, sm.tip]);
      return checkout({ submit_type: "donate", "line_items[0][quantity]": 1, "line_items[0][price_data][currency]": tips.currency, "line_items[0][price_data][unit_amount]": cents, "line_items[0][price_data][product_data][name]": `${sm.tip} · ${pub.name}`.slice(0, 250), "metadata[nm_kind]": "tip" }, `${root}/tip`);
    }
    const buttons = amounts.map((a) => `<a class="btn" style="margin:6px" href="${esc(base)}/tip/pay?cents=${a}" rel="nofollow">${esc(money(a, tips.currency, lang))}</a>`).join("");
    const other = `<form method="get" action="${esc(base)}/tip/pay" class="sub" style="margin-top:18px"><input type="text" name="amount" inputmode="decimal" required maxlength="10" placeholder="${esc(sm.other)} (${esc(tips.currency.toUpperCase())})" aria-label="${esc(sm.other)}" style="flex:1 1 180px;min-width:0;border:1px solid var(--line);background:var(--bg);color:var(--fg);border-radius:10px;padding:11px 14px;font:inherit;font-size:16px"><button class="btn" type="submit">${esc(sm.send)}</button></form>`;
    const body = `<section class="hero"><h1>☕ ${esc(sm.tipTitle(pub.name))}</h1><p>${esc(tips.message || sm.tipLead)}</p><div>${buttons}</div>${other}</section>`;
    return new Response(shell({ pub, base, lang, pages, recs, paid: paidOn, reader: !!reader, title: `${sm.tipTitle(pub.name)}`, description: (tips.message || sm.tipLead).slice(0, 160), canonical: `${root}/tip`, body }), { headers: headers(env) });
  }

  if (path === "/thanks") {
    const sid = url.searchParams.get("session_id") ?? "";
    if (!pa || !/^cs_[A-Za-z0-9_]{8,200}$/.test(sid)) return notFound(env, pub, base, lang, pages);
    try {
      const { session, payment } = await recordSessionById(env, pa, sid);
      if (session.metadata?.nm_pub !== pub.id || session.mode !== "payment") return notFound(env, pub, base, lang, pages);
      if (!payment) return note(sm.pending, sm.pendingText);
      if (payment.kind === "tip") return note(sm.thanks, sm.thanksTip, [`${base}/`, pub.name]);
      const prod = await env.DB.prepare("SELECT * FROM digital_products WHERE id = ?").bind(payment.product_id ?? "").first<ProductRow>();
      return note(sm.thanks, sm.thanksProduct, [await downloadUrl(env, payment.id), prod?.delivery === "link" ? sm.open : sm.download]);
    } catch (e) {
      console.log(JSON.stringify({ level: "warn", shop_thanks: String(e).slice(0, 300), pub: pub.id }));
      return note(sm.pending, sm.pendingText);
    }
  }

  // ---------------------------------------------------------------- sponsorships (phase 5a): media kit
  if (path === "/sponsor" || path === "/sponsor/thanks") {
    if (!sponsorOn || !spons || !pa) return notFound(env, pub, base, lang, pages);
    const k = kitStrings(lang);
    if (path === "/sponsor/thanks") {
      const sid = url.searchParams.get("session_id") ?? "";
      if (!/^cs_[A-Za-z0-9_]{8,200}$/.test(sid)) return notFound(env, pub, base, lang, pages);
      try {
        const session = await creatorCall<{ id: string; mode: string; payment_status: string; payment_intent: string | null; metadata: Record<string, string> }>(env, pa, "GET", `/v1/checkout/sessions/${sid}`);
        if (session.metadata?.nm_pub !== pub.id || session.metadata?.nm_kind !== "ad") return notFound(env, pub, base, lang, pages);
        const b = (await recordAdPayment(env, pa, session)) ?? (await env.DB.prepare("SELECT * FROM ad_bookings WHERE id = ? AND publication_id = ?").bind(session.metadata.nm_booking ?? "", pub.id).first<BookingRow>());
        if (!b || session.payment_status !== "paid") return note(m.plans, sm.pendingText);
        return note(k.thanks, k.thanksText, [await reportUrl(env, b.id), k.report]);
      } catch (e) {
        console.log(JSON.stringify({ level: "warn", ad_thanks: String(e).slice(0, 300), pub: pub.id }));
        return note(k.thanks, k.thanksText);
      }
    }
    const st = await audienceStats(env, pub, spons);
    const slots = openSlots(spons);
    const fmtD = new Intl.DateTimeFormat(lang, { day: "numeric", month: "short", timeZone: "UTC" });
    const measured = new Intl.DateTimeFormat(lang, { day: "numeric", month: "long", year: "numeric" }).format(new Date(st.measured_at));
    const stat = (label: string, value: string) => `<div style="border:1px solid var(--line);border-radius:14px;padding:16px;background:var(--soft)"><b style="display:block;font-size:28px;line-height:1.2">${esc(value)}</b><span style="color:var(--mut);font-size:14px">${esc(label)}</span></div>`;
    const stats = `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin:8px 0 6px">${stat(k.subscribers, new Intl.NumberFormat(lang).format(st.subscribers))}${stat(k.openRate, pct(st.open_rate))}${stat(k.clickRate, pct(st.click_rate))}${stat(k.sends, String(st.sends_90d))}</div><p style="color:var(--mut);font-size:14px;margin:0 0 26px">✓ ${esc(k.verified(measured))}</p>`;
    const taken: Record<string, string[]> = {};
    for (const sl of slots) taken[sl] = await takenDates(env, pub.id, sl);
    const slotCard = (sl: "top" | "bottom") => `<div style="border:1px solid var(--line);border-radius:16px;padding:18px 20px;margin:12px 0"><h3 style="margin:0 0 4px;font-size:19px">${esc(sl === "top" ? k.top : k.bottom)} · ${esc(money(slotPrice(spons, sl)!, spons.currency, lang))}</h3><p style="margin:0;color:var(--mut)">${esc(sl === "top" ? k.topHint : k.bottomHint)}</p>${taken[sl]!.length ? `<p style="margin:8px 0 0;font-size:14px;color:var(--mut)">${esc(k.taken(taken[sl]!.map((d) => fmtD.format(new Date(`${d}T12:00:00Z`))).join(", ")))}</p>` : ""}</div>`;
    const info = [spons.category ? `<p><b>${esc(k.category)}:</b> ${esc(spons.category)}</p>` : "", spons.audience ? `<h2>${esc(k.about)}</h2><p>${esc(spons.audience).replace(/\n/g, "<br>")}</p>` : "", spons.guidelines ? `<h2>${esc(k.rules)}</h2><p>${esc(spons.guidelines).replace(/\n/g, "<br>")}</p>` : ""].join("");
    const firstDate = addDays(today(), Math.max(0, spons.min_days_ahead));
    const field = (label: string, input: string) => `<label style="display:block;margin:0 0 14px;font-weight:600;font-size:15px">${esc(label)}${input}</label>`;
    const inp = (name: string, type: string, max: number, required = true, extra = "") => `<input name="${name}" type="${type}" maxlength="${max}" ${required ? "required" : ""} ${extra} style="display:block;width:100%;box-sizing:border-box;margin-top:6px;border:1px solid var(--line);background:var(--bg);color:var(--fg);border-radius:10px;padding:11px 14px;font:inherit;font-size:16px;font-weight:400">`;
    const form = `<form method="post" action="${esc(env.PUBLIC_URL.replace(/\/$/, ""))}/g/sponsor/${esc(pub.id)}" style="border:1px solid var(--line);border-radius:18px;padding:22px;margin:22px 0;text-align:left"><h2 style="margin-top:0">${esc(k.form)}</h2>
${field(k.slot, `<select name="slot" required style="display:block;width:100%;margin-top:6px;border:1px solid var(--line);background:var(--bg);color:var(--fg);border-radius:10px;padding:11px 14px;font:inherit;font-size:16px;font-weight:400">${slots.map((sl) => `<option value="${sl}">${esc(sl === "top" ? k.top : k.bottom)} · ${esc(money(slotPrice(spons, sl)!, spons.currency, lang))}</option>`).join("")}</select>`)}
${field(k.date, inp("run_date", "date", 10, true, `min="${firstDate}" max="${addDays(today(), 180)}" value="${firstDate}"`))}
${field(k.name, inp("advertiser_name", "text", AD_LIMITS.advertiser_name))}
${field(k.email, inp("advertiser_email", "email", 200, true, 'autocomplete="email"'))}
${field(k.headline, inp("headline", "text", AD_LIMITS.headline))}
${field(k.body, `<textarea name="body" required maxlength="${AD_LIMITS.body}" rows="4" style="display:block;width:100%;box-sizing:border-box;margin-top:6px;border:1px solid var(--line);background:var(--bg);color:var(--fg);border-radius:10px;padding:11px 14px;font:inherit;font-size:16px;font-weight:400"></textarea>`)}
${field(k.cta, inp("cta", "text", AD_LIMITS.cta))}
${field(k.link, inp("link_url", "url", AD_LIMITS.url, true, 'placeholder="https://"'))}
${field(k.image, inp("image_url", "url", AD_LIMITS.url, false, 'placeholder="https://"'))}
<div style="position:absolute;left:-9999px" aria-hidden="true"><input name="website" tabindex="-1" autocomplete="off"></div>
<button class="btn" type="submit">${esc(k.pay)}</button><p style="margin:12px 0 0;font-size:14px;color:var(--mut)">${esc(k.terms)}</p></form>`;
    const body = `<section class="hero" style="padding-bottom:6px"><h1>${esc(k.title(pub.name))}</h1><p>${esc(k.lead(pub.name))}</p></section>${stats}${slots.map(slotCard).join("")}<div class="content">${info}<h2>${esc(k.how)}</h2><ol>${k.steps.map((x) => `<li>${esc(x)}</li>`).join("")}</ol></div>${form}`;
    const lowest = Math.min(...slots.map((sl) => slotPrice(spons, sl)!));
    const jsonld = [{ "@context": "https://schema.org", "@type": "Service", name: k.title(pub.name), serviceType: "Newsletter sponsorship", provider: { "@type": "Organization", name: pub.name, url: `${root}/` }, url: `${root}/sponsor`, offers: slots.map((sl) => ({ "@type": "Offer", name: sl === "top" ? k.top : k.bottom, price: (slotPrice(spons, sl)! / 100).toFixed(2), priceCurrency: spons.currency.toUpperCase() })) }];
    return new Response(shell({ pub, base, lang, pages, recs, paid: paidOn, reader: !!reader, title: `${k.title(pub.name)}`, description: `${k.lead(pub.name)} ${k.from} ${money(lowest, spons.currency, lang)}.`.slice(0, 160), canonical: `${root}/sponsor`, jsonld, body }), { headers: headers(env, { "cache-control": "no-store" }) });
  }

  if (path === "/links") {
    const links = JSON.parse(pub.links || "[]") as { label: string; url: string }[];
    if (!links.length) return notFound(env, pub, base, lang, pages);
    const body = `<section class="hero">${pub.logo_url ? `<img src="${esc(pub.logo_url)}" alt="" style="width:84px;height:84px;border-radius:22px;object-fit:cover;margin-bottom:14px">` : ""}<h1 style="font-size:30px">${esc(pub.name)}</h1>${pub.tagline ? `<p>${esc(pub.tagline)}</p>` : ""}</section><div class="links"><a href="${esc(base)}/" style="background:var(--acc);color:var(--on);border-color:var(--acc)">${esc(t.subscribe)} · ${esc(pub.name)}</a>${links.map((l) => `<a href="${esc(l.url)}" rel="noopener">${esc(l.label)}</a>`).join("")}</div>`;
    return new Response(shell({ pub, base, lang, pages, recs, paid: paidOn, reader: !!reader, title: `${pub.name} · ${t.links}`, description: (pub.tagline || pub.name).slice(0, 160), canonical: `${root}/links`, image: pub.logo_url, body }), { headers: headers(env) });
  }

  const postMatch = path.match(/^\/p\/([a-z0-9-]{1,80})$/);
  const pageMatch = !postMatch ? path.match(/^\/([a-z0-9-]{1,80})$/) : null;
  if (!postMatch && !pageMatch) return notFound(env, pub, base, lang, pages);
  const kind = postMatch ? "post" : "page";
  const slug = (postMatch ?? pageMatch)![1]!;
  const post = await env.DB.prepare("SELECT * FROM posts WHERE publication_id = ? AND kind = ? AND slug = ? AND status = 'published' AND published_at <= ?").bind(pub.id, kind, slug, now).first<PostRow>();
  if (!post) return notFound(env, pub, base, lang, pages);
  const ua = req?.headers.get("user-agent") ?? "";
  if (req && req.method === "GET" && ua && !BOT_UA.test(ua)) await env.DB.prepare("UPDATE posts SET views = views + 1 WHERE id = ?").bind(post.id).run();

  const canonical = postUrl(env, pub, post);
  const isEmailLayout = /<table\b/i.test(post.html);
  const isPaid = post.access === "paid";
  const unlocked = !isPaid || (!!reader && !!(await activeSubFor(env, pub.id, reader)));
  const wall = `<div class="box paywall"><h2>🔒 ${esc(m.lockedTitle)}</h2><p>${esc(m.lockedText)}</p>${paidOn ? `<a class="btn" href="${esc(base)}/upgrade">${esc(m.seePlans)}</a>` : ""}<p style="margin:14px 0 0;font-size:15px">${esc(m.have)} <a href="${esc(base)}/login?next=${esc(encodeURIComponent(`/${kind === "post" ? "p/" : ""}${post.slug}`))}">${esc(m.signIn)}</a></p></div>`;
  const content = unlocked ? `<div class="content${isEmailLayout ? " mail" : ""}">${post.html}</div>` : `<div class="content">${teaser(post.html)}</div>${wall}`;
  const shareUrl = encodeURIComponent(canonical);
  const shareText = encodeURIComponent(post.title);
  const share =
    kind === "post"
      ? `<div class="share"><span>${t.share}:</span><a href="https://wa.me/?text=${shareText}%20${shareUrl}" rel="noopener">WhatsApp</a><a href="https://x.com/intent/post?url=${shareUrl}&text=${shareText}" rel="noopener">X</a><a href="https://www.facebook.com/sharer/sharer.php?u=${shareUrl}" rel="noopener">Facebook</a><a href="https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}" rel="noopener">LinkedIn</a><a href="mailto:?subject=${shareText}&body=${shareUrl}">E-mail</a></div>`
      : "";
  let more = "";
  if (kind === "post") {
    const others = await env.DB.prepare("SELECT * FROM posts WHERE publication_id = ? AND kind = 'post' AND status = 'published' AND published_at <= ? AND id != ? ORDER BY published_at DESC LIMIT 3").bind(pub.id, now, post.id).all<PostRow>();
    if (others.results.length) more = `<h2 class="sec">${t.more}</h2><div class="list">${others.results.map((p) => `<a class="item" href="${esc(base)}/p/${esc(p.slug)}"><div><h3>${esc(p.title)}</h3><small>${esc(fmtDate(p.published_at, lang))}</small></div></a>`).join("")}</div>`;
  }
  const sub = pub.form_id ? `<div class="box"><h2>${esc(pub.name)}</h2>${pub.tagline ? `<p>${esc(pub.tagline)}</p>` : ""}${invited}${subscribeForm(env, pub, lang, ref)}</div>` : "";
  const description = (post.seo_description || post.subtitle || excerpt(openHtml(post), 160)).slice(0, 170);
  const commentsHtml = kind === "post" && commOn && unlocked ? await renderComments(env, pub, comm!, { type: "post", id: post.id, title: post.title, path: `/p/${post.slug}`, paid: isPaid }, reader, base, url.searchParams.get("c")) : "";
  const body = `<article><header><h1>${esc(post.title)}</h1>${post.subtitle ? `<p class="sub">${esc(post.subtitle)}</p>` : ""}${kind === "post" ? `<div class="meta">${esc(fmtDate(post.published_at, lang))}</div>` : ""}${post.cover_url ? `<img src="${esc(post.cover_url)}" alt="">` : ""}</header>${content}</article>${share}${commentsHtml}${sub}${more}`;
  const jsonld =
    kind === "post"
      ? [
          { "@context": "https://schema.org", "@type": "BlogPosting", headline: post.title, description, url: canonical, mainEntityOfPage: canonical, inLanguage: lang, datePublished: new Date(post.published_at!).toISOString(), dateModified: new Date(post.updated_at).toISOString(), author: publisher, publisher, ...(post.cover_url ? { image: post.cover_url } : {}), ...(isPaid ? { isAccessibleForFree: false, hasPart: { "@type": "WebPageElement", isAccessibleForFree: false, cssSelector: ".paywall" } } : {}) },
          { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: pub.name, item: `${root}/` }, { "@type": "ListItem", position: 2, name: post.title, item: canonical }] },
        ]
      : [{ "@context": "https://schema.org", "@type": "WebPage", name: post.title, description, url: canonical, inLanguage: lang, publisher }];
  return new Response(
    shell({ pub, base, lang, pages, recs, paid: paidOn, reader: !!reader, title: `${post.seo_title || post.title} · ${pub.name}`.slice(0, 120), description, canonical, image: post.cover_url ?? pub.cover_url ?? pub.logo_url, type: kind === "post" ? "article" : "website", jsonld, body }),
    // Paid posts depend on who is reading: never cache them in a shared cache.
    { headers: headers(env, isPaid || (commentsHtml && reader) || url.searchParams.has("c") ? { "cache-control": "private, no-store" } : {}) },
  );
}

/** novaemail.online/n/<slug>/<rest>. Redirects to the customer's own domain once it is active. */
export async function serveNewsletterPath(env: Env, url: URL, req?: Request): Promise<Response> {
  const m = url.pathname.match(/^\/n\/([a-z0-9-]{1,80})(\/.*)?$/);
  const slug = m?.[1];
  const pub = slug ? await env.DB.prepare(`${PUB_SQL} WHERE p.slug = ?`).bind(slug).first<Pub>() : null;
  if (!isVisible(pub)) {
    return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Newsletter not found</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;font:16px/1.6 system-ui,sans-serif;background:#fafafa;color:#18181b;padding:16px;text-align:center}</style></head><body><main><h1>Newsletter not found</h1><p>This newsletter doesn't exist or isn't public.</p><p><a href="/">NovaMail</a></p></main></body></html>`, {
      status: 404,
      headers: headers(env, { "cache-control": "no-store" }),
    });
  }
  if (!m![2] && !url.pathname.endsWith("/")) return new Response(null, { status: 301, headers: { location: `/n/${slug}/${url.search}` } });
  if (pub.custom_domain && pub.domain_status === "active") {
    return new Response(null, { status: 301, headers: { location: `https://${pub.custom_domain}${m![2] ?? "/"}${url.search}`, "cache-control": "public, max-age=3600" } });
  }
  return renderPublication(env, pub, `/n/${pub.slug}`, m![2] ?? "/", url, req);
}

/** novaemail.online/n/sitemap.xml: one child sitemap per public newsletter website (path-hosted ones). */
export async function serveNewsletterSitemapIndex(env: Env): Promise<Response> {
  const rows = await env.DB.prepare(`${PUB_SQL} WHERE p.status = 'active' AND a.status = 'active' AND (p.custom_domain IS NULL OR p.domain_status != 'active') ORDER BY p.updated_at DESC LIMIT 5000`).all<Pub>();
  const base = (env.APP_URL ?? env.PUBLIC_URL).replace(/\/$/, "");
  const items = rows.results.filter(isVisible).map((p) => `<sitemap><loc>${xml(`${base}/n/${p.slug}/sitemap.xml`)}</loc><lastmod>${new Date(p.updated_at).toISOString()}</lastmod></sitemap>`);
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${items.join("")}</sitemapindex>`, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=600" } });
}

/** novaemail.online/sponsors: newsletters that sell sponsorships, with their measured audience and lowest price. */
export async function serveSponsorDirectory(env: Env, url: URL, req?: Request): Promise<Response> {
  const q = url.searchParams.get("lang") ?? "";
  const al = req?.headers.get("accept-language") ?? "";
  const lang: Lang = q === "pt" || q === "pt-BR" || (!q && /^pt/i.test(al)) ? "pt-BR" : q === "es" || (!q && /^es/i.test(al)) ? "es" : "en";
  const k = kitStrings(lang);
  const rows = await env.DB.prepare(`${PUB_SQL} JOIN sponsor_settings s ON s.publication_id = p.id JOIN payout_accounts pa ON pa.account_id = p.account_id WHERE s.enabled = 1 AND (s.top_cents IS NOT NULL OR s.bottom_cents IS NOT NULL) AND pa.charges_enabled = 1 AND pa.webhook_id IS NOT NULL AND pa.secret_key IS NOT NULL ORDER BY p.updated_at DESC LIMIT 200`).all<Pub>();
  const cards: { html: string; subs: number }[] = [];
  for (const pub of rows.results.filter(isVisible)) {
    const s = await sponsorSettings(env, pub.id);
    if (!s || !openSlots(s).length) continue;
    const st = await audienceStats(env, pub, s);
    const lowest = Math.min(...openSlots(s).map((sl) => slotPrice(s, sl)!));
    const kit = `${siteUrl(env, pub)}/sponsor`;
    cards.push({
      subs: st.subscribers,
      html: `<a href="${esc(kit)}" style="display:block;border:1px solid #e4e4e7;border-radius:16px;padding:18px 20px;text-decoration:none;color:inherit;background:#fff"><div style="display:flex;gap:12px;align-items:center">${pub.logo_url ? `<img src="${esc(pub.logo_url)}" alt="" width="44" height="44" style="border-radius:12px;object-fit:cover">` : ""}<div><b style="font-size:18px">${esc(pub.name)}</b>${s.category ? `<div style="color:#71717a;font-size:14px">${esc(s.category)}</div>` : ""}</div></div>${pub.tagline ? `<p style="margin:10px 0 0;color:#3f3f46">${esc(pub.tagline)}</p>` : ""}<p style="margin:12px 0 0;font-size:14px;color:#3f3f46"><b>${esc(new Intl.NumberFormat(lang).format(st.subscribers))}</b> ${esc(k.subscribers.toLowerCase())} · <b>${esc(pct(st.open_rate))}</b> ${esc(k.openRate.toLowerCase())} · ${esc(k.from)} <b>${esc(money(lowest, s.currency, lang))}</b></p></a>`,
    });
  }
  cards.sort((a, b) => b.subs - a.subs);
  const base = (env.APP_URL ?? env.PUBLIC_URL).replace(/\/$/, "");
  const canonical = `${base}/sponsors${lang === "en" ? "" : `?lang=${lang === "pt-BR" ? "pt" : "es"}`}`;
  const ld = { "@context": "https://schema.org", "@type": "CollectionPage", name: k.directory, description: k.directoryLead, url: canonical };
  const html = `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(k.directory)} · NovaMail</title><meta name="description" content="${esc(k.directoryLead.slice(0, 160))}"><link rel="canonical" href="${esc(canonical)}"><link rel="alternate" hreflang="en" href="${esc(base)}/sponsors"><link rel="alternate" hreflang="pt-BR" href="${esc(base)}/sponsors?lang=pt"><link rel="alternate" hreflang="es" href="${esc(base)}/sponsors?lang=es"><script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script><style>body{margin:0;font:16px/1.55 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#fafafa;color:#18181b;padding:36px 16px}main{max-width:760px;margin:0 auto}h1{font-size:32px;line-height:1.2;margin:0 0 10px}.g{display:grid;gap:12px;margin-top:24px}nav{font-size:14px;margin-bottom:22px}nav a{color:#71717a;margin-right:12px}</style></head><body><main><nav><a href="${esc(base)}/">NovaMail</a><a href="${esc(base)}/sponsors">English</a><a href="${esc(base)}/sponsors?lang=pt">Português</a><a href="${esc(base)}/sponsors?lang=es">Español</a></nav><h1>${esc(k.directory)}</h1><p style="color:#3f3f46">${esc(k.directoryLead)}</p><div class="g">${cards.map((c) => c.html).join("") || `<p style="color:#71717a">—</p>`}</div></main></body></html>`;
  return new Response(html, { headers: headers(env, { "cache-control": "public, max-age=600" }) });
}
