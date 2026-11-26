package br.escola.interbets.comments

import br.escola.interbets.auth.CurrentUser
import br.escola.interbets.catalog.CatalogService
import jakarta.validation.Valid
import org.springframework.http.HttpStatus
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.security.oauth2.jwt.Jwt
import org.springframework.web.bind.annotation.DeleteMapping
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController

@RestController
class CommentController(
    private val svc: CommentService,
    private val catalog: CatalogService,
    private val currentUser: CurrentUser,
) {
    @GetMapping("/api/games/upcoming")
    fun upcoming(@RequestParam(defaultValue = "20") limit: Int) = catalog.upcoming(limit.coerceIn(1, 50))

    @GetMapping("/api/games/{id}")
    fun game(@PathVariable id: Long) = catalog.gameView(id)

    @GetMapping("/api/games/{id}/comments")
    fun list(@AuthenticationPrincipal jwt: Jwt, @PathVariable id: Long) = svc.list(id, currentUser.require(jwt))

    @PostMapping("/api/games/{id}/comments")
    @ResponseStatus(HttpStatus.CREATED)
    fun create(@AuthenticationPrincipal jwt: Jwt, @PathVariable id: Long, @Valid @RequestBody r: CommentRequest) =
        svc.create(id, currentUser.require(jwt), r)

    @DeleteMapping("/api/comments/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun delete(@AuthenticationPrincipal jwt: Jwt, @PathVariable id: Long) = svc.delete(id, currentUser.require(jwt))

    @PostMapping("/api/comments/{id}/report")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun report(@AuthenticationPrincipal jwt: Jwt, @PathVariable id: Long, @Valid @RequestBody r: ReportRequest) =
        svc.report(id, currentUser.require(jwt), r)

    // ---- Moderação (admin) ----

    @GetMapping("/api/admin/reports")
    fun reports() = svc.pending()

    @PostMapping("/api/admin/comments/{id}/moderate")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun moderate(@PathVariable id: Long, @Valid @RequestBody r: ModerationRequest) = svc.moderate(id, r.action!!)
}
