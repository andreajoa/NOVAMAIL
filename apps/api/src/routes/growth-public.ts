// Public growth pages (no login): recommendations right after signing up, and poll/survey voting.
// Served on the API host under /g and /f/rec. Work without JavaScript; a nonce'd script only auto-submits a
// one-click vote (link scanners never run it, so they can't vote).
import { escHtml, type FormConfig } from "@novamail/email";
import { Hono } from "hono";
import type { AppEnv, Env } from "../env";
import { base64url, sha256Hex, randomToken } from "../lib/crypto";
import { parseQuestions, pollResults, readVoterToken, recordPollAnswers, type PollRow } from "../lib/growth";
import { planOf } from "../lib/plans";
import { hit, htmlResponse, loadForm, pageShell, startSubscription, type FormRow } from "./forms";
import { siteUrl, type PublicationRow } from "./publications";

type Lang = "en" | "pt-BR" | "es";
const langOf = (l: string | null | undefined): Lang => (l === "pt-BR" || l === "es" ? l : "en");
const T = {
  en: {
    alsoTitle: "You might also like", alsoText: "Newsletters we read and recommend. Pick any and confirm by e-mail.", alsoBtn: "Subscribe to the selected", noThanks: "No thanks",
    recDone: "Almost there: check your inbox and confirm each newsletter you picked.", recNone: "Nothing selected.",
    vote: "Send", thanks: "Thanks for answering!", results: "Results so far", votes: (n: number) => `${n} ${n === 1 ? "answer" : "answers"}`, more: "A few more questions (optional)",
    closed: "This poll is closed.", notFound: "This poll doesn't exist.", answerHere: "Your answer", saving: "Saving your answer…", changed: "You can change your answer anytime from the e-mail.",
  },
  "pt-BR": {
    alsoTitle: "Você também pode gostar", alsoText: "Newsletters que lemos e recomendamos. Escolha quantas quiser e confirme pelo e-mail.", alsoBtn: "Assinar as escolhidas", noThanks: "Não, obrigado",
    recDone: "Quase lá: abra seu e-mail e confirme cada newsletter que você escolheu.", recNone: "Nenhuma escolhida.",
    vote: "Enviar", thanks: "Obrigado por responder!", results: "Resultado até agora", votes: (n: number) => `${n} ${n === 1 ? "resposta" : "respostas"}`, more: "Mais algumas perguntas (opcional)",
    closed: "Esta enquete está encerrada.", notFound: "Esta enquete não existe.", answerHere: "Sua resposta", saving: "Salvando sua resposta…", changed: "Você pode mudar sua resposta quando quiser pelo e-mail.",
  },
  es: {
    alsoTitle: "También te puede gustar", alsoText: "Boletines que leemos y recomendamos. Elige los que quieras y confirma por correo.", alsoBtn: "Suscribirme a los elegidos", noThanks: "No, gracias",
    recDone: "Casi listo: revisa tu correo y confirma cada boletín que elegiste.", recNone: "No elegiste ninguno.",
    vote: "Enviar", thanks: "¡Gracias por responder!", results: "Resultados hasta ahora", votes: (n: number) => `${n} ${n === 1 ? "respuesta" : "respuestas"}`, more: "Algunas preguntas más (opcional)",
    closed: "Esta encuesta está cerrada.", notFound: "Esta encuesta no existe.", answerHere: "Tu respuesta", saving: "Guardando tu respuesta…", changed: "Puedes cambiar tu respuesta cuando quieras desde el correo.",
  },
} as const;

const okHex = (c: string | null | undefined, d = "#18181b") => (c && /^#[0-9a-fA-F]{3,8}$/.test(c) ? c : d);

async function sign(env: Env, scope: string, value: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(`${env.ENCRYPTION_KEY}:${scope}`), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return base64url(new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value))).slice(0, 16));
}

type RecPub = PublicationRow & { rec_id: string; blurb: string | null; plan: string; account_status: string };

