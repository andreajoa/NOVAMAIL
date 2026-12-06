// Growth tools (phase 3): referral program, recommendations between newsletters, polls & surveys.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Check, Download, ExternalLink, Gift, Plus, Search, Trash2, Vote, X } from "lucide-react";
import { useState } from "react";
import { api } from "../api";
import { date, lang, num } from "../i18n";
import { Button, Card, CopyButton, Empty, ErrorText, Input, PageTitle } from "../ui";

const pt = lang === "pt";
const sel = "h-9 w-full rounded-lg border border-zinc-200 bg-white px-2 text-sm dark:border-zinc-800 dark:bg-zinc-900";
const area = "w-full rounded-lg border border-zinc-200 bg-white p-3 text-sm leading-relaxed dark:border-zinc-800 dark:bg-zinc-950";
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
    <div className="mt-1 text-2xl font-semibold">{value}</div>
  </div>
);

// ---------------------------------------------------------------- referral program

const R = pt
  ? {
      title: "Programa de indicação",
      lead: "Cada assinante ganha um link só dele. Quando um amigo assina por esse link e confirma o e-mail, conta uma indicação. Ao bater a meta, o NovaMail entrega o prêmio sozinho, por e-mail.",
      on: "Programa ligado", off: "Programa desligado", from: "Quem envia os prêmios", fromHint: "Um endereço de um domínio seu já verificado. A confirmação de inscrição do site também passa a sair dele (a indicação só vale depois que o amigo confirma o e-mail, para evitar fraude).",
      fromPh: "Sua marca <news@suamarca.com>", notify: "Avisar o assinante a cada nova indicação (com quanto falta para o próximo prêmio)",
      rewards: "Prêmios", addReward: "Adicionar prêmio", count: "Indicações", name: "Nome do prêmio", namePh: "Ex.: E-book grátis", desc: "Descrição (opcional)",
      kind: "Como entregar", link: "Link (download, página secreta)", code: "Código (cupom de desconto)", manual: "Eu entrego (brinde físico, consultoria…)",
      linkPh: "https://…", codePh: "AMIGO10", save: "Salvar", saved: "Salvo",
      howTitle: "Como colocar o link nas campanhas", howText: "Cole estas etiquetas no texto da campanha. Cada pessoa recebe o próprio link e a própria contagem.",
      tags: { "{{referral_url}}": "link para compartilhar", "{{referral_hub_url}}": "página com o progresso da pessoa", "{{referral_count}}": "quantas indicações ela tem", "{{referral_next_reward}}": "próximo prêmio", "{{referral_next_left}}": "quantas faltam" } as Record<string, string>,
      stats: "Resultados", referrers: "Pessoas que indicaram", confirmed: "Indicações confirmadas", rejected: "Não contaram", top: "Quem mais indicou", pending: "Prêmios para você entregar", done: "Entregue", markDone: "Marcar como entregue", none: "Nenhuma indicação ainda.",
      noForm: "Este site ainda não tem formulário de inscrição.",
    }
  : {
      title: "Referral program",
      lead: "Every subscriber gets a personal link. When a friend subscribes with it and confirms the e-mail, it counts as a referral. At each goal, NovaMail delivers the reward by e-mail automatically.",
      on: "Program on", off: "Program off", from: "Who sends the rewards", fromHint: "An address on one of your verified domains. The website's sign-up confirmation also goes out from it (a referral only counts once the friend confirms the e-mail, to stop fraud).",
      fromPh: "Your brand <news@yourbrand.com>", notify: "Tell the subscriber about each new referral (and how many are left for the next reward)",
      rewards: "Rewards", addReward: "Add reward", count: "Referrals", name: "Reward name", namePh: "E.g. Free e-book", desc: "Description (optional)",
      kind: "How to deliver", link: "Link (download, secret page)", code: "Code (discount coupon)", manual: "I deliver it (merch, a call…)",
      linkPh: "https://…", codePh: "FRIEND10", save: "Save", saved: "Saved",
      howTitle: "How to add the link to campaigns", howText: "Paste these tags in the campaign. Each person gets their own link and count.",
      tags: { "{{referral_url}}": "link to share", "{{referral_hub_url}}": "page with the person's progress", "{{referral_count}}": "how many referrals they have", "{{referral_next_reward}}": "next reward", "{{referral_next_left}}": "how many to go" } as Record<string, string>,
      stats: "Results", referrers: "People who referred", confirmed: "Confirmed referrals", rejected: "Didn't count", top: "Top referrers", pending: "Rewards for you to deliver", done: "Delivered", markDone: "Mark as delivered", none: "No referrals yet.",
      noForm: "This website has no sign-up form yet.",
    };

