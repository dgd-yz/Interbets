CREATE TABLE tournaments (
    id         BIGSERIAL PRIMARY KEY,
    name       VARCHAR(80) NOT NULL,
    sport      VARCHAR(30) NOT NULL DEFAULT 'Futsal',
    status     VARCHAR(16) NOT NULL DEFAULT 'DRAFT',
    start_date DATE,
    end_date   DATE,
    logo_path  VARCHAR(200),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE stages (
    id            BIGSERIAL PRIMARY KEY,
    tournament_id BIGINT      NOT NULL REFERENCES tournaments (id) ON DELETE CASCADE,
    name          VARCHAR(60) NOT NULL,
    type          VARCHAR(16) NOT NULL,
    position      INT         NOT NULL DEFAULT 0
);
CREATE INDEX idx_stages_tournament ON stages (tournament_id);

CREATE TABLE tournament_groups (
    id            BIGSERIAL PRIMARY KEY,
    tournament_id BIGINT      NOT NULL REFERENCES tournaments (id) ON DELETE CASCADE,
    stage_id      BIGINT      NOT NULL REFERENCES stages (id) ON DELETE CASCADE,
    name          VARCHAR(30) NOT NULL
);
CREATE INDEX idx_groups_tournament ON tournament_groups (tournament_id);

CREATE TABLE teams (
    id           BIGSERIAL PRIMARY KEY,
    name         VARCHAR(60) NOT NULL,
    school_class VARCHAR(30),
    logo_path    VARCHAR(200),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE tournament_teams (
    id            BIGSERIAL PRIMARY KEY,
    tournament_id BIGINT NOT NULL REFERENCES tournaments (id) ON DELETE CASCADE,
    team_id       BIGINT NOT NULL REFERENCES teams (id),
    group_id      BIGINT REFERENCES tournament_groups (id) ON DELETE SET NULL,
    UNIQUE (tournament_id, team_id)
);

CREATE TABLE players (
    id           BIGSERIAL PRIMARY KEY,
    team_id      BIGINT      NOT NULL REFERENCES teams (id) ON DELETE CASCADE,
    name         VARCHAR(60) NOT NULL,
    position     VARCHAR(16) NOT NULL DEFAULT 'FIELD',
    shirt_number INT,
    photo_path   VARCHAR(200)
);
CREATE INDEX idx_players_team ON players (team_id);

CREATE TABLE matches (
    id            BIGSERIAL PRIMARY KEY,
    tournament_id BIGINT      NOT NULL REFERENCES tournaments (id) ON DELETE CASCADE,
    stage_id      BIGINT      NOT NULL REFERENCES stages (id),
    group_id      BIGINT REFERENCES tournament_groups (id) ON DELETE SET NULL,
    home_team_id  BIGINT      NOT NULL REFERENCES teams (id),
    away_team_id  BIGINT      NOT NULL REFERENCES teams (id),
    kickoff_at    TIMESTAMPTZ NOT NULL,
    venue         VARCHAR(80),
    status        VARCHAR(16) NOT NULL DEFAULT 'SCHEDULED',
    home_score    INT,
    away_score    INT,
    CHECK (home_team_id <> away_team_id)
);
CREATE INDEX idx_matches_tournament ON matches (tournament_id, kickoff_at);
