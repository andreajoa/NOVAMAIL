// Paid newsletters (phase 4): connect Stripe, paid plans, coupons and paying subscribers. 0% NovaMail fee.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, CreditCard, Download, ExternalLink, Pencil, Plus, RefreshCw, Tag, Trash2, Users, X } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "../api";
import { date, lang, num } from "../i18n";
import { Button, Card, CopyButton, Empty, ErrorText, Input, PageTitle } from "../ui";

const pt = lang === "pt";
const sel = "h-9 w-full rounded-lg border border-zinc-200 bg-white px-2 text-sm dark:border-zinc-800 dark:bg-zinc-900";
const area = "w-full rounded-lg border border-zinc-200 bg-white p-3 text-sm leading-relaxed dark:border-zinc-800 dark:bg-zinc-950";
const CURRENCIES = ["brl", "usd", "eur", "gbp", "cad", "aud", "mxn"];
const COUNTRIES: [string, string][] = [["BR", "Brasil"], ["US", "United States"], ["PT", "Portugal"], ["CA", "Canada"], ["GB", "United Kingdom"], ["AU", "Australia"], ["MX", "México"], ["ES", "España"], ["DE", "Deutschland"], ["FR", "France"], ["IE", "Ireland"], ["NZ", "New Zealand"]];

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
      title: "Monetizar", lead: "Venda assinaturas da sua newsletter. O NovaMail cobra 0% de taxa: o dinheiro cai direto na sua conta Stripe, e você paga só a taxa normal da Stripe.",
      off: "Os pagamentos ainda não estão ligados neste servidor do NovaMail.",
      stripe: "Conta Stripe", notConnected: "Para receber, conecte uma conta Stripe. A conta é sua: você vê tudo no painel da Stripe, recebe direto no seu banco e cuida de reembolsos.",
      country: "País da sua empresa ou seu", connect: "Conectar Stripe", oauth: "Já tenho conta Stripe", pending: "Falta terminar o cadastro na Stripe", pendingText: "A Stripe pede alguns dados (documento, conta bancária) antes de liberar os pagamentos.", finish: "Terminar cadastro na Stripe", ready: "Pronta para receber pagamentos", payouts: "Repasses ao banco", on: "ligados", offw: "ainda não", refresh: "Atualizar", openStripe: "Abrir painel da Stripe", missing: "A Stripe ainda pede",
      site: "Site", noSites: "Crie um site de newsletter primeiro (menu Site da newsletter).", plans: "Planos", coupons: "Cupons", subs: "Assinantes pagos", upgradePage: "Página de planos",
      newPlan: "Novo plano", name: "Nome do plano", namePh: "Ex.: Premium", desc: "Descrição (opcional)", currency: "Moeda", monthly: "Preço mensal", yearly: "Preço anual", priceHint: "Deixe em branco o que não quiser oferecer.", trial: "Dias de teste grátis", benefits: "Benefícios (um por linha)", benefitsPh: "Edição extra toda sexta\nArquivo completo\nComunidade", create: "Criar plano", save: "Salvar", cancel: "Cancelar",
      perMonth: "/mês", perYear: "/ano", trialDays: (n: number) => `${n} dias grátis`, archive: "Tirar de venda", archiveQ: "Tirar este plano de venda? Quem já assina continua até cancelar.", noPlans: "Nenhum plano ainda.", priceNote: "Mudar o preço vale para novos assinantes; quem já assina continua pagando o valor antigo.", link: "Link direto",
      newCoupon: "Novo cupom", code: "Código", codePh: "AMIGO20", kind: "Desconto", percent: "% de desconto", amount: "Valor fixo", value: "Valor", duration: "Vale por", once: "1ª cobrança", repeating: "Alguns meses", forever: "Sempre", months: "Meses", maxUses: "Limite de usos (opcional)", expires: "Vale até (opcional)", noCoupons: "Nenhum cupom ainda.", share: "Link com o cupom", deactivate: "Desativar", inactive: "desativado",
      active: "Ativos", trialing: "Em teste grátis", pastDue: "Pagamento pendente", canceled: "Cancelados", mrr: "Receita mensal (MRR)", csv: "Baixar planilha", email: "E-mail", plan: "Plano", status: "Situação", price: "Valor", renews: "Renova / termina", since: "Desde", noSubs: "Ninguém assinou ainda. Divulgue a página de planos.",
      st: { trialing: "Teste grátis", active: "Ativa", past_due: "Pagamento pendente", canceled: "Cancelada", unpaid: "Não paga", incomplete: "Incompleta", incomplete_expired: "Expirada", paused: "Pausada" } as Record<string, string>,
      tip: "Para fechar um post, abra-o em Site da newsletter e escolha “Só assinantes pagos”. Quem não assina vê o começo e o convite para assinar.",
    }
  : {
      title: "Monetize", lead: "Sell subscriptions to your newsletter. NovaMail takes a 0% fee: money goes straight to your Stripe account, and you only pay Stripe's normal fee.",
      off: "Payments are not enabled on this NovaMail server yet.",
      stripe: "Stripe account", notConnected: "To get paid, connect a Stripe account. The account is yours: you see everything in the Stripe Dashboard, get paid to your bank and handle refunds.",
      country: "Country of your business or you", connect: "Connect Stripe", oauth: "I already have Stripe", pending: "Finish your Stripe sign-up", pendingText: "Stripe needs a few details (ID, bank account) before it turns payments on.", finish: "Finish on Stripe", ready: "Ready to take payments", payouts: "Payouts to your bank", on: "on", offw: "not yet", refresh: "Refresh", openStripe: "Open Stripe Dashboard", missing: "Stripe still needs",
      site: "Website", noSites: "Create a newsletter website first (Newsletter website menu).", plans: "Plans", coupons: "Coupons", subs: "Paid subscribers", upgradePage: "Plans page",
      newPlan: "New plan", name: "Plan name", namePh: "E.g. Premium", desc: "Description (optional)", currency: "Currency", monthly: "Monthly price", yearly: "Yearly price", priceHint: "Leave blank what you don't want to offer.", trial: "Free trial days", benefits: "Benefits (one per line)", benefitsPh: "Extra edition every Friday\nFull archive\nCommunity", create: "Create plan", save: "Save", cancel: "Cancel",
      perMonth: "/month", perYear: "/year", trialDays: (n: number) => `${n}-day free trial`, archive: "Stop selling", archiveQ: "Stop selling this plan? Current subscribers keep it until they cancel.", noPlans: "No plans yet.", priceNote: "A new price applies to new subscribers; current ones keep paying what they pay.", link: "Direct link",
      newCoupon: "New coupon", code: "Code", codePh: "FRIEND20", kind: "Discount", percent: "% off", amount: "Fixed amount", value: "Value", duration: "Applies to", once: "First charge", repeating: "A few months", forever: "Forever", months: "Months", maxUses: "Max uses (optional)", expires: "Valid until (optional)", noCoupons: "No coupons yet.", share: "Link with the coupon", deactivate: "Deactivate", inactive: "inactive",
      active: "Active", trialing: "On free trial", pastDue: "Payment pending", canceled: "Canceled", mrr: "Monthly revenue (MRR)", csv: "Download spreadsheet", email: "E-mail", plan: "Plan", status: "Status", price: "Price", renews: "Renews / ends", since: "Since", noSubs: "Nobody subscribed yet. Share the plans page.",
      st: { trialing: "Free trial", active: "Active", past_due: "Payment pending", canceled: "Canceled", unpaid: "Unpaid", incomplete: "Incomplete", incomplete_expired: "Expired", paused: "Paused" } as Record<string, string>,
      tip: "To lock a post, open it in Newsletter website and choose “Paid subscribers only”. Non-subscribers see the start and an invitation to subscribe.",
    };

