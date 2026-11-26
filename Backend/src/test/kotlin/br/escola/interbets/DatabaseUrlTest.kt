package br.escola.interbets

import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Test

class DatabaseUrlTest {
    @Test
    fun `converte a DATABASE_URL do Dokku para JDBC`() {
        val cfg = databaseUrlToJdbc("postgres://postgres:s3nh%40forte@dokku-postgres-interbets-db:5432/interbets_db")
        assertEquals("jdbc:postgresql://dokku-postgres-interbets-db:5432/interbets_db", cfg.url)
        assertEquals("postgres", cfg.username)
        assertEquals("s3nh@forte", cfg.password)
    }

    @Test
    fun `usa a porta padrao e mantem parametros`() {
        val cfg = databaseUrlToJdbc("postgres://u:p@db/app?sslmode=disable")
        assertEquals("jdbc:postgresql://db:5432/app?sslmode=disable", cfg.url)
    }
}
