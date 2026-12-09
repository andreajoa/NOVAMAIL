// Phase 6a: podcast of a newsletter website. Show settings (Apple/Spotify ready checklist), episodes with
// audio upload in parts (progress bar, duration read from the file), publishing, downloads and e-mail.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Headphones, Mail, Mic, Pencil, Plus, Trash2, Upload, X } from "lucide-react";
import { useRef, useState } from "react";
import { api, ApiError } from "../api";
import { navigate } from "../nav";
import { date, lang, num } from "../i18n";
import { Button, Card, CopyButton, Empty, ErrorText, Input, PageTitle } from "../ui";

const pt = lang === "pt";
const sel = "h-9 w-full rounded-lg border border-zinc-200 bg-white px-2 text-sm dark:border-zinc-800 dark:bg-zinc-900";
const area = "w-full rounded-lg border border-zinc-200 bg-white p-3 text-sm leading-relaxed dark:border-zinc-800 dark:bg-zinc-950";

const L = pt
  ? {
      title: "Podcast",
      lead: "Publique o podcast da sua newsletter: os episódios ganham página com player no seu site, um feed para Apple Podcasts, Spotify, YouTube Music e Amazon, e os assinantes pagos recebem um feed privado com os episódios pagos. Sem custo extra.",
      show: "Seu programa", on: "Podcast ligado (aparece no site)", name: "Nome do programa", namePh: "Se vazio, usa o nome da newsletter", author: "Autor ou apresentador", owner: "E-mail do dono (a Apple confirma por ele)", about: "Descrição", cover: "Capa (quadrada, de 1400 a 3000 px, JPG ou PNG)", upload: "Enviar imagem", category: "Categoria", explicit: "Conteúdo explícito", type: "Formato", episodic: "Episódios avulsos (mais novos primeiro)", serial: "Série (ouvir em ordem)", copyright: "Direitos autorais (opcional)", links: "Onde já está publicado (aparece no site)", save: "Salvar",
      ready: "Pronto para as plataformas?", check: { enabled: "Podcast ligado", cover: "Capa quadrada de 1400 a 3000 px", owner_email: "E-mail do dono", description: "Descrição", episode: "Pelo menos 1 episódio publicado" } as Record<string, string>,
      feed: "Feed do podcast (cole nas plataformas)", page: "Página do podcast", submit: "Enviar para:", storage: "Espaço usado",
      episodes: "Episódios", new: "Novo episódio", none: "Nenhum episódio ainda.", downloads: "downloads", edit: "Editar", del: "Apagar", delQ: "Apagar este episódio e o áudio dele?", email: "Enviar por e-mail",
      ep: { title: "Título", summary: "Resumo (1 a 2 frases)", notes: "Notas do episódio (links e tópicos; links viram clicáveis)", season: "Temporada", number: "Número", kind: "Tipo", full: "Episódio", trailer: "Trailer", bonus: "Bônus", access: "Quem ouve", free: "Todos", paid: "Só assinantes pagos", cover: "Capa do episódio (opcional)", explicit: "Explícito", audio: "Áudio (MP3 ou M4A, até 300 MB)", file: "Escolher arquivo", or: "ou cole um link do áudio", link: "https://…/episodio.mp3", duration: "Duração (mm:ss ou hh:mm:ss)", when: "Publicar em (vazio = agora)", draft: "Salvar rascunho", publish: "Publicar", cancel: "Cancelar", sending: (p: number) => `Enviando áudio… ${p}%`, current: "Áudio atual" },
      st: { draft: "Rascunho", published: "Publicado", scheduled: "Agendado" } as Record<string, string>,
      stats: "Downloads (30 dias)", apps: "Apps", countries: "Países", count: "Conta 1 download por ouvinte por dia, sem robôs (regra IAB).",
    }
  : {
      title: "Podcast",
      lead: "Publish your newsletter's podcast: episodes get a page with a player on your website, a feed for Apple Podcasts, Spotify, YouTube Music and Amazon, and paid subscribers get a private feed with the paid episodes. No extra cost.",
      show: "Your show", on: "Podcast on (shows on the website)", name: "Show name", namePh: "If empty, uses the newsletter's name", author: "Author or host", owner: "Owner e-mail (Apple verifies it)", about: "Description", cover: "Cover (square, 1400 to 3000 px, JPG or PNG)", upload: "Upload image", category: "Category", explicit: "Explicit content", type: "Format", episodic: "Standalone episodes (newest first)", serial: "Series (listen in order)", copyright: "Copyright (optional)", links: "Where it's already listed (shown on the website)", save: "Save",
      ready: "Ready for the platforms?", check: { enabled: "Podcast on", cover: "Square cover, 1400 to 3000 px", owner_email: "Owner e-mail", description: "Description", episode: "At least 1 published episode" } as Record<string, string>,
      feed: "Podcast feed (paste it into the platforms)", page: "Podcast page", submit: "Submit to:", storage: "Storage used",
      episodes: "Episodes", new: "New episode", none: "No episodes yet.", downloads: "downloads", edit: "Edit", del: "Delete", delQ: "Delete this episode and its audio?", email: "Send by e-mail",
      ep: { title: "Title", summary: "Summary (1–2 sentences)", notes: "Show notes (links and topics; links become clickable)", season: "Season", number: "Number", kind: "Type", full: "Episode", trailer: "Trailer", bonus: "Bonus", access: "Who can listen", free: "Everyone", paid: "Paid subscribers only", cover: "Episode cover (optional)", explicit: "Explicit", audio: "Audio (MP3 or M4A, up to 300 MB)", file: "Choose file", or: "or paste a link to the audio", link: "https://…/episode.mp3", duration: "Duration (mm:ss or hh:mm:ss)", when: "Publish at (empty = now)", draft: "Save draft", publish: "Publish", cancel: "Cancel", sending: (p: number) => `Uploading audio… ${p}%`, current: "Current audio" },
      st: { draft: "Draft", published: "Published", scheduled: "Scheduled" } as Record<string, string>,
      stats: "Downloads (30 days)", apps: "Apps", countries: "Countries", count: "Counts 1 download per listener per day, no bots (IAB rule).",
    };

