import { useQuery } from "@tanstack/react-query";
import { ArrowRight, CheckCircle2, Circle, Code2, Globe, LayoutTemplate, Sparkles, Users } from "lucide-react";
import { useState } from "react";
import { api, API_BASE } from "../api";
import { lang, num, t } from "../i18n";
import { navigate } from "../nav";
import { Card, CopyButton, PageTitle } from "../ui";

const pt = lang === "pt";

function Meter({ label, used, limit, unlimited }: { label: string; used: number; limit: number; unlimited?: boolean }) {
  const pct = Math.min(100, limit ? (used / limit) * 100 : 0);
  return (
    <Card>
      <div className="text-xs font-medium text-zinc-500">{label}</div>
      <div className="mt-2 flex items-baseline gap-1.5">
        <span className="text-2xl font-semibold tabular-nums tracking-tight">{num(used)}</span>
        <span className="text-sm text-zinc-500">{unlimited ? `· ${t.unlimited}` : `${t.of} ${num(limit)}`}</span>
      </div>
      <div className={`mt-3 h-1.5 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800 ${unlimited ? "hidden" : ""}`}>
        <div className={`h-full rounded-full ${pct > 90 ? "bg-red-500" : "bg-zinc-900 dark:bg-white"}`} style={{ width: `${pct}%` }} />
      </div>
    </Card>
  );
}

