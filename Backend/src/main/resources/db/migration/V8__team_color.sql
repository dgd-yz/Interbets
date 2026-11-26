-- Cor da camisa do time (usada nos cartões de jogo e no escudo padrão).
ALTER TABLE teams ADD COLUMN color VARCHAR(7);

UPDATE teams SET color = CASE school_class
    WHEN '1A' THEN '#0f9d58'
    WHEN '1B' THEN '#1e88e5'
    WHEN '2C' THEN '#f59e0b'
    WHEN '2D' THEN '#8e24aa'
    WHEN '3A' THEN '#e53935'
    WHEN '3B' THEN '#00897b'
    ELSE '#0b7a4b'
END;
