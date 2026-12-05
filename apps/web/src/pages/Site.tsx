import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Check, ExternalLink, FileText, Globe, ImagePlus, Link2, Newspaper, Palette, Plus, Trash2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "../api";
import { date, lang, num } from "../i18n";
import { upload } from "../media";
import { Badge, Button, Card, CopyButton, Empty, ErrorText, Input, PageTitle } from "../ui";

const pt = lang === "pt";
const L = pt
  ? {
      title: "Site da newsletter",
      lead: "Cada edição que você manda por e-mail também vira uma página na internet, com o seu nome e endereço. Quem chega pelo Google, Instagram ou WhatsApp lê as edições antigas e se inscreve ali mesmo.",
      new: "Criar site", name: "Nome da newsletter", tagline: "Frase curta (o que a pessoa recebe)", taglinePh: "Ex.: Uma dica de vendas toda sexta-feira", create: "Criar", open: "Abrir site", back: "Sites",
      posts: "Edições", pages: "Páginas", look: "Aparência e links", domain: "Domínio próprio",
      newPost: "Nova edição", newPage: "Nova página", fromCampaign: "Trazer de uma campanha enviada", edit: "Editar", del: "Excluir", delQ: "Excluir de vez?",
      published: "No ar", draft: "Rascunho", scheduled: "Agendada", views: "visitas",
      postTitle: "Título", subtitle: "Subtítulo (opcional)", cover: "Imagem de capa", upload: "Enviar imagem", remove: "Tirar",
      body: "Texto", bodyHint: "Escreva normal. # no começo da linha = título · - = lista · > = citação · **negrito** · *itálico* · [texto](https://link) · link de imagem sozinho na linha = imagem.",
      status: "Situação", pubNow: "Publicar agora", keepDraft: "Deixar como rascunho", pubLater: "Publicar em", save: "Salvar", saved: "Salvo",
      seo: "Como aparece no Google (opcional)", seoTitle: "Título no Google (até 70 letras)", seoDesc: "Resumo no Google (até 170 letras)", slug: "Endereço da página",
      desc: "Sobre a newsletter (aparece na página inicial)", language: "Idioma do site", color: "Cor principal", logo: "Logo", siteCover: "Imagem do topo",
      links: "Página de links (estilo link na bio)", linkLabel: "Texto do botão", addLink: "Adicionar link", socials: "Redes sociais", list: "Lista que recebe os inscritos", status2: "Site no ar", paused: "Site pausado",
      confirm: "Remetente do e-mail de confirmação (opcional)", confirmHint: "Com remetente, a pessoa confirma a inscrição pelo e-mail (mais segurança). Sem remetente, entra direto, e a prova de consentimento é guardada.", none: "Sem confirmação por e-mail",
      domHint: "Use um endereço seu, como news.suamarca.com. Depois de salvar, crie no seu provedor de domínio o registro abaixo. O certificado de segurança (cadeado) é gerado sozinho.",
      domPh: "news.suamarca.com", connect: "Conectar", verify: "Verificar agora", disconnect: "Desconectar", awaiting: "Conexão automática de domínios em ativação: o endereço fica guardado e entra no ar assim que ativarmos.",
      active: "Ativo", pending: "Aguardando o registro DNS", failed: "Não foi possível conectar", awaiting_setup: "Guardado (em ativação)",
      limit: (n: number) => `Seu plano inclui ${n} site${n === 1 ? "" : "s"}.`, notPublic: "Seu site fica visível para o público quando você assinar um plano pago.",
      empty: "Nenhuma edição ainda. Crie a primeira ou marque “Publicar também no site” ao enviar uma campanha.", emptyPages: "Crie páginas fixas, como “Sobre”, “Anuncie aqui” ou “Contato”.",
      noCampaigns: "Nenhuma campanha enviada ainda.", pick: "Escolha a campanha",
    }
  : {
      title: "Newsletter website",
      lead: "Every edition you email also becomes a web page with your name and address. People who arrive from Google, Instagram or WhatsApp read past editions and subscribe right there.",
      new: "Create website", name: "Newsletter name", tagline: "Short line (what readers get)", taglinePh: "E.g. One sales tip every Friday", create: "Create", open: "Open website", back: "Websites",
      posts: "Editions", pages: "Pages", look: "Look and links", domain: "Custom domain",
      newPost: "New edition", newPage: "New page", fromCampaign: "Bring in a sent campaign", edit: "Edit", del: "Delete", delQ: "Delete for good?",
      published: "Live", draft: "Draft", scheduled: "Scheduled", views: "views",
      postTitle: "Title", subtitle: "Subtitle (optional)", cover: "Cover image", upload: "Upload image", remove: "Remove",
      body: "Text", bodyHint: "Just write. # at the start of a line = heading · - = list · > = quote · **bold** · *italic* · [text](https://link) · an image link alone on a line = image.",
      status: "Status", pubNow: "Publish now", keepDraft: "Keep as draft", pubLater: "Publish on", save: "Save", saved: "Saved",
      seo: "How it looks on Google (optional)", seoTitle: "Google title (up to 70 characters)", seoDesc: "Google summary (up to 170 characters)", slug: "Page address",
      desc: "About the newsletter (shown on the home page)", language: "Website language", color: "Main colour", logo: "Logo", siteCover: "Top image",
      links: "Links page (link-in-bio style)", linkLabel: "Button text", addLink: "Add link", socials: "Social profiles", list: "List that receives subscribers", status2: "Website live", paused: "Website paused",
      confirm: "Confirmation email sender (optional)", confirmHint: "With a sender, people confirm by email (safer). Without one, they join right away and the consent proof is stored.", none: "No email confirmation",
      domHint: "Use an address you own, like news.yourbrand.com. After saving, create the record below at your domain provider. The security certificate (padlock) is issued automatically.",
      domPh: "news.yourbrand.com", connect: "Connect", verify: "Check now", disconnect: "Disconnect", awaiting: "Automatic domain connection is being switched on: your address is saved and goes live as soon as it is.",
      active: "Active", pending: "Waiting for the DNS record", failed: "Could not connect", awaiting_setup: "Saved (being switched on)",
      limit: (n: number) => `Your plan includes ${n} website${n === 1 ? "" : "s"}.`, notPublic: "Your website becomes visible to the public once you're on a paid plan.",
      empty: "No editions yet. Write the first one, or tick “Also publish on the website” when you send a campaign.", emptyPages: "Create fixed pages like “About”, “Advertise” or “Contact”.",
      noCampaigns: "No sent campaigns yet.", pick: "Choose the campaign",
    };

