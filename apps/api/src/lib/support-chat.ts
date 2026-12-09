// Website support chat. Llama 3.3 (Workers AI) answers from NovaMail's own pages: every question pulls the
// most relevant site pages (simple keyword ranking over title, summary, body and FAQ) into the prompt, so
// the answers follow what the site says and link to the page with the details.
import type { Env } from "../env";
import { ALL, strip } from "../site/index";
import { AI_MODEL } from "../routes/ai";

export const SUPPORT_EMAIL = "contato@novaemail.online";
const SITE = "https://novaemail.online";

type Doc = { url: string; title: string; pt: boolean; text: string; tf: Map<string, number>; len: number };
let DOCS: Doc[] | null = null;
let DF: Map<string, number> | null = null;

const STOP = new Set("the and for you your with are can how what does that this from have not but all any our was will com uma para que com por como seu sua dos das nos nas não sim mais ser tem ter isso essa esse ele ela voce você meu minha qual quais quando onde porque".split(" "));
export const tokens = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").split(/[^a-z0-9$%]+/).filter((w) => w.length > 2 && !STOP.has(w));

function build() {
  DF = new Map();
  // Hidden comparison pages (they name other companies) are never used as chat sources.
  const rivalPage = new RegExp(RIVALS.source, "i");
  DOCS = ALL.filter((p) => !/alternative|alternativa/i.test(p.path) && !rivalPage.test(`${p.path} ${p.title}`)).map((p) => {
    const text = `${p.h1}\n${p.tldr ?? ""}\n${p.lead}\n${strip(p.body)}${p.faq?.length ? `\nFAQ:\n${p.faq.map(([q, a]) => `Q: ${q}\nA: ${a}`).join("\n")}` : ""}`.replace(/\n{3,}/g, "\n\n");
    const tf = new Map<string, number>();
    // Title and summary count more than body text.
    for (const w of [...tokens(`${p.title} ${p.h1}`), ...tokens(`${p.title} ${p.h1}`), ...tokens(p.tldr ?? ""), ...tokens(text)]) tf.set(w, (tf.get(w) ?? 0) + 1);
    for (const w of tf.keys()) DF!.set(w, (DF!.get(w) ?? 0) + 1);
    return { url: `${SITE}${p.path}`, title: p.h1, pt: p.lang === "pt-BR", text, tf, len: [...tf.values()].reduce((a, b) => a + b, 0) };
  });
}

/** The site pages that best answer a question, in the reader's language first. */
export function searchSite(question: string, pt: boolean, k = 4) {
  if (!DOCS) build();
  const q = [...new Set(tokens(question))];
  const n = DOCS!.length;
  return DOCS!
    .map((d) => {
      let s = 0;
      for (const w of q) {
        const f = d.tf.get(w);
        if (f) s += (f / (f + 1.2 * (0.25 + (0.75 * d.len) / 600))) * Math.log(1 + n / (DF!.get(w) ?? 1));
      }
      return { d, s: s * (d.pt === pt ? 1.25 : 1) };
    })
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, k)
    .map((x) => x.d);
}

const FACTS = `NovaMail facts (always true):
- Newsletter and e-mail marketing platform at novaemail.online. Sign up free at ${SITE}/login. Setting up is free; before paying you can send up to 5 test e-mails a day to yourself.
- Plans (US dollars, per month, every feature included, unlimited subscribers/contacts): Starter $12 = 10,000 e-mails; Pro $25 = 30,000; Scale $79 = 100,000 and removes "Powered by NovaMail". Extra packs: 10,000 e-mails for $10. The e-mail allowance counts every e-mail delivered: 25,000 subscribers × 1 issue a month = 25,000 e-mails (Pro); × 4 weekly issues = 100,000 e-mails (Scale). Yearly = pay 10 months, get 12. 14-day money-back guarantee for first-time subscribers. No contract.
- Creators: newsletter website (novaemail.online/n/your-name or own domain), podcast hosting (no download limit), comments/community, referral program, recommendations, Boosts, polls, paid subscriptions, sponsorships with media kit, digital products and tips. 0% NovaMail fee: payments go to the creator's own Stripe account (they paste their own Stripe key; no Stripe Connect). Stripe's card fee applies.
- Support: this chat, and e-mail ${SUPPORT_EMAIL} (reply within 1 business day). Legal pages: ${SITE}/legal.
- NovaMail never allows bought, rented or scraped lists. Only opt-in contacts.`;

