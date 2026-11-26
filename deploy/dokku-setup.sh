#!/usr/bin/env bash
# Configura o Interbets num servidor com Dokku. Rode NO SERVIDOR, como root (ou com sudo).
# Pode rodar de novo sem problema: o que já existe é mantido.
#
#   DOMAIN=interbets.suaescola.com.br \
#   LETSENCRYPT_EMAIL=voce@suaescola.com.br \
#   ADMIN_PASSWORD='uma-senha-forte' \
#   bash dokku-setup.sh
set -euo pipefail

: "${DOMAIN:?Defina DOMAIN, ex.: DOMAIN=interbets.suaescola.com.br}"
: "${LETSENCRYPT_EMAIL:?Defina LETSENCRYPT_EMAIL (e-mail para o certificado HTTPS)}"
: "${ADMIN_PASSWORD:?Defina ADMIN_PASSWORD (senha do primeiro administrador)}"
ADMIN_USERNAME="${ADMIN_USERNAME:-admin}"

API=interbets-api
WEB=interbets-web
DB=interbets-db
NET=interbets
UPLOADS=interbets-uploads
STORAGE_DIR="/var/lib/dokku/data/storage/$UPLOADS"

step() { printf '\n\033[1;32m==> %s\033[0m\n' "$1"; }

step "Plugins (Postgres e Let's Encrypt)"
dokku plugin:installed postgres || dokku plugin:install https://github.com/dokku/dokku-postgres.git postgres
dokku plugin:installed letsencrypt || dokku plugin:install https://github.com/dokku/dokku-letsencrypt.git letsencrypt

step "Apps"
for app in "$API" "$WEB"; do
  dokku apps:exists "$app" >/dev/null 2>&1 || dokku apps:create "$app"
  dokku git:set "$app" deploy-branch main
  dokku builder:set "$app" selected dockerfile
done
# Um repositório só, duas pastas: cada app constrói a sua.
dokku builder:set "$API" build-dir Backend
dokku builder:set "$WEB" build-dir Frontend

step "Rede interna (o site fala com a API sem expor a API na internet)"
dokku network:exists "$NET" >/dev/null 2>&1 || dokku network:create "$NET"
dokku network:set "$API" attach-post-deploy "$NET"
dokku network:set "$WEB" attach-post-deploy "$NET"

step "Banco Postgres 17"
dokku postgres:exists "$DB" >/dev/null 2>&1 || dokku postgres:create "$DB" --image-version 17
dokku postgres:linked "$DB" "$API" >/dev/null 2>&1 || dokku postgres:link "$DB" "$API" --no-restart

step "Pasta das fotos (escudos, jogadores, avatares)"
dokku storage:ensure-directory "$UPLOADS"
if ! dokku storage:list "$API" | grep -q ":/data/uploads"; then
  dokku storage:mount "$API" "$STORAGE_DIR:/data/uploads"
fi

step "Configuração da API"
EXISTING_JWT="$(dokku config:get "$API" JWT_SECRET || true)"
JWT_SECRET="${JWT_SECRET:-${EXISTING_JWT:-$(openssl rand -base64 48 | tr -d '\n=+/' | cut -c1-48)}}"
dokku config:set --no-restart "$API" \
  ADMIN_USERNAME="$ADMIN_USERNAME" \
  ADMIN_PASSWORD="$ADMIN_PASSWORD" \
  JWT_SECRET="$JWT_SECRET" \
  COOKIE_SECURE=true \
  SEED_DEMO=false \
  TZ=America/Sao_Paulo
# A API não tem domínio público: só o site acessa, pela rede interna.
dokku domains:clear "$API"
dokku proxy:disable "$API" || true

step "Configuração do site"
API_ARG="--build-arg API_URL=http://$API.web:8080"
if ! dokku docker-options:report "$WEB" --docker-options-build | grep -q "API_URL="; then
  dokku docker-options:add "$WEB" build "$API_ARG"
fi
dokku config:set --no-restart "$WEB" TZ=America/Sao_Paulo
dokku domains:set "$WEB" "$DOMAIN"
dokku ports:set "$WEB" http:80:3000
# Fotos de até 2 MB passam pelo site até a API: o padrão do nginx (1 MB) é pouco.
dokku nginx:set "$WEB" client-max-body-size 6m
dokku letsencrypt:set "$WEB" email "$LETSENCRYPT_EMAIL"

cat <<EOF

Pronto. Agora, no seu computador, envie o código (veja deploy/README.md):

  git push dokku-api main     # primeiro a API
  git push dokku-web main     # depois o site

Depois do primeiro deploy do site, ative o HTTPS aqui no servidor:

  dokku letsencrypt:enable $WEB
  dokku letsencrypt:cron-job --add

Guarde o JWT_SECRET em lugar seguro (trocá-lo desloga todo mundo).
EOF
