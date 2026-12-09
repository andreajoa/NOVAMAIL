// "Powered by NovaMail" footer. Added to every email sent by accounts whose plan is not
// white-label (Starter and Pro). Scale and André's own brands send without it.
// It is appended AFTER click tracking, so the badge never counts as a customer's click.
import { planOf } from "./plans";

export const BADGE_TEXT = "Powered by NovaMail";
const SITE = "https://novaemail.online";

export const needsBadge = (plan: string) => !planOf(plan).whiteLabel;

const badgeUrl = (accountId: string) => `${SITE}/?ref=badge&utm_source=email&utm_medium=badge&utm_campaign=${encodeURIComponent(accountId)}`;

export function badgeHtml(accountId: string): string {
  return (
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" data-nm-badge="1" style="border-collapse:collapse"><tr>` +
    `<td align="center" style="padding:20px 12px 24px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;font-size:12px;line-height:16px;color:#71717a">` +
    `<a href="${badgeUrl(accountId)}" target="_blank" style="color:#71717a;text-decoration:none">Powered by <strong style="color:#3f3f46">NovaMail</strong></a>` +
    `</td></tr></table>`
  );
}

/** Adds the badge right before </body> (or at the end when there is no body tag). Idempotent. */
export function addBadgeHtml(html: string, accountId: string): string {
  if (html.includes('data-nm-badge="1"')) return html;
  const b = badgeHtml(accountId);
  const i = html.toLowerCase().lastIndexOf("</body>");
  return i === -1 ? html + b : html.slice(0, i) + b + html.slice(i);
}

export function addBadgeText(text: string, accountId: string): string {
  if (text.includes(BADGE_TEXT)) return text;
  return `${text.replace(/\s+$/, "")}\n\n--\n${BADGE_TEXT} · ${badgeUrl(accountId)}\n`;
}

/** Applies the badge to an outgoing message when the plan requires it. */
export function brand<T extends { html?: string; text?: string }>(msg: T, plan: string, accountId: string): T {
  if (!needsBadge(plan)) return msg;
  const out = { ...msg };
  if (out.html) out.html = addBadgeHtml(out.html, accountId);
  if (out.text) out.text = addBadgeText(out.text, accountId);
  else if (!out.html) out.text = addBadgeText("", accountId).trimStart();
  return out;
}
