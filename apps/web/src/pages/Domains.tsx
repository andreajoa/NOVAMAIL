import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Download, ExternalLink, RefreshCw, Share2, ShieldCheck, Sparkles, Zap } from "lucide-react";
import { useEffect, useState } from "react";
import { api, API_BASE } from "../api";
import { date, lang, t } from "../i18n";
import { Badge, Button, Card, CopyButton, Empty, ErrorText, Input, PageTitle } from "../ui";

const pt = lang === "pt";

const L = pt
  ? {
      wizardTitle: "Conecte o domínio da sua empresa (sem precisar entender de tecnologia)",
      wizardSub: "Digite apenas o endereço do seu site ou e-mail. O NovaMail descobre onde seu domínio está hospedado e configura tudo sem mexer nos seus e-mails atuais.",
      placeholder: "ex.: minhaloja.com.br ou https://www.minhaloja.com.br",
      protectInbox: "Usar subdomínio seguro mail.seudominio (recomendado — protege seu Gmail/Workspace/e-mail atual)",
      connectBtn: "Continuar e preparar domínio →",
      detected: "Provedor detectado automaticamente:",
      autoTitle: "⚡ Conexão automática em 1 clique",
      autoSub: "Cole uma chave temporária de DNS abaixo e o NovaMail cria todos os registros sozinho em segundos. Sua chave nunca é salva.",
      getToken: "Gerar chave no painel",
      autoBtn: "Configurar tudo automaticamente agora",
      autoDone: "Registros enviados automaticamente! Verificando propagação…",
      providerPick: "Meu provedor DNS",
      cfToken: "Token de API da Cloudflare (permissão Zone → DNS → Edit)",
      gdKey: "GoDaddy API Key (Production)",
      gdSecret: "GoDaddy API Secret",
      hsToken: "Token de API da Hostinger (hPanel → Perfil → API)",
      doToken: "Personal Access Token da DigitalOcean",
      pbKey: "Porkbun API Key",
      pbSecret: "Porkbun Secret API Key",
      shareTitle: "Não quer mexer em DNS? Mande pronto para quem fez seu site",
      shareSub: "Gere um link seguro (sem precisar dar login da sua conta) com o passo a passo exato e botão de verificação.",
      whatsapp: "Mandar no WhatsApp",
      openPanel: "Abrir painel",
      downloadZone: "Baixar arquivo de zona (.txt)",
      manualTitle: "Ou copie e cole manualmente",
      shortHost: "Nome curto (GoDaddy, Registro.br, Hostinger, Namecheap)",
      fullHost: "Nome completo",
      liveOk: "✓ Encontrado no DNS",
      liveWait: "Aguardando DNS",
      autoPolling: "Verificando automaticamente a cada 15 segundos…",
      verifiedBanner: "✓ Tudo pronto! Seu domínio está autenticado com DKIM 2048-bit e pronto para enviar campanhas e funis.",
      tabAuto: "1-Clique Automático",
      tabShare: "Mandar p/ Técnico",
      tabManual: "Passo a Passo Manual",
    }
  : {
      wizardTitle: "Connect your domain in minutes — zero IT skills required",
      wizardSub: "Just type your website URL or email address. NovaMail detects where your domain lives and sets up sending safely without touching your existing company inbox.",
      placeholder: "e.g. yourstore.com or https://www.yourstore.com",
      protectInbox: "Use safe mail.yourdomain subdomain (recommended — keeps your Google Workspace / Microsoft 365 inbox untouched)",
      connectBtn: "Continue & prepare domain →",
      detected: "Automatically detected DNS host:",
      autoTitle: "⚡ 1-Click Automatic DNS Setup",
      autoSub: "Paste a one-time DNS API token below and NovaMail creates every SPF, DKIM and DMARC record automatically. Your token is never stored.",
      getToken: "Get token in panel",
      autoBtn: "Configure DNS automatically now",
      autoDone: "DNS records published automatically! Checking verification…",
      providerPick: "DNS provider",
      cfToken: "Cloudflare API Token (Zone → DNS → Edit)",
      gdKey: "GoDaddy Production API Key",
      gdSecret: "GoDaddy API Secret",
      hsToken: "Hostinger API Token (hPanel → Profile → API)",
      doToken: "DigitalOcean Personal Access Token",
      pbKey: "Porkbun API Key",
      pbSecret: "Porkbun Secret API Key",
      shareTitle: "Have someone who manages your website? Send a 1-click setup link",
      shareSub: "Share a read-only setup page (no account login needed) with tailored instructions and a live Verify button.",
      whatsapp: "Share on WhatsApp",
      openPanel: "Open DNS panel",
      downloadZone: "Download Zone File (.txt)",
      manualTitle: "Or copy & paste manually",
      shortHost: "Short host (GoDaddy, Namecheap, Hostinger, Squarespace)",
      fullHost: "Full host",
      liveOk: "✓ Live in DNS",
      liveWait: "Waiting for DNS",
      autoPolling: "Checking DNS automatically every 15 seconds…",
      verifiedBanner: "✓ Ready to send! Your domain is authenticated with 2048-bit DKIM and aligned for Gmail, Yahoo and Outlook.",
      tabAuto: "1-Click Auto-Setup",
      tabShare: "Send to Webmaster",
      tabManual: "Step-by-Step Manual",
    };

