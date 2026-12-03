import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Code2, Copy, CreditCard, Flame, Landmark, ShoppingBag, Store as StoreIcon, Trash2 } from "lucide-react";
import { useState } from "react";
import { api } from "../api";
import { lang, num } from "../i18n";
import { Button, Card, Empty, ErrorText, Input, PageTitle } from "../ui";

type Platform = "shopify" | "woocommerce" | "stripe" | "hotmart" | "kiwify" | "asaas" | "custom";

const pt = lang === "pt";
const L = pt
  ? {
      title: "Lojas & Checkouts",
      lead: "Conecte Shopify, WooCommerce, Stripe, Hotmart, Kiwify ou Asaas para recuperar carrinhos, Pix e boletos pendentes, sair do funil ao pagar e atribuir receita a cada e-mail.",
      connect: "Conectar", name: "Nome da loja / produto", url: "https://sualoja.com (opcional)",
      orders: "pedidos", revenue: "receita atribuída", products: "produtos", abandoned: "pendentes / abandonados", recovered: "recuperados",
      secret: "Segredo do webhook (mostrado uma vez — copie agora)", delay: "Considerar abandonado após (minutos)",
      consent: "Só enviar recuperação para quem aceitou marketing", copy: "Copiar", copied: "Copiado",
      tags: "Etiquetas automáticas: cart-abandoned / pix-pending / boleto-pending (checkout pendente) e purchased + customer (pagamento aprovado — encerra funis com meta \"purchased\" na hora).",
    }
  : {
      title: "Stores & Checkouts",
      lead: "Connect Shopify, WooCommerce, Stripe, Hotmart, Kiwify or Asaas to recover abandoned checkouts & unpaid invoices, auto-exit funnels on payment, and attribute revenue to every email.",
      connect: "Connect", name: "Store / product name", url: "https://yourstore.com (optional)",
      orders: "orders", revenue: "attributed revenue", products: "products", abandoned: "abandoned / pending", recovered: "recovered",
      secret: "Webhook secret (shown once — copy it now)", delay: "Mark as abandoned after (minutes)",
      consent: "Only send recovery emails to people who accepted marketing", copy: "Copy", copied: "Copied",
      tags: "Automatic tags: cart-abandoned / pix-pending / boleto-pending (pending checkout) and purchased + customer (paid order — exits funnels with goal \"purchased\" immediately).",
    };

const SIGNING_LABELS: Partial<Record<Platform, string>> = pt
  ? {
      shopify: "Chave de assinatura dos webhooks do Shopify (obrigatória)",
      stripe: "Signing secret do endpoint Stripe (whsec_…)",
      hotmart: "Hottok da Hotmart (Ferramentas → Webhook)",
      kiwify: "Token do webhook da Kiwify (opcional — se vazio, geramos um)",
    }
  : {
      shopify: "Shopify webhook signing key (required)",
      stripe: "Stripe endpoint signing secret (whsec_…)",
      hotmart: "Hotmart Hottok token (Tools → Webhook)",
      kiwify: "Kiwify webhook token (optional — leave blank to generate one)",
    };

