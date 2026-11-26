package br.escola.interbets.ranking

import br.escola.interbets.auth.CurrentUser
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.security.oauth2.jwt.Jwt
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.RestController

data class MySummary(
    val position: Int?,
    val totalPlayers: Int,
    val points: Int,
    val exactHits: Int,
    val outcomeHits: Int,
    val misses: Int,
    val predictions: Long,
)

@RestController
@RequestMapping("/api/ranking")
class RankingController(
    private val svc: RankingService,
    private val currentUser: CurrentUser,
    private val predictions: br.escola.interbets.predictions.PredictionRepository,
) {
    @GetMapping
    fun ranking(
        @AuthenticationPrincipal jwt: Jwt,
        @RequestParam(required = false) tournamentId: Long?,
        @RequestParam(required = false) schoolClass: String?,
        @RequestParam(defaultValue = "0") page: Int,
        @RequestParam(defaultValue = "20") size: Int,
    ) = svc.ranking(
        tournamentId,
        schoolClass?.trim()?.uppercase()?.ifEmpty { null },
        page.coerceAtLeast(0),
        size.coerceIn(1, 50),
        currentUser.require(jwt).id!!,
    )

    /** Resumo do aluno logado: posição no ranking geral, pontos e acertos. */
    @GetMapping("/me")
    fun me(@AuthenticationPrincipal jwt: Jwt): MySummary {
        val user = currentUser.require(jwt)
        val page = svc.ranking(null, null, 0, 1, user.id!!)
        val me = page.me
        return MySummary(
            position = me?.position, totalPlayers = page.total, points = me?.points ?: 0,
            exactHits = me?.exactHits ?: 0, outcomeHits = me?.outcomeHits ?: 0, misses = me?.misses ?: 0,
            predictions = predictions.countByUserId(user.id!!),
        )
    }

    @GetMapping("/by-class")
    fun byClass(@RequestParam(required = false) tournamentId: Long?) = svc.classes(tournamentId)

    @GetMapping("/classes")
    fun classes() = svc.classNames()
}
