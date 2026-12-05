import { Hono } from "hono";
import { z } from "zod";
import type { AppEnv } from "../env";
import { prefixedId, randomToken } from "../lib/crypto";
import { refreshSiteDomain, renderSiteDomainShare } from "./publications";
import {
  autoConfigureDns,
  cleanDomainInput,
  extractRootDomain,
  inspectDomainDns,
  relativeHost,
  signDomainShareToken,
  toBindZoneFile,
  verifyDomainShareToken,
} from "../lib/dns-autoconfig";
import { ApiError, errors, zodMessage } from "../lib/http";
import { planOf } from "../lib/plans";
import { postalAdmin, type DnsRecord } from "../lib/postal";
import { sesCreateIdentity, sesDeleteIdentity, sesGetIdentity, sesRecords } from "../lib/ses";

const viaSes = (env: AppEnv["Bindings"]) => env.SENDING_NODE === "ses";
/** SES identities live in our AWS account, so one domain can belong to only one NovaMail account. */
const SES_PREFIX = "ses:";

export const domains = new Hono<AppEnv>();

function isPlatformDomain(env: AppEnv["Bindings"], name: string): boolean {
  const own = [env.SYSTEM_FROM, env.PUBLIC_URL].filter(Boolean).map((v) => String(v).replace(/^.*@|^https?:\/\//g, "").replace(/[>/].*$/, "").replace(/^api\./, ""));
  return own.some((d) => d === name || d.endsWith(`.${name}`));
}

const DOMAIN_RE = /^(?=.{4,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

const addSchema = z.object({
  name: z
    .string()
    .trim()
    .min(4)
    .max(320)
    .transform((v) => cleanDomainInput(v).cleaned)
    .refine((v) => DOMAIN_RE.test(v), "Must be a valid domain name, e.g. mail.example.com"),
  use_recommended: z.boolean().optional(),
});

/** DMARC is not checked by Postal but Gmail/Yahoo require it for bulk senders. */
export function withDmarc(name: string, records: DnsRecord[]): DnsRecord[] {
  if (records.some((r) => r.record === "dmarc")) return records;
  return [...records, { record: "dmarc", type: "TXT", name: `_dmarc.${name}`, value: "v=DMARC1; p=none; adkim=r; aspf=r;", required: false }];
}

function enrichRecords(domainName: string, records: DnsRecord[]) {
  const root = extractRootDomain(domainName);
  return records.map((r) => ({ ...r, short_name: relativeHost(r.name, root) }));
}

async function accountServer(c: { env: AppEnv["Bindings"] }, accountId: string) {
  const a = await c.env.DB.prepare("SELECT plan, postal_org, postal_server FROM accounts WHERE id = ?").bind(accountId).first<{ plan: string; postal_org: string | null; postal_server: string | null }>();
  if (!a?.postal_org || !a.postal_server) throw new ApiError(503, "account_not_provisioned", "Sending is being activated on NovaMail — domains can be connected as soon as it is live.");
  return a as { plan: string; postal_org: string; postal_server: string };
}

/** Pre-flight DNS inspection: detects Cloudflare, GoDaddy, Hostinger, Registro.br, Namecheap, Wix, etc. before adding. */
domains.get("/inspect", async (c) => {
  const raw = c.req.query("domain") ?? "";
  const info = cleanDomainInput(raw);
  if (!DOMAIN_RE.test(info.cleaned)) throw errors.validation("Enter your website or domain name, e.g. yourstore.com");
  const dns = await inspectDomainDns(info.cleaned);
  return c.json({ object: "domain_inspection", ...info, provider: dns.provider });
});

domains.post("/", async (c) => {
  const p = c.get("principal");
  const parsed = addSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) throw errors.validation(zodMessage(parsed.error));
  const info = cleanDomainInput(parsed.data.name);
  const name = parsed.data.use_recommended ? info.recommended : info.cleaned;
  if (!DOMAIN_RE.test(name)) throw errors.validation("Must be a valid domain name, e.g. mail.example.com");

  const a = viaSes(c.env)
    ? ((await c.env.DB.prepare("SELECT plan FROM accounts WHERE id = ?").bind(p.accountId).first<{ plan: string }>()) ?? { plan: "free" })
    : await accountServer(c, p.accountId);
  const count = await c.env.DB.prepare("SELECT COUNT(*) n FROM domains WHERE account_id = ?").bind(p.accountId).first<{ n: number }>();
  const plan = planOf(a.plan);
  if ((count?.n ?? 0) >= plan.domains) throw errors.quota(`The ${plan.label} plan allows ${plan.domains} domain(s).`);
  const exists = await c.env.DB.prepare("SELECT id FROM domains WHERE account_id = ? AND name = ?").bind(p.accountId, name).first();
  if (exists) throw errors.conflict(`${name} was already added.`);

  let ref: string;
  let records: DnsRecord[];
  if (viaSes(c.env)) {
    // Parent or child of a domain owned by another account would let it send as that brand.
    const taken = await c.env.DB.prepare("SELECT 1 FROM domains WHERE account_id <> ? AND (name = ? OR ? LIKE '%.' || name OR name LIKE '%.' || ?) LIMIT 1")
      .bind(p.accountId, name, name, name)
      .first();
    if (taken) throw errors.conflict(`${name} is already connected to another NovaMail account.`);
    const tokens = await sesCreateIdentity(c.env, name);
    ref = `${SES_PREFIX}${name}`;
    records = withDmarc(name, sesRecords(c.env, name, tokens));
  } else {
    const pa = a as unknown as { postal_org: string; postal_server: string };
    const r = await postalAdmin.addDomain(c.env, { org: pa.postal_org, server: pa.postal_server, name });
    ref = r.uuid;
    records = withDmarc(name, r.records);
  }
  const id = prefixedId("dom");
  await c.env.DB.prepare("INSERT INTO domains (id, account_id, name, status, postal_uuid, records, created_at) VALUES (?,?,?, 'pending', ?,?,?)")
    .bind(id, p.accountId, name, ref, JSON.stringify(records), Date.now())
    .run();
  return c.json({ object: "domain", id, name, root: extractRootDomain(name), status: "pending", records: enrichRecords(name, records) }, 201);
});

domains.get("/", async (c) => {
  const rows = await c.env.DB.prepare("SELECT id, name, status, created_at FROM domains WHERE account_id = ? ORDER BY created_at DESC").bind(c.get("principal").accountId).all();
  return c.json({ object: "list", data: rows.results.map((r) => ({ object: "domain", ...r, created_at: new Date(r.created_at as number).toISOString() })) });
});

domains.get("/:id", async (c) => {
  const r = await c.env.DB.prepare("SELECT * FROM domains WHERE id = ? AND account_id = ?").bind(c.req.param("id"), c.get("principal").accountId).first<Record<string, unknown>>();
  if (!r) throw errors.notFound("Domain");
  const name = r.name as string;
  const rawRecords = JSON.parse(r.records as string) as DnsRecord[];
  const records = enrichRecords(name, rawRecords);
  const live = c.req.query("live") === "1" ? await inspectDomainDns(name, rawRecords) : null;
  const shareTok = c.req.query("live") === "1" ? await signDomainShareToken(c.env.ENCRYPTION_KEY, r.id as string) : null;
  const base = c.env.APP_URL || c.env.PUBLIC_URL;
  return c.json({
    object: "domain",
    id: r.id,
    name,
    root: extractRootDomain(name),
    status: r.status,
    records,
    checks: JSON.parse(r.checks as string),
    ...(live ? { provider: live.provider, live_records: live.live_records, share_url: `${base}/d/${shareTok}` } : {}),
    created_at: new Date(r.created_at as number).toISOString(),
  });
});

domains.get("/:id/zonefile", async (c) => {
  const r = await c.env.DB.prepare("SELECT name, records FROM domains WHERE id = ? AND account_id = ?").bind(c.req.param("id"), c.get("principal").accountId).first<{ name: string; records: string }>();
  if (!r) throw errors.notFound("Domain");
  const zone = toBindZoneFile(r.name, JSON.parse(r.records) as DnsRecord[]);
  return new Response(zone, {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "content-disposition": `attachment; filename="novamail-dns-${r.name}.txt"`,
    },
  });
});

domains.post("/:id/share", async (c) => {
  const r = await c.env.DB.prepare("SELECT id, name FROM domains WHERE id = ? AND account_id = ?").bind(c.req.param("id"), c.get("principal").accountId).first<{ id: string; name: string }>();
  if (!r) throw errors.notFound("Domain");
  const tok = await signDomainShareToken(c.env.ENCRYPTION_KEY, r.id);
  const base = c.env.APP_URL || c.env.PUBLIC_URL;
  return c.json({ object: "domain_share", id: r.id, name: r.name, url: `${base}/d/${tok}`, expires_days: 7 });
});

export const autoSchema = z.discriminatedUnion("provider", [
  z.object({ provider: z.literal("cloudflare"), api_token: z.string().trim().min(10).max(200) }),
  z.object({ provider: z.literal("godaddy"), api_key: z.string().trim().min(8).max(200), api_secret: z.string().trim().min(8).max(200) }),
  z.object({ provider: z.literal("hostinger"), api_token: z.string().trim().min(10).max(300) }),
  z.object({ provider: z.literal("digitalocean"), api_token: z.string().trim().min(10).max(300) }),
  z.object({ provider: z.literal("porkbun"), api_key: z.string().trim().min(8).max(200), secret_api_key: z.string().trim().min(8).max(200) }),
]);

/** 1-click automatic DNS setup: publishes records directly to the customer's DNS provider and verifies immediately. */
domains.post("/:id/autoconfig", async (c) => {
  const p = c.get("principal");
  const d = await c.env.DB.prepare("SELECT id, name, postal_uuid, records FROM domains WHERE id = ? AND account_id = ?")
    .bind(c.req.param("id"), p.accountId)
    .first<{ id: string; name: string; postal_uuid: string; records: string }>();
  if (!d) throw errors.notFound("Domain");
  const body = autoSchema.safeParse(await c.req.json().catch(() => null));
  if (!body.success) throw errors.validation(zodMessage(body.error));
  const records = JSON.parse(d.records) as DnsRecord[];
  const configured = await autoConfigureDns(body.data, d.name, records);
  // Trigger an immediate verification pass (if SES/Postal already sees the records, status flips right away).
  const verified = await runVerify(c, p.accountId, d.id).catch(() => null);
  return c.json({
    object: "domain_autoconfig",
    id: d.id,
    name: d.name,
    ...configured,
    status: verified?.status ?? "pending",
    checks: verified?.checks ?? {},
  });
});

async function runVerify(c: { env: AppEnv["Bindings"] }, accountId: string, domainId: string) {
  const d = await c.env.DB.prepare("SELECT id, name, postal_uuid FROM domains WHERE id = ? AND account_id = ?").bind(domainId, accountId).first<{ id: string; name: string; postal_uuid: string }>();
  if (!d) throw errors.notFound("Domain");
  if (viaSes(c.env) && !d.postal_uuid?.startsWith(SES_PREFIX)) {
    const taken = await c.env.DB.prepare("SELECT 1 FROM domains WHERE account_id <> ? AND postal_uuid = ? LIMIT 1").bind(accountId, `${SES_PREFIX}${d.name}`).first();
    if (taken) throw errors.conflict(`${d.name} is already connected to another NovaMail account.`);
    const tokens = await sesCreateIdentity(c.env, d.name);
    d.postal_uuid = `${SES_PREFIX}${d.name}`;
    await c.env.DB.prepare("UPDATE domains SET postal_uuid = ?, status = 'pending', records = ? WHERE id = ?")
      .bind(d.postal_uuid, JSON.stringify(withDmarc(d.name, sesRecords(c.env, d.name, tokens))), d.id)
      .run();
  }
  let status: "verified" | "pending";
  let checks: Record<string, string | null>;
  let records: DnsRecord[];
  if (d.postal_uuid?.startsWith(SES_PREFIX)) {
    const idn = await sesGetIdentity(c.env, d.name);
    if (!idn) throw new ApiError(409, "domain_missing", `${d.name} is no longer registered for sending. Remove it and add it again.`);
    const dkim = idn.DkimAttributes?.Status ?? "NOT_STARTED";
    const mailFrom = idn.MailFromAttributes?.MailFromDomainStatus ?? "PENDING";
    status = idn.VerifiedForSendingStatus && dkim === "SUCCESS" ? "verified" : "pending";
    checks = { dkim: dkim === "SUCCESS" ? "OK" : dkim, return_path: mailFrom === "SUCCESS" ? "OK" : mailFrom };
    records = withDmarc(d.name, sesRecords(c.env, d.name, idn.DkimAttributes?.Tokens ?? []));
  } else {
    const a = await accountServer(c, accountId);
    const r = await postalAdmin.checkDomain(c.env, { org: a.postal_org, server: a.postal_server, uuid: d.postal_uuid });
    status = r.verified && r.dns_ok ? "verified" : "pending";
    checks = r.checks;
    records = withDmarc(d.name, r.records);
  }
  await c.env.DB.prepare("UPDATE domains SET status = ?, checks = ?, records = ?, verified_at = CASE WHEN ? = 'verified' THEN COALESCE(verified_at, ?) ELSE verified_at END WHERE id = ?")
    .bind(status, JSON.stringify(checks), JSON.stringify(records), status, Date.now(), d.id)
    .run();
  return { object: "domain" as const, id: d.id, name: d.name, status, checks };
}

domains.post("/:id/verify", async (c) => c.json(await runVerify(c, c.get("principal").accountId, c.req.param("id"))));

domains.delete("/:id", async (c) => {
  const p = c.get("principal");
  const d = await c.env.DB.prepare("SELECT id, postal_uuid FROM domains WHERE id = ? AND account_id = ?").bind(c.req.param("id"), p.accountId).first<{ id: string; postal_uuid: string }>();
  if (!d) throw errors.notFound("Domain");
  if (d.postal_uuid?.startsWith(SES_PREFIX)) {
    const name = d.postal_uuid.slice(SES_PREFIX.length);
    const shared = await c.env.DB.prepare("SELECT 1 FROM domains WHERE name = ? AND id <> ? LIMIT 1").bind(name, d.id).first();
    if (!shared && !isPlatformDomain(c.env, name)) await sesDeleteIdentity(c.env, name);
  } else if (!viaSes(c.env)) {
    const a = await accountServer(c, p.accountId);
    await postalAdmin.removeDomain(c.env, { org: a.postal_org, server: a.postal_server, uuid: d.postal_uuid });
  }
  await c.env.DB.prepare("DELETE FROM domains WHERE id = ?").bind(d.id).run();
  return c.json({ object: "domain", id: d.id, deleted: true });
});

// ---------------- Public 7-day read-only DNS setup page (/d/:token) ----------------

export const publicDomains = new Hono<AppEnv>();

const escH = (s: string) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

async function resolveSharedDomain(env: AppEnv["Bindings"], token: string) {
  const id = await verifyDomainShareToken(env.ENCRYPTION_KEY, token);
  if (!id) return null;
  return env.DB.prepare("SELECT id, account_id, name, status, records, checks FROM domains WHERE id = ?")
    .bind(id)
    .first<{ id: string; account_id: string; name: string; status: string; records: string; checks: string }>();
}

publicDomains.get("/:token/zonefile", async (c) => {
  const d = await resolveSharedDomain(c.env, c.req.param("token"));
  if (!d) return c.text("Link expired or invalid.", 404);
  const zone = toBindZoneFile(d.name, JSON.parse(d.records) as DnsRecord[]);
  return new Response(zone, {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "content-disposition": `attachment; filename="novamail-dns-${d.name}.txt"`,
    },
  });
});

publicDomains.post("/:token/verify", async (c) => {
  const tok = c.req.param("token");
  const sharedId = await verifyDomainShareToken(c.env.ENCRYPTION_KEY, tok);
  if (sharedId?.startsWith("pub_")) {
    await refreshSiteDomain(c.env, sharedId).catch(() => null);
    return c.redirect(`/d/${encodeURIComponent(tok)}?checked=1`, 303);
  }
  const d = await resolveSharedDomain(c.env, tok);
  if (!d) return c.text("Link expired or invalid.", 404);
  await runVerify(c, d.account_id, d.id).catch(() => null);
  return c.redirect(`/d/${encodeURIComponent(tok)}?checked=1`, 303);
});

publicDomains.get("/:token", async (c) => {
  const tok = c.req.param("token");
  const sharedId = await verifyDomainShareToken(c.env.ENCRYPTION_KEY, tok);
  if (sharedId?.startsWith("pub_")) {
    const ptLang = c.req.query("lang") === "pt" || (!c.req.query("lang") && /^pt/i.test(c.req.header("accept-language") ?? ""));
    return renderSiteDomainShare(c.env, sharedId, tok, ptLang, c.req.query("checked") === "1");
  }
  const d = await resolveSharedDomain(c.env, tok);
  const nonce = randomToken(12);
  const pt = c.req.query("lang") === "pt" || (!c.req.query("lang") && /^pt/i.test(c.req.header("accept-language") ?? ""));
  if (!d) {
    return new Response(
      `<!doctype html><html lang="${pt ? "pt-BR" : "en"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>NovaMail DNS</title></head><body style="font:16px/1.6 system-ui,sans-serif;padding:48px 20px;text-align:center;background:#fafafa;color:#18181b"><h1>${pt ? "Link expirado ou inválido" : "Setup link expired or invalid"}</h1><p>${pt ? "Peça um novo link para o responsável pela conta NovaMail." : "Ask the NovaMail account owner to generate a fresh setup link."}</p></body></html>`,
      { status: 404, headers: { "content-type": "text/html; charset=utf-8", "x-robots-tag": "noindex" } },
    );
  }
  const rawRecords = JSON.parse(d.records) as DnsRecord[];
  const root = extractRootDomain(d.name);
  const records = enrichRecords(d.name, rawRecords);
  const live = await inspectDomainDns(d.name, rawRecords);
  const steps = pt ? live.provider.steps_pt : live.provider.steps_en;
  const verified = d.status === "verified";

  const html = `<!doctype html><html lang="${pt ? "pt-BR" : "en"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>DNS · ${escH(d.name)} | NovaMail</title>
<style nonce="${nonce}">
*{box-sizing:border-box}body{margin:0;background:#fafafa;color:#18181b;font:15px/1.6 ui-sans-serif,system-ui,-apple-system,sans-serif;padding:32px 16px}
main{max-width:780px;margin:0 auto}.card{background:#fff;border:1px solid #e4e4e7;border-radius:16px;padding:22px;margin-bottom:16px}
h1{font-size:24px;margin:0 0 6px;letter-spacing:-.02em}h2{font-size:16px;margin:0 0 10px}p{margin:0 0 10px;color:#52525b}
.top{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;margin-bottom:20px}
.pill{display:inline-block;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:700;border:1px solid #18181b;background:${verified ? "#18181b" : "#fff"};color:${verified ? "#fff" : "#18181b"}}
.btn{display:inline-flex;align-items:center;gap:6px;background:#18181b;color:#fff;border:1px solid #18181b;border-radius:10px;padding:10px 16px;font:600 14px inherit;text-decoration:none;cursor:pointer}
.btn.g{background:#fff;color:#18181b;border-color:#d4d4d8}
.rec{border:1px solid #e4e4e7;border-radius:12px;padding:14px;margin-top:10px}
.rec-h{display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:12px;margin-bottom:8px}
.type{background:#18181b;color:#fff;padding:2px 7px;border-radius:5px;font-family:ui-monospace,monospace;font-weight:700}
.grid{display:grid;gap:8px}@media(min-width:640px){.grid{grid-template-columns:1fr 1fr 1.6fr}}
.box{background:#f4f4f5;border-radius:8px;padding:8px 10px;display:flex;justify-content:space-between;align-items:center;gap:8px;min-width:0}
.box small{display:block;font-size:10px;text-transform:uppercase;color:#71717a;font-weight:600}
code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;word-break:break-all}
.cp{border:1px solid #d4d4d8;background:#fff;border-radius:6px;padding:4px 8px;font-size:11px;font-weight:600;cursor:pointer;flex-shrink:0}
</style></head><body><main>
<div class="top">
  <div><h1>✉ NovaMail · ${escH(d.name)}</h1><p>${pt ? `Configuração segura de DNS para a zona ${escH(root)}` : `Safe DNS configuration for zone ${escH(root)}`}</p></div>
  <span class="pill">${verified ? (pt ? "✓ Domínio verificado e ativo" : "✓ Verified & ready to send") : (pt ? "Aguardando DNS" : "Waiting for DNS")}</span>
</div>
<div class="card">
  <h2>${pt ? `Provedor detectado: ${escH(live.provider.name)}` : `Detected DNS provider: ${escH(live.provider.name)}`}</h2>
  <ol style="margin:0;padding-left:20px;color:#52525b">${steps.map((s) => `<li>${escH(s)}</li>`).join("")}</ol>
  <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:14px">
    ${live.provider.panel_url ? `<a class="btn g" href="${escH(live.provider.panel_url)}" target="_blank" rel="noopener">${pt ? `Abrir painel ${escH(live.provider.name)} ↗` : `Open ${escH(live.provider.name)} DNS ↗`}</a>` : ""}
    <a class="btn g" href="/d/${encodeURIComponent(tok)}/zonefile">${pt ? "Baixar arquivo de zona (.txt)" : "Download Zone File (.txt)"}</a>
    <form method="post" action="/d/${encodeURIComponent(tok)}/verify" style="margin:0"><button class="btn" type="submit">${pt ? "Verificar DNS agora" : "Verify DNS now"}</button></form>
  </div>
</div>
<div class="card">
  <h2>${pt ? "Registros DNS para adicionar" : "DNS records to publish"}</h2>
  <p>${pt ? "Seus e-mails atuais (Google Workspace, Microsoft 365, Titan, Zoho) continuam funcionando normalmente." : "Your existing company inbox (Google Workspace, Microsoft 365, Zoho) will keep working untouched."}</p>
  ${records.map((r) => {
    const st = live.live_records[`${r.type}:${r.name}`];
    return `<div class="rec"><div class="rec-h"><span class="type">${escH(r.type)}</span><b>${escH(r.record.replace("_", " ").toUpperCase())}</b>${r.priority !== undefined ? `<span>· ${pt ? "Prioridade" : "Priority"} ${r.priority}</span>` : ""}<span style="margin-left:auto;font-weight:700">${st === "propagated" ? (pt ? "✓ Encontrado no DNS" : "✓ Live in DNS") : (pt ? "○ Pendente" : "○ Not seen yet")}</span></div>
    <div class="grid">
      <div class="box"><div><small>${pt ? "Nome curto (GoDaddy/Registro.br/Hostinger)" : "Short host (most panels)"}</small><code>${escH(r.short_name)}</code></div><button class="cp" data-copy="${escH(r.short_name)}">${pt ? "Copiar" : "Copy"}</button></div>
      <div class="box"><div><small>${pt ? "Nome completo" : "Full host"}</small><code>${escH(r.name)}</code></div><button class="cp" data-copy="${escH(r.name)}">${pt ? "Copiar" : "Copy"}</button></div>
      <div class="box"><div><small>${pt ? "Valor / Destino" : "Value / Points to"}</small><code>${escH(r.value)}</code></div><button class="cp" data-copy="${escH(r.value)}">${pt ? "Copiar" : "Copy"}</button></div>
    </div></div>`;
  }).join("")}
</div>
</main><script nonce="${nonce}">document.querySelectorAll("[data-copy]").forEach(b=>b.addEventListener("click",()=>{navigator.clipboard.writeText(b.dataset.copy);const o=b.textContent;b.textContent="✓";setTimeout(()=>b.textContent=o,1200)}));</script></body></html>`;

  return new Response(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "x-robots-tag": "noindex",
      "content-security-policy": `default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'`,
    },
  });
});
