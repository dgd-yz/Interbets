package br.escola.interbets.scoring

import br.escola.interbets.catalog.Game
import br.escola.interbets.catalog.GameRepository
import br.escola.interbets.catalog.GameStatus
import br.escola.interbets.catalog.PlayerPosition
import br.escola.interbets.catalog.PlayerRepository
import br.escola.interbets.catalog.Tournament
import br.escola.interbets.catalog.TournamentRepository
import br.escola.interbets.catalog.TournamentTeamRepository
import br.escola.interbets.predictions.PredictionRepository
import br.escola.interbets.predictions.TournamentPredictionRepository
import jakarta.validation.constraints.Max
import jakarta.validation.constraints.Min
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import org.springframework.web.server.ResponseStatusException

data class ResultRequest(
    val status: GameStatus = GameStatus.FINISHED,
    val homeScore: Int? = null,
    val awayScore: Int? = null,
)

data class RulesDto(
    @field:Min(0) @field:Max(1000) val pointsOutcome: Int,
    @field:Min(0) @field:Max(1000) val pointsExactScore: Int,
    @field:Min(0) @field:Max(1000) val pointsChampion: Int,
    @field:Min(0) @field:Max(1000) val pointsRunnerUp: Int,
    @field:Min(0) @field:Max(1000) val pointsBestPlayer: Int,
    @field:Min(0) @field:Max(1000) val pointsBestGoalkeeper: Int,
    @field:Min(0) @field:Max(1000) val pointsTopScorer: Int,
)

data class AwardsRequest(
    val championTeamId: Long? = null,
    val runnerUpTeamId: Long? = null,
    val bestPlayerId: Long? = null,
    val bestGoalkeeperId: Long? = null,
    val topScorerId: Long? = null,
)

private fun bad(msg: String): Nothing = throw ResponseStatusException(HttpStatus.BAD_REQUEST, msg)
private fun notFound(what: String): Nothing = throw ResponseStatusException(HttpStatus.NOT_FOUND, "$what não encontrado")

fun ScoringRule.toDto() = RulesDto(
    pointsOutcome, pointsExactScore, pointsChampion, pointsRunnerUp, pointsBestPlayer, pointsBestGoalkeeper, pointsTopScorer,
)

private val AWARD_SOURCES = listOf(
    LedgerSource.CHAMPION, LedgerSource.RUNNER_UP, LedgerSource.BEST_PLAYER, LedgerSource.BEST_GOALKEEPER, LedgerSource.TOP_SCORER,
)

/**
 * Apuração idempotente: cada operação apaga o que foi gerado antes para a mesma origem
 * (jogo ou prêmios do torneio) e regrava, então corrigir um resultado nunca duplica pontos.
 */