const PLATFORMS: [string, string][] = [
  ["Apple Podcasts", "https://podcastsconnect.apple.com/"],
  ["Spotify", "https://creators.spotify.com/"],
  ["YouTube Music", "https://studio.youtube.com/"],
  ["Amazon Music", "https://podcasters.amazon.com/"],
];

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <label className="block">
    <span className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-300">{label}</span>
    {children}
  </label>
);
const mb = (b: number) => `${(b / 1e6).toFixed(b < 1e7 ? 1 : 0)} MB`;
const toSecs = (v: string) => {
  const p = v.trim().split(":").map(Number);
  if (!v.trim() || p.some((x) => !Number.isFinite(x))) return null;
  return p.reduce((a, x) => a * 60 + x, 0) || null;
};
const fromSecs = (s: number | null | undefined) => {
  if (!s) return "";
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(x).padStart(2, "0")}` : `${m}:${String(x).padStart(2, "0")}`;
};
const localInput = (iso: string | null) => (iso ? new Date(new Date(iso).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "");

/** Sends a raw file part (the JSON helper can't). */
async function putPart(path: string, blob: Blob) {
  const res = await fetch(`/api${path}`, { method: "PUT", credentials: "same-origin", headers: { "content-type": "application/octet-stream", "x-novamail-client": "dashboard" }, body: blob });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, json.name ?? "error", json.message ?? `HTTP ${res.status}`);
  return json;
}
/** Reads the audio length in the browser (the server can't decode audio). */
const durationOf = (file: File) =>
  new Promise<number | null>((resolve) => {
    const a = new Audio();
    const url = URL.createObjectURL(file);
    a.preload = "metadata";
    a.onloadedmetadata = () => (URL.revokeObjectURL(url), resolve(Number.isFinite(a.duration) ? Math.round(a.duration) : null));
    a.onerror = () => (URL.revokeObjectURL(url), resolve(null));
    a.src = url;
  });

export function Podcast() {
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
          <Show key={`s${site.id}`} pubId={site.id} />
          <Episodes key={`e${site.id}`} pubId={site.id} />
        </div>
      )}
    </>
  );
}

function Show({ pubId }: { pubId: string }) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["podcast", pubId], queryFn: () => api(`/publications/${pubId}/podcast`) });
  const [f, setF] = useState<any>(null);
  const d = q.data;
  const cur = f ?? (d ? { enabled: d.enabled, title: d.title ?? "", author: d.author ?? "", owner_email: d.owner_email ?? "", description: d.description ?? "", cover_url: d.cover_url ?? "", category: d.category, explicit: d.explicit, show_type: d.show_type, copyright: d.copyright ?? "", links: { apple: "", spotify: "", youtube: "", amazon: "", ...d.links } } : null);
  const set = (p: any) => setF({ ...cur, ...p });
  const save = useMutation({
    mutationFn: () => api(`/publications/${pubId}/podcast`, { method: "PUT", body: { ...cur, title: cur.title || null, author: cur.author || null, owner_email: cur.owner_email || null, description: cur.description || null, cover_url: cur.cover_url || null, copyright: cur.copyright || null, links: Object.fromEntries(Object.entries(cur.links).map(([k, v]) => [k, (v as string) || null])) } }),
    onSuccess: (r) => (setF(null), qc.setQueryData(["podcast", pubId], { ...q.data, ...r })),
  });
  const fileRef = useRef<HTMLInputElement>(null);
  const upload = useMutation({
    mutationFn: async (file: File) => {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/media", { method: "POST", credentials: "same-origin", headers: { "x-novamail-client": "dashboard" }, body: fd });
      const json = await res.json();
      if (!res.ok) throw new ApiError(res.status, json.name, json.message);
      return json.url as string;
    },
    onSuccess: (url) => set({ cover_url: url }),
  });
  if (!cur) return <Card title={L.show}><ErrorText error={q.error} /></Card>;
  return (
    <Card title={<span className="flex items-center gap-2"><Mic size={15} /> {L.show}</span>}>
      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <form className="space-y-3" onSubmit={(e) => (e.preventDefault(), save.mutate())}>
          <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={cur.enabled} onChange={(e) => set({ enabled: e.target.checked })} /> {L.on}</label>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={L.name}><Input value={cur.title} maxLength={200} onChange={(e) => set({ title: e.target.value })} placeholder={L.namePh} /></Field>
            <Field label={L.author}><Input value={cur.author} maxLength={200} onChange={(e) => set({ author: e.target.value })} /></Field>
            <Field label={L.owner}><Input type="email" value={cur.owner_email} onChange={(e) => set({ owner_email: e.target.value })} /></Field>
            <Field label={L.category}><select className={sel} value={cur.category} onChange={(e) => set({ category: e.target.value })}>{(d.categories as string[]).map((c) => <option key={c} value={c}>{c.replace(" > ", " › ")}</option>)}</select></Field>
          </div>
          <Field label={L.about}><textarea className={area} rows={3} maxLength={4000} value={cur.description} onChange={(e) => set({ description: e.target.value })} /></Field>
          <Field label={L.cover}>
            <div className="flex gap-2">
              <Input value={cur.cover_url} onChange={(e) => set({ cover_url: e.target.value })} placeholder="https://…" />
              <input ref={fileRef} type="file" accept="image/png,image/jpeg" className="hidden" onChange={(e) => e.target.files?.[0] && upload.mutate(e.target.files[0])} />
              <Button type="button" variant="ghost" disabled={upload.isPending} onClick={() => fileRef.current?.click()}><Upload size={14} /> {L.upload}</Button>
            </div>
          </Field>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label={L.type}><select className={sel} value={cur.show_type} onChange={(e) => set({ show_type: e.target.value })}><option value="episodic">{L.episodic}</option><option value="serial">{L.serial}</option></select></Field>
            <Field label={L.copyright}><Input value={cur.copyright} maxLength={200} onChange={(e) => set({ copyright: e.target.value })} /></Field>
            <label className="flex items-end gap-2 pb-2 text-sm"><input type="checkbox" checked={cur.explicit} onChange={(e) => set({ explicit: e.target.checked })} /> {L.explicit}</label>
          </div>
          <Field label={L.links}>
            <div className="grid gap-2 sm:grid-cols-2">
              {(["apple", "spotify", "youtube", "amazon"] as const).map((k) => <Input key={k} value={cur.links[k] ?? ""} onChange={(e) => set({ links: { ...cur.links, [k]: e.target.value } })} placeholder={`${{ apple: "Apple Podcasts", spotify: "Spotify", youtube: "YouTube Music", amazon: "Amazon Music" }[k]} · https://…`} />)}
            </div>
          </Field>
          <Button disabled={save.isPending}>{save.isPending ? "…" : L.save}</Button>
          <ErrorText error={save.error ?? upload.error} />
        </form>
        <div className="space-y-4 text-sm">
          {d.shown_as.cover && <img src={d.shown_as.cover} alt="" className="h-40 w-40 rounded-2xl object-cover" />}
          <div>
            <div className="mb-2 font-semibold">{L.ready}</div>
            <ul className="space-y-1">
              {d.checklist.map((c: any) => <li key={c.key} className={`flex items-center gap-2 ${c.ok ? "text-emerald-700 dark:text-emerald-400" : "text-zinc-500"}`}>{c.ok ? <Check size={14} /> : <X size={14} />} {L.check[c.key]}{c.key === "cover" && c.detail && c.detail !== "unknown" ? ` (${c.detail})` : ""}</li>)}
            </ul>
          </div>
          <div>
            <div className="mb-1 text-xs font-medium text-zinc-500">{L.feed}</div>
            <div className="flex items-center gap-2"><code className="min-w-0 flex-1 truncate rounded bg-zinc-100 px-2 py-1 text-xs dark:bg-zinc-800">{d.feed_url}</code><CopyButton value={d.feed_url} label={false} /></div>
            <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-zinc-500">{L.submit} {PLATFORMS.map(([n, u]) => <a key={n} href={u} target="_blank" rel="noreferrer" className="underline">{n}</a>)}</div>
          </div>
          {d.episodes > 0 && <a href={d.page_url} target="_blank" rel="noreferrer" className="block text-xs underline">{L.page} ↗</a>}
          {d.storage && <div className="text-xs text-zinc-500">{L.storage}: {mb(d.storage.used)} / {mb(d.storage.limit)}</div>}
        </div>
      </div>
    </Card>
  );
}

