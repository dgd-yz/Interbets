ALTER TABLE tournaments ADD COLUMN predictions_close_at TIMESTAMPTZ;

CREATE TABLE predictions (
    id         BIGSERIAL PRIMARY KEY,
    user_id    BIGINT      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    game_id    BIGINT      NOT NULL REFERENCES matches (id) ON DELETE CASCADE,
    outcome    VARCHAR(8)  NOT NULL,
    home_score INT,
    away_score INT,
    points     INT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (user_id, game_id)
);
CREATE INDEX idx_predictions_game ON predictions (game_id);

CREATE TABLE tournament_predictions (
    id                   BIGSERIAL PRIMARY KEY,
    user_id              BIGINT      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    tournament_id        BIGINT      NOT NULL REFERENCES tournaments (id) ON DELETE CASCADE,
    champion_team_id     BIGINT REFERENCES teams (id) ON DELETE SET NULL,
    runner_up_team_id    BIGINT REFERENCES teams (id) ON DELETE SET NULL,
    best_player_id       BIGINT REFERENCES players (id) ON DELETE SET NULL,
    best_goalkeeper_id   BIGINT REFERENCES players (id) ON DELETE SET NULL,
    top_scorer_id        BIGINT REFERENCES players (id) ON DELETE SET NULL,
    points               INT,
    created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (user_id, tournament_id)
);
