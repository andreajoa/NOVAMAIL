// Phase 5b: Boosts. Grow: publish an offer (price per new subscriber), approve partners and pay them up front on
// their own Stripe. Earn: browse offers, apply, and recommend other newsletters on your website and e-mails.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Rocket, Search, Sprout, X } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "../api";
import { date, lang, num } from "../i18n";
import { Button, Card, Empty, ErrorText, Input, PageTitle } from "../ui";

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

const L = pt
  ? {
      title: "Boosts",
      lead: "Cresça pagando só por assinante novo, ou ganhe dinheiro recomendando outras newsletters. Quem quer crescer paga adiantado direto na Stripe de quem recomenda (0% de taxa do NovaMail). Só conta quem confirma pelo e-mail e continua inscrito depois de 7 dias; o que não for entregue em 60 dias volta automaticamente.",
      grow: "Crescer", earn: "Ganhar", site: "Newsletter",
      offer: "Sua oferta", offerLead: "Outras newsletters veem a oferta e se candidatam para recomendar a sua. Você aprova cada uma e paga pelo número de assinantes que ela vai trazer.",
      on: "Aceitar candidaturas", cpa: "Quanto você paga por assinante novo", max: "Máximo de assinantes por parceiro", currency: "Moeda", pitch: "Por que os leitores vão gostar (para os parceiros)", pitchPh: "Ex.: dicas práticas de finanças, 1 e-mail por semana.", blurb: "Frase que o leitor vê junto da recomendação", blurbPh: "Ex.: Um gráfico por semana sobre o seu dinheiro.", save: "Salvar",
      apps: "Candidaturas e Boosts", noApps: "Nenhuma candidatura ainda. Ligue a oferta para aparecer para outras newsletters.",
      approve: "Aprovar e pagar", pay: "Pagar", reject: "Recusar", rejectQ: "Por que você está recusando? (o parceiro recebe essa mensagem)", end: "Encerrar", endQ: "Encerrar este Boost? Quem já chegou e continua inscrito conta; o resto volta para quem pagou.",
      market: "Ofertas para recomendar", marketLead: "Escolha newsletters que combinam com seus leitores. Depois do pagamento, elas aparecem no seu site, na página depois da inscrição e nos e-mails onde você escrever {{boosts}}.",
      needStripe: "Para receber, conecte sua Stripe em Monetizar.", search: "Buscar newsletters", noOffers: "Nenhuma oferta agora.", per: "por assinante", subs: "assinantes", upTo: (n: number) => `até ${n} por parceiro`,
      apply: "Candidatar", qty: "Quantos assinantes você vai trazer", note: "Mensagem (opcional)", notePh: "Ex.: minha lista tem 5 mil leitores de tecnologia.", send: "Enviar candidatura", applied: "candidatura enviada",
      mine: "Seus Boosts como parceiro", noMine: "Você ainda não recomenda nenhuma newsletter paga.",
      st: { applied: "Aguardando aprovação", pending_payment: "Aprovado · aguardando pagamento", active: "No ar", filled: "Meta atingida · conferindo os 7 dias", completed: "Concluído", expired: "Encerrado no prazo", canceled: "Encerrado", rejected: "Recusado", withdrawn: "Cancelado" } as Record<string, string>,
      progress: (d: number, p: number, q: number) => `${d} de ${q} entregues${p ? ` · ${p} em verificação` : ""}`, refunded: "devolvidos", until: "até", paid: "Pagamento confirmado: o Boost começou.",
    }
  : {
      title: "Boosts",
      lead: "Grow by paying only per new subscriber, or earn by recommending other newsletters. The newsletter that wants to grow pays up front straight to the recommender's Stripe (0% NovaMail fee). Only people who confirm by e-mail and stay subscribed for 7 days count; whatever isn't delivered in 60 days is refunded automatically.",
      grow: "Grow", earn: "Earn", site: "Newsletter",
      offer: "Your offer", offerLead: "Other newsletters see your offer and apply to recommend yours. You approve each one and pay for the subscribers it will bring.",
      on: "Accept applications", cpa: "What you pay per new subscriber", max: "Most subscribers per partner", currency: "Currency", pitch: "Why readers will like it (for partners)", pitchPh: "E.g. practical money tips, 1 e-mail a week.", blurb: "Line readers see next to the recommendation", blurbPh: "E.g. One chart a week about your money.", save: "Save",
      apps: "Applications and Boosts", noApps: "No applications yet. Turn the offer on to show up for other newsletters.",
      approve: "Approve and pay", pay: "Pay", reject: "Reject", rejectQ: "Why are you rejecting it? (the partner gets this message)", end: "End", endQ: "End this Boost? Everyone who already arrived and is still subscribed counts; the rest goes back to whoever paid.",
      market: "Offers to recommend", marketLead: "Pick newsletters your readers will like. After payment they show on your website, on the page after signing up, and in e-mails where you write {{boosts}}.",
      needStripe: "To get paid, connect your Stripe in Monetize.", search: "Search newsletters", noOffers: "No offers right now.", per: "per subscriber", subs: "subscribers", upTo: (n: number) => `up to ${n} per partner`,
      apply: "Apply", qty: "How many subscribers you'll bring", note: "Message (optional)", notePh: "E.g. my list has 5,000 tech readers.", send: "Send application", applied: "application sent",
      mine: "Your Boosts as a partner", noMine: "You don't recommend any paid newsletter yet.",
      st: { applied: "Waiting for approval", pending_payment: "Approved · waiting for payment", active: "Live", filled: "Goal reached · 7-day check", completed: "Completed", expired: "Ended at the deadline", canceled: "Ended", rejected: "Rejected", withdrawn: "Canceled" } as Record<string, string>,
      progress: (d: number, p: number, q: number) => `${d} of ${q} delivered${p ? ` · ${p} being checked` : ""}`, refunded: "refunded", until: "until", paid: "Payment confirmed: the Boost started.",
    };

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <label className="block">
    <span className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-300">{label}</span>
    {children}
  </label>
);
const badge = (s: string) =>
  s === "applied" || s === "pending_payment" ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300" : s === "active" || s === "filled" || s === "completed" ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300" : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300";