type Ms = { count: number; name: string; description?: string; kind: "link" | "code" | "manual"; value?: string };

export function ReferralCard({ pub }: { pub: any }) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["referral", pub.id], queryFn: () => api(`/publications/${pub.id}/referral`) });
  if (!q.data) return <Card><ErrorText error={q.error} /></Card>;
  return <ReferralEditor key={q.dataUpdatedAt} pub={pub} data={q.data} onSaved={(d) => qc.setQueryData(["referral", pub.id], d)} />;
}

function ReferralEditor({ pub, data, onSaved }: { pub: any; data: any; onSaved: (d: any) => void }) {
  const [enabled, setEnabled] = useState<boolean>(data.enabled);
  const [from, setFrom] = useState<string>(data.from ?? "");
  const [notify, setNotify] = useState<boolean>(data.notify_each);
  const [ms, setMs] = useState<Ms[]>(data.milestones.length ? data.milestones : [{ count: 3, name: "", kind: "link", value: "" }]);
  const save = useMutation({
    mutationFn: () => api(`/publications/${pub.id}/referral`, { method: "PUT", body: { enabled, from: from || undefined, notify_each: notify, milestones: ms.filter((m) => m.name.trim()).map((m) => ({ ...m, count: Number(m.count), value: m.kind === "manual" ? undefined : m.value })) } }),
    onSuccess: onSaved,
  });
  const fulfill = useMutation({ mutationFn: (r: any) => api(`/publications/${pub.id}/referral/rewards/fulfill`, { body: { email: r.email, milestone: r.milestone } }), onSuccess: onSaved });
  const set = (i: number, p: Partial<Ms>) => setMs(ms.map((m, j) => (j === i ? { ...m, ...p } : m)));
  const pending = (data.rewards as any[]).filter((r) => r.status === "pending");
  return (
    <div className="space-y-5">
      <Card title={<span className="flex items-center gap-2"><Gift size={15} /> {R.title}</span>}>
        <p className="mb-4 text-sm text-zinc-500">{R.lead}</p>
        {!pub.form_id && <p className="mb-4 text-sm text-red-600">{R.noForm}</p>}
        <form className="space-y-4" onSubmit={(e) => (e.preventDefault(), save.mutate())}>
          <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} className="h-4 w-4" /> {enabled ? R.on : R.off}</label>
          <Field label={R.from} hint={R.fromHint}><Input value={from} onChange={(e) => setFrom(e.target.value)} placeholder={R.fromPh} /></Field>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} className="h-4 w-4" /> {R.notify}</label>
          <div>
            <div className="mb-2 text-xs font-medium text-zinc-600 dark:text-zinc-300">{R.rewards}</div>
            <div className="space-y-3">
              {ms.map((m, i) => (
                <div key={i} className="grid gap-2 rounded-xl border border-zinc-200 p-3 sm:grid-cols-[90px_1fr_1fr_auto] dark:border-zinc-800">
                  <Field label={R.count}><Input type="number" min={1} value={m.count} onChange={(e) => set(i, { count: Number(e.target.value) })} /></Field>
                  <Field label={R.name}><Input value={m.name} onChange={(e) => set(i, { name: e.target.value })} placeholder={R.namePh} /></Field>
                  <Field label={R.kind}>
                    <select className={sel} value={m.kind} onChange={(e) => set(i, { kind: e.target.value as Ms["kind"] })}>
                      <option value="link">{R.link}</option>
                      <option value="code">{R.code}</option>
                      <option value="manual">{R.manual}</option>
                    </select>
                  </Field>
                  <button type="button" onClick={() => setMs(ms.filter((_, j) => j !== i))} className="self-end p-2 text-zinc-400 hover:text-red-600" aria-label="remove"><Trash2 size={15} /></button>
                  {m.kind !== "manual" && <div className="sm:col-span-2 sm:col-start-2"><Input value={m.value ?? ""} onChange={(e) => set(i, { value: e.target.value })} placeholder={m.kind === "link" ? R.linkPh : R.codePh} /></div>}
                  <div className="sm:col-span-2 sm:col-start-2"><Input value={m.description ?? ""} onChange={(e) => set(i, { description: e.target.value })} placeholder={R.desc} /></div>
                </div>
              ))}
            </div>
            {ms.length < 10 && <Button type="button" variant="ghost" className="mt-2" onClick={() => setMs([...ms, { count: (ms.at(-1)?.count ?? 0) + 3, name: "", kind: "link", value: "" }])}><Plus size={14} /> {R.addReward}</Button>}
          </div>
          <div className="flex items-center gap-3">
            <Button disabled={save.isPending}>{save.isPending ? "…" : R.save}</Button>
            {save.isSuccess && <span className="flex items-center gap-1 text-sm text-emerald-600"><Check size={14} /> {R.saved}</span>}
          </div>
          <ErrorText error={save.error} />
        </form>
      </Card>

      <Card title={R.howTitle}>
        <p className="mb-3 text-sm text-zinc-500">{R.howText}</p>
        <div className="space-y-2">
          {Object.entries(R.tags).map(([tag, what]) => (
            <div key={tag} className="flex flex-wrap items-center gap-2 text-sm"><code className="rounded bg-zinc-100 px-2 py-1 font-mono text-xs dark:bg-zinc-800">{tag}</code><span className="text-zinc-500">{what}</span><CopyButton value={tag} label={false} /></div>
          ))}
        </div>
      </Card>

      <Card title={R.stats}>
        <div className="grid gap-3 sm:grid-cols-3">
          <Stat label={R.referrers} value={num(data.stats.referrers)} />
          <Stat label={R.confirmed} value={num(data.stats.confirmed)} />
          <Stat label={R.rejected} value={num(data.stats.rejected)} />
        </div>
        {pending.length > 0 && (
          <div className="mt-5">
            <h3 className="mb-2 text-sm font-semibold">{R.pending}</h3>
            <div className="divide-y divide-zinc-100 rounded-xl border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
              {pending.map((r) => (
                <div key={`${r.email}-${r.milestone}`} className="flex flex-wrap items-center gap-3 px-3 py-2 text-sm">
                  <span className="font-medium">{r.email}</span><span className="text-zinc-500">{r.name} · {date(r.created_at)}</span>
                  <Button variant="ghost" className="ml-auto" disabled={fulfill.isPending} onClick={() => fulfill.mutate(r)}><Check size={14} /> {R.markDone}</Button>
                </div>
              ))}
            </div>
          </div>
        )}
        <h3 className="mb-2 mt-5 text-sm font-semibold">{R.top}</h3>
        {data.top.length ? (
          <ol className="divide-y divide-zinc-100 rounded-xl border border-zinc-200 text-sm dark:divide-zinc-800 dark:border-zinc-800">
            {data.top.map((t: any, i: number) => <li key={t.email} className="flex items-center gap-3 px-3 py-2"><span className="w-5 text-zinc-400">{i + 1}</span><span className="font-medium">{t.email}</span><span className="ml-auto font-semibold">{num(t.count)}</span></li>)}
          </ol>
        ) : <p className="text-sm text-zinc-500">{R.none}</p>}
      </Card>
    </div>
  );
}

