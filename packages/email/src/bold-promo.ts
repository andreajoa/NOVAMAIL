// "Bold promo" template: big display headline, chunky offset-shadow buttons, coupon card, trust bar,
// benefits, category pills, promise card, taped note and gift card, in NovaMail's palette
// (cobalt #2846E8, mint #0F8A5F, stamp #F2C94C, ink #14181F, paper #F6F7F4).
// Email-safe: tables + inline styles only, no images required, no absolute positioning.
// Classes nm-col / nm-hero are handled by the renderer's mobile CSS.
import type { Block } from "./index";
import type { TemplatePreset } from "./templates";

const C = { blue: "#2846E8", mint: "#0F8A5F", mintSoft: "#E3F4EC", stamp: "#F2C94C", ink: "#14181F", paper: "#F6F7F4", soft: "#E8ECFE" };
const DISPLAY = "'Bricolage Grotesque','Arial Black',Arial,Helvetica,sans-serif";
const BODY = "'Instrument Sans',Arial,Helvetica,sans-serif";
const MONO = "'JetBrains Mono',Menlo,Consolas,monospace";
const URL = "https://example.com";

const row = (bg: string, pad: string, inner: string) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" style="background:${bg};padding:${pad}">${inner}</td></tr></table>`;
const chunky = (text: string, bg: string, color: string, href = URL) =>
  `<a href="${href}" style="display:block;background:${bg};border:3px solid ${C.ink};border-radius:8px;box-shadow:6px 6px 0 ${C.ink};padding:16px 10px;font-family:${DISPLAY};font-weight:800;font-size:28px;line-height:32px;color:${color};text-align:center;text-transform:uppercase;text-decoration:none">${text}</a>`;
const wave = (from: string, to: string, flip = false) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="background:${from};line-height:0;font-size:0"><div style="height:40px;background:${to};border-radius:${flip ? "45% 55%" : "55% 45%"} 0 0 / 100% 100% 0 0"></div></td></tr></table>`;
const icon = (glyph: string, title: string, text: string) =>
  `<td class="nm-col" width="33%" align="center" valign="top" style="padding:0 8px"><div style="width:56px;height:56px;border-radius:14px;background:${C.mintSoft};color:${C.mint};font:800 28px/56px Arial,sans-serif;text-align:center">${glyph}</div><div style="font-family:${BODY};font-weight:700;font-size:17px;line-height:22px;color:#ffffff;padding-top:12px">${title}</div><div style="font-family:${BODY};font-size:14px;line-height:19px;color:${C.soft};padding-top:6px">${text}</div></td>`;
const pill = (text: string) =>
  `<td class="nm-col" style="padding:6px"><a href="${URL}" style="display:block;min-width:180px;background:${C.mint};border-radius:999px;padding:12px 0;text-align:center;font-family:${BODY};font-weight:700;font-size:16px;color:#ffffff;text-decoration:none">${text}</a></td>`;

const blocks: Block[] = [
  { id: "offer", type: "html", html: row(C.blue, "16px 22px", `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td width="120" valign="middle"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="background:${C.stamp};background-image:linear-gradient(135deg,${C.stamp},${C.mint});border:3px solid ${C.ink};border-radius:10px;width:104px;height:66px;text-align:center;vertical-align:middle;font-family:${DISPLAY};font-weight:800;font-size:30px;color:#ffffff">$20</td></tr></table></td>
<td valign="middle" align="right" style="font-family:${BODY};font-weight:700;font-size:16px;line-height:23px;color:#ffffff;text-transform:uppercase">Save 30% sitewide<br>+ a <span style="color:${C.stamp}">$20 credit</span> on orders over $80</td></tr></table>`) },
  { id: "hero", type: "html", html: row(C.paper, "34px 28px 8px", `<div style="font-family:${DISPLAY};font-weight:700;font-size:30px;line-height:36px;color:${C.blue}">Your Store</div>
<div class="nm-hero" style="font-family:${DISPLAY};font-weight:800;font-size:78px;line-height:76px;letter-spacing:-1px;color:${C.blue};padding-top:12px">Final Hours</div>
<div style="font-family:${BODY};font-size:18px;line-height:27px;color:${C.ink};padding:16px 6px 4px">Hi {{first_name}}, our biggest sale of the season ends at midnight. Here is everything that is on sale.</div>`) },
  { id: "coupon", type: "html", html: row(C.paper, "20px 36px 6px", `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.blue};border-radius:16px;border:4px solid #ffffff"><tr>
