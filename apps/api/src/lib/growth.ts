// Growth tools (beehiiv parity, phase 3): referral program with rewards and polls/surveys.
// Referrals only count after the friend confirms the e-mail (double opt-in) and while they stay subscribed.
import type { Env, Principal } from "../env";
import { base64url } from "./crypto";
import { emit } from "./events";
import { sendOne } from "../routes/emails";
import { applyTags } from "../routes/funnels";
import { siteUrl, type PublicationRow } from "../routes/publications";

export interface Milestone {
  count: number;
  name: string;
  description?: string;
  image_url?: string;
  kind: "link" | "code" | "manual";
  value?: string;
}
export interface ReferralProgramRow {
  publication_id: string;
  account_id: string;
  enabled: number;
  milestones: string;
  from_addr: string | null;
  notify_each: number;
  updated_at: number;
}

const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const ALNUM = "abcdefghijkmnpqrstuvwxyz23456789"; // no 0/o/1/l: easy to read aloud

export function shortId(len = 10) {
  const b = crypto.getRandomValues(new Uint8Array(len));
  return [...b].map((x) => ALNUM[x % ALNUM.length]).join("");
}

type Lang = "en" | "pt-BR" | "es";
const langOf = (l: string | null | undefined): Lang => (l === "pt-BR" || l === "es" ? l : "en");

const T = {
  en: {
    newRefSubject: (n: number) => (n === 1 ? "Your first referral just joined 🎉" : `+1 referral: you now have ${n}`),
    newRef: (n: number) => `Someone you invited just confirmed their subscription. You now have <b>${n}</b> ${n === 1 ? "referral" : "referrals"}.`,
    next: (left: number, name: string) => `Only <b>${left}</b> more to unlock <b>${esc(name)}</b>.`,
    allDone: "You've unlocked every reward. Thank you for sharing!",
    hub: "See your progress and your link",
    rewardSubject: (name: string) => `You unlocked: ${name}`,
    rewardIntro: (n: number) => `Thanks for sharing! ${n} ${n === 1 ? "friend" : "friends"} joined with your link, so this reward is yours:`,
    open: "Get your reward",
    code: "Your code",
    manual: "We'll get in touch to deliver it.",
    keep: "Keep sharing your link:",
    footer: (pub: string) => `You get this because you subscribe to ${pub} and joined its referral program.`,
  },
  "pt-BR": {
    newRefSubject: (n: number) => (n === 1 ? "Sua primeira indicação chegou 🎉" : `+1 indicação: agora você tem ${n}`),
    newRef: (n: number) => `Alguém que você convidou acabou de confirmar a inscrição. Agora você tem <b>${n}</b> ${n === 1 ? "indicação" : "indicações"}.`,
    next: (left: number, name: string) => `Faltam só <b>${left}</b> para liberar <b>${esc(name)}</b>.`,
    allDone: "Você liberou todos os prêmios. Obrigado por compartilhar!",
    hub: "Ver seu progresso e seu link",
    rewardSubject: (name: string) => `Você ganhou: ${name}`,
    rewardIntro: (n: number) => `Obrigado por compartilhar! ${n} ${n === 1 ? "pessoa entrou" : "pessoas entraram"} pelo seu link, então este prêmio é seu:`,
    open: "Pegar meu prêmio",
    code: "Seu código",
    manual: "Vamos entrar em contato para entregar.",
    keep: "Continue compartilhando seu link:",
    footer: (pub: string) => `Você recebe isto porque assina ${pub} e participa do programa de indicação.`,
  },
  es: {
    newRefSubject: (n: number) => (n === 1 ? "Llegó tu primera referencia 🎉" : `+1 referencia: ahora tienes ${n}`),
    newRef: (n: number) => `Alguien que invitaste acaba de confirmar su suscripción. Ahora tienes <b>${n}</b> ${n === 1 ? "referencia" : "referencias"}.`,
    next: (left: number, name: string) => `Solo faltan <b>${left}</b> para desbloquear <b>${esc(name)}</b>.`,
    allDone: "Desbloqueaste todos los premios. ¡Gracias por compartir!",
    hub: "Ver tu progreso y tu enlace",
    rewardSubject: (name: string) => `Ganaste: ${name}`,
    rewardIntro: (n: number) => `¡Gracias por compartir! ${n} ${n === 1 ? "persona se unió" : "personas se unieron"} con tu enlace, así que este premio es tuyo:`,
    open: "Obtener mi premio",
    code: "Tu código",
    manual: "Te contactaremos para entregarlo.",
    keep: "Sigue compartiendo tu enlace:",
    footer: (pub: string) => `Recibes esto porque estás suscrito a ${pub} y participas en su programa de referencias.`,
  },
} as const;