export function Boosts() {
  const pubs = useQuery({ queryKey: ["publications"], queryFn: () => api("/publications") });
  const list: any[] = pubs.data?.data ?? [];
  const [pubId, setPubId] = useState("");
  const [tab, setTab] = useState<"grow" | "earn">("grow");
  const [paid, setPaid] = useState(false);
  const qc = useQueryClient();
  const site = list.find((p) => p.id === pubId) ?? list[0];
  // Back from Checkout (?boost=bst_…): look the payment up right away.
  useEffect(() => {
    const id = new URLSearchParams(location.search).get("boost");
    if (!id) return;
    api(`/boosts/${id}`).then((b) => (b.status === "active" && setPaid(true), qc.invalidateQueries({ queryKey: ["boosts"] }))).catch(() => null);
    history.replaceState(null, "", location.pathname);
  }, [qc]);
  return (
    <>
      <PageTitle>{L.title}</PageTitle>
      <p className="-mt-3 mb-6 max-w-3xl text-sm text-zinc-500">{L.lead}</p>
      {paid && <p className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">✓ {L.paid}</p>}
      <ErrorText error={pubs.error} />
      {site && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-3">
            {list.length > 1 && <div className="w-64"><select className={sel} value={site.id} onChange={(e) => setPubId(e.target.value)}>{list.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div>}
            <div className="flex flex-1 gap-1 rounded-xl bg-zinc-100 p-1 dark:bg-zinc-800">
              {([["grow", L.grow, Sprout], ["earn", L.earn, Rocket]] as const).map(([k, l, Icon]) => (
                <button key={k} onClick={() => setTab(k)} className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold ${tab === k ? "bg-white shadow-sm dark:bg-zinc-950" : "text-zinc-500"}`}><Icon size={13} /> {l}</button>
              ))}
            </div>
          </div>
          {tab === "grow" ? (
            <>
              <Offer key={site.id} pubId={site.id} />
              <BoostList role="grower" pubId={site.id} />
            </>
          ) : (
            <>
              <Market key={site.id} pubId={site.id} />
              <BoostList role="partner" pubId={site.id} />
            </>
          )}
        </div>
      )}
    </>
  );
}

function Offer({ pubId }: { pubId: string }) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["boost-offer", pubId], queryFn: () => api(`/publications/${pubId}/boost-offer`) });
  const [f, setF] = useState<{ enabled: boolean; currency: string; cpa: string; max: string; pitch: string; blurb: string } | null>(null);
  const d = q.data;
  const cur = f ?? (d ? { enabled: d.enabled, currency: d.currency ?? (pt ? "brl" : "usd"), cpa: fromCents(d.cpa_cents), max: String(d.max_per_partner ?? 500), pitch: d.pitch ?? "", blurb: d.blurb ?? "" } : null);
  const save = useMutation({
    mutationFn: () => api(`/publications/${pubId}/boost-offer`, { method: "PUT", body: { enabled: cur!.enabled, currency: cur!.currency, cpa_cents: toCents(cur!.cpa) ?? 0, max_per_partner: Number(cur!.max) || 500, pitch: cur!.pitch.trim() || null, blurb: cur!.blurb.trim() || null } }),
    onSuccess: () => (setF(null), qc.invalidateQueries({ queryKey: ["boost-offer", pubId] })),
  });
  return (
    <Card title={<span className="flex items-center gap-2"><Sprout size={15} /> {L.offer}</span>}>
      <p className="mb-4 max-w-3xl text-sm text-zinc-500">{L.offerLead}</p>
      {cur && (
        <form className="space-y-3" onSubmit={(e) => (e.preventDefault(), save.mutate())}>
          <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={cur.enabled} onChange={(e) => setF({ ...cur, enabled: e.target.checked })} /> {L.on}</label>
          <div className="grid gap-3 sm:grid-cols-[1fr_1fr_110px]">
            <Field label={L.cpa}><Input inputMode="decimal" value={cur.cpa} onChange={(e) => setF({ ...cur, cpa: e.target.value })} placeholder={pt ? "2,00" : "2.00"} /></Field>
            <Field label={L.max}><Input type="number" min={10} max={5000} value={cur.max} onChange={(e) => setF({ ...cur, max: e.target.value })} /></Field>
            <Field label={L.currency}><select className={sel} value={cur.currency} onChange={(e) => setF({ ...cur, currency: e.target.value })}>{CURRENCIES.map((c) => <option key={c} value={c}>{c.toUpperCase()}</option>)}</select></Field>
          </div>
          <Field label={L.blurb}><Input value={cur.blurb} maxLength={160} onChange={(e) => setF({ ...cur, blurb: e.target.value })} placeholder={L.blurbPh} /></Field>
          <Field label={L.pitch}><textarea className={area} rows={2} maxLength={600} value={cur.pitch} onChange={(e) => setF({ ...cur, pitch: e.target.value })} placeholder={L.pitchPh} /></Field>
          <Button disabled={save.isPending}>{save.isPending ? "…" : L.save}</Button>
        </form>
      )}
      <ErrorText error={q.error ?? save.error} />
    </Card>
  );
}

function Market({ pubId }: { pubId: string }) {
  const qc = useQueryClient();
  const [term, setTerm] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [qty, setQty] = useState("50");
  const [note, setNote] = useState("");
  const q = useQuery({ queryKey: ["boost-market", pubId, term], queryFn: () => api(`/publications/${pubId}/boost-marketplace?q=${encodeURIComponent(term)}`) });
  const apply = useMutation({
    mutationFn: (offer: string) => api(`/publications/${pubId}/boosts`, { body: { offer_id: offer, quantity: Number(qty) || 10, message: note.trim() || null } }),
    onSuccess: () => (setOpen(null), setNote(""), qc.invalidateQueries({ queryKey: ["boost-market", pubId] }), qc.invalidateQueries({ queryKey: ["boosts"] })),
  });
  const rows: any[] = q.data?.data ?? [];
  return (
    <Card title={<span className="flex items-center gap-2"><Rocket size={15} /> {L.market}</span>}>
      <p className="mb-3 max-w-3xl text-sm text-zinc-500">{L.marketLead}</p>
      {q.data && !q.data.can_apply && <p className="mb-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950 dark:text-amber-300">{L.needStripe}</p>}
      <div className="relative mb-3 max-w-sm"><Search size={14} className="absolute left-2.5 top-2.5 text-zinc-400" /><Input className="pl-8" value={term} onChange={(e) => setTerm(e.target.value)} placeholder={L.search} /></div>
      {rows.length ? (
        <div className="space-y-3">
          {rows.map((o) => (
            <div key={o.offer_id} className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
              <div className="flex flex-wrap items-center gap-3">
                {o.logo_url && <img src={o.logo_url} alt="" className="h-10 w-10 rounded-lg object-cover" />}
                <div className="min-w-0 flex-1">
                  <a href={o.url} target="_blank" rel="noreferrer" className="font-semibold hover:underline">{o.name}</a>
                  <div className="text-xs text-zinc-500">{num(o.subscribers)} {L.subs} · {L.upTo(o.max_per_partner)}</div>
                </div>
                <div className="text-right"><div className="text-lg font-semibold tabular-nums">{money(o.cpa_cents, o.currency)}</div><div className="text-xs text-zinc-500">{L.per}</div></div>
                {o.my_boost ? <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${badge(o.my_boost)}`}>{L.st[o.my_boost] ?? L.applied}</span> : <Button variant="ghost" disabled={!q.data?.can_apply} onClick={() => setOpen(open === o.offer_id ? null : o.offer_id)}>{L.apply}</Button>}
              </div>
              {(o.pitch || o.tagline) && <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">{o.pitch || o.tagline}</p>}
              {open === o.offer_id && (
                <form className="mt-3 grid gap-3 sm:grid-cols-[180px_1fr_auto] sm:items-end" onSubmit={(e) => (e.preventDefault(), apply.mutate(o.offer_id))}>
                  <Field label={L.qty}><Input type="number" min={10} max={o.max_per_partner} value={qty} onChange={(e) => setQty(e.target.value)} /></Field>
                  <Field label={L.note}><Input value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} placeholder={L.notePh} /></Field>
                  <Button disabled={apply.isPending}>{L.send} · {money((Number(qty) || 0) * o.cpa_cents, o.currency)}</Button>
                </form>
              )}
            </div>
          ))}
        </div>
      ) : <Empty>{L.noOffers}</Empty>}
      <ErrorText error={q.error ?? apply.error} />
    </Card>
  );
}