// ---------------------------------------------------------------- recommendations

const C = pt
  ? {
      title: "Recomendações", lead: "Indique outras newsletters do NovaMail (suas ou de parceiros). Elas aparecem no seu site e logo depois que alguém assina a sua, com 1 clique para assinar também. Quem recomenda você manda leitores para cá.",
      add: "Adicionar", target: "Link do site da newsletter", targetPh: "novaemail.online/n/nome ou o domínio dela", blurb: "Por que você recomenda (opcional)", blurbPh: "Ex.: A melhor dica de design toda sexta",
      search: "Procurar newsletters no NovaMail", searchPh: "Nome ou assunto", recommend: "Recomendar", already: "Já recomendada", yours: "sua",
      mine: "Você recomenda", none: "Você ainda não recomenda nenhuma newsletter.", sent: (c: number, p: number) => `${c} assinaram por você${p ? ` · ${p} aguardando confirmar` : ""}`, remove: "Tirar",
      received: "Quem recomenda você", noneReceived: "Nenhuma newsletter recomenda a sua ainda.", got: (n: number) => `${n} assinantes vieram daqui`,
    }
  : {
      title: "Recommendations", lead: "Recommend other NovaMail newsletters (yours or partners'). They show on your website and right after someone subscribes to yours, with 1 click to subscribe too. Whoever recommends you sends readers here.",
      add: "Add", target: "Newsletter website link", targetPh: "novaemail.online/n/name or its own domain", blurb: "Why you recommend it (optional)", blurbPh: "E.g. The best design tip every Friday",
      search: "Find newsletters on NovaMail", searchPh: "Name or topic", recommend: "Recommend", already: "Recommended", yours: "yours",
      mine: "You recommend", none: "You don't recommend any newsletter yet.", sent: (c: number, p: number) => `${c} subscribed through you${p ? ` · ${p} waiting to confirm` : ""}`, remove: "Remove",
      received: "Who recommends you", noneReceived: "No newsletter recommends yours yet.", got: (n: number) => `${n} subscribers came from here`,
    };

