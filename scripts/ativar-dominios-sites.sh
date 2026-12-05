#!/usr/bin/env bash
# Liga a conexão AUTOMÁTICA de domínio próprio nos sites de newsletter (Cloudflare for SaaS).
# Sem isto, tudo funciona em novaemail.online/n/<nome>; o domínio do cliente fica "guardado (em ativação)".
#
# O que você (André) faz UMA vez, no painel da Cloudflare (conta Proton, zona novaemail.online):
#   1. SSL/TLS → Custom Hostnames → "Enable Cloudflare for SaaS" (os 100 primeiros domínios são grátis).
#      Se a Cloudflare pedir cartão, PARE e me avise (regra custo zero).
#   2. Meu perfil → API Tokens → Create Token → "Custom token", só na zona novaemail.online, com:
#        Zone · SSL and Certificates · Edit
#        Zone · DNS · Edit
#        Zone · Workers Routes · Edit
#        Zone · Zone · Read
#   3. Salve o token num arquivo só seu (fora do repositório):
#        mkdir -p ~/.config/novamail && pbpaste > ~/.config/novamail/cf-saas-token && chmod 600 ~/.config/novamail/cf-saas-token
#   4. Rode:  bash scripts/ativar-dominios-sites.sh
#
# O script é idempotente: pode rodar de novo sem estragar nada.
set -euo pipefail

ZONE_NAME="novaemail.online"
FALLBACK="sites.novaemail.online"
WORKER="novamail-api"
TOKEN_FILE="${CF_SAAS_TOKEN_FILE:-$HOME/.config/novamail/cf-saas-token}"

[ -s "$TOKEN_FILE" ] || { echo "✗ Token não encontrado em $TOKEN_FILE (veja os passos no topo deste arquivo)."; exit 1; }
TOKEN="$(tr -d '[:space:]' < "$TOKEN_FILE")"
cd "$(dirname "$0")/../apps/api"

cf() { # cf METHOD PATH [JSON]
  local m="$1" p="$2" d="${3:-}"
  if [ -n "$d" ]; then
    curl -sS -X "$m" "https://api.cloudflare.com/client/v4$p" -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" --data "$d"
  else
    curl -sS -X "$m" "https://api.cloudflare.com/client/v4$p" -H "Authorization: Bearer $TOKEN"
  fi
}
ok() { node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const j=JSON.parse(s||"{}");if(!j.success){console.error("  erro:",JSON.stringify(j.errors||j));process.exit(1)}})'; }
field() { node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const j=JSON.parse(s||"{}");const v=('"$1"')(j);process.stdout.write(v==null?"":String(v))})'; }

echo "→ 1/6 Conferindo o token…"
cf GET /user/tokens/verify | ok
echo "  ✓ token válido"

echo "→ 2/6 Achando a zona $ZONE_NAME…"
ZONE_ID="$(cf GET "/zones?name=$ZONE_NAME" | field 'j=>j.result&&j.result[0]&&j.result[0].id')"
[ -n "$ZONE_ID" ] || { echo "✗ Zona $ZONE_NAME não encontrada com este token."; exit 1; }
echo "  ✓ zona $ZONE_ID"

echo "→ 3/6 Registro DNS de destino ($FALLBACK)…"
EXISTING="$(cf GET "/zones/$ZONE_ID/dns_records?name=$FALLBACK" | field 'j=>j.result&&j.result[0]&&j.result[0].id')"
if [ -z "$EXISTING" ]; then
  cf POST "/zones/$ZONE_ID/dns_records" "{\"type\":\"AAAA\",\"name\":\"$FALLBACK\",\"content\":\"100::\",\"proxied\":true,\"comment\":\"NovaMail newsletter sites (Cloudflare for SaaS fallback origin)\"}" | ok
  echo "  ✓ criado"
else
  echo "  ✓ já existe"
fi

echo "→ 4/6 Origem padrão dos domínios de clientes…"
if ! cf PUT "/zones/$ZONE_ID/custom_hostnames/fallback_origin" "{\"origin\":\"$FALLBACK\"}" | ok; then
  echo "✗ Não deu para definir a origem. Confira se 'Cloudflare for SaaS' está ligado na zona (passo 1)."; exit 1
fi
echo "  ✓ $FALLBACK"

echo "→ 5/6 Rota do worker para os domínios de clientes (*/*)…"
# Os domínios novaemail.online e www continuam como Custom Domains (têm prioridade sobre rotas).
ROUTE="$(cf GET "/zones/$ZONE_ID/workers/routes" | field 'j=>(j.result||[]).find(r=>r.pattern==="*/*")?.id')"
if [ -z "$ROUTE" ]; then
  cf POST "/zones/$ZONE_ID/workers/routes" "{\"pattern\":\"*/*\",\"script\":\"$WORKER\"}" | ok
  echo "  ✓ criada"
else
  echo "  ✓ já existe"
fi

echo "→ 6/6 Guardando o acesso no worker (segredo, não vai para o código)…"
printf '%s' "$TOKEN" | npx wrangler secret put CF_SAAS_TOKEN >/dev/null
printf '%s' "$ZONE_ID" | npx wrangler secret put CF_SAAS_ZONE_ID >/dev/null
echo "  ✓ CF_SAAS_TOKEN e CF_SAAS_ZONE_ID salvos"

echo
echo "✓ Pronto. No painel (Site da newsletter → Domínio próprio) o cliente conecta o domínio,"
echo "  cria o CNAME para $FALLBACK e clica em 'Verificar agora'. O cadeado sai sozinho."
echo "  Domínios que já estavam 'guardados': abra cada um e clique em 'Verificar agora'."