function BoostList({ role, pubId }: { role: "grower" | "partner"; pubId: string }) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["boosts", role], queryFn: () => api(`/boosts?role=${role}`), refetchInterval: 60000 });
  const done = () => qc.invalidateQueries({ queryKey: ["boosts"] });
  const go = (url?: string) => url && (location.href = url);
  const approve = useMutation({ mutationFn: (id: string) => api(`/boosts/${id}/approve`, { method: "POST" }), onSuccess: (r) => (done(), go(r.checkout_url)) });
  const pay = useMutation({ mutationFn: (id: string) => api(`/boosts/${id}/checkout`, { method: "POST" }), onSuccess: (r) => go(r.checkout_url) });
  const reject = useMutation({ mutationFn: ({ id, reason }: { id: string; reason: string }) => api(`/boosts/${id}/reject`, { method: "POST", body: { reason: reason.trim() || null } }), onSuccess: done });
  const end = useMutation({ mutationFn: (id: string) => api(`/boosts/${id}/end`, { method: "POST", body: {} }), onSuccess: done });
  const rows: any[] = (q.data?.data ?? []).filter((b: any) => (role === "grower" ? b.grower?.id : b.partner?.id) === pubId);
  const busy = approve.isPending || pay.isPending || reject.isPending || end.isPending;
  return (
    <Card title={role === "grower" ? L.apps : L.mine}>
      {rows.length ? (
        <div className="space-y-3">
          {rows.map((b) => {
            const other = role === "grower" ? b.partner : b.grower;
            const running = b.status === "active" || b.status === "filled";
            return (
              <div key={b.id} className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <a href={other?.url} target="_blank" rel="noreferrer" className="font-semibold hover:underline">{other?.name ?? "—"}</a>
                  <span className="text-zinc-500">{b.quantity} × {money(b.cpa_cents, b.currency)} = <b className="text-zinc-700 dark:text-zinc-200">{money(b.amount_cents, b.currency)}</b></span>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${badge(b.status)}`}>{L.st[b.status] ?? b.status}</span>
                  <span className="flex-1" />
                  {role === "grower" && b.status === "applied" && <Button disabled={busy} onClick={() => approve.mutate(b.id)}><Check size={14} /> {L.approve}</Button>}
                  {role === "grower" && b.status === "pending_payment" && <Button disabled={busy} onClick={() => pay.mutate(b.id)}>{L.pay}</Button>}
                  {role === "grower" && (b.status === "applied" || b.status === "pending_payment") && <Button variant="ghost" disabled={busy} onClick={() => { const r = prompt(L.rejectQ); if (r !== null) reject.mutate({ id: b.id, reason: r }); }}><X size={14} /> {L.reject}</Button>}
                  {(running || (role === "partner" && (b.status === "applied" || b.status === "pending_payment"))) && <Button variant="ghost" disabled={busy} onClick={() => confirm(L.endQ) && end.mutate(b.id)}>{L.end}</Button>}
                </div>
                {(running || b.status === "completed" || b.status === "expired" || b.status === "canceled") && (
                  <div className="mt-3">
                    <div className="h-2 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800"><div className="h-full rounded-full bg-emerald-500" style={{ width: `${Math.min(100, Math.round(((b.delivered + b.pending) / b.quantity) * 100))}%` }} /></div>
                    <div className="mt-1 flex flex-wrap gap-2 text-xs text-zinc-500">
                      <span>{L.progress(b.delivered, b.pending, b.quantity)}</span>
                      {running && b.ends_at && <span>· {L.until} {date(b.ends_at)}</span>}
                      {b.refunded_cents > 0 && <span>· {money(b.refunded_cents, b.currency)} {L.refunded}</span>}
                    </div>
                  </div>
                )}
                {(b.message || b.reason) && <p className="mt-2 text-xs text-zinc-500">{b.message && `“${b.message}”`}{b.reason && ` ${b.reason}`}</p>}
              </div>
            );
          })}
        </div>
      ) : <Empty>{role === "grower" ? L.noApps : L.noMine}</Empty>}
      <ErrorText error={q.error ?? approve.error ?? pay.error ?? reject.error ?? end.error} />
    </Card>
  );
}