function Chart({ data }: { data: { day: string; sent: number; bounced: number }[] }) {
  const days = Array.from({ length: 30 }, (_, i) => new Date(Date.now() - (29 - i) * 86_400_000).toISOString().slice(0, 10));
  const by = new Map(data.map((d) => [d.day, d]));
  const max = Math.max(1, ...data.map((d) => d.sent));
  return (
    <div>
      <div className="flex h-36 items-end gap-[3px]" role="img" aria-label={t.last30}>
        {days.map((d) => {
          const v = by.get(d);
          const h = ((v?.sent ?? 0) / max) * 100;
          return (
            <div key={d} className="group relative flex h-full flex-1 items-end" title={`${d}: ${v?.sent ?? 0} ${t.sent.toLowerCase()}, ${v?.bounced ?? 0} ${t.bounced.toLowerCase()}`}>
              <div className="w-full rounded-sm bg-zinc-900 transition group-hover:opacity-70 dark:bg-zinc-100" style={{ height: `${Math.max(h, v?.sent ? 3 : 1)}%`, opacity: v?.sent ? 1 : 0.12 }} />
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex justify-between text-[11px] text-zinc-500"><span>{days[0]}</span><span>{days[29]}</span></div>
    </div>
  );
}

export function Overview() {
  const [view, setView] = useState<"business" | "dev">("business");
  const me = useQuery({ queryKey: ["me"], queryFn: () => api("/me") });
  const stats = useQuery({ queryKey: ["stats"], queryFn: () => api("/me/stats?days=30") });
  const doms = useQuery({ queryKey: ["domains"], queryFn: () => api("/domains") });
  const tpls = useQuery({ queryKey: ["templates"], queryFn: () => api("/templates") });
  const auds = useQuery({ queryKey: ["audiences"], queryFn: () => api("/audiences") });

  const p = me.data?.plan;
  const u = me.data?.usage;

  const hasVerifiedDomain = (doms.data?.data ?? []).some((d: any) => d.status === "verified");
  const hasTemplate = (tpls.data?.data ?? []).length > 0;
  const hasContacts = (auds.data?.data ?? []).some((a: any) => (a.contacts ?? 0) > 0);
  const hasPlan = p && p.id !== "free";

  const checklist = [
    {
      done: hasTemplate,
      icon: <LayoutTemplate size={16} />,
      title: pt ? "1. Crie seu 1º e-mail (30 modelos prontos ou IA) e receba um teste no seu e-mail" : "1. Design your first email (30 templates or AI) & send a preview to your inbox",
      desc: pt ? "Escolha um modelo pronto ou descreva sua oferta para a IA escrever tudo. Envie até 5 testes/dia para o seu próprio e-mail agora mesmo." : "Pick a ready-made template or let AI write it in seconds. Send up to 5 test previews/day to your own inbox right away.",
      cta: pt ? "Escolher modelo ou usar IA" : "Pick a template or use AI",
      href: "/templates",
    },
    {
      done: hasVerifiedDomain,
      icon: <Globe size={16} />,
      title: pt ? "2. Conecte seu domínio em 1 clique (sem mexer nos seus e-mails atuais)" : "2. Connect your domain in 1 click (keeps your existing inbox untouched)",
      desc: pt ? "Detectamos Cloudflare, GoDaddy, Hostinger, Registro.br e configuramos tudo automaticamente — ou geramos um link pronto para quem cuida do seu site." : "Auto-detects Cloudflare, GoDaddy, Hostinger, Namecheap and configures DNS automatically — or gives you a 1-click link for your web designer.",
      cta: pt ? "Conectar meu domínio" : "Connect my domain",
      href: "/domains",
    },
    {
      done: hasContacts,
      icon: <Users size={16} />,
      title: pt ? "3. Importe seus clientes ou conecte Shopify / WooCommerce" : "3. Import your customer list or connect Shopify / WooCommerce",
      desc: pt ? "Cole sua lista do Excel, suba um CSV ou conecte sua loja para recuperar carrinhos abandonados sozinho." : "Paste from Excel/Google Sheets, upload a CSV, or connect your store to recover abandoned carts automatically.",
      cta: pt ? "Importar contatos" : "Import contacts",
      href: "/contacts",
    },
    {
      done: !!hasPlan,
      icon: <Sparkles size={16} />,
      title: pt ? "4. Ative seu plano e dispare campanhas e funis automáticos" : "4. Activate your plan & launch campaigns and automated funnels",
      desc: pt ? "A partir de US$12/mês para 10.000 e-mails com contatos ilimitados, todos os recursos liberados e garantia de 14 dias." : "From $12/month for 10,000 emails with unlimited contacts, every feature unlocked, and a 14-day money-back guarantee.",
      cta: pt ? "Escolher plano" : "Choose plan",
      href: "/plan",
    },
  ];
  const completedCount = checklist.filter((c) => c.done).length;

  const snippet = pt
    ? `import { Resend } from "resend";

const nova = new Resend(process.env.NOVAMAIL_KEY, { baseUrl: "${API_BASE}" });

await nova.emails.send({
  from: "Sua Loja <oi@mail.sualoja.com.br>",
  to: "cliente@gmail.com",
  subject: "Pedido confirmado",
  html: "<b>Obrigado pela compra!</b>",
});`
    : `import { Resend } from "resend";

const nova = new Resend(process.env.NOVAMAIL_KEY, { baseUrl: "${API_BASE}" });

await nova.emails.send({
  from: "Your Store <hello@mail.yourstore.com>",
  to: "customer@gmail.com",
  subject: "Order confirmed",
  html: "<b>Thank you for your order!</b>",
});`;

  return (
    <>
      <PageTitle
        action={
          <div className="inline-flex rounded-lg border border-zinc-200 p-0.5 text-xs font-semibold dark:border-zinc-800">
            <button
              type="button"
              onClick={() => setView("business")}
              className={`rounded-md px-2.5 py-1 transition ${view === "business" ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900" : "text-zinc-500"}`}
            >
              {pt ? "Passo a passo guiado" : "Guided setup"}
            </button>
            <button
              type="button"
              onClick={() => setView("dev")}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 transition ${view === "dev" ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900" : "text-zinc-500"}`}
            >
              <Code2 size={12} /> {pt ? "API & Devs" : "API & Devs"}
            </button>
          </div>
        }
      >
        {t.overview}
      </PageTitle>

      {p?.id === "free" && (
        <a
          href="/plan"
          onClick={(e) => (e.preventDefault(), navigate("/plan"))}
          className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-zinc-900 px-5 py-4 text-white dark:bg-white dark:text-zinc-900"
        >
          <span>
            <b>{pt ? "Ative seu plano quando estiver pronto para enviar" : "Pick a plan when you're ready to send"}</b> ·{" "}
            {pt ? "a partir de US$12/mês (10.000 e-mails) · contatos ilimitados · garantia de 14 dias" : "from $12/month (10,000 emails) · unlimited contacts · 14-day guarantee"}
          </span>
          <span className="rounded-lg bg-white px-3 py-1.5 text-sm font-semibold text-zinc-900 dark:bg-zinc-900 dark:text-white">
            {pt ? "Ver planos" : "See plans"} →
          </span>
        </a>
      )}

      {view === "business" && completedCount < 4 && (
        <Card
          className="mb-4"
          title={pt ? `Comece sem complicação (${completedCount} de 4 concluídos)` : `Launch in minutes — no coding needed (${completedCount} of 4 complete)`}
        >
          <div className="mb-4 h-2 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
            <div className="h-full rounded-full bg-zinc-900 transition-all dark:bg-white" style={{ width: `${Math.max(8, (completedCount / 4) * 100)}%` }} />
          </div>
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {checklist.map((step, i) => (
              <div key={i} className="flex flex-col justify-between gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 text-zinc-900 dark:text-white">
                    {step.done ? <CheckCircle2 size={18} /> : <Circle size={18} className="text-zinc-300 dark:text-zinc-600" />}
                  </span>
                  <div>
                    <div className={`text-sm font-semibold ${step.done ? "line-through opacity-60" : ""}`}>{step.title}</div>
                    <p className="mt-0.5 text-xs text-zinc-500">{step.desc}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(step.href)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    step.done
                      ? "border border-zinc-200 text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-400"
                      : "bg-zinc-900 text-white hover:opacity-90 dark:bg-white dark:text-zinc-900"
                  }`}
                >
                  {step.cta} <ArrowRight size={12} />
                </button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {p && u && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Meter label={t.today} used={u.today} limit={p.daily} unlimited={p.unlimited} />
          <Meter label={t.thisMonth} used={u.month} limit={p.monthly} unlimited={p.unlimited} />
        </div>
      )}

      <Card title={t.last30} className="mt-4">
        <Chart data={stats.data?.data ?? []} />
      </Card>

      {view === "dev" && (
        <Card title={t.quickstart} className="mt-4" action={<CopyButton value={snippet} />}>
          <p className="mb-3 text-sm text-zinc-500">{t.quickstartHint}</p>
          <pre className="overflow-x-auto rounded-lg bg-zinc-950 p-4 font-mono text-[13px] leading-relaxed text-zinc-100"><code>{snippet}</code></pre>
        </Card>
      )}
    </>
  );
}
