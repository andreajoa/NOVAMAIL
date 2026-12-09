// Phase 5a in the dashboard: sponsorships (prices, audience, rules) and the bookings to approve or reject.
// Shown as a tab of Monetize. Advertisers pay up front on the creator's own Stripe; rejecting refunds them.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, ExternalLink, Megaphone, X } from "lucide-react";
import { useState } from "react";
import { api } from "../api";
import { date, lang, num } from "../i18n";
import { Button, Card, CopyButton, Empty, ErrorText, Input } from "../ui";

const pt = lang === "pt";
const sel = "h-9 w-full rounded-lg border border-zinc-200 bg-white px-2 text-sm dark:border-zinc-800 dark:bg-zinc-900";
const area = "w-full rounded-lg border border-zinc-200 bg-white p-3 text-sm leading-relaxed dark:border-zinc-800 dark:bg-zinc-950";
const CURRENCIES = ["brl", "usd", "eur", "gbp", "cad", "aud", "mxn"];
const money = (cents: number | null | undefined, cur: string) => {
  if (cents == null) return "—";
  try {
    return new Intl.NumberFormat(pt ? "pt-BR" : "en", { style: "currency", currency: cur.toUpperCase(), minimumFractionDigits: cents % 100 ? 2 : 0 }).format(cents / 100);
  } catch {
    return `${(cents / 100).toFixed(2)} ${cur.toUpperCase()}`;
  }
};
const toCents = (v: string) => (v.trim() ? Math.round(Number(v.replace(/\./g, "").replace(",", ".")) * 100) || null : null);
const fromCents = (c: number | null | undefined) => (c ? (c / 100).toFixed(2).replace(".", pt ? "," : ".") : "");
const pct = (x: number | null | undefined) => (x == null ? "—" : `${(x * 100).toFixed(x < 0.1 ? 1 : 0)}%`);

export const ADS_L = pt
  ? {
      tab: "Patrocínios",
      lead: "Venda espaços de anúncio na sua newsletter. O anunciante escolhe a data, escreve o anúncio e paga adiantado direto na sua Stripe (0% de taxa do NovaMail). Você aprova ou recusa; recusar devolve o dinheiro sozinho. O anúncio sai na primeira campanha enviada a partir da data, e o anunciante recebe um relatório com aberturas e cliques.",
      on: "Vender patrocínios",
      top: "Preço do topo do e-mail", bottom: "Preço do rodapé do e-mail", priceHint: "Deixe vazio para não vender esse espaço.", currency: "Moeda",
      category: "Assunto da newsletter", categoryPh: "Ex.: finanças pessoais", audience: "Quem lê (aparece para o anunciante)", audiencePh: "Ex.: profissionais de 25 a 45 anos que querem organizar o dinheiro.", rules: "Anúncios que você aceita", rulesPh: "Ex.: sem apostas, cripto ou política.", ahead: "Antecedência mínima (dias)",
      save: "Salvar", kit: "Página para anunciantes", stats: "Números que o anunciante vê (medidos pelo NovaMail)", subs: "Assinantes", open: "Abertura", click: "Cliques", sends: "Edições (90 dias)", refresh: "Atualizar",
      howPlace: "O anúncio entra sozinho no topo ou no rodapé. Para escolher o lugar exato, escreva {{sponsor}} (topo) ou {{sponsor_bottom}} (rodapé) no e-mail.",
      bookings: "Anúncios", none: "Nenhum anúncio reservado ainda. Compartilhe a página para anunciantes.", approve: "Aprovar", reject: "Recusar", rejectQ: "Por que você está recusando? (o anunciante recebe essa mensagem e o dinheiro de volta)", report: "Relatório",
      st: { pending_review: "Aguardando sua aprovação", approved: "Aprovado · sai na próxima campanha", delivered: "Enviado", rejected: "Recusado · reembolsado", refunded: "Reembolsado", expired: "Reembolsado (prazo)" } as Record<string, string>,
      slot: { top: "Topo", bottom: "Rodapé" } as Record<string, string>, from: "a partir de", clicks: "cliques", recipients: "destinatários", deadline: "Aprove em até 5 dias, senão o valor volta para o anunciante.",
    }
  : {
      tab: "Sponsorships",
      lead: "Sell ad placements in your newsletter. The advertiser picks the date, writes the ad and pays up front straight to your Stripe (0% NovaMail fee). You approve or reject; rejecting refunds them automatically. The ad goes out in the first campaign sent from that date, and the advertiser gets a report with opens and clicks.",
      on: "Sell sponsorships",
      top: "Price for the top of the e-mail", bottom: "Price for the bottom of the e-mail", priceHint: "Leave empty to not sell that placement.", currency: "Currency",
      category: "Newsletter topic", categoryPh: "E.g. personal finance", audience: "Who reads it (shown to advertisers)", audiencePh: "E.g. professionals aged 25–45 who want to sort out their money.", rules: "Ads you accept", rulesPh: "E.g. no gambling, crypto or politics.", ahead: "Minimum notice (days)",
      save: "Save", kit: "Page for advertisers", stats: "Numbers advertisers see (measured by NovaMail)", subs: "Subscribers", open: "Opens", click: "Clicks", sends: "Editions (90 days)", refresh: "Refresh",
      howPlace: "The ad goes in at the top or bottom by itself. To pick the exact spot, write {{sponsor}} (top) or {{sponsor_bottom}} (bottom) in the e-mail.",
      bookings: "Ads", none: "No ads booked yet. Share the page for advertisers.", approve: "Approve", reject: "Reject", rejectQ: "Why are you rejecting it? (the advertiser gets this message and a full refund)", report: "Report",
      st: { pending_review: "Waiting for your approval", approved: "Approved · goes out in the next campaign", delivered: "Sent", rejected: "Rejected · refunded", refunded: "Refunded", expired: "Refunded (deadline)" } as Record<string, string>,
      slot: { top: "Top", bottom: "Bottom" } as Record<string, string>, from: "from", clicks: "clicks", recipients: "recipients", deadline: "Approve within 5 days, or the advertiser is refunded.",
    };