function Episodes({ pubId }: { pubId: string }) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["episodes", pubId], queryFn: () => api(`/publications/${pubId}/episodes`) });
  const [editing, setEditing] = useState<any | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const refresh = () => (qc.invalidateQueries({ queryKey: ["episodes", pubId] }), qc.invalidateQueries({ queryKey: ["podcast", pubId] }));
  const del = useMutation({ mutationFn: (id: string) => api(`/publications/${pubId}/episodes/${id}`, { method: "DELETE" }), onSuccess: refresh });
  const email = useMutation({
    mutationFn: (id: string) => api(`/publications/${pubId}/episodes/${id}`),
    onSuccess: (r) => {
      try { sessionStorage.setItem("nm-broadcast-draft", JSON.stringify({ subject: r.email.subject, html: r.email.html })); } catch { /* private mode */ }
      navigate("/broadcasts?draft=1");
    },
  });
  const rows: any[] = q.data?.data ?? [];
  const statusOf = (e: any) => (e.status === "published" && !e.live && e.published_at && new Date(e.published_at) > new Date() ? "scheduled" : e.status);
  return (
    <Card title={<span className="flex items-center gap-2"><Headphones size={15} /> {L.episodes}</span>} action={!editing && <Button onClick={() => setEditing({})}><Plus size={14} /> {L.new}</Button>}>
      {editing && <EpisodeForm pubId={pubId} ep={editing} onDone={() => (setEditing(null), refresh())} />}
      {rows.length ? (
        <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {rows.map((e) => (
            <div key={e.id} className="py-3">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <button className="min-w-0 flex-1 truncate text-left font-medium hover:underline" onClick={() => setOpen(open === e.id ? null : e.id)}>{e.access === "paid" && "🔒 "}{e.number ? `#${e.number} · ` : ""}{e.title}</button>
                <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs dark:bg-zinc-800">{L.st[statusOf(e)]}</span>
                {e.duration_text && <span className="text-xs text-zinc-500">{e.duration_text}</span>}
                <span className="text-xs tabular-nums text-zinc-500">{num(e.downloads)} {L.downloads}</span>
                {e.live && <a href={e.url} target="_blank" rel="noreferrer" className="text-xs underline">↗</a>}
                {e.live && <Button variant="ghost" className="h-8 text-xs" disabled={email.isPending} onClick={() => email.mutate(e.id)}><Mail size={13} /> {L.email}</Button>}
                <Button variant="ghost" className="h-8 text-xs" onClick={() => setEditing(e)}><Pencil size={13} /> {L.edit}</Button>
                <Button variant="ghost" className="h-8 text-xs" disabled={del.isPending} onClick={() => confirm(L.delQ) && del.mutate(e.id)}><Trash2 size={13} /></Button>
              </div>
              {open === e.id && <Stats pubId={pubId} id={e.id} />}
            </div>
          ))}
        </div>
      ) : !editing && <Empty>{L.none}</Empty>}
      <ErrorText error={q.error ?? del.error ?? email.error} />
    </Card>
  );
}