export const parseMilestones = (raw: string | null | undefined): Milestone[] => {
  try {
    const v = JSON.parse(raw || "[]");
    return Array.isArray(v) ? (v as Milestone[]).sort((a, b) => a.count - b.count) : [];
  } catch {
    return [];
  }
};

export async function programFor(env: Env, pubId: string) {
  return env.DB.prepare("SELECT * FROM referral_programs WHERE publication_id = ?").bind(pubId).first<ReferralProgramRow>();
}

/** The newsletter website that collects sign-ups into this list (oldest first), if any. */
export async function pubForAudience(env: Env, accountId: string, audienceId: string) {
  return env.DB.prepare("SELECT * FROM publications WHERE account_id = ? AND audience_id = ? AND status = 'active' ORDER BY created_at LIMIT 1").bind(accountId, audienceId).first<PublicationRow>();
}

/** Each subscriber's personal referral code for one newsletter (created on first use). */
export async function referralCode(env: Env, pub: Pick<PublicationRow, "id" | "account_id">, email: string) {
  const e = email.toLowerCase();
  const cur = await env.DB.prepare("SELECT code FROM referral_codes WHERE publication_id = ? AND email = ?").bind(pub.id, e).first<{ code: string }>();
  if (cur) return cur.code;
  for (let i = 0; i < 4; i++) {
    const code = shortId(8);
    const r = await env.DB.prepare("INSERT OR IGNORE INTO referral_codes (code, publication_id, account_id, email, created_at) VALUES (?,?,?,?,?)").bind(code, pub.id, pub.account_id, e, Date.now()).run();
    if (r.meta.changes) return code;
    const again = await env.DB.prepare("SELECT code FROM referral_codes WHERE publication_id = ? AND email = ?").bind(pub.id, e).first<{ code: string }>();
    if (again) return again.code;
  }
  throw new Error("could not allocate a referral code");
}

/** Confirmed referrals of one person whose friends are still subscribed. */
export async function referralCount(env: Env, pub: Pick<PublicationRow, "id" | "audience_id">, email: string) {
  const r = await env.DB.prepare(
    `SELECT COUNT(*) AS n FROM referrals r JOIN contacts c ON c.audience_id = ? AND c.email = r.referred_email AND c.unsubscribed = 0
      WHERE r.publication_id = ? AND r.referrer_email = ? AND r.status = 'confirmed'`,
  ).bind(pub.audience_id, pub.id, email.toLowerCase()).first<{ n: number }>();
  return r?.n ?? 0;
}

const nextMilestone = (ms: Milestone[], n: number) => ms.find((m) => m.count > n) ?? null;

/** Merge tags for campaigns: {{referral_url}}, {{referral_hub_url}}, {{referral_count}}, {{referral_next_reward}}, {{referral_next_left}}. */
export async function referralVars(env: Env, pub: PublicationRow, program: ReferralProgramRow | null, email: string) {
  const code = await referralCode(env, pub, email);
  const root = siteUrl(env, pub);
  const n = await referralCount(env, pub, email);
  const next = nextMilestone(parseMilestones(program?.milestones), n);
  return {
    referral_url: `${root}/?ref=${code}`,
    referral_hub_url: `${root}/r/${code}`,
    referral_count: String(n),
    referral_next_reward: next?.name ?? "",
    referral_next_left: next ? String(next.count - n) : "0",
  };
}

