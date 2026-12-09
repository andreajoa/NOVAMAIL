export interface Env {
  /** D1-compatible handle; backed by the NovaDB Durable Object (see lib/dodb.ts). */
  DB: D1Database;
  NOVADB: DurableObjectNamespace<import("./lib/dodb").NovaDB>;
  WEBHOOK_QUEUE?: Queue<WebhookJob>;
  /** Uploaded images/GIFs/MP4 for emails (Workers KV, free tier). */
  MEDIA?: KVNamespace;

  /** Public base URL of this API, e.g. https://novamail.nexaclouds.online */
  PUBLIC_URL: string;
  /** Postal web/API base URL, e.g. https://postal.novamail.nexaclouds.online */
  POSTAL_URL: string;
  /** Outbound transport: "ses" (Amazon SES), "postal" (own node); absent = sending not available yet. */
  SENDING_NODE?: string;
  /** Amazon SES: region (default us-east-2), configuration set and the SNS topic that carries its events. */
  SES_REGION?: string;
  SES_CONFIGURATION_SET?: string;
  SES_SNS_TOPIC_ARN?: string;
  /** IAM user novamail-ses (send + manage domain identities only). Secrets. */
  AWS_SES_ACCESS_KEY_ID?: string;
  AWS_SES_SECRET_ACCESS_KEY?: string;
  /** "true" while sending is not live: no new subscriptions are sold. */
  BILLING_PAUSED?: string;
  /** Internal Postal admin sidecar (behind the same Caddy, bearer-protected). */
  POSTAL_ADMIN_URL: string;

  /** Internal account + sender used for platform e-mails (login codes). */
  SYSTEM_ACCOUNT_ID?: string;
  SYSTEM_FROM?: string;
  /** Where replies to platform e-mails go (a real, monitored inbox). */
  SYSTEM_REPLY_TO?: string;
  /** Temporary platform-mail bridge (Resend) until outbound port 25 is open. */
  SYSTEM_RESEND_KEY?: string;
  SYSTEM_RESEND_FROM?: string;
  /** Dashboard + public site origin, e.g. https://novaemail.online */
  APP_URL?: string;
  /** Old dashboard host (app.novamail.nexaclouds.online): keeps the dashboard, /api, /d/ and email images working; public pages 301 to APP_URL. */
  LEGACY_APP_HOST?: string;
  /** Newsletter websites on customers' own domains (Cloudflare for SaaS on the APP_URL zone). */
  CF_SAAS_TOKEN?: string;
  /** Set in tests: never ping IndexNow. */
  INDEXNOW_DISABLED?: string;
  CF_SAAS_ZONE_ID?: string;
  /** CNAME target customers point their domain to, e.g. sites.novaemail.online. */
  SITES_CNAME_TARGET?: string;
  ASSETS?: Fetcher;

  // Secrets (wrangler secret put ...)
  POSTAL_ADMIN_TOKEN: string;
  POSTAL_WEBHOOK_PUBLIC_KEY: string; // PEM of Postal's signing.key public part
  ENCRYPTION_KEY: string; // seals Postal server credentials in D1
  STRIPE_PRICE_DEDICATED_IP?: string;
  DEDICATED_IP_ENABLED?: string;
  STRIPE_PRICE_DEDICATED_IP_YEAR?: string;
  /** Workers AI (free daily allocation on the free plan). */
  AI?: { run: (model: string, input: Record<string, unknown>) => Promise<any> };
  OWNER_TOKEN: string; // platform-owner token for /admin routes
  /** PBKDF2 hash of the owner password for /dashboard ("pbkdf2$<iterations>$<salt b64>$<hash b64>"). */
  DASHBOARD_PASSWORD_HASH?: string;
  STRIPE_SECRET_KEY?: string;
  /** Connect client id (ca_…): lets creators connect a Stripe account they already have (OAuth). Optional. */
  STRIPE_WEBHOOK_SECRET?: string;
  STRIPE_PRICE_STARTER?: string;
  STRIPE_PRICE_STARTER_YEAR?: string;
  STRIPE_PRICE_PRO?: string;
  STRIPE_PRICE_SCALE?: string;
  STRIPE_PRICE_PRO_YEAR?: string;
  STRIPE_PRICE_SCALE_YEAR?: string;
  STRIPE_PRICE_EXTRA?: string;
  STRIPE_PRICE_EXTRA_YEAR?: string;
  STRIPE_PUBLISHABLE_KEY?: string;
  STRIPE_AUTOMATIC_TAX?: string;
}

export interface WebhookJob {
  webhookId: string;
  msgId: string;
  body: string;
  attempt: number;
}

export interface Principal {
  accountId: string;
  apiKeyId: string | null;
  userId?: string;
  permission: "full" | "sending" | "agent";
  domainId: string | null;
  /** Dashboard sessions only: the user's role in this workspace. */
  role?: Role;
}

export type Role = "owner" | "admin" | "editor" | "viewer";

export type AppEnv = { Bindings: Env; Variables: { principal: Principal } };
