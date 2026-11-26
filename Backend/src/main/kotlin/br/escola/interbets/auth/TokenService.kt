package br.escola.interbets.auth

import br.escola.interbets.user.User
import org.springframework.beans.factory.annotation.Value
import org.springframework.security.oauth2.jose.jws.MacAlgorithm
import org.springframework.security.oauth2.jwt.JwsHeader
import org.springframework.security.oauth2.jwt.JwtClaimsSet
import org.springframework.security.oauth2.jwt.JwtEncoder
import org.springframework.security.oauth2.jwt.JwtEncoderParameters
import org.springframework.stereotype.Service
import java.time.Duration
import java.time.Instant

@Service
class TokenService(
    private val encoder: JwtEncoder,
    @Value("\${app.jwt.ttl-hours}") private val ttlHours: Long,
) {
    val ttl: Duration get() = Duration.ofHours(ttlHours)

    fun issue(user: User): String {
        val now = Instant.now()
        val claims = JwtClaimsSet.builder()
            .issuer("interbets")
            .issuedAt(now)
            .expiresAt(now.plus(ttl))
            .subject(user.id.toString())
            .claim("roles", listOf(user.role.name))
            .build()
        val header = JwsHeader.with(MacAlgorithm.HS256).build()
        return encoder.encode(JwtEncoderParameters.from(header, claims)).tokenValue
    }
}
