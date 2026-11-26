-- Baseline: o esquema de domínio entra a partir da Fase 1.
CREATE TABLE app_meta (
    key   VARCHAR(64) PRIMARY KEY,
    value VARCHAR(255) NOT NULL
);

INSERT INTO app_meta (key, value) VALUES ('schema_phase', '0');
