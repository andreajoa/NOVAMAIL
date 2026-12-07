// Phase 6b: community of a newsletter website. Settings (who comments, moderation, blocked words, rules),
// the moderation queue (approve, hide, delete, reply as the author) and banned readers.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Ban, Check, EyeOff, MessageCircle, Reply, Settings2, Trash2 } from "lucide-react";
import { useState } from "react";
import { api } from "../api";
import { date, lang } from "../i18n";
import { Button, Card, Empty, ErrorText, Input, PageTitle } from "../ui";

const pt = lang === "pt";
const sel = "h-9 w-full rounded-lg border border-zinc-200 bg-white px-2 text-sm dark:border-zinc-800 dark:bg-zinc-900";
const area = "w-full rounded-lg border border-zinc-200 bg-white p-3 text-sm leading-relaxed dark:border-zinc-800 dark:bg-zinc-950";

const L = pt
  ? {
      title: "Comunidade",
      lead: "Seus leitores conversam nos posts e episódios do site. Eles entram com o e-mail da assinatura (sem senha). Você decide quem comenta, aprova o que precisa e responde como autor.",
      settings: "Configurações", on: "Comentários ligados", who: "Quem pode comentar", subscribers: "Todos os assinantes", paid: "Só assinantes pagos", moderation: "Moderação", auto: "Publicar direto", first: "Aprovar o 1º comentário de cada pessoa", all: "Aprovar todos", notify: "Me avisar por e-mail a cada comentário", words: "Palavras que seguram o comentário para revisão (separe por vírgula)", rules: "Regras da comunidade (aparecem no site)", save: "Salvar", page: "Página da comunidade",
      tabs: { pending: "Para aprovar", reported: "Denunciados", published: "Publicados", hidden: "Ocultos" } as Record<string, string>,
      none: "Nada aqui.", approve: "Aprovar", hide: "Ocultar", del: "Apagar", delQ: "Apagar este comentário e as respostas dele?", reply: "Responder como autor", send: "Responder", ban: "Banir", banQ: (e: string) => `Banir ${e}? Tudo o que a pessoa escreveu some do site.`, on_: "em", replyTo: "Resposta a", likes: "curtidas", reports: "denúncias", search: "Buscar",
      why: { first: "1º comentário", moderation: "moderação", words: "palavra bloqueada", links: "muitos links", reports: "denunciado", banned: "banido" } as Record<string, string>,
      banned: "Banidos", unban: "Desbanir", noBanned: "Ninguém banido.",
    }
  : {
      title: "Community",
      lead: "Your readers talk on the website's posts and episodes. They sign in with their subscription e-mail (no password). You decide who comments, approve what needs it and reply as the author.",
      settings: "Settings", on: "Comments on", who: "Who can comment", subscribers: "All subscribers", paid: "Paid subscribers only", moderation: "Moderation", auto: "Publish right away", first: "Approve each person's first comment", all: "Approve every comment", notify: "E-mail me about each comment", words: "Words that hold a comment for review (comma-separated)", rules: "Community rules (shown on the website)", save: "Save", page: "Community page",
      tabs: { pending: "To approve", reported: "Reported", published: "Published", hidden: "Hidden" } as Record<string, string>,
      none: "Nothing here.", approve: "Approve", hide: "Hide", del: "Delete", delQ: "Delete this comment and its replies?", reply: "Reply as the author", send: "Reply", ban: "Ban", banQ: (e: string) => `Ban ${e}? Everything they wrote disappears from the website.`, on_: "on", replyTo: "Reply to", likes: "likes", reports: "reports", search: "Search",
      why: { first: "first comment", moderation: "moderation", words: "blocked word", links: "too many links", reports: "reported", banned: "banned" } as Record<string, string>,
      banned: "Banned", unban: "Unban", noBanned: "Nobody banned.",
    };

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <label className="block">
    <span className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-300">{label}</span>
    {children}
  </label>
);