export const REFERRAL_TAG_RE = /\{\{\s*referral_(url|hub_url|count|next_reward|next_left)\s*\}\}/;

function branded(pub: PublicationRow, title: string, body: string, footer: string) {
  const ac = /^#[0-9a-fA-F]{3,8}$/.test(pub.accent) ? pub.accent : "#18181b";
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(title)}</title></head><body style="margin:0;background:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#18181b">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:32px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:540px;background:#ffffff;border-radius:14px;border:1px solid #e4e4e7;border-top:4px solid ${ac}">
<tr><td style="padding:26px 30px 6px;font-size:14px;font-weight:700">${pub.logo_url ? `<img src="${esc(pub.logo_url)}" alt="" width="28" height="28" style="border-radius:7px;vertical-align:middle;margin-right:8px">` : ""}${esc(pub.name)}</td></tr>
<tr><td style="padding:6px 30px 28px;font-size:15px;line-height:1.6"><h1 style="margin:8px 0 12px;font-size:21px;line-height:1.3">${esc(title)}</h1>${body}</td></tr></table>
<p style="max-width:540px;margin:14px auto 0;font-size:12px;line-height:1.5;color:#71717a">${esc(footer)}</p></td></tr></table></body></html>`;
}

const button = (pub: PublicationRow, href: string, label: string) => {
  const ac = /^#[0-9a-fA-F]{3,8}$/.test(pub.accent) ? pub.accent : "#18181b";
  return `<p style="margin:20px 0"><a href="${esc(href)}" style="display:inline-block;background:${ac};color:#ffffff;text-decoration:none;font-weight:600;padding:12px 20px;border-radius:10px">${esc(label)}</a></p>`;
};

async function sendAs(env: Env, pub: PublicationRow, program: ReferralProgramRow, to: string, subject: string, html: string, text: string, idem: string) {
  if (!program.from_addr) return;
  const principal: Principal = { accountId: pub.account_id, apiKeyId: `referral:${pub.id}`, permission: "full", domainId: null };
  try {
    await sendOne(env, principal, { from: program.from_addr, to: [to], subject, html, text, tags: [{ name: "category", value: "referral" }] }, idem);
  } catch (e) {
    console.log(JSON.stringify({ level: "warn", referral_mail: String(e).slice(0, 200), pub: pub.id }));
  }
}

/**
 * Called when someone joins a list through a form with ?ref=<code>. Counts the referral only when the
 * subscription was confirmed by e-mail, the person is new to the list and did not refer themselves.
 */
export async function recordReferral(env: Env, f: { account_id: string; audience_id: string }, referredEmail: string, code: string, o: { confirmed: boolean; wasMember: boolean }) {
  const c = await env.DB.prepare("SELECT * FROM referral_codes WHERE code = ? AND account_id = ?").bind(code.toLowerCase(), f.account_id).first<{ publication_id: string; email: string }>();
  if (!c) return null;
  const pub = await env.DB.prepare("SELECT * FROM publications WHERE id = ? AND audience_id = ?").bind(c.publication_id, f.audience_id).first<PublicationRow>();
  if (!pub) return null;
  const program = await programFor(env, pub.id);
  if (!program?.enabled) return null;
  const referred = referredEmail.toLowerCase();
  const reason = referred === c.email ? "self" : o.wasMember ? "already_subscribed" : !o.confirmed ? "not_confirmed" : null;
  const now = Date.now();
  const ins = await env.DB.prepare("INSERT OR IGNORE INTO referrals (publication_id, account_id, referrer_email, referred_email, status, reason, created_at) VALUES (?,?,?,?,?,?,?)")
    .bind(pub.id, pub.account_id, c.email, referred, reason ? "rejected" : "confirmed", reason, now).run();
  if (!ins.meta.changes || reason) return { counted: false, reason: reason ?? "duplicate" };

  // The referrer must still be subscribed to earn credit.
  const referrer = await env.DB.prepare("SELECT unsubscribed FROM contacts WHERE audience_id = ? AND email = ?").bind(pub.audience_id, c.email).first<{ unsubscribed: number }>();
  if (!referrer || referrer.unsubscribed) return { counted: false, reason: "referrer_gone" };
  const n = await referralCount(env, pub, c.email);
  await emit(env, pub.account_id, "referral.confirmed", { publication_id: pub.id, referrer: c.email, referred, referral_count: n });
  await applyTags(env, pub.account_id, c.email, ["referrer"], []);

  const ms = parseMilestones(program.milestones);
  const t = T[langOf(pub.language)];
  const root = siteUrl(env, pub);
  const hub = `${root}/r/${code.toLowerCase()}`;
  const link = `${root}/?ref=${code.toLowerCase()}`;
  const earned = await grantMilestones(env, pub, program, c.email, n, ms, hub, link);
  if (program.notify_each && !earned) {
    const next = nextMilestone(ms, n);
    const body = `<p>${t.newRef(n)}</p>${next ? `<p>${t.next(next.count - n, next.name)}</p>` : ms.length ? `<p>${t.allDone}</p>` : ""}<p>${t.keep}<br><a href="${esc(link)}">${esc(link)}</a></p>${button(pub, hub, t.hub)}`;
    const text = `${t.newRef(n).replace(/<[^>]+>/g, "")}\n${next ? t.next(next.count - n, next.name).replace(/<[^>]+>/g, "") + "\n" : ""}\n${t.keep} ${link}\n${t.hub}: ${hub}`;
    await sendAs(env, pub, program, c.email, t.newRefSubject(n), branded(pub, t.newRefSubject(n), body, t.footer(pub.name)), text, `ref:${pub.id}:${referred}`);
  }
  return { counted: true, referrer: c.email, count: n };
}

/** Gives every milestone reached and not yet given; returns how many were new. */
export async function grantMilestones(env: Env, pub: PublicationRow, program: ReferralProgramRow, email: string, n: number, ms: Milestone[], hub: string, link: string) {
  const t = T[langOf(pub.language)];
  let earned = 0;
  for (const m of ms.filter((x) => x.count <= n)) {
    const now = Date.now();
    const ins = await env.DB.prepare("INSERT OR IGNORE INTO referral_rewards (publication_id, account_id, email, milestone, name, kind, status, created_at) VALUES (?,?,?,?,?,?,?,?)")
      .bind(pub.id, pub.account_id, email, m.count, m.name, m.kind, m.kind === "manual" ? "pending" : "sent", now).run();
    if (!ins.meta.changes) continue;
    earned++;
    await emit(env, pub.account_id, "referral.reward_earned", { publication_id: pub.id, email, milestone: m.count, reward: m.name, kind: m.kind });
    await applyTags(env, pub.account_id, email, [`referral:${m.count}`], []);
    const deliver =
      m.kind === "link" && m.value ? button(pub, m.value, t.open)
      : m.kind === "code" && m.value ? `<p style="margin:18px 0">${t.code}:</p><p style="font:700 22px/1.2 ui-monospace,Menlo,monospace;letter-spacing:.06em;background:#f4f4f5;border-radius:10px;padding:14px 16px;display:inline-block">${esc(m.value)}</p>`
      : `<p>${t.manual}</p>`;
    const body = `<p>${t.rewardIntro(n)}</p>${m.image_url ? `<p><img src="${esc(m.image_url)}" alt="" style="max-width:100%;border-radius:10px"></p>` : ""}<p style="font-size:17px"><b>${esc(m.name)}</b></p>${m.description ? `<p>${esc(m.description)}</p>` : ""}${deliver}<p style="color:#52525b">${t.keep}<br><a href="${esc(link)}">${esc(link)}</a></p>`;
    const text = `${t.rewardIntro(n)}\n\n${m.name}\n${m.description ?? ""}\n${m.kind === "link" && m.value ? `${t.open}: ${m.value}` : m.kind === "code" && m.value ? `${t.code}: ${m.value}` : t.manual}\n\n${t.keep} ${link}\n${hub}`;
    await sendAs(env, pub, program, email, t.rewardSubject(m.name), branded(pub, t.rewardSubject(m.name), body, t.footer(pub.name)), text, `reward:${pub.id}:${email}:${m.count}`);
  }
  return earned;
}

// ---------------------------------------------------------------- polls & surveys

export interface Question { id: string; type: "choice" | "text"; label: string; options?: string[]; required?: boolean }
export interface PollRow {
  id: string;
  account_id: string;
  publication_id: string | null;
  title: string;
  questions: string;
  thank_you: string | null;
  tag_voters: number;
  show_results: number;
  status: string;
  responses: number;
  created_at: number;
  updated_at: number;
}

async function hmac(env: Env, msg: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(`${env.ENCRYPTION_KEY}:poll`), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return base64url(new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(msg))).slice(0, 12));
}
const b64 = (s: string) => base64url(new TextEncoder().encode(s));
const unb64 = (s: string) => {
  try {
    return new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0)));
  } catch {
    return null;
  }
};

/** Signed, per-subscriber voting token (so a forwarded e-mail can't vote as someone else, and no login is needed). */
export async function voterToken(env: Env, pollId: string, email: string) {
  const e = email.toLowerCase();
  return `${b64(e)}.${await hmac(env, `${pollId}:${e}`)}`;
}
export async function readVoterToken(env: Env, pollId: string, token: string) {
  const [a, sig] = token.split(".");
  if (!a || !sig) return null;
  const e = unb64(a);
  if (!e || !e.includes("@")) return null;
  return (await hmac(env, `${pollId}:${e}`)) === sig ? e : null;
}

export const parseQuestions = (raw: string): Question[] => {
  try {
    return JSON.parse(raw) as Question[];
  } catch {
    return [];
  }
};

/** Tag added to whoever picks an option: poll_<id>:<question>.<option> (usable in segments and automations). */
export const pollTag = (pollId: string, qIndex: number, opt: number) => `${pollId}:${qIndex + 1}.${opt + 1}`.toLowerCase().slice(0, 40);

export const POLL_TAG_RE = /\{\{\s*poll:(poll_[a-z0-9]{6,20})\s*\}\}/g;

function pollBlock(poll: PollRow, q: Question, href: (i: number) => string, accent: string) {
  const ac = /^#[0-9a-fA-F]{3,8}$/.test(accent) ? accent : "#18181b";
  const rows = (q.options ?? [])
    .map((o, i) => `<tr><td style="padding:4px 0"><a href="${esc(href(i))}" style="display:block;border:1.5px solid ${ac};border-radius:10px;padding:11px 14px;color:#18181b;text-decoration:none;font-weight:600;font-size:15px">${esc(o)}</a></td></tr>`)
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" data-nm-poll="${esc(poll.id)}" style="margin:18px 0;border:1px solid #e4e4e7;border-radius:14px"><tr><td style="padding:18px 18px 12px"><p style="margin:0 0 10px;font-weight:700;font-size:16px;line-height:1.4">${esc(q.label)}</p><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}</table></td></tr></table>`;
}