@Service
class ScoringService(
    private val ruleRepo: ScoringRuleRepository,
    private val ledger: LedgerRepository,
    private val games: GameRepository,
    private val tournaments: TournamentRepository,
    private val tournamentTeams: TournamentTeamRepository,
    private val players: PlayerRepository,
    private val predictions: PredictionRepository,
    private val extras: TournamentPredictionRepository,
) {

    // ---------- Regras ----------

    @Transactional
    fun rules(tid: Long): ScoringRule {
        if (!tournaments.existsById(tid)) notFound("Torneio")
        return ruleRepo.findById(tid).orElseGet { ruleRepo.save(ScoringRule(tournamentId = tid)) }
    }

    @Transactional
    fun updateRules(tid: Long, r: RulesDto): RulesDto {
        val rule = rules(tid)
        rule.pointsOutcome = r.pointsOutcome; rule.pointsExactScore = r.pointsExactScore
        rule.pointsChampion = r.pointsChampion; rule.pointsRunnerUp = r.pointsRunnerUp
        rule.pointsBestPlayer = r.pointsBestPlayer; rule.pointsBestGoalkeeper = r.pointsBestGoalkeeper
        rule.pointsTopScorer = r.pointsTopScorer
        ruleRepo.save(rule)
        rescoreTournament(tid)
        return r
    }

    // ---------- Resultados ----------

    @Transactional
    fun setResult(gameId: Long, r: ResultRequest): Game {
        val game = games.findById(gameId).orElse(null) ?: notFound("Jogo")
        when (r.status) {
            GameStatus.SCHEDULED -> bad("Use a opção de reabrir o jogo")
            GameStatus.FINISHED -> if (r.homeScore == null || r.awayScore == null) bad("Informe o placar")
            GameStatus.LIVE -> if ((r.homeScore == null) != (r.awayScore == null)) bad("Informe os dois lados do placar")
        }
        for (s in listOfNotNull(r.homeScore, r.awayScore)) if (s !in 0..99) bad("Placar: 0 a 99")
        game.status = r.status
        game.homeScore = r.homeScore
        game.awayScore = r.awayScore
        scoreGame(gameId)
        return games.findById(gameId).get()
    }

    @Transactional
    fun clearResult(gameId: Long): Game {
        val game = games.findById(gameId).orElse(null) ?: notFound("Jogo")
        game.status = GameStatus.SCHEDULED
        game.homeScore = null
        game.awayScore = null
        scoreGame(gameId)
        return games.findById(gameId).get()
    }

    /** Remove pontos de um jogo que está sendo apagado. */
    @Transactional
    fun clearGame(gameId: Long) {
        ledger.deleteBySource(listOf(LedgerSource.GAME), gameId)
    }

    @Transactional
    fun scoreGame(gameId: Long) {
        ledger.deleteBySource(listOf(LedgerSource.GAME), gameId) // também grava pendências antes de limpar o contexto
        val game = games.findById(gameId).orElse(null) ?: return
        val preds = predictions.findByGameId(gameId)
        val home = game.homeScore
        val away = game.awayScore
        if (game.status != GameStatus.FINISHED || home == null || away == null) {
            preds.forEach { it.points = null }
            return
        }
        val rule = rules(game.tournamentId)
        for (p in preds) {
            val res = ScoringCalculator.game(rule, p.outcome, p.homeScore, p.awayScore, home, away)
            p.points = res.points
            ledger.save(
                LedgerEntry(
                    userId = p.userId, tournamentId = game.tournamentId, sourceType = LedgerSource.GAME,
                    sourceId = gameId, points = res.points, outcomeHit = res.outcomeHit, exactHit = res.exactHit,
                ),
            )
        }
    }

    // ---------- Prêmios do torneio ----------

    @Transactional
    fun setAwards(tid: Long, r: AwardsRequest): Tournament {
        val t = tournaments.findById(tid).orElse(null) ?: notFound("Torneio")
        val teamIds = tournamentTeams.findByTournamentId(tid).map { it.teamId }.toSet()
        for (id in listOfNotNull(r.championTeamId, r.runnerUpTeamId)) if (id !in teamIds) bad("Time fora do torneio")
        if (r.championTeamId != null && r.championTeamId == r.runnerUpTeamId) bad("Campeão e vice devem ser diferentes")
        fun player(id: Long?, goalkeeper: Boolean = false) {
            if (id == null) return
            val p = players.findById(id).orElse(null)
            if (p == null || p.teamId !in teamIds) bad("Jogador fora do torneio")
            if (goalkeeper && p.position != PlayerPosition.GOALKEEPER) bad("Escolha um goleiro")
        }
        player(r.bestPlayerId); player(r.bestGoalkeeperId, true); player(r.topScorerId)

        t.championTeamId = r.championTeamId; t.runnerUpTeamId = r.runnerUpTeamId
        t.bestPlayerId = r.bestPlayerId; t.bestGoalkeeperId = r.bestGoalkeeperId; t.topScorerId = r.topScorerId
        scoreAwards(tid)
        return tournaments.findById(tid).get()
    }

    @Transactional
    fun scoreAwards(tid: Long) {
        ledger.deleteBySource(AWARD_SOURCES, tid)
        val t = tournaments.findById(tid).orElse(null) ?: return
        val actual = AwardIds(t.championTeamId, t.runnerUpTeamId, t.bestPlayerId, t.bestGoalkeeperId, t.topScorerId)
        val anyDefined = listOf(actual.champion, actual.runnerUp, actual.bestPlayer, actual.bestGoalkeeper, actual.topScorer).any { it != null }
        val rule = rules(tid)
        for (tp in extras.findByTournamentId(tid)) {
            val guess = AwardIds(tp.championTeamId, tp.runnerUpTeamId, tp.bestPlayerId, tp.bestGoalkeeperId, tp.topScorerId)
            val hits = ScoringCalculator.awards(rule, actual, guess)
            hits.forEach {
                ledger.save(LedgerEntry(userId = tp.userId, tournamentId = tid, sourceType = it.source, sourceId = tid, points = it.points))
            }
            tp.points = if (anyDefined) hits.sumOf { it.points } else null
        }
    }

    /** Refaz toda a pontuação do torneio (usado quando as regras mudam). */
    @Transactional
    fun rescoreTournament(tid: Long) {
        val finished = games.findByTournamentIdOrderByKickoffAtAscIdAsc(tid).filter { it.status == GameStatus.FINISHED }.map { it.id!! }
        finished.forEach { scoreGame(it) }
        scoreAwards(tid)
    }
}
