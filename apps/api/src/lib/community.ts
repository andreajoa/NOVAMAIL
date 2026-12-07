// Phase 6b: community on newsletter websites (beehiiv parity: comments on posts and episodes).
// Server-rendered and script-free like the rest of the site: every action is a small form that posts to
// /g/comments/... with a signed, short-lived token and comes back to the page.
import type { Env } from "../env";
import { prefixedId } from "./crypto";
import { emit } from "./events";
import { activeSubFor, readerToken } from "./monetize";
import { layout, sendSystemEmail } from "./system-mail";
import { siteUrl, type PublicationRow } from "../routes/publications";

export interface CommunityRow {
  publication_id: string;
  account_id: string;
  enabled: number;
  who: "subscribers" | "paid";
  moderation: "auto" | "first" | "all";
  notify_owner: number;
  blocked_words: string;
  guidelines: string | null;
  created_at: number;
  updated_at: number;
}
export interface CommentRow {
  id: string;
  account_id: string;
  publication_id: string;
  target_type: "post" | "episode";
  target_id: string;
  parent_id: string | null;
  email: string | null;
  name: string;
  body: string;
  is_author: number;
  status: "published" | "pending" | "hidden" | "deleted";
  held_reason: string | null;
  likes: number;
  reports: number;
  created_at: number;
  updated_at: number;
}
export interface MemberRow {
  publication_id: string;
  email: string;
  name: string | null;
  notify_replies: number;
  approved: number;
  banned: number;
}

export const BODY_MIN = 2;
export const BODY_MAX = 5000;
export const MAX_LINKS = 2;
/** Reports from different readers that hide a comment until the creator looks at it. */
export const REPORTS_TO_HIDE = 3;
export const ACTION_TTL = 12 * 3_600_000;

export const communityFor = (env: Env, pubId: string) => env.DB.prepare("SELECT * FROM community_settings WHERE publication_id = ?").bind(pubId).first<CommunityRow>();
export const memberOf = (env: Env, pubId: string, email: string) => env.DB.prepare("SELECT * FROM community_members WHERE publication_id = ? AND email = ?").bind(pubId, email).first<MemberRow>();

/** A current subscriber of the newsletter (free list or paid). */
export async function isSubscriber(env: Env, pub: Pick<PublicationRow, "id" | "audience_id">, email: string) {
  if (await activeSubFor(env, pub.id, email)) return true;
  return !!(await env.DB.prepare("SELECT 1 AS x FROM contacts WHERE audience_id = ? AND email = ? AND unsubscribed = 0").bind(pub.audience_id, email.toLowerCase()).first());
}

export type Gate = { ok: true } | { ok: false; why: "off" | "signin" | "subscriber" | "paid" | "banned" };
export async function canComment(env: Env, pub: Pick<PublicationRow, "id" | "audience_id">, s: CommunityRow | null, email: string | null): Promise<Gate> {
  if (!s?.enabled) return { ok: false, why: "off" };
  if (!email) return { ok: false, why: "signin" };
  const m = await memberOf(env, pub.id, email);
  if (m?.banned) return { ok: false, why: "banned" };
  if (s.who === "paid") return (await activeSubFor(env, pub.id, email)) ? { ok: true } : { ok: false, why: "paid" };
  return (await isSubscriber(env, pub, email)) ? { ok: true } : { ok: false, why: "subscriber" };
}

/** Name shown next to a comment: the one the reader chose, else the first name we have, else "Reader 3f2a". */
export async function displayName(env: Env, pub: Pick<PublicationRow, "audience_id" | "language">, email: string, member: MemberRow | null) {
  if (member?.name) return member.name;
  const c = await env.DB.prepare("SELECT first_name, last_name FROM contacts WHERE audience_id = ? AND email = ?").bind(pub.audience_id, email).first<{ first_name: string | null; last_name: string | null }>();
  const n = [c?.first_name, c?.last_name?.[0] ? `${c.last_name[0]}.` : ""].filter(Boolean).join(" ").trim();
  if (n) return n.slice(0, 60);
  const word = pub.language === "pt-BR" ? "Leitor" : pub.language === "es" ? "Lector" : "Reader";
  const h = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(email)))].slice(0, 2).map((b) => b.toString(16).padStart(2, "0")).join("");
  return `${word} ${h}`;
}