/** Active, public newsletters this one recommends (max 10). */
export async function recommendationsFor(env: Env, pubId: string): Promise<RecPub[]> {
  const r = await env.DB.prepare(
    `SELECT p.*, r.id AS rec_id, r.blurb, a.plan AS plan, a.status AS account_status FROM recommendations r
       JOIN publications p ON p.id = r.recommended_id JOIN accounts a ON a.id = p.account_id
      WHERE r.publication_id = ? AND p.status = 'active' AND a.status = 'active' AND p.form_id IS NOT NULL
        AND NOT EXISTS (SELECT 1 FROM boosts b WHERE b.rec_id = r.id AND b.rec_created = 1 AND b.status != 'active')
      ORDER BY r.position, r.created_at LIMIT 10`,
  ).bind(pubId).all<RecPub>();
  return r.results.filter((p) => planOf(p.plan).canSend);
}

const recCss = (ac: string) =>
  `.ok{margin:0 0 6px;font-size:21px}.box{max-width:520px;width:100%}.box h2{margin:22px 0 4px;font-size:17px}.muted{color:#52525b;font-size:14px;margin:0 0 12px}.rec{display:flex;gap:12px;align-items:flex-start;border:1px solid #e4e4e7;border-radius:12px;padding:12px;margin:8px 0;cursor:pointer}.rec input{margin-top:4px;width:18px;height:18px;accent-color:${ac}}.rec img{width:40px;height:40px;border-radius:10px;object-fit:cover}.rec b{display:block}.rec span{color:#52525b;font-size:13.5px;line-height:1.45}.row{display:flex;gap:10px;align-items:center;margin-top:14px;flex-wrap:wrap}.box button{background:${ac}!important}.skip{color:#71717a;font-size:14px}`;

/** Page shown after signing up on a newsletter website that recommends other newsletters, or null. */
export async function recommendationsAfterSignup(env: Env, f: FormRow & { cfg: FormConfig }, email: string, success: string, nonce: string) {
  const pub = await env.DB.prepare("SELECT * FROM publications WHERE form_id = ? AND account_id = ? AND status = 'active'").bind(f.id, f.account_id).first<PublicationRow>();
  if (!pub) return null;
  const recs = await recommendationsFor(env, pub.id);
  if (!recs.length) return null;
  const t = T[langOf(pub.language)];
  const ac = okHex(pub.accent);
  const sig = await sign(env, "rec", `${f.id}:${email}`);
  const items = recs
    .map((p) => `<label class="rec"><input type="checkbox" name="r" value="${escHtml(p.rec_id)}" checked>${p.logo_url ? `<img src="${escHtml(p.logo_url)}" alt="">` : ""}<div><b>${escHtml(p.name)}</b><span>${escHtml(p.blurb || p.tagline || "")}</span></div></label>`)
    .join("");
  const back = siteUrl(env, pub);
  const body = `<div class="box"><h1 class="ok">✓</h1><p>${escHtml(success)}</p><h2>${t.alsoTitle}</h2><p class="muted">${t.alsoText}</p><form method="post" action="${escHtml(`${env.PUBLIC_URL.replace(/\/$/, "")}/f/rec/${f.id}`)}"><input type="hidden" name="email" value="${escHtml(email)}"><input type="hidden" name="sig" value="${escHtml(sig)}">${items}<div class="row"><button type="submit">${t.alsoBtn}</button><a class="skip" href="${escHtml(back)}/">${t.noThanks}</a></div></form></div>`;
  return pageShell(pub.name, body, nonce, recCss(ac), pub.language);
}

export const publicGrowth = new Hono<AppEnv>();

