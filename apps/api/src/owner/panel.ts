// Owner dashboard at novaemail.online/dashboard (André only, password).
// Everything that happens on the site and in the product: visitors (city, device, source, pages, clicks, time,
// scroll), who started signing up and never finished, who created an account, who is sending e-mail, who opened a
// checkout, who paid, who abandoned — with one-click recovery e-mails in the approved layout.
import type { Env } from "../env";
import { approvedEmail } from "../lib/approved-email";
import { b64decode, b64encode, base64url, safeEqual, sha256Hex } from "../lib/crypto";
import { PLANS, type PlanId } from "../lib/plans";
import { sendSystemEmail } from "../lib/system-mail";
import { collect, TRACK_JS } from "./track";
import { PANEL_CSS, PANEL_JS } from "./ui";

const COOKIE = "nm_owner";
const YEAR = 365 * 86400;
const enc = new TextEncoder();

const html = (body: string, status = 200, extra: Record<string, string> = {}) =>
  new Response(body, {
    status,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "x-robots-tag": "noindex, nofollow",
      "content-security-policy": "default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
      "x-content-type-options": "nosniff",
      "referrer-policy": "no-referrer",
      ...extra,
    },
  });
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", "cache-control": "no-store", "x-robots-tag": "noindex" } });

// ---------- password + session ----------
async function pbkdf2(password: string, salt: Uint8Array, iterations: number) {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, 256));
}

export async function checkPassword(stored: string | undefined, password: string) {
  const [alg, it, salt, hash] = (stored ?? "").split("$");
  if (alg !== "pbkdf2" || !it || !salt || !hash) return false;
  const got = await pbkdf2(password, b64decode(salt), Number(it));
  return safeEqual(b64encode(got), hash);
}

async function hmac(secret: string, msg: string) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return base64url(new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(msg))));
}

async function sessionToken(env: Env) {
  const exp = Math.floor(Date.now() / 1000) + YEAR;
  return `${exp}.${await hmac(env.DASHBOARD_PASSWORD_HASH!, `owner:${exp}`)}`;
}

async function authed(req: Request, env: Env) {
  if (!env.DASHBOARD_PASSWORD_HASH) return false;
  const v = (req.headers.get("cookie") ?? "").match(/(?:^|;\s*)nm_owner=([0-9]+)\.([A-Za-z0-9_-]+)/);
  if (!v || Number(v[1]) < Date.now() / 1000) return false;
  return safeEqual(v[2]!, await hmac(env.DASHBOARD_PASSWORD_HASH, `owner:${v[1]}`));
}

async function tooManyTries(env: Env, req: Request) {
  const key = (await sha256Hex(`login:${req.headers.get("cf-connecting-ip") ?? "x"}`)).slice(0, 32);
  const now = Date.now();
  const row = await env.DB.prepare("SELECT tries, window_at FROM owner_login WHERE key = ?").bind(key).first<{ tries: number; window_at: number }>();
  const fresh = !row || now - row.window_at > 15 * 60_000;
  await env.DB.prepare("INSERT INTO owner_login (key, tries, window_at) VALUES (?,?,?) ON CONFLICT(key) DO UPDATE SET tries = ?, window_at = ?")
    .bind(key, 1, now, fresh ? 1 : row!.tries + 1, fresh ? now : row!.window_at)
    .run();
  return !fresh && row!.tries >= 8;
}

const loginPage = (msg = "") => `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><meta name="color-scheme" content="dark"><title>NovaMail · Painel do dono</title><style>${PANEL_CSS}</style></head>
<body class="login"><form method="post" action="/dashboard/login" class="card">
<div class="brand"><i>✉</i> NovaMail <span>painel do dono</span></div>
<label>Senha<input type="password" name="password" autocomplete="current-password" required autofocus></label>
${msg ? `<p class="err">${msg}</p>` : ""}<button type="submit">Entrar</button>
<p class="mut">Login vale 1 ano neste navegador. Suas visitas deixam de contar nas estatísticas.</p></form></body></html>`;

const appPage = () => `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><meta name="color-scheme" content="dark"><title>NovaMail · Painel do dono</title><style>${PANEL_CSS}</style></head>
<body><div id="app"><p class="mut pad">Carregando…</p></div><script src="/dashboard/app.js" defer></script></body></html>`;

// ---------- data ----------
const DAY = 86_400_000;
type Row = Record<string, unknown>;
const all = async (env: Env, sql: string, ...b: unknown[]) => ((await env.DB.prepare(sql).bind(...b).all<Row>()).results ?? []) as Row[];
const one = async (env: Env, sql: string, ...b: unknown[]) => ((await env.DB.prepare(sql).bind(...b).first<Row>()) ?? {}) as Row;

