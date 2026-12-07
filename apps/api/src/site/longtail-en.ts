// High-intent English long-tail SEO + GEO pages:
// Hubs (/compare, /solutions, /email-templates), Flagship ActiveCampaign & competitor alternatives,
// Industry verticals (/for/*), Template landing pages (/templates/*), Deep guides (/guides/*),
// and the Free Interactive 0–100 Email Spam Score Checker (/tools/email-spam-checker).
import { EXPLAIN_CSS, costChart } from "./explainers";
import { esc, type Page } from "./layout";
import { compare, INCLUDED } from "./pages2";
import { pricingCards, savingsCalculator } from "./pricing";

const cards = (items: [string, string][]) =>
  `<div class="grid">${items.map(([h, p]) => `<div class="card"><h3>${h}</h3><p>${p}</p></div>`).join("")}</div>`;

const linkCards = (items: [string, string, string][]) =>
  `<div class="grid">${items.map(([href, h, p]) => `<a class="card" href="${href}" style="text-decoration:none"><h3>${esc(h)}</h3><p>${esc(p)}</p></a>`).join("")}</div>`;

const SPAM_TOOL_CSS = `
.sp-wrap{display:grid;gap:20px;margin:18px 0}@media(min-width:880px){.sp-wrap{grid-template-columns:1.1fr .9fr}}
.sp-form{display:grid;gap:12px;background:var(--card);border:1px solid var(--line);border-radius:18px;padding:22px}
.sp-form label{display:block;font-size:13px;font-weight:650;color:var(--fg)}
.sp-form input,.sp-form textarea{width:100%;margin-top:5px;font:inherit;font-size:14px;padding:10px 12px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--fg)}
.sp-form textarea{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12.5px}
.sp-out{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:22px;display:flex;flex-direction:column;justify-content:space-between}
.sp-score{font-size:56px;font-weight:750;letter-spacing:-.04em;line-height:1}
.sp-list{list-style:none;padding:0;margin:14px 0;display:grid;gap:8px;font-size:13.5px}
.sp-list li{padding:9px 12px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--fg)}
`;

const SPAM_TOOL_SCRIPT = `(()=>{
  const f=document.getElementById("sp-f");if(!f)return;
  const sc=document.getElementById("sp-sc"),st=document.getElementById("sp-st"),ls=document.getElementById("sp-ls"),bt=document.getElementById("sp-bt");
  f.addEventListener("submit",async e=>{
    e.preventDefault();bt.disabled=true;bt.textContent="Analyzing…";
    try{
      const fd=new FormData(f);
      const r=await fetch("/api/public/tools/preflight",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({from:fd.get("from")||"",subject:fd.get("subject")||"",html:fd.get("html")||""})});
      const j=await r.json();
      if(!r.ok)throw new Error(j.message||"Check failed");
      sc.textContent=j.score+"/100";
      const hasErr=(j.findings||[]).some(x=>x.severity==="error");
      st.textContent=(!hasErr&&j.score>=80?"Ready for the inbox":"Fixes recommended before sending")+" · "+(j.stats?.html_kb??0)+" KB (Gmail clips at 102 KB) · "+(j.stats?.links??0)+" links · "+(j.stats?.images??0)+" images";
      ls.innerHTML="";
      if(!(j.findings||[]).length){const li=document.createElement("li");li.textContent="✓ Zero spam or formatting issues detected.";ls.appendChild(li);}
      else{for(const x of j.findings){const li=document.createElement("li");li.textContent=(x.severity==="error"?"✕ ":x.severity==="warning"?"! ":"i ")+x.message+" — "+x.fix;ls.appendChild(li);}}
    }catch(err){st.textContent=err.message||"Could not run check";}
    finally{bt.disabled=false;bt.textContent="Run 0–100 Spam Check →";}
  });
})();`;