function Stats({ pubId, id }: { pubId: string; id: string }) {
  const q = useQuery({ queryKey: ["episode", id], queryFn: () => api(`/publications/${pubId}/episodes/${id}`) });
  const s = q.data?.stats;
  if (!s) return null;
  const max = Math.max(1, ...s.by_day.map((d: any) => d.n));
  return (
    <div className="mt-3 grid gap-4 rounded-xl bg-zinc-50 p-4 text-xs dark:bg-zinc-900 sm:grid-cols-[1fr_180px_140px]">
      <div>
        <div className="mb-2 font-medium">{L.stats}</div>
        <div className="flex h-20 items-end gap-[2px]">{s.by_day.map((d: any) => <div key={d.day} title={`${date(d.day)}: ${d.n}`} className="flex-1 rounded-t bg-emerald-500" style={{ height: `${Math.max(4, (d.n / max) * 100)}%` }} />)}</div>
        <p className="mt-2 text-zinc-500">{L.count}</p>
      </div>
      <div><div className="mb-2 font-medium">{L.apps}</div>{s.apps.map((a: any) => <div key={a.app} className="flex justify-between"><span>{a.app}</span><span className="tabular-nums">{a.n}</span></div>)}</div>
      <div><div className="mb-2 font-medium">{L.countries}</div>{s.countries.map((c: any) => <div key={c.country} className="flex justify-between"><span>{c.country}</span><span className="tabular-nums">{c.n}</span></div>)}</div>
    </div>
  );
}