const sel = "h-9 w-full rounded-lg border border-zinc-200 bg-white px-2 text-sm dark:border-zinc-800 dark:bg-zinc-900";
const area = "w-full rounded-lg border border-zinc-200 bg-white p-3 text-sm leading-relaxed dark:border-zinc-800 dark:bg-zinc-950";
const Field = ({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) => (
  <label className="block">
    <span className="mb-1 block text-xs font-medium text-zinc-500">{label}</span>
    {children}
    {hint && <span className="mt-1 block text-xs text-zinc-500">{hint}</span>}
  </label>
);
const SOCIALS = ["instagram", "x", "facebook", "linkedin", "youtube", "tiktok", "website"] as const;

/** Picks a local image, uploads it to NovaMail media and returns its public https URL. */
function ImageField({ label, value, onChange }: { label: string; value: string | null; onChange: (v: string | null) => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<unknown>(null);
  return (
    <Field label={label}>
      <div className="flex items-center gap-3">
        {value ? <img src={value} alt="" className="h-14 w-20 rounded-lg border border-zinc-200 object-cover dark:border-zinc-800" /> : <div className="grid h-14 w-20 place-items-center rounded-lg border border-dashed border-zinc-300 text-zinc-400 dark:border-zinc-700"><ImagePlus size={18} /></div>}
        <label className="cursor-pointer text-sm font-medium underline-offset-2 hover:underline">
          {busy ? "…" : L.upload}
          <input type="file" accept="image/*" className="hidden" onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            setBusy(true); setErr(null);
            try { onChange((await upload(file, file.name)).url); } catch (x) { setErr(x); } finally { setBusy(false); }
          }} />
        </label>
        {value && <button type="button" className="text-sm text-zinc-500 hover:text-red-600" onClick={() => onChange(null)}>{L.remove}</button>}
      </div>
      <ErrorText error={err} />
    </Field>
  );
}

