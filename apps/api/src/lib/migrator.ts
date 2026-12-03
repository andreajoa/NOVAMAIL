// 1-Click Competitor Migrator: pulls opted-in contacts, tags and custom fields directly from
// ActiveCampaign, Mailchimp or Brevo using the customer's API key in memory only (never stored).
// Unsubscribed, bounced and blocklisted contacts are skipped automatically to protect deliverability.

import { isSafePublicHttpsUrl } from "@novamail/email";
import { ApiError, errors } from "./http";

export interface MigratedContact {
  email: string;
  first_name?: string;
  last_name?: string;
  phone?: string;
  company?: string;
  tags?: string[];
  fields?: Record<string, string>;
}

export type MigrateInput =
  | { provider: "activecampaign"; api_url: string; api_key: string; limit?: number }
  | { provider: "mailchimp"; api_key: string; audience_id?: string; limit?: number }
  | { provider: "brevo"; api_key: string; limit?: number };

const cleanTag = (t: string) =>
  t
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_.:-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);

const cleanFieldKey = (k: string) =>
  k
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 40);

export async function fetchCompetitorContacts(
  input: MigrateInput,
  fetcher: typeof fetch = fetch,
): Promise<{ provider: string; contacts: MigratedContact[]; skipped_unsubscribed: number }> {
  const max = Math.min(1000, Math.max(1, input.limit ?? 500));
  switch (input.provider) {
    case "activecampaign":
      return pullActiveCampaign(input.api_url.trim(), input.api_key.trim(), max, fetcher);
    case "mailchimp":
      return pullMailchimp(input.api_key.trim(), input.audience_id?.trim(), max, fetcher);
    case "brevo":
      return pullBrevo(input.api_key.trim(), max, fetcher);
  }
}

async function pullActiveCampaign(rawUrl: string, apiKey: string, max: number, fetcher: typeof fetch) {
  const base = rawUrl.replace(/\/+$/, "");
  if (!isSafePublicHttpsUrl(base)) {
    throw errors.validation("Enter your ActiveCampaign HTTPS API URL (e.g. https://youraccount.api-us1.com).");
  }
  const headers = { "Api-Token": apiKey, accept: "application/json" };

  // Fetch tag & custom field dictionaries (up to 100 each) so IDs map to readable slugs.
  const tagMap = new Map<string, string>();
  const fieldMap = new Map<string, string>();
  const [tagsRes, fieldsRes] = await Promise.all([
    fetcher(`${base}/api/3/tags?limit=100`, { headers, signal: AbortSignal.timeout(8000) }).catch(() => null),
    fetcher(`${base}/api/3/fields?limit=100`, { headers, signal: AbortSignal.timeout(8000) }).catch(() => null),
  ]);
  if (tagsRes?.ok) {
    const tj = (await tagsRes.json().catch(() => ({}))) as { tags?: { id: string; tag: string }[] };
    for (const t of tj.tags ?? []) {
      const slug = cleanTag(t.tag);
      if (slug) tagMap.set(String(t.id), slug);
    }
  }
  if (fieldsRes?.ok) {
    const fj = (await fieldsRes.json().catch(() => ({}))) as { fields?: { id: string; title: string }[] };
    for (const f of fj.fields ?? []) {
      const key = cleanFieldKey(f.title);
      if (key) fieldMap.set(String(f.id), key);
    }
  }

  const contacts: MigratedContact[] = [];
  let skipped = 0;
  for (let offset = 0; contacts.length < max && offset < max * 2; offset += 100) {
    const pageLimit = Math.min(100, max - contacts.length);
    const r = await fetcher(`${base}/api/3/contacts?status=1&limit=${pageLimit}&offset=${offset}&include=contactTags,fieldValues`, {
      headers,
      signal: AbortSignal.timeout(10000),
    });
    if (!r.ok) {
      throw new ApiError(422, "migration_auth_failed", `ActiveCampaign rejected the API URL or key (HTTP ${r.status}).`);
    }
    const j = (await r.json().catch(() => ({}))) as {
      contacts?: { id: string; email?: string; firstName?: string; lastName?: string; phone?: string; orgname?: string; status?: string | number; bounced_hard?: string }[];
      contactTags?: { contact: string; tag: string }[];
      fieldValues?: { contact: string; field: string; value?: string }[];
    };
    const batch = j.contacts ?? [];
    if (!batch.length) break;
    const byContactTag = new Map<string, string[]>();
    for (const ct of j.contactTags ?? []) {
      const slug = tagMap.get(String(ct.tag));
      if (!slug) continue;
      byContactTag.set(String(ct.contact), [...(byContactTag.get(String(ct.contact)) ?? []), slug]);
    }
    const byContactFields = new Map<string, Record<string, string>>();
    for (const fv of j.fieldValues ?? []) {
      const k = fieldMap.get(String(fv.field));
      const v = String(fv.value ?? "").trim();
      if (!k || !v) continue;
      byContactFields.set(String(fv.contact), { ...(byContactFields.get(String(fv.contact)) ?? {}), [k]: v.slice(0, 500) });
    }
    for (const c of batch) {
      const email = (c.email ?? "").trim().toLowerCase();
      if (!email || !email.includes("@")) continue;
      if (c.bounced_hard === "1" || (c.status !== undefined && String(c.status) !== "1")) {
        skipped++;
        continue;
      }
      const tags = [...new Set(["migrated-activecampaign", ...(byContactTag.get(String(c.id)) ?? [])])].slice(0, 20);
      const fields = byContactFields.get(String(c.id));
      contacts.push({
        email,
        first_name: c.firstName?.trim() || undefined,
        last_name: c.lastName?.trim() || undefined,
        phone: c.phone?.trim() || undefined,
        company: c.orgname?.trim() || undefined,
        tags,
        ...(fields && Object.keys(fields).length ? { fields } : {}),
      });
    }
    if (batch.length < pageLimit) break;
  }
  return { provider: "activecampaign", contacts, skipped_unsubscribed: skipped };
}

