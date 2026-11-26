# Deploy no Dokku

Como fica no servidor:

| App Dokku | Pasta | O que é | Acesso |
|---|---|---|---|
| `interbets-web` | `Frontend/` | Site (Next.js) | Público, no seu domínio, com HTTPS |
| `interbets-api` | `Backend/` | API (Spring Boot) | Só pela rede interna `interbets` |
| `interbets-db` | — | Postgres 17 (plugin dokku-postgres) | Ligado à API |

O site repassa `/api` e `/uploads` para a API pela rede interna, então o navegador só fala com um endereço
(o cookie de login funciona sem configuração extra). As fotos ficam em
`/var/lib/dokku/data/storage/interbets-uploads`, fora dos containers.

## Antes de começar

- Servidor com Dokku 0.32 ou mais novo (`dokku version`) e pelo menos 2 GB de RAM.
- Um domínio (ex.: `interbets.suaescola.com.br`) com registro **A** apontando para o IP do servidor.
- Sua chave SSH cadastrada no Dokku: `cat ~/.ssh/id_ed25519.pub | ssh root@SERVIDOR dokku ssh-keys:add voce`.

## 1. Configurar o servidor (uma vez)

Copie o script e rode no servidor:

```bash
scp deploy/dokku-setup.sh root@SERVIDOR:/root/
ssh root@SERVIDOR
DOMAIN=interbets.suaescola.com.br \
LETSENCRYPT_EMAIL=voce@suaescola.com.br \
ADMIN_PASSWORD='troque-por-uma-senha-forte' \
bash /root/dokku-setup.sh
```

O script cria os apps, o banco, a rede interna, a pasta das fotos, gera o `JWT_SECRET` e deixa o
admin (`admin` com a senha que você passou) para ser criado no primeiro start da API.

## 2. Enviar o código (no seu computador)

O Dokku recebe o código por `git push`. Na pasta do projeto:

```bash
git init -b main          # só na primeira vez
git add .
git commit -m "Interbets"
git remote add dokku-api dokku@SERVIDOR:interbets-api
git remote add dokku-web dokku@SERVIDOR:interbets-web
git push dokku-api main   # primeiro a API (cria as tabelas)
git push dokku-web main
```

Nas próximas atualizações é só `git commit` e os dois `git push`.

## 3. Ativar o HTTPS (no servidor, depois do primeiro deploy do site)

```bash
dokku letsencrypt:enable interbets-web
dokku letsencrypt:cron-job --add
```

## 4. Backups diários

```bash
sudo cp deploy/backup.sh /opt/interbets-backup.sh && sudo chmod +x /opt/interbets-backup.sh
echo '0 3 * * * root /opt/interbets-backup.sh >> /var/log/interbets-backup.log 2>&1' | sudo tee /etc/cron.d/interbets-backup
sudo /opt/interbets-backup.sh   # teste agora
```

Os arquivos ficam em `/var/backups/interbets` por 14 dias. Copie essa pasta para outro lugar
(outro servidor, um HD externo) de tempos em tempos: backup no mesmo disco não protege de pane no disco.

## Conferir se está tudo no ar

```bash
dokku ps:report interbets-api        # deve estar "running"
dokku logs interbets-api --tail 50   # procure "Started InterbetsApplicationKt"
curl -I https://interbets.suaescola.com.br
```

## Problemas comuns

| Sintoma | Causa provável | O que fazer |
|---|---|---|
| Site abre, mas login dá erro 502/500 | API parada ou fora da rede | `dokku ps:restart interbets-api` e `dokku network:report interbets-web` |
| Foto não sobe ("413") | Limite do nginx | `dokku nginx:set interbets-web client-max-body-size 6m` e `dokku proxy:build-config interbets-web` |
| Deploy da API "falha no healthcheck" | Banco não ligado | `dokku postgres:link interbets-db interbets-api` |
| Todo mundo deslogado de repente | `JWT_SECRET` mudou | Normal se foi trocado de propósito; é só entrar de novo |

## Variáveis da API

| Variável | Padrão | Para que serve |
|---|---|---|
| `DATABASE_URL` | dada pelo `postgres:link` | Conexão com o banco |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` | `admin` / (obrigatória) | Primeiro administrador; só é criado se ainda não existir |
| `JWT_SECRET` | gerado pelo script | Assina as sessões (32+ caracteres) |
| `COOKIE_SECURE` | `true` | Cookie só por HTTPS |
| `SEED_DEMO` | `false` | Dados de demonstração; deixe desligado em produção |