export function Community() {
  const pubs = useQuery({ queryKey: ["publications"], queryFn: () => api("/publications") });
  const list: any[] = pubs.data?.data ?? [];
  const [pubId, setPubId] = useState("");
  const site = list.find((p) => p.id === pubId) ?? list[0];
  return (
    <>
      <PageTitle>{L.title}</PageTitle>
      <p className="-mt-3 mb-6 max-w-3xl text-sm text-zinc-500">{L.lead}</p>
      <ErrorText error={pubs.error} />
      {site && (
        <div className="space-y-5">
          {list.length > 1 && <div className="w-64"><select className={sel} value={site.id} onChange={(e) => setPubId(e.target.value)}>{list.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div>}
          <Queue key={`q${site.id}`} pubId={site.id} />
          <Settings key={`s${site.id}`} pubId={site.id} />
          <Banned key={`b${site.id}`} pubId={site.id} />
        </div>
      )}
    </>
  );
}

function Settings({ pubId }: { pubId: string }) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["community", pubId], queryFn: () => api(`/publications/${pubId}/community`) });
  const [f, setF] = useState<any>(null);
  const d = q.data;
  const cur = f ?? (d ? { enabled: d.enabled, who: d.who, moderation: d.moderation, notify_owner: d.notify_owner, words: d.blocked_words.join(", "), guidelines: d.guidelines ?? "" } : null);
  const set = (p: any) => setF({ ...cur, ...p });
  const save = useMutation({
    mutationFn: () => api(`/publications/${pubId}/community`, { method: "PUT", body: { enabled: cur.enabled, who: cur.who, moderation: cur.moderation, notify_owner: cur.notify_owner, blocked_words: cur.words.split(",").map((w: string) => w.trim()).filter(Boolean), guidelines: cur.guidelines || null } }),
    onSuccess: () => (setF(null), qc.invalidateQueries({ queryKey: ["community", pubId] })),
  });
  if (!cur) return <ErrorText error={q.error} />;
  return (
    <Card title={<span className="flex items-center gap-2"><Settings2 size={15} /> {L.settings}</span>} action={d.enabled && <a href={d.page_url} target="_blank" rel="noreferrer" className="text-xs underline">{L.page} ↗</a>}>
      <form className="space-y-3" onSubmit={(e) => (e.preventDefault(), save.mutate())}>
        <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={cur.enabled} onChange={(e) => set({ enabled: e.target.checked })} /> {L.on}</label>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={L.who}><select className={sel} value={cur.who} onChange={(e) => set({ who: e.target.value })}><option value="subscribers">{L.subscribers}</option><option value="paid">{L.paid}</option></select></Field>
          <Field label={L.moderation}><select className={sel} value={cur.moderation} onChange={(e) => set({ moderation: e.target.value })}><option value="auto">{L.auto}</option><option value="first">{L.first}</option><option value="all">{L.all}</option></select></Field>
        </div>
        <Field label={L.words}><Input value={cur.words} onChange={(e) => set({ words: e.target.value })} /></Field>
        <Field label={L.rules}><textarea className={area} rows={3} maxLength={3000} value={cur.guidelines} onChange={(e) => set({ guidelines: e.target.value })} /></Field>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={cur.notify_owner} onChange={(e) => set({ notify_owner: e.target.checked })} /> {L.notify}</label>
        <Button disabled={save.isPending}>{save.isPending ? "…" : L.save}</Button>
        <ErrorText error={save.error} />
      </form>
    </Card>
  );
}

