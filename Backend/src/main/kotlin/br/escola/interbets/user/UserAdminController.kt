package br.escola.interbets.user

import jakarta.validation.constraints.Max
import jakarta.validation.constraints.Min
import org.springframework.data.domain.PageRequest
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query
import org.springframework.http.HttpStatus
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.security.oauth2.jwt.Jwt
import org.springframework.transaction.annotation.Transactional
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.RestController
import org.springframework.web.server.ResponseStatusException
import java.time.Duration
import java.time.Instant

data class AdminUserDto(
    val id: Long, val name: String, val username: String, val schoolClass: String?,
    val role: Role, val banned: Boolean, val mutedUntil: Instant?, val createdAt: Instant,
)

data class BanRequest(val banned: Boolean)
data class MuteRequest(@field:Min(0) @field:Max(720) val hours: Int)

fun User.toAdminDto() = AdminUserDto(id!!, name, username, schoolClass, role, banned, mutedUntil, createdAt)

interface UserSearchRepository : JpaRepository<User, Long> {
    @Query("select u from User u where lower(u.name) like :q or lower(u.username) like :q order by u.id desc")
    fun search(q: String, page: PageRequest): List<User>
}

@RestController
@RequestMapping("/api/admin/users")
class UserAdminController(private val users: UserSearchRepository) {

    @GetMapping
    fun list(@RequestParam(defaultValue = "") q: String): List<AdminUserDto> =
        users.search("%${q.trim().lowercase()}%", PageRequest.of(0, 50)).map { it.toAdminDto() }

    @PostMapping("/{id}/ban")
    @Transactional
    fun ban(@AuthenticationPrincipal jwt: Jwt, @PathVariable id: Long, @RequestBody r: BanRequest): AdminUserDto {
        val u = target(jwt, id)
        u.banned = r.banned
        return u.toAdminDto()
    }

    /** `hours` = 0 remove o silenciamento. */
    @PostMapping("/{id}/mute")
    @Transactional
    fun mute(@AuthenticationPrincipal jwt: Jwt, @PathVariable id: Long, @RequestBody r: MuteRequest): AdminUserDto {
        val u = target(jwt, id)
        u.mutedUntil = if (r.hours == 0) null else Instant.now().plus(Duration.ofHours(r.hours.toLong()))
        return u.toAdminDto()
    }

    private fun target(jwt: Jwt, id: Long): User {
        val u = users.findById(id).orElse(null) ?: throw ResponseStatusException(HttpStatus.NOT_FOUND, "Usuário não encontrado")
        if (u.role == Role.ADMIN || u.id == jwt.subject.toLong()) {
            throw ResponseStatusException(HttpStatus.BAD_REQUEST, "Não é possível aplicar a administradores")
        }
        return u
    }
}
