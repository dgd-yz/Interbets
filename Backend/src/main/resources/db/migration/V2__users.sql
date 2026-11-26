CREATE TABLE users (
    id            BIGSERIAL PRIMARY KEY,
    name          VARCHAR(60)  NOT NULL,
    username      VARCHAR(30)  NOT NULL UNIQUE,
    email         VARCHAR(120) UNIQUE,
    password_hash VARCHAR(100) NOT NULL,
    school_class  VARCHAR(30),
    avatar_path   VARCHAR(200),
    role          VARCHAR(16)  NOT NULL DEFAULT 'USER',
    banned        BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);