async function data(env: Env, days: number) {
  const now = Date.now();
  const since = now - days * DAY;
  const sys = env.SYSTEM_ACCOUNT_ID ?? "";
  const [kpi, live, codes, signups, senders, paying, abandoned, paidN, opened, ctaVis] = await Promise.all([
    one(env, "SELECT COUNT(DISTINCT vid) AS visitors, COUNT(*) AS views FROM site_events WHERE kind = 'view' AND ts >= ?", since),
    one(env, "SELECT COUNT(DISTINCT vid) AS n FROM site_events WHERE ts >= ? AND vid <> 'server'", now - 5 * 60_000),
    one(env, "SELECT COUNT(*) AS n, SUM(completed_at IS NULL) AS open FROM signup_attempts WHERE first_at >= ?", since),
    one(env, "SELECT COUNT(*) AS n FROM accounts WHERE created_at >= ? AND plan <> 'internal' AND id <> ?", since, sys),
    one(env, "SELECT COUNT(DISTINCT e.account_id) AS n FROM emails e JOIN accounts a ON a.id = e.account_id WHERE e.created_at >= ? AND a.plan <> 'internal' AND a.id <> ?", since, sys),
    all(env, "SELECT plan, billing_interval FROM accounts WHERE stripe_subscription IS NOT NULL AND plan IN ('starter','pro','scale')"),
    one(env, "SELECT COUNT(*) AS n FROM checkouts WHERE status = 'open' AND created_at < ?", now - 30 * 60_000),
    one(env, "SELECT COUNT(*) AS n FROM checkouts WHERE status = 'paid' AND paid_at >= ?", since),
    one(env, "SELECT COUNT(DISTINCT account_id) AS n FROM checkouts WHERE created_at >= ?", since),
    one(env, "SELECT COUNT(DISTINCT vid) AS n FROM site_events WHERE kind = 'click' AND ts >= ? AND (href LIKE '%/login%' OR href LIKE '%/pricing%' OR href LIKE '%/pt/precos%')", since),
  ]);
  const mrr = paying.reduce((t, p) => {
    const price = PLANS[p.plan as PlanId]?.priceUsd ?? 0;
    return t + (p.billing_interval === "year" ? (price * 10) / 12 : price);
  }, 0);
  const avg = await one(env, "SELECT AVG(ms) AS ms, AVG(scroll) AS sc FROM site_events WHERE kind = 'leave' AND ts >= ? AND ms > 0", since);

  const [series, sources, pages, clicks, cities, devices, browsers, visitors] = await Promise.all([
    all(env, "SELECT CAST((ts - ?) / ? AS INTEGER) AS b, COUNT(DISTINCT vid) AS v, COUNT(*) AS pv FROM site_events WHERE kind = 'view' AND ts >= ? GROUP BY b ORDER BY b", since, days <= 1 ? 3_600_000 : DAY, since),
    all(env, "SELECT COALESCE(utm_source, ref, '(direto)') AS src, COUNT(DISTINCT vid) AS n FROM site_events WHERE kind = 'view' AND ts >= ? GROUP BY src ORDER BY n DESC LIMIT 25", since),
    all(env, `SELECT path, COUNT(*) AS views, COUNT(DISTINCT vid) AS people,
      (SELECT CAST(AVG(l.ms) AS INTEGER) FROM site_events l WHERE l.kind = 'leave' AND l.path = v.path AND l.ts >= ? AND l.ms > 0) AS ms
      FROM site_events v WHERE kind = 'view' AND ts >= ? GROUP BY path ORDER BY views DESC LIMIT 40`, since, since),
    all(env, "SELECT label, href, path, COUNT(*) AS n, COUNT(DISTINCT vid) AS people FROM site_events WHERE kind = 'click' AND ts >= ? GROUP BY label, href ORDER BY n DESC LIMIT 40", since),
    all(env, "SELECT city, region, country, COUNT(DISTINCT vid) AS n FROM site_events WHERE kind = 'view' AND ts >= ? GROUP BY city, region, country ORDER BY n DESC LIMIT 40", since),
    all(env, "SELECT device AS k, COUNT(DISTINCT vid) AS n FROM site_events WHERE kind = 'view' AND ts >= ? GROUP BY device ORDER BY n DESC", since),
    all(env, "SELECT browser || ' · ' || os AS k, COUNT(DISTINCT vid) AS n FROM site_events WHERE kind = 'view' AND ts >= ? GROUP BY k ORDER BY n DESC LIMIT 10", since),
    all(env, `SELECT vid, MIN(ts) AS first, MAX(ts) AS last,
        SUM(kind = 'view') AS views, SUM(kind = 'click') AS clicks, SUM(CASE WHEN kind = 'leave' THEN ms ELSE 0 END) AS ms, MAX(scroll) AS scroll,
        (SELECT path FROM site_events f WHERE f.vid = s.vid AND f.kind = 'view' ORDER BY f.ts LIMIT 1) AS landing,
        (SELECT COALESCE(utm_source, ref) FROM site_events f WHERE f.vid = s.vid AND f.kind = 'view' AND (f.utm_source IS NOT NULL OR f.ref IS NOT NULL) ORDER BY f.ts LIMIT 1) AS source,
        (SELECT utm_campaign FROM site_events f WHERE f.vid = s.vid AND f.utm_campaign IS NOT NULL ORDER BY f.ts LIMIT 1) AS campaign,
        MAX(city) AS city, MAX(region) AS region, MAX(country) AS country, MAX(device) AS device, MAX(browser) AS browser, MAX(os) AS os, MAX(lang) AS lang,
        (SELECT email FROM visitor_links k WHERE k.vid = s.vid ORDER BY k.ts DESC LIMIT 1) AS email
      FROM site_events s WHERE ts >= ? AND vid <> 'server' GROUP BY vid ORDER BY last DESC LIMIT 300`, since),
  ]);

  const accounts = await all(env, `SELECT a.id, a.name, a.email, a.plan, a.status, a.billing_interval AS interval, a.created_at, a.stripe_subscription IS NOT NULL AS subscribed,
      (SELECT MAX(u.last_login_at) FROM users u WHERE u.account_id = a.id) AS last_login,
      (SELECT COUNT(*) FROM emails e WHERE e.account_id = a.id) AS sent_total,
      (SELECT COUNT(*) FROM emails e WHERE e.account_id = a.id AND e.created_at >= ?) AS sent_range,
      (SELECT COUNT(*) FROM domains d WHERE d.account_id = a.id AND d.status = 'verified') AS domains,
      (SELECT COUNT(*) FROM contacts c WHERE c.account_id = a.id) AS contacts,
      (SELECT k.vid FROM visitor_links k WHERE k.email = a.email ORDER BY k.ts LIMIT 1) AS vid
    FROM accounts a WHERE a.id <> ? ORDER BY a.created_at DESC LIMIT 500`, since, sys).catch(() => [] as Row[]);
  // First touch for each account: where the person came from, landing page and city.
  for (const a of accounts) {
    if (!a.vid) continue;
    const f = await one(env, "SELECT COALESCE(utm_source, ref, '(direto)') AS source, utm_campaign AS campaign, path AS landing, city, region, country, device FROM site_events WHERE vid = ? AND kind = 'view' ORDER BY ts LIMIT 1", a.vid);
    Object.assign(a, f);
  }
  const attempts = await all(env, "SELECT email, first_at, last_at, tries, city, country, completed_at, reminder_at, vid FROM signup_attempts WHERE completed_at IS NULL ORDER BY last_at DESC LIMIT 300");
  const checkouts = await all(env, `SELECT c.session_id, c.email, c.plan, c.interval, c.status, c.created_at, c.paid_at, c.recovery_at, a.name
    FROM checkouts c LEFT JOIN accounts a ON a.id = c.account_id ORDER BY c.created_at DESC LIMIT 300`);
  const feed = await all(env, "SELECT ts, kind, label, path, city, country FROM site_events WHERE kind IN ('code','signup','login','checkout','paid') ORDER BY ts DESC LIMIT 60");

  return {
    now, days, since,
    kpi: {
      visitors: kpi.visitors ?? 0, views: kpi.views ?? 0, live: live.n ?? 0,
      avg_ms: Math.round(Number(avg.ms ?? 0)), avg_scroll: Math.round(Number(avg.sc ?? 0)),
      codes: codes.n ?? 0, incomplete: codes.open ?? 0, signups: signups.n ?? 0, senders: senders.n ?? 0,
      paying: paying.length, mrr: Math.round(mrr * 100) / 100, abandoned: abandoned.n ?? 0, paid: paidN.n ?? 0,
    },
    funnel: [
      ["Visitantes", kpi.visitors ?? 0], ["Clicaram em começar/preços", ctaVis.n ?? 0], ["Pediram o código", codes.n ?? 0],
      ["Criaram conta", signups.n ?? 0], ["Abriram o checkout", opened.n ?? 0], ["Pagaram", paidN.n ?? 0],
    ],
    series, sources, pages, clicks, cities, devices, browsers, visitors, accounts, attempts, checkouts, feed,
  };
}