async function pollsById(env: Env, accountId: string, ids: string[]) {
  if (!ids.length) return new Map<string, PollRow>();
  const r = await env.DB.prepare(`SELECT * FROM polls WHERE account_id = ? AND id IN (${ids.map(() => "?").join(",")})`).bind(accountId, ...ids).all<PollRow>();
  return new Map(r.results.map((p) => [p.id, p]));
}

/**
 * Replaces {{poll:poll_xxx}} in a campaign with clickable answers for one subscriber. The first question is
 * answered in one click from the e-mail; the rest of a survey opens on the poll page.
 */
export async function renderPollsForRecipient(env: Env, accountId: string, html: string | null, text: string | null, email: string, source: string, accent = "#18181b", cache?: Map<string, PollRow>) {
  const hay = `${html ?? ""}\n${text ?? ""}`;
  const ids = [...new Set([...hay.matchAll(POLL_TAG_RE)].map((m) => m[1]!))];
  if (!ids.length) return { html, text };
  const polls = cache ?? new Map<string, PollRow>();
  const missing = ids.filter((i) => !polls.has(i));
  for (const [k, v] of await pollsById(env, accountId, missing)) polls.set(k, v);
  const blocks = new Map<string, { html: string; text: string }>();
  for (const id of ids) {
    const p = polls.get(id);
    if (!p) {
      blocks.set(id, { html: "", text: "" });
      continue;
    }
    const tok = await voterToken(env, p.id, email);
    const base = `${env.PUBLIC_URL.replace(/\/$/, "")}/g/poll/${p.id}/${tok}`;
    const qs = parseQuestions(p.questions);
    const first = qs[0];
    if (first?.type === "choice") {
      const href = (i: number) => `${base}?q=${encodeURIComponent(first.id)}&a=${i}&s=${encodeURIComponent(source)}`;
      blocks.set(id, { html: pollBlock(p, first, href, accent), text: `${first.label}\n${(first.options ?? []).map((o, i) => `- ${o}: ${href(i)}`).join("\n")}` });
    } else {
      const ac = /^#[0-9a-fA-F]{3,8}$/.test(accent) ? accent : "#18181b";
      blocks.set(id, { html: `<p style="margin:18px 0"><a href="${esc(base)}?s=${encodeURIComponent(source)}" style="display:inline-block;background:${ac};color:#fff;text-decoration:none;font-weight:600;padding:12px 20px;border-radius:10px">${esc(p.title)} →</a></p>`, text: `${p.title}: ${base}?s=${encodeURIComponent(source)}` });
    }
  }
  const rep = (s: string | null, k: "html" | "text") => (s == null ? s : s.replace(POLL_TAG_RE, (_m, id: string) => blocks.get(id)?.[k] ?? ""));
  return { html: rep(html, "html"), text: rep(text, "text") };
}

