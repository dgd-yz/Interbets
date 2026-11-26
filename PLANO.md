# Interbets — Plano de Ação

Plataforma educacional (sem dinheiro real) de palpites em jogos escolares, mobile-first/PWA, com ranking geral.

## 1. Decisões de arquitetura

| Área | Decisão |
|---|---|
| Repositório | Monorepo: `/backend` (Spring Boot + Kotlin), `/frontend` (Next.js), `/deploy` (docs Dokku) |
| Front | Next.js (App Router) + Tailwind + lucide-react, `next-themes` (claro/escuro), PWA via manifest + service worker (Serwist) |
| Back | Spring Boot 4 + Kotlin, Spring Web, Security, Data JPA, Validation, Flyway, springdoc-openapi |
| Banco | Postgres 17, migrações Flyway versionadas |
| Auth | Cadastro/login por e-mail ou usuário + senha (BCrypt); JWT em cookie httpOnly; papéis `USER` e `ADMIN` |
| Arquivos | Fotos de times/jogadores/avatares em volume local (`/data/uploads`), servidas pelo backend; no Dokku via `dokku storage:mount` |
| Deploy | 2 apps Dokku (`interbets-api`, `interbets-web`) + `dokku-postgres` (imagem 17), Dockerfile em cada um, domínios + Let's Encrypt |
| Flashscore | Usado só como **referência de UX** (lista de jogos, tabela, placar). Não fazer scraping (viola termos de uso); dados inseridos manualmente pelo admin |

## 2. Modelo de domínio

- **User** (nome, apelido, e-mail, senha, avatar, turma, papel)
- **Tournament** (nome, esporte, datas, status, regras de pontuação próprias) — vários simultâneos
- **Stage** (fase de grupos, quartas, semi, final… ordem e tipo; torneio define quais existem)
- **Group** (A, B…) e classificação calculada
- **Team** (nome, escudo, turma) ↔ Tournament (N:N)
- **Player** (nome, foto, posição, time) — para artilheiro/melhor jogador/goleiro
- **Match** (torneio, fase, grupo, time A/B, data/hora, status, placar, resultado)
- **MatchEvent** (gol com jogador, para apurar artilheiro)
- **Prediction** (user, match, resultado 1/X/2, placar A×B, `lockedAt`, pontos ganhos)
- **TournamentPrediction** (user, torneio, campeão, vice, melhor jogador, melhor goleiro, artilheiro, pontos)
- **ScoringRule** (por torneio: pts vitória/empate, pts placar exato, pts campeão, vice, melhor jogador, goleiro, artilheiro)
- **Comment** (match, user, texto, parent opcional) e **Report** (denúncia de comentário: motivo, status)
- **PointsLedger** (histórico auditável de pontos por evento) — base do ranking
- **AuditLog** (ações do admin)

## 3. Regras de negócio-chave

1. **Bloqueio de palpite**: servidor recusa palpite após o horário do jogo (nunca confiar no cliente). Palpites de torneio (campeão, vice, MVP…) fecham no início do torneio (configurável por torneio).
2. **Pontuação**: resultado correto = X pts; placar exato = mais pts (não cumulativo ou cumulativo — definir em `ScoringRule`); extras de torneio = pontuação maior. Valores configuráveis por torneio.
3. **Apuração idempotente**: ao admin salvar/corrigir resultado, recalcula os pontos daquele jogo (apaga e regrava entradas do ledger). Mesma lógica ao fechar o torneio (prêmios individuais e campeão/vice).
4. **Ranking**: geral e por torneio (e por turma, opcional). Desempate: mais placares exatos → mais acertos de resultado → menos palpites errados → cadastro mais antigo. Calculado via view/consulta agregada sobre o ledger (cache curto).
5. **Sem dinheiro**: só pontos; nenhum conceito de saldo/moeda.

## 4. Telas

