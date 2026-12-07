// First-party analytics for the owner dashboard (/dashboard). No third party, no IP stored:
// the visitor id is a random first-party cookie (nm_vid), location is city-level from Cloudflare.
// The owner's own browser carries nm_ign=1 (set on dashboard login) and is never counted.
import type { Env } from "../env";

/** /t.js — page views, clicks, time on page and scroll depth, sent with sendBeacon to /e. */
export const TRACK_JS = `(function(){try{
var d=document,w=window,n=navigator;if(/(?:^|; )nm_ign=1/.test(d.cookie)||n.globalPrivacyControl||n.doNotTrack==="1"||w.doNotTrack==="1")return;
function rid(){var a=new Uint8Array(12);(w.crypto||w.msCrypto).getRandomValues(a);return Array.prototype.map.call(a,function(x){return("0"+x.toString(16)).slice(-2)}).join("")}
var m=d.cookie.match(/(?:^|; )nm_vid=([a-f0-9]{24})/),vid=m?m[1]:rid();
d.cookie="nm_vid="+vid+";path=/;max-age=31536000;samesite=lax;secure";
var sid;try{sid=sessionStorage.getItem("nm_sid");if(!sid){sid=rid();sessionStorage.setItem("nm_sid",sid)}}catch(e){sid=rid()}
var t0=Date.now(),maxS=0,sent=false;
function send(o){o.v=vid;o.s=sid;o.p=location.pathname;o.l=(n.language||"").slice(0,12);var b=JSON.stringify(o);
if(n.sendBeacon&&n.sendBeacon("/e",new Blob([b],{type:"text/plain"})))return;try{fetch("/e",{method:"POST",body:b,keepalive:true,credentials:"same-origin"})}catch(e){}}
send({k:"view",r:d.referrer||"",q:location.search.slice(0,300),w:screen.width||0,t:(d.title||"").slice(0,120)});
w.addEventListener("scroll",function(){var h=d.documentElement,s=Math.round(100*(h.scrollTop+w.innerHeight)/Math.max(h.scrollHeight,1));if(s>maxS)maxS=Math.min(s,100)},{passive:true});
d.addEventListener("click",function(e){var a=e.target&&e.target.closest&&e.target.closest("a,button,summary,[role=button]");if(!a)return;
var x=(a.getAttribute("aria-label")||a.innerText||a.value||"").replace(/\\s+/g," ").trim().slice(0,90);send({k:"click",x:x,h:(a.getAttribute("href")||"").slice(0,200)})},true);
function leave(){if(sent)return;sent=true;send({k:"leave",ms:Date.now()-t0,sc:maxS})}
w.addEventListener("pagehide",leave);
var lp=location.pathname;function nav(){if(location.pathname===lp)return;leave();lp=location.pathname;t0=Date.now();maxS=0;sent=false;send({k:"view",r:"",q:location.search.slice(0,300),t:(d.title||"").slice(0,120)})}
var ps=history.pushState;history.pushState=function(){var r=ps.apply(this,arguments);setTimeout(nav,0);return r};w.addEventListener("popstate",nav);d.addEventListener("visibilitychange",function(){if(d.visibilityState==="hidden")leave()});
}catch(e){}})();`;

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|monitor|uptime|curl|wget|python|httpclient|headless|lighthouse|pingdom|gtmetrix/i;