function postState(p: any) {
  if (p.status !== "published") return L.draft;
  return p.live ? L.published : L.scheduled;
}

const toLocal = (ms: number | null) => (ms ? new Date(ms - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "");

function PostEditor({ pub, kind, id, onBack }: { pub: any; kind: "post" | "page"; id: string | null; onBack: () => void }) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["pub-post", id], queryFn: () => api(`/publications/${pub.id}/posts/${id}`), enabled: !!id });
  const [f, setF] = useState<any>(id ? null : { title: "", subtitle: "", cover_url: null, text: "", mode: "now", at: "", seo_title: "", seo_description: "", slug: "" });
  const [savedAt, setSavedAt] = useState(0);
  useEffect(() => {
    if (q.data && !f) setF({ ...q.data, text: null, mode: q.data.status === "published" ? (q.data.live ? "now" : "later") : "draft", at: toLocal(q.data.published_at), seo_title: q.data.seo_title ?? "", seo_description: q.data.seo_description ?? "", subtitle: q.data.subtitle ?? "" });
  }, [q.data, f]);
  const save = useMutation({
    mutationFn: async () => {
      const body: any = {
        kind,
        title: f.title,
        subtitle: f.subtitle || null,
        cover_url: f.cover_url || null,
        status: f.mode === "draft" ? "draft" : "published",
        seo_title: f.seo_title || null,
        seo_description: f.seo_description || null,
        ...(f.slug ? { slug: f.slug } : {}),
        ...(f.mode === "later" && f.at ? { published_at: new Date(f.at).getTime() } : {}),
        ...(f.mode === "now" && id && !f.live ? { published_at: Date.now() } : {}),
        ...(f.text !== null ? { text: f.text } : {}),
      };
      return id ? api(`/publications/${pub.id}/posts/${id}`, { method: "PATCH", body }) : api(`/publications/${pub.id}/posts`, { body });
    },
    onSuccess: (r) => {
      setSavedAt(Date.now());
      qc.invalidateQueries({ queryKey: ["pub-posts", pub.id] });
      if (!id) onBack();
      else setF({ ...f, slug: r.slug, url: r.url, live: r.live });
    },
  });
  if (!f) return <p className="text-sm text-zinc-500">…</p>;
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <button onClick={onBack} className="flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-900 dark:hover:text-white"><ArrowLeft size={15} /> {pub.name}</button>
        {f.url && f.live && <a href={f.url} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-sm font-medium"><ExternalLink size={14} /> {L.open}</a>}
        <Button className="ml-auto" disabled={save.isPending || !f.title || (!id && !f.text)} onClick={() => save.mutate()}>{Date.now() - savedAt < 2500 ? <><Check size={14} /> {L.saved}</> : L.save}</Button>
      </div>
      <ErrorText error={save.error} />
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card>
          <div className="space-y-4">
            <Field label={L.postTitle}><Input value={f.title} maxLength={200} onChange={(e) => setF({ ...f, title: e.target.value })} className="text-base font-semibold" /></Field>
            {kind === "post" && <Field label={L.subtitle}><Input value={f.subtitle} maxLength={300} onChange={(e) => setF({ ...f, subtitle: e.target.value })} /></Field>}
            {f.text === null ? (
              <div>
                <span className="mb-1 block text-xs font-medium text-zinc-500">{L.body}</span>
                <iframe title="preview" sandbox="" srcDoc={`<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:16px;font:15px/1.6 system-ui,sans-serif;color:#18181b;background:#fff}img{max-width:100%;height:auto}table{max-width:100%!important}</style>${f.html}`} className="h-[420px] w-full rounded-lg border border-zinc-200 dark:border-zinc-800" />
                <button type="button" className="mt-2 text-sm font-medium underline-offset-2 hover:underline" onClick={() => setF({ ...f, text: (q.data?.html ?? "").replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|h[1-6]|li|blockquote|div)>/gi, "\n\n").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\n{3,}/g, "\n\n").trim() })}>{pt ? "Reescrever o texto" : "Rewrite the text"}</button>
              </div>
            ) : (
              <Field label={L.body} hint={L.bodyHint}><textarea rows={18} value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} className={area} /></Field>
            )}
          </div>
        </Card>
        <div className="space-y-4">
          <Card>
            <div className="space-y-3">
              <Field label={L.status}>
                <select className={sel} value={f.mode} onChange={(e) => setF({ ...f, mode: e.target.value })}>
                  <option value="now">{L.pubNow}</option>
                  <option value="later">{L.pubLater}…</option>
                  <option value="draft">{L.keepDraft}</option>
                </select>
              </Field>
              {f.mode === "later" && <Input type="datetime-local" value={f.at} onChange={(e) => setF({ ...f, at: e.target.value })} />}
              <ImageField label={L.cover} value={f.cover_url} onChange={(v) => setF({ ...f, cover_url: v })} />
            </div>
          </Card>
          <Card title={L.seo}>
            <div className="space-y-3">
              <Field label={L.seoTitle}><Input value={f.seo_title} maxLength={70} onChange={(e) => setF({ ...f, seo_title: e.target.value })} placeholder={f.title} /></Field>
              <Field label={L.seoDesc}><textarea rows={3} maxLength={170} value={f.seo_description} onChange={(e) => setF({ ...f, seo_description: e.target.value })} className={area} /></Field>
              <Field label={L.slug} hint={`${pub.url}/${kind === "post" ? "p/" : ""}${f.slug || "…"}`}><Input value={f.slug} maxLength={80} onChange={(e) => setF({ ...f, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })} /></Field>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}

