import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { FunnelGraph } from "@novamail/email";
import { GitBranch, Pause, Play, Plus, Sparkles, Trash2 } from "lucide-react";
import { useState } from "react";
import { api } from "../api";
import { lang, num } from "../i18n";
import { navigate } from "../nav";
import { Badge, Button, Card, Empty, ErrorText, Input, PageTitle } from "../ui";

const pt = lang === "pt";
const L = pt
  ? {
      title: "Funis de e-mail",
      new: "Funil em branco",
      hint: "Monte automações visuais completas (e-mail, WhatsApp/SMS, espera em horário comercial, A/B, condição Sim/Não, CRM e Webhook) ou peça para a IA criar tudo pronta para você:",
      aiPlaceholder: "Ex.: Sequência de 3 e-mails de lançamento com desvio para quem clicar e saída automática ao comprar",
      aiBtn: "Gerar funil com IA",
      activate: "Ativar",
      pause: "Pausar",
      del: "Excluir",
      active: "em andamento",
      completed: "concluíram",
      steps: "e-mails",
      draft: "rascunho",
      agent: "montado por IA — revise e ative",
      open: "Abrir",
    }
  : {
      title: "Email funnels",
      new: "Blank funnel",
      hint: "Build visual automations (email, SMS/WhatsApp, weekday waits, A/B split, Yes/No conditions, CRM deals/tasks and webhooks) — or describe your goal and let AI build the funnel & emails:",
      aiPlaceholder: "e.g. 3-step abandoned cart sequence with a reminder, 10% offer if they didn't buy, and goal exit on purchase",
      aiBtn: "Generate funnel with AI",
      activate: "Activate",
      pause: "Pause",
      del: "Delete",
      active: "in progress",
      completed: "completed",
      steps: "emails",
      draft: "draft",
      agent: "built by AI — review and activate",
      open: "Open",
    };

const n = (id: string, type: string, x: number, y: number, data: Record<string, unknown> = {}) => ({ id, type, x, y, data });
const e = (from: string, to: string, handle = "next") => ({ id: `${from}-${handle}-${to}`, from, handle, to });
const RECIPES: { id: string; name: [string, string]; desc: [string, string]; graph: FunnelGraph }[] = [
  {
    id: "welcome",
    name: ["Série de boas-vindas", "Welcome series"],
    desc: ["3 e-mails nos primeiros 5 dias", "3 emails over the first 5 days"],
    graph: { version: 1, nodes: [n("t", "trigger", 0, 0, { kind: "audience" }), n("e1", "email", 0, 140), n("w1", "wait", 0, 280, { minutes: 2880 }), n("e2", "email", 0, 420), n("w2", "wait", 0, 560, { minutes: 4320 }), n("e3", "email", 0, 700), n("end", "end", 0, 840)] as any, edges: [e("t", "e1"), e("e1", "w1"), e("w1", "e2"), e("e2", "w2"), e("w2", "e3"), e("e3", "end")] as any },
  },
  {
    id: "cart",
    name: ["Carrinho abandonado", "Abandoned cart"],
    desc: ["Reentrada ativa + saída imediata quando compra", "Re-entry enabled + auto-exit goal on purchase"],
    graph: { version: 1, allow_reentry: true, exit_tag: "purchased", nodes: [n("t", "trigger", 0, 0, { kind: "tag", tag: "cart-abandoned" }), n("w1", "wait", 0, 140, { minutes: 120 }), n("e1", "email", 0, 280), n("w2", "wait", 0, 420, { minutes: 1440 }), n("c", "condition", 0, 560, { kind: "has_tag", tag: "purchased" }), n("end", "end", -160, 720), n("e2", "email", 160, 720), n("end2", "end", 160, 860)] as any, edges: [e("t", "w1"), e("w1", "e1"), e("w1", "e1"), e("e1", "w2"), e("w2", "c"), e("c", "end", "yes"), e("c", "e2", "no"), e("e2", "end2")].filter((v, idx, arr) => arr.findIndex((x) => x.id === v.id) === idx) as any },
  },
  {
    id: "pix",
    name: ["Recuperação de Pix / Boleto", "Pix / Invoice recovery"],
    desc: ["Lembra em 30 min e 24h; para na hora que pagar", "Nudges at 30m & 24h; exits immediately when paid"],
    graph: { version: 1, allow_reentry: true, exit_tag: "purchased", nodes: [n("t", "trigger", 0, 0, { kind: "tag", tag: "pix-pending" }), n("w1", "wait", 0, 140, { minutes: 30 }), n("e1", "email", 0, 280), n("w2", "wait", 0, 420, { minutes: 1440 }), n("e2", "email", 0, 560), n("end", "end", 0, 700)] as any, edges: [e("t", "w1"), e("w1", "e1"), e("e1", "w2"), e("w2", "e2"), e("e2", "end")] as any },
  },
  {
    id: "reengage",
    name: ["Reengajamento + Vendas", "Re-engagement + CRM Deal"],
    desc: ["Quem clica vira negócio no CRM; demais recebem 2ª chance", "Clickers open a CRM Deal; others get a second chance"],
    graph: { version: 1, nodes: [n("t", "trigger", 0, 0, { kind: "audience" }), n("e1", "email", 0, 140), n("w", "wait", 0, 280, { minutes: 4320, business_hours_only: true }), n("c", "condition", 0, 420, { kind: "clicked" }), n("crm1", "crm", -160, 580, { action: "create_deal", title: "Hot clicker: {{email}}", stage_id: "qualified" }), n("e2", "email", 160, 580), n("end", "end", -160, 720), n("end2", "end", 160, 720)] as any, edges: [e("t", "e1"), e("e1", "w"), e("w", "c"), e("c", "crm1", "yes"), e("c", "e2", "no"), e("crm1", "end"), e("e2", "end2")] as any },
  },
  {
    id: "post-purchase",
    name: ["Pós-compra recorrente", "Repeat post-purchase"],
    desc: ["Agradecimento em 3 dias e vitrine {{products_html}} em 30 dias", "Thank-you after 3 days and {{products_html}} picks after 30 days"],
    graph: { version: 1, allow_reentry: true, nodes: [n("t", "trigger", 0, 0, { kind: "order" }), n("w1", "wait", 0, 140, { minutes: 4320 }), n("e1", "email", 0, 280), n("w2", "wait", 0, 420, { minutes: 43200 }), n("e2", "email", 0, 560), n("end", "end", 0, 700)] as any, edges: [e("t", "w1"), e("w1", "e1"), e("e1", "w2"), e("w2", "e2"), e("e2", "end")] as any },
  },
];

