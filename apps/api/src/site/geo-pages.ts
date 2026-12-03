// Regional landing pages for Canada (/ca), United Kingdom (/uk) and Australia (/au),
// complementing United States (/) and Brazil (/pt/) with local anti-spam compliance,
// DNS provider guidance, and cost-vs-contact-tier math.
import { type Page } from "./layout";
import { pricingCards, savingsCalculator } from "./pricing";

const FIVE_COUNTRY_ALT = {
  en: "/",
  "en-US": "/",
  "en-CA": "/ca",
  "en-GB": "/uk",
  "en-AU": "/au",
  "pt-BR": "/pt/",
};

export const GEO_PAGES: Page[] = [
  {
    path: "/ca",
    lang: "en-CA",
    priority: 0.9,
    alternates: FIVE_COUNTRY_ALT,
    title: "Email Marketing Platform for Canada (CASL Ready) | NovaMail",
    description: "CASL-ready email marketing, visual automations & CRM for Canadian businesses. Unlimited contacts, 1-click DNS setup & Shopify sync — from $12 USD/month.",
    h1: "Email marketing & CRM for Canadian businesses — CASL ready out of the box",
    lead: "Grow your Canadian customer list without paying per contact. Connect Cloudflare, GoDaddy or Porkbun in 1 click, log CASL express consent automatically, and run ActiveCampaign-grade automations from $12 USD/month.",
    tldr: "NovaMail gives Canadian businesses an all-in-one email marketing, visual automation, CRM and Resend-compatible transactional API platform with built-in CASL compliance (express double opt-in proof, timestamped IP consent records, physical mailing address footer, and instant RFC 8058 one-click unsubscribe) starting at $12 USD/month for 10,000 emails and unlimited contacts.",
    body: `<section><h2>Built for Canada's Anti-Spam Legislation (CASL)</h2>
<div class="tbl-wrap"><table><thead><tr><th>CASL Requirement</th><th>What Canadian senders must prove</th><th>How NovaMail automates it</th></tr></thead><tbody>
<tr><th>Express &amp; implied consent</th><td>Proof of opt-in (date, time, form source &amp; wording) before sending commercial electronic messages (CEMs)</td><td>Double opt-in forms &amp; popups store timestamped consent records, source URL and exact consent copy per subscriber</td></tr>
<tr><th>Clear sender identification</th><td>Valid business name, mailing address and contact method in every CEM</td><td>Reusable brand footer templates keep your Canadian postal address and sender identity on every campaign and funnel step</td></tr>
<tr><th>Working unsubscribe mechanism</th><td>Must stay valid for 60 days and be processed without delay (max 10 business days by law)</td><td>Instant suppression in under 1 second via visible footer link + RFC 8058 one-click Gmail/Yahoo header</td></tr>
<tr><th>Bilingual EN / FR audiences</th><td>Serve English and French subscribers cleanly from one CRM</td><td>Tag or custom-field language segments + AI block translation into Canadian French in one click</td></tr>
</tbody></table></div></section>
<section><h2>1-click domain setup for Canadian registrars</h2>
<div class="grid">
  <div class="card"><h3>Cloudflare, GoDaddy &amp; Porkbun</h3><p>Paste your domain (e.g. <code>yourshop.ca</code>) and NovaMail configures <code>mail.yourshop.ca</code> with SPF, 2048-bit DKIM and DMARC in 1 click — leaving your Google Workspace or Microsoft 365 inbox untouched.</p></div>
  <div class="card"><h3>Hover, Rebel.ca &amp; Namecheap</h3><p>Automatic DNS host detection gives you exact copy-paste records or a 7-day read-only link to forward to your developer or agency.</p></div>
  <div class="card"><h3>Shopify &amp; Stripe Canada</h3><p>Recover abandoned carts in CAD, sync customer tags, exit recovery funnels the instant an order clears, and track exact revenue per email.</p></div>
</div></section>
<section><h2>Why Canadian stores &amp; agencies switch from ActiveCampaign &amp; Klaviyo</h2>
${savingsCalculator("en")}
${pricingCards("en")}</section>`,
    faq: [
      ["Is NovaMail compliant with Canada's CASL?", "Yes. NovaMail provides double opt-in signup forms, unchecked SMS consent boxes, timestamped consent logs, mandatory one-click unsubscribe headers (processed immediately, well inside CASL's 10-business-day rule) and customizable postal-address footers."],
      ["How are Canadian customers billed?", "Plans are billed in USD via Stripe ($12 Starter for 10,000 emails, $25 Pro for 30,000, $79 Scale for 100,000; yearly billing = pay 10 months, get 12) with unlimited contacts on every tier."],
      ["Can I send in both English and French to my Canadian list?", "Yes. Store a preferred language tag or custom field on each contact, segment dynamically at send time, or use conditional blocks like {{#if tag:lang-fr}} directly inside one template."],
      ["Can I migrate my contacts from ActiveCampaign or Mailchimp?", "Yes. Use 1-Click Migrate in Contacts to import active subscribers, tags and custom fields via API while automatically skipping unsubscribed or bounced addresses."],
    ],
  },
  {
    path: "/uk",
    lang: "en-GB",
    priority: 0.9,
    alternates: FIVE_COUNTRY_ALT,
    title: "Email Marketing Platform UK (UK GDPR & PECR) | NovaMail",
    description: "UK GDPR & PECR compliant email marketing, visual automations and CRM. Unlimited contacts, 1-click DNS setup & Shopify/WooCommerce sync from $12/month.",
    h1: "Email marketing & CRM for UK businesses — UK GDPR & PECR compliant",
    lead: "Stop paying bloated contact-tier bills as your subscriber list grows. Connect your .co.uk or .uk domain in 1 click, honour PECR & UK GDPR rules automatically, and run full visual automations from $12/month.",
    tldr: "NovaMail is an email marketing, visual automation, CRM and transactional API platform serving UK businesses with built-in UK GDPR and PECR safeguards — including granular double opt-in logs, soft opt-in customer tagging for e-commerce, one-click right-to-erasure deletion, bot-filtered click analytics, and unlimited contacts starting at $12/month.",
    body: `<section><h2>Built for UK GDPR &amp; PECR rules</h2>
<div class="tbl-wrap"><table><thead><tr><th>UK Regulation</th><th>ICO / PECR expectation</th><th>How NovaMail handles it</th></tr></thead><tbody>
<tr><th>PECR Reg. 22 consent</th><td>Freely given, specific opt-in for individual subscribers (or documented soft opt-in for existing buyers)</td><td>Hosted &amp; popup forms record timestamped consent proof; Shopify/WooCommerce sync separates marketing-consented buyers from order-only emails</td></tr>
<tr><th>UK GDPR Right to Erasure</th><td>Delete all personal data of a contact upon request without losing aggregate compliance safety</td><td>1-click GDPR Erase wipes profile, notes, custom fields and timeline across every list</td></tr>
<tr><th>Corporate vs individual lists</th><td>Segment B2B corporate subscribers cleanly with instant opt-out</td><td>Dynamic send-time segments + instant RFC 8058 one-click unsubscribe and global suppression</td></tr>
<tr><th>Honest UK B2B analytics</th><td>Corporate Mimecast/Barracuda gateways click every link automatically</td><td>NovaMail filters automated security-scanner clicks so your funnels and reports reflect real human engagement</td></tr>
</tbody></table></div></section>
<section><h2>1-click setup for .co.uk and .uk domains</h2>
<div class="grid">
  <div class="card"><h3>Cloudflare, GoDaddy, IONOS &amp; Hostinger</h3><p>Connect <code>mail.yourcompany.co.uk</code> in 1 click or copy pre-formatted SPF, 2048-bit DKIM and DMARC records for 123 Reg, Fasthosts and Namecheap.</p></div>
  <div class="card"><h3>GBP store revenue tracking</h3><p>Track Shopify, WooCommerce and Stripe orders in GBP (£), trigger abandoned-basket funnels and stop reminders the moment payment completes.</p></div>
  <div class="card"><h3>5 test previews/day before subscribing</h3><p>Set up your account, verify your domain and test campaigns in your own inbox before choosing a plan — backed by a 14-day money-back guarantee.</p></div>
</div></section>
<section><h2>Compare your monthly bill against contact-priced platforms</h2>
${savingsCalculator("en")}
${pricingCards("en")}</section>`,
    faq: [
      ["Does NovaMail comply with UK GDPR and PECR?", "Yes. NovaMail acts as your data processor, stores verifiable opt-in timestamps, enforces marketing-consent checks on abandoned-cart flows, honours unsubscribes instantaneously, and provides one-click right-to-erasure deletion."],
      ["Does NovaMail filter Mimecast and Microsoft Defender bot clicks?", "Yes. UK B2B senders frequently see inflated click rates from corporate email scanners; NovaMail detects and filters scanner clicks so engagement scores and Yes/No funnel branches stay accurate."],
      ["Can I track Shopify and Stripe revenue in GBP?", "Yes. Select GBP when connecting your Shopify, WooCommerce or Stripe store to measure attributed sales in pounds sterling."],
    ],
  },
  {
    path: "/au",
    lang: "en-AU",
    priority: 0.9,
    alternates: FIVE_COUNTRY_ALT,
    title: "Email Marketing Platform Australia (Spam Act) | NovaMail",
    description: "Australian Spam Act 2003 compliant email marketing, visual automations & CRM. Unlimited contacts, 1-click DNS for .com.au & Shopify sync from $12/mo.",
    h1: "Email marketing & CRM for Australian businesses — Spam Act 2003 ready",
    lead: "Send campaigns, abandoned-cart flows and transactional receipts from your .com.au domain without paying per subscriber. Smart local-hour send times, ACMA-aligned unsubscribe handling and unlimited contacts.",
    tldr: "NovaMail gives Australian e-commerce brands, agencies and SaaS teams an all-in-one email marketing, visual automation, CRM and transactional API platform aligned with the Australian Spam Act 2003 (ACMA three-pillar rules: verifiable consent, clear sender identification, and zero-login instant unsubscribe) from $12 USD/month with unlimited contacts.",
    body: `<section><h2>Aligned with ACMA &amp; the Australian Spam Act 2003</h2>
<div class="tbl-wrap"><table><thead><tr><th>Spam Act 2003 Pillar</th><th>ACMA Enforcement Rule</th><th>NovaMail Built-In Safeguard</th></tr></thead><tbody>
<tr><th>1. Consent</th><td>Express opt-in (or clear inferred consent from an active customer relationship) with auditable records</td><td>Timestamped opt-in proof on every form &amp; popup; separate consent toggle on e-commerce cart recovery</td></tr>
<tr><th>2. Identify</th><td>Accurate legal business name / ABN and contact details visible for at least 30 days</td><td>Verified <code>.com.au</code> DKIM signature + persistent sender identity blocks across all 30 templates</td></tr>
<tr><th>3. Unsubscribe</th><td>Functional, low-cost, no-login unsubscribe honoured within 5 business days</td><td>Zero-login 1-click unsubscribe (RFC 8058 + hosted link) processed in under 1 second — never requires logging in or paying a fee</td></tr>
</tbody></table></div></section>
<section><h2>Built for Australian time zones, stores &amp; domains</h2>
<div class="grid">
  <div class="card"><h3>Smart Send Time (AEST / AEDT / AWST)</h3><p>Deliver campaigns from Sydney to Perth at the exact local hour each subscriber usually opens their inbox, or align funnel wait steps to local business hours.</p></div>
  <div class="card"><h3>1-Click .com.au Domain DNS</h3><p>Auto-configure Cloudflare, GoDaddy, Hostinger or Porkbun in 1 click, or follow guided records for VentraIP, Crazy Domains and Melbourne IT.</p></div>
  <div class="card"><h3>AUD Shopify, WooCommerce &amp; Stripe</h3><p>Recover abandoned checkouts in AUD ($), insert live store products into campaigns and attribute revenue down to the exact email.</p></div>
</div></section>
<section><h2>Save thousands per year vs contact-tier platforms</h2>
${savingsCalculator("en")}
${pricingCards("en")}</section>`,
    faq: [
      ["How does NovaMail help meet Australian Spam Act 2003 rules?", "ACMA strictly enforces consent records and no-login unsubscribes within 5 business days. NovaMail logs opt-in proof on signup forms and processes every unsubscribe instantaneously with zero login walls."],
      ["Does Smart Send Time work across Australian states?", "Yes. NovaMail learns each individual contact's historical open hour and delivers within the next 24 hours at their personal peak engagement window."],
      ["Can I connect my .com.au domain without breaking Google Workspace or Microsoft 365?", "Yes. NovaMail uses an isolated sending subdomain such as mail.yourbusiness.com.au so your existing MX records and staff inboxes are never modified."],
    ],
  },
];
