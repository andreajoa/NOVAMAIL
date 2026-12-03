import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { validateGraph, type FunnelGraph, type FunnelNode, type NodeType } from "@novamail/email";
import {
  addEdge, Background, BackgroundVariant, Controls, Handle, MarkerType, MiniMap, Position, ReactFlow, ReactFlowProvider,
  useEdgesState, useNodesState, useReactFlow, type Connection, type Edge, type Node, type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { ArrowLeft, Briefcase, CircleStop, Clock, GitFork, Globe, Mail, MessageSquare, Pause, Play, Split, Tag, Zap } from "lucide-react";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { api } from "../api";
import { lang, num } from "../i18n";
import { navigate } from "../nav";
import { Button, ErrorText, Input } from "../ui";

const pt = lang === "pt";
const L = pt
  ? {
      back: "Funis", save: "Salvar", saved: "Salvo", activate: "Ativar", pause: "Pausar", from: "Remetente (domínio verificado)", name: "Nome do funil", palette: "Arraste para o desenho", fix: "Para ativar, corrija:", ok: "Pronto para ativar", select: "Clique em um passo para configurar. Ligue os passos arrastando da bolinha de baixo para a de cima. Delete apaga.", people: "pessoas aqui", yes: "Sim", no: "Não",
      types: { trigger: "Gatilho", email: "Enviar e-mail", message: "SMS / WhatsApp", wait: "Esperar", condition: "Condição", split: "Teste A/B", tag: "Etiqueta", crm: "Ação CRM", webhook: "Webhook HTTP", end: "Fim" } as Record<NodeType, string>,
      tkind: { audience: "Entrou na lista", tag: "Recebeu a etiqueta", form: "Preencheu formulário", order: "Comprou na loja", page_visit: "Visitou página do site", deal_stage: "Negócio mudou de etapa", api: "Chamado pela API" },
      ckind: { opened: "Abriu o e-mail anterior?", clicked: "Clicou no e-mail anterior?", has_tag: "Tem a etiqueta?", in_audience: "Está na lista?", visited_url: "Visitou URL do site?", score_gte: "Pontuação ≥ X?" },
      crmKind: { create_deal: "Criar negócio no Pipeline", move_deal: "Mover negócio de etapa", create_task: "Criar tarefa comercial", notify_team: "Notificar equipe por e-mail" },
      list: "Lista", form: "Formulário (vazio = qualquer)", store: "Loja (vazio = qualquer)", urlMatch: "Trecho da URL (ex.: /precos)", stage: "Etapa do negócio", scoreMin: "Pontuação mínima (0–100)", template: "Modelo", subject: "Assunto (opcional)", days: "dias", hours: "horas", minutes: "minutos", bizHours: "Enviar só em dias úteis (Seg–Sex, 9h–18h)", tag: "Etiqueta", add: "Adicionar", remove: "Remover", newTpl: "Criar modelo", none: "—", draft: "rascunho", active: "ativo", paused: "pausado", api: "Inscreva pela API: POST /funnels/{id}/enroll", tagApi: "Sua loja aplica etiquetas com POST /contacts/tags",
    }
  : {
      back: "Funnels", save: "Save", saved: "Saved", activate: "Activate", pause: "Pause", from: "From (verified domain)", name: "Funnel name", palette: "Drag onto the canvas", fix: "To activate, fix:", ok: "Ready to activate", select: "Click a step to configure it. Connect steps by dragging from the bottom dot to the top dot. Delete removes.", people: "people here", yes: "Yes", no: "No",
      types: { trigger: "Trigger", email: "Send email", message: "SMS / WhatsApp", wait: "Wait", condition: "Condition", split: "A/B Split", tag: "Tag", crm: "CRM Action", webhook: "HTTP Webhook", end: "End" } as Record<NodeType, string>,
      tkind: { audience: "Joined a list", tag: "Got a tag", form: "Submitted a form", order: "Placed an order", page_visit: "Visited a page URL", deal_stage: "Deal entered stage", api: "Called from the API" },
      ckind: { opened: "Opened the previous email?", clicked: "Clicked the previous email?", has_tag: "Has the tag?", in_audience: "Is on the list?", visited_url: "Visited page URL?", score_gte: "Engagement score ≥ X?" },
      crmKind: { create_deal: "Create Deal in Pipeline", move_deal: "Move Deal to stage", create_task: "Create Sales Task", notify_team: "Notify team via email" },
      list: "List", form: "Form (blank = any form)", store: "Store (blank = any store)", urlMatch: "URL contains (e.g. /pricing)", stage: "Pipeline stage", scoreMin: "Minimum score (0–100)", template: "Template", subject: "Subject (optional)", days: "days", hours: "hours", minutes: "minutes", bizHours: "Weekdays business hours only (Mon–Fri, 9am–6pm)", tag: "Tag", add: "Add", remove: "Remove", newTpl: "Create template", none: "—", draft: "draft", active: "active", paused: "paused", api: "Enroll from the API: POST /funnels/{id}/enroll", tagApi: "Your store applies tags with POST /contacts/tags",
    };

const ICON: Record<NodeType, ReactNode> = {
  trigger: <Zap size={15} />,
  email: <Mail size={15} />,
  message: <MessageSquare size={15} />,
  wait: <Clock size={15} />,
  condition: <GitFork size={15} />,
  split: <Split size={15} />,
  tag: <Tag size={15} />,
  crm: <Briefcase size={15} />,
  webhook: <Globe size={15} />,
  end: <CircleStop size={15} />,
};

const ALL_NODE_TYPES: NodeType[] = ["trigger", "email", "message", "wait", "condition", "split", "tag", "crm", "webhook", "end"];
const STAGES = ["lead", "qualified", "proposal", "negotiation", "won", "lost"];

type Ctx = { templates: Map<string, string>; audiences: Map<string, string>; counts: Record<string, number>; channels: any[]; forms: any[]; stores: any[] };
let ctx: Ctx = { templates: new Map(), audiences: new Map(), counts: {}, channels: [], forms: [], stores: [] };

function summary(type: NodeType, d: any): string {
  switch (type) {
    case "trigger":
      if (d.kind === "audience") return `${L.tkind.audience}: ${ctx.audiences.get(d.audience_id) ?? L.none}`;
      if (d.kind === "tag") return `${L.tkind.tag}: ${d.tag || L.none}`;
      if (d.kind === "form") return `${L.tkind.form}: ${ctx.forms.find((f) => f.id === d.form_id)?.name ?? (pt ? "Qualquer" : "Any")}`;
      if (d.kind === "order") return `${L.tkind.order}: ${ctx.stores.find((s) => s.id === d.store_id)?.name ?? (pt ? "Qualquer" : "Any")}`;
      if (d.kind === "page_visit") return `${L.tkind.page_visit}: ${d.url_contains || L.none}`;
      if (d.kind === "deal_stage") return `${L.tkind.deal_stage}: ${d.stage_id || L.none}`;
      return L.tkind.api;
    case "email": return ctx.templates.get(d.template_id) ?? L.none;
    case "message": return d.template?.name ? `WhatsApp: ${d.template.name}` : (d.body || L.none);
    case "wait": {
      const m = d.minutes ?? 0;
      const dd = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mm = m % 60;
      const u = (n: number, many: string, one: string) => `${n} ${n === 1 ? one : many}`;
      const base = [dd && u(dd, L.days, pt ? "dia" : "day"), h && u(h, L.hours, pt ? "hora" : "hour"), mm && u(mm, L.minutes, pt ? "minuto" : "minute")].filter(Boolean).join(" ") || L.none;
      return d.business_hours_only ? `${base} · 9h–18h` : base;
    }
    case "condition":
      if (d.kind === "has_tag") return `${L.ckind.has_tag} ${d.tag ?? ""}`;
      if (d.kind === "in_audience") return `${L.ckind.in_audience} ${ctx.audiences.get(d.audience_id) ?? ""}`;
      if (d.kind === "visited_url") return `${L.ckind.visited_url} ${d.url_contains ?? ""}`;
      if (d.kind === "score_gte") return `Score ≥ ${d.score ?? 40}`;
      return L.ckind[d.kind as "opened"] ?? L.none;
    case "split": {
      const pa = d.percent_a ?? 50;
      return `A ${pa}% / B ${100 - pa}%`;
    }
    case "tag": return `${d.action === "remove" ? L.remove : L.add}: ${d.tag || L.none}`;
    case "crm": return `${L.crmKind[(d.action as keyof typeof L.crmKind) ?? "create_deal"]}${d.title ? ` · ${d.title}` : d.stage_id ? ` → ${d.stage_id}` : ""}`;
    case "webhook": return d.url ? String(d.url).replace(/^https?:\/\//, "") : L.none;
    case "end": return "";
  }
}

function Card({ id, type, data, selected }: NodeProps & { type: NodeType }) {
  const count = ctx.counts[id];
  const dark = type === "trigger";
  const twoOut = type === "condition" || type === "split";
  const leftLabel = type === "split" ? `A (${(data as any).percent_a ?? 50}%)` : L.yes;
  const rightLabel = type === "split" ? `B (${100 - ((data as any).percent_a ?? 50)}%)` : L.no;
  return (
    <div className={`min-w-[210px] max-w-[240px] rounded-xl border px-3 py-2.5 text-left shadow-sm ${dark ? "border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-zinc-900" : "border-zinc-300 bg-white text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"} ${selected ? "ring-2 ring-zinc-900 ring-offset-2 dark:ring-white dark:ring-offset-zinc-950" : ""}`}>
      {type !== "trigger" && <Handle type="target" position={Position.Top} className="!h-3 !w-3 !border-2 !border-zinc-900 !bg-white dark:!border-white dark:!bg-zinc-900" />}
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide opacity-70">{ICON[type]} {L.types[type]}</div>
      {type !== "end" && <div className="mt-1 truncate text-sm font-medium">{summary(type, data)}</div>}
      {!!count && <div className="mt-1.5 inline-flex rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-semibold text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100">{num(count)} {L.people}</div>}
      {twoOut ? (
        <>
          <Handle id="yes" type="source" position={Position.Bottom} style={{ left: "28%" }} className="!h-3 !w-3 !bg-zinc-900 dark:!bg-white" />
          <Handle id="no" type="source" position={Position.Bottom} style={{ left: "72%" }} className="!h-3 !w-3 !border-2 !border-zinc-900 !bg-white dark:!border-white" />
          <div className="mt-2 flex justify-between px-3 text-[11px] font-semibold"><span>{leftLabel}</span><span>{rightLabel}</span></div>
        </>
      ) : type !== "end" ? (
        <Handle id="next" type="source" position={Position.Bottom} className="!h-3 !w-3 !bg-zinc-900 dark:!bg-white" />
      ) : null}
    </div>
  );
}

const nodeTypes = Object.fromEntries(ALL_NODE_TYPES.map((t) => [t, (p: NodeProps) => <Card {...p} type={t} />]));

const toRF = (g: FunnelGraph): { nodes: Node[]; edges: Edge[] } => ({
  nodes: g.nodes.map((n) => ({ id: n.id, type: n.type, position: { x: n.x, y: n.y }, data: n.data as Record<string, unknown>, deletable: n.type !== "trigger" })),
  edges: g.edges.map((e) => edgeFor(e.id, e.from, e.handle, e.to)),
});
function edgeFor(id: string, source: string, handle: string, target: string): Edge {
  return {
    id, source, sourceHandle: handle, target, type: "smoothstep",
    label: handle === "yes" ? L.yes : handle === "no" ? L.no : undefined,
    labelStyle: { fontWeight: 600, fontSize: 11 }, labelBgPadding: [6, 3], labelBgBorderRadius: 6,
    style: { stroke: "#71717a", strokeWidth: 1.6, strokeDasharray: handle === "no" ? "6 4" : undefined },
    markerEnd: { type: MarkerType.ArrowClosed, color: "#71717a" },
  };
}
const fromRF = (nodes: Node[], edges: Edge[], opts?: { allow_reentry?: boolean; exit_tag?: string }): FunnelGraph => ({
  version: 1,
  nodes: nodes.map((n) => ({ id: n.id, type: n.type as NodeType, x: Math.round(n.position.x), y: Math.round(n.position.y), data: n.data } as FunnelNode)),
  edges: edges.map((e) => ({ id: e.id, from: e.source, handle: (e.sourceHandle ?? "next") as "next", to: e.target })),
  ...(opts?.allow_reentry ? { allow_reentry: true } : {}),
  ...(opts?.exit_tag ? { exit_tag: opts.exit_tag } : {}),
});

function defaults(type: NodeType, templates: any[]): Record<string, unknown> {
  switch (type) {
    case "email": return { template_id: templates[0]?.id ?? "" };
    case "message": return { channel_id: "", body: "Hi {{first_name}}, " };
    case "wait": return { minutes: 1440, business_hours_only: false };
    case "condition": return { kind: "opened" };
    case "split": return { percent_a: 50 };
    case "tag": return { action: "add", tag: "engaged" };
    case "crm": return { action: "create_deal", title: "Hot lead: {{first_name}} ({{email}})", stage_id: "qualified", value_cents: 0 };
    case "webhook": return { url: "https://" };
    case "trigger": return { kind: "audience" };
    default: return {};
  }
}

const sel = "h-9 w-full rounded-lg border border-zinc-200 bg-white px-2 text-sm dark:border-zinc-800 dark:bg-zinc-900";
function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block space-y-1"><span className="text-xs font-medium text-zinc-500">{label}</span>{children}</label>;
}

function Inspector({ node, onChange, templates, audiences }: { node: Node; onChange: (d: Record<string, unknown>) => void; templates: any[]; audiences: any[] }) {
  const d = node.data as any;
  const set = (p: Record<string, unknown>) => onChange({ ...d, ...p });
  const listSel = (v: string, k = "audience_id") => (
    <select className={sel} value={v ?? ""} onChange={(e) => set({ [k]: e.target.value })}><option value="">—</option>{audiences.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select>
  );
  switch (node.type as NodeType) {
    case "trigger":
      return (<>
        <Field label={L.types.trigger}><select className={sel} value={d.kind} onChange={(e) => set({ kind: e.target.value })}>{Object.entries(L.tkind).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        {d.kind === "audience" && <Field label={L.list}>{listSel(d.audience_id)}</Field>}
        {d.kind === "tag" && <><Field label={L.tag}><Input value={d.tag ?? ""} onChange={(e) => set({ tag: e.target.value.toLowerCase() })} placeholder="purchased" /></Field><p className="text-xs text-zinc-500">{L.tagApi}</p></>}
        {d.kind === "form" && (
          <Field label={L.form}>
            <select className={sel} value={d.form_id ?? ""} onChange={(e) => set({ form_id: e.target.value || undefined })}>
              <option value="">{pt ? "Qualquer formulário ativo" : "Any active form"}</option>
              {ctx.forms.map((f: any) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          </Field>
        )}
        {d.kind === "order" && (
          <Field label={L.store}>
            <select className={sel} value={d.store_id ?? ""} onChange={(e) => set({ store_id: e.target.value || undefined })}>
              <option value="">{pt ? "Qualquer loja conectada" : "Any connected store"}</option>
              {ctx.stores.map((s: any) => <option key={s.id} value={s.id}>{s.name} ({s.platform})</option>)}
            </select>
          </Field>
        )}
        {d.kind === "page_visit" && <Field label={L.urlMatch}><Input value={d.url_contains ?? ""} onChange={(e) => set({ url_contains: e.target.value })} placeholder="/pricing" /></Field>}
        {d.kind === "deal_stage" && (
          <Field label={L.stage}>
            <select className={sel} value={d.stage_id ?? "proposal"} onChange={(e) => set({ stage_id: e.target.value })}>
              {STAGES.map((st) => <option key={st} value={st}>{st}</option>)}
            </select>
          </Field>
        )}
        {d.kind === "api" && <p className="text-xs text-zinc-500">{L.api}</p>}
      </>);
    case "email":
      return (<>
        <Field label={L.template}><select className={sel} value={d.template_id ?? ""} onChange={(e) => set({ template_id: e.target.value })}><option value="">—</option>{templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></Field>
        <Field label={L.subject}><Input value={d.subject ?? ""} onChange={(e) => set({ subject: e.target.value || undefined })} /></Field>
        <div className="flex gap-3 text-xs">
          {d.template_id && <a className="underline" href={`/templates/${d.template_id}`} onClick={(e) => (e.preventDefault(), navigate(`/templates/${d.template_id}`))}>✎ {L.template}</a>}
          <a className="underline" href="/templates" onClick={(e) => (e.preventDefault(), navigate("/templates"))}>+ {L.newTpl}</a>
        </div>
      </>);
    case "wait": {
      const m = d.minutes ?? 0;
      const dd = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mm = m % 60;
      const upd = (a: number, b: number, c: number) => set({ minutes: Math.max(1, a * 1440 + b * 60 + c) });
      return (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            <Field label={L.days}><Input type="number" min={0} value={dd} onChange={(e) => upd(+e.target.value, h, mm)} /></Field>
            <Field label={L.hours}><Input type="number" min={0} max={23} value={h} onChange={(e) => upd(dd, +e.target.value, mm)} /></Field>
            <Field label={L.minutes}><Input type="number" min={0} max={59} value={mm} onChange={(e) => upd(dd, h, +e.target.value)} /></Field>
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-xs">
            <input type="checkbox" checked={!!d.business_hours_only} onChange={(e) => set({ business_hours_only: e.target.checked })} className="accent-zinc-900 dark:accent-white" />
            <span>{L.bizHours}</span>
          </label>
        </div>
      );
    }
    case "condition":
      return (<>
        <Field label={L.types.condition}><select className={sel} value={d.kind} onChange={(e) => set({ kind: e.target.value })}>{Object.entries(L.ckind).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        {d.kind === "has_tag" && <Field label={L.tag}><Input value={d.tag ?? ""} onChange={(e) => set({ tag: e.target.value.toLowerCase() })} placeholder="purchased" /></Field>}
        {d.kind === "in_audience" && <Field label={L.list}>{listSel(d.audience_id)}</Field>}
        {d.kind === "visited_url" && <Field label={L.urlMatch}><Input value={d.url_contains ?? ""} onChange={(e) => set({ url_contains: e.target.value })} placeholder="/pricing" /></Field>}
        {d.kind === "score_gte" && <Field label={L.scoreMin}><Input type="number" min={0} max={100} value={d.score ?? 40} onChange={(e) => set({ score: Number(e.target.value) })} /></Field>}
      </>);
    case "split":
      return (
        <div className="space-y-2">
          <Field label={pt ? `Caminho A (${d.percent_a ?? 50}%) vs. Caminho B (${100 - (d.percent_a ?? 50)}%)` : `Path A (${d.percent_a ?? 50}%) vs. Path B (${100 - (d.percent_a ?? 50)}%)`}>
            <input type="range" min={10} max={90} step={10} value={d.percent_a ?? 50} onChange={(e) => set({ percent_a: Number(e.target.value) })} className="w-full accent-zinc-900 dark:accent-white" />
          </Field>
          <p className="text-xs text-zinc-500">{pt ? "Divide os contatos automaticamente para testar duas sequências diferentes." : "Splits contacts deterministically to test two different automation sequences."}</p>
        </div>
      );
    case "message": {
      const chs: any[] = ctx.channels;
      const ch = chs.find((c) => c.id === d.channel_id);
      return (<>
        <Field label={pt ? "Canal" : "Channel"}><select className={sel} value={d.channel_id ?? ""} onChange={(e) => set({ channel_id: e.target.value })}><option value="">—</option>{chs.map((c) => <option key={c.id} value={c.id}>{c.name} · {c.kind === "sms_twilio" ? "SMS" : "WhatsApp"}</option>)}</select></Field>
        {ch?.kind === "whatsapp_meta" ? (<>
          <Field label={pt ? "Modelo aprovado (nome)" : "Approved template (name)"}><Input value={d.template?.name ?? ""} onChange={(e) => set({ template: { name: e.target.value.trim(), language: d.template?.language ?? "en_US", variables: d.template?.variables ?? [] }, body: undefined })} placeholder="order_update" /></Field>
          <Field label={pt ? "Idioma" : "Language"}><Input value={d.template?.language ?? "en_US"} onChange={(e) => set({ template: { ...(d.template ?? { name: "", variables: [] }), language: e.target.value } })} /></Field>
          <Field label={pt ? "Variáveis (uma por linha)" : "Variables (one per line)"}><textarea rows={3} className="w-full rounded-lg border border-zinc-200 bg-white p-2 text-sm dark:border-zinc-800 dark:bg-zinc-950" value={(d.template?.variables ?? []).join("\n")} onChange={(e) => set({ template: { ...(d.template ?? { name: "", language: "en_US" }), variables: e.target.value.split("\n").filter(Boolean) } })} placeholder="{{first_name}}" /></Field>
        </>) : (
          <Field label={pt ? "Mensagem" : "Message"}><textarea rows={4} maxLength={1600} className="w-full rounded-lg border border-zinc-200 bg-white p-2 text-sm dark:border-zinc-800 dark:bg-zinc-950" value={d.body ?? ""} onChange={(e) => set({ body: e.target.value })} /></Field>
        )}
        <p className="text-xs text-zinc-500">{pt ? "Só envia para quem tem telefone e aceitou receber; os demais seguem o funil normalmente." : "Only sent to people with a phone number and an opt-in; everyone else simply continues."}</p>
      </>);
    }
    case "tag":
      return (<>
        <Field label={L.types.tag}><select className={sel} value={d.action} onChange={(e) => set({ action: e.target.value })}><option value="add">{L.add}</option><option value="remove">{L.remove}</option></select></Field>
        <Field label={L.tag}><Input value={d.tag ?? ""} onChange={(e) => set({ tag: e.target.value.toLowerCase() })} /></Field>
      </>);
    case "crm":
      return (<>
        <Field label={L.types.crm}><select className={sel} value={d.action ?? "create_deal"} onChange={(e) => set({ action: e.target.value })}>{Object.entries(L.crmKind).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        {(d.action === "create_deal" || d.action === "create_task" || d.action === "notify_team") && (
          <Field label={pt ? "Título / Assunto" : "Title / Subject"}><Input value={d.title ?? ""} onChange={(e) => set({ title: e.target.value })} placeholder="Follow up: {{first_name}}" /></Field>
        )}
        {(d.action === "create_deal" || d.action === "move_deal") && (
          <Field label={L.stage}><select className={sel} value={d.stage_id ?? "qualified"} onChange={(e) => set({ stage_id: e.target.value })}>{STAGES.map((st) => <option key={st} value={st}>{st}</option>)}</select></Field>
        )}
        {d.action === "create_deal" && (
          <Field label={pt ? "Valor estimado (centavos)" : "Estimated value (cents)"}><Input type="number" min={0} value={d.value_cents ?? 0} onChange={(e) => set({ value_cents: Number(e.target.value) })} /></Field>
        )}
        {d.action === "create_task" && (
          <Field label={pt ? "Prazo em dias" : "Due in days"}><Input type="number" min={0} max={365} value={d.due_days ?? 1} onChange={(e) => set({ due_days: Number(e.target.value) })} /></Field>
        )}
        {d.action === "notify_team" && (
          <Field label={pt ? "E-mail do vendedor / equipe" : "Team member email"}><Input type="email" value={d.notify_email ?? ""} onChange={(e) => set({ notify_email: e.target.value })} placeholder="sales@yourcompany.com" /></Field>
        )}
      </>);
    case "webhook":
      return (<>
        <Field label="POST URL (HTTPS)"><Input type="url" value={d.url ?? ""} onChange={(e) => set({ url: e.target.value })} placeholder="https://hooks.yourapp.com/novamail" /></Field>
        <p className="text-xs text-zinc-500">{pt ? "Envia JSON com email, nome, etiquetas e campos customizados do contato." : "Sends a JSON POST with the contact's email, name, tags and custom CRM fields."}</p>
      </>);
    default:
      return null;
  }
}

function Canvas({ id }: { id: string }) {
  const qc = useQueryClient();
  const rf = useReactFlow();
  const q = useQuery({ queryKey: ["funnel", id], queryFn: () => api(`/funnels/${id}`), refetchInterval: 30_000, refetchOnWindowFocus: false });
  const tpls = useQuery({ queryKey: ["templates"], queryFn: () => api("/templates") });
  const auds = useQuery({ queryKey: ["audiences"], queryFn: () => api("/audiences") });
  const chans = useQuery({ queryKey: ["channels"], queryFn: () => api("/channels") });
  const frms = useQuery({ queryKey: ["forms"], queryFn: () => api("/forms") });
  const strs = useQuery({ queryKey: ["stores"], queryFn: () => api("/stores") });
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [meta, setMeta] = useState({ name: "", from: "", allow_reentry: false, exit_tag: "" });
  const [loaded, setLoaded] = useState(false);
  const [savedJson, setSavedJson] = useState("");
  const templates: any[] = tpls.data?.data ?? [];
  const audiences: any[] = auds.data?.data ?? [];
  ctx = {
    templates: new Map(templates.map((t) => [t.id, t.name])),
    audiences: new Map(audiences.map((a) => [a.id, a.name])),
    counts: q.data?.node_counts ?? {},
    channels: chans.data?.data ?? [],
    forms: frms.data?.data ?? [],
    stores: strs.data?.data ?? [],
  };

  useEffect(() => {
    if (!q.data || loaded) return;
    const g = toRF(q.data.graph);
    setNodes(g.nodes);
    setEdges(g.edges);
    setMeta({ name: q.data.name, from: q.data.from, allow_reentry: !!q.data.graph.allow_reentry, exit_tag: q.data.graph.exit_tag ?? "" });
    setSavedJson(JSON.stringify({ g: q.data.graph.nodes.map((n: any) => n.id).length }));
    setLoaded(true);
    setTimeout(() => rf.fitView({ padding: 0.25, maxZoom: 1 }), 50);
  }, [q.data, loaded, rf, setNodes, setEdges]);

  const graph = useMemo(() => fromRF(nodes, edges, { allow_reentry: meta.allow_reentry, exit_tag: meta.exit_tag.trim().toLowerCase() || undefined }), [nodes, edges, meta.allow_reentry, meta.exit_tag]);
  const snapshot = useMemo(() => JSON.stringify({ graph, meta }), [graph, meta]);
  useEffect(() => {
    if (loaded && savedJson.startsWith("{\"g\"")) setSavedJson(snapshot);
  }, [loaded, savedJson, snapshot]);
  const dirty = loaded && snapshot !== savedJson;
  const issues = useMemo(() => validateGraph(graph, { templateIds: new Set(templates.map((t) => t.id)), audienceIds: new Set(audiences.map((a) => a.id)) }), [graph, templates, audiences]);
  const selected = nodes.find((n) => n.selected) ?? null;

  const save = useMutation({
    mutationFn: () => api(`/funnels/${id}`, { method: "PATCH", body: { name: meta.name, from: meta.from, graph } }),
    onSuccess: () => (setSavedJson(snapshot), qc.invalidateQueries({ queryKey: ["funnels"] })),
  });
  const act = useMutation({
    mutationFn: async (a: "activate" | "pause") => (dirty && (await save.mutateAsync()), api(`/funnels/${id}/${a}`, { method: "POST" })),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["funnel", id] }),
  });
  useEffect(() => {
    const on = (e: KeyboardEvent) => (e.metaKey || e.ctrlKey) && e.key === "s" && (e.preventDefault(), save.mutate());
    addEventListener("keydown", on);
    return () => removeEventListener("keydown", on);
  }, [save]);

  const onConnect = useCallback(
    (c: Connection) => {
      if (!c.source || !c.target || c.source === c.target) return;
      const handle = c.sourceHandle ?? "next";
      setEdges((es) => addEdge(edgeFor(`e_${c.source}_${handle}_${c.target}`, c.source, handle, c.target), es.filter((e) => !(e.source === c.source && (e.sourceHandle ?? "next") === handle))));
    },
    [setEdges],
  );

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const type = e.dataTransfer.getData("application/nm-node") as NodeType;
    if (!type) return;
    if (type === "trigger" && nodes.some((n) => n.type === "trigger")) return;
    const position = rf.screenToFlowPosition({ x: e.clientX, y: e.clientY });
    const nid = `${type}_${Math.random().toString(36).slice(2, 7)}`;
    setNodes((ns) => [...ns.map((n) => ({ ...n, selected: false })), { id: nid, type, position, data: defaults(type, templates), selected: true }]);
  };

  const status = q.data?.status ?? "draft";
  return (
    <div className="flex h-screen flex-col">
      <header className="flex flex-wrap items-center gap-2 border-b border-zinc-200 bg-white px-4 py-2.5 dark:border-zinc-800 dark:bg-zinc-900">
        <button onClick={() => navigate("/funnels")} className="flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-900 dark:hover:text-white"><ArrowLeft size={15} /> {L.back}</button>
        <Input value={meta.name} onChange={(e) => setMeta({ ...meta, name: e.target.value })} placeholder={L.name} className="!w-56" />
        <Input value={meta.from} onChange={(e) => setMeta({ ...meta, from: e.target.value })} placeholder={L.from} className="!w-64" />
        <span className="rounded-md bg-zinc-100 px-2 py-1 text-xs font-medium dark:bg-zinc-800">{L[status as "draft"] ?? status}</span>
        <div className="flex-1" />
        <Button variant="ghost" onClick={() => save.mutate()} disabled={save.isPending}>{dirty ? L.save : L.saved}</Button>
        {status === "active" ? (
          <Button variant="ghost" onClick={() => act.mutate("pause")}><Pause size={14} /> {L.pause}</Button>
        ) : (
          <Button onClick={() => act.mutate("activate")} disabled={issues.length > 0 || act.isPending}><Play size={14} /> {L.activate}</Button>
        )}
      </header>
      <div className="flex flex-1 overflow-hidden">
        <aside className="w-48 shrink-0 space-y-2 overflow-y-auto border-r border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900">
          <p className="mb-2 text-[11px] text-zinc-500">{L.palette}</p>
          {ALL_NODE_TYPES.map((t) => (
            <div key={t} draggable onDragStart={(e) => e.dataTransfer.setData("application/nm-node", t)} className="flex cursor-grab items-center gap-2 rounded-lg border border-zinc-200 px-2.5 py-2 text-sm active:cursor-grabbing dark:border-zinc-800">
              {ICON[t]} {L.types[t]}
            </div>
          ))}
        </aside>
        <div className="relative flex-1" onDragOver={(e) => (e.preventDefault(), (e.dataTransfer.dropEffect = "move"))} onDrop={onDrop}>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            isValidConnection={(c) => c.source !== c.target && nodes.find((n) => n.id === c.target)?.type !== "trigger"}
            deleteKeyCode={["Backspace", "Delete"]}
            snapToGrid
            snapGrid={[20, 20]}
            proOptions={{ hideAttribution: true }}
          >
            <Background variant={BackgroundVariant.Dots} gap={20} size={1.2} />
            <MiniMap pannable zoomable nodeColor={(n) => (n.type === "trigger" ? "#18181b" : "#d4d4d8")} />
            <Controls showInteractive={false} />
          </ReactFlow>
          <div className="pointer-events-none absolute bottom-4 left-1/2 max-w-xl -translate-x-1/2 rounded-xl border border-zinc-200 bg-white/95 px-4 py-2.5 text-xs shadow-sm dark:border-zinc-800 dark:bg-zinc-900/95">
            {issues.length ? (<><b>{L.fix}</b> {issues.slice(0, 3).map((i) => i.message).join(" · ")}{issues.length > 3 ? ` (+${issues.length - 3})` : ""}</>) : <b>✓ {L.ok}</b>}
          </div>
        </div>
        <aside className="hidden w-72 shrink-0 space-y-3 overflow-y-auto border-l border-zinc-200 bg-white p-4 md:block dark:border-zinc-800 dark:bg-zinc-900">
          {selected ? (
            <>
              <h3 className="flex items-center gap-2 text-sm font-semibold">{ICON[selected.type as NodeType]} {L.types[selected.type as NodeType]}</h3>
              <Inspector node={selected} templates={templates} audiences={audiences} onChange={(d) => setNodes((ns) => ns.map((n) => (n.id === selected.id ? { ...n, data: d } : n)))} />
            </>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-zinc-500">{L.select}</p>
              <div className="space-y-3 rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
                <div className="text-xs font-semibold uppercase tracking-wide text-zinc-500">{pt ? "Regras inteligentes do funil" : "Smart funnel rules"}</div>
                <label className="flex cursor-pointer items-start gap-2 text-xs">
                  <input type="checkbox" checked={meta.allow_reentry} onChange={(e) => setMeta({ ...meta, allow_reentry: e.target.checked })} className="mt-0.5 accent-zinc-900 dark:accent-white" />
                  <span><b>{pt ? "Permitir reentrada" : "Allow re-entry"}</b><br /><span className="text-zinc-500">{pt ? "Ideal p/ carrinho abandonado e pós-compra (a pessoa entra de novo no futuro)." : "Ideal for abandoned cart & post-purchase (contacts can enter again later)."}</span></span>
                </label>
                <Field label={pt ? "Meta de saída automática (etiqueta)" : "Goal exit tag (stop funnel on tag)"}>
                  <Input value={meta.exit_tag} onChange={(e) => setMeta({ ...meta, exit_tag: e.target.value.toLowerCase() })} placeholder="purchased" />
                </Field>
                <p className="text-[11px] text-zinc-500">{pt ? "Ex.: se receber 'purchased', sai do funil na hora e não recebe cobrança/cupom." : "E.g. when tagged 'purchased', they immediately exit so buyers never get extra reminders."}</p>
              </div>
            </div>
          )}
          <ErrorText error={save.error ?? act.error} />
        </aside>
      </div>
    </div>
  );
}

export function FunnelCanvas({ id }: { id: string }) {
  return (
    <ReactFlowProvider>
      <Canvas id={id} />
    </ReactFlowProvider>
  );
}