const Field = ({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) => (
  <label className="block">
    <span className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-300">{label}</span>
    {children}
    {hint && <span className="mt-1 block text-xs text-zinc-500">{hint}</span>}
  </label>
);
const Stat = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
    <div className="text-xs text-zinc-500">{label}</div>
    <div className="mt-1 text-2xl font-semibold tabular-nums">{value}</div>
  </div>
);

function StripeCard({ data }: { data: any }) {
  const qc = useQueryClient();
  const [country, setCountry] = useState(pt ? "BR" : "US");
  const done = () => qc.invalidateQueries({ queryKey: ["monetize"] });
  const connect = useMutation({ mutationFn: () => api("/monetize/connect", { body: { country } }), onSuccess: (r) => (window.location.href = r.url) });
  const oauth = useMutation({ mutationFn: () => api("/monetize/connect/oauth", { method: "POST" }), onSuccess: (r) => (window.location.href = r.url) });
  const sync = useMutation({ mutationFn: () => api("/monetize/sync", { method: "POST" }), onSuccess: done });
  const s = data.stripe;
  return (
    <Card title={<span className="flex items-center gap-2"><CreditCard size={15} /> {L.stripe}</span>} action={s && <Button variant="ghost" disabled={sync.isPending} onClick={() => sync.mutate()}><RefreshCw size={14} /> {L.refresh}</Button>}>
      {!s ? (
        <>
          <p className="mb-4 text-sm text-zinc-500">{L.notConnected}</p>
          <div className="flex flex-wrap items-end gap-2">
            <div className="w-56"><Field label={L.country}><select className={sel} value={country} onChange={(e) => setCountry(e.target.value)}>{COUNTRIES.map(([c, n]) => <option key={c} value={c}>{n}</option>)}</select></Field></div>
            <Button disabled={connect.isPending} onClick={() => connect.mutate()}>{connect.isPending ? "…" : L.connect}</Button>
            {data.oauth_available && <Button variant="ghost" disabled={oauth.isPending} onClick={() => oauth.mutate()}>{L.oauth}</Button>}
          </div>
        </>
      ) : s.ready ? (
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span className="flex items-center gap-1.5 font-semibold text-emerald-600"><Check size={16} /> {L.ready}</span>
          <span className="text-zinc-500">{L.payouts}: {s.payouts_enabled ? L.on : L.offw}</span>
          <a href="https://dashboard.stripe.com" target="_blank" rel="noreferrer" className="ml-auto flex items-center gap-1 font-medium">{L.openStripe} <ExternalLink size={13} /></a>
        </div>
      ) : (
        <>
          <p className="mb-1 text-sm font-semibold text-amber-600">{L.pending}</p>
          <p className="mb-3 text-sm text-zinc-500">{L.pendingText}</p>
          {s.requirements?.length > 0 && <p className="mb-3 text-xs text-zinc-500">{L.missing}: {s.requirements.slice(0, 6).join(", ")}</p>}
          <Button disabled={connect.isPending} onClick={() => connect.mutate()}>{L.finish}</Button>
        </>
      )}
      <ErrorText error={connect.error ?? oauth.error ?? sync.error} />
    </Card>
  );
}