const L = ADS_L;

const Field = ({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) => (
  <label className="block">
    <span className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-300">{label}</span>
    {children}
    {hint && <span className="mt-1 block text-xs text-zinc-500">{hint}</span>}
  </label>
);
const Stat = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div className="rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
    <div className="text-xs text-zinc-500">{label}</div>
    <div className="mt-1 text-xl font-semibold tabular-nums">{value}</div>
  </div>
);

type Form = { enabled: boolean; currency: string; top: string; bottom: string; category: string; audience: string; guidelines: string; ahead: string };

export function Sponsorships({ pubId }: { pubId: string }) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["sponsorship", pubId], queryFn: () => api(`/publications/${pubId}/sponsorship`) });
  const [f, setF] = useState<Form | null>(null);
  const d = q.data;
  const cur: Form | null = f ?? (d ? { enabled: d.enabled, currency: d.currency, top: fromCents(d.top_cents), bottom: fromCents(d.bottom_cents), category: d.category ?? "", audience: d.audience ?? "", guidelines: d.guidelines ?? "", ahead: String(d.min_days_ahead ?? 3) } : null);
  const save = useMutation({
    mutationFn: () =>
      api(`/publications/${pubId}/sponsorship`, {
        method: "PUT",
        body: { enabled: cur!.enabled, currency: cur!.currency, top_cents: toCents(cur!.top), bottom_cents: toCents(cur!.bottom), category: cur!.category.trim() || null, audience: cur!.audience.trim() || null, guidelines: cur!.guidelines.trim() || null, min_days_ahead: Math.max(0, Math.min(60, Number(cur!.ahead) || 0)) },
      }),
    onSuccess: () => (setF(null), qc.invalidateQueries({ queryKey: ["sponsorship", pubId] })),
  });
  const refresh = useMutation({ mutationFn: () => api(`/publications/${pubId}/sponsorship?refresh=1`), onSuccess: (x) => qc.setQueryData(["sponsorship", pubId], x) });
  return (
    <div className="space-y-5">
      <Card title={<span className="flex items-center gap-2"><Megaphone size={15} /> {L.tab}</span>}>
        <p className="mb-4 max-w-3xl text-sm text-zinc-500">{L.lead}</p>
        {d && (
          <div className="mb-5">
            <div className="mb-2 flex items-center justify-between text-xs font-medium text-zinc-500"><span>{L.stats}</span><Button variant="ghost" disabled={refresh.isPending} onClick={() => refresh.mutate()}>{L.refresh}</Button></div>
            <div className="grid gap-3 sm:grid-cols-4">
              <Stat label={L.subs} value={num(d.stats.subscribers)} />
              <Stat label={L.open} value={pct(d.stats.open_rate)} />
              <Stat label={L.click} value={pct(d.stats.click_rate)} />
              <Stat label={L.sends} value={num(d.stats.sends_90d)} />
            </div>
          </div>
        )}
        {cur && (
          <form className="space-y-3" onSubmit={(e) => (e.preventDefault(), save.mutate())}>
            <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={cur.enabled} onChange={(e) => setF({ ...cur, enabled: e.target.checked })} /> {L.on}</label>
            <div className="grid gap-3 sm:grid-cols-[1fr_1fr_110px]">
              <Field label={L.top} hint={L.priceHint}><Input inputMode="decimal" value={cur.top} onChange={(e) => setF({ ...cur, top: e.target.value })} placeholder={pt ? "500,00" : "500"} /></Field>
              <Field label={L.bottom} hint={L.priceHint}><Input inputMode="decimal" value={cur.bottom} onChange={(e) => setF({ ...cur, bottom: e.target.value })} placeholder={pt ? "250,00" : "250"} /></Field>
              <Field label={L.currency}><select className={sel} value={cur.currency} onChange={(e) => setF({ ...cur, currency: e.target.value })}>{CURRENCIES.map((c) => <option key={c} value={c}>{c.toUpperCase()}</option>)}</select></Field>
            </div>
            <div className="grid gap-3 sm:grid-cols-[1fr_180px]">
              <Field label={L.category}><Input value={cur.category} maxLength={60} onChange={(e) => setF({ ...cur, category: e.target.value })} placeholder={L.categoryPh} /></Field>
              <Field label={L.ahead}><Input type="number" min={0} max={60} value={cur.ahead} onChange={(e) => setF({ ...cur, ahead: e.target.value })} /></Field>
            </div>
            <Field label={L.audience}><textarea className={area} rows={2} maxLength={600} value={cur.audience} onChange={(e) => setF({ ...cur, audience: e.target.value })} placeholder={L.audiencePh} /></Field>
            <Field label={L.rules}><textarea className={area} rows={2} maxLength={1000} value={cur.guidelines} onChange={(e) => setF({ ...cur, guidelines: e.target.value })} placeholder={L.rulesPh} /></Field>
            <p className="text-xs text-zinc-500">{L.howPlace}</p>
            <Button disabled={save.isPending}>{save.isPending ? "…" : L.save}</Button>
            {d?.enabled && d.on_sale.length > 0 && <span className="ml-3 inline-flex items-center gap-1 text-xs text-zinc-500">{L.kit}: <a href={d.media_kit_url} target="_blank" rel="noreferrer" className="font-mono">{d.media_kit_url}</a> <CopyButton value={d.media_kit_url} label={false} /></span>}
          </form>
        )}
        <ErrorText error={q.error ?? save.error ?? refresh.error} />
      </Card>
      <Bookings pubId={pubId} />
    </div>
  );
}