function EpisodeForm({ pubId, ep, onDone }: { pubId: string; ep: any; onDone: () => void }) {
  const [f, setF] = useState({
    title: ep.title ?? "", summary: ep.summary ?? "", notes: ep.notes ?? "", season: ep.season ? String(ep.season) : "", number: ep.number ? String(ep.number) : "",
    episode_type: ep.episode_type ?? "full", access: ep.access ?? "free", explicit: !!ep.explicit, cover_url: ep.cover_url ?? "",
    audio_url: ep.audio?.source === "link" ? ep.audio.url : "", duration: fromSecs(ep.duration), when: ep.status === "published" ? localInput(ep.published_at) : "",
  });
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const set = (p: Partial<typeof f>) => setF({ ...f, ...p });
  const save = useMutation({
    mutationFn: async (publish: boolean) => {
      const fields = {
        title: f.title, summary: f.summary || null, notes: f.notes || null, season: Number(f.season) || null, number: Number(f.number) || null,
        episode_type: f.episode_type, access: f.access, explicit: f.explicit, cover_url: f.cover_url || null, duration: toSecs(f.duration),
        ...(file ? {} : { audio_url: f.audio_url || (ep.audio?.source === "link" ? null : undefined) }),
      };
      // 1. Save the text (as a draft first when a file still has to be uploaded).
      let cur = ep.id ? await api(`/publications/${pubId}/episodes/${ep.id}`, { method: "PATCH", body: { ...fields, ...(file ? {} : { status: publish ? "published" : "draft", published_at: f.when ? new Date(f.when).toISOString() : null }) } }) : await api(`/publications/${pubId}/episodes`, { body: { ...fields, ...(file ? {} : { status: publish ? "published" : "draft", published_at: f.when ? new Date(f.when).toISOString() : null }) } });
      // 2. Upload the audio in parts.
      if (file) {
        const secs = toSecs(f.duration) ?? (await durationOf(file));
        const up = await api(`/publications/${pubId}/episodes/${cur.id}/audio`, { body: { size: file.size, name: file.name, type: file.type } });
        setProgress(0);
        for (let n = 0; n < up.parts; n++) {
          await putPart(`/publications/${pubId}/episodes/${cur.id}/audio/${up.id}/${n}`, file.slice(n * up.part_size, Math.min(file.size, (n + 1) * up.part_size)));
          setProgress(Math.round(((n + 1) / up.parts) * 100));
        }
        cur = await api(`/publications/${pubId}/episodes/${cur.id}/audio/${up.id}/complete`, { body: { duration: secs } });
        cur = await api(`/publications/${pubId}/episodes/${cur.id}`, { method: "PATCH", body: { status: publish ? "published" : "draft", published_at: f.when ? new Date(f.when).toISOString() : null } });
      }
      return cur;
    },
    onSuccess: onDone,
    onSettled: () => setProgress(null),
  });
  return (
    <form className="mb-5 space-y-3 rounded-xl border border-zinc-200 p-4 dark:border-zinc-800" onSubmit={(e) => (e.preventDefault(), save.mutate(true))}>
      <Field label={L.ep.title}><Input required maxLength={200} value={f.title} onChange={(e) => set({ title: e.target.value })} /></Field>
      <Field label={L.ep.summary}><Input maxLength={400} value={f.summary} onChange={(e) => set({ summary: e.target.value })} /></Field>
      <Field label={L.ep.audio}>
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-800"><Upload size={14} /> {file ? file.name : L.ep.file}<input type="file" accept="audio/mpeg,audio/mp4,audio/x-m4a,.mp3,.m4a" className="hidden" onChange={(e) => { const x = e.target.files?.[0] ?? null; setFile(x); if (x) { set({ audio_url: "" }); durationOf(x).then((s) => s && setF((p) => ({ ...p, duration: fromSecs(s) }))); } }} /></label>
          <span className="text-xs text-zinc-500">{L.ep.or}</span>
          <div className="min-w-[220px] flex-1"><Input value={f.audio_url} disabled={!!file} onChange={(e) => set({ audio_url: e.target.value })} placeholder={L.ep.link} /></div>
        </div>
        {ep.audio?.source === "upload" && !file && <p className="mt-1 text-xs text-zinc-500">{L.ep.current}: {ep.audio.name ?? "audio"} · {mb(ep.audio.size)}</p>}
        {progress !== null && <div className="mt-2"><div className="h-2 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800"><div className="h-full bg-emerald-500 transition-all" style={{ width: `${progress}%` }} /></div><p className="mt-1 text-xs text-zinc-500">{L.ep.sending(progress)}</p></div>}
      </Field>
      <Field label={L.ep.notes}><textarea className={area} rows={5} maxLength={20000} value={f.notes} onChange={(e) => set({ notes: e.target.value })} /></Field>
      <div className="grid gap-3 sm:grid-cols-4">
        <Field label={L.ep.kind}><select className={sel} value={f.episode_type} onChange={(e) => set({ episode_type: e.target.value })}><option value="full">{L.ep.full}</option><option value="trailer">{L.ep.trailer}</option><option value="bonus">{L.ep.bonus}</option></select></Field>
        <Field label={L.ep.season}><Input type="number" min={1} value={f.season} onChange={(e) => set({ season: e.target.value })} /></Field>
        <Field label={L.ep.number}><Input type="number" min={1} value={f.number} onChange={(e) => set({ number: e.target.value })} /></Field>
        <Field label={L.ep.duration}><Input value={f.duration} onChange={(e) => set({ duration: e.target.value })} placeholder="32:15" /></Field>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label={L.ep.access}><select className={sel} value={f.access} onChange={(e) => set({ access: e.target.value })}><option value="free">{L.ep.free}</option><option value="paid">{L.ep.paid}</option></select></Field>
        <Field label={L.ep.cover}><Input value={f.cover_url} onChange={(e) => set({ cover_url: e.target.value })} placeholder="https://…" /></Field>
        <Field label={L.ep.when}><Input type="datetime-local" value={f.when} onChange={(e) => set({ when: e.target.value })} /></Field>
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.explicit} onChange={(e) => set({ explicit: e.target.checked })} /> {L.ep.explicit}</label>
      <div className="flex flex-wrap gap-2">
        <Button disabled={save.isPending}>{L.ep.publish}</Button>
        <Button type="button" variant="ghost" disabled={save.isPending} onClick={() => save.mutate(false)}>{L.ep.draft}</Button>
        <Button type="button" variant="ghost" disabled={save.isPending} onClick={onDone}>{L.ep.cancel}</Button>
      </div>
      <ErrorText error={save.error} />
    </form>
  );
}