type TierForm = { name: string; description: string; currency: string; monthly: string; yearly: string; trial: string; benefits: string };
const emptyTier: TierForm = { name: "", description: "", currency: pt ? "brl" : "usd", monthly: "", yearly: "", trial: "0", benefits: "" };

function TierEditor({ pubId, tier, onDone }: { pubId: string; tier?: any; onDone: () => void }) {
  const [f, setF] = useState<TierForm>(tier ? { name: tier.name, description: tier.description ?? "", currency: tier.currency, monthly: fromCents(tier.monthly_cents), yearly: fromCents(tier.yearly_cents), trial: String(tier.trial_days ?? 0), benefits: (tier.benefits ?? []).join("\n") } : emptyTier);
  const save = useMutation({
    mutationFn: () => {
      const b = { name: f.name, description: f.description || null, monthly_cents: toCents(f.monthly), yearly_cents: toCents(f.yearly), trial_days: Number(f.trial) || 0, benefits: f.benefits.split("\n").map((x) => x.trim()).filter(Boolean) };
      return tier ? api(`/publications/${pubId}/tiers/${tier.id}`, { method: "PATCH", body: b }) : api(`/publications/${pubId}/tiers`, { body: { ...b, currency: f.currency } });
    },
    onSuccess: onDone,
  });
  return (
    <form className="space-y-3 rounded-xl border border-zinc-200 p-4 dark:border-zinc-800" onSubmit={(e) => (e.preventDefault(), save.mutate())}>
      <div className="grid gap-3 sm:grid-cols-[1fr_120px]">
        <Field label={L.name}><Input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder={L.namePh} maxLength={80} /></Field>
        <Field label={L.currency}><select className={sel} value={f.currency} disabled={!!tier} onChange={(e) => setF({ ...f, currency: e.target.value })}>{CURRENCIES.map((c) => <option key={c} value={c}>{c.toUpperCase()}</option>)}</select></Field>
      </div>
      <Field label={L.desc}><Input value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} maxLength={500} /></Field>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label={L.monthly} hint={L.priceHint}><Input inputMode="decimal" value={f.monthly} onChange={(e) => setF({ ...f, monthly: e.target.value })} placeholder="19,90" /></Field>
        <Field label={L.yearly}><Input inputMode="decimal" value={f.yearly} onChange={(e) => setF({ ...f, yearly: e.target.value })} placeholder="199,00" /></Field>
        <Field label={L.trial}><Input type="number" min={0} max={730} value={f.trial} onChange={(e) => setF({ ...f, trial: e.target.value })} /></Field>
      </div>
      <Field label={L.benefits}><textarea className={area} rows={3} value={f.benefits} onChange={(e) => setF({ ...f, benefits: e.target.value })} placeholder={L.benefitsPh} /></Field>
      {tier && <p className="text-xs text-zinc-500">{L.priceNote}</p>}
      <div className="flex gap-2">
        <Button disabled={save.isPending}>{save.isPending ? "…" : tier ? L.save : L.create}</Button>
        <Button type="button" variant="ghost" onClick={onDone}>{L.cancel}</Button>
      </div>
      <ErrorText error={save.error} />
    </form>
  );
}