export function RecommendationsCard({ pub }: { pub: any }) {
  const qc = useQueryClient();
  const key = ["recs", pub.id];
  const q = useQuery({ queryKey: key, queryFn: () => api(`/publications/${pub.id}/recommendations`) });
  const [target, setTarget] = useState("");
  const [blurb, setBlurb] = useState("");
  const [term, setTerm] = useState("");
  const dir = useQuery({ queryKey: ["recs-dir", pub.id, term], queryFn: () => api(`/publications/${pub.id}/recommendations/directory?q=${encodeURIComponent(term)}`) });
  const done = (d: any) => (qc.setQueryData(key, d), qc.invalidateQueries({ queryKey: ["recs-dir", pub.id] }));
  const add = useMutation({ mutationFn: (t: string) => api(`/publications/${pub.id}/recommendations`, { body: { target: t, blurb: blurb || undefined } }), onSuccess: (d) => (setTarget(""), setBlurb(""), done(d)) });
  const del = useMutation({ mutationFn: (id: string) => api(`/publications/${pub.id}/recommendations/${id}`, { method: "DELETE" }), onSuccess: done });
  const rows: any[] = q.data?.data ?? [];
  const received: any[] = q.data?.received ?? [];
  return (
    <div className="space-y-5">
      <Card title={C.title}>
        <p className="mb-4 text-sm text-zinc-500">{C.lead}</p>
        <form className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]" onSubmit={(e) => (e.preventDefault(), add.mutate(target))}>
          <Field label={C.target}><Input required value={target} onChange={(e) => setTarget(e.target.value)} placeholder={C.targetPh} /></Field>
          <Field label={C.blurb}><Input value={blurb} onChange={(e) => setBlurb(e.target.value)} placeholder={C.blurbPh} maxLength={200} /></Field>
          <Button className="self-end" disabled={add.isPending}><Plus size={14} /> {C.add}</Button>
        </form>
        <ErrorText error={add.error ?? del.error} />
        <h3 className="mb-2 mt-6 text-sm font-semibold">{C.mine}</h3>
        {rows.length ? (
          <div className="divide-y divide-zinc-100 rounded-xl border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
            {rows.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center gap-3 px-3 py-2.5">
                {r.publication.logo_url && <img src={r.publication.logo_url} alt="" className="h-9 w-9 rounded-lg object-cover" />}
                <div className="min-w-0">
                  <a href={r.publication.url + "/"} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-sm font-semibold">{r.publication.name} <ExternalLink size={12} /></a>
                  <div className="text-xs text-zinc-500">{r.blurb || r.publication.tagline} · {C.sent(r.signups.confirmed, r.signups.pending)}</div>
                </div>
                <Button variant="ghost" className="ml-auto" disabled={del.isPending} onClick={() => del.mutate(r.id)}><X size={14} /> {C.remove}</Button>
              </div>
            ))}
          </div>
        ) : <p className="text-sm text-zinc-500">{C.none}</p>}
      </Card>

      <Card title={<span className="flex items-center gap-2"><Search size={15} /> {C.search}</span>}>
        <Input value={term} onChange={(e) => setTerm(e.target.value)} placeholder={C.searchPh} className="mb-3" />
        <div className="grid gap-2 sm:grid-cols-2">
          {(dir.data?.data ?? []).map((p: any) => (
            <div key={p.id} className="flex items-center gap-3 rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
              {p.logo_url && <img src={p.logo_url} alt="" className="h-9 w-9 rounded-lg object-cover" />}
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold">{p.name}{p.own && <span className="ml-1 text-xs font-normal text-zinc-500">({C.yours})</span>}</div>
                <div className="truncate text-xs text-zinc-500">{p.tagline}</div>
              </div>
              {p.recommended ? <span className="ml-auto text-xs text-emerald-600">{C.already}</span> : <Button variant="ghost" className="ml-auto" disabled={add.isPending} onClick={() => add.mutate(p.url)}>{C.recommend}</Button>}
            </div>
          ))}
        </div>
      </Card>

      <Card title={C.received}>
        {received.length ? (
          <div className="divide-y divide-zinc-100 rounded-xl border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
            {received.map((r) => <div key={r.publication.id} className="flex items-center gap-3 px-3 py-2 text-sm"><a href={r.publication.url + "/"} target="_blank" rel="noreferrer" className="font-medium">{r.publication.name}</a><span className="ml-auto text-zinc-500">{C.got(r.signups)}</span></div>)}
          </div>
        ) : <p className="text-sm text-zinc-500">{C.noneReceived}</p>}
      </Card>
    </div>
  );
}

