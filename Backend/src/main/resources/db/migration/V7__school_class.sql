-- Turma agora é uma lista fixa: 1A, 1B, 2C, 2D, 3A, 3B ou EXTERNO.
-- Valores antigos fora da lista (e alunos sem turma) viram público externo.
UPDATE users
SET school_class = CASE
        WHEN upper(trim(school_class)) IN ('1A', '1B', '2C', '2D', '3A', '3B', 'EXTERNO') THEN upper(trim(school_class))
        ELSE 'EXTERNO'
    END
WHERE role = 'USER';
