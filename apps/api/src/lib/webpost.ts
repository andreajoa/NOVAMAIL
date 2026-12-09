// Turns campaign emails and plain text into safe web-post bodies for the newsletter website.
// Everything here runs on customer content, so the output is always passed through sanitizeHtml
// and served with a CSP that forbids scripts (see routes/newsletter-site.ts).
import { sanitizeHtml } from "@novamail/email";
import { personalizeHtml } from "../routes/marketing";

/** Slugs a publication cannot use for pages, because the site already serves these paths. */
export const RESERVED_SLUGS = new Set(["p", "rss", "rss.xml", "feed", "sitemap.xml", "robots.txt", "links", "subscribe", "archive", "api", "admin", "login", "static", "assets", "favicon.ico", "n", "r", "recommendations", "poll", "upgrade", "subscribe", "welcome", "login", "auth", "logout", "account", "shop", "buy", "tip", "thanks", "sponsor", "sponsors", "podcast", "podcast.xml", "community", "comments"]);

export const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{0,78}[a-z0-9])?$/;

/** "Olá, mundo! 5 dicas" → "ola-mundo-5-dicas" (accents removed, max 80 chars). */
export function slugify(input: string, fallback = "post"): string {
  const s = String(input ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
  return s || fallback;
}

const WEB_VARS = { first_name: "", last_name: "", email: "", company: "", city: "", unsubscribe_url: "", preferences_url: "" };

/**
 * Email HTML → web body: keeps only <body>, drops the hidden preheader, the "Powered by" badge,
 * unsubscribe/preferences links and leftover merge tags; conditional blocks render their
 * "everyone else" branch (no tags for an anonymous web reader).
 */
export function emailToWeb(html: string): string {
  let s = String(html ?? "");
  const body = s.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i);
  if (body) s = body[1]!;
  s = s.replace(/<style\b[\s\S]*?<\/style>/gi, "");
  // Hidden preheader (display:none + max-height:0) used by mail clients.
  s = s.replace(/<div[^>]*display\s*:\s*none[^>]*>[\s\S]*?<\/div>/gi, "");
  s = s.replace(/<table[^>]*data-nm-badge="1"[\s\S]*?<\/table>/gi, "");
  s = personalizeHtml(s, WEB_VARS, new Set()) ?? "";
  // Links that pointed at personal URLs are now empty: remove the anchor, keep nothing (it was "Unsubscribe").
  s = s.replace(/<a\b[^>]*href\s*=\s*("|')\s*\1[^>]*>[\s\S]*?<\/a>/gi, "");
  s = s.replace(/\{\{[^{}]*\}\}/g, "");
  return sanitizeHtml(s).trim();
}

const escText = (v: string) => v.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** Inline formatting for plain-text posts: **bold**, *italic*, [text](https://url) and bare https:// links. */
function inline(v: string): string {
  let s = escText(v);
  s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_m, t: string, u: string) => `<a href="${u.replace(/"/g, "%22")}" rel="noopener">${t}</a>`);
  s = s.replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, (_m, pre: string, u: string) => `${pre}<a href="${u.replace(/"/g, "%22")}" rel="noopener">${u}</a>`);
  s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/(^|[^*])\*([^*]+)\*/g, "$1<em>$2</em>");
  return s;
}

/**
 * Simple writing format for people who don't know HTML: blank line = new paragraph, "# " / "## " =
 * headings, "- " = bullet list, "> " = quote, a line with only an image URL = image.
 */
export function textToHtml(text: string): string {
  const blocks = String(text ?? "").replace(/\r\n?/g, "\n").split(/\n{2,}/);
  const out: string[] = [];
  for (const raw of blocks) {
    const b = raw.trim();
    if (!b) continue;
    const lines = b.split("\n");
    if (/^#{1,3}\s/.test(b) && lines.length === 1) {
      const level = Math.min(3, b.match(/^#+/)![0].length + 1);
      out.push(`<h${level}>${inline(b.replace(/^#+\s*/, ""))}</h${level}>`);
    } else if (lines.every((l) => /^\s*[-*]\s+/.test(l))) {
      out.push(`<ul>${lines.map((l) => `<li>${inline(l.replace(/^\s*[-*]\s+/, ""))}</li>`).join("")}</ul>`);
    } else if (lines.every((l) => /^\s*>\s?/.test(l))) {
      out.push(`<blockquote>${lines.map((l) => inline(l.replace(/^\s*>\s?/, ""))).join("<br>")}</blockquote>`);
    } else if (lines.length === 1 && /^https?:\/\/\S+\.(png|jpe?g|gif|webp|avif)(\?\S*)?$/i.test(b)) {
      out.push(`<figure><img src="${b.replace(/"/g, "%22")}" alt="" loading="lazy"></figure>`);
    } else {
      out.push(`<p>${lines.map(inline).join("<br>")}</p>`);
    }
  }
  return sanitizeHtml(out.join("\n"));
}

/** Plain text of a body (RSS fallback, meta description, search). */
export function htmlToText(html: string): string {
  return String(html ?? "")
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|h[1-6]|li|tr|blockquote)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n+/g, "\n\n")
    .trim();
}

export function excerpt(html: string, max = 160): string {
  const t = htmlToText(html).replace(/\s+/g, " ").trim();
  return t.length <= max ? t : `${t.slice(0, max - 1).replace(/\s+\S*$/, "")}…`;
}

/** Hostnames a customer may connect (no IPs, no our own domains, at least one dot, valid labels). */
export function validHostname(h: string): boolean {
  const v = h.toLowerCase();
  if (v.length > 253 || !/^(?!-)[a-z0-9-]{1,63}(?<!-)(\.(?!-)[a-z0-9-]{1,63}(?<!-))+$/.test(v)) return false;
  if (/^\d+(\.\d+){3}$/.test(v)) return false;
  return !/(^|\.)(novaemail\.online|nexaclouds\.online|workers\.dev|pages\.dev)$/.test(v);
}