const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
export const linkCount = (s: string) => (s.match(/https?:\/\/|www\./gi) ?? []).length;
/** Plain text → paragraphs; links are clickable but carry no SEO weight (nofollow ugc). */
export function bodyHtml(text: string) {
  return text
    .trim()
    .split(/\n{2,}/)
    .map((p) => `<p>${esc(p).replace(/https?:\/\/[^\s<]+[^\s<.,;:!?)"'\]]/g, (u) => `<a href="${u}" rel="nofollow ugc noopener">${u}</a>`).replace(/\n/g, "<br>")}</p>`)
    .join("");
}

// ---------------------------------------------------------------- strings

export const C = {
  en: { title: "Comments", community: "Community", lead: (n: string) => `The latest conversations among readers of ${n}.`, write: "Write a comment…", reply: "Reply", send: "Post", like: "Like", liked: "Liked", report: "Report", del: "Delete", deleted: "Comment deleted.", author: "Author", signIn: "Sign in to comment", signInLead: "Subscribers can join the conversation. Sign in with the e-mail you subscribed with.", subscribe: "Subscribe to join the conversation.", paidOnly: "Comments are for paid subscribers.", banned: "You can't comment here.", none: "No comments yet. Start the conversation!", held: "Thanks! Your comment is waiting for the author's approval.", posted: "Your comment is live.", error: { short: "Write a little more.", long: "That's too long.", rate: "You're commenting too fast. Try again in a minute.", dup: "You already posted that.", expired: "The page was open for too long. Write your comment again.", gone: "That conversation is closed.", denied: "You can't comment here." } as Record<string, string>, reported: "Thanks. The author will take a look.", on: "on", guidelines: "Community rules", you: "you", replying: "Replying to", nameLabel: "Your name in the comments", notify: "E-mail me when someone replies to me", save: "Save", saved: "Saved.", profile: "Community", newComment: (n: string) => `New comment on ${n}`, newReply: (n: string) => `New reply on ${n}`, replyLead: (who: string, title: string) => `<strong>${who}</strong> replied to your comment on “${title}”:`, ownerLead: (who: string, title: string) => `<strong>${who}</strong> commented on “${title}”:`, pendingNote: "It is waiting for your approval in the dashboard.", open: "Open the conversation", manage: "Moderate comments", off: "To stop these e-mails, uncheck it on your account page." },
  "pt-BR": { title: "Comentários", community: "Comunidade", lead: (n: string) => `As conversas mais recentes entre leitores de ${n}.`, write: "Escreva um comentário…", reply: "Responder", send: "Publicar", like: "Curtir", liked: "Curtido", report: "Denunciar", del: "Apagar", deleted: "Comentário apagado.", author: "Autor", signIn: "Entre para comentar", signInLead: "Assinantes podem participar da conversa. Entre com o e-mail que você usou para assinar.", subscribe: "Assine para participar da conversa.", paidOnly: "Os comentários são para assinantes pagos.", banned: "Você não pode comentar aqui.", none: "Nenhum comentário ainda. Comece a conversa!", held: "Obrigado! Seu comentário aguarda a aprovação do autor.", posted: "Seu comentário foi publicado.", error: { short: "Escreva um pouco mais.", long: "Ficou longo demais.", rate: "Você está comentando rápido demais. Tente de novo em um minuto.", dup: "Você já publicou isso.", expired: "A página ficou aberta por muito tempo. Escreva seu comentário de novo.", gone: "Esta conversa foi encerrada.", denied: "Você não pode comentar aqui." } as Record<string, string>, reported: "Obrigado. O autor vai dar uma olhada.", on: "em", guidelines: "Regras da comunidade", you: "você", replying: "Respondendo a", nameLabel: "Seu nome nos comentários", notify: "Me avise por e-mail quando alguém me responder", save: "Salvar", saved: "Salvo.", profile: "Comunidade", newComment: (n: string) => `Novo comentário em ${n}`, newReply: (n: string) => `Nova resposta em ${n}`, replyLead: (who: string, title: string) => `<strong>${who}</strong> respondeu ao seu comentário em “${title}”:`, ownerLead: (who: string, title: string) => `<strong>${who}</strong> comentou em “${title}”:`, pendingNote: "Ele aguarda a sua aprovação no painel.", open: "Abrir a conversa", manage: "Moderar comentários", off: "Para parar estes e-mails, desmarque a opção na página da sua conta." },
  es: { title: "Comentarios", community: "Comunidad", lead: (n: string) => `Las conversaciones más recientes entre lectores de ${n}.`, write: "Escribe un comentario…", reply: "Responder", send: "Publicar", like: "Me gusta", liked: "Te gusta", report: "Denunciar", del: "Borrar", deleted: "Comentario borrado.", author: "Autor", signIn: "Entra para comentar", signInLead: "Los suscriptores pueden participar. Entra con el correo con el que te suscribiste.", subscribe: "Suscríbete para participar en la conversación.", paidOnly: "Los comentarios son para suscriptores de pago.", banned: "No puedes comentar aquí.", none: "Aún no hay comentarios. ¡Empieza la conversación!", held: "¡Gracias! Tu comentario espera la aprobación del autor.", posted: "Tu comentario se publicó.", error: { short: "Escribe un poco más.", long: "Es demasiado largo.", rate: "Estás comentando muy rápido. Inténtalo en un minuto.", dup: "Ya publicaste eso.", expired: "La página estuvo abierta demasiado tiempo. Escribe tu comentario de nuevo.", gone: "Esta conversación está cerrada.", denied: "No puedes comentar aquí." } as Record<string, string>, reported: "Gracias. El autor lo revisará.", on: "en", guidelines: "Reglas de la comunidad", you: "tú", replying: "Respondiendo a", nameLabel: "Tu nombre en los comentarios", notify: "Avísame por correo cuando alguien me responda", save: "Guardar", saved: "Guardado.", profile: "Comunidad", newComment: (n: string) => `Nuevo comentario en ${n}`, newReply: (n: string) => `Nueva respuesta en ${n}`, replyLead: (who: string, title: string) => `<strong>${who}</strong> respondió a tu comentario en “${title}”:`, ownerLead: (who: string, title: string) => `<strong>${who}</strong> comentó en “${title}”:`, pendingNote: "Espera tu aprobación en el panel.", open: "Abrir la conversación", manage: "Moderar comentarios", off: "Para dejar de recibir estos correos, desmarca la opción en la página de tu cuenta." },
} as const;
export type CLang = keyof typeof C;
export const cLang = (l: string): CLang => (l in C ? (l as CLang) : "en");

