-- Prêmios reais do torneio (preenchidos pelo admin ao final)
ALTER TABLE tournaments
    ADD COLUMN champion_team_id    BIGINT REFERENCES teams (id)   ON DELETE SET NULL,
    ADD COLUMN runner_up_team_id   BIGINT REFERENCES teams (id)   ON DELETE SET NULL,
    ADD COLUMN best_player_id      BIGINT REFERENCES players (id) ON DELETE SET NULL,
    ADD COLUMN best_goalkeeper_id  BIGINT REFERENCES players (id) ON DELETE SET NULL,
    ADD COLUMN top_scorer_id       BIGINT REFERENCES players (id) ON DELETE SET NULL;

CREATE TABLE scoring_rules (
    tournament_id          BIGINT PRIMARY KEY REFERENCES tournaments (id) ON DELETE CASCADE,
    points_outcome         INT NOT NULL DEFAULT 3,
    points_exact_score     INT NOT NULL DEFAULT 5,
    points_champion        INT NOT NULL DEFAULT 15,
    points_runner_up       INT NOT NULL DEFAULT 10,
    points_best_player     INT NOT NULL DEFAULT 10,
    points_best_goalkeeper INT NOT NULL DEFAULT 10,
    points_top_scorer      INT NOT NULL DEFAULT 10
);

-- Histórico auditável: o ranking é calculado a partir daqui.
CREATE TABLE points_ledger (
    id            BIGSERIAL PRIMARY KEY,
    user_id       BIGINT      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    tournament_id BIGINT      NOT NULL REFERENCES tournaments (id) ON DELETE CASCADE,
    source_type   VARCHAR(24) NOT NULL,
    source_id     BIGINT      NOT NULL,
    points        INT         NOT NULL,
    outcome_hit   BOOLEAN     NOT NULL DEFAULT FALSE,
    exact_hit     BOOLEAN     NOT NULL DEFAULT FALSE,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (user_id, source_type, source_id)
);
CREATE INDEX idx_ledger_tournament_user ON points_ledger (tournament_id, user_id);