// ---------- recovery e-mails (approved layout) ----------
async function langFor(env: Env, email: string): Promise<"en" | "pt"> {
  const r = await one(env, `SELECT COALESCE((SELECT lang FROM signup_attempts WHERE email = ?), (SELECT s.lang FROM site_events s JOIN visitor_links k ON k.vid = s.vid WHERE k.email = ? AND s.lang IS NOT NULL ORDER BY s.ts DESC LIMIT 1)) AS lang`, email, email);
  const l = String(r.lang ?? "");
  return /^pt/i.test(l) || (!l && /\.br$/i.test(email)) ? "pt" : "en";
}

export async function recoveryEmail(env: Env, type: "checkout" | "signup", email: string, plan?: string) {
  const lang = await langFor(env, email);
  const pt = lang === "pt";
  const app = env.APP_URL ?? "https://novaemail.online";
  const p = PLANS[(plan ?? "starter") as PlanId] ?? PLANS.starter;
  const stop = pt
    ? "Você recebeu este lembrete porque começou um cadastro em novaemail.online com este e-mail. Não quer lembretes? Responda PARAR."
    : "You got this reminder because you started at novaemail.online with this e-mail. Don't want reminders? Reply STOP.";
  return type === "checkout"
    ? approvedEmail({
        lang,
        subject: pt ? `Seu plano ${p.label} está a um clique` : `Your ${p.label} plan is one click away`,
        preheader: pt ? "Sua conta e tudo que você configurou estão salvos." : "Your account and everything you set up are saved.",
        title: pt ? "Termine seu plano" : "Finish your plan",
        paragraphs: pt
          ? [`Você começou a assinar o plano <b>${p.label}</b> (US$${p.priceUsd}/mês) e não terminou. Sua conta e tudo que você configurou estão salvos.`, "Dúvida sobre o plano? É só responder este e-mail: uma pessoa responde."]
          : [`You started subscribing to the <b>${p.label}</b> plan ($${p.priceUsd}/month) but didn't finish. Your account and everything you set up are saved.`, "Questions about the plan? Just reply to this e-mail: a person answers."],
        cta: pt ? "Terminar meu plano" : "Finish my plan",
        url: `${app}/plan`,
        legal: stop,
      })
    : approvedEmail({
        lang,
        subject: pt ? "Seu cadastro no NovaMail está quase pronto" : "Your NovaMail sign-up is almost done",
        preheader: pt ? "Peça um código novo em um clique." : "Get a new sign-in code in one click.",
        title: pt ? "Termine seu cadastro" : "Finish your sign-up",
        paragraphs: pt
          ? ["Você pediu um código de acesso e não terminou o cadastro. Peça um código novo em um clique.", "Configurar é grátis: você só paga quando escolher um plano."]
          : ["You asked for a sign-in code but didn't finish signing up. Get a new code in one click.", "Setting up is free: you only pay when you pick a plan."],
        cta: pt ? "Receber meu código" : "Get my code",
        url: `${app}/login?email=${encodeURIComponent(email)}`,
        legal: stop,
      });
}