**Aluno (mobile-first, bottom-nav)**: Início (jogos de hoje/próximos), Torneios, Jogo (palpite + comentários + denunciar), Meus palpites, Ranking, Perfil (avatar, tema, estatísticas, histórico).
**Admin**: Dashboard, Torneios/Fases/Grupos, Times, Jogadores, Jogos, Lançar resultado/eventos, Prêmios finais (campeão, vice, MVP, goleiro, artilheiro), Moderação (denúncias, ocultar comentário, banir usuário), Usuários, Regras de pontuação.

UX: poucos textos, ícones (Lucide), cards grandes, feedback com toasts, estados vazios curtos. Paleta verde (ex.: primária `#16A34A`, fundo claro `#F6FBF7`, escuro `#0B1F14`) com tema claro/escuro via variáveis CSS do Tailwind.

## 5. Funcionalidades extras (previstas para cumprir a proposta)

- Cadastro de **turma/série** e ranking por turma (essência do interclasse)
- **Moderação**: denúncias de comentários, ocultar/excluir, silenciar usuário; filtro básico de palavrões
- **LGPD / menores**: aviso de privacidade, apelido em vez de nome real no ranking público, coleta mínima de dados, recuperação de senha via e-mail ou reset pelo admin
- **Notificações** leves (PWA push opcional) e lembrete de jogo prestes a começar
- **Auditoria** das ações do admin e correção de resultado com recálculo
- Compartilhar perfil/ranking, selos de conquista (fase 2)
- Rate limiting e proteção anti-spam em comentários e login

## 6. Fases de execução

| Fase | Entregas | Pronto quando |
|---|---|---|
| **0. Fundação** | Monorepo, projetos Spring/Next, `docker-compose` local (Postgres 17), Flyway base, CI básica, tema verde + dark/light, shell PWA | `docker compose up` roda web+api+db; app instalável |
| **1. Auth e usuários** | Cadastro, login, JWT cookie, papéis, perfil, avatar upload | Aluno cria conta e admin é semeado por env |
| **2. Admin: cadastros** | CRUD de torneio, fases, grupos, times, jogadores, jogos, upload de imagens | Admin monta um interclasse completo |
| **3. Palpites** | Palpite de jogo (resultado + placar) com lock; palpite de torneio; "meus palpites" | Servidor bloqueia após início do jogo (teste) |
| **4. Resultados e pontuação** | Lançar resultado/eventos, motor de pontuação idempotente, ledger, regras por torneio | Alterar resultado recalcula pontos corretamente (testes unitários) |
| **5. Ranking** | Geral, por torneio, por turma, desempate, paginação | Ranking bate com cálculo de referência |
| **6. Comentários e denúncias** | Thread por jogo, denunciar, painel de moderação | Admin oculta comentário denunciado |
| **7. Polimento** | Tabela de grupos, chaveamento visual, notificações, acessibilidade, performance (Lighthouse PWA ≥ 90) | Auditoria Lighthouse OK |
| **8. Deploy Dokku** | Apps, `postgres:create --image-version 17`, `storage:mount`, domínios, SSL, backup do banco e do volume, healthcheck | Produção no ar com backups agendados |

## 7. Qualidade e segurança

- Testes: JUnit + Testcontainers (Postgres 17) para pontuação, lock e ranking; Playwright para fluxo palpitar → resultado → ranking
- Validação server-side, CORS restrito, CSRF (cookie SameSite), limite de upload (tipo/tamanho), sanitização de comentários
- OpenAPI gerado → cliente tipado no front
- Logs estruturados e `/actuator/health` para o Dokku

## 8. Pontos a confirmar antes de começar

1. **"Report"** = denúncia de comentário (assumido) ou relatório/estatísticas por jogo?
2. Placar exato **soma** com o acerto de resultado ou **substitui** (ex.: 3 pts resultado, +5 placar)? Sugestão: soma.
3. Palpite de campeão/vice/MVP fecha no início do torneio ou a cada fase?
4. Login por e-mail ou por usuário/matrícula (alunos podem não ter e-mail)?
5. Esporte único (futsal/futebol) ou vários? Afeta eventos e "melhor goleiro".
6. Haverá prorrogação/pênaltis nos mata-matas? (define como valida "vitória" e "campeão")