// ---------------------------------------------------------------- polls & surveys

const P = pt
  ? {
      title: "Enquetes", lead: "Pergunte e o leitor responde com 1 clique, direto no e-mail. Cada resposta vira uma etiqueta no contato, para você mandar a campanha certa para cada grupo.",
      new: "Nova enquete", back: "Enquetes", name: "Título", namePh: "Ex.: Sobre o que escrevo na próxima?", site: "Visual do site (opcional)", none: "Sem site (visual neutro)",
      q: "Pergunta", qPh: "Ex.: Qual assunto você prefere?", choice: "Escolha uma opção", text: "Resposta escrita", opt: "Opção", addOpt: "+ opção", addQ: "Adicionar pergunta", required: "Obrigatória",
      thanks: "Mensagem depois de responder (opcional)", tag: "Etiquetar quem responde (para segmentar)", results: "Mostrar o resultado para quem respondeu", create: "Criar enquete", save: "Salvar",
      empty: "Nenhuma enquete ainda.", answers: (n: number) => `${n} ${n === 1 ? "resposta" : "respostas"}`, open: "Aberta", closed: "Encerrada", close: "Encerrar", reopen: "Reabrir", del: "Excluir",
      use: "Como usar", useText: "Cole esta etiqueta no texto da campanha. A primeira pergunta aparece no e-mail com botões; as outras abrem numa página.", share: "Ou compartilhe o link (site, Instagram, WhatsApp):",
      csv: "Baixar respostas (planilha)", tagLabel: "etiqueta", latest: "Últimas respostas", poll: "enquete", survey: "pesquisa",
    }
  : {
      title: "Polls", lead: "Ask, and readers answer in 1 click right in the e-mail. Every answer becomes a tag on the contact, so you can send the right campaign to each group.",
      new: "New poll", back: "Polls", name: "Title", namePh: "E.g. What should I write about next?", site: "Website look (optional)", none: "No website (neutral look)",
      q: "Question", qPh: "E.g. Which topic do you prefer?", choice: "Pick one option", text: "Written answer", opt: "Option", addOpt: "+ option", addQ: "Add question", required: "Required",
      thanks: "Message after answering (optional)", tag: "Tag people who answer (for segments)", results: "Show results to people who answered", create: "Create poll", save: "Save",
      empty: "No polls yet.", answers: (n: number) => `${n} ${n === 1 ? "answer" : "answers"}`, open: "Open", closed: "Closed", close: "Close", reopen: "Reopen", del: "Delete",
      use: "How to use", useText: "Paste this tag in the campaign. The first question shows in the e-mail with buttons; the rest open on a page.", share: "Or share the link (website, Instagram, WhatsApp):",
      csv: "Download answers (spreadsheet)", tagLabel: "tag", latest: "Latest answers", poll: "poll", survey: "survey",
    };