function Plans({ pubId, upgradeUrl }: { pubId: string; upgradeUrl: string }) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["tiers", pubId], queryFn: () => api(`/publications/${pubId}/tiers`) });
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const refresh = () => (setEditing(null), qc.invalidateQueries({ queryKey: ["tiers", pubId] }), qc.invalidateQueries({ queryKey: ["monetize"] }));
  const del = useMutation({ mutationFn: (id: string) => api(`/publications/${pubId}/tiers/${id}`, { method: "DELETE" }), onSuccess: refresh });
  const rows: any[] = q.data?.data ?? [];
  return (
    <Card title={L.plans} action={editing !== "new" && rows.length < 5 && <Button onClick={() => setEditing("new")}><Plus size={14} /> {L.newPlan}</Button>}>
      <div className="mb-4 flex flex-wrap items-center gap-2 text-sm"><span className="text-zinc-500">{L.upgradePage}:</span><a href={upgradeUrl} target="_blank" rel="noreferrer" className="break-all font-mono text-xs">{upgradeUrl}</a><CopyButton value={upgradeUrl} label={false} /></div>
      {editing === "new" && <div className="mb-4"><TierEditor pubId={pubId} onDone={refresh} /></div>}
      {rows.length ? (
        <div className="space-y-3">
          {rows.map((t) =>
            editing === t.id ? (
              <TierEditor key={t.id} pubId={pubId} tier={t} onDone={refresh} />
            ) : (
              <div key={t.id} className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
                <div className="flex flex-wrap items-center gap-3">
                  <h3 className="text-base font-semibold">{t.name}</h3>
                  <span className="text-sm">{t.monthly_cents ? `${money(t.monthly_cents, t.currency)}${L.perMonth}` : ""}{t.monthly_cents && t.yearly_cents ? " · " : ""}{t.yearly_cents ? `${money(t.yearly_cents, t.currency)}${L.perYear}` : ""}</span>
                  {t.trial_days > 0 && <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">{L.trialDays(t.trial_days)}</span>}
                  <div className="ml-auto flex gap-1">
                    <Button variant="ghost" onClick={() => setEditing(t.id)}><Pencil size={14} /></Button>
                    <Button variant="ghost" disabled={del.isPending} onClick={() => confirm(L.archiveQ) && del.mutate(t.id)}><Trash2 size={14} /> {L.archive}</Button>
                  </div>
                </div>
                {t.description && <p className="mt-1 text-sm text-zinc-500">{t.description}</p>}
                {t.benefits.length > 0 && <ul className="mt-2 list-disc pl-5 text-sm">{t.benefits.map((b: string) => <li key={b}>{b}</li>)}</ul>}
                <div className="mt-2 flex flex-wrap gap-3 text-xs text-zinc-500">
                  {(["month", "year"] as const).map((i) => t.checkout_url[i] && <span key={i} className="flex items-center gap-1">{L.link} ({i === "month" ? L.perMonth.slice(1) : L.perYear.slice(1)}) <CopyButton value={t.checkout_url[i]} label={false} /></span>)}
                </div>
              </div>
            ),
          )}
        </div>
      ) : editing !== "new" && <Empty>{L.noPlans}</Empty>}
      <p className="mt-4 text-xs text-zinc-500">{L.tip}</p>
      <ErrorText error={q.error ?? del.error} />
    </Card>
  );
}