const STEPS: Record<Platform, string[]> = pt
  ? {
      shopify: ["No Shopify: Configurações → Notificações → Webhooks → Criar webhook.", "Formato JSON, URL abaixo. Eventos: Criação de pedido, Criação/Atualização de checkout e Criação/Atualização de produto.", "Copie a chave em \"Seus webhooks serão assinados com…\" e cole abaixo."],
      woocommerce: ["No WordPress: WooCommerce → Configurações → Avançado → Webhooks → Adicionar.", "Cole a URL e o segredo gerados abaixo (API REST v3) para Pedido criado/atualizado e Produto criado/atualizado.", "Para carrinhos abandonados, envie via POST /commerce/carts ou plugin."],
      stripe: ["No Stripe Dashboard: Developers → Webhooks → Add endpoint com a URL gerada.", "Selecione: checkout.session.completed, checkout.session.expired, invoice.paid e charge.refunded.", "Copie o Signing secret (whsec_…) do endpoint e cole aqui (ou edite a loja depois de criar)."],
      hotmart: ["Na Hotmart: Ferramentas → Webhook (API e Notificações) → Cadastrar Webhook (v2.0.0).", "Marque Compra aprovada, Abandono de carrinho, Aguardando pagamento, Boleto impresso e Reembolso.", "Copie seu Hottok nas configurações da Hotmart e cole no campo abaixo."],
      kiwify: ["Na Kiwify: Apps → Webhooks → Criar Webhook com a URL gerada abaixo.", "Marque Compra aprovada, Carrinho abandonado, Pix gerado, Boleto gerado e Reembolso.", "Cole o Token do webhook da Kiwify abaixo (ou use o segredo gerado pela NovaMail)."],
      asaas: ["No Asaas: Configurações → Integrações → Webhooks → Adicionar Webhook.", "Cole a URL e o Token de autenticação gerados pela NovaMail (enviado no cabeçalho asaas-access-token).", "Ative PAYMENT_CREATED, PAYMENT_RECEIVED, PAYMENT_CONFIRMED e PAYMENT_OVERDUE."],
      custom: ["Use sua chave de API em POST /commerce/orders, /commerce/carts e /commerce/products.", "Passe o store_id abaixo em cada chamada com valores em centavos (total_cents)."],
    }
  : {
      shopify: ["In Shopify: Settings → Notifications → Webhooks → Create webhook.", "Format JSON, URL below. Events: Order creation, Checkout creation/update, Product creation/update.", "Copy the key shown under \"Your webhooks will be signed with…\" and paste it below."],
      woocommerce: ["In WordPress: WooCommerce → Settings → Advanced → Webhooks → Add webhook.", "Paste the delivery URL and generated secret below (WP REST API v3) for Order & Product events.", "Send abandoned carts via POST /commerce/carts or your checkout plugin."],
      stripe: ["In Stripe Dashboard: Developers → Webhooks → Add endpoint using the store webhook URL.", "Select: checkout.session.completed, checkout.session.expired, invoice.paid and charge.refunded.", "Paste your Stripe endpoint signing secret (whsec_…) below."],
      hotmart: ["In Hotmart: Tools → Webhook (v2.0.0) → Register Webhook.", "Enable Purchase Approved, Cart Abandonment, Waiting Payment, Billet Printed and Refunded.", "Paste your Hotmart Hottok token below."],
      kiwify: ["In Kiwify: Apps → Webhooks → Create Webhook with the generated URL.", "Enable Order approved, Abandoned cart, Pix created, Boleto created and Refunded.", "Paste your Kiwify webhook token below (or use the generated NovaMail secret)."],
      asaas: ["In Asaas: Settings → Integrations → Webhooks → Add Webhook.", "Use the generated URL and authentication token (sent in header asaas-access-token).", "Enable PAYMENT_CREATED, PAYMENT_RECEIVED, PAYMENT_CONFIRMED and PAYMENT_OVERDUE."],
      custom: ["Use your API key with POST /commerce/orders, /commerce/carts and /commerce/products.", "Pass store_id below on every call with amounts in cents (total_cents)."],
    };

const PLATFORMS: { id: Platform; label: string }[] = [
  { id: "shopify", label: "Shopify" },
  { id: "woocommerce", label: "WooCommerce" },
  { id: "stripe", label: "Stripe" },
  { id: "hotmart", label: "Hotmart" },
  { id: "kiwify", label: "Kiwify" },
  { id: "asaas", label: "Asaas" },
  { id: "custom", label: "API" },
];

function CopyLine({ value }: { value: string }) {
  const [ok, setOk] = useState(false);
  return (
    <div className="flex items-center gap-2 rounded-lg bg-zinc-950 px-3 py-2 font-mono text-xs text-zinc-100">
      <span className="flex-1 truncate">{value}</span>
      <button onClick={() => (navigator.clipboard.writeText(value), setOk(true), setTimeout(() => setOk(false), 1500))} className="flex items-center gap-1 text-zinc-300">{ok ? <Check size={13} /> : <Copy size={13} />}{ok ? L.copied : L.copy}</button>
    </div>
  );
}