type AutoProvider = "cloudflare" | "godaddy" | "hostinger" | "digitalocean" | "porkbun";

function DomainDetail({ id }: { id: string }) {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["domain-live", id],
    queryFn: () => api(`/domains/${id}?live=1`),
    refetchInterval: (query) => (query.state.data?.status === "verified" ? false : 15_000),
  });
  const d = q.data;
  const detectedId = d?.provider?.id as string | undefined;
  const defaultAuto: AutoProvider =
    detectedId && ["cloudflare", "godaddy", "hostinger", "digitalocean", "porkbun"].includes(detectedId)
      ? (detectedId as AutoProvider)
      : "cloudflare";

  const [tab, setTab] = useState<"auto" | "share" | "manual">("auto");
  const [provider, setProvider] = useState<AutoProvider>(defaultAuto);
  const [token1, setToken1] = useState("");
  const [token2, setToken2] = useState("");

  useEffect(() => {
    if (!d?.provider) return;
    if (d.provider.autoconfig) {
      setProvider(d.provider.id as AutoProvider);
      setTab("auto");
    } else {
      setTab("manual");
    }
  }, [d?.provider?.id, d?.provider?.autoconfig]);

  const verify = useMutation({
    mutationFn: () => api(`/domains/${id}/verify`, { method: "POST" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["domain-live", id] }).then(() => qc.invalidateQueries({ queryKey: ["domains"] })),
  });

  const autoconfig = useMutation({
    mutationFn: () => {
      const body =
        provider === "godaddy"
          ? { provider, api_key: token1, api_secret: token2 }
          : provider === "porkbun"
            ? { provider, api_key: token1, secret_api_key: token2 }
            : { provider, api_token: token1 };
      return api(`/domains/${id}/autoconfig`, { body });
    },
    onSuccess: () => {
      setToken1("");
      setToken2("");
      qc.invalidateQueries({ queryKey: ["domain-live", id] });
      qc.invalidateQueries({ queryKey: ["domains"] });
    },
  });

  const remove = useMutation({
    mutationFn: () => api(`/domains/${id}`, { method: "DELETE" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["domains"] }),
  });

  if (!d) return <p className="text-sm text-zinc-500">{t.loading}</p>;
  const checks: Record<string, string | null> = d.checks ?? {};
  const liveRecords: Record<string, string> = d.live_records ?? {};
  const steps: string[] = (pt ? d.provider?.steps_pt : d.provider?.steps_en) ?? [];
  const shareUrl: string = d.share_url ?? "";
  const waHref = shareUrl
    ? `https://wa.me/?text=${encodeURIComponent(pt ? `Olá! Pode adicionar estes registros DNS do NovaMail no domínio ${d.name}? Está tudo pronto para copiar neste link: ${shareUrl}` : `Hi! Could you publish these NovaMail DNS records for ${d.name}? Everything is ready to copy here: ${shareUrl}`)}`
    : "#";

  if (d.status === "verified") {
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2 rounded-xl border border-zinc-900 bg-zinc-900 px-4 py-3 text-sm font-medium text-white dark:border-white dark:bg-white dark:text-zinc-900">
          <CheckCircle2 size={18} className="shrink-0" />
          <span>{L.verifiedBanner}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" onClick={() => verify.mutate()} disabled={verify.isPending}>
            <RefreshCw size={14} className={verify.isPending ? "animate-spin" : ""} /> {t.verify}
          </Button>
          <Button variant="danger" onClick={() => confirm(`${t.remove} ${d.name}?`) && remove.mutate()}>{t.remove}</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {d.provider && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm dark:border-zinc-800 dark:bg-zinc-950">
          <div>
            <span className="text-zinc-500">{L.detected}</span>{" "}
            <strong className="font-semibold text-zinc-900 dark:text-zinc-100">{d.provider.name}</strong>
            <span className="ml-2 text-xs text-zinc-400">· {L.autoPolling}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {d.provider.panel_url && (
              <a href={d.provider.panel_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 bg-white px-2.5 py-1 text-xs font-semibold hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900">
                {L.openPanel} {d.provider.name} <ExternalLink size={12} />
              </a>
            )}
            <a href={`/api/domains/${id}/zonefile`} className="inline-flex items-center gap-1 rounded-lg border border-zinc-300 bg-white px-2.5 py-1 text-xs font-semibold hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900">
              <Download size={12} /> {L.downloadZone}
            </a>
          </div>
        </div>
      )}

      {/* Mode tabs */}
      <div className="inline-flex flex-wrap gap-1 rounded-xl border border-zinc-200 bg-zinc-50 p-1 dark:border-zinc-800 dark:bg-zinc-950">
        {(
          [
            ["auto", L.tabAuto, <Zap key="z" size={13} />],
            ["share", L.tabShare, <Share2 key="s" size={13} />],
            ["manual", L.tabManual, <ShieldCheck key="m" size={13} />],
          ] as const
        ).map(([k, label, icon]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              tab === k ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900" : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
            }`}
          >
            {icon} {label}
          </button>
        ))}
      </div>

      {tab === "auto" && (
        <div className="rounded-xl border border-zinc-900 p-4 dark:border-zinc-200">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">{L.autoTitle}</h3>
            {d.provider?.token_url && (
              <a href={d.provider.token_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-medium underline">
                {L.getToken} ({d.provider.name}) <ExternalLink size={11} />
              </a>
            )}
          </div>
          <p className="mt-1 text-xs text-zinc-500">{L.autoSub}</p>
          <form
            className="mt-3 space-y-2.5"
            onSubmit={(e) => {
              e.preventDefault();
              autoconfig.mutate();
            }}
          >
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-500">{L.providerPick}</label>
              <select
                value={provider}
                onChange={(e) => setProvider(e.target.value as AutoProvider)}
                className="h-9 w-full rounded-lg border border-zinc-200 bg-white px-2.5 text-sm dark:border-zinc-800 dark:bg-zinc-900"
              >
                <option value="cloudflare">Cloudflare</option>
                <option value="godaddy">GoDaddy</option>
                <option value="hostinger">Hostinger</option>
                <option value="digitalocean">DigitalOcean</option>
                <option value="porkbun">Porkbun</option>
              </select>
            </div>
            {provider === "godaddy" ? (
              <div className="grid gap-2 sm:grid-cols-2">
                <Input required type="password" value={token1} onChange={(e) => setToken1(e.target.value)} placeholder={L.gdKey} />
                <Input required type="password" value={token2} onChange={(e) => setToken2(e.target.value)} placeholder={L.gdSecret} />
              </div>
            ) : provider === "porkbun" ? (
              <div className="grid gap-2 sm:grid-cols-2">
                <Input required type="password" value={token1} onChange={(e) => setToken1(e.target.value)} placeholder={L.pbKey} />
                <Input required type="password" value={token2} onChange={(e) => setToken2(e.target.value)} placeholder={L.pbSecret} />
              </div>
            ) : (
              <Input
                required
                type="password"
                value={token1}
                onChange={(e) => setToken1(e.target.value)}
                placeholder={provider === "cloudflare" ? L.cfToken : provider === "hostinger" ? L.hsToken : L.doToken}
              />
            )}
            <Button disabled={autoconfig.isPending}>
              <Sparkles size={14} /> {L.autoBtn}
            </Button>
          </form>
          {autoconfig.data && (
            <p className="mt-2.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100">✓ {L.autoDone}</p>
          )}
          <ErrorText error={autoconfig.error} />
        </div>
      )}

      {tab === "share" && shareUrl && (
        <div className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
          <h3 className="text-sm font-semibold">{L.shareTitle}</h3>
          <p className="mt-1 text-xs text-zinc-500">{L.shareSub}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <div className="flex min-w-0 flex-1 items-center justify-between gap-2 rounded-lg bg-zinc-50 px-3 py-2 dark:bg-zinc-950">
              <code className="truncate font-mono text-xs">{shareUrl}</code>
              <CopyButton value={shareUrl} />
            </div>
            <a href={waHref} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-white dark:bg-white dark:text-zinc-900">
              {L.whatsapp} ↗
            </a>
          </div>
        </div>
      )}

      {tab === "manual" && (
        <div className="space-y-3">
          {steps.length > 0 && (
            <ol className="list-decimal space-y-1 pl-5 text-xs text-zinc-600 dark:text-zinc-400">
              {steps.map((s, idx) => <li key={idx}>{s}</li>)}
            </ol>
          )}
          <div className="space-y-2">
            {d.records.map((r: any) => {
              const live = liveRecords[`${r.type}:${r.name}`];
              return (
                <div key={r.record + r.type + r.name} className="rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
                  <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded bg-zinc-900 px-1.5 py-0.5 font-mono text-white dark:bg-white dark:text-zinc-900">{r.type}</span>
                    <span className="font-medium uppercase tracking-wide text-zinc-500">{r.record.replace("_", " ")}</span>
                    <span className="text-zinc-400">· {r.required ? t.required : t.optional}</span>
                    {r.priority !== undefined && <span className="text-zinc-400">· {pt ? "prioridade" : "priority"} {r.priority}</span>}
                    {checks[r.record] !== undefined && <Badge value={checks[r.record]} />}
                    <span className="ml-auto font-semibold text-zinc-700 dark:text-zinc-300">{live === "propagated" ? L.liveOk : L.liveWait}</span>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-3">
                    <div className="rounded bg-zinc-50 px-2.5 py-1.5 dark:bg-zinc-950">
                      <div className="mb-0.5 text-[10px] font-semibold uppercase text-zinc-400">{L.shortHost}</div>
                      <div className="flex items-center justify-between gap-1">
                        <code className="truncate font-mono text-xs">{r.short_name ?? r.name}</code>
                        <CopyButton value={r.short_name ?? r.name} label={false} />
                      </div>
                    </div>
                    <div className="rounded bg-zinc-50 px-2.5 py-1.5 dark:bg-zinc-950">
                      <div className="mb-0.5 text-[10px] font-semibold uppercase text-zinc-400">{L.fullHost}</div>
                      <div className="flex items-center justify-between gap-1">
                        <code className="truncate font-mono text-xs">{r.name}</code>
                        <CopyButton value={r.name} label={false} />
                      </div>
                    </div>
                    <div className="rounded bg-zinc-50 px-2.5 py-1.5 dark:bg-zinc-950">
                      <div className="mb-0.5 text-[10px] font-semibold uppercase text-zinc-400">{t.value}</div>
                      <div className="flex items-center justify-between gap-1">
                        <code className="truncate font-mono text-xs">{r.value}</code>
                        <CopyButton value={r.value} label={false} />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2 pt-1">
        <Button onClick={() => verify.mutate()} disabled={verify.isPending}>
          <RefreshCw size={14} className={verify.isPending ? "animate-spin" : ""} /> {t.verify}
        </Button>
        <Button variant="danger" onClick={() => confirm(`${t.remove} ${d.name}?`) && remove.mutate()}>{t.remove}</Button>
      </div>
      <ErrorText error={verify.error ?? remove.error} />
    </div>
  );
}

export function Domains() {
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [safeSubdomain, setSafeSubdomain] = useState(true);
  const [open, setOpen] = useState<string | null>(null);
  const q = useQuery({ queryKey: ["domains"], queryFn: () => api("/domains") });
  const add = useMutation({
    mutationFn: () => api("/domains", { body: { name, use_recommended: safeSubdomain } }),
    onSuccess: (d) => {
      setName("");
      setOpen(d.id);
      qc.invalidateQueries({ queryKey: ["domains"] });
    },
  });
  const rows: any[] = q.data?.data ?? [];

  useEffect(() => {
    if (rows.length === 1 && open === null && rows[0].status !== "verified") {
      setOpen(rows[0].id);
    }
  }, [rows, open]);

  return (
    <>
      <PageTitle>{t.domains}</PageTitle>
      <Card className="mb-4">
        <h2 className="text-base font-semibold tracking-tight">{L.wizardTitle}</h2>
        <p className="mt-1 text-sm text-zinc-500">{L.wizardSub}</p>
        <form className="mt-3 space-y-2.5" onSubmit={(e) => (e.preventDefault(), add.mutate())}>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder={L.placeholder} />
            <Button disabled={add.isPending} className="shrink-0">{L.connectBtn}</Button>
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
            <input type="checkbox" checked={safeSubdomain} onChange={(e) => setSafeSubdomain(e.target.checked)} className="rounded border-zinc-300 accent-zinc-900 dark:accent-white" />
            <span>{L.protectInbox}</span>
          </label>
        </form>
        <div className="mt-2"><ErrorText error={add.error} /></div>
      </Card>
      {rows.length === 0 ? (
        <Card><Empty /></Card>
      ) : (
        <div className="space-y-3">
          {rows.map((d) => (
            <Card
              key={d.id}
              title={<span className="font-mono">{d.name}</span>}
              action={
                <div className="flex items-center gap-3">
                  <Badge value={d.status} />
                  <button className="text-xs font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white" onClick={() => setOpen(open === d.id ? null : d.id)}>
                    {open === d.id ? "▲" : (pt ? "Configurar / DNS ▼" : "Setup / DNS ▼")}
                  </button>
                </div>
              }
            >
              {open === d.id ? <DomainDetail id={d.id} /> : <p className="text-xs text-zinc-500">{t.created} {date(d.created_at)}</p>}
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