function Queue({ pubId }: { pubId: string }) {
  const qc = useQueryClient();
  const [tab, setTab] = useState("pending");
  const [term, setTerm] = useState("");
  const [replying, setReplying] = useState<string | null>(null);
  const [text, setText] = useState("");
  const q = useQuery({ queryKey: ["comments", pubId, tab, term], queryFn: () => api(`/publications/${pubId}/comments?status=${tab}&q=${encodeURIComponent(term)}`), refetchInterval: 60_000 });
  const done = () => (qc.invalidateQueries({ queryKey: ["comments", pubId] }), qc.invalidateQueries({ queryKey: ["community-members", pubId] }));
  const act = useMutation({ mutationFn: ({ id, a }: { id: string; a: "approve" | "hide" }) => api(`/publications/${pubId}/comments/${id}/${a}`, { method: "POST" }), onSuccess: done });
  const del = useMutation({ mutationFn: (id: string) => api(`/publications/${pubId}/comments/${id}`, { method: "DELETE" }), onSuccess: done });
  const ban = useMutation({ mutationFn: (email: string) => api(`/publications/${pubId}/community/members/ban`, { body: { email, banned: true } }), onSuccess: done });
  const reply = useMutation({
    mutationFn: (c: any) => api(`/publications/${pubId}/comments`, { body: { target_type: c.target.type, target_id: c.target.id, parent_id: c.id, body: text } }),
    onSuccess: () => (setReplying(null), setText(""), done()),
  });
  const rows: any[] = q.data?.data ?? [];
  const counts = q.data?.counts ?? {};
  const busy = act.isPending || del.isPending || ban.isPending;
  return (
    <Card title={<span className="flex items-center gap-2"><MessageCircle size={15} /> {L.title}</span>}>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="flex gap-1 rounded-xl bg-zinc-100 p-1 dark:bg-zinc-800">
          {Object.entries(L.tabs).map(([k, label]) => (
            <button key={k} onClick={() => setTab(k)} className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${tab === k ? "bg-white shadow-sm dark:bg-zinc-950" : "text-zinc-500"}`}>
              {label}{k === "pending" && counts.pending ? ` (${counts.pending})` : k === "reported" && counts.reported ? ` (${counts.reported})` : ""}
            </button>
          ))}
        </div>
        <div className="w-56"><Input value={term} onChange={(e) => setTerm(e.target.value)} placeholder={L.search} /></div>
      </div>
      {rows.length ? (
        <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {rows.map((c) => (
            <div key={c.id} className="py-3 text-sm">
              <div className="flex flex-wrap items-baseline gap-2">
                <b>{c.name}</b>
                {c.is_author && <span className="rounded-full border border-emerald-500 px-2 text-[11px] text-emerald-600">{pt ? "Autor" : "Author"}</span>}
                {c.email && <span className="text-xs text-zinc-500">{c.email}</span>}
                <span className="text-xs text-zinc-500">{L.on_} {c.target.url ? <a href={c.target.url} target="_blank" rel="noreferrer" className="underline">{c.target.title}</a> : c.target.title} · {date(c.created_at)}</span>
                {c.held_reason && c.status !== "published" && <span className="rounded-full bg-amber-100 px-2 text-[11px] text-amber-800 dark:bg-amber-950 dark:text-amber-300">{L.why[c.held_reason] ?? c.held_reason}</span>}
                {(c.likes > 0 || c.reports > 0) && <span className="text-xs text-zinc-500">{c.likes ? `♥ ${c.likes} ${L.likes}` : ""}{c.likes && c.reports ? " · " : ""}{c.reports ? `⚑ ${c.reports} ${L.reports}` : ""}</span>}
              </div>
              {c.parent && <p className="mt-1 text-xs text-zinc-500">{L.replyTo} {c.parent.name}: “{c.parent.body}”</p>}
              <p className="mt-1 whitespace-pre-wrap">{c.body}</p>
              <div className="mt-2 flex flex-wrap gap-1">
                {c.status !== "published" && <Button className="h-8 text-xs" disabled={busy} onClick={() => act.mutate({ id: c.id, a: "approve" })}><Check size={13} /> {L.approve}</Button>}
                {c.status === "published" && <Button variant="ghost" className="h-8 text-xs" disabled={busy} onClick={() => act.mutate({ id: c.id, a: "hide" })}><EyeOff size={13} /> {L.hide}</Button>}
                {!c.is_author && <Button variant="ghost" className="h-8 text-xs" onClick={() => setReplying(replying === c.id ? null : c.id)}><Reply size={13} /> {L.reply}</Button>}
                {c.email && <Button variant="ghost" className="h-8 text-xs" disabled={busy} onClick={() => confirm(L.banQ(c.email)) && ban.mutate(c.email)}><Ban size={13} /> {L.ban}</Button>}
                <Button variant="ghost" className="h-8 text-xs" disabled={busy} onClick={() => confirm(L.delQ) && del.mutate(c.id)}><Trash2 size={13} /> {L.del}</Button>
              </div>
              {replying === c.id && (
                <form className="mt-2 flex flex-col gap-2" onSubmit={(e) => (e.preventDefault(), reply.mutate(c))}>
                  <textarea className={area} rows={2} required maxLength={5000} value={text} onChange={(e) => setText(e.target.value)} />
                  <div><Button disabled={reply.isPending}>{L.send}</Button></div>
                </form>
              )}
            </div>
          ))}
        </div>
      ) : <Empty>{L.none}</Empty>}
      <ErrorText error={q.error ?? act.error ?? del.error ?? ban.error ?? reply.error} />
    </Card>
  );
}

function Banned({ pubId }: { pubId: string }) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["community-members", pubId], queryFn: () => api(`/publications/${pubId}/community/members?banned=1`) });
  const unban = useMutation({ mutationFn: (email: string) => api(`/publications/${pubId}/community/members/ban`, { body: { email, banned: false } }), onSuccess: () => (qc.invalidateQueries({ queryKey: ["community-members", pubId] }), qc.invalidateQueries({ queryKey: ["comments", pubId] })) });
  const rows: any[] = q.data?.data ?? [];
  return (
    <Card title={<span className="flex items-center gap-2"><Ban size={15} /> {L.banned}</span>}>
      {rows.length ? rows.map((m) => (
        <div key={m.email} className="flex items-center justify-between gap-2 py-2 text-sm">
          <span>{m.name ? `${m.name} · ` : ""}{m.email}</span>
          <Button variant="ghost" className="h-8 text-xs" disabled={unban.isPending} onClick={() => unban.mutate(m.email)}>{L.unban}</Button>
        </div>
      )) : <Empty>{L.noBanned}</Empty>}
      <ErrorText error={q.error ?? unban.error} />
    </Card>
  );
}
