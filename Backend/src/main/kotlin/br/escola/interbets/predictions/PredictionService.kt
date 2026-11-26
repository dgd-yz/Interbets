package br.escola.interbets.predictions

import br.escola.interbets.catalog.CatalogService
import br.escola.interbets.catalog.GameDto
import br.escola.interbets.catalog.GameRepository
import br.escola.interbets.catalog.PlayerPosition
import br.escola.interbets.catalog.PlayerRepository
import br.escola.interbets.catalog.TournamentRepository
import br.escola.interbets.catalog.TournamentStatus
import br.escola.interbets.catalog.TournamentTeamRepository
import jakarta.validation.constraints.NotNull
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import org.springframework.web.server.ResponseStatusException
import java.time.Instant

data class PredictionRequest(
    @field:NotNull(message = "Escolha o resultado") val outcome: Outcome?,
    val homeScore: Int? = null,
    val awayScore: Int? = null,
)

data class PredictionDto(
    val gameId: Long, val outcome: Outcome, val homeScore: Int?, val awayScore: Int?, val points: Int?,
)

data class PredictionItem(val prediction: PredictionDto, val game: GameDto)

data class ExtraRequest(
    val championTeamId: Long? = null,
    val runnerUpTeamId: Long? = null,
    val bestPlayerId: Long? = null,
    val bestGoalkeeperId: Long? = null,
    val topScorerId: Long? = null,
)

data class ExtraDto(
    val championTeamId: Long?, val runnerUpTeamId: Long?, val bestPlayerId: Long?,
    val bestGoalkeeperId: Long?, val topScorerId: Long?, val points: Int?,
)

data class ExtraResponse(val open: Boolean, val closesAt: Instant?, val prediction: ExtraDto?)

private fun bad(msg: String): Nothing = throw ResponseStatusException(HttpStatus.BAD_REQUEST, msg)
private fun notFound(what: String): Nothing = throw ResponseStatusException(HttpStatus.NOT_FOUND, "$what não encontrado")
private fun closed(): Nothing = throw ResponseStatusException(HttpStatus.CONFLICT, "Palpites encerrados")

fun Prediction.toDto() = PredictionDto(gameId, outcome, homeScore, awayScore, points)
fun TournamentPrediction.toDto() = ExtraDto(championTeamId, runnerUpTeamId, bestPlayerId, bestGoalkeeperId, topScorerId, points)

@Service
class PredictionService(
    private val predictions: PredictionRepository,
    private val extras: TournamentPredictionRepository,
    private val games: GameRepository,
    private val tournaments: TournamentRepository,
    private val tournamentTeams: TournamentTeamRepository,
    private val players: PlayerRepository,
    private val catalog: CatalogService,
) {

    // ---------- Palpites de jogo ----------

    @Transactional
    fun save(userId: Long, gameId: Long, r: PredictionRequest): PredictionDto {
        val game = games.findById(gameId).orElse(null) ?: notFound("Jogo")
        publicTournament(game.tournamentId)
        if (!PredictionRules.isOpen(Instant.now(), game.kickoffAt, game.status == br.escola.interbets.catalog.GameStatus.SCHEDULED)) closed()
        PredictionRules.validate(r.outcome!!, r.homeScore, r.awayScore)?.let { bad(it) }

        val p = predictions.findByUserIdAndGameId(userId, gameId) ?: Prediction(userId = userId, gameId = gameId, outcome = r.outcome)
        p.outcome = r.outcome
        p.homeScore = r.homeScore
        p.awayScore = r.awayScore
        p.updatedAt = Instant.now()
        return predictions.save(p).toDto()
    }

    @Transactional
    fun delete(userId: Long, gameId: Long) {
        val game = games.findById(gameId).orElse(null) ?: notFound("Jogo")
        if (!PredictionRules.isOpen(Instant.now(), game.kickoffAt, game.status == br.escola.interbets.catalog.GameStatus.SCHEDULED)) closed()
        predictions.findByUserIdAndGameId(userId, gameId)?.let { predictions.delete(it) }
    }

    @Transactional(readOnly = true)
    fun list(userId: Long, tournamentId: Long?): List<PredictionItem> {
        val mine = if (tournamentId == null) {
            predictions.findByUserId(userId)
        } else {
            val ids = games.findByTournamentIdOrderByKickoffAtAscIdAsc(tournamentId).map { it.id!! }
            if (ids.isEmpty()) emptyList() else predictions.findByUserIdAndGameIdIn(userId, ids)
        }
        val gameMap = games.findAllById(mine.map { it.gameId }).associateBy { it.id!! }
        val dtos = catalog.gameDtos(gameMap.values.toList()).associateBy { it.id }
        return mine.mapNotNull { p -> dtos[p.gameId]?.let { PredictionItem(p.toDto(), it) } }
            .sortedByDescending { it.game.kickoffAt }
    }

    // ---------- Palpites do torneio ----------

    private fun closesAt(tid: Long): Instant? =
        tournaments.findById(tid).orElse(null)?.predictionsCloseAt ?: games.findFirstByTournamentIdOrderByKickoffAtAsc(tid)?.kickoffAt

    @Transactional(readOnly = true)
    fun getExtra(userId: Long, tid: Long): ExtraResponse {
        publicTournament(tid)
        val closes = closesAt(tid)
        return ExtraResponse(PredictionRules.extrasOpen(Instant.now(), closes), closes, extras.findByUserIdAndTournamentId(userId, tid)?.toDto())
    }

    @Transactional
    fun saveExtra(userId: Long, tid: Long, r: ExtraRequest): ExtraResponse {
        publicTournament(tid)
        val closes = closesAt(tid)
        if (!PredictionRules.extrasOpen(Instant.now(), closes)) closed()

        val teamIds = tournamentTeams.findByTournamentId(tid).map { it.teamId }.toSet()
        for (t in listOfNotNull(r.championTeamId, r.runnerUpTeamId)) if (t !in teamIds) bad("Time fora do torneio")
        if (r.championTeamId != null && r.championTeamId == r.runnerUpTeamId) bad("Campeão e vice devem ser diferentes")

        fun player(id: Long?, goalkeeper: Boolean = false) {
            if (id == null) return
            val p = players.findById(id).orElse(null)
            if (p == null || p.teamId !in teamIds) bad("Jogador fora do torneio")
            if (goalkeeper && p.position != PlayerPosition.GOALKEEPER) bad("Escolha um goleiro")
        }
        player(r.bestPlayerId); player(r.bestGoalkeeperId, goalkeeper = true); player(r.topScorerId)

        val e = extras.findByUserIdAndTournamentId(userId, tid) ?: TournamentPrediction(userId = userId, tournamentId = tid)
        e.championTeamId = r.championTeamId
        e.runnerUpTeamId = r.runnerUpTeamId
        e.bestPlayerId = r.bestPlayerId
        e.bestGoalkeeperId = r.bestGoalkeeperId
        e.topScorerId = r.topScorerId
        e.updatedAt = Instant.now()
        return ExtraResponse(true, closes, extras.save(e).toDto())
    }

    private fun publicTournament(tid: Long) {
        val t = tournaments.findById(tid).orElse(null)
        if (t == null || t.status == TournamentStatus.DRAFT) notFound("Torneio")
    }
}