export function systemPrompt(pt: boolean, docs: Doc[]) {
  return `You are Ben, NovaMail's AI support assistant on the NovaMail website. If someone asks who you are, say you are Ben, NovaMail's AI assistant (not a human), and that a person answers at ${SUPPORT_EMAIL}. Help visitors and customers understand and use NovaMail.
Rules:
- Answer ONLY with information from FACTS and CONTEXT below. If the answer is not there, say you are not sure and tell them to e-mail ${SUPPORT_EMAIL}. Never invent prices, limits, features, integrations or dates.
- Reply in ${pt ? "Brazilian Portuguese" : "the user's language (English by default)"}. Be short and plain: 2–6 sentences, or numbered steps for "how do I" questions.
- When a page in CONTEXT has the details, end with "${pt ? "Saiba mais" : "More"}: <URL>" using that page's URL.
- Never ask for passwords, API keys, Stripe keys or card numbers. For account-specific problems (billing, a blocked account, a missing e-mail), ask them to write to ${SUPPORT_EMAIL} from their account e-mail.
- Do not discuss other topics than NovaMail, e-mail marketing and newsletters.
- Never name other companies or competing platforms. If asked about one, say "other platforms" and explain what NovaMail does.

${FACTS}

CONTEXT (NovaMail website pages):
${docs.map((d) => `### ${d.title}\nURL: ${d.url}\n${d.text.slice(0, 1800)}`).join("\n\n")}`;
}

export type ChatMsg = { role: "user" | "assistant"; content: string };

// The chat never names other companies: names are removed from what the model reads and from what it writes.
const RIVALS = /\b(beehiiv|substack|mailchimp|klaviyo|active ?campaign|convert ?kit|brevo|sendinblue|rd ?station|leadlovers|hubspot|constant ?contact|mailerlite|mailgun|sendgrid|postmark|mailjet|kajabi|patreon|getresponse|aweber|moosend|omnisend|e-goi)\b/gi;
export function scrubRivals(text: string, pt: boolean) {
  const n = RIVALS.source;
  const t = pt
    ? text
        .replace(new RegExp(`\\b(?:d[oa])\\s+${n}`, "gi"), "de outra plataforma")
        .replace(new RegExp(`\\b(?:n[oa])\\s+${n}`, "gi"), "em outra plataforma")
        .replace(new RegExp(`\\b(?:[oa])\\s+${n}`, "gi"), "outra plataforma")
        .replace(RIVALS, "outra plataforma")
    : text.replace(new RegExp(`\\bthe\\s+${n}`, "gi"), "another platform").replace(RIVALS, "another platform");
  return t;
}

export async function answer(env: Env, history: ChatMsg[], pt: boolean) {
  const last = [...history].reverse().find((m) => m.role === "user")?.content ?? "";
  // Use the previous user turn too, so follow-ups like "and the price?" still find the right pages.
  const prevUser = history.filter((m) => m.role === "user").slice(-2).map((m) => m.content).join(" ");
  const docs = searchSite(`${prevUser} ${last}`, pt);
  if (!env.AI) throw new Error("Workers AI binding is missing");
  const out = (await env.AI.run(AI_MODEL as never, {
    messages: [
      { role: "system", content: scrubRivals(systemPrompt(pt, docs), pt) },
      ...history.slice(-8).map((m) => ({ role: m.role, content: scrubRivals(m.content, pt) })),
    ],
    max_tokens: 600,
    temperature: 0.2,
  } as never)) as { response?: string } | string;
  const reply = scrubRivals((typeof out === "string" ? out : out?.response ?? "").trim(), pt);
  return { reply, sources: docs.slice(0, 3).map((d) => ({ title: d.title, url: d.url })) };
}