export const LONGTAIL_EN: Page[] = [
  // ======================== HUBS ========================
  {
    path: "/compare",
    title: "Compare NovaMail vs ActiveCampaign, Klaviyo & More",
    description: "Side-by-side comparisons of NovaMail vs ActiveCampaign, Klaviyo, Mailchimp, Brevo, Kit, Constant Contact, HubSpot, Resend and SendGrid.",
    h1: "Compare NovaMail with legacy email & CRM platforms",
    lead: "Every platform below charges more as your contact list grows or splits marketing and transactional email into separate bills. See how NovaMail compares feature by feature.",
    alternates: { en: "/compare", "pt-BR": "/pt/comparar" },
    priority: 0.85,
    tldr: "NovaMail combines visual branching automations, CRM, signup forms, store recovery and a Resend-compatible transactional API on one bill priced strictly by emails sent ($12/mo for 10k, $25/mo for 30k, $79/mo for 100k) with unlimited contacts on every tier.",
    body: `<section>${savingsCalculator("en")}</section>
<section><h2>Head-to-head platform comparisons</h2>${linkCards([
      ["/activecampaign-alternative", "NovaMail vs ActiveCampaign", "Branching funnels, goals, re-entry, CRM deals & site tracking — without paying $375–$930/mo for contact tiers."],
      ["/klaviyo-alternative", "NovaMail vs Klaviyo", "Shopify & WooCommerce cart recovery, dynamic segments and revenue attribution without automatic profile bill hikes."],
      ["/mailchimp-alternative", "NovaMail vs Mailchimp", "Unlimited contacts across lists, no paying twice for duplicate subscribers, plus built-in transactional API."],
      ["/brevo-alternative", "NovaMail vs Brevo", "CRM, email, SMS & WhatsApp via your own Twilio/Meta account at carrier cost — zero message-credit markups."],
      ["/mailerlite-alternative", "NovaMail vs MailerLite", "All automation triggers, AI funnel builder, sales pipeline and transactional API included from $12/month."],
      ["/constant-contact-alternative", "NovaMail vs Constant Contact", "Modern editor, 1-click DNS setup, visual automations and up to 80% lower monthly cost."],
      ["/convertkit-alternative", "NovaMail vs Kit (ConvertKit)", "Creator newsletters, lead magnets, tag conditions and digital product webhooks without subscriber-count penalties."],
      ["/hubspot-email-alternative", "NovaMail vs HubSpot Marketing", "Contact scoring, Kanban deal pipeline, page-visit triggers and campaigns without $800/mo enterprise contracts."],
      ["/resend-alternative", "NovaMail vs Resend", "Drop-in Resend SDK compatibility plus visual campaigns, funnels and CRM on the exact same plan."],
    ])}</section>`,
  },
  {
    path: "/solutions",
    title: "Email Marketing Solutions by Industry | NovaMail",
    description: "Tailored email marketing, visual automations, CRM and transactional API workflows for Shopify, WooCommerce, SaaS, agencies, creators and real estate.",
    h1: "Email marketing & CRM tailored to how you sell",
    lead: "Whether you run an online store, a B2B SaaS product, a client agency or a local brokerage, NovaMail connects your domain in 1 click and ships ready-made funnels for your exact business model.",
    alternates: { en: "/solutions", "pt-BR": "/pt/solucoes" },
    priority: 0.85,
    body: `<section>${linkCards([
      ["/for/shopify", "For Shopify Stores", "Signed checkout & order webhooks, abandoned-cart recovery with conversion goals, product blocks and exact ROI attribution."],
      ["/for/woocommerce", "For WooCommerce Stores", "Native WordPress REST v3 webhooks, post-purchase cross-sell funnels, VIP customer scoring and transactional receipts."],
      ["/for/saas", "For SaaS & Startups", "Resend-compatible OTP/receipt API + onboarding funnels, trial-to-paid page-visit triggers and Claude/Codex MCP."],
      ["/for/agencies", "For Marketing Agencies", "Up to 100 client sending domains on Scale ($79/mo), role-based team seats, 1-click DNS magic links for clients."],
      ["/for/creators", "For Creators & Courses", "Lead magnet delivery forms, Stripe/Hotmart/Kiwify webhooks, conditional VIP blocks and unlimited newsletter subscribers."],
      ["/for/real-estate", "For Real Estate & Local Services", "Custom CRM fields (budget, neighbourhood), Kanban deal pipeline, business-hours follow-ups and hot-lead alerts."],
    ])}</section>
<section>${pricingCards("en")}</section>`,
  },
  {
    path: "/email-templates",
    title: "30 Ready-Made HTML Email Templates & Builder | NovaMail",
    description: "Browse 30 mobile-ready, dark-mode-tested email templates included in NovaMail: abandoned cart, welcome series, product launches, seasonal sales and receipts.",
    h1: "30 high-converting email templates — ready to send in minutes",
    lead: "Every NovaMail account includes 30 responsive designs tested across Gmail, Apple Mail, Outlook and dark mode. Drag blocks with your mouse, use AI to rewrite copy, or drop in conditional VIP offers.",
    alternates: { en: "/email-templates", "pt-BR": "/pt/modelos" },
    priority: 0.8,
    body: `<section><h2>Popular template categories included on every plan</h2>${cards([
      ["Abandoned Cart & Checkout Recovery", "Dynamic <code>{{cart_items_html}}</code>, <code>{{cart_total}}</code> and 1-click return-to-checkout buttons paired with auto-exit conversion goals."],
      ["Welcome Series & Lead Magnet Delivery", "Deliver guides, discount codes or onboarding checklists the instant a subscriber confirms opt-in."],
      ["Seasonal Sales & Flash Drops", "Black Friday, Cyber Monday, New Year, Valentine's, Mother's Day and VIP early-access layouts."],
      ["Newsletters & Editorial Digests", "Clean single-column and editorial layouts with high text-to-image ratios that stay out of Promotions/Spam."],
      ["Win-Back & Re-engagement", "Automatically target cold subscribers who haven't clicked in 60 days before pruning inactive addresses."],
      ["Transactional Receipts & Alerts", "Order confirmations, shipping updates, invoices and OTP codes ready for <code>POST /emails</code>."],
    ])}</section>
<section><h2>Deep-dive template playbooks</h2>${linkCards([
      ["/templates/abandoned-cart-email", "Abandoned Cart Email Templates & 3-Step Sequence", "Exact subject lines, timing (1h, 24h, 72h), dynamic product blocks and conversion goal setup."],
      ["/templates/welcome-email-series", "Welcome Email Series Templates & Funnel Blueprint", "Turn new signups into first-time buyers with a proven 3-email automated sequence."],
    ])}</section>`,
  },

  // ======================== FLAGSHIP ACTIVECAMPAIGN + COMPETITORS ========================
  {
    path: "/activecampaign-alternative",
    type: "compare",
    priority: 0.95,
    alternates: { en: "/activecampaign-alternative", "pt-BR": "/pt/alternativa-activecampaign" },
    title: "ActiveCampaign Alternative — Same Power, From $12/mo",
    description: "Looking for an ActiveCampaign alternative? Get visual branching funnels, goals, re-entry, CRM deals, site tracking & 1-click migration from $12/mo.",
    h1: "The ActiveCampaign alternative without the contact-tier bill shock",
    lead: "ActiveCampaign is a well-known automation platform that prices its plans by contact count, with some features in higher tiers or add-ons. NovaMail gives you branching funnels, conversion goals, CRM pipeline, site tracking and transactional API on every plan, priced strictly by emails sent.",
    tldr: "NovaMail is a modern ActiveCampaign alternative that includes visual Yes/No and 50/50 split automations, funnel re-entry, conversion exit goals, dynamic send-time segments, conditional email blocks, site page-visit tracking, a Kanban CRM deal pipeline, and a Resend-compatible transactional API on every plan — starting at $12/month for 10,000 emails with unlimited contacts and 1-click API migration from ActiveCampaign.",
    extraCss: EXPLAIN_CSS,
    body: `<section>${savingsCalculator("en")}</section>
<section><h2>NovaMail vs ActiveCampaign: feature-by-feature audit</h2>
<div class="tbl-wrap"><table><thead><tr><th>Capability</th><th>NovaMail (All plans from $12/mo)</th><th>ActiveCampaign</th></tr></thead><tbody>
<tr><th>Pricing model</th><td><strong>By emails sent — unlimited contacts</strong> on Starter ($12), Pro ($25) &amp; Scale ($79)</td><td>By contact count across Starter, Plus, Pro &amp; Enterprise tiers</td></tr>
<tr><th>Visual branching funnels</th><td>✓ Yes/No conditions, 50/50 A/B split, business-hours wait, outbound webhooks</td><td>✓ Included, split actions gated to higher tiers</td></tr>
<tr><th>Funnel re-entry &amp; Conversion Goals</th><td>✓ Repeat triggers + instant goal exit when tag (e.g. <code>purchased</code>) is applied</td><td>✓ Included</td></tr>
<tr><th>AI Prompt-to-Funnel builder</th><td>✓ Describe your goal and generate nodes + templates in one click</td><td>✓ AI automation builder</td></tr>
<tr><th>Dynamic segments &amp; tag exclusions</th><td>✓ Evaluated live at exact send time + 1-click exclude tags (e.g. <code>-purchased</code>)</td><td>✓ Included</td></tr>
<tr><th>Conditional content blocks</th><td>✓ <code>{{#if tag:vip}}...{{else}}...{{/if}}</code> &amp; custom CRM merge fields</td><td>✓ Conditional content</td></tr>
<tr><th>CRM &amp; Kanban Sales Pipeline</th><td>✓ Included on every plan (deals, stages, tasks, weighted forecast, funnel triggers)</td><td>Deal pipeline management is a paid add-on (ActiveCampaign help center, checked December 2026)</td></tr>
<tr><th>Site &amp; Event Tracking</th><td>✓ First-party <code>/t/site.js</code> pixel + <code>POST /contacts/events</code> API</td><td>✓ Site tracking</td></tr>
<tr><th>Transactional Email API</th><td>✓ Included on every plan (Resend-compatible REST API)</td><td>Sold separately through Postmark</td></tr>
<tr><th>SMS &amp; WhatsApp steps</th><td>✓ Bring your own Twilio / Meta Cloud API — zero per-message markup</td><td>Paid SMS/WhatsApp add-on credits</td></tr>
<tr><th>1-Click Domain DNS Setup</th><td>✓ Auto-configures Cloudflare, GoDaddy, Hostinger, DigitalOcean &amp; Porkbun</td><td>Manual DNS setup or third-party flow</td></tr>
<tr><th>Bot-click filtering</th><td>✓ Filters corporate security-scanner clicks + separates Apple privacy opens</td><td>Basic open/click tracking</td></tr>
</tbody></table></div></section>
${costChart("ActiveCampaign")}
<section class="prose"><h2>Migrate from ActiveCampaign in 60 seconds (1-Click API Import)</h2>
<ol>
  <li>Create your NovaMail account and connect your domain in 1 click (<code>mail.yourbrand.com</code>).</li>
  <li>Open <strong>Contacts → 1-Click Migrate → ActiveCampaign</strong> and paste your ActiveCampaign API URL and Key (used once in memory, never stored).</li>
  <li>NovaMail imports all active subscribers, tags and custom fields automatically — leaving unsubscribed and bounced addresses behind.</li>
  <li>Use the <strong>AI Funnel Builder</strong> or our 5 ready-made recipes to recreate your Welcome, Abandoned Cart and Deal Stage automations in minutes.</li>
</ol></section>`,
    faq: [
      ["Can I migrate my contacts, tags and custom fields from ActiveCampaign without CSV files?", "Yes. Paste your ActiveCampaign API URL and API Key into Contacts → 1-Click Migrate. NovaMail pulls active contacts, tags and custom field values directly in memory and skips unsubscribed or bounced addresses."],
      ["Does NovaMail support ActiveCampaign-style automation goals and re-entry?", "Yes. Every funnel supports repeat entry (for recurring cart abandonments or repeat purchases) and an Exit Goal tag (such as 'purchased') that immediately completes the funnel so buyers never get another payment reminder."],
      ["Do I have to pay extra for CRM deals or transactional emails like Postmark?", "No. Kanban deal pipelines, sales tasks, engagement scoring and the Resend-compatible transactional email API are included on Starter ($12/mo), Pro ($25/mo) and Scale ($79/mo)."],
    ],
  },
  compare({
    slug: "klaviyo-alternative",
    byContacts: true,
    name: "Klaviyo",
    kind: "marketing",
    alternates: { en: "/klaviyo-alternative", "pt-BR": "/pt/alternativa-klaviyo" },
    what: "Klaviyo is an e-commerce marketing platform known for its Shopify integration. Its price is set by the number of active profiles: the email plan is about $150/month at 10,000 profiles, $400 at 25,000 and $720 at 50,000 (public pricing, checked December 2026).",
    why: [
      ["No active-profile tax", "Keep 25,000 or 50,000 past buyers in your CRM without moving into a $400–$720/month profile tier."],
      ["Native Shopify, Woo & Stripe revenue", "Signed webhooks sync orders, products and abandoned checkouts with conversion goals and last-click attribution."],
      ["Dynamic send-time segments", "Send flash drops to engaged VIPs and exclude recent buyers (-purchased) at the exact moment of send."],
      ["1-click domain authentication", "Set up SPF, 2048-bit DKIM and DMARC in 1 click so promos avoid spam."],
    ],
    switchHow: `<ol><li>Connect your store in <strong>Stores &amp; Checkouts</strong> (Shopify, WooCommerce or Stripe).</li><li>Verify <code>mail.yourstore.com</code> in 1 click.</li><li>Export opted-in profiles + tags from Klaviyo CSV into Contacts, then activate the built-in Abandoned Cart and Welcome recipes.</li></ol>`,
    faq: [
      ["Does NovaMail recover Shopify abandoned checkouts like Klaviyo?", "Yes. NovaMail receives signed Shopify checkout and order webhooks, inserts dynamic {{cart_items_html}} blocks, and exits the funnel automatically the second the customer completes their purchase."],
      ["How much cheaper is NovaMail than Klaviyo for 25,000 contacts?", "With 25,000 contacts and 30,000 monthly emails, NovaMail Pro is $25/month compared to about $400/month on Klaviyo's email plan (public pricing, checked December 2026)."],
    ],
  }),
  compare({
    slug: "constant-contact-alternative",
    byContacts: true,
    name: "Constant Contact",
    kind: "marketing",
    what: "Constant Contact is a long-running email marketing tool whose plans are priced by the number of contacts.",
    why: [
      ["Modern editor + 30 clean templates", "Fast drag-and-drop blocks, dark-mode preview and AI copywriting."],
      ["Real branching automations", "Go beyond basic autoresponders with Yes/No conditions, engagement scoring and CRM deal pipelines."],
      ["1-click DNS for non-technical teams", "Auto-configure GoDaddy, Cloudflare or Hostinger in 1 click — or send a magic link to your webmaster."],
      ["Priced by emails, not contacts", "Unlimited contacts on every plan starting at $12/month."],
    ],
    switchHow: `<ol><li>Export your active subscribed contacts as CSV from Constant Contact.</li><li>Connect your domain in 1 click inside NovaMail.</li><li>Upload your CSV (tags and custom columns map automatically) and send a preview to your own inbox.</li></ol>`,
    faq: [["Is NovaMail easier to set up than Constant Contact?", "Yes. The 4-step Guided Setup walks non-technical owners through 1-click domain connection, CSV import and sending a real test preview in under 5 minutes."]],
  }),
  compare({
    slug: "convertkit-alternative",
    byContacts: true,
    name: "Kit (ConvertKit)",
    kind: "marketing",
    what: "Kit (formerly ConvertKit) is a newsletter platform for creators. Its free plan covers up to 10,000 subscribers without automations, and paid plans are priced by subscriber count, from $39/month for 1,000 subscribers on Creator (public pricing, checked December 2026).",
    why: [
      ["Unlimited subscribers, automations included", "Grow your list without moving up subscriber tiers. Automations, tags and sequences are on every plan from $12/month."],
      ["Instant lead magnet delivery", "Hosted pages, inline forms and exit-intent popups deliver PDFs, templates or bonus links on signup."],
      ["Tag rules + conditional content", "Show paid-member callouts vs non-buyer pitches inside one newsletter with {{#if tag:member}}."],
      ["Stripe, Hotmart & Kiwify webhooks", "Tag course buyers automatically and stop launch pitch sequences the moment they enroll."],
    ],
    switchHow: `<ol><li>Export active subscribers and tags from Kit as CSV.</li><li>Import into NovaMail Contacts (tags separated by <code>|</code> map automatically).</li><li>Create your lead-magnet form and visual welcome sequence in minutes.</li></ol>`,
    faq: [["Can NovaMail deliver PDF lead magnets like Kit?", "Yes. Every NovaMail signup form has a built-in Lead Magnet URL field that delivers your guide or resource immediately upon confirmation."]],
  }),
  compare({
    slug: "hubspot-email-alternative",
    byContacts: true,
    name: "HubSpot",
    kind: "marketing",
    what: "HubSpot Marketing Hub pairs a CRM with email automation. Professional costs about $800/month billed yearly plus a required one-time $3,000 onboarding fee (HubSpot pricing page, checked December 2026).",
    why: [
      ["Branching workflows without $800/mo", "Visual funnels with page-visit triggers, score conditions, CRM deal creation and outbound webhooks on a $12/mo plan."],
      ["Built-in Kanban CRM & lead scoring", "0–100 engagement + intent scoring, custom fields, deal stages, tasks and weighted revenue forecast."],
      ["Bot-click filtering for B2B", "Corporate firewalls won't pollute your lead scores or trigger false Yes branches."],
      ["Cancel anytime — zero onboarding fee", "Monthly or yearly Stripe billing with a 14-day money-back guarantee."],
    ],
    switchHow: `<ol><li>Export opted-in marketing contacts and deal stages from HubSpot.</li><li>Connect your domain in 1 click and install the 1.5 KB <code>/t/site.js</code> pixel.</li><li>Import contacts + custom fields and launch your B2B nurture funnels.</li></ol>`,
    faq: [["Does NovaMail include a B2B deal pipeline like HubSpot?", "Yes. Every plan includes a drag-and-drop Kanban sales pipeline with custom stages, tasks, deal values and automatic email funnel triggers when deals move or close."]],
  }),

  // ======================== INDUSTRY VERTICALS ========================
  {
    path: "/for/shopify",
    title: "Email Marketing & Cart Recovery for Shopify | NovaMail",
    description: "Recover abandoned Shopify checkouts, insert live store products into campaigns, attribute exact revenue and never pay per customer profile. From $12/mo.",
    h1: "Email marketing for Shopify stores — without the Klaviyo profile tax",
    lead: "Sync orders, checkouts and products via signed Shopify webhooks in two minutes. Recover abandoned carts automatically, stop reminders the instant buyers pay, and keep 100% of your past customers in your CRM at zero per-contact cost.",
    alternates: { en: "/for/shopify", "pt-BR": "/pt/para/ecommerce" },
    priority: 0.85,
    tldr: "NovaMail connects natively to Shopify via signed webhooks to power abandoned-cart recovery with conversion exit goals, dynamic product blocks ({{cart_items_html}}, {{products_html}}), VIP customer segmentation, and last-click revenue attribution from $12/month with unlimited contacts.",
    body: `<section><h2>Everything a Shopify brand needs to turn traffic into repeat orders</h2>${cards([
      ["Abandoned checkout recovery + Goal exit", "Triggers after 60 minutes (configurable), renders exact cart items & photos, and exits immediately when tag <code>purchased</code> lands."],
      ["Exclude recent buyers at send time", "Send weekend promos to your whole list while excluding <code>purchased</code> live at the exact second of dispatch."],
      ["Last-click & open revenue attribution", "See exact dollars earned per campaign and per automation funnel right in your Stores dashboard."],
      ["Popup discount codes with consent proof", "Exit-intent and timed 10%-off popups inside a clean Shadow DOM that never slows down your Shopify theme."],
    ])}</section><section>${savingsCalculator("en")}${pricingCards("en")}</section>`,
    faq: [
      ["Will NovaMail slow down my Shopify storefront?", "No. Order and checkout sync run server-to-server via signed Shopify webhooks, and optional signup popups use an isolated zero-dependency script."],
      ["Does NovaMail respect Shopify 'accepts marketing' checkboxes?", "Yes. By default on Shopify stores, abandoned-cart recovery only emails shoppers who accepted marketing or are already opted-in subscribers."],
    ],
  },
  {
    path: "/for/woocommerce",
    title: "Email Marketing & Automation for WooCommerce | NovaMail",
    description: "Connect WordPress & WooCommerce via REST v3 webhooks. Automate post-purchase cross-sells, win-backs, abandoned carts and transactional receipts.",
    h1: "Email marketing & CRM built for WordPress and WooCommerce",
    lead: "Stop relying on slow WordPress PHP mail plugins that land in spam. Offload both your WooCommerce marketing funnels and order receipts to NovaMail's authenticated AWS SES infrastructure.",
    priority: 0.8,
    body: `<section>${cards([
      ["Signed WP REST API v3 webhooks", "Sync Order Created, Order Updated and Product catalogs in real time without bloated WordPress database tables."],
      ["1-click domain authentication", "Auto-configure Cloudflare, Hostinger or GoDaddy so WooCommerce emails pass SPF, 2048-bit DKIM and DMARC."],
      ["Post-purchase & VIP win-back flows", "Tag first-time buyers vs repeat VIPs and branch follow-ups automatically."],
      ["Transactional API included", "Send instant order confirmations and password resets via REST API on the exact same plan."],
    ])}</section><section>${pricingCards("en")}</section>`,
  },
  {
    path: "/for/saas",
    title: "Email Marketing, Onboarding & API for SaaS | NovaMail",
    description: "Unify SaaS transactional emails (Resend-compatible API) and product-led onboarding funnels, site tracking and B2B CRM deals in one tool.",
    h1: "One email stack for SaaS: Resend-compatible API + onboarding funnels + CRM",
    lead: "Most SaaS teams stitch together Resend or Postmark for OTPs, Customer.io or ActiveCampaign for onboarding, and Pipedrive for sales. NovaMail runs all three on one verified domain from $12/month.",
    alternates: { en: "/for/saas", "pt-BR": "/pt/para/saas-devs" },
    priority: 0.85,
    body: `<section>${cards([
      ["Drop-in Resend SDK compatibility", "Point the official Resend SDK at <code>https://api.novamail.nexaclouds.online</code> with <code>Idempotency-Key</code> support."],
      ["Product event & page-visit triggers", "Fire <code>POST /contacts/events</code> (e.g. <code>trial_started</code>, <code>workspace_created</code>) or track <code>/pricing</code> visits to launch upgrade sequences."],
      ["Auto-exit when Stripe invoice pays", "Connect Stripe webhooks so trialists exit upgrade reminders the instant <code>checkout.session.completed</code> or <code>invoice.paid</code> fires."],
      ["Claude Code & Codex MCP server", "Let your engineering agent draft onboarding templates and funnels over MCP using least-privilege keys."],
    ])}</section><section>${pricingCards("en")}</section>`,
  },
  {
    path: "/for/agencies",
    title: "Email Marketing Platform for Agencies | NovaMail",
    description: "Manage up to 100 client domains on one $79/mo Scale plan, send WhatsApp DNS magic links to client IT teams, and prove ROI with bot-filtered reports.",
    h1: "High-margin email marketing & automation for agencies",
    lead: "Scale includes 100 verified sending domains, 100,000 monthly emails and unlimited contacts for $79/month — with role-based team seats and frictionless client DNS onboarding.",
    alternates: { en: "/for/agencies", "pt-BR": "/pt/para/agencias" },
    priority: 0.8,
    body: `<section>${cards([
      ["Zero DNS back-and-forth with clients", "Generate a 7-day read-only DNS magic link and send it on WhatsApp or Slack to the client's webmaster — no logins shared."],
      ["Up to 100 sending domains", "Starter includes 3 domains, Pro 10, and Scale 100 verified domains with isolated DKIM & bounce envelopes."],
      ["AI Funnel & Copy generation", "Spin up complete client welcome, lead-magnet and cart-recovery funnels in minutes instead of days."],
      ["Team roles & auditability", "Assign Owner, Admin, Editor and Viewer permissions across your agency team."],
    ])}</section><section>${pricingCards("en")}</section>`,
  },
  {
    path: "/for/creators",
    title: "Newsletter & Funnel Platform for Creators | NovaMail",
    description: "Unlimited newsletter subscribers, instant PDF lead magnet forms, conditional paid-member blocks and Stripe/Hotmart/Kiwify course webhooks.",
    h1: "Grow your newsletter to 100,000+ readers without getting punished on price",
    lead: "Creator platforms tax your growth by charging per subscriber. On NovaMail, whether you have 2,000 or 80,000 subscribers, you pay strictly for the emails you actually send.",
    alternates: { en: "/for/creators", "pt-BR": "/pt/para/infoprodutores" },
    priority: 0.8,
    body: `<section>${cards([
      ["Hosted lead-magnet pages & popups", "Capture subscribers and deliver PDFs, Notion templates or bonus videos automatically upon confirmation."],
      ["Course & checkout webhooks", "Native Stripe, Hotmart and Kiwify webhooks tag students on purchase and recover abandoned checkouts."],
      ["Dynamic conditional newsletters", "Write one Friday edition and use <code>{{#unless tag:student}}</code> to show your course pitch only to non-buyers."],
      ["Video-to-GIF in the browser", "Drop a short clip into your email and NovaMail converts it into an inbox-safe looping GIF linked to your full video."],
    ])}</section><section>${savingsCalculator("en")}${pricingCards("en")}</section>`,
  },
  {
    path: "/for/real-estate",
    title: "Email Marketing & CRM for Real Estate | NovaMail",
    description: "Capture buyer/seller leads with custom CRM fields, score hot prospects who view listings, and manage viewings in a Kanban deal pipeline.",
    h1: "Email marketing, listing alerts & Kanban CRM for real estate teams",
    lead: "Follow up on new buyer inquiries automatically during business hours, segment by neighbourhood and budget, and see which leads are clicking listings right now.",
    alternates: { en: "/for/real-estate", "pt-BR": "/pt/para/negocios-locais" },
    priority: 0.75,
    body: `<section>${cards([
      ["Custom intake forms", "Collect City, Property Type, Budget and Timeline directly into custom CRM fields."],
      ["Business-hours automated follow-up", "Queue personal-style email + SMS/WhatsApp touches restricted to Mon–Fri daytime hours."],
      ["Hot-prospect scoring & site pixel", "Spot past clients who suddenly return to your listings page and auto-create a follow-up task for an agent."],
      ["Visual Kanban deal board", "Track New Inquiry → Viewing Scheduled → Offer Made → Closed in one place."],
    ])}</section><section>${pricingCards("en")}</section>`,
  },

  // ======================== TEMPLATES ========================
  {
    path: "/templates/abandoned-cart-email",
    title: "Abandoned Cart Email Templates & 3-Step Flow | NovaMail",
    description: "Copy-tested abandoned cart email templates, timing blueprint (1h, 24h, 72h) and automatic conversion goal exit setup for Shopify, Woo & Stripe.",
    h1: "Abandoned cart email templates that recover 10–18% of lost checkouts",
    lead: "The highest-ROI automation any store can turn on. Use NovaMail's built-in Abandoned Cart template and 3-step funnel recipe with dynamic cart items and instant goal exit.",
    alternates: { en: "/templates/abandoned-cart-email", "pt-BR": "/pt/modelos/carrinho-abandonado" },
    priority: 0.8,
    tldr: "An effective abandoned cart sequence sends 3 emails: Email 1 at 1 hour (helpful customer-service reminder with {{cart_items_html}}), Email 2 at 24 hours (social proof + FAQ objection handling), and Email 3 at 48–72 hours (optional incentive or urgency), configured with an Exit Goal tag ('purchased') so buyers immediately leave the flow.",
    body: `<section><h2>The proven 3-email recovery blueprint (pre-built in NovaMail)</h2>${cards([
      ["Email 1 · Wait 1 hour · Helpful reminder", "Subject: <em>Did something go wrong at checkout, {{first_name}}?</em> — Shows exact items with <code>{{cart_items_html}}</code> and direct <code>{{cart_url}}</code> button. Zero discount needed."],
      ["Email 2 · Wait 24 hours · Trust & guarantees", "Subject: <em>Your items are still saved</em> — Answers shipping/return questions and branches on engagement score."],
      ["Email 3 · Wait 48 hours · 50/50 Incentive test", "Use NovaMail's 50/50 Split node to test free shipping vs 10% off — only for shoppers who haven't clicked yet."],
    ])}</section>
<section class="prose"><h2>Why Conversion Goals matter</h2><p>In basic email tools, customers who buy after Email 1 still receive Email 2 with a 10% coupon — destroying margin and annoying buyers. In NovaMail, setting <strong>Exit Goal: purchased</strong> + <strong>Allow Re-entry: ON</strong> stops the sequence the instant an order webhook arrives, while still allowing the same customer to be recovered if they abandon another cart six months later.</p></section>`,
  },
  {
    path: "/templates/welcome-email-series",
    title: "Welcome Email Series Templates & Blueprint | NovaMail",
    description: "Ready-to-use welcome email templates and 3-step automation sequence to turn new subscribers into engaged customers.",
    h1: "Welcome email series templates: turn new subscribers into buyers",
    lead: "Welcome emails earn 3–4× higher click rates than regular broadcasts because subscriber intent is at its peak. Launch this 3-step visual funnel in under five minutes.",
    alternates: { en: "/templates/welcome-email-series", "pt-BR": "/pt/modelos/boas-vindas" },
    priority: 0.8,
    body: `<section>${cards([
      ["Email 1 · Immediate · Deliver what you promised", "Send the discount code, PDF lead magnet or quick-start guide immediately upon double opt-in confirmation."],
      ["Email 2 · Wait 2 days · Best-sellers & proof", "Share your founder story, top 3 products (<code>{{products_html}}</code>) or strongest customer case study."],
      ["Email 3 · Wait 3 days · Yes/No click branch", "Clicked Email 2? Create a hot lead tag or send a direct offer. Didn't click? Ask one 1-click question to segment their interest."],
    ])}</section>`,
  },

  // ======================== LONG-TAIL GUIDES ========================
  {
    path: "/guides/connect-domain-email-marketing",
    type: "guide",
    priority: 0.85,
    alternates: { en: "/guides/connect-domain-email-marketing", "pt-BR": "/pt/guias/como-conectar-dominio-spf-dkim-dmarc" },
    title: "How to Connect Your Domain for Email Marketing (1-Click)",
    description: "Step-by-step beginner guide: connect Cloudflare, GoDaddy, Hostinger, DigitalOcean or Porkbun in 1 click without affecting Google Workspace or Outlook.",
    h1: "How to connect your domain for email marketing without touching your inbox",
    lead: "Non-technical founders often worry that setting up SPF, DKIM and DMARC will break their company email. Here is how subdomain isolation and 1-click DNS make it completely risk-free.",
    tldr: "To connect a domain safely for email marketing, send from a dedicated subdomain like mail.yourbrand.com (which keeps your root @yourbrand.com Google Workspace or Microsoft 365 MX records untouched) and publish 3 DKIM CNAME records, 1 bounce-subdomain SPF/MX pair, and 1 DMARC TXT record — or use NovaMail's 1-Click Auto-Setup for Cloudflare, GoDaddy, Hostinger, DigitalOcean and Porkbun.",
    howTo: {
      name: "Connect a custom domain for email marketing in 1 click",
      steps: [
        ["Enter your website URL", "Paste your website or email in NovaMail Domains; NovaMail recommends an isolated subdomain like mail.yourbrand.com."],
        ["Detect your DNS provider", "NovaMail queries public nameservers over DNS-over-HTTPS to identify Cloudflare, GoDaddy, Hostinger, Namecheap, Registro.br and more."],
        ["Apply records in 1 click or share link", "Paste a one-time API token for automatic setup (discarded immediately from memory) or send the 7-day read-only WhatsApp link to your webmaster."],
        ["Click Verify & send a test preview", "NovaMail confirms 2048-bit DKIM, SPF and DMARC live so you can send a test email to your own inbox immediately."],
      ],
    },
    body: `<section class="prose"><h2>Why <code>mail.yourbrand.com</code> protects your existing inbox</h2>
<p>Your staff email (Google Workspace, Microsoft 365, Zoho or Fastmail) uses MX records on your root domain (<code>yourbrand.com</code>). When NovaMail sets up <code>mail.yourbrand.com</code>, recipients still see your brand domain and you can set Reply-To to <code>hello@yourbrand.com</code>, while DNS records live on their own clean branch — zero chance of disrupting incoming company mail.</p>
<h2>3 ways to finish setup in NovaMail</h2>
<ul>
  <li><strong>1-Click Auto-Configure:</strong> Supported natively for Cloudflare, GoDaddy, Hostinger, DigitalOcean and Porkbun. Your token is used in memory for a single API batch and never stored.</li>
  <li><strong>BIND Zone Import:</strong> Download a standard <code>.txt</code> zone file and import all 6 records at once in Cloudflare, Route53 or cPanel.</li>
  <li><strong>Webmaster Magic Link:</strong> Generate a signed 7-day read-only page (<code>/d/...</code>) and send it via WhatsApp or email to whoever manages your website.</li>
</ul></section>`,
    faq: [
      ["Will connecting NovaMail affect my Google Workspace or Microsoft 365 emails?", "Never. NovaMail isolates DNS records under a sending subdomain (like mail.yourbrand.com), leaving your root MX and SPF records completely untouched."],
      ["Does NovaMail store my Cloudflare or GoDaddy API token?", "No. Credentials entered into 1-Click Auto-Setup are used solely in Worker memory during that request to create the DNS records and are immediately discarded."],
    ],
  },
  {
    path: "/guides/why-emails-go-to-spam",
    type: "guide",
    priority: 0.85,
    alternates: { en: "/guides/why-emails-go-to-spam", "pt-BR": "/pt/guias/por-que-email-cai-no-spam" },
    title: "Why Emails Go to Spam in 2026 (9 Causes & Fixes) | NovaMail",
    description: "Diagnose the 9 technical, list-hygiene and content reasons marketing emails land in Gmail, Outlook or Yahoo spam — and fix every one.",
    h1: "Why your emails go to spam in 2026 — and how to reach the primary inbox",
    lead: "Inbox placement isn't luck. Gmail, Microsoft and Yahoo score authentication, complaint rates, engagement and HTML structure on every single dispatch.",
    tldr: "Emails land in spam primarily due to missing SPF/DKIM/DMARC alignment, sending from free @gmail.com addresses, spam complaint rates above 0.3% (aim below 0.1%), missing RFC 8058 one-click unsubscribe headers, emailing unengaged or purchased lists, image-only HTML with little text, or public URL shorteners like bit.ly.",
    body: `<section><table><thead><tr><th>Cause</th><th>Why filters penalize it</th><th>Fix</th></tr></thead><tbody>
<tr><th>1. Unauthenticated From domain</th><td>Spoofing risk without aligned 2048-bit DKIM + DMARC</td><td>Verify <code>mail.yourbrand.com</code> via 1-Click DNS</td></tr>
<tr><th>2. Free freemail sender (@gmail/@yahoo)</th><td>Fails DMARC alignment when sent from third-party servers</td><td>Always send from your own domain</td></tr>
<tr><th>3. Missing RFC 8058 unsubscribe</th><td>Subscribers hit "Report Spam" when opting out takes effort</td><td>NovaMail injects signed 1-click headers automatically</td></tr>
<tr><th>4. Purchased or stale lists</th><td>Spam traps + hard bounces (>2–5%) tank domain reputation</td><td>Use double opt-in &amp; sunset cold contacts after 90 days</td></tr>
<tr><th>5. Single giant flyer image</th><td>Image-only emails resemble classic spam campaigns</td><td>Pair visuals with at least 150+ characters of real HTML text</td></tr>
<tr><th>6. Public link shorteners (bit.ly)</th><td>Shared shortener domains are abused by phishers</td><td>Link directly to your own HTTPS domain</td></tr>
<tr><th>7. Shared free-plan IP pools</th><td>Free email plans attract throwaway spam accounts</td><td>Use a paid-only platform with automated 0.3% complaint cutoffs</td></tr>
<tr><th>8. Broken links or >102 KB HTML</th><td>Clips your unsubscribe link in Gmail</td><td>Run NovaMail's <a href="/tools/email-spam-checker">0–100 Spam Score Checker</a> before sending</td></tr>
<tr><th>9. Sending to buyers who just paid</th><td>Triggers annoyance complaints during promos</td><td>Use dynamic send-time <code>exclude_tags: ["purchased"]</code></td></tr>
</tbody></table></section>`,
  },
  {
    path: "/guides/casl-gdpr-pecr-can-spam-compliance",
    type: "guide",
    priority: 0.8,
    title: "Email Marketing Laws: CAN-SPAM, CASL, UK PECR, AU & LGPD",
    description: "Side-by-side 2026 compliance reference comparing US CAN-SPAM, Canada CASL, UK GDPR/PECR, Australia Spam Act 2003 and Brazil LGPD.",
    h1: "Global email marketing laws compared: US, Canada, UK, Australia & Brazil",
    lead: "Selling across borders means respecting the strictest rule on your list. Compare the five major email marketing frameworks in one plain-English matrix.",
    tldr: "While US CAN-SPAM allows commercial email with clear identification, physical address and opt-out within 10 business days, Canada (CASL), the UK (UK GDPR/PECR), Australia (Spam Act 2003) and Brazil (LGPD) require prior opt-in consent (or strictly bounded existing-customer soft opt-in), auditable consent proof, and fast no-login unsubscribes (5 business days in Australia; immediate in NovaMail).",
    body: `<section><div class="tbl-wrap"><table><thead><tr><th>Country &amp; Law</th><th>Prior Opt-In Required?</th><th>Unsubscribe Window</th><th>Key Specific Rule</th></tr></thead><tbody>
<tr><th>United States (<a href="/">CAN-SPAM</a>)</th><td>Opt-out model (though Gmail/ISP filters still demand engagement)</td><td>10 business days</td><td>Accurate From/Subject + valid physical postal address</td></tr>
<tr><th>Canada (<a href="/ca">CASL</a>)</th><td>Yes — Express opt-in (or 24-mo purchase / 6-mo inquiry implied consent)</td><td>10 business days (valid 60 days)</td><td>Burden of proof is on sender to log when &amp; how consent was given</td></tr>
<tr><th>United Kingdom (<a href="/uk">UK GDPR + PECR</a>)</th><td>Yes for individuals (soft opt-in allowed for own similar products)</td><td>Promptly / immediately</td><td>Right to erasure + separate consent for email vs SMS</td></tr>
<tr><th>Australia (<a href="/au">Spam Act 2003</a>)</th><td>Yes — Express or clear inferred consent</td><td>5 business days (no login allowed)</td><td>ACMA heavily fines "log in to unsubscribe" walls</td></tr>
<tr><th>Brazil (<a href="/pt/">LGPD</a>)</th><td>Yes — Consent or legitimate customer relationship with transparency</td><td>Immediate</td><td>Data subject access, portability &amp; deletion within 15 days</td></tr>
</tbody></table></div></section>
<section class="prose"><h2>How one NovaMail setup satisfies all five</h2><p>Enable <strong>Double Opt-In</strong> on your signup forms (records timestamp, IP hash and consent text), keep your physical business address in your template footer, never import purchased lists, and let NovaMail's automatic zero-login RFC 8058 unsubscribe + 1-click GDPR/LGPD erase handle opt-outs instantaneously.</p></section>`,
  },
  {
    path: "/guides/pay-per-email-vs-pay-per-contact",
    type: "guide",
    priority: 0.8,
    title: "Pay-Per-Email vs Pay-Per-Contact Email Pricing (2026)",
    description: "Why contact-based pricing penalizes list growth and how volume-based email pricing saves growing brands 70–90% per year.",
    h1: "Pay-per-email vs pay-per-contact: the real math of email marketing",
    lead: "Most email platforms advertise a cheap entry tier for 500 contacts, knowing your switching costs will be high once your list reaches 10,000 or 50,000 people.",
    tldr: "Pay-per-contact platforms (ActiveCampaign, Klaviyo, Mailchimp, HubSpot) charge a recurring storage fee for every email address in your CRM — including seasonal buyers and unengaged readers. Pay-per-email platforms like NovaMail offer unlimited contacts and charge strictly for actual messages dispatched ($12/mo for 10,000 emails, $25/mo for 30,000, $79/mo for 100,000).",
    body: `<section>${savingsCalculator("en")}</section>
<section class="prose"><h2>Why smart segmentation saves you money on NovaMail</h2>
<p>When you send targeted campaigns — for example, a VIP product drop to your 3,000 hottest subscribers out of a 25,000-person CRM — a contact-based tool still bills you for all 25,000 profiles (~$310–$580/month). On NovaMail, storing all 25,000 profiles in your CRM costs nothing extra, and sending 3,000 targeted emails fits effortlessly inside the $12/month Starter plan.</p></section>`,
  },

  // ======================== INTERACTIVE SPAM CHECKER TOOL ========================
  {
    path: "/tools/email-spam-checker",
    title: "Free Email Spam Score & Clipping Checker | NovaMail",
    description: "Test your subject line, sender address and HTML before sending: get a 0–100 deliverability score, Gmail 102 KB clipping check and link/alt-text audit.",
    h1: "Free 0–100 Email Spam Score & Deliverability Checker",
    lead: "Paste your subject line and HTML below to run the exact pre-send engine built into NovaMail — checking spam-trigger phrasing, freemail sender risks, Gmail 102 KB clipping, URL shorteners, image-to-text ratio and unsubscribe links.",
    alternates: { en: "/tools/email-spam-checker", "pt-BR": "/pt/ferramentas/teste-spam-email" },
    priority: 0.9,
    extraCss: SPAM_TOOL_CSS,
    inlineScript: SPAM_TOOL_SCRIPT,
    tldr: "NovaMail's free Email Spam Checker grades any marketing or transactional email from 0 to 100 across 9 inbox-placement rules: sender domain alignment, ALL-CAPS/spam-trigger subjects, HTML byte weight vs Gmail's 102 KB clipping threshold, plain-text body ratio, public link shorteners, insecure HTTP links, image alt attributes, and unsubscribe link presence.",
    body: `<section><div class="sp-wrap">
<form id="sp-f" class="sp-form">
  <div><label>From address<input name="from" value="Your Brand <hello@mail.yourbrand.com>" placeholder="hello@mail.yourbrand.com"></label></div>
  <div><label>Subject line<input name="subject" value="Your weekend order guide + VIP early access" required placeholder="Write your subject line…"></label></div>
  <div><label>Email HTML (or plain copy)<textarea name="html" rows="8" required><p>Hi {{first_name}},</p>
<p>Here is early access to our new collection before public launch tomorrow. Every order ships within 24 hours from our warehouse.</p>
<p><a href="https://yourbrand.com/collection">Explore the collection</a></p>
<p style="font-size:12px;color:#71717a"><a href="{{unsubscribe_url}}">Unsubscribe</a> · 120 King St W, Toronto</p></textarea></label></div>
  <button id="sp-bt" type="submit" class="btn" style="cursor:pointer;width:fit-content">Run 0–100 Spam Check →</button>
</form>
<div class="sp-out" aria-live="polite">
  <div>
    <small style="text-transform:uppercase;letter-spacing:.07em;font-weight:700;color:var(--mut);font-size:12px">Deliverability Score</small>
    <div id="sp-sc" class="sp-score">100/100</div>
    <p id="sp-st" style="margin:6px 0 0;font-size:14px;color:var(--mut)">Click "Run 0–100 Spam Check" to inspect your email live.</p>
    <ul id="sp-ls" class="sp-list"><li>✓ Checks spam words, ALL CAPS, freemail From, Gmail 102 KB limit, link shorteners, HTTP links, alt text &amp; unsubscribe.</li></ul>
  </div>
  <div style="border-top:1px solid var(--line);padding-top:14px;margin-top:12px">
    <p style="margin:0 0 10px;font-size:13.5px">Want automatic SPF + 2048-bit DKIM + DMARC and dark-mode previews on every send?</p>
    <a class="btn sm" href="/login">Connect domain in 1 click →</a>
  </div>
</div>
</div></section>
<section><h2>Included automatically inside the NovaMail campaign editor</h2>${cards(INCLUDED.slice(0, 6))}</section>`,
    faq: [
      ["What score should I aim for before sending a campaign?", "Aim for 90/100 or higher with zero 'fail' blockers. Fixing a freemail sender (@gmail.com), adding an unsubscribe link and removing public link shorteners typically raises a 55/100 draft straight to 95+."],
      ["Why does Gmail clip emails above 102 KB?", "Gmail truncates HTML bodies larger than 102 KB with '[Message clipped] View entire message', which hides your tracking pixel and footer unsubscribe link — increasing spam complaints."],
    ],
  },
];