export function Stores() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["stores"], queryFn: () => api("/stores") });
  const [platform, setPlatform] = useState<Platform>("shopify");
  const [f, setF] = useState({ name: "", url: "", key: "", currency: "USD" });
  const [secret, setSecret] = useState<string | null>(null);
  const refresh = () => qc.invalidateQueries({ queryKey: ["stores"] });

  const pickPlatform = (p: Platform) => {
    setPlatform(p);
    setSecret(null);
    setF((cur) => ({ ...cur, currency: ["hotmart", "kiwify", "asaas"].includes(p) ? "BRL" : cur.currency === "BRL" ? "USD" : cur.currency }));
  };

  const add = useMutation({
    mutationFn: () =>
      api("/stores", {
        body: {
          platform,
          name: f.name,
          currency: f.currency,
          ...(f.url ? { url: f.url } : {}),
          ...(f.key.trim() ? { signing_secret: f.key.trim() } : {}),
        },
      }),
    onSuccess: (r) => (setSecret(r.secret ?? null), setF({ ...f, name: "", url: "", key: "" }), refresh()),
  });
  const patch = useMutation({ mutationFn: ({ id, body }: { id: string; body: unknown }) => api(`/stores/${id}`, { method: "PATCH", body }), onSuccess: refresh });
  const del = useMutation({ mutationFn: (id: string) => api(`/stores/${id}`, { method: "DELETE" }), onSuccess: refresh });
  const rows: any[] = q.data?.data ?? [];
  const money = (c: number, cur = "USD") => {
    try { return new Intl.NumberFormat(pt ? "pt-BR" : "en-US", { style: "currency", currency: cur || "USD", maximumFractionDigits: 0 }).format(c / 100); }
    catch { return `${(c / 100).toFixed(0)} ${cur}`; }
  };
  const icon = (p: string) => {
    if (p === "shopify") return <ShoppingBag size={15} />;
    if (p === "woocommerce") return <StoreIcon size={15} />;
    if (p === "stripe") return <CreditCard size={15} />;
    if (p === "hotmart" || p === "kiwify") return <Flame size={15} />;
    if (p === "asaas") return <Landmark size={15} />;
    return <Code2 size={15} />;
  };
  const keyPlaceholder = SIGNING_LABELS[platform];
  const keyRequired = platform === "shopify" || platform === "hotmart";

  return (
    <>
      <PageTitle>{L.title}</PageTitle>
      <p className="-mt-3 mb-6 max-w-2xl text-sm text-zinc-500">{L.lead}</p>
      <Card className="mb-6">
        <div className="mb-4 flex flex-wrap gap-1 rounded-xl bg-zinc-100 p-1 dark:bg-zinc-800">
          {PLATFORMS.map((p) => (
            <button key={p.id} type="button" onClick={() => pickPlatform(p.id)} className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold whitespace-nowrap ${platform === p.id ? "bg-white shadow-sm dark:bg-zinc-950" : "text-zinc-500"}`}>
              {icon(p.id)}{p.label}
            </button>
          ))}
        </div>
        <ol className="mb-4 list-decimal space-y-1 pl-5 text-sm text-zinc-600 dark:text-zinc-400">{STEPS[platform].map((s) => <li key={s}>{s}</li>)}</ol>
        <form className="grid gap-2 sm:grid-cols-[1fr_1fr_92px_auto]" onSubmit={(e) => (e.preventDefault(), add.mutate())}>
          <Input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder={L.name} />
          <Input type="url" value={f.url} onChange={(e) => setF({ ...f, url: e.target.value })} placeholder={L.url} />
          <select value={f.currency} onChange={(e) => setF({ ...f, currency: e.target.value })} className="h-9 rounded-lg border border-zinc-200 bg-white px-2 text-sm dark:border-zinc-800 dark:bg-zinc-900">
            {["USD", "BRL", "CAD", "GBP", "AUD", "EUR"].map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <Button disabled={add.isPending}>{L.connect}</Button>
          {keyPlaceholder && (
            <Input required={keyRequired} value={f.key} onChange={(e) => setF({ ...f, key: e.target.value })} placeholder={keyPlaceholder} className="sm:col-span-4" />
          )}
        </form>
        <ErrorText error={add.error} />
        {secret && <div className="mt-3"><div className="mb-1 text-xs font-medium">{L.secret}</div><CopyLine value={secret} /></div>}
      </Card>
      {rows.length === 0 ? <Card><Empty /></Card> : (
        <div className="space-y-3">
          {rows.map((s) => (
            <Card key={s.id}>
              <div className="flex items-start gap-3">
                <div className="grid size-10 place-items-center rounded-xl bg-zinc-900 text-white dark:bg-white dark:text-zinc-900">{icon(s.platform)}</div>
                <div className="min-w-0 flex-1"><div className="font-medium">{s.name}</div><div className="truncate text-xs text-zinc-500">{s.url ?? s.platform} · {s.currency} · store_id {s.id}</div></div>
                <button className="p-1 text-zinc-400 hover:text-red-600" onClick={() => confirm(`${s.name}?`) && del.mutate(s.id)}><Trash2 size={15} /></button>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 text-center sm:grid-cols-5">
                {[[money(s.attributed_cents, s.currency), L.revenue], [num(s.orders), L.orders], [num(s.products), L.products], [num(s.abandoned), L.abandoned], [num(s.recovered), L.recovered]].map(([v, l]) => (
                  <div key={l} className="rounded-xl border border-zinc-200 py-3 dark:border-zinc-800"><div className="text-lg font-semibold tabular-nums">{v}</div><div className="text-[11px] text-zinc-500">{l}</div></div>
                ))}
              </div>
              <div className="mt-4 space-y-2">
                <CopyLine value={s.webhook_url} />
                <div className="flex flex-wrap items-center gap-4 text-sm">
                  <label className="flex items-center gap-2">{L.delay}<input type="number" min={15} defaultValue={s.settings.abandon_minutes ?? 60} onBlur={(e) => patch.mutate({ id: s.id, body: { settings: { abandon_minutes: Number(e.target.value) } } })} className="h-8 w-20 rounded-lg border border-zinc-200 bg-white px-2 dark:border-zinc-800 dark:bg-zinc-900" /></label>
                  <label className="flex items-center gap-2"><input type="checkbox" defaultChecked={s.settings.require_consent ?? s.platform === "shopify"} onChange={(e) => patch.mutate({ id: s.id, body: { settings: { require_consent: e.target.checked } } })} />{L.consent}</label>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
      <p className="mt-4 text-xs text-zinc-500">{L.tags}</p>
      <ErrorText error={patch.error ?? del.error} />
    </>
  );
}
