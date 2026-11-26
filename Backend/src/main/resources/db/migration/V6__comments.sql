ALTER TABLE users ADD COLUMN muted_until TIMESTAMPTZ;

CREATE TABLE comments (
    id         BIGSERIAL PRIMARY KEY,
    game_id    BIGINT       NOT NULL REFERENCES matches (id) ON DELETE CASCADE,
    user_id    BIGINT       NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    parent_id  BIGINT REFERENCES comments (id) ON DELETE CASCADE,
    body       VARCHAR(500) NOT NULL,
    status     VARCHAR(10)  NOT NULL DEFAULT 'VISIBLE',
    created_at TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX idx_comments_game ON comments (game_id, created_at);
CREATE INDEX idx_comments_user_time ON comments (user_id, created_at);

CREATE TABLE reports (
    id          BIGSERIAL PRIMARY KEY,
    comment_id  BIGINT      NOT NULL REFERENCES comments (id) ON DELETE CASCADE,
    reporter_id BIGINT      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    reason      VARCHAR(16) NOT NULL,
    details     VARCHAR(200),
    status      VARCHAR(12) NOT NULL DEFAULT 'PENDING',
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (comment_id, reporter_id)
);
CREATE INDEX idx_reports_status ON reports (status);
