// Phase 4b in the dashboard: digital products (file or link), tips and the sales list. Shown as tabs of Monetize.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Coffee, Download, FileUp, Link2, Package, Pencil, Plus, Receipt, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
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
const size = (b: number) => (b > 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`);

export const SHOP_L = pt
  ? {
      products: "Produtos", tips: "Gorjetas", sales: "Vendas",
      newProduct: "Novo produto", name: "Nome do produto", namePh: "Ex.: Planilha de finanças 2027", desc: "Descrição", descPh: "O que a pessoa recebe, para quem é, o que tem dentro.", image: "Imagem de capa (link https, opcional)", price: "Preço", currency: "Moeda",
      delivery: "Como a pessoa recebe", file: "Arquivo para baixar (até 25 MB)", link: "Link (Drive, Notion, curso…)", linkUrl: "Link que o comprador recebe", create: "Criar produto", save: "Salvar", cancel: "Cancelar",
      upload: "Enviar arquivo", replaceFile: "Trocar arquivo", needsFile: "Falta enviar o arquivo: o produto só aparece na loja depois disso.", uploading: "Enviando…",
      archive: "Tirar da loja", archiveQ: "Tirar este produto da loja? Quem já comprou continua podendo baixar.", noProducts: "Nenhum produto ainda. Venda e-books, planilhas, áudios, cursos ou modelos: a pessoa paga uma vez e recebe na hora por e-mail.", shopPage: "Página da loja", sold: (n: number) => `${n} ${n === 1 ? "venda" : "vendas"}`, priceNote: "Mudar o preço vale para as próximas vendas.", ready: "à venda", notReady: "sem arquivo",
      tipsLead: "Leitores podem mandar uma gorjeta (\"me pague um café\") pela página do site. O dinheiro cai direto na sua Stripe.", tipsOn: "Gorjetas ligadas no site", amounts: "Valores sugeridos (até 5, separados por vírgula)", message: "Mensagem na página (opcional)", messagePh: "Cada café vira uma edição nova.", tipPage: "Página de gorjeta",
      salesLead: "Vendas de produtos e gorjetas. Reembolsos feitos no painel da Stripe aparecem aqui e cancelam o download.", soldN: "Produtos vendidos", tipsN: "Gorjetas", revenue: "Receita", csv: "Baixar planilha", when: "Data", what: "O quê", buyer: "Comprador", value: "Valor", state: "Situação", dl: "Downloads", tipWord: "Gorjeta", paid: "Pago", refunded: "Reembolsado", noSales: "Nenhuma venda ainda.",
    }
  : {
      products: "Products", tips: "Tips", sales: "Sales",
      newProduct: "New product", name: "Product name", namePh: "E.g. 2027 budget spreadsheet", desc: "Description", descPh: "What the buyer gets, who it's for, what's inside.", image: "Cover image (https link, optional)", price: "Price", currency: "Currency",
      delivery: "How the buyer gets it", file: "File to download (up to 25 MB)", link: "Link (Drive, Notion, course…)", linkUrl: "Link the buyer receives", create: "Create product", save: "Save", cancel: "Cancel",
      upload: "Upload file", replaceFile: "Replace file", needsFile: "Upload the file: the product only shows in the shop after that.", uploading: "Uploading…",
      archive: "Remove from shop", archiveQ: "Remove this product from the shop? Past buyers can still download it.", noProducts: "No products yet. Sell e-books, spreadsheets, audio, courses or templates: buyers pay once and get it by e-mail right away.", shopPage: "Shop page", sold: (n: number) => `${n} ${n === 1 ? "sale" : "sales"}`, priceNote: "A new price applies to the next sales.", ready: "on sale", notReady: "no file",
      tipsLead: "Readers can send a tip (\"buy me a coffee\") from your website. The money goes straight to your Stripe.", tipsOn: "Tips on the website", amounts: "Suggested amounts (up to 5, comma-separated)", message: "Message on the page (optional)", messagePh: "Every coffee becomes a new edition.", tipPage: "Tip page",
      salesLead: "Product sales and tips. Refunds made in the Stripe Dashboard show here and turn off the download.", soldN: "Products sold", tipsN: "Tips", revenue: "Revenue", csv: "Download spreadsheet", when: "Date", what: "What", buyer: "Buyer", value: "Amount", state: "Status", dl: "Downloads", tipWord: "Tip", paid: "Paid", refunded: "Refunded", noSales: "No sales yet.",
    };
const L = SHOP_L;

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

async function sendFile(pubId: string, id: string, file: File) {
  const fd = new FormData();
  fd.append("file", file);
  const r = await fetch(`/api/publications/${pubId}/products/${id}/file`, { method: "PUT", body: fd, credentials: "same-origin", headers: { "x-novamail-client": "dashboard" } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.message ?? `${r.status}`);
  return j;
}

async function download(path: string, name: string) {
  const r = await fetch(path, { credentials: "same-origin", headers: { "x-novamail-client": "dashboard" } });
  if (!r.ok) throw new Error(`${r.status}`);
  const url = URL.createObjectURL(await r.blob());
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

type Form = { name: string; description: string; image: string; price: string; currency: string; delivery: "file" | "link"; link: string };

function ProductEditor({ pubId, product, onDone }: { pubId: string; product?: any; onDone: () => void }) {
  const [f, setF] = useState<Form>(
    product
      ? { name: product.name, description: product.description ?? "", image: product.image_url ?? "", price: fromCents(product.price_cents), currency: product.currency, delivery: product.delivery, link: product.link_url ?? "" }
      : { name: "", description: "", image: "", price: "", currency: pt ? "brl" : "usd", delivery: "file", link: "" },
  );
  const [file, setFile] = useState<File | null>(null);
  const save = useMutation({
    mutationFn: async () => {
      const b = { name: f.name, description: f.description || null, image_url: f.image.trim() || null, price_cents: toCents(f.price), delivery: f.delivery, link_url: f.delivery === "link" ? f.link.trim() || null : product?.link_url ?? null };
      const r = product ? await api(`/publications/${pubId}/products/${product.id}`, { method: "PATCH", body: b }) : await api(`/publications/${pubId}/products`, { body: { ...b, currency: f.currency } });
      if (f.delivery === "file" && file) await sendFile(pubId, r.id, file);
      return r;
    },
    onSuccess: onDone,
  });
  return (
    <form className="space-y-3 rounded-xl border border-zinc-200 p-4 dark:border-zinc-800" onSubmit={(e) => (e.preventDefault(), save.mutate())}>
      <div className="grid gap-3 sm:grid-cols-[1fr_130px_110px]">
        <Field label={L.name}><Input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder={L.namePh} maxLength={120} /></Field>
        <Field label={L.price}><Input required inputMode="decimal" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} placeholder="29,90" /></Field>
        <Field label={L.currency}><select className={sel} value={f.currency} disabled={!!product} onChange={(e) => setF({ ...f, currency: e.target.value })}>{CURRENCIES.map((c) => <option key={c} value={c}>{c.toUpperCase()}</option>)}</select></Field>
      </div>
      <Field label={L.desc}><textarea className={area} rows={3} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} placeholder={L.descPh} maxLength={2000} /></Field>
      <Field label={L.image}><Input value={f.image} onChange={(e) => setF({ ...f, image: e.target.value })} placeholder="https://…" /></Field>
      <Field label={L.delivery}>
        <div className="flex flex-wrap gap-2">
          {(["file", "link"] as const).map((k) => (
            <button type="button" key={k} onClick={() => setF({ ...f, delivery: k })} className={`flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm ${f.delivery === k ? "border-zinc-900 font-semibold dark:border-zinc-200" : "border-zinc-200 text-zinc-500 dark:border-zinc-800"}`}>
              {k === "file" ? <FileUp size={14} /> : <Link2 size={14} />} {k === "file" ? L.file : L.link}
            </button>
          ))}
        </div>
      </Field>
      {f.delivery === "link" ? (
        <Field label={L.linkUrl}><Input required value={f.link} onChange={(e) => setF({ ...f, link: e.target.value })} placeholder="https://…" /></Field>
      ) : (
        <Field label={product?.file ? `${L.replaceFile} (${product.file.name})` : L.upload}><input type="file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="block w-full text-sm" /></Field>
      )}
      {product && <p className="text-xs text-zinc-500">{L.priceNote}</p>}
      <div className="flex gap-2">
        <Button disabled={save.isPending}>{save.isPending ? (file ? L.uploading : "…") : product ? L.save : L.create}</Button>
        <Button type="button" variant="ghost" onClick={onDone}>{L.cancel}</Button>
      </div>
      <ErrorText error={save.error} />
    </form>
  );
}

export function Products({ pubId }: { pubId: string }) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["products", pubId], queryFn: () => api(`/publications/${pubId}/products`) });
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const refresh = () => (setEditing(null), qc.invalidateQueries({ queryKey: ["products", pubId] }));
  const del = useMutation({ mutationFn: (id: string) => api(`/publications/${pubId}/products/${id}`, { method: "DELETE" }), onSuccess: refresh });
  const upRef = useRef<HTMLInputElement>(null);
  const [target, setTarget] = useState<string | null>(null);
  const up = useMutation({ mutationFn: (file: File) => sendFile(pubId, target!, file), onSuccess: refresh });
  const rows: any[] = q.data?.data ?? [];
  return (
    <Card title={<span className="flex items-center gap-2"><Package size={15} /> {L.products}</span>} action={editing !== "new" && <Button onClick={() => setEditing("new")}><Plus size={14} /> {L.newProduct}</Button>}>
      {q.data?.shop_url && rows.length > 0 && <div className="mb-4 flex flex-wrap items-center gap-2 text-sm"><span className="text-zinc-500">{L.shopPage}:</span><a href={q.data.shop_url} target="_blank" rel="noreferrer" className="break-all font-mono text-xs">{q.data.shop_url}</a><CopyButton value={q.data.shop_url} label={false} /></div>}
      {editing === "new" && <div className="mb-4"><ProductEditor pubId={pubId} onDone={refresh} /></div>}
      <input ref={upRef} type="file" className="hidden" onChange={(e) => e.target.files?.[0] && up.mutate(e.target.files[0])} />
      {rows.length ? (
        <div className="space-y-3">
          {rows.map((p) =>
            editing === p.id ? (
              <ProductEditor key={p.id} pubId={pubId} product={p} onDone={refresh} />
            ) : (
              <div key={p.id} className="flex gap-4 rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
                {p.image_url && <img src={p.image_url} alt="" className="h-16 w-16 shrink-0 rounded-lg object-cover" />}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-semibold">{p.name}</h3>
                    <span className="text-sm tabular-nums">{money(p.price_cents, p.currency)}</span>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${p.ready ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300" : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"}`}>{p.ready ? L.ready : L.notReady}</span>
                    <span className="text-xs text-zinc-500">{L.sold(p.sales?.n ?? 0)}{p.sales?.cents ? ` · ${money(p.sales.cents, p.currency)}` : ""}</span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-zinc-500">
                    {p.delivery === "link" ? <span className="flex items-center gap-1"><Link2 size={12} /> <span className="max-w-xs truncate">{p.link_url}</span></span> : p.file ? <span className="flex items-center gap-1"><FileUp size={12} /> {p.file.name} · {size(p.file.size)}</span> : <span className="text-amber-600">{L.needsFile}</span>}
                    {p.ready && <span className="flex items-center gap-1">{L.shopPage} <CopyButton value={p.url} label={false} /></span>}
                  </div>
                </div>
                <div className="flex shrink-0 items-start gap-1">
                  {p.delivery === "file" && <Button variant="ghost" disabled={up.isPending} onClick={() => (setTarget(p.id), upRef.current?.click())}><FileUp size={14} /> {up.isPending && target === p.id ? L.uploading : p.file ? L.replaceFile : L.upload}</Button>}
                  <Button variant="ghost" onClick={() => setEditing(p.id)}><Pencil size={14} /></Button>
                  <Button variant="ghost" disabled={del.isPending} onClick={() => confirm(L.archiveQ) && del.mutate(p.id)}><Trash2 size={14} /></Button>
                </div>
              </div>
            ),
          )}
        </div>
      ) : editing !== "new" && <Empty>{L.noProducts}</Empty>}
      <ErrorText error={q.error ?? del.error ?? up.error} />
    </Card>
  );
}