/** Same poll on the website version of a campaign: answers go to the public poll page (one vote per device). */
export async function renderPollsForWeb(env: Env, accountId: string, html: string, accent = "#18181b") {
  const ids = [...new Set([...html.matchAll(POLL_TAG_RE)].map((m) => m[1]!))];
  if (!ids.length) return html;
  const polls = await pollsById(env, accountId, ids);
  return html.replace(POLL_TAG_RE, (_m, id: string) => {
    const p = polls.get(id);
    if (!p) return "";
    const base = `${env.PUBLIC_URL.replace(/\/$/, "")}/g/poll/${p.id}`;
    const first = parseQuestions(p.questions)[0];
    if (first?.type === "choice") return pollBlock(p, first, (i) => `${base}?q=${encodeURIComponent(first.id)}&a=${i}`, accent);
    return `<p><a href="${esc(base)}">${esc(p.title)} →</a></p>`;
  });
}

/** Saves (or updates) one person's answers, keeps the counter and the option tags in step. */
export async function recordPollAnswers(env: Env, poll: PollRow, voter: string, email: string | null, answers: Record<string, string | number>, source: string | null) {
  const qs = parseQuestions(poll.questions);
  const clean: Record<string, string | number> = {};
  for (const q of qs) {
    const v = answers[q.id];
    if (v === undefined || v === null || v === "") continue;
    if (q.type === "choice") {
      const i = typeof v === "number" ? v : parseInt(String(v), 10);
      if (Number.isInteger(i) && i >= 0 && i < (q.options?.length ?? 0)) clean[q.id] = i;
    } else clean[q.id] = String(v).trim().slice(0, 2000);
  }
  if (!Object.keys(clean).length) return null;
  const now = Date.now();
  const prev = await env.DB.prepare("SELECT answers FROM poll_responses WHERE poll_id = ? AND voter = ?").bind(poll.id, voter).first<{ answers: string }>();
  const old = prev ? (JSON.parse(prev.answers) as Record<string, string | number>) : {};
  const merged = { ...old, ...clean };
  if (prev) await env.DB.prepare("UPDATE poll_responses SET answers = ?, updated_at = ? WHERE poll_id = ? AND voter = ?").bind(JSON.stringify(merged), now, poll.id, voter).run();
  else {
    await env.DB.batch([
      env.DB.prepare("INSERT INTO poll_responses (poll_id, voter, email, answers, source, created_at, updated_at) VALUES (?,?,?,?,?,?,?)").bind(poll.id, voter, email, JSON.stringify(merged), source, now, now),
      env.DB.prepare("UPDATE polls SET responses = responses + 1 WHERE id = ?").bind(poll.id),
    ]);
  }
  if (email && poll.tag_voters) {
    const add: string[] = [];
    const remove: string[] = [];
    qs.forEach((q, qi) => {
      if (q.type !== "choice" || clean[q.id] === undefined) return;
      add.push(pollTag(poll.id, qi, clean[q.id] as number));
      if (old[q.id] !== undefined && old[q.id] !== clean[q.id]) remove.push(pollTag(poll.id, qi, old[q.id] as number));
    });
    if (add.length) await applyTags(env, poll.account_id, email, add, remove);
  }
  await emit(env, poll.account_id, "poll.responded", { poll_id: poll.id, poll: poll.title, email, answers: Object.fromEntries(qs.filter((q) => merged[q.id] !== undefined).map((q) => [q.label, q.type === "choice" ? q.options![merged[q.id] as number] : merged[q.id]])) });
  return merged;
}

