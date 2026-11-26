package br.escola.interbets.predictions

import br.escola.interbets.auth.CurrentUser
import jakarta.validation.Valid
import org.springframework.http.HttpStatus
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.security.oauth2.jwt.Jwt
import org.springframework.web.bind.annotation.DeleteMapping
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PutMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController

@RestController
class PredictionController(
    private val svc: PredictionService,
    private val currentUser: CurrentUser,
) {
    private fun uid(jwt: Jwt) = currentUser.require(jwt).id!!

    @GetMapping("/api/me/predictions")
    fun mine(@AuthenticationPrincipal jwt: Jwt, @RequestParam(required = false) tournamentId: Long?) =
        svc.list(uid(jwt), tournamentId)

    @PutMapping("/api/games/{id}/prediction")
    fun save(@AuthenticationPrincipal jwt: Jwt, @PathVariable id: Long, @Valid @RequestBody r: PredictionRequest) =
        svc.save(uid(jwt), id, r)

    @DeleteMapping("/api/games/{id}/prediction")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun delete(@AuthenticationPrincipal jwt: Jwt, @PathVariable id: Long) = svc.delete(uid(jwt), id)

    @GetMapping("/api/me/tournaments/{id}/prediction")
    fun extra(@AuthenticationPrincipal jwt: Jwt, @PathVariable id: Long) = svc.getExtra(uid(jwt), id)

    @PutMapping("/api/me/tournaments/{id}/prediction")
    fun saveExtra(@AuthenticationPrincipal jwt: Jwt, @PathVariable id: Long, @RequestBody r: ExtraRequest) =
        svc.saveExtra(uid(jwt), id, r)
}
