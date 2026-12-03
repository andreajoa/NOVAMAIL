// 1-click & layperson-friendly domain setup:
// 1. Cleans pasted URLs/emails ("https://www.Loja.com.br/" -> "mail.loja.com.br" safe subdomain)
// 2. Detects the customer's DNS provider live over Cloudflare DoH (1.1.1.1) + checks propagation per record
// 3. Publishes all DKIM/SPF/MX/DMARC records in one click via Cloudflare, GoDaddy, Hostinger, DigitalOcean or Porkbun APIs (credentials used in memory only, never stored)
// 4. Exports standard BIND zone files and signs 7-day read-only setup links (/d/:token) for a colleague or web designer.

import { b64decode, base64url, safeEqual } from "./crypto";
import { ApiError, errors } from "./http";
import type { DnsRecord } from "./postal";

const DOH = "https://cloudflare-dns.com/dns-query";

const MULTI_PART_TLDS = new Set([
  "com.br", "net.br", "org.br", "gov.br", "edu.br", "art.br", "ind.br", "imb.br", "adv.br", "med.br", "odo.br", "eng.br",
  "co.uk", "org.uk", "me.uk", "ltd.uk",
  "com.au", "net.au", "org.au", "edu.au", "asn.au", "id.au",
  "co.nz", "org.nz", "co.za", "com.mx", "com.ar", "com.co", "com.pe", "com.pt", "co.jp", "co.in", "com.sg",
]);

export function extractRootDomain(hostname: string): string {
  const clean = hostname.trim().toLowerCase().replace(/\.$/, "");
  const parts = clean.split(".").filter(Boolean);
  if (parts.length <= 2) return clean;
  const last2 = `${parts[parts.length - 2]}.${parts[parts.length - 1]}`;
  if (MULTI_PART_TLDS.has(last2) && parts.length >= 3) {
    return `${parts[parts.length - 3]}.${last2}`;
  }
  return last2;
}

