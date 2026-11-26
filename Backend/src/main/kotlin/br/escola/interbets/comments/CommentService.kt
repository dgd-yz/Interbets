package br.escola.interbets.comments

import br.escola.interbets.catalog.CatalogService
import br.escola.interbets.catalog.GameRepository
import br.escola.interbets.catalog.TournamentRepository
import br.escola.interbets.catalog.TournamentStatus
import br.escola.interbets.user.Role
import br.escola.interbets.user.User
import br.escola.interbets.user.UserRepository
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotNull
import jakarta.validation.constraints.Size
import org.springframework.data.domain.PageRequest
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import org.springframework.web.server.ResponseStatusException
import java.time.Duration
import java.time.Instant

data class CommentRequest(
    @field:NotBlank(message = "Escreva algo") @field:Size(max = 500, message = "Máximo 500 caracteres") val body: String,
    val parentId: Long? = null,
)

data class ReportRequest(
    @field:NotNull(message = "Escolha o motivo") val reason: ReportReason?,
    @field:Size(max = 200) val details: String? = null,
)

data class CommentDto(
    val id: Long,
    val parentId: Long?,
    val userId: Long,
    val userName: String,
    val avatarUrl: String?,
    val schoolClass: String?,
    /** Nulo quando o comentário foi ocultado ou apagado (exceto para admins). */
    val body: String?,
    val status: CommentStatus,
    val createdAt: Instant,
    val mine: Boolean,
    val reported: Boolean,
)

data class ReportItem(
    val commentId: Long,
    val body: String,
    val commentStatus: CommentStatus,
    val authorId: Long,
    val authorName: String,
    val authorUsername: String,
    val gameId: Long,
    val gameLabel: String,
    val reports: Int,
    val reasons: List<ReportReason>,
    val latestAt: Instant,
)

enum class ModerationAction { HIDE, KEEP }
data class ModerationRequest(@field:NotNull val action: ModerationAction?)

private fun bad(msg: String): Nothing = throw ResponseStatusException(HttpStatus.BAD_REQUEST, msg)
private fun notFound(what: String): Nothing = throw ResponseStatusException(HttpStatus.NOT_FOUND, "$what não encontrado")

