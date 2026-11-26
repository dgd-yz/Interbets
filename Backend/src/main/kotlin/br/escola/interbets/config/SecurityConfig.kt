package br.escola.interbets.config

import br.escola.interbets.auth.AUTH_COOKIE
import com.nimbusds.jose.jwk.source.ImmutableSecret
import org.springframework.beans.factory.annotation.Value
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.http.HttpMethod
import org.springframework.security.config.annotation.web.builders.HttpSecurity
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer
import org.springframework.security.config.http.SessionCreationPolicy
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder
import org.springframework.security.crypto.password.PasswordEncoder
import org.springframework.security.oauth2.jose.jws.MacAlgorithm
import org.springframework.security.oauth2.jwt.JwtDecoder
import org.springframework.security.oauth2.jwt.JwtEncoder
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter
import org.springframework.security.oauth2.server.resource.web.BearerTokenResolver
import org.springframework.security.web.SecurityFilterChain
import javax.crypto.spec.SecretKeySpec

/**
 * JWT guardado em cookie httpOnly (SameSite=Lax). Como a API só aceita JSON/multipart
 * e o cookie é Lax, CSRF clássico fica desativado.
 */
@Configuration
class SecurityConfig(@Value("\${app.jwt.secret}") private val secret: String) {

    private val key by lazy {
        require(secret.toByteArray().size >= 32) { "app.jwt.secret precisa ter 32+ bytes" }
        SecretKeySpec(secret.toByteArray(), "HmacSHA256")
    }

    @Bean
    fun filterChain(http: HttpSecurity): SecurityFilterChain =
        http
            .csrf { it.disable() }
            .httpBasic(AbstractHttpConfigurer<*, *>::disable)
            .formLogin(AbstractHttpConfigurer<*, *>::disable)
            .sessionManagement { it.sessionCreationPolicy(SessionCreationPolicy.STATELESS) }
            .authorizeHttpRequests {
                it.requestMatchers("/api/auth/**", "/api/ping", "/uploads/**", "/actuator/health/**", "/error").permitAll()
                    .requestMatchers(HttpMethod.GET, "/api/tournaments", "/api/tournaments/**", "/api/games/upcoming").permitAll()
                    .requestMatchers("/api/admin/**").hasRole("ADMIN")
                    .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                    .anyRequest().authenticated()
            }
            .oauth2ResourceServer { rs ->
                rs.bearerTokenResolver(cookieResolver())
                rs.jwt { jwt -> jwt.jwtAuthenticationConverter(authConverter()) }
            }
            .build()

    /**
     * Lê o token do cookie. Cookie vencido ou assinado com outra chave (ex.: o segredo mudou)
     * é tratado como visitante, para não bloquear login, cadastro e páginas públicas com 401.
     */
    private fun cookieResolver(): BearerTokenResolver {
        val decoder = jwtDecoder()
        return BearerTokenResolver { request ->
            request.cookies?.firstOrNull { it.name == AUTH_COOKIE }?.value
                ?.takeIf { it.isNotBlank() }
                ?.takeIf { runCatching { decoder.decode(it) }.isSuccess }
        }
    }

    private fun authConverter() = JwtAuthenticationConverter().apply {
        setJwtGrantedAuthoritiesConverter(
            JwtGrantedAuthoritiesConverter().apply {
                setAuthoritiesClaimName("roles")
                setAuthorityPrefix("ROLE_")
            },
        )
    }

    @Bean
    fun jwtEncoder(): JwtEncoder = NimbusJwtEncoder(ImmutableSecret(key))

    @Bean
    fun jwtDecoder(): JwtDecoder = NimbusJwtDecoder.withSecretKey(key).macAlgorithm(MacAlgorithm.HS256).build()

    @Bean
    fun passwordEncoder(): PasswordEncoder = BCryptPasswordEncoder()
}