function Coupons({ pubId }: { pubId: string }) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["coupons", pubId], queryFn: () => api(`/publications/${pubId}/coupons`) });
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ code: "", kind: "percent", value: "20", currency: pt ? "brl" : "usd", duration: "once", months: "3", max: "", expires: "" });
  const refresh = () => qc.invalidateQueries({ queryKey: ["coupons", pubId] });
  const create = useMutation({
    mutationFn: () =>
      api(`/publications/${pubId}/coupons`, {
        body: {
          code: f.code,
          ...(f.kind === "percent" ? { percent_off: Number(f.value) } : { amount_off_cents: toCents(f.value), currency: f.currency }),
          duration: f.duration,
          ...(f.duration === "repeating" ? { duration_months: Number(f.months) } : {}),
          ...(f.max ? { max_redemptions: Number(f.max) } : {}),
          ...(f.expires ? { expires_at: new Date(f.expires).getTime() } : {}),
        },
      }),
    onSuccess: () => (setOpen(false), setF({ ...f, code: "" }), refresh()),
  });
  const off = useMutation({ mutationFn: (id: string) => api(`/publications/${pubId}/coupons/${id}`, { method: "DELETE" }), onSuccess: refresh });
  const rows: any[] = q.data?.data ?? [];
  return (
    <Card title={<span className="flex items-center gap-2"><Tag size={15} /> {L.coupons}</span>} action={!open && <Button onClick={() => setOpen(true)}><Plus size={14} /> {L.newCoupon}</Button>}>
      {open && (
        <form className="mb-4 space-y-3 rounded-xl border border-zinc-200 p-4 dark:border-zinc-800" onSubmit={(e) => (e.preventDefault(), create.mutate())}>
          <div className="grid gap-3 sm:grid-cols-4">
            <Field label={L.code}><Input required value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase() })} placeholder={L.codePh} maxLength={30} /></Field>
            <Field label={L.kind}><select className={sel} value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}><option value="percent">{L.percent}</option><option value="amount">{L.amount}</option></select></Field>
            <Field label={L.value}><Input required inputMode="decimal" value={f.value} onChange={(e) => setF({ ...f, value: e.target.value })} /></Field>
            {f.kind === "amount" ? <Field label={L.currency}><select className={sel} value={f.currency} onChange={(e) => setF({ ...f, currency: e.target.value })}>{CURRENCIES.map((c) => <option key={c} value={c}>{c.toUpperCase()}</option>)}</select></Field> : <div />}
          </div>
          <div className="grid gap-3 sm:grid-cols-4">
            <Field label={L.duration}><select className={sel} value={f.duration} onChange={(e) => setF({ ...f, duration: e.target.value })}><option value="once">{L.once}</option><option value="repeating">{L.repeating}</option><option value="forever">{L.forever}</option></select></Field>
            {f.duration === "repeating" ? <Field label={L.months}><Input type="number" min={1} max={36} value={f.months} onChange={(e) => setF({ ...f, months: e.target.value })} /></Field> : <div />}
            <Field label={L.maxUses}><Input type="number" min={1} value={f.max} onChange={(e) => setF({ ...f, max: e.target.value })} /></Field>
            <Field label={L.expires}><Input type="date" value={f.expires} onChange={(e) => setF({ ...f, expires: e.target.value })} /></Field>
          </div>
          <div className="flex gap-2"><Button disabled={create.isPending}>{create.isPending ? "…" : L.create.replace(pt ? "plano" : "plan", pt ? "cupom" : "coupon")}</Button><Button type="button" variant="ghost" onClick={() => setOpen(false)}>{L.cancel}</Button></div>
          <ErrorText error={create.error} />
        </form>
      )}
      {rows.length ? (
        <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {rows.map((c) => (
            <div key={c.id} className="flex flex-wrap items-center gap-3 py-2.5 text-sm">
              <code className={`rounded bg-zinc-100 px-2 py-0.5 font-mono font-semibold dark:bg-zinc-800 ${c.active ? "" : "line-through opacity-50"}`}>{c.code}</code>
              <span>{c.percent_off ? `${c.percent_off}%` : money(c.amount_off_cents, c.currency)} · {c.duration === "once" ? L.once : c.duration === "forever" ? L.forever : `${c.duration_months} ${L.months.toLowerCase()}`}</span>
              {!c.active && <span className="text-xs text-zinc-500">{L.inactive}</span>}
              {c.active && <span className="flex items-center gap-1 text-xs text-zinc-500">{L.share} <CopyButton value={c.share_url} label={false} /></span>}
              {c.active && <Button variant="ghost" className="ml-auto" disabled={off.isPending} onClick={() => off.mutate(c.id)}><X size={14} /> {L.deactivate}</Button>}
            </div>
          ))}
        </div>
      ) : !open && <Empty>{L.noCoupons}</Empty>}
      <ErrorText error={q.error ?? off.error} />
    </Card>
  );
}