type Q = { type: "choice" | "text"; label: string; options: string[]; required?: boolean };

function PollEditor({ onDone }: { onDone: (id: string) => void }) {
  const pubs = useQuery({ queryKey: ["publications"], queryFn: () => api("/publications") });
  const [title, setTitle] = useState("");
  const [pubId, setPubId] = useState("");
  const [thanks, setThanks] = useState("");
  const [tag, setTag] = useState(true);
  const [show, setShow] = useState(true);
  const [qs, setQs] = useState<Q[]>([{ type: "choice", label: "", options: ["", ""] }]);
  const setQ = (i: number, p: Partial<Q>) => setQs(qs.map((q, j) => (j === i ? { ...q, ...p } : q)));
  const create = useMutation({
    mutationFn: () => api("/polls", { body: { title, publication_id: pubId || undefined, thank_you: thanks || undefined, tag_voters: tag, show_results: show, questions: qs.map((q) => ({ type: q.type, label: q.label, required: q.required, ...(q.type === "choice" ? { options: q.options.filter((o) => o.trim()) } : {}) })) } }),
    onSuccess: (r) => onDone(r.id),
  });
  return (
    <Card title={P.new}>
      <form className="space-y-4" onSubmit={(e) => (e.preventDefault(), create.mutate())}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={P.name}><Input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder={P.namePh} maxLength={200} /></Field>
          <Field label={P.site}>
            <select className={sel} value={pubId} onChange={(e) => setPubId(e.target.value)}>
              <option value="">{P.none}</option>
              {(pubs.data?.data ?? []).map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </Field>
        </div>
        {qs.map((q, i) => (
          <div key={i} className="space-y-2 rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
            <div className="grid gap-2 sm:grid-cols-[1fr_200px_auto]">
              <Field label={`${P.q} ${i + 1}`}><Input required value={q.label} onChange={(e) => setQ(i, { label: e.target.value })} placeholder={P.qPh} /></Field>
              <Field label=" ">
                <select className={sel} value={q.type} onChange={(e) => setQ(i, { type: e.target.value as Q["type"] })}>
                  <option value="choice">{P.choice}</option>
                  <option value="text">{P.text}</option>
                </select>
              </Field>
              {qs.length > 1 && <button type="button" onClick={() => setQs(qs.filter((_, j) => j !== i))} className="self-end p-2 text-zinc-400 hover:text-red-600" aria-label="remove"><Trash2 size={15} /></button>}
            </div>
            {q.type === "choice" && (
              <div className="grid gap-2 sm:grid-cols-2">
                {q.options.map((o, k) => <Input key={k} value={o} onChange={(e) => setQ(i, { options: q.options.map((x, z) => (z === k ? e.target.value : x)) })} placeholder={`${P.opt} ${k + 1}`} maxLength={120} />)}
                {q.options.length < 10 && <button type="button" className="text-left text-xs font-medium text-zinc-500" onClick={() => setQ(i, { options: [...q.options, ""] })}>{P.addOpt}</button>}
              </div>
            )}
            <label className="flex items-center gap-2 text-xs text-zinc-500"><input type="checkbox" checked={!!q.required} onChange={(e) => setQ(i, { required: e.target.checked })} /> {P.required}</label>
          </div>
        ))}
        {qs.length < 10 && <Button type="button" variant="ghost" onClick={() => setQs([...qs, { type: "choice", label: "", options: ["", ""] }])}><Plus size={14} /> {P.addQ}</Button>}
        <Field label={P.thanks}><textarea className={area} rows={2} value={thanks} onChange={(e) => setThanks(e.target.value)} maxLength={300} /></Field>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={tag} onChange={(e) => setTag(e.target.checked)} /> {P.tag}</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> {P.results}</label>
        <Button disabled={create.isPending}>{create.isPending ? "…" : P.create}</Button>
        <ErrorText error={create.error} />
      </form>
    </Card>
  );
}

function PollView({ id, onBack }: { id: string; onBack: () => void }) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["poll", id], queryFn: () => api(`/polls/${id}`), refetchInterval: 30000 });
  const patch = useMutation({ mutationFn: (b: any) => api(`/polls/${id}`, { method: "PATCH", body: b }), onSuccess: (d) => (qc.setQueryData(["poll", id], d), qc.invalidateQueries({ queryKey: ["polls"] })) });
  const del = useMutation({ mutationFn: () => api(`/polls/${id}`, { method: "DELETE" }), onSuccess: () => (qc.invalidateQueries({ queryKey: ["polls"] }), onBack()) });
  const csv = useMutation({
    mutationFn: async () => {
      // Same-origin session cookie, like every dashboard call.
      const r = await fetch(`/api/polls/${id}/responses?format=csv`, { credentials: "same-origin", headers: { "x-novamail-client": "dashboard" } });
      if (!r.ok) throw new Error(`${r.status}`);
      const url = URL.createObjectURL(await r.blob());
      const a = document.createElement("a");
      a.href = url;
      a.download = `${id}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    },
  });
  const p = q.data;
  if (!p) return <Card><ErrorText error={q.error} /></Card>;
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <button onClick={onBack} className="flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-900 dark:hover:text-white"><ArrowLeft size={15} /> {P.back}</button>
        <h1 className="text-xl font-semibold">{p.title}</h1>
        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${p.status === "open" ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300" : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800"}`}>{p.status === "open" ? P.open : P.closed}</span>
        <div className="ml-auto flex gap-2">
          <Button variant="ghost" disabled={patch.isPending} onClick={() => patch.mutate({ status: p.status === "open" ? "closed" : "open" })}>{p.status === "open" ? P.close : P.reopen}</Button>
          <Button variant="danger" disabled={del.isPending} onClick={() => confirm(`${P.del}?`) && del.mutate()}><Trash2 size={14} /></Button>
        </div>
      </div>
      <div className="space-y-5">
        <Card title={P.use}>
          <p className="mb-3 text-sm text-zinc-500">{P.useText}</p>
          <div className="flex flex-wrap items-center gap-2"><code className="rounded bg-zinc-100 px-2 py-1 font-mono text-sm dark:bg-zinc-800">{p.merge_tag}</code><CopyButton value={p.merge_tag} /></div>
          <p className="mb-2 mt-4 text-sm text-zinc-500">{P.share}</p>
          <div className="flex flex-wrap items-center gap-2"><a href={p.url} target="_blank" rel="noreferrer" className="flex items-center gap-1 break-all font-mono text-xs">{p.url} <ExternalLink size={12} /></a><CopyButton value={p.url} label={false} /></div>
        </Card>
        <Card title={P.answers(p.responses)} action={<Button variant="ghost" disabled={csv.isPending} onClick={() => csv.mutate()}><Download size={14} /> {P.csv}</Button>}>
          <ErrorText error={csv.error} />
          <div className="space-y-6">
            {p.results.map((r: any) => (
              <div key={r.id}>
                <h3 className="mb-2 text-sm font-semibold">{r.label} <span className="font-normal text-zinc-500">· {P.answers(r.total)}</span></h3>
                {r.type === "choice" ? (
                  <div className="space-y-2">
                    {r.options.map((o: any) => (
                      <div key={o.label}>
                        <div className="mb-1 flex items-center gap-2 text-sm"><span>{o.label}</span>{o.tag && <code className="rounded bg-zinc-100 px-1.5 text-[10px] text-zinc-500 dark:bg-zinc-800" title={P.tagLabel}>{o.tag}</code>}<span className="ml-auto font-semibold">{o.percent}%</span><span className="w-12 text-right text-xs text-zinc-500">{num(o.count)}</span></div>
                        <div className="h-2.5 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800"><div className="h-full rounded-full bg-zinc-900 dark:bg-white" style={{ width: `${o.percent}%` }} /></div>
                      </div>
                    ))}
                  </div>
                ) : r.answers.length ? (
                  <ul className="divide-y divide-zinc-100 rounded-xl border border-zinc-200 text-sm dark:divide-zinc-800 dark:border-zinc-800">
                    {r.answers.map((a: any, i: number) => <li key={i} className="px-3 py-2"><p className="whitespace-pre-wrap">{a.text}</p><span className="text-xs text-zinc-500">{a.email ?? "site"} · {date(a.at)}</span></li>)}
                  </ul>
                ) : <p className="text-sm text-zinc-500">—</p>}
              </div>
            ))}
          </div>
        </Card>
      </div>
    </>
  );
}