export function Tips({ pubId }: { pubId: string }) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["tips", pubId], queryFn: () => api(`/publications/${pubId}/tips`) });
  const [f, setF] = useState<{ enabled: boolean; currency: string; amounts: string; message: string } | null>(null);
  const cur = f ?? (q.data ? { enabled: q.data.enabled, currency: q.data.currency, amounts: (q.data.amounts as number[]).map(fromCents).join(pt ? "; " : ", "), message: q.data.message ?? "" } : null);
  const save = useMutation({
    mutationFn: () => api(`/publications/${pubId}/tips`, { method: "PUT", body: { enabled: cur!.enabled, currency: cur!.currency, amounts: cur!.amounts.split(pt ? ";" : ",").map((x) => toCents(x)).filter((x): x is number => !!x), message: cur!.message.trim() || null } }),
    onSuccess: () => (setF(null), qc.invalidateQueries({ queryKey: ["tips", pubId] })),
  });
  return (
    <Card title={<span className="flex items-center gap-2"><Coffee size={15} /> {L.tips}</span>}>
      <p className="mb-4 text-sm text-zinc-500">{L.tipsLead}</p>
      {cur && (
        <form className="space-y-3" onSubmit={(e) => (e.preventDefault(), save.mutate())}>
          <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={cur.enabled} onChange={(e) => setF({ ...cur, enabled: e.target.checked })} /> {L.tipsOn}</label>
          <div className="grid gap-3 sm:grid-cols-[1fr_110px]">
            <Field label={L.amounts}><Input value={cur.amounts} onChange={(e) => setF({ ...cur, amounts: e.target.value })} placeholder={pt ? "5,00; 10,00; 25,00" : "5, 10, 25"} /></Field>
            <Field label={L.currency}><select className={sel} value={cur.currency} onChange={(e) => setF({ ...cur, currency: e.target.value })}>{CURRENCIES.map((c) => <option key={c} value={c}>{c.toUpperCase()}</option>)}</select></Field>
          </div>
          <Field label={L.message}><Input value={cur.message} onChange={(e) => setF({ ...cur, message: e.target.value })} placeholder={L.messagePh} maxLength={300} /></Field>
          <Button disabled={save.isPending}>{save.isPending ? "…" : L.save}</Button>
          {q.data?.enabled && <span className="ml-3 inline-flex items-center gap-1 text-xs text-zinc-500">{L.tipPage}: <a href={q.data.url} target="_blank" rel="noreferrer" className="font-mono">{q.data.url}</a> <CopyButton value={q.data.url} label={false} /></span>}
        </form>
      )}
      <ErrorText error={q.error ?? save.error} />
    </Card>
  );
}