function Bookings({ pubId }: { pubId: string }) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["ad-bookings", pubId], queryFn: () => api(`/publications/${pubId}/ad-bookings`), refetchInterval: 60000 });
  const done = () => (qc.invalidateQueries({ queryKey: ["ad-bookings", pubId] }), qc.invalidateQueries({ queryKey: ["sponsorship", pubId] }));
  const approve = useMutation({ mutationFn: (id: string) => api(`/publications/${pubId}/ad-bookings/${id}/approve`, { method: "POST" }), onSuccess: done });
  const reject = useMutation({ mutationFn: ({ id, reason }: { id: string; reason: string }) => api(`/publications/${pubId}/ad-bookings/${id}/reject`, { method: "POST", body: { reason: reason.trim() || null } }), onSuccess: done });
  const rows: any[] = q.data?.data ?? [];
  const busy = approve.isPending || reject.isPending;
  return (
    <Card title={L.bookings}>
      {rows.length ? (
        <div className="space-y-3">
          {rows.map((b) => (
            <div key={b.id} className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <b>{b.advertiser_name}</b>
                <span className="text-zinc-500">{L.slot[b.slot]} · {date(`${b.run_date}T12:00:00Z`)} · {money(b.price_cents, b.currency)}</span>
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${b.status === "pending_review" ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300" : b.status === "approved" || b.status === "delivered" ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300" : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"}`}>{L.st[b.status] ?? b.status}</span>
              </div>
              <div className="mt-3 flex gap-3 rounded-lg bg-zinc-50 p-3 dark:bg-zinc-900">
                {b.image_url && <img src={b.image_url} alt="" className="h-16 w-24 shrink-0 rounded-md object-cover" />}
                <div className="min-w-0 text-sm">
                  <div className="font-semibold">{b.headline}</div>
                  <div className="whitespace-pre-line text-zinc-600 dark:text-zinc-300">{b.body}</div>
                  <div className="mt-1 truncate text-xs text-zinc-500">{b.cta} → <a href={b.link_url} target="_blank" rel="noreferrer noopener" className="underline">{b.link_url}</a></div>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                <span>{b.advertiser_email}</span>
                {b.reason && <span>· “{b.reason}”</span>}
                {b.report && <span>· {num(b.report.recipients)} {L.recipients} · {num(b.report.clicks)} {L.clicks}</span>}
                <a href={b.report_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline">{L.report} <ExternalLink size={11} /></a>
                <span className="flex-1" />
                {b.status === "pending_review" && <span className="text-amber-700 dark:text-amber-400">{L.deadline}</span>}
                {b.status === "pending_review" && <Button disabled={busy} onClick={() => approve.mutate(b.id)}><Check size={14} /> {L.approve}</Button>}
                {(b.status === "pending_review" || b.status === "approved") && (
                  <Button variant="ghost" disabled={busy} onClick={() => { const r = prompt(L.rejectQ); if (r !== null) reject.mutate({ id: b.id, reason: r }); }}><X size={14} /> {L.reject}</Button>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : <Empty>{L.none}</Empty>}
      <ErrorText error={q.error ?? approve.error ?? reject.error} />
    </Card>
  );
}