// ---------------------------------------------------------------- targets

export interface Target { type: "post" | "episode"; id: string; title: string; path: string; paid: boolean }
/** The post or episode being discussed, if it's published on this website. */
export async function findTarget(env: Env, pubId: string, type: string, id: string): Promise<Target | null> {
  const now = Date.now();
  if (type === "post") {
    const p = await env.DB.prepare("SELECT id, slug, title, access FROM posts WHERE id = ? AND publication_id = ? AND kind = 'post' AND status = 'published' AND published_at <= ?").bind(id, pubId, now).first<{ id: string; slug: string; title: string; access: string | null }>();
    return p ? { type: "post", id: p.id, title: p.title, path: `/p/${p.slug}`, paid: p.access === "paid" } : null;
  }
  if (type === "episode") {
    const e = await env.DB.prepare("SELECT id, slug, title, access FROM episodes WHERE id = ? AND publication_id = ? AND status = 'published' AND published_at <= ?").bind(id, pubId, now).first<{ id: string; slug: string; title: string; access: string }>();
    return e ? { type: "episode", id: e.id, title: e.title, path: `/podcast/${e.slug}`, paid: e.access === "paid" } : null;
  }
  return null;
}

// ---------------------------------------------------------------- website section

/**
 * The comments block under a post or episode. `reader` is the signed-in e-mail (or null); `notice` the
 * ?c= value set after a form came back (posted, held, an error code…).
 */