/** POST /f/rec/<form>: subscribe the person to the recommended newsletters they ticked (always with e-mail confirmation). */
export async function handleRecommendationSignup(env: Env, formId: string, req: Request) {
  const nonce = randomToken(12);
  const fd = await req.formData().catch(() => new FormData());
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const sig = String(fd.get("sig") ?? "");
  const picks = fd.getAll("r").map(String).slice(0, 10);
  const f = await loadForm(env, formId);
  const pub = f ? await env.DB.prepare("SELECT * FROM publications WHERE form_id = ? AND account_id = ?").bind(f.id, f.account_id).first<PublicationRow>() : null;
  const t = T[langOf(pub?.language)];
  const page = (msg: string, status = 200) => htmlResponse(pageShell(pub?.name ?? "Newsletter", `<div class="box"><p>${escHtml(msg)}</p>${pub ? `<p><a href="${escHtml(siteUrl(env, pub))}/">← ${escHtml(pub.name)}</a></p>` : ""}</div>`, nonce), nonce, status);
  if (!f || !pub || !email.includes("@") || sig !== (await sign(env, "rec", `${f.id}:${email}`))) return page("This link is no longer valid.", 400);
  const ip = req.headers.get("cf-connecting-ip") ?? "0.0.0.0";
  if (!(await hit(env, `rec-ip:${ip}`, 6))) return page("Too many attempts. Please try again in a minute.", 429);
  if (!picks.length) return page(t.recNone);
  const recs = (await recommendationsFor(env, pub.id)).filter((p) => picks.includes(p.rec_id));
  const info = { ip, user_agent: (req.headers.get("user-agent") ?? "").slice(0, 300), page: siteUrl(env, pub) };
  for (const p of recs) {
    const target = await loadForm(env, p.form_id!);
    if (!target) continue;
    const r = await startSubscription(env, target, { email, rec: p.rec_id }, info, { forceConfirm: true });
    if (r === "pending") await env.DB.prepare("INSERT OR IGNORE INTO recommendation_signups (recommendation_id, email, status, created_at) VALUES (?,?, 'pending', ?)").bind(p.rec_id, email, Date.now()).run();
  }
  return page(t.recDone);
}

// ---------------------------------------------------------------- polls

async function loadPoll(env: Env, id: string) {
  const p = await env.DB.prepare("SELECT p.*, a.status AS account_status FROM polls p JOIN accounts a ON a.id = p.account_id WHERE p.id = ?").bind(id).first<PollRow & { account_status: string }>();
  if (!p || p.account_status !== "active") return null;
  const pub = p.publication_id ? await env.DB.prepare("SELECT * FROM publications WHERE id = ? AND account_id = ?").bind(p.publication_id, p.account_id).first<PublicationRow>() : null;
  return { poll: p, pub };
}

const pollCss = (ac: string) =>
  `.box{max-width:540px;width:100%}.brand{display:flex;gap:8px;align-items:center;font-weight:700;font-size:14px;color:#3f3f46;margin-bottom:6px}.brand img{width:26px;height:26px;border-radius:7px;object-fit:cover}h1{font-size:21px;line-height:1.3;margin:4px 0 14px}fieldset{border:0;padding:0;margin:0 0 18px}legend{font-weight:700;margin-bottom:8px}.opt{display:flex;gap:10px;align-items:center;border:1.5px solid #e4e4e7;border-radius:10px;padding:10px 12px;margin:6px 0;cursor:pointer}.opt input{accent-color:${ac};width:18px;height:18px}textarea{width:100%;min-height:90px;border:1.5px solid #e4e4e7;border-radius:10px;padding:10px;font:inherit;box-sizing:border-box}.box button{background:${ac}!important}.bar{margin:10px 0}.bar .l{display:flex;justify-content:space-between;font-size:14px;margin-bottom:4px}.bar .t{height:10px;border-radius:99px;background:#f4f4f5;overflow:hidden}.bar .f{height:100%;background:${ac};border-radius:99px}.bar.me .l{font-weight:700}.muted{color:#71717a;font-size:13px}.rh{font-size:16px;margin:18px 0 4px}.mh{font-size:16px;margin:22px 0 10px}.strong{font-weight:700}.mt{margin-top:16px}${Array.from({ length: 101 }, (_, i) => `.w${i}{width:${i}%}`).join("")}`;

