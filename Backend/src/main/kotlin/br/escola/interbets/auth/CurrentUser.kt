package br.escola.interbets.auth

import br.escola.interbets.user.User
import br.escola.interbets.user.UserRepository
import org.springframework.http.HttpStatus
import org.springframework.security.oauth2.jwt.Jwt
import org.springframework.stereotype.Component
import org.springframework.web.server.ResponseStatusException

/** Carrega o usuário do banco a cada chamada: token de conta apagada ou bloqueada deixa de valer. */
@Component
class CurrentUser(private val users: UserRepository) {
    fun require(jwt: Jwt): User {
        val user = users.findById(jwt.subject.toLong()).orElse(null)
            ?: throw ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sessão inválida")
        if (user.banned) throw ResponseStatusException(HttpStatus.FORBIDDEN, "Conta bloqueada")
        return user
    }
}