async function pullMailchimp(apiKey: string, requestedListId: string | undefined, max: number, fetcher: typeof fetch) {
  const dc = apiKey.split("-").pop()?.toLowerCase();
  if (!dc || !/^[a-z]{2,4}\d{1,3}$/.test(dc)) {
    throw errors.validation("Mailchimp API keys end with a datacenter suffix such as '-us21'.");
  }
  const base = `https://${dc}.api.mailchimp.com/3.0`;
  const headers = { authorization: `Basic ${btoa(`anystring:${apiKey}`)}`, accept: "application/json" };

  let listId = requestedListId;
  if (!listId) {
    const lr = await fetcher(`${base}/lists?count=10`, { headers, signal: AbortSignal.timeout(8000) });
    if (!lr.ok) throw new ApiError(422, "migration_auth_failed", `Mailchimp rejected the API key (HTTP ${lr.status}).`);
    const lj = (await lr.json().catch(() => ({}))) as { lists?: { id: string }[] };
    listId = lj.lists?.[0]?.id;
    if (!listId) return { provider: "mailchimp", contacts: [], skipped_unsubscribed: 0 };
  }

  const contacts: MigratedContact[] = [];
  let skipped = 0;
  for (let offset = 0; contacts.length < max && offset < max * 2; offset += 200) {
    const count = Math.min(200, max - contacts.length);
    const r = await fetcher(`${base}/lists/${encodeURIComponent(listId)}/members?count=${count}&offset=${offset}`, {
      headers,
      signal: AbortSignal.timeout(10000),
    });
    if (!r.ok) throw new ApiError(422, "migration_auth_failed", `Mailchimp error fetching audience ${listId} (HTTP ${r.status}).`);
    const j = (await r.json().catch(() => ({}))) as {
      members?: {
        email_address?: string;
        status?: string;
        merge_fields?: Record<string, unknown>;
        tags?: { name: string }[];
      }[];
    };
    const members = j.members ?? [];
    if (!members.length) break;
    for (const m of members) {
      const email = (m.email_address ?? "").trim().toLowerCase();
      if (!email) continue;
      if (m.status !== "subscribed") {
        skipped++;
        continue;
      }
      const mf = m.merge_fields ?? {};
      const fields: Record<string, string> = {};
      for (const [k, v] of Object.entries(mf)) {
        if (["FNAME", "LNAME", "PHONE", "COMPANY"].includes(k.toUpperCase())) continue;
        if (typeof v === "string" && v.trim()) {
          const fk = cleanFieldKey(k);
          if (fk) fields[fk] = v.trim().slice(0, 400);
        }
      }
      const tags = [...new Set(["migrated-mailchimp", ...(m.tags ?? []).map((t) => cleanTag(t.name)).filter(Boolean)])].slice(0, 20);
      contacts.push({
        email,
        first_name: typeof mf.FNAME === "string" && mf.FNAME.trim() ? mf.FNAME.trim() : undefined,
        last_name: typeof mf.LNAME === "string" && mf.LNAME.trim() ? mf.LNAME.trim() : undefined,
        phone: typeof mf.PHONE === "string" && mf.PHONE.trim() ? mf.PHONE.trim() : undefined,
        company: typeof mf.COMPANY === "string" && mf.COMPANY.trim() ? mf.COMPANY.trim() : undefined,
        fields: Object.keys(fields).length ? fields : undefined,
        tags,
      });
    }
    if (members.length < count) break;
  }
  return { provider: "mailchimp", contacts, skipped_unsubscribed: skipped };
}

async function pullBrevo(apiKey: string, max: number, fetcher: typeof fetch) {
  const headers = { "api-key": apiKey, accept: "application/json" };
  const contacts: MigratedContact[] = [];
  let skipped = 0;
  for (let offset = 0; contacts.length < max && offset < max * 2; offset += 200) {
    const limit = Math.min(200, max - contacts.length);
    const r = await fetcher(`https://api.brevo.com/v3/contacts?limit=${limit}&offset=${offset}`, {
      headers,
      signal: AbortSignal.timeout(10000),
    });
    if (!r.ok) throw new ApiError(422, "migration_auth_failed", `Brevo rejected the API key (HTTP ${r.status}).`);
    const j = (await r.json().catch(() => ({}))) as {
      contacts?: { email?: string; emailBlacklisted?: boolean; attributes?: Record<string, unknown> }[];
    };
    const batch = j.contacts ?? [];
    if (!batch.length) break;
    for (const c of batch) {
      const email = (c.email ?? "").trim().toLowerCase();
      if (!email) continue;
      if (c.emailBlacklisted) {
        skipped++;
        continue;
      }
      const at = c.attributes ?? {};
      const first = String(at.FIRSTNAME ?? at.PRENOM ?? at.NOME ?? "").trim() || undefined;
      const last = String(at.LASTNAME ?? at.NOM ?? at.SOBRENOME ?? "").trim() || undefined;
      const phone = String(at.SMS ?? at.WHATSAPP ?? at.TELEFONE ?? "").trim() || undefined;
      const company = String(at.COMPANY ?? at.EMPRESA ?? "").trim() || undefined;
      contacts.push({
        email,
        first_name: first,
        last_name: last,
        phone,
        company,
        tags: ["migrated-brevo"],
      });
    }
    if (batch.length < limit) break;
  }
  return { provider: "brevo", contacts, skipped_unsubscribed: skipped };
}