function questionsForm(qs: ReturnType<typeof parseQuestions>, answered: Record<string, unknown>, action: string, t: (typeof T)[Lang], pre?: { q: string; a: number }) {
  const open = qs.filter((q) => answered[q.id] === undefined);
  if (!open.length) return "";
  const fields = open
    .map((q) =>
      q.type === "choice"
        ? `<fieldset><legend>${escHtml(q.label)}</legend>${(q.options ?? []).map((o, i) => `<label class="opt"><input type="radio" name="${escHtml(q.id)}" value="${i}"${pre && pre.q === q.id && pre.a === i ? " checked" : ""}${q.required ? " required" : ""}>${escHtml(o)}</label>`).join("")}</fieldset>`
        : `<fieldset><legend>${escHtml(q.label)}</legend><textarea name="${escHtml(q.id)}" maxlength="2000" placeholder="${escHtml(t.answerHere)}"${q.required ? " required" : ""}></textarea></fieldset>`,
    )
    .join("");
  return `<form method="post" action="${escHtml(action)}" id="pf">${fields}<button type="submit">${t.vote}</button></form>`;
}

async function resultsHtml(env: Env, poll: PollRow, mine: Record<string, unknown>, t: (typeof T)[Lang]) {
  if (!poll.show_results) return "";
  const res = await pollResults(env, poll, 0);
  return res
    .filter((q) => q.type === "choice")
    .map((q: any) => `<h2 class="rh">${escHtml(q.label)}</h2><p class="muted">${t.votes(q.total)}</p>${q.options.map((o: any, i: number) => `<div class="bar${mine[q.id] === i ? " me" : ""}"><div class="l"><span>${mine[q.id] === i ? "✓ " : ""}${escHtml(o.label)}</span><span>${o.percent}%</span></div><div class="t"><div class="f w${Math.max(0, Math.min(100, o.percent))}"></div></div></div>`).join("")}`)
    .join("");
}

async function renderPoll(env: Env, c: { req: { url: string } }, id: string, voter: { key: string; email: string | null } | null, mode: "view" | "voted", pre?: { q: string; a: number }, autosubmit = false) {
  const nonce = randomToken(12);
  const loaded = await loadPoll(env, id);
  const lang = langOf(loaded?.pub?.language);
  const t = T[lang];
  if (!loaded) return htmlResponse(pageShell("Poll", `<div class="box"><p>${t.notFound}</p></div>`, nonce), nonce, 404);
  const { poll, pub } = loaded;
  const ac = okHex(pub?.accent);
  const qs = parseQuestions(poll.questions);
  const mine = voter ? ((await env.DB.prepare("SELECT answers FROM poll_responses WHERE poll_id = ? AND voter = ?").bind(poll.id, voter.key).first<{ answers: string }>().then((r) => (r ? JSON.parse(r.answers) : {}))) as Record<string, unknown>) : {};
  const brand = pub ? `<div class="brand">${pub.logo_url ? `<img src="${escHtml(pub.logo_url)}" alt="">` : ""}${escHtml(pub.name)}</div>` : "";
  const action = new URL(c.req.url).pathname;
  let inner: string;
  if (poll.status !== "open") inner = `<p>${t.closed}</p>${await resultsHtml(env, poll, mine, t)}`;
  else if (autosubmit && pre) {
    inner = `<p>${t.saving}</p><form method="post" action="${escHtml(action)}" id="pf"><input type="hidden" name="${escHtml(pre.q)}" value="${pre.a}"><noscript><button type="submit">${t.vote}</button></noscript></form><script nonce="${nonce}">document.getElementById("pf").submit()</script>`;
  } else if (mode === "voted" || (voter && Object.keys(mine).length)) {
    const rest = questionsForm(qs, mine, action, t);
    inner = `<p class="strong">${escHtml(poll.thank_you || t.thanks)}</p>${await resultsHtml(env, poll, mine, t)}${rest ? `<h2 class="mh">${t.more}</h2>${rest}` : ""}${voter?.email ? `<p class="muted mt">${t.changed}</p>` : ""}`;
  } else inner = questionsForm(qs, mine, action, t, pre);
  return htmlResponse(pageShell(poll.title, `<div class="box">${brand}<h1>${escHtml(poll.title)}</h1>${inner}</div>`, nonce, pollCss(ac), lang), nonce);
}