/** Accepts a domain, full URL, or email address and returns a clean domain + safe subdomain recommendation. */
export function cleanDomainInput(raw: string): {
  cleaned: string;
  root: string;
  recommended: string;
  is_root: boolean;
} {
  let s = String(raw ?? "").trim().toLowerCase();
  if (s.includes("@") && !s.startsWith("http")) s = s.split("@").pop() ?? s;
  s = s.replace(/^[a-z]+:\/\//i, "").split(/[/?#:\s]/)[0] ?? "";
  s = s.replace(/^\.+|\.+$/g, "");
  if (s.startsWith("www.") && s.split(".").length > 2) s = s.slice(4);
  const root = extractRootDomain(s);
  const isRoot = s === root;
  return {
    cleaned: s,
    root,
    recommended: isRoot ? `mail.${root}` : s,
    is_root: isRoot,
  };
}

export function relativeHost(recordName: string, rootDomain: string): string {
  const n = recordName.trim().toLowerCase().replace(/\.$/, "");
  const r = rootDomain.trim().toLowerCase().replace(/\.$/, "");
  if (n === r) return "@";
  if (n.endsWith(`.${r}`)) return n.slice(0, -(r.length + 1));
  return n;
}

export type ProviderId =
  | "cloudflare"
  | "godaddy"
  | "hostinger"
  | "digitalocean"
  | "porkbun"
  | "registrobr"
  | "namecheap"
  | "squarespace"
  | "wix"
  | "route53"
  | "vercel"
  | "hostgator"
  | "locaweb"
  | "uolhost"
  | "ionos"
  | "generic";

export interface DetectedProvider {
  id: ProviderId;
  name: string;
  autoconfig: boolean;
  zone_import: boolean;
  panel_url: string | null;
  token_url: string | null;
  nameservers: string[];
  domain_connect: string | null;
  steps_en: string[];
  steps_pt: string[];
}

interface ProviderMeta {
  id: ProviderId;
  name: string;
  match: RegExp;
  autoconfig: boolean;
  zone_import: boolean;
  panel: (root: string) => string | null;
  tokenUrl?: string;
  en: string[];
  pt: string[];
}

const PROVIDERS: ProviderMeta[] = [
  {
    id: "cloudflare",
    name: "Cloudflare",
    match: /\.ns\.cloudflare\.com$/i,
    autoconfig: true,
    zone_import: true,
    panel: () => "https://dash.cloudflare.com/",
    tokenUrl: "https://dash.cloudflare.com/profile/api-tokens",
    en: [
      "Click '1-Click Auto-Connect' below and paste a one-time Cloudflare 'Edit zone DNS' API token — NovaMail creates every record automatically with proxy turned OFF.",
      "Prefer not to use a token? Download the Zone File below and import it under Cloudflare → DNS → Records → Import and Export.",
    ],
    pt: [
      "Clique em 'Conectar em 1 clique' abaixo e cole um token 'Edit zone DNS' da Cloudflare — o NovaMail cria todos os registros sozinho (com nuvem cinza/DNS only).",
      "Prefere sem token? Baixe o arquivo de zona abaixo e importe em Cloudflare → DNS → Registros → Importar e Exportar.",
    ],
  },
  {
    id: "godaddy",
    name: "GoDaddy",
    match: /domaincontrol\.com$/i,
    autoconfig: true,
    zone_import: true,
    panel: (r) => `https://dcc.godaddy.com/manage/${r}/dns`,
    tokenUrl: "https://developer.godaddy.com/keys",
    en: [
      "Use '1-Click Auto-Connect' with a GoDaddy Production API Key + Secret, or open GoDaddy DNS Management with the button below.",
      "If adding manually, paste the short Host name (without your domain at the end) for each CNAME, MX and TXT record.",
    ],
    pt: [
      "Use 'Conectar em 1 clique' com sua chave de API da GoDaddy, ou abra o Gerenciamento de DNS da GoDaddy no botão abaixo.",
      "Se colar manualmente, use o Nome curto (sem repetir seu domínio no final) em cada registro CNAME, MX e TXT.",
    ],
  },
  {
    id: "hostinger",
    name: "Hostinger",
    match: /(dns-parking\.com|hostinger\.)/i,
    autoconfig: true,
    zone_import: false,
    panel: () => "https://hpanel.hostinger.com/domains",
    tokenUrl: "https://hpanel.hostinger.com/profile/api",
    en: [
      "Use '1-Click Auto-Connect' with a Hostinger API token (hPanel → Profile → API), or open hPanel → Domains → DNS / Nameservers.",
      "Paste each record using the short Host name shown below, then click Verify.",
    ],
    pt: [
      "Use 'Conectar em 1 clique' com um token de API da Hostinger (hPanel → Perfil → API), ou abra hPanel → Domínios → DNS / Nameservers.",
      "Cole cada registro usando o Nome curto mostrado abaixo e clique em Verificar DNS.",
    ],
  },
  {
    id: "digitalocean",
    name: "DigitalOcean",
    match: /\.digitalocean\.com$/i,
    autoconfig: true,
    zone_import: false,
    panel: (r) => `https://cloud.digitalocean.com/networking/domains/${r}`,
    tokenUrl: "https://cloud.digitalocean.com/account/api/tokens",
    en: ["Connect in 1 click with a DigitalOcean Personal Access Token, or paste the records under Networking → Domains."],
    pt: ["Conecte em 1 clique com um token da DigitalOcean, ou cole os registros em Networking → Domains."],
  },
  {
    id: "porkbun",
    name: "Porkbun",
    match: /\.porkbun\.com$/i,
    autoconfig: true,
    zone_import: false,
    panel: (r) => `https://porkbun.com/account/domainsSpeedy?editDNS=${r}`,
    tokenUrl: "https://porkbun.com/account/api",
    en: ["Enable API access on your domain in Porkbun and use 1-Click Auto-Connect, or paste the records on the DNS screen."],
    pt: ["Ative o acesso via API no domínio na Porkbun e use o 1-Clique, ou cole os registros na tela de DNS."],
  },
  {
    id: "registrobr",
    name: "Registro.br",
    match: /\.dns\.br$/i,
    autoconfig: false,
    zone_import: false,
    panel: () => "https://registro.br/painel/",
    en: [
      "Open Registro.br → click your domain → scroll to DNS → click 'Configurar zona DNS' (and 'Modo avançado' if shown).",
      "Click '+ Nova entrada' for each row below using the short Host name, then click 'Salvar alterações'.",
    ],
    pt: [
      "Abra o painel do Registro.br → clique no seu domínio → role até DNS → clique em 'Configurar zona DNS' (se aparecer, ative 'Modo avançado').",
      "Clique em '+ Nova entrada' para cada linha abaixo usando o Nome curto e finalize em 'Salvar alterações'.",
    ],
  },
  {
    id: "namecheap",
    name: "Namecheap",
    match: /(registrar-servers\.com|namecheaphosting\.com)$/i,
    autoconfig: false,
    zone_import: false,
    panel: (r) => `https://ap.www.namecheap.com/domains/domaincontrolpanel/${r}/advancedns`,
    en: [
      "Open Namecheap → Domain List → Manage → Advanced DNS.",
      "Under Host Records, click 'Add New Record' for each item below using the short Host name (without your domain appended).",
    ],
    pt: [
      "Abra Namecheap → Domain List → Manage → Advanced DNS.",
      "Em Host Records, clique em 'Add New Record' para cada linha abaixo usando o Nome curto.",
    ],
  },
  {
    id: "squarespace",
    name: "Squarespace / Google Domains",
    match: /(googledomains\.com|squarespacedns\.com)$/i,
    autoconfig: false,
    zone_import: false,
    panel: () => "https://account.squarespace.com/domains",
    en: ["Open Squarespace Domains → click your domain → DNS → Custom Records, then add each row using the short Host name."],
    pt: ["Abra Squarespace Domains → clique no domínio → DNS → Custom Records e adicione cada linha usando o Nome curto."],
  },
  {
    id: "wix",
    name: "Wix",
    match: /\.wixdns\.net$/i,
    autoconfig: false,
    zone_import: false,
    panel: () => "https://manage.wix.com/account/domains",
    en: ["Open Wix Domains → click '...' next to your domain → Manage DNS Records, then add the CNAME, MX and TXT records below."],
    pt: ["Abra Domínios no Wix → clique nos '...' ao lado do domínio → Gerenciar registros DNS e adicione os registros CNAME, MX e TXT abaixo."],
  },
  {
    id: "route53",
    name: "Amazon Route 53",
    match: /\.awsdns-/i,
    autoconfig: false,
    zone_import: true,
    panel: () => "https://console.aws.amazon.com/route53/v2/hostedzones",
    en: ["Open Route 53 → Hosted zones → your domain → 'Import zone file' and paste/upload the Zone File from NovaMail in one step."],
    pt: ["Abra o Route 53 → Hosted zones → seu domínio → 'Import zone file' e importe o arquivo de zona do NovaMail de uma só vez."],
  },
  {
    id: "vercel",
    name: "Vercel DNS",
    match: /\.vercel-dns\.com$/i,
    autoconfig: false,
    zone_import: false,
    panel: () => "https://vercel.com/dashboard/domains",
    en: ["Open Vercel → Domains → click your domain → DNS Records, then add each record using the short Host name."],
    pt: ["Abra Vercel → Domains → clique no domínio → DNS Records e adicione cada registro usando o Nome curto."],
  },
  {
    id: "hostgator",
    name: "HostGator",
    match: /hostgator\./i,
    autoconfig: false,
    zone_import: false,
    panel: () => "https://cliente.hostgator.com.br/dominios",
    en: ["Open your HostGator portal (or cPanel → Zone Editor) → Manage DNS and add the 5 records below."],
    pt: ["Abra o Portal do Cliente HostGator → Domínios → Alterar DNS / Zona de DNS (ou cPanel → Zone Editor) e adicione os registros abaixo."],
  },
  {
    id: "locaweb",
    name: "Locaweb",
    match: /locaweb\./i,
    autoconfig: false,
    zone_import: false,
    panel: () => "https://painel.locaweb.com.br/",
    en: ["Open Locaweb Panel → Domains → Zona de DNS → Adicionar Entrada for each record below."],
    pt: ["Abra o Painel Locaweb → Hospedagem/Domínios → Zona de DNS → Adicionar Entrada para cada linha abaixo."],
  },
  {
    id: "uolhost",
    name: "UOL Host",
    match: /(uolhost\.|uhserver\.com)/i,
    autoconfig: false,
    zone_import: false,
    panel: () => "https://painel.uolhost.com.br/",
    en: ["Open UOL Host Panel → Domínios → Gerenciar zona de DNS and add each record."],
    pt: ["Abra o Painel UOL Host → Domínios → Gerenciar zona de DNS e adicione cada entrada abaixo."],
  },
  {
    id: "ionos",
    name: "IONOS",
    match: /ui-dns\./i,
    autoconfig: false,
    zone_import: false,
    panel: () => "https://my.ionos.com/domains",
    en: ["Open IONOS → Domains & SSL → click the gear icon → DNS, then add each record below."],
    pt: ["Abra IONOS → Domains & SSL → engrenagem → DNS e adicione cada registro abaixo."],
  },
];

interface DohAnswer {
  name: string;
  type: number;
  TTL: number;
  data: string;
}

async function dohQuery(name: string, type: "NS" | "TXT" | "CNAME" | "MX", fetcher: typeof fetch = fetch): Promise<DohAnswer[]> {
  try {
    const r = await fetcher(`${DOH}?name=${encodeURIComponent(name)}&type=${type}`, {
      headers: { accept: "application/dns-json" },
      signal: AbortSignal.timeout(4000),
    });
    if (!r.ok) return [];
    const j = (await r.json()) as { Answer?: DohAnswer[] };
    return Array.isArray(j.Answer) ? j.Answer : [];
  } catch {
    return [];
  }
}

const unquoteTxt = (s: string) => s.trim().replace(/^"|"$/g, "").replace(/"\s+"/g, "");

export async function inspectDomainDns(
  domain: string,
  records: DnsRecord[] = [],
  fetcher: typeof fetch = fetch,
): Promise<{
  domain: string;
  root: string;
  recommended: string;
  provider: DetectedProvider;
  live_records: Record<string, "propagated" | "missing" | "mismatch">;
}> {
  const info = cleanDomainInput(domain);
  const [nsRoot, nsExact, dc] = await Promise.all([
    dohQuery(info.root, "NS", fetcher),
    info.cleaned !== info.root ? dohQuery(info.cleaned, "NS", fetcher) : Promise.resolve([]),
    dohQuery(`_domainconnect.${info.root}`, "TXT", fetcher),
  ]);
  const ns = [...new Set([...nsExact, ...nsRoot].filter((a) => a.type === 2).map((a) => a.data.toLowerCase().replace(/\.$/, "")))];
  const dcHost = dc.find((a) => a.type === 16)?.data ? unquoteTxt(dc.find((a) => a.type === 16)!.data) : null;
  const matched = PROVIDERS.find((p) => ns.some((n) => p.match.test(n)));

  const provider: DetectedProvider = matched
    ? {
        id: matched.id,
        name: matched.name,
        autoconfig: matched.autoconfig,
        zone_import: matched.zone_import,
        panel_url: matched.panel(info.root),
        token_url: matched.tokenUrl ?? null,
        nameservers: ns,
        domain_connect: dcHost,
        steps_en: matched.en,
        steps_pt: matched.pt,
      }
    : {
        id: "generic",
        name: ns[0] ? `DNS (${ns[0]})` : "DNS Provider",
        autoconfig: false,
        zone_import: true,
        panel_url: null,
        token_url: null,
        nameservers: ns,
        domain_connect: dcHost,
        steps_en: [
          "Open the DNS panel where you bought your domain (or send the 1-click setup link below to whoever manages your website).",
          "Add each record below (or import the Zone File), then click Verify DNS.",
        ],
        steps_pt: [
          "Abra o painel de DNS onde você registrou o domínio (ou mande o link pronto abaixo no WhatsApp para quem cuida do seu site).",
          "Adicione cada registro abaixo (ou importe o Arquivo de Zona) e clique em Verificar DNS.",
        ],
      };

  const live: Record<string, "propagated" | "missing" | "mismatch"> = {};
  if (records.length) {
    await Promise.all(
      records.map(async (rec) => {
        const key = `${rec.type}:${rec.name}`;
        const t = (rec.type === "CNAME" || rec.type === "MX" || rec.type === "TXT" ? rec.type : "TXT") as "CNAME" | "MX" | "TXT";
        const ans = await dohQuery(rec.name, t, fetcher);
        if (!ans.length) {
          live[key] = "missing";
          return;
        }
        const want = rec.value.trim().toLowerCase().replace(/\.$/, "");
        const ok = ans.some((a) => {
          const got = unquoteTxt(a.data).toLowerCase().replace(/\.$/, "");
          if (rec.type === "MX") return got.endsWith(want) || got === `${rec.priority ?? 10} ${want}`;
          if (rec.type === "TXT" && rec.record === "dmarc") return got.startsWith("v=dmarc1");
          return got === want;
        });
        live[key] = ok ? "propagated" : "mismatch";
      }),
    );
  }

  return { domain: info.cleaned, root: info.root, recommended: info.recommended, provider, live_records: live };
}

/** Standard RFC 1035 BIND zone file so customers can import all records in 1 file upload. */
export function toBindZoneFile(domain: string, records: DnsRecord[]): string {
  const root = extractRootDomain(domain);
  const lines = [
    `; NovaMail DNS setup for ${domain} (zone: ${root})`,
    `; Import this file in Cloudflare (DNS -> Import and Export), Route 53, Namecheap or cPanel.`,
    `$ORIGIN ${root}.`,
    `$TTL 300`,
    "",
  ];
  for (const r of records) {
    const host = relativeHost(r.name, root);
    if (r.type === "CNAME") lines.push(`${host}\t300\tIN\tCNAME\t${r.value.replace(/\.$/, "")}.`);
    else if (r.type === "MX") lines.push(`${host}\t300\tIN\tMX\t${r.priority ?? 10} ${r.value.replace(/\.$/, "")}.`);
    else if (r.type === "TXT") lines.push(`${host}\t300\tIN\tTXT\t"${r.value.replace(/"/g, '\\"')}"`);
  }
  return `${lines.join("\n")}\n`;
}

export type AutoConfigInput =
  | { provider: "cloudflare"; api_token: string }
  | { provider: "godaddy"; api_key: string; api_secret: string }
  | { provider: "hostinger"; api_token: string }
  | { provider: "digitalocean"; api_token: string }
  | { provider: "porkbun"; api_key: string; secret_api_key: string };

export interface AutoConfigResult {
  provider: string;
  zone: string;
  results: { record: string; name: string; status: "created" | "updated" | "already_present" | "kept_existing" }[];
}

export async function autoConfigureDns(
  input: AutoConfigInput,
  domain: string,
  records: DnsRecord[],
  fetcher: typeof fetch = fetch,
): Promise<AutoConfigResult> {
  const root = extractRootDomain(domain);
  switch (input.provider) {
    case "cloudflare":
      return autoCloudflare(input.api_token.trim(), root, records, fetcher);
    case "godaddy":
      return autoGoDaddy(input.api_key.trim(), input.api_secret.trim(), root, records, fetcher);
    case "hostinger":
      return autoHostinger(input.api_token.trim(), root, records, fetcher);
    case "digitalocean":
      return autoDigitalOcean(input.api_token.trim(), root, records, fetcher);
    case "porkbun":
      return autoPorkbun(input.api_key.trim(), input.secret_api_key.trim(), root, records, fetcher);
  }
}

async function autoCloudflare(token: string, root: string, records: DnsRecord[], fetcher: typeof fetch): Promise<AutoConfigResult> {
  const cf = async <T = any>(path: string, init: RequestInit = {}): Promise<T> => {
    const r = await fetcher(`https://api.cloudflare.com/client/v4${path}`, {
      ...init,
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    });
    const j = (await r.json().catch(() => ({}))) as { success?: boolean; result?: T; errors?: { message?: string }[] };
    if (!r.ok || !j.success) {
      const msg = j.errors?.map((e) => e.message).filter(Boolean).join("; ") || `HTTP ${r.status}`;
      throw new ApiError(422, "dns_provider_error", `Cloudflare rejected the request: ${msg}`);
    }
    return j.result as T;
  };
  const zones = await cf<{ id: string; name: string }[]>(`/zones?name=${encodeURIComponent(root)}&status=active`);
  const zone = zones?.[0];
  if (!zone) {
    throw errors.validation(`Cloudflare token is valid, but zone "${root}" was not found or this token lacks 'Zone → DNS → Edit' permission on ${root}.`);
  }
  const results: AutoConfigResult["results"] = [];
  for (const rec of records) {
    const existing = await cf<{ id: string; content: string }[]>(
      `/zones/${zone.id}/dns_records?type=${encodeURIComponent(rec.type)}&name=${encodeURIComponent(rec.name)}`,
    );
    const cleanVal = rec.value.replace(/\.$/, "");
    const same = existing.find((e) => e.content.replace(/^"|"$/g, "").replace(/\.$/, "").toLowerCase() === cleanVal.toLowerCase());
    if (same) {
      results.push({ record: rec.record, name: rec.name, status: "already_present" });
      continue;
    }
    const prefix = cleanVal.split(/[;\s]/)[0]!.toLowerCase();
    const clash = rec.type === "TXT"
      ? existing.find((e) => e.content.replace(/^"/, "").toLowerCase().startsWith(prefix))
      : existing[0];
    if (clash) {
      // Never overwrite an existing SPF/DMARC/CNAME belonging to another service on a shared name.
      results.push({ record: rec.record, name: rec.name, status: "kept_existing" });
      continue;
    }
    const content = rec.type === "TXT" && !cleanVal.startsWith('"') ? `"${cleanVal}"` : cleanVal;
    await cf(`/zones/${zone.id}/dns_records`, {
      method: "POST",
      body: JSON.stringify({
        type: rec.type,
        name: rec.name,
        content,
        ttl: 300,
        proxied: false,
        ...(rec.priority !== undefined ? { priority: rec.priority } : {}),
        comment: `NovaMail ${rec.record}`,
      }),
    });
    results.push({ record: rec.record, name: rec.name, status: "created" });
  }
  return { provider: "cloudflare", zone: zone.name, results };
}

async function autoGoDaddy(key: string, secret: string, root: string, records: DnsRecord[], fetcher: typeof fetch): Promise<AutoConfigResult> {
  const headers = { authorization: `sso-key ${key}:${secret}`, "content-type": "application/json" };
  const results: AutoConfigResult["results"] = [];
  const toPatch: Record<string, unknown>[] = [];
  for (const rec of records) {
    const host = relativeHost(rec.name, root);
    const check = await fetcher(`https://api.godaddy.com/v1/domains/${encodeURIComponent(root)}/records/${rec.type}/${encodeURIComponent(host)}`, { headers });
    if (!check.ok) {
      const err = (await check.json().catch(() => ({}))) as { message?: string };
      throw new ApiError(422, "dns_provider_error", `GoDaddy rejected the credentials or domain (${root}): ${err.message ?? check.status}`);
    }
    const existing = (await check.json()) as { data?: string }[];
    const cleanVal = rec.value.replace(/\.$/, "");
    if (existing.some((e) => (e.data ?? "").replace(/\.$/, "").toLowerCase() === cleanVal.toLowerCase())) {
      results.push({ record: rec.record, name: rec.name, status: "already_present" });
      continue;
    }
    if (existing.length > 0) {
      results.push({ record: rec.record, name: rec.name, status: "kept_existing" });
      continue;
    }
    toPatch.push({
      type: rec.type,
      name: host,
      data: cleanVal,
      ttl: 600,
      ...(rec.priority !== undefined ? { priority: rec.priority } : {}),
    });
    results.push({ record: rec.record, name: rec.name, status: "created" });
  }
  if (toPatch.length) {
    const r = await fetcher(`https://api.godaddy.com/v1/domains/${encodeURIComponent(root)}/records`, {
      method: "PATCH",
      headers,
      body: JSON.stringify(toPatch),
    });
    if (!r.ok) {
      const err = (await r.json().catch(() => ({}))) as { message?: string };
      throw new ApiError(422, "dns_provider_error", `GoDaddy failed saving DNS records: ${err.message ?? r.status}`);
    }
  }
  return { provider: "godaddy", zone: root, results };
}

async function autoHostinger(token: string, root: string, records: DnsRecord[], fetcher: typeof fetch): Promise<AutoConfigResult> {
  const zone = records.map((rec) => ({
    name: relativeHost(rec.name, root),
    type: rec.type,
    ttl: 300,
    records: [{ content: rec.type === "MX" ? `${rec.priority ?? 10} ${rec.value.replace(/\.$/, "")}` : rec.type === "TXT" ? `"${rec.value.replace(/^"|"$/g, "")}"` : rec.value.replace(/\.$/, "") }],
  }));
  const r = await fetcher(`https://developers.hostinger.com/api/dns/v1/zones/${encodeURIComponent(root)}`, {
    method: "PUT",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ overwrite: false, zone }),
  });
  if (!r.ok) {
    const err = (await r.json().catch(() => ({}))) as { message?: string };
    throw new ApiError(422, "dns_provider_error", `Hostinger API error: ${err.message ?? r.status}`);
  }
  return { provider: "hostinger", zone: root, results: records.map((x) => ({ record: x.record, name: x.name, status: "created" })) };
}

async function autoDigitalOcean(token: string, root: string, records: DnsRecord[], fetcher: typeof fetch): Promise<AutoConfigResult> {
  const headers = { authorization: `Bearer ${token}`, "content-type": "application/json" };
  const listRes = await fetcher(`https://api.digitalocean.com/v2/domains/${encodeURIComponent(root)}/records?per_page=200`, { headers });
  if (!listRes.ok) throw new ApiError(422, "dns_provider_error", `DigitalOcean rejected token or domain ${root} (HTTP ${listRes.status}).`);
  const existing = (((await listRes.json()) as { domain_records?: { type: string; name: string; data: string }[] }).domain_records ?? []);
  const results: AutoConfigResult["results"] = [];
  for (const rec of records) {
    const host = relativeHost(rec.name, root);
    const cleanVal = rec.value.replace(/\.$/, "");
    if (existing.some((e) => e.type === rec.type && e.name === host && e.data.replace(/\.$/, "").toLowerCase() === cleanVal.toLowerCase())) {
      results.push({ record: rec.record, name: rec.name, status: "already_present" });
      continue;
    }
    if (existing.some((e) => e.type === rec.type && e.name === host)) {
      results.push({ record: rec.record, name: rec.name, status: "kept_existing" });
      continue;
    }
    const body: Record<string, unknown> = {
      type: rec.type,
      name: host,
      data: rec.type === "CNAME" || rec.type === "MX" ? `${cleanVal}.` : cleanVal,
      ttl: 300,
    };
    if (rec.priority !== undefined) body.priority = rec.priority;
    const cr = await fetcher(`https://api.digitalocean.com/v2/domains/${encodeURIComponent(root)}/records`, { method: "POST", headers, body: JSON.stringify(body) });
    if (!cr.ok) throw new ApiError(422, "dns_provider_error", `DigitalOcean failed on ${rec.name} (HTTP ${cr.status}).`);
    results.push({ record: rec.record, name: rec.name, status: "created" });
  }
  return { provider: "digitalocean", zone: root, results };
}

async function autoPorkbun(apikey: string, secretapikey: string, root: string, records: DnsRecord[], fetcher: typeof fetch): Promise<AutoConfigResult> {
  const listRes = await fetcher(`https://api.porkbun.com/api/json/v3/dns/retrieve/${encodeURIComponent(root)}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ apikey, secretapikey }),
  });
  const lj = (await listRes.json().catch(() => ({}))) as { status?: string; message?: string; records?: { name: string; type: string; content: string }[] };
  if (!listRes.ok || lj.status !== "SUCCESS") {
    throw new ApiError(422, "dns_provider_error", `Porkbun rejected request for ${root}: ${lj.message ?? listRes.status}`);
  }
  const existing = lj.records ?? [];
  const results: AutoConfigResult["results"] = [];
  for (const rec of records) {
    const cleanVal = rec.value.replace(/\.$/, "");
    if (existing.some((e) => e.type === rec.type && e.name.toLowerCase() === rec.name.toLowerCase() && e.content.replace(/\.$/, "").toLowerCase() === cleanVal.toLowerCase())) {
      results.push({ record: rec.record, name: rec.name, status: "already_present" });
      continue;
    }
    if (existing.some((e) => e.type === rec.type && e.name.toLowerCase() === rec.name.toLowerCase())) {
      results.push({ record: rec.record, name: rec.name, status: "kept_existing" });
      continue;
    }
    const host = relativeHost(rec.name, root);
    const cr = await fetcher(`https://api.porkbun.com/api/json/v3/dns/create/${encodeURIComponent(root)}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        apikey,
        secretapikey,
        name: host === "@" ? "" : host,
        type: rec.type,
        content: cleanVal,
        ttl: "600",
        ...(rec.priority !== undefined ? { prio: String(rec.priority) } : {}),
      }),
    });
    const cj = (await cr.json().catch(() => ({}))) as { status?: string; message?: string };
    if (!cr.ok || cj.status !== "SUCCESS") throw new ApiError(422, "dns_provider_error", `Porkbun failed on ${rec.name}: ${cj.message ?? cr.status}`);
    results.push({ record: rec.record, name: rec.name, status: "created" });
  }
  return { provider: "porkbun", zone: root, results };
}

// ---------------- Stateless 7-day read-only setup share link (/d/:token) ----------------

const SHARE_TTL = 7 * 86_400_000;

async function shareHmac(secret: string, payload: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(`${secret}:domshare`), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return base64url(new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload))).slice(0, 18));
}

export async function signDomainShareToken(encryptionKey: string, domainId: string, now = Date.now()): Promise<string> {
  const payload = base64url(new TextEncoder().encode(JSON.stringify({ d: domainId, e: now + SHARE_TTL })));
  return `${payload}.${await shareHmac(encryptionKey, payload)}`;
}

export async function verifyDomainShareToken(encryptionKey: string, token: string, now = Date.now()): Promise<string | null> {
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = await shareHmac(encryptionKey, payload);
  if (!safeEqual(sig, expected)) return null;
  try {
    const raw = new TextDecoder().decode(b64decode(payload.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((payload.length + 3) % 4)));
    const parsed = JSON.parse(raw) as { d?: string; e?: number };
    if (!parsed.d || typeof parsed.e !== "number" || parsed.e < now) return null;
    return parsed.d;
  } catch {
    return null;
  }
}