/** Per-question results: option counts for choices, latest answers for text questions. */
export async function pollResults(env: Env, poll: PollRow, textLimit = 50) {
  const qs = parseQuestions(poll.questions);
  const out = [];
  for (const q of qs) {
    if (q.type === "choice") {
      const r = await env.DB.prepare("SELECT json_extract(answers, ?) AS v, COUNT(*) AS n FROM poll_responses WHERE poll_id = ? AND json_extract(answers, ?) IS NOT NULL GROUP BY v")
        .bind(`$.${q.id}`, poll.id, `$.${q.id}`).all<{ v: number; n: number }>();
      const counts = (q.options ?? []).map((_, i) => r.results.find((x) => Number(x.v) === i)?.n ?? 0);
      const total = counts.reduce((a, b) => a + b, 0);
      out.push({ id: q.id, type: q.type, label: q.label, options: (q.options ?? []).map((o, i) => ({ label: o, count: counts[i]!, percent: total ? Math.round((counts[i]! / total) * 100) : 0, tag: poll.tag_voters ? pollTag(poll.id, qs.indexOf(q), i) : null })), total });
    } else {
      const r = await env.DB.prepare("SELECT json_extract(answers, ?) AS v, email, updated_at FROM poll_responses WHERE poll_id = ? AND json_extract(answers, ?) IS NOT NULL ORDER BY updated_at DESC LIMIT ?")
        .bind(`$.${q.id}`, poll.id, `$.${q.id}`, textLimit).all<{ v: string; email: string | null; updated_at: number }>();
      const total = await env.DB.prepare("SELECT COUNT(*) AS n FROM poll_responses WHERE poll_id = ? AND json_extract(answers, ?) IS NOT NULL").bind(poll.id, `$.${q.id}`).first<{ n: number }>();
      out.push({ id: q.id, type: q.type, label: q.label, answers: r.results.map((x) => ({ text: String(x.v), email: x.email, at: x.updated_at })), total: total?.n ?? 0 });
    }
  }
  return out;
}