function PostList({ pub, kind, onEdit }: { pub: any; kind: "post" | "page"; onEdit: (id: string | null) => void }) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["pub-posts", pub.id, kind], queryFn: () => api(`/publications/${pub.id}/posts?kind=${kind}`) });
  const sent = useQuery({ queryKey: ["broadcasts"], queryFn: () => api("/broadcasts"), enabled: kind === "post" });
  const [importing, setImporting] = useState(false);
  const del = useMutation({ mutationFn: (id: string) => api(`/publications/${pub.id}/posts/${id}`, { method: "DELETE" }), onSuccess: () => qc.invalidateQueries({ queryKey: ["pub-posts", pub.id] }) });
  const imp = useMutation({
    mutationFn: (b: any) => api(`/publications/${pub.id}/posts`, { body: { title: (b.subject || b.name || "Newsletter").replace(/\s*\{\{[^{}]*\}\}/g, "").replace(/\s+([,.!?;:])/g, "$1").trim(), broadcast_id: b.id, status: "published" } }),
    onSuccess: () => (setImporting(false), qc.invalidateQueries({ queryKey: ["pub-posts", pub.id] })),
  });
  const rows: any[] = q.data?.data ?? [];
  const already = new Set(rows.map((r) => r.broadcast_id).filter(Boolean));
  const sentList = (sent.data?.data ?? []).filter((b: any) => ["sent", "sending"].includes(b.status) && !already.has(b.id));
  return (
    <Card
      title={kind === "post" ? L.posts : L.pages}
      action={
        <div className="flex gap-2">
          {kind === "post" && <Button variant="ghost" onClick={() => setImporting(!importing)}>{L.fromCampaign}</Button>}
          <Button onClick={() => onEdit(null)}><Plus size={14} /> {kind === "post" ? L.newPost : L.newPage}</Button>
        </div>
      }
    >
      {importing && (
        <div className="mb-4 rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
          <p className="mb-2 text-xs font-medium text-zinc-500">{L.pick}</p>
          {sentList.length ? (
            <div className="space-y-1">
              {sentList.slice(0, 30).map((b: any) => (
                <button key={b.id} disabled={imp.isPending} onClick={() => imp.mutate(b)} className="flex w-full items-center justify-between rounded-lg px-2 py-2 text-left text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800">
                  <span className="truncate">{b.subject}</span><span className="ml-3 shrink-0 text-xs text-zinc-500">{b.created_at ? date(b.created_at) : ""}</span>
                </button>
              ))}
            </div>
          ) : <p className="text-sm text-zinc-500">{L.noCampaigns}</p>}
          <ErrorText error={imp.error} />
        </div>
      )}
      {rows.length ? (
        <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {rows.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <button onClick={() => onEdit(p.id)} className="block max-w-full truncate text-left font-medium hover:underline">{p.title}</button>
                <div className="text-xs text-zinc-500">{postState(p)}{p.published_at ? ` · ${date(p.published_at)}` : ""}{kind === "post" ? ` · ${num(p.views)} ${L.views}` : ""}</div>
              </div>
              {p.live && <a href={p.url} target="_blank" rel="noreferrer" className="text-zinc-500 hover:text-zinc-900 dark:hover:text-white" title={L.open}><ExternalLink size={15} /></a>}
              <button onClick={() => onEdit(p.id)} className="text-sm font-medium">{L.edit}</button>
              <button onClick={() => confirm(L.delQ) && del.mutate(p.id)} className="text-zinc-400 hover:text-red-600" title={L.del}><Trash2 size={15} /></button>
            </div>
          ))}
        </div>
      ) : <Empty>{kind === "post" ? L.empty : L.emptyPages}</Empty>}
    </Card>
  );
}