export async function renderComments(env: Env, pub: PublicationRow, s: CommunityRow, target: Target, reader: string | null, base: string, notice: string | null) {
  const t = C[cLang(pub.language)];
  const rows = await env.DB.prepare("SELECT * FROM comments WHERE target_type = ? AND target_id = ? AND status IN ('published', 'deleted') ORDER BY created_at LIMIT 500").bind(target.type, target.id).all<CommentRow>();
  const liked = reader ? new Set((await env.DB.prepare("SELECT l.comment_id FROM comment_likes l JOIN comments c ON c.id = l.comment_id WHERE c.target_type = ? AND c.target_id = ? AND l.email = ?").bind(target.type, target.id, reader).all<{ comment_id: string }>()).results.map((r) => r.comment_id)) : new Set<string>();
  const gate = await canComment(env, pub, s, reader);
  const action = `${env.PUBLIC_URL.replace(/\/$/, "")}/g/comments/${pub.id}`;
  const token = reader ? await readerToken(env, { p: pub.id, e: reader, k: "action" }, ACTION_TTL) : "";
  const hidden = (extra = "") => `<input type="hidden" name="t" value="${esc(token)}"><input type="hidden" name="back" value="${esc(target.path)}">${extra}`;
  const tops = rows.results.filter((c) => !c.parent_id);
  const replies = new Map<string, CommentRow[]>();
  for (const c of rows.results) if (c.parent_id) replies.set(c.parent_id, [...(replies.get(c.parent_id) ?? []), c]);
  const fmt = new Intl.DateTimeFormat(pub.language, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  const small = "background:none;border:0;padding:0;color:var(--mut);cursor:pointer;font:inherit;font-size:13.5px";
  const one = (c: CommentRow, isReply: boolean): string => {
    const kids = isReply ? [] : replies.get(c.id) ?? [];
    if (c.status === "deleted" && !kids.length) return "";
    const mine = !!reader && c.email === reader;
    const head = c.status === "deleted" ? `<p style="color:var(--mut);font-style:italic;margin:0">${esc(t.deleted)}</p>` : `<div style="display:flex;gap:8px;align-items:baseline;flex-wrap:wrap"><b>${esc(c.name)}</b>${c.is_author ? `<span style="font-size:12px;border:1px solid var(--acc);color:var(--acc);border-radius:99px;padding:0 8px">${esc(t.author)}</span>` : ""}<small style="color:var(--mut)">${esc(fmt.format(new Date(c.created_at)))}</small></div><div class="content" style="font-size:16px">${bodyHtml(c.body)}</div>`;
    const acts = c.status === "deleted" || !gate.ok
      ? c.likes ? `<small style="color:var(--mut)">♥ ${c.likes}</small>` : ""
      : `<div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><form method="post" action="${esc(action)}/like/${esc(c.id)}" style="margin:0">${hidden()}<button type="submit" style="${small}${liked.has(c.id) ? ";color:var(--acc);font-weight:650" : ""}">♥ ${esc(liked.has(c.id) ? t.liked : t.like)}${c.likes ? ` · ${c.likes}` : ""}</button></form>${!isReply ? `<a href="#r-${esc(c.id)}" style="color:var(--mut);font-size:13.5px">${esc(t.reply)}</a>` : ""}${mine ? `<form method="post" action="${esc(action)}/delete/${esc(c.id)}" style="margin:0">${hidden()}<button type="submit" style="${small}">${esc(t.del)}</button></form>` : c.is_author ? "" : `<form method="post" action="${esc(action)}/report/${esc(c.id)}" style="margin:0">${hidden()}<button type="submit" style="${small}">${esc(t.report)}</button></form>`}</div>`;
    const replyForm = !isReply && gate.ok && c.status !== "deleted" ? `<form id="r-${esc(c.id)}" class="cform" method="post" action="${esc(action)}" style="margin:10px 0 0">${hidden(`<input type="hidden" name="target_type" value="${target.type}"><input type="hidden" name="target_id" value="${esc(target.id)}"><input type="hidden" name="parent_id" value="${esc(c.id)}">`)}<textarea name="body" required minlength="${BODY_MIN}" maxlength="${BODY_MAX}" rows="2" placeholder="${esc(`${t.replying} ${c.name}…`)}" aria-label="${esc(t.reply)}"></textarea><button class="btn" type="submit" style="padding:7px 14px;font-size:14px">${esc(t.reply)}</button></form>` : "";
    return `<div id="c-${esc(c.id)}" style="padding:14px 0;${isReply ? "margin-left:22px;padding-left:14px;border-left:2px solid var(--line)" : "border-top:1px solid var(--line)"}">${head}${acts}${kids.map((k) => one(k, true)).join("")}${replyForm}</div>`;
  };
  const count = rows.results.filter((c) => c.status === "published").length;
  const msg = notice === "posted" ? t.posted : notice === "held" ? t.held : notice === "reported" ? t.reported : notice && t.error[notice] ? t.error[notice] : null;
  const box = gate.ok
    ? `<form class="cform" method="post" action="${esc(action)}">${hidden(`<input type="hidden" name="target_type" value="${target.type}"><input type="hidden" name="target_id" value="${esc(target.id)}"><div style="position:absolute;left:-9999px" aria-hidden="true"><input name="website" tabindex="-1" autocomplete="off"></div>`)}<textarea name="body" required minlength="${BODY_MIN}" maxlength="${BODY_MAX}" rows="3" placeholder="${esc(t.write)}" aria-label="${esc(t.write)}"></textarea><button class="btn" type="submit">${esc(t.send)}</button></form>`
    : gate.why === "signin"
      ? `<div class="box" style="margin:16px 0"><h2 style="font-size:19px">${esc(t.signIn)}</h2><p>${esc(t.signInLead)}</p><a class="btn" href="${esc(base)}/login?next=${esc(encodeURIComponent(target.path))}">${esc(t.signIn)}</a></div>`
      : gate.why === "paid"
        ? `<p style="color:var(--mut)">🔒 ${esc(t.paidOnly)} <a href="${esc(base)}/upgrade">→</a></p>`
        : gate.why === "subscriber"
          ? `<p style="color:var(--mut)">${esc(t.subscribe)}</p>`
          : gate.why === "banned"
            ? `<p style="color:var(--mut)">${esc(t.banned)}</p>`
            : "";
  const rules = s.guidelines ? `<details style="margin:8px 0;font-size:14px;color:var(--mut)"><summary>${esc(t.guidelines)}</summary>${bodyHtml(s.guidelines)}</details>` : "";
  return `<section id="comments" style="margin:36px 0"><style>.cform{display:grid;gap:8px;margin:12px 0}.cform textarea{width:100%;box-sizing:border-box;border:1px solid var(--line);background:var(--bg);color:var(--fg);border-radius:10px;padding:11px 14px;font:inherit;font-size:16px}.cform .btn{justify-self:start}</style><h2 class="sec">${esc(t.title)}${count ? ` (${count})` : ""}</h2>${msg ? `<p role="status" style="padding:10px 14px;border-radius:10px;background:var(--soft);font-weight:600">${esc(msg)}</p>` : ""}${rules}${box}${tops.map((c) => one(c, false)).join("") || `<p style="color:var(--mut)">${esc(t.none)}</p>`}</section>`;
}

// ---------------------------------------------------------------- posting

export type PostResult = { ok: true; comment: CommentRow } | { ok: false; code: "short" | "long" | "rate" | "dup" | "gone" | "denied" };

/** Saves a reader's comment after every check, deciding whether it goes live or waits for approval. */
export async function addComment(env: Env, pub: PublicationRow, s: CommunityRow, email: string, input: { target_type: string; target_id: string; parent_id?: string | null; body: string }, hit: (key: string, limit: number, windowMs?: number) => Promise<boolean>): Promise<PostResult> {
  const body = input.body.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  if (body.length < BODY_MIN) return { ok: false, code: "short" };
  if (body.length > BODY_MAX) return { ok: false, code: "long" };
  const gate = await canComment(env, pub, s, email);
  if (!gate.ok) return { ok: false, code: "denied" };
  const target = await findTarget(env, pub.id, input.target_type, input.target_id);
  if (!target) return { ok: false, code: "gone" };
  if (target.paid && !(await activeSubFor(env, pub.id, email))) return { ok: false, code: "denied" };
  let parent: CommentRow | null = null;
  if (input.parent_id) {
    parent = await env.DB.prepare("SELECT * FROM comments WHERE id = ? AND target_type = ? AND target_id = ? AND status = 'published'").bind(input.parent_id, target.type, target.id).first<CommentRow>();
    if (!parent) return { ok: false, code: "gone" };
    // One level of replies: answering a reply answers its thread.
    if (parent.parent_id) parent = await env.DB.prepare("SELECT * FROM comments WHERE id = ?").bind(parent.parent_id).first<CommentRow>();
    if (!parent) return { ok: false, code: "gone" };
  }
  if (!(await hit(`comment:${pub.id}:${email}`, 5)) || !(await hit(`comment-day:${pub.id}:${email}`, 50, 86_400_000))) return { ok: false, code: "rate" };
  const dup = await env.DB.prepare("SELECT 1 AS x FROM comments WHERE publication_id = ? AND email = ? AND body = ? AND created_at > ?").bind(pub.id, email, body, Date.now() - 600_000).first();
  if (dup) return { ok: false, code: "dup" };
  const member = await memberOf(env, pub.id, email);
  const words = (JSON.parse(s.blocked_words || "[]") as string[]).map((w) => w.toLowerCase()).filter(Boolean);
  const lower = body.toLowerCase();
  const held = words.some((w) => lower.includes(w)) ? "words" : linkCount(body) > MAX_LINKS ? "links" : s.moderation === "all" ? "moderation" : s.moderation === "first" && !member?.approved ? "first" : null;
  const now = Date.now();
  const name = await displayName(env, pub, email, member);
  const c: CommentRow = { id: prefixedId("cm"), account_id: pub.account_id, publication_id: pub.id, target_type: target.type, target_id: target.id, parent_id: parent?.id ?? null, email, name, body, is_author: 0, status: held ? "pending" : "published", held_reason: held, likes: 0, reports: 0, created_at: now, updated_at: now };
  await env.DB.batch([
    env.DB.prepare("INSERT INTO comments (id, account_id, publication_id, target_type, target_id, parent_id, email, name, body, is_author, status, held_reason, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,0,?,?,?,?)").bind(c.id, c.account_id, c.publication_id, c.target_type, c.target_id, c.parent_id, email, name, body, c.status, held, now, now),
    env.DB.prepare("INSERT INTO community_members (publication_id, email, created_at, updated_at) VALUES (?,?,?,?) ON CONFLICT(publication_id, email) DO NOTHING").bind(pub.id, email, now, now),
  ]);
  await afterComment(env, pub, s, c, target, parent);
  return { ok: true, comment: c };
}

/** E-mails (owner; the person replied to) and the webhook, once a comment exists or gets approved. */
export async function afterComment(env: Env, pub: PublicationRow, s: CommunityRow | null, c: CommentRow, target: Target, parent: CommentRow | null) {
  const t = C[cLang(pub.language)];
  const url = `${siteUrl(env, pub)}${target.path}#c-${c.id}`;
  const quote = `<blockquote style="margin:14px 0;padding:4px 0 4px 14px;border-left:3px solid #e4e4e7;color:#3f3f46">${bodyHtml(c.body.slice(0, 1200))}</blockquote>`;
  const button = (href: string, label: string) => `<p style="margin:18px 0 0"><a href="${esc(href)}" style="display:inline-block;background:${esc(pub.accent)};color:#ffffff;text-decoration:none;border-radius:10px;padding:11px 18px;font-weight:600">${esc(label)}</a></p>`;
  if (c.status === "published") {
    await emit(env, pub.account_id, "comment.created", { comment_id: c.id, publication_id: pub.id, target_type: c.target_type, target_id: c.target_id, parent_id: c.parent_id, name: c.name, email: c.email, body: c.body, url, created_at: new Date(c.created_at).toISOString() }).catch(() => null);
    // The person being answered (not the author replying to themselves, not someone who opted out).
    if (parent?.email && parent.email !== c.email) {
      const m = await memberOf(env, pub.id, parent.email);
      if (!m || m.notify_replies) {
        const { sendAsPublication } = await import("../routes/monetize-public");
        await sendAsPublication(env, pub as never, parent.email, { subject: t.newReply(target.title), text: `${c.name}: ${c.body}\n\n${url}`, html: layout({ preheader: t.newReply(target.title), title: t.newReply(target.title), body: `<p style="margin:0">${t.replyLead(esc(c.name), esc(target.title))}</p>${quote}${button(url, t.open)}<p style="margin:16px 0 0;font-size:12px;color:#71717a">${esc(t.off)}</p>`, footer: "" }) }, "community-reply").catch(() => null);
      }
    }
  }
  if (c.is_author || !s?.notify_owner) return;
  const owner = await env.DB.prepare("SELECT email FROM accounts WHERE id = ?").bind(pub.account_id).first<{ email: string }>();
  if (!owner?.email) return;
  const dash = `${(env.APP_URL ?? env.PUBLIC_URL).replace(/\/$/, "")}/community`;
  await sendSystemEmail(env, owner.email, { subject: t.newComment(target.title), text: `${c.name}: ${c.body}\n\n${c.status === "pending" ? `${t.pendingNote}\n` : ""}${dash}`, html: layout({ preheader: t.newComment(target.title), title: t.newComment(target.title), body: `<p style="margin:0">${t.ownerLead(esc(c.name), esc(target.title))}</p>${quote}${c.status === "pending" ? `<p style="margin:0;font-weight:600">${esc(t.pendingNote)}</p>` : ""}${button(c.status === "pending" ? dash : url, c.status === "pending" ? t.manage : t.open)}`, footer: "" }) }, "community-owner").catch(() => null);
}