export function Funnels() {
  const qc = useQueryClient();
  const [aiBrief, setAiBrief] = useState("");
  const q = useQuery({ queryKey: ["funnels"], queryFn: () => api("/funnels"), refetchInterval: 15_000 });
  const doms = useQuery({ queryKey: ["domains"], queryFn: () => api("/domains") });
  const from = () => { const v = doms.data?.data?.find((d: any) => d.status === "verified"); return v ? `hello@${v.name}` : "hello@example.com"; };
  const create = useMutation({
    mutationFn: (r?: (typeof RECIPES)[number]) => api("/funnels", { body: { name: r ? r.name[pt ? 0 : 1] : L.new, from: from(), graph: r?.graph ?? { version: 1, nodes: [n("t", "trigger", 0, 0, { kind: "audience" })], edges: [] } } }),
    onSuccess: (f) => (qc.invalidateQueries({ queryKey: ["funnels"] }), navigate(`/funnels/${f.id}`)),
  });
  const aiGen = useMutation({
    mutationFn: () => api("/ai/funnel", { body: { brief: aiBrief, from: from(), language: pt ? "Portuguese (Brazil)" : "English" } }),
    onSuccess: (f) => (setAiBrief(""), qc.invalidateQueries({ queryKey: ["funnels"] }), qc.invalidateQueries({ queryKey: ["templates"] }), navigate(`/funnels/${f.id}`)),
  });
  const act = useMutation({ mutationFn: ({ id, a }: { id: string; a: string }) => (a === "delete" ? api(`/funnels/${id}`, { method: "DELETE" }) : api(`/funnels/${id}/${a}`, { method: "POST" })), onSuccess: () => qc.invalidateQueries({ queryKey: ["funnels"] }) });
  const rows: any[] = q.data?.data ?? [];
  return (
    <>
      <PageTitle action={<Button onClick={() => create.mutate(undefined)}><Plus size={15} /> {L.new}</Button>}>{L.title}</PageTitle>
      <p className="-mt-3 mb-4 max-w-2xl text-sm text-zinc-500">{L.hint}</p>

      <Card className="mb-5">
        <form className="flex flex-col gap-2 sm:flex-row" onSubmit={(ev) => (ev.preventDefault(), aiBrief.trim().length >= 8 && aiGen.mutate())}>
          <Input value={aiBrief} onChange={(ev) => setAiBrief(ev.target.value)} placeholder={L.aiPlaceholder} />
          <Button disabled={aiGen.isPending || aiBrief.trim().length < 8} className="shrink-0">
            <Sparkles size={14} /> {aiGen.isPending ? "…" : L.aiBtn}
          </Button>
        </form>
        <ErrorText error={aiGen.error} />
      </Card>

      <div className="mb-8 grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {RECIPES.map((r) => (
          <button key={r.id} onClick={() => create.mutate(r)} className="rounded-xl border border-zinc-200 bg-white p-4 text-left transition hover:border-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-white">
            <GitBranch size={18} />
            <div className="mt-2 text-sm font-medium">{r.name[pt ? 0 : 1]}</div>
            <div className="mt-0.5 text-xs text-zinc-500">{r.desc[pt ? 0 : 1]}</div>
          </button>
        ))}
      </div>
      <ErrorText error={create.error ?? act.error} />
      {rows.length === 0 ? <Card><Empty /></Card> : (
        <div className="space-y-3">
          {rows.map((f) => (
            <Card key={f.id}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <button onClick={() => navigate(`/funnels/${f.id}`)} className="text-left">
                  <div className="flex items-center gap-2 font-medium">{f.name} <Badge value={f.status === "draft" ? L.draft : f.status} /></div>
                  <div className="text-xs text-zinc-500">{num(f.steps)} {L.steps} · {num(f.active)} {L.active} · {num(f.completed)} {L.completed}{(String(f.created_by ?? "").startsWith("agent:") || f.created_by === "ai") && f.status === "draft" ? ` · ${L.agent}` : ""}</div>
                </button>
                <div className="flex gap-2">
                  <Button variant="ghost" className="h-8 text-xs" onClick={() => navigate(`/funnels/${f.id}`)}>{L.open}</Button>
                  {f.status === "active" ? <Button variant="ghost" className="h-8 text-xs" onClick={() => act.mutate({ id: f.id, a: "pause" })}><Pause size={14} /> {L.pause}</Button> : <Button className="h-8 text-xs" onClick={() => act.mutate({ id: f.id, a: "activate" })}><Play size={14} /> {L.activate}</Button>}
                  <button className="p-1 text-zinc-400 hover:text-red-600" onClick={() => confirm(`${L.del} ${f.name}?`) && act.mutate({ id: f.id, a: "delete" })}><Trash2 size={15} /></button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
