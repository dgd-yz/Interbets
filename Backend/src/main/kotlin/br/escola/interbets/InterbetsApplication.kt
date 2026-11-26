package br.escola.interbets

import org.springframework.boot.autoconfigure.SpringBootApplication
import org.springframework.boot.runApplication
import java.net.URI
import java.net.URLDecoder

@SpringBootApplication
class InterbetsApplication

data class JdbcConfig(val url: String, val username: String, val password: String)

/**
 * O Dokku (plugin dokku-postgres) entrega o banco como DATABASE_URL no formato
 * `postgres://usuario:senha@host:porta/banco`. O Spring precisa da URL JDBC separada.
 */
fun databaseUrlToJdbc(databaseUrl: String): JdbcConfig {
    val uri = URI(databaseUrl.trim())
    val (user, pass) = (uri.rawUserInfo ?: "").split(":", limit = 2).let { it[0] to it.getOrElse(1) { "" } }
    val port = if (uri.port > 0) uri.port else 5432
    val query = uri.rawQuery?.let { "?$it" } ?: ""
    return JdbcConfig(
        url = "jdbc:postgresql://${uri.host}:$port${uri.rawPath}$query",
        username = URLDecoder.decode(user, Charsets.UTF_8),
        password = URLDecoder.decode(pass, Charsets.UTF_8),
    )
}

fun main(args: Array<String>) {
    // Se só existir DATABASE_URL (Dokku), converte para as propriedades do Spring.
    val databaseUrl = System.getenv("DATABASE_URL")
    if (System.getenv("DATABASE_URL_JDBC").isNullOrBlank() && !databaseUrl.isNullOrBlank()) {
        val cfg = databaseUrlToJdbc(databaseUrl)
        System.setProperty("spring.datasource.url", cfg.url)
        System.setProperty("spring.datasource.username", cfg.username)
        System.setProperty("spring.datasource.password", cfg.password)
    }
    runApplication<InterbetsApplication>(*args)
}