function LookEditor({ pub }: { pub: any }) {
  const qc = useQueryClient();
  const lists = useQuery({ queryKey: ["audiences"], queryFn: () => api("/audiences") });
  const doms = useQuery({ queryKey: ["domains"], queryFn: () => api("/domains") });
  const form = useQuery({ queryKey: ["form", pub.form_id], queryFn: () => api(`/forms/${pub.form_id}`), enabled: !!pub.form_id });
  const [f, setF] = useState<any>({ ...pub, tagline: pub.tagline ?? "", description: pub.description ?? "", confirm_from: undefined });
  const [savedAt, setSavedAt] = useState(0);
  const save = useMutation({
    mutationFn: () =>
      api(`/publications/${pub.id}`, {
        method: "PATCH",
        body: {
          name: f.name, slug: f.slug, tagline: f.tagline || null, description: f.description || null, language: f.language, accent: f.accent,
          logo_url: f.logo_url || null, cover_url: f.cover_url || null, audience_id: f.audience_id, status: f.status,
          links: f.links.filter((l: any) => l.label && l.url),
          socials: Object.fromEntries(Object.entries(f.socials).filter(([, v]) => v)),
          ...(f.confirm_from !== undefined ? { confirm_from: f.confirm_from } : {}),
        },
      }),
    onSuccess: () => (setSavedAt(Date.now()), qc.invalidateQueries({ queryKey: ["publications"] }), qc.invalidateQueries({ queryKey: ["form", pub.form_id] })),
  });
  const verified = (doms.data?.data ?? []).filter((d: any) => d.status === "verified");
  const fromOpts: string[] = verified.flatMap((d: any) => [`hello@${d.name}`, `news@${d.name}`]);
  const currentFrom = f.confirm_from !== undefined ? f.confirm_from : form.data?.double_optin ? form.data?.config?.from ?? "" : "";
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card title={L.look} action={<Button onClick={() => save.mutate()} disabled={save.isPending}>{Date.now() - savedAt < 2500 ? <><Check size={14} /> {L.saved}</> : L.save}</Button>}>
        <div className="space-y-3">
          <ErrorText error={save.error} />
          <Field label={L.name}><Input value={f.name} maxLength={100} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
          <Field label={L.tagline}><Input value={f.tagline} maxLength={200} placeholder={L.taglinePh} onChange={(e) => setF({ ...f, tagline: e.target.value })} /></Field>
          <Field label={L.desc}><textarea rows={3} maxLength={2000} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} className={area} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={L.language}>
              <select className={sel} value={f.language} onChange={(e) => setF({ ...f, language: e.target.value })}><option value="en">English</option><option value="pt-BR">Português</option><option value="es">Español</option></select>
            </Field>
            <Field label={L.color}><div className="flex items-center gap-2"><input type="color" value={f.accent} onChange={(e) => setF({ ...f, accent: e.target.value })} className="h-9 w-12 cursor-pointer rounded border border-zinc-200 dark:border-zinc-800" /><span className="font-mono text-xs text-zinc-500">{f.accent}</span></div></Field>
          </div>
          <Field label={L.slug} hint={`${pub.default_url.replace(/\/n\/.*$/, "")}/n/${f.slug}`}><Input value={f.slug} maxLength={80} onChange={(e) => setF({ ...f, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })} /></Field>
          <ImageField label={L.logo} value={f.logo_url} onChange={(v) => setF({ ...f, logo_url: v })} />
          <ImageField label={L.siteCover} value={f.cover_url} onChange={(v) => setF({ ...f, cover_url: v })} />
          <Field label={L.list}><select className={sel} value={f.audience_id} onChange={(e) => setF({ ...f, audience_id: e.target.value })}>{(lists.data?.data ?? []).filter((a: any) => !String(a.name).startsWith("Segment · ")).map((a: any) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></Field>
          <Field label={L.confirm} hint={L.confirmHint}>
            <select className={sel} value={currentFrom} onChange={(e) => setF({ ...f, confirm_from: e.target.value })}>
              <option value="">{L.none}</option>
              {fromOpts.map((o) => <option key={o}>{o}</option>)}
              {currentFrom && !fromOpts.includes(currentFrom) && <option>{currentFrom}</option>}
            </select>
          </Field>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.status === "active"} onChange={(e) => setF({ ...f, status: e.target.checked ? "active" : "paused" })} /> {f.status === "active" ? L.status2 : L.paused}</label>
        </div>
      </Card>
      <div className="space-y-6">
        <Card title={<span className="flex items-center gap-2"><Link2 size={15} /> {L.links}</span>}>
          <div className="space-y-2">
            {f.links.map((l: any, i: number) => (
              <div key={i} className="flex gap-2">
                <Input value={l.label} placeholder={L.linkLabel} maxLength={80} onChange={(e) => setF({ ...f, links: f.links.map((x: any, j: number) => (j === i ? { ...x, label: e.target.value } : x)) })} />
                <Input value={l.url} placeholder="https://" onChange={(e) => setF({ ...f, links: f.links.map((x: any, j: number) => (j === i ? { ...x, url: e.target.value.trim() } : x)) })} />
                <button className="text-zinc-400 hover:text-red-600" onClick={() => setF({ ...f, links: f.links.filter((_: any, j: number) => j !== i) })}><X size={15} /></button>
              </div>
            ))}
            {f.links.length < 30 && <button className="flex items-center gap-1 text-sm font-medium" onClick={() => setF({ ...f, links: [...f.links, { label: "", url: "" }] })}><Plus size={14} /> {L.addLink}</button>}
            {pub.links?.length > 0 && <p className="pt-1 text-xs text-zinc-500">{pub.url}/links <CopyButton value={`${pub.url}/links`} label={false} /></p>}
          </div>
        </Card>
        <Card title={L.socials}>
          <div className="space-y-2">
            {SOCIALS.map((k) => (
              <div key={k} className="flex items-center gap-2">
                <span className="w-24 shrink-0 text-xs font-medium capitalize text-zinc-500">{k === "x" ? "X" : k}</span>
                <Input value={f.socials[k] ?? ""} placeholder="https://" onChange={(e) => setF({ ...f, socials: { ...f.socials, [k]: e.target.value.trim() } })} />
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

function DomainCard({ pub, saasReady }: { pub: any; saasReady: boolean }) {
  const qc = useQueryClient();
  const [domain, setDomain] = useState("");
  const [dns, setDns] = useState<any[] | null>(null);
  const done = (r: any) => (setDns(r.dns ?? null), qc.invalidateQueries({ queryKey: ["publications"] }));
  const connect = useMutation({ mutationFn: () => api(`/publications/${pub.id}/domain`, { body: { domain } }), onSuccess: done });
  const verify = useMutation({ mutationFn: () => api(`/publications/${pub.id}/domain/verify`, { method: "POST" }), onSuccess: done });
  const remove = useMutation({ mutationFn: () => api(`/publications/${pub.id}/domain`, { method: "DELETE" }), onSuccess: () => (setDns(null), qc.invalidateQueries({ queryKey: ["publications"] })) });
  const records = dns ?? (pub.custom_domain ? [{ type: "CNAME", name: pub.custom_domain, value: "sites.novaemail.online" }] : []);
  return (
    <Card title={<span className="flex items-center gap-2"><Globe size={15} /> {L.domain}</span>}>
      <p className="mb-4 text-sm text-zinc-500">{L.domHint}</p>
      {!pub.custom_domain ? (
        <form className="flex flex-wrap gap-2" onSubmit={(e) => (e.preventDefault(), connect.mutate())}>
          <Input value={domain} onChange={(e) => setDomain(e.target.value)} placeholder={L.domPh} className="!w-72" required />
          <Button disabled={connect.isPending}>{L.connect}</Button>
        </form>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-sm font-semibold">{pub.custom_domain}</span>
            <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${pub.domain_status === "active" ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300" : pub.domain_status === "failed" ? "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300" : "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300"}`}>{(L as any)[pub.domain_status ?? "pending"] ?? pub.domain_status}</span>
            <div className="ml-auto flex gap-2">
              {pub.domain_status !== "active" && <Button variant="ghost" disabled={verify.isPending} onClick={() => verify.mutate()}>{L.verify}</Button>}
              <Button variant="danger" disabled={remove.isPending} onClick={() => remove.mutate()}>{L.disconnect}</Button>
            </div>
          </div>
          {pub.domain_error && <p className="text-xs text-red-600">{pub.domain_error}</p>}
          {!saasReady && <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">{L.awaiting}</p>}
          {pub.domain_status !== "active" && (
            <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-50 text-zinc-500 dark:bg-zinc-900"><tr><th className="px-3 py-2">{pt ? "Tipo" : "Type"}</th><th className="px-3 py-2">{pt ? "Nome" : "Name"}</th><th className="px-3 py-2">{pt ? "Valor" : "Value"}</th></tr></thead>
                <tbody>{records.map((r: any) => <tr key={r.name} className="border-t border-zinc-100 dark:border-zinc-800"><td className="px-3 py-2 font-mono">{r.type}</td><td className="px-3 py-2 font-mono">{r.name}</td><td className="px-3 py-2 font-mono">{r.value} <CopyButton value={r.value} label={false} /></td></tr>)}</tbody>
              </table>
            </div>
          )}
        </div>
      )}
      <ErrorText error={connect.error ?? verify.error ?? remove.error} />
    </Card>
  );
}

function SiteView({ pub, saasReady, onBack }: { pub: any; saasReady: boolean; onBack: () => void }) {
  const [tab, setTab] = useState<"post" | "page" | "look" | "domain">("post");
  const [editing, setEditing] = useState<{ kind: "post" | "page"; id: string | null } | null>(null);
  if (editing) return <PostEditor pub={pub} kind={editing.kind} id={editing.id} onBack={() => setEditing(null)} />;
  const tabs = [["post", L.posts, Newspaper], ["page", L.pages, FileText], ["look", L.look, Palette], ["domain", L.domain, Globe]] as const;
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <button onClick={onBack} className="flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-900 dark:hover:text-white"><ArrowLeft size={15} /> {L.back}</button>
        <h1 className="text-xl font-semibold">{pub.name}</h1>
        <a href={pub.url + "/"} target="_blank" rel="noreferrer" className="ml-auto flex items-center gap-1 text-sm font-medium"><ExternalLink size={14} /> {pub.url.replace(/^https:\/\//, "")}</a>
      </div>
      <div className="mb-5 flex flex-wrap gap-1 rounded-xl bg-zinc-100 p-1 dark:bg-zinc-800">
        {tabs.map(([k, l, I]) => (
          <button key={k} onClick={() => setTab(k)} className={`flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold ${tab === k ? "bg-white shadow-sm dark:bg-zinc-950" : "text-zinc-500"}`}><I size={14} />{l}</button>
        ))}
      </div>
      {tab === "post" && <PostList pub={pub} kind="post" onEdit={(id) => setEditing({ kind: "post", id })} />}
      {tab === "page" && <PostList pub={pub} kind="page" onEdit={(id) => setEditing({ kind: "page", id })} />}
      {tab === "look" && <LookEditor key={pub.updated_at} pub={pub} />}
      {tab === "domain" && <DomainCard pub={pub} saasReady={saasReady} />}
    </>
  );
}

export function Site() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["publications"], queryFn: () => api("/publications") });
  const [open, setOpen] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [f, setF] = useState({ name: "", tagline: "", language: pt ? "pt-BR" : "en" });
  const create = useMutation({
    mutationFn: () => api("/publications", { body: { name: f.name, tagline: f.tagline || null, language: f.language } }),
    onSuccess: (r) => (setCreating(false), setF({ ...f, name: "", tagline: "" }), qc.invalidateQueries({ queryKey: ["publications"] }), setOpen(r.id)),
  });
  const rows: any[] = q.data?.data ?? [];
  const current = rows.find((r) => r.id === open);
  if (current) return <SiteView pub={current} saasReady={!!q.data?.custom_domains_available} onBack={() => setOpen(null)} />;
  const canCreate = rows.length < (q.data?.limit ?? 1);
  return (
    <>
      <PageTitle action={canCreate && <Button onClick={() => setCreating(!creating)}><Plus size={14} /> {L.new}</Button>}>{L.title}</PageTitle>
      <p className="-mt-3 mb-6 max-w-3xl text-sm text-zinc-500">{L.lead}</p>
      {q.data && !q.data.public && <p className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">{L.notPublic}</p>}
      {creating && (
        <Card className="mb-6">
          <form className="grid gap-3 sm:grid-cols-[1fr_1fr_160px_auto] sm:items-end" onSubmit={(e) => (e.preventDefault(), create.mutate())}>
            <Field label={L.name}><Input required maxLength={100} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
            <Field label={L.tagline}><Input maxLength={200} value={f.tagline} placeholder={L.taglinePh} onChange={(e) => setF({ ...f, tagline: e.target.value })} /></Field>
            <Field label={L.language}><select className={sel} value={f.language} onChange={(e) => setF({ ...f, language: e.target.value })}><option value="en">English</option><option value="pt-BR">Português</option><option value="es">Español</option></select></Field>
            <Button disabled={create.isPending}>{L.create}</Button>
          </form>
          <ErrorText error={create.error} />
        </Card>
      )}
      {rows.length ? (
        <div className="grid gap-4 md:grid-cols-2">
          {rows.map((p) => (
            <button key={p.id} onClick={() => setOpen(p.id)} className="rounded-2xl border border-zinc-200 bg-white p-5 text-left transition hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-900">
              <div className="mb-3 flex items-center gap-3">
                {p.logo_url ? <img src={p.logo_url} alt="" className="h-10 w-10 rounded-lg object-cover" /> : <div className="h-10 w-10 rounded-lg" style={{ background: p.accent }} />}
                <div className="min-w-0"><div className="truncate font-semibold">{p.name}</div><div className="truncate text-xs text-zinc-500">{p.url.replace(/^https:\/\//, "")}</div></div>
                <span className="ml-auto"><Badge value={p.status} /></span>
              </div>
              {p.tagline && <p className="text-sm text-zinc-500">{p.tagline}</p>}
            </button>
          ))}
        </div>
      ) : !creating && <Empty>{L.lead}</Empty>}
      {!canCreate && rows.length > 0 && <p className="mt-4 text-xs text-zinc-500">{L.limit(q.data?.limit ?? 1)}</p>}
    </>
  );
}