<td class="nm-col" width="50%" valign="middle" style="padding:24px 10px 24px 26px;font-family:${BODY};color:#ffffff"><div style="font-weight:700;font-size:20px">SAVE</div><div style="font-family:${DISPLAY};font-weight:800;font-size:64px;line-height:60px;color:${C.stamp}">30%</div><div style="font-family:${DISPLAY};font-weight:800;font-size:32px;line-height:34px;color:${C.stamp}">OFF</div></td>
<td class="nm-col" width="50%" valign="middle" style="padding:24px 22px 24px 10px;border-left:2px solid rgba(255,255,255,.7);font-family:${BODY};color:#ffffff"><div style="font-weight:700;font-size:20px">+ $20</div><div style="font-family:${DISPLAY};font-weight:800;font-size:44px;line-height:44px;color:${C.stamp}">CREDIT</div><div style="font-weight:700;font-size:15px;line-height:20px">ON ORDERS OVER $80</div></td></tr></table>`) },
  { id: "code", type: "html", html: row(C.paper, "16px 64px 4px", `<div style="border:3px dashed ${C.blue};border-radius:12px;padding:14px 10px;font-family:${MONO};font-weight:600;font-size:20px;line-height:26px;color:${C.blue};text-align:center">Code: FINAL30</div>`) },
  { id: "cta", type: "html", html: row(C.paper, "24px 36px 34px", chunky("Shop the sale", C.stamp, C.ink)) },
  { id: "wave1", type: "html", html: wave(C.paper, C.blue) },
  { id: "trust", type: "html", html: row(C.blue, "14px 28px 4px", `<div style="font-family:${MONO};font-weight:600;font-size:12px;letter-spacing:1.5px;color:${C.soft}">LOVED BY OUR CUSTOMERS</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:12px"><tr>
