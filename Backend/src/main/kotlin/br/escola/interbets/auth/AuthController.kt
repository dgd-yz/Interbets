package br.escola.interbets.auth

import br.escola.interbets.user.User
import br.escola.interbets.user.UserRepository
import jakarta.servlet.http.HttpServletRequest
import jakarta.servlet.http.HttpServletResponse
import jakarta.validation.Valid
import org.springframework.beans.factory.annotation.Value
import org.springframework.http.HttpHeaders
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseCookie
import org.springframework.http.ResponseEntity
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.security.oauth2.jwt.Jwt
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.security.crypto.password.PasswordEncoder
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController
import org.springframework.web.server.ResponseStatusException
import java.time.Duration

const val AUTH_COOKIE = "ib_token"

@RestController
@RequestMapping("/api/auth")
class AuthController(
    private val users: UserRepository,
    private val encoder: PasswordEncoder,
    private val tokens: TokenService,
    private val limiter: LoginLimiter,
    private val currentUser: CurrentUser,
    @Value("\${app.cookie-secure}") private val cookieSecure: Boolean,
) {

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    fun register(@Valid @RequestBody req: RegisterRequest, res: HttpServletResponse): UserResponse {
        val username = req.username.lowercase()
        val email = req.email!!.trim().lowercase()
        if (users.existsByUsername(username)) throw conflict("Usuário já existe")
        if (users.existsByEmail(email)) throw conflict("E-mail já cadastrado")

        val user = users.save(
            User(
                name = req.name.trim(),
                username = username,
                email = email,
                passwordHash = encoder.encode(req.password)!!,
                schoolClass = req.schoolClass!!.trim().uppercase(),
            ),
        )
        setCookie(res, tokens.issue(user), tokens.ttl)
        return user.toResponse()
    }

    @PostMapping("/login")
    fun login(@Valid @RequestBody req: LoginRequest, request: HttpServletRequest, res: HttpServletResponse): UserResponse {
        val login = req.login.trim().lowercase()
        val key = "${request.remoteAddr}|$login"
        if (limiter.isBlocked(key)) {
            throw ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Muitas tentativas. Tente mais tarde")
        }
        val user = users.findByUsername(login) ?: users.findByEmail(login)
        if (user == null || !encoder.matches(req.password, user.passwordHash)) {
            limiter.recordFailure(key)
            throw ResponseStatusException(HttpStatus.UNAUTHORIZED, "Usuário ou senha inválidos")
        }
        if (user.banned) throw ResponseStatusException(HttpStatus.FORBIDDEN, "Conta bloqueada")
        limiter.reset(key)
        setCookie(res, tokens.issue(user), tokens.ttl)
        return user.toResponse()
    }

    /** Sessão atual: 200 com o usuário, ou 204 para visitante (sem gerar erro no navegador). */
    @GetMapping("/session")
    fun session(@AuthenticationPrincipal jwt: Jwt?): ResponseEntity<UserResponse> {
        if (jwt == null) return ResponseEntity.noContent().build()
        return ResponseEntity.ok(currentUser.require(jwt).toResponse())
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun logout(res: HttpServletResponse) = setCookie(res, "", Duration.ZERO)

    private fun conflict(msg: String) = ResponseStatusException(HttpStatus.CONFLICT, msg)

    private fun setCookie(res: HttpServletResponse, value: String, maxAge: Duration) {
        val cookie = ResponseCookie.from(AUTH_COOKIE, value)
            .httpOnly(true)
            .secure(cookieSecure)
            .sameSite("Lax")
            .path("/")
            .maxAge(maxAge)
            .build()
        res.addHeader(HttpHeaders.SET_COOKIE, cookie.toString())
    }
}
