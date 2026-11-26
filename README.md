# Interbets

**Bolão educativo do interclasse.** Os alunos palpitam nos jogos dos torneios da escola, ganham pontos
quando acertam e disputam um ranking. É um app instalável no celular (PWA), feito para a comunidade escolar.

> **Projeto educativo, sem dinheiro.** O Interbets não aceita apostas nem pagamentos de nenhum tipo:
> não existe saldo, depósito, prêmio em dinheiro ou qualquer valor envolvido. Os palpites valem só
> pontos de um ranking, como um jogo de adivinhação. A ideia é aproximar os alunos dos jogos da escola,
> praticar estatística e raciocínio de forma lúdica e estimular a convivência entre as turmas.

## O que dá para fazer

**Alunos**
- Criar conta com apelido, turma (1ª a 3ª série ou público externo) e e-mail.
- Palpitar no vencedor de cada jogo e, se quiser, cravar o placar exato, até o horário da partida.
- Escolher campeão, vice, melhor jogador, melhor goleiro e artilheiro de cada torneio.
- Acompanhar placar ao vivo, tabela dos grupos e chaveamento do mata-mata.
- Ver o ranking geral, por torneio, por turma e entre turmas.
- Comentar os jogos (com filtro de palavrões) e denunciar comentários.
- Instalar o app na tela inicial do celular.

**Administração**
- Assistente para criar torneios: grupos + mata-mata, só mata-mata ou pontos corridos, com fases,
  grupos e tabela de jogos montados automaticamente.
- Times com cor da camisa, escudo e elenco.
- Central de resultados: lançar placar, marcar "ao vivo", encerrar e corrigir jogos.
- Regras de pontuação por torneio e resultado final (campeão e destaques).
- Moderação de denúncias e gestão de usuários (silenciar e bloquear).

### Como funciona a pontuação

| Acerto | Pontos (padrão) |
|---|---|
| Vencedor do jogo (ou empate) | 3 |
| Placar exato (bônus, soma ao acerto do vencedor) | +5 |
| Campeão | 15 |
| Vice | 10 |
| Melhor jogador, melhor goleiro, artilheiro | 10 cada |

Os valores podem ser mudados em cada torneio. Corrigir um resultado ou mudar as regras recalcula tudo
sem duplicar pontos. Empates no ranking são desfeitos por placares exatos, depois acertos de vencedor,
depois menos erros e, por fim, quem se cadastrou antes.

### Privacidade

Pensado para alunos menores de idade: o ranking mostra só o apelido e a turma, o e-mail não aparece
para outros usuários e as senhas são guardadas com hash (BCrypt).

## Tecnologias

| Parte | Stack |
|---|---|
| Frontend | Next.js (App Router), React, Tailwind CSS, Lucide Icons, PWA |
| Backend | Spring Boot 4 + Kotlin, Spring Security (JWT em cookie httpOnly), JPA, Flyway |
| Banco | PostgreSQL 17 |
| Infra | Docker Compose para desenvolvimento, Dokku para produção |

```
Interbets/
├── Backend/            API Spring Boot (Kotlin)
├── Frontend/           Site Next.js (PWA)
├── deploy/             Scripts e guia do Dokku
├── docker-compose.yml  Ambiente local completo
└── PLANO.md            Plano de ação e decisões do projeto
```

## Rodar localmente

Precisa só do [Docker Desktop](https://www.docker.com/products/docker-desktop/).

```bash
git clone https://github.com/dgd-yz/Interbets.git
cd Interbets
cp .env.example .env      # defina ADMIN_PASSWORD e JWT_SECRET
docker compose up --build
```

| Serviço | Endereço |
|---|---|
| Site | http://localhost:3000 |
| API | http://localhost:8081/api/ping |
| Postgres | localhost:5433 (usuário e senha `interbets`) |

O primeiro administrador é criado com `ADMIN_USERNAME` e `ADMIN_PASSWORD` do `.env`.
Com `SEED_DEMO=true`, o banco vazio recebe dados de demonstração: 6 times, 3 torneios, jogos com
resultados e 14 alunos com palpites (todos com a senha `aluno123`). Use só no seu computador.

### Variáveis (`.env`)

| Variável | Para que serve |
|---|---|
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` | Primeiro administrador (criado só se ainda não existir) |
| `JWT_SECRET` | Assina as sessões; use 32 caracteres ou mais |
| `SEED_DEMO` | `true` cria os dados de demonstração |
| `API_PORT` / `DB_PORT` | Portas no seu computador (padrão 8081 e 5433) |

### Desenvolvimento

```bash
docker compose up -d db api   # banco e API
cd Frontend
npm install
API_URL=http://localhost:8081 npm run dev
```

O backend compila dentro do Docker. Com JDK 21 e Gradle instalados, também dá para rodar
`gradle bootRun` na pasta `Backend`.

### Testes

```bash
docker build -f Backend/Dockerfile.test Backend --progress=plain   # testes do backend, sem JDK local
cd Frontend && npm run lint && npm run build
```

## Produção

O deploy é feito no [Dokku](https://dokku.com), num servidor próprio: o site fica público com HTTPS,
a API só na rede interna, o Postgres 17 pelo plugin oficial e as fotos num volume fora dos containers,
com backup diário. O passo a passo está em [deploy/README.md](deploy/README.md).

## Licença e uso

Projeto educativo, feito para uso escolar e sem fins lucrativos.