export function Sales({ pubId }: { pubId: string }) {
  const q = useQuery({ queryKey: ["sales", pubId], queryFn: () => api(`/publications/${pubId}/payments`), refetchInterval: 60000 });
  const csv = useMutation({ mutationFn: () => download(`/api/publications/${pubId}/payments?format=csv`, "sales.csv") });
  const s = q.data?.stats;
  const rows: any[] = q.data?.data ?? [];
  const rev = Object.entries((s?.revenue_cents ?? {}) as Record<string, { products: number; tips: number }>);
  return (
    <Card title={<span className="flex items-center gap-2"><Receipt size={15} /> {L.sales}</span>} action={rows.length > 0 && <Button variant="ghost" disabled={csv.isPending} onClick={() => csv.mutate()}><Download size={14} /> {L.csv}</Button>}>
      <p className="mb-4 text-sm text-zinc-500">{L.salesLead}</p>
      {s && (
        <div className="mb-5 grid gap-3 sm:grid-cols-3">
          <Stat label={L.soldN} value={num(s.products_sold)} />
          <Stat label={L.tipsN} value={num(s.tips_received)} />
          <Stat label={L.revenue} value={rev.length ? rev.map(([c, v]) => money(v.products + v.tips, c)).join(" + ") : "—"} />
        </div>
      )}
      {rows.length ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-zinc-500"><tr><th className="py-2 pr-3">{L.when}</th><th className="pr-3">{L.what}</th><th className="pr-3">{L.buyer}</th><th className="pr-3">{L.value}</th><th className="pr-3">{L.state}</th><th>{L.dl}</th></tr></thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="py-2 pr-3 whitespace-nowrap">{date(r.created_at)}</td>
                  <td className="pr-3">{r.kind === "tip" ? `☕ ${L.tipWord}` : r.product ?? "—"}</td>
                  <td className="pr-3 font-medium">{r.email}</td>
                  <td className="pr-3 tabular-nums">{money(r.amount_cents, r.currency)}</td>
                  <td className="pr-3">{r.status === "paid" ? L.paid : L.refunded}</td>
                  <td className="tabular-nums">{r.kind === "product" ? r.downloads : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <Empty>{L.noSales}</Empty>}
      <ErrorText error={q.error ?? csv.error} />
    </Card>
  );
}