@Service
class CommentService(
    private val comments: CommentRepository,
    private val reports: ReportRepository,
    private val users: UserRepository,
    private val games: GameRepository,
    private val tournaments: TournamentRepository,
    private val catalog: CatalogService,
) {
    companion object {
        const val AUTO_HIDE_AT = 3L
        const val MAX_PER_MINUTE = 5L
        const val MAX_LOADED = 500
    }

    private fun requireGame(id: Long) {
        val g = games.findById(id).orElse(null) ?: notFound("Jogo")
        val t = tournaments.findById(g.tournamentId).orElse(null)
        if (t == null || t.status == TournamentStatus.DRAFT) notFound("Jogo")
    }

    private fun toDto(c: Comment, author: User?, viewer: User, reportedIds: Set<Long>): CommentDto {
        val canSee = c.status == CommentStatus.VISIBLE || viewer.role == Role.ADMIN
        return CommentDto(
            id = c.id!!, parentId = c.parentId, userId = c.userId,
            userName = author?.name ?: "Aluno",
            avatarUrl = author?.avatarPath?.let { "/uploads/$it" },
            schoolClass = author?.schoolClass,
            body = if (canSee) c.body else null,
            status = c.status, createdAt = c.createdAt,
            mine = c.userId == viewer.id, reported = c.id in reportedIds,
        )
    }

    @Transactional(readOnly = true)
    fun list(gameId: Long, viewer: User): List<CommentDto> {
        requireGame(gameId)
        val list = comments.findByGameIdOrderByCreatedAtAsc(gameId, PageRequest.of(0, MAX_LOADED))
        val authors = users.findAllById(list.map { it.userId }.toSet()).associateBy { it.id!! }
        val reported = reports.findByReporterIdAndCommentIdIn(viewer.id!!, list.map { it.id!! }).map { it.commentId }.toSet()
        return list.map { toDto(it, authors[it.userId], viewer, reported) }
    }

    @Transactional
    fun create(gameId: Long, user: User, r: CommentRequest): CommentDto {
        requireGame(gameId)
        val now = Instant.now()
        if (user.mutedUntil?.isAfter(now) == true) throw ResponseStatusException(HttpStatus.FORBIDDEN, "Você está silenciado")
        if (comments.countByUserIdAndCreatedAtAfter(user.id!!, now.minus(Duration.ofMinutes(1))) >= MAX_PER_MINUTE) {
            throw ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Calma! Aguarde um pouco")
        }
        val text = r.body.trim()
        if (text.isEmpty()) bad("Escreva algo")

        // Respostas ficam sempre no primeiro nível: responder a uma resposta anexa à mesma conversa.
        val rootId = r.parentId?.let {
            val parent = comments.findById(it).orElse(null)
            if (parent == null || parent.gameId != gameId) bad("Comentário inválido")
            parent.parentId ?: parent.id
        }
        val saved = comments.save(Comment(gameId = gameId, userId = user.id!!, parentId = rootId, body = ProfanityFilter.mask(text)))
        return toDto(saved, user, user, emptySet())
    }

    @Transactional
    fun delete(id: Long, user: User) {
        val c = comments.findById(id).orElse(null) ?: notFound("Comentário")
        c.status = when {
            c.userId == user.id -> CommentStatus.DELETED
            user.role == Role.ADMIN -> CommentStatus.HIDDEN
            else -> throw ResponseStatusException(HttpStatus.FORBIDDEN, "Sem permissão")
        }
    }

    @Transactional
    fun report(id: Long, user: User, r: ReportRequest) {
        val c = comments.findById(id).orElse(null) ?: notFound("Comentário")
        if (c.userId == user.id) bad("Você não pode denunciar o próprio comentário")
        if (c.status != CommentStatus.VISIBLE) bad("Comentário indisponível")
        if (reports.existsByCommentIdAndReporterId(id, user.id!!)) {
            throw ResponseStatusException(HttpStatus.CONFLICT, "Você já denunciou este comentário")
        }
        reports.save(Report(commentId = id, reporterId = user.id!!, reason = r.reason!!, details = r.details?.trim()?.ifEmpty { null }))
        // Muitas denúncias de pessoas diferentes ocultam o comentário até um admin revisar.
        if (reports.countByCommentIdAndStatus(id, ReportStatus.PENDING) >= AUTO_HIDE_AT) c.status = CommentStatus.HIDDEN
    }

    // ---------- Moderação ----------

    @Transactional(readOnly = true)
    fun pending(): List<ReportItem> {
        val byComment = reports.findByStatusOrderByCreatedAtDesc(ReportStatus.PENDING).groupBy { it.commentId }
        val cs = comments.findAllById(byComment.keys).associateBy { it.id!! }
        val authors = users.findAllById(cs.values.map { it.userId }.toSet()).associateBy { it.id!! }
        val gameDtos = catalog.gameDtos(games.findAllById(cs.values.map { it.gameId }.toSet()).toList()).associateBy { it.id }
        return byComment.mapNotNull { (cid, rs) ->
            val c = cs[cid] ?: return@mapNotNull null
            val a = authors[c.userId]
            val g = gameDtos[c.gameId]
            ReportItem(
                commentId = cid, body = c.body, commentStatus = c.status,
                authorId = c.userId, authorName = a?.name ?: "?", authorUsername = a?.username ?: "?",
                gameId = c.gameId, gameLabel = g?.let { "${it.home.name} x ${it.away.name}" } ?: "",
                reports = rs.size, reasons = rs.map { it.reason }.distinct(), latestAt = rs.maxOf { it.createdAt },
            )
        }.sortedByDescending { it.latestAt }
    }

    /** HIDE oculta o comentário e encerra as denúncias; KEEP mantém/restaura e as descarta. */
    @Transactional
    fun moderate(commentId: Long, action: ModerationAction) {
        val c = comments.findById(commentId).orElse(null) ?: notFound("Comentário")
        val pending = reports.findByCommentIdAndStatus(commentId, ReportStatus.PENDING)
        when (action) {
            ModerationAction.HIDE -> {
                c.status = CommentStatus.HIDDEN
                pending.forEach { it.status = ReportStatus.RESOLVED }
            }
            ModerationAction.KEEP -> {
                if (c.status == CommentStatus.HIDDEN) c.status = CommentStatus.VISIBLE
                pending.forEach { it.status = ReportStatus.DISMISSED }
            }
        }
    }
}
