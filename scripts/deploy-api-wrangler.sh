#!/usr/bin/env bash
# Publica a API usando o login OAuth do wrangler deste Mac (até existir um token de CI com D1).
set -euo pipefail
cd "$(dirname "$0")/../apps/api"
export CLOUDFLARE_ACCOUNT_ID="${CLOUDFLARE_ACCOUNT_ID:-7ef2450965811249288bc35188f7cbf9}"
CONF="$HOME/.config/novamail"
if [ -z "${CLOUDFLARE_API_TOKEN:-}" ] && [ -s "$CONF/cloudflare-token" ]; then
  CLOUDFLARE_API_TOKEN="$(tr -d '[:space:]' < "$CONF/cloudflare-token")"
  export CLOUDFLARE_API_TOKEN
fi
# Sending node removed from AWS on 2026-11-26 (port 25 denied). POSTAL_ADMIN_TOKEN already lives
# in the Worker secrets; pass POSTAL_ADMIN_TOKEN=... only when a new node exists.

# Database = SQLite Durable Object (free plan); it migrates itself on first request.

echo "▶ segredos"
TOK="${POSTAL_ADMIN_TOKEN:-}"
python3 - "$CONF" "$TOK" > "$CONF/.worker-secrets.json" <<'PY'
import json, sys, pathlib
c = pathlib.Path(sys.argv[1])
print(json.dumps({
  "ENCRYPTION_KEY": (c / "encryption-key").read_text().strip(),
  "OWNER_TOKEN": (c / "owner-token").read_text().strip(),
  # Owner /dashboard password: only its PBKDF2 hash goes to the Worker (plain text stays in ~/.config/novamail/dashboard-senha, 600).
  **({"DASHBOARD_PASSWORD_HASH": (lambda pw, salt: "pbkdf2$100000$%s$%s" % (__import__("base64").b64encode(salt).decode(), __import__("base64").b64encode(__import__("hashlib").pbkdf2_hmac("sha256", pw.encode(), salt, 100000)).decode()))((c / "dashboard-senha").read_text().strip(), __import__("os").urandom(16))} if (c / "dashboard-senha").exists() else {}),
  **({"POSTAL_ADMIN_TOKEN": sys.argv[2].strip()} if sys.argv[2].strip() else {}),
  "POSTAL_WEBHOOK_PUBLIC_KEY": (c / "signing.pub").read_text(),
  # Stripe publishable key (public by design) for the embedded Checkout.
  **({"STRIPE_PUBLISHABLE_KEY": json.load(open(sp))["STRIPE_PUBLISHABLE_KEY"]} if (sp := pathlib.Path.home() / ".config/nexacloud/stripe-live.json").exists() else {}),
  # Temporary platform-mail bridge until outbound port 25 opens (delete the file to stop using it).
  **({"SYSTEM_RESEND_KEY": p.read_text().strip()} if (p := pathlib.Path.home() / ".config/nexacloud/resend-key").exists() and not (c / "port25-open").exists() else {}),
}))
PY
chmod 600 "$CONF/.worker-secrets.json"

echo "▶ build do painel"
(cd ../web && pnpm run build >/dev/null)

echo "▶ deploy"
npx wrangler deploy </dev/null
npx wrangler secret bulk "$CONF/.worker-secrets.json" </dev/null
rm -f "$CONF/.worker-secrets.json"

echo "▶ saúde"
for _ in $(seq 1 30); do
  code=$(curl -s -o /tmp/nm-health -w '%{http_code}' https://api.novamail.nexaclouds.online/health || true)
  if [ "$code" = 200 ] && grep -q "\"version\"" /tmp/nm-health; then
    cat /tmp/nm-health; echo; echo "✓ API no ar"
    # Customers' own domains reach the Worker through the */* route (fallback origin sites.novaemail.online).
    sc=$(curl -s -o /dev/null -w '%{http_code}' https://sites.novaemail.online/health || true)
    if [ "$sc" = 200 ]; then echo "✓ domínios de clientes (sites.novaemail.online) respondendo"; else echo "⚠ sites.novaemail.online respondeu $sc: confira a rota */* no wrangler.jsonc"; fi
    node ../../scripts/indexnow.mjs || true
    exit 0
  fi
  sleep 5
done
echo "✗ /health não respondeu 200"; exit 1