export function readCookie(req: Request, name: string) {
  return (req.headers.get("cookie") ?? "").match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`))?.[1] ?? null;
}

export function uaInfo(ua: string) {
  const device = /ipad|tablet/i.test(ua) ? "tablet" : /mobi|iphone|android/i.test(ua) ? "mobile" : "desktop";
  const browser = /edg\//i.test(ua) ? "Edge" : /opr\/|opera/i.test(ua) ? "Opera" : /samsungbrowser/i.test(ua) ? "Samsung" : /chrome|crios/i.test(ua) ? "Chrome" : /firefox|fxios/i.test(ua) ? "Firefox" : /safari/i.test(ua) ? "Safari" : "Other";
  const os = /iphone|ipad|ios/i.test(ua) ? "iOS" : /android/i.test(ua) ? "Android" : /mac os/i.test(ua) ? "macOS" : /windows/i.test(ua) ? "Windows" : /linux/i.test(ua) ? "Linux" : "Other";
  return { device, browser, os };
}

export function geo(req: Request) {
  const cf = (req as unknown as { cf?: { city?: string; region?: string; country?: string } }).cf ?? {};
  return { city: cf.city ?? null, region: cf.region ?? null, country: cf.country ?? null };
}

const host = (u: string) => {
  try {
    return new URL(u).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
};

/** POST /e — stores one analytics event. Always answers 204 (never breaks the page). */
export async function collect(req: Request, env: Env): Promise<Response> {
  const ok = new Response(null, { status: 204, headers: { "cache-control": "no-store" } });
  try {
    if (req.method !== "POST") return ok;
    const ua = req.headers.get("user-agent") ?? "";
    if (BOT.test(ua) || readCookie(req, "nm_ign") === "1") return ok;
    const raw = await req.text();
    if (raw.length > 4000) return ok;
    const o = JSON.parse(raw) as Record<string, unknown>;
    const str = (k: string, max: number) => (typeof o[k] === "string" ? (o[k] as string).slice(0, max) : null);
    const kind = str("k", 10);
    const vid = str("v", 24);
    if (!kind || !["view", "click", "leave"].includes(kind) || !vid || !/^[a-f0-9]{24}$/.test(vid)) return ok;
    const sid = str("s", 24);
    const path = (str("p", 300) ?? "/").split("?")[0]!;
    let ref: string | null = null;
    let us: string | null = null, um: string | null = null, uc: string | null = null;
    if (kind === "view") {
      const r = host(str("r", 500) ?? "");
      const self = new URL(req.url).hostname.replace(/^www\./, "");
      ref = r && r !== self ? r : null;
      const q = new URLSearchParams(str("q", 300) ?? "");
      us = q.get("utm_source")?.slice(0, 80) ?? (q.get("gclid") ? "google-ads" : q.get("fbclid") ? "facebook" : null);
      um = q.get("utm_medium")?.slice(0, 80) ?? null;
      uc = q.get("utm_campaign")?.slice(0, 120) ?? null;
    }
    const { city, region, country } = geo(req);
    const { device, browser, os } = uaInfo(ua);
    const ms = typeof o.ms === "number" ? Math.max(0, Math.min(Math.round(o.ms), 6 * 3600_000)) : null;
    const sc = typeof o.sc === "number" ? Math.max(0, Math.min(Math.round(o.sc), 100)) : null;
    await env.DB.prepare(
      `INSERT INTO site_events (ts, vid, sid, kind, path, ref, utm_source, utm_medium, utm_campaign, label, href, ms, scroll, city, region, country, device, browser, os, lang)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    )
      .bind(Date.now(), vid, sid, kind, path, ref, us, um, uc, kind === "click" ? str("x", 90) : kind === "view" ? str("t", 120) : null, kind === "click" ? str("h", 200) : null, ms, sc, city, region, country, device, browser, os, str("l", 12))
      .run();
  } catch {
    /* analytics must never break anything */
  }
  return ok;
}

/** Identity + funnel events from the server side (code requested, sign-up, login, checkout, paid). */
export async function serverEvent(env: Env, req: Request | null, kind: string, label: string | null, extra: { path?: string } = {}) {
  try {
    const vid = req ? readCookie(req, "nm_vid") : null;
    const g = req ? geo(req) : { city: null, region: null, country: null };
    const u = uaInfo(req?.headers.get("user-agent") ?? "");
    await env.DB.prepare("INSERT INTO site_events (ts, vid, kind, path, label, city, region, country, device, browser, os) VALUES (?,?,?,?,?,?,?,?,?,?,?)")
      .bind(Date.now(), vid && /^[a-f0-9]{24}$/.test(vid) ? vid : "server", kind, extra.path ?? null, label, g.city, g.region, g.country, u.device, u.browser, u.os)
      .run();
  } catch {
    /* never block auth or billing */
  }
}

/** Links the browser (nm_vid) to an e-mail so the dashboard knows where each customer came from. */
export async function linkVisitor(env: Env, req: Request, email: string, accountId: string | null) {
  try {
    const vid = readCookie(req, "nm_vid");
    if (!vid || !/^[a-f0-9]{24}$/.test(vid)) return;
    await env.DB.prepare("INSERT INTO visitor_links (vid, email, account_id, ts) VALUES (?,?,?,?) ON CONFLICT(vid, email) DO UPDATE SET account_id = COALESCE(excluded.account_id, visitor_links.account_id)")
      .bind(vid, email, accountId, Date.now())
      .run();
  } catch {
    /* ignore */
  }
}