const preOf = (u: URL) => {
  const q = u.searchParams.get("q");
  const a = parseInt(u.searchParams.get("a") ?? "", 10);
  return q && /^q\d{1,2}$/.test(q) && Number.isInteger(a) && a >= 0 && a < 20 ? { q, a } : undefined;
};

async function webVoter(env: Env, req: Request, pollId: string) {
  const ip = req.headers.get("cf-connecting-ip") ?? "0.0.0.0";
  return { key: `web:${(await sha256Hex(`${pollId}|${ip}|${req.headers.get("user-agent") ?? ""}`)).slice(0, 32)}`, email: null, ip };
}

async function readAnswers(req: Request) {
  const fd = await req.formData().catch(() => new FormData());
  const out: Record<string, string> = {};
  for (const [k, v] of fd.entries()) if (/^q\d{1,2}$/.test(k) && typeof v === "string") out[k] = v;
  return out;
}

// Subscriber link from a campaign: one click answers the first question (after a JS auto-submit).
publicGrowth.get("/poll/:id{poll_[a-z0-9]+}/:token", async (c) => {
  const id = c.req.param("id");
  const email = await readVoterToken(c.env, id, c.req.param("token"));
  if (!email) return renderPoll(c.env, c, id, null, "view");
  const pre = preOf(new URL(c.req.url));
  const voter = { key: email, email };
  const done = await c.env.DB.prepare("SELECT answers FROM poll_responses WHERE poll_id = ? AND voter = ?").bind(id, email).first<{ answers: string }>();
  // Already answered the same option: just show the results (no second write).
  if (pre && done && (JSON.parse(done.answers) as Record<string, number>)[pre.q] === pre.a) return renderPoll(c.env, c, id, voter, "voted");
  return renderPoll(c.env, c, id, voter, "view", pre, !!pre);
});

publicGrowth.post("/poll/:id{poll_[a-z0-9]+}/:token", async (c) => {
  const id = c.req.param("id");
  const email = await readVoterToken(c.env, id, c.req.param("token"));
  if (!email) return renderPoll(c.env, c, id, null, "view");
  const loaded = await loadPoll(c.env, id);
  if (loaded?.poll.status === "open") {
    const src = new URL(c.req.url).searchParams.get("s");
    await recordPollAnswers(c.env, loaded.poll, email, email, await readAnswers(c.req.raw), src && /^[A-Za-z0-9_-]{1,64}$/.test(src) ? src : "email");
  }
  return renderPoll(c.env, c, id, { key: email, email }, "voted");
});

// Public page (website, shared link): one answer per device.
publicGrowth.get("/poll/:id{poll_[a-z0-9]+}", async (c) => {
  const id = c.req.param("id");
  const v = await webVoter(c.env, c.req.raw, id);
  const pre = preOf(new URL(c.req.url));
  return renderPoll(c.env, c, id, v, "view", pre, false);
});

publicGrowth.post("/poll/:id{poll_[a-z0-9]+}", async (c) => {
  const id = c.req.param("id");
  const v = await webVoter(c.env, c.req.raw, id);
  if (!(await hit(c.env, `poll-ip:${v.ip}`, 30))) return c.text("Too many attempts. Please try again in a minute.", 429);
  const loaded = await loadPoll(c.env, id);
  if (loaded?.poll.status === "open") await recordPollAnswers(c.env, loaded.poll, v.key, null, await readAnswers(c.req.raw), "web");
  return renderPoll(c.env, c, id, v, "voted");
});