function Subscribers({ pubId }: { pubId: string }) {
  const q = useQuery({ queryKey: ["paid-subs", pubId], queryFn: () => api(`/publications/${pubId}/paid-subscribers`), refetchInterval: 60000 });
  const csv = useMutation({
    mutationFn: async () => {
      const r = await fetch(`/api/publications/${pubId}/paid-subscribers?format=csv`, { credentials: "same-origin", headers: { "x-novamail-client": "dashboard" } });
      if (!r.ok) throw new Error(`${r.status}`);
      const url = URL.createObjectURL(await r.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = "paid-subscribers.csv";
      a.click();
      URL.revokeObjectURL(url);
    },
  });
  const s = q.data?.stats;
  const rows: any[] = q.data?.data ?? [];
  const mrr = Object.entries((s?.mrr_cents ?? {}) as Record<string, number>);
  return (
    <Card title={<span className="flex items-center gap-2"><Users size={15} /> {L.subs}</span>} action={rows.length > 0 && <Button variant="ghost" disabled={csv.isPending} onClick={() => csv.mutate()}><Download size={14} /> {L.csv}</Button>}>
      {s && (
        <div className="mb-5 grid gap-3 sm:grid-cols-5">
          <Stat label={L.active} value={num(s.active)} />
          <Stat label={L.trialing} value={num(s.trialing)} />
          <Stat label={L.pastDue} value={num(s.past_due)} />
          <Stat label={L.canceled} value={num(s.canceled)} />
          <Stat label={L.mrr} value={mrr.length ? mrr.map(([c, v]) => money(v, c)).join(" + ") : "—"} />
        </div>
      )}
      {rows.length ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-zinc-500"><tr><th className="py-2 pr-3">{L.email}</th><th className="pr-3">{L.plan}</th><th className="pr-3">{L.status}</th><th className="pr-3">{L.price}</th><th className="pr-3">{L.renews}</th><th>{L.since}</th></tr></thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="py-2 pr-3 font-medium">{r.email}</td>
                  <td className="pr-3">{r.tier ?? "—"}</td>
                  <td className="pr-3">{L.st[r.status] ?? r.status}{r.cancel_at_period_end ? " ⏳" : ""}</td>
                  <td className="pr-3 tabular-nums">{money(r.amount_cents, r.currency ?? "usd")}{r.interval === "year" ? L.perYear : L.perMonth}</td>
                  <td className="pr-3">{r.status === "trialing" ? date(r.trial_end) : r.current_period_end ? date(r.current_period_end) : "—"}</td>
                  <td>{date(r.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <Empty>{L.noSubs}</Empty>}
      <ErrorText error={q.error ?? csv.error} />
    </Card>
  );
}

export function Monetize() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["monetize"], queryFn: () => api("/monetize") });
  const [pubId, setPubId] = useState<string>("");
  const [tab, setTab] = useState<"plans" | "coupons" | "subs">("plans");
  // Back from Stripe onboarding: refresh the account state right away.
  useEffect(() => {
    if (/[?&]stripe=done/.test(window.location.search)) api("/monetize/sync", { method: "POST" }).catch(() => null).finally(() => qc.invalidateQueries({ queryKey: ["monetize"] }));
  }, [qc]);
  const d = q.data;
  const sites: any[] = d?.sites ?? [];
  const site = sites.find((x) => x.id === pubId) ?? sites[0];
  return (
    <>
      <PageTitle>{L.title}</PageTitle>
      <p className="-mt-3 mb-6 max-w-2xl text-sm text-zinc-500">{L.lead}</p>
      <ErrorText error={q.error} />
      {d && !d.available && <Card><p className="text-sm text-zinc-500">{L.off}</p></Card>}
      {d?.available && (
        <div className="space-y-5">
          <StripeCard data={d} />
          {d.stripe && (sites.length ? (
            <>
              <div className="flex flex-wrap items-center gap-3">
                {sites.length > 1 && <div className="w-64"><select className={sel} value={site?.id} onChange={(e) => setPubId(e.target.value)}>{sites.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div>}
                <div className="flex flex-1 flex-wrap gap-1 rounded-xl bg-zinc-100 p-1 dark:bg-zinc-800">
                  {([["plans", L.plans], ["coupons", L.coupons], ["subs", L.subs]] as const).map(([k, l]) => (
                    <button key={k} onClick={() => setTab(k)} className={`flex-1 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold ${tab === k ? "bg-white shadow-sm dark:bg-zinc-950" : "text-zinc-500"}`}>{l}</button>
                  ))}
                </div>
              </div>
              {site && tab === "plans" && <Plans key={site.id} pubId={site.id} upgradeUrl={site.upgrade_url} />}
              {site && tab === "coupons" && <Coupons key={site.id} pubId={site.id} />}
              {site && tab === "subs" && <Subscribers key={site.id} pubId={site.id} />}
            </>
          ) : <Card><p className="text-sm text-zinc-500">{L.noSites}</p></Card>)}
        </div>
      )}
    </>
  );
}
