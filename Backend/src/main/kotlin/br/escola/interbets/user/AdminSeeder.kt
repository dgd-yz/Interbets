package br.escola.interbets.user

import org.slf4j.LoggerFactory
import org.springframework.beans.factory.annotation.Value
import org.springframework.boot.ApplicationArguments
import org.springframework.boot.ApplicationRunner
import org.springframework.security.crypto.password.PasswordEncoder
import org.springframework.stereotype.Component

/** Cria o primeiro administrador a partir de ADMIN_USERNAME / ADMIN_PASSWORD, se ainda não existir. */
@Component
class AdminSeeder(
    private val users: UserRepository,
    private val encoder: PasswordEncoder,
    @Value("\${app.admin.username}") private val username: String,
    @Value("\${app.admin.password}") private val password: String,
) : ApplicationRunner {

    private val log = LoggerFactory.getLogger(javaClass)

    override fun run(args: ApplicationArguments) {
        if (username.isBlank() || password.isBlank()) return
        val login = username.trim().lowercase()
        if (users.existsByUsername(login)) return
        users.save(User(name = "Admin", username = login, passwordHash = encoder.encode(password)!!, role = Role.ADMIN))
        log.info("Administrador '{}' criado", login)
    }
}