async function recover(env: Env, body: { type?: string; id?: string }) {
  if (body.type === "checkout" && body.id) {
    const c = await one(env, "SELECT email, plan, status FROM checkouts WHERE session_id = ?", body.id);
    if (!c.email || c.status === "paid") return json({ error: "Checkout não encontrado ou já pago." }, 400);
    await sendSystemEmail(env, String(c.email), await recoveryEmail(env, "checkout", String(c.email), String(c.plan)), "recovery");
    await env.DB.prepare("UPDATE checkouts SET recovery_at = ? WHERE session_id = ?").bind(Date.now(), body.id).run();
    return json({ ok: true });
  }
  if (body.type === "signup" && body.id) {
    const s = await one(env, "SELECT email, completed_at FROM signup_attempts WHERE email = ?", body.id);
    if (!s.email || s.completed_at) return json({ error: "Cadastro não encontrado ou já concluído." }, 400);
    await sendSystemEmail(env, String(s.email), await recoveryEmail(env, "signup", String(s.email)), "recovery");
    await env.DB.prepare("UPDATE signup_attempts SET reminder_at = ? WHERE email = ?").bind(Date.now(), body.id).run();
    return json({ ok: true });
  }
  return json({ error: "Pedido inválido." }, 400);
}

const csvCell = (v: unknown) => {
  const s = v === null || v === undefined ? "" : typeof v === "number" && v > 1e12 ? new Date(v).toISOString() : String(v);
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

// ---------- router ----------
export async function ownerRoutes(req: Request, env: Env): Promise<Response | null> {
  const url = new URL(req.url);
  const path = url.pathname.replace(/\/+$/, "") || "/";
  if (path === "/t.js") return new Response(TRACK_JS, { headers: { "content-type": "text/javascript; charset=utf-8", "cache-control": "public, max-age=3600" } });
  if (path === "/e") return collect(req, env);
  if (path === "/stats-off") {
    const back = url.searchParams.get("back") ?? "/cookies";
    return new Response(null, { status: 303, headers: { location: /^\/(?!\/)[a-z0-9/_-]*$/i.test(back) ? back : "/cookies", "set-cookie": `nm_ign=1; Path=/; Max-Age=${YEAR}; Secure; SameSite=Lax`, "cache-control": "no-store" } });
  }
  if (path !== "/dashboard" && !path.startsWith("/dashboard/")) return null;

  if (!env.DASHBOARD_PASSWORD_HASH) return html(loginPage("Painel ainda sem senha configurada."), 503);

  if (path === "/dashboard/login" && req.method === "POST") {
    if (await tooManyTries(env, req)) return html(loginPage("Muitas tentativas. Espere 15 minutos."), 429);
    const form = await req.formData().catch(() => null);
    const pw = String(form?.get("password") ?? "").trim();
    if (!(await checkPassword(env.DASHBOARD_PASSWORD_HASH, pw))) return html(loginPage("Senha incorreta."), 401);
    const h = new Headers({ location: "/dashboard", "cache-control": "no-store" });
    h.append("set-cookie", `${COOKIE}=${await sessionToken(env)}; Path=/dashboard; Max-Age=${YEAR}; HttpOnly; Secure; SameSite=Strict`);
    h.append("set-cookie", `nm_ign=1; Path=/; Max-Age=${YEAR}; Secure; SameSite=Lax`);
    return new Response(null, { status: 303, headers: h });
  }
  if (path === "/dashboard/logout") {
    const h = new Headers({ location: "/dashboard", "cache-control": "no-store" });
    h.append("set-cookie", `${COOKIE}=; Path=/dashboard; Max-Age=0; HttpOnly; Secure; SameSite=Strict`);
    return new Response(null, { status: 303, headers: h });
  }
  if (!(await authed(req, env))) {
    return path.startsWith("/dashboard/api") || path.endsWith(".csv") ? json({ error: "login" }, 401) : html(loginPage());
  }
  if (path === "/dashboard") return html(appPage());
  if (path === "/dashboard/app.js") return new Response(PANEL_JS, { headers: { "content-type": "text/javascript; charset=utf-8", "cache-control": "no-store" } });
  if (path === "/dashboard/api/data") {
    const days = Math.max(1, Math.min(365, Number(url.searchParams.get("days") ?? 7) || 7));
    return json(await data(env, days));
  }
  if (path === "/dashboard/api/visitor") {
    const vid = url.searchParams.get("vid") ?? "";
    if (!/^[a-f0-9]{24}$/.test(vid)) return json({ error: "vid" }, 400);
    return json({ events: await all(env, "SELECT ts, kind, path, ref, utm_source, utm_campaign, label, href, ms, scroll, city, device, browser FROM site_events WHERE vid = ? ORDER BY ts DESC LIMIT 400", vid) });
  }
  if (path === "/dashboard/api/recover" && req.method === "POST") {
    if (req.headers.get("origin") && new URL(req.headers.get("origin")!).host !== url.host) return json({ error: "origin" }, 403);
    return recover(env, (await req.json().catch(() => ({}))) as { type?: string; id?: string });
  }
  if (path === "/dashboard/clientes.csv") {
    const d = await data(env, 3650);
    const cols = ["email", "name", "plan", "interval", "status", "created_at", "last_login", "sent_total", "domains", "contacts", "source", "campaign", "landing", "city", "region", "country", "device"];
    const body = [cols.join(","), ...d.accounts.map((a) => cols.map((k) => csvCell(a[k])).join(","))].join("\n");
    return new Response("﻿" + body, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="novamail-clientes.csv"', "cache-control": "no-store" } });
  }
  return json({ error: "not_found" }, 404);
}