<td width="50%" align="center" style="border-right:1px solid rgba(255,255,255,.45);padding:4px 0 14px;font-family:${BODY};color:#ffffff"><div style="font-size:24px;line-height:28px;color:${C.stamp}">★★★★★</div><div style="font-weight:700;font-size:22px">4.8 STARS</div></td>
<td width="50%" align="center" style="padding:4px 0 14px;font-family:${BODY};color:#ffffff"><div style="font-weight:800;font-size:30px;line-height:28px">10,000+</div><div style="font-weight:700;font-size:22px">HAPPY CUSTOMERS</div></td></tr></table>`) },
  { id: "benefits", type: "html", html: row(C.blue, "6px 28px 10px", `<div style="border-top:1px solid rgba(255,255,255,.45);padding-top:24px;font-family:${DISPLAY};font-weight:700;font-size:36px;line-height:42px;color:#ffffff">Why people love us</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:20px"><tr>${icon("✓", "Made to last", "Quality you can feel, backed by our guarantee.")}${icon("↺", "Easy returns", "30 days to change your mind, no questions asked.")}${icon("➜", "Fast shipping", "Most orders ship the next business day.")}</tr></table>`) },
  { id: "categories", type: "html", html: row(C.blue, "22px 28px 8px", `<div style="border-top:1px solid rgba(255,255,255,.45);padding-top:22px;font-family:${MONO};font-weight:600;font-size:12px;letter-spacing:1.5px;color:${C.soft}">SHOP BY CATEGORY</div>
<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:14px"><tr>${pill("NEW ARRIVALS")}${pill("BEST SELLERS")}</tr><tr>${pill("GIFTS")}${pill("SALE")}</tr></table>`) },
  { id: "promise", type: "html", html: row(C.blue, "28px 36px 10px", `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;border:5px solid ${C.mint};border-radius:22px"><tr>
<td class="nm-col" width="40%" valign="middle" style="padding:22px 6px 22px 20px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.paper};border-radius:12px"><tr><td style="padding:12px;font-family:${BODY}"><div style="height:84px;border-radius:8px;background:${C.stamp};background-image:linear-gradient(135deg,${C.stamp},${C.mint})"></div><div style="font-weight:700;font-size:13px;color:${C.ink};padding-top:8px">Best seller</div><div style="font-weight:700;font-size:13px;color:${C.mint}">Now 30% off</div></td></tr></table></td>
<td class="nm-col" width="60%" valign="middle" style="padding:22px 20px 22px 12px;font-family:${BODY};color:${C.blue}"><div style="font-family:${DISPLAY};font-weight:800;font-size:30px;line-height:34px">Our Promise. Every Order.</div><div style="font-size:17px;line-height:30px;padding-top:8px"><span style="color:${C.mint}">✔</span> Free returns for 30 days<br><span style="color:${C.mint}">✔</span> Secure checkout<br><span style="color:${C.mint}">✔</span> Real people answer your e-mails<br><span style="color:${C.mint}">✔</span> Ships in eco-friendly packaging</div></td></tr></table>`) },
  { id: "cta2", type: "html", html: row(C.blue, "26px 36px 32px", chunky("Save 30% now", C.stamp, C.ink)) },
  { id: "wave2", type: "html", html: wave(C.blue, C.paper, true) },
  { id: "note", type: "html", html: row(C.paper, "8px 46px 6px", `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.blue};border-radius:10px"><tr><td align="center" style="padding:0 24px 24px"><div style="width:84px;height:16px;background:${C.stamp};opacity:.85;margin:0 auto 18px"></div><div style="font-family:${BODY};font-size:20px;line-height:29px;color:#ffffff">Every order today also gets <span style="color:${C.stamp};font-weight:700">FREE SHIPPING</span> and a gift wrap, on us</div></td></tr></table>`) },
  { id: "gift", type: "html", html: row(C.paper, "26px 36px 0", `<div style="font-family:${DISPLAY};font-weight:800;font-size:36px;line-height:42px;color:${C.blue}">Your $20 credit is waiting</div>
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:20px auto 0"><tr><td width="56" style="background:${C.stamp};border-radius:18px 0 0 18px"></td><td width="22" style="background:${C.blue}"></td><td width="210" height="150" align="center" valign="middle" style="background:${C.stamp};background-image:linear-gradient(160deg,${C.stamp},${C.mint});border-radius:0 18px 18px 0;font-family:${DISPLAY};font-weight:800;color:#ffffff"><div style="font-size:72px;line-height:74px">$20</div><div style="font-size:26px;line-height:28px">CREDIT</div></td></tr></table>`) },
  { id: "cta3", type: "html", html: row(C.paper, "32px 36px 8px", chunky("Use my credit", C.mint, "#ffffff")) },
  { id: "closing", type: "html", html: row(C.paper, "16px 36px 34px", `<div style="font-family:${DISPLAY};font-weight:800;font-size:28px;line-height:34px;color:${C.blue}">The sale ends tonight at midnight.</div>`) },
  { id: "foot", type: "html", html: row(C.blue, "32px 28px", `<div style="font-family:${DISPLAY};font-weight:700;font-size:32px;line-height:36px;color:#ffffff">Your Store</div><div style="font-family:${BODY};font-size:16px;line-height:23px;color:${C.soft};padding-top:6px">Made with care. Shipped with love.</div>
<div style="font-family:${BODY};font-size:12px;line-height:20px;color:#ffffff;padding-top:20px">© Your Store · 123 Main Street, Anytown, USA</div>
<div style="font-family:${BODY};font-size:12px;line-height:20px;color:#ffffff;padding-top:10px">Want fewer e-mails? <a href="{{preferences_url}}" style="color:#ffffff;font-weight:700;text-decoration:underline">Manage preferences</a><br>Don't want e-mails at all? <a href="{{unsubscribe_url}}" style="color:#ffffff;font-weight:700;text-decoration:underline">Unsubscribe</a></div>`) },
];

export const BOLD_PROMO: TemplatePreset = {
  id: "bold-promo",
  name: { en: "Bold promo", pt: "Promoção marcante" },
  description: {
    en: "Giant headline, coupon card, chunky buttons, trust bar and promise card. No images needed.",
    pt: "Título gigante, cupom, botões marcantes, prova social e garantia. Não precisa de imagens.",
  },
  subject: "{{first_name}}, final hours: 30% off + a $20 credit",
  category: "standard",
  design: {
    version: 1,
    preheader: "Save 30% sitewide and get a $20 credit. Ends tonight at midnight.",
    theme: { background: C.paper, content: C.paper, text: C.ink, muted: "#5B6472", accent: C.blue, font: "Helvetica", width: 600, radius: 0 },
    blocks,
  },
};