export function Polls() {
  const q = useQuery({ queryKey: ["polls"], queryFn: () => api("/polls") });
  const [open, setOpen] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  if (open) return <PollView id={open} onBack={() => setOpen(null)} />;
  const rows: any[] = q.data?.data ?? [];
  return (
    <>
      <PageTitle action={!creating && <Button onClick={() => setCreating(true)}><Plus size={14} /> {P.new}</Button>}>{P.title}</PageTitle>
      <p className="-mt-3 mb-5 max-w-2xl text-sm text-zinc-500">{P.lead}</p>
      {creating && <div className="mb-5"><PollEditor onDone={(id) => (setCreating(false), setOpen(id))} /></div>}
      <Card>
        {rows.length ? (
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {rows.map((p) => (
              <button key={p.id} onClick={() => setOpen(p.id)} className="flex w-full items-center gap-3 px-1 py-3 text-left">
                <Vote size={16} className="text-zinc-400" />
                <div className="min-w-0"><div className="truncate text-sm font-semibold">{p.title}</div><div className="text-xs text-zinc-500">{p.kind === "survey" ? P.survey : P.poll} · {date(p.created_at)}</div></div>
                <span className="ml-auto text-sm text-zinc-500">{P.answers(p.responses)}</span>
                <span className={`rounded-full px-2 py-0.5 text-xs ${p.status === "open" ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300" : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800"}`}>{p.status === "open" ? P.open : P.closed}</span>
              </button>
            ))}
          </div>
        ) : <Empty>{P.empty}</Empty>}
        <ErrorText error={q.error} />
      </Card>
    </>
  );
}
