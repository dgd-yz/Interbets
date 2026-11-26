package br.escola.interbets.scoring

import br.escola.interbets.predictions.Outcome
import br.escola.interbets.predictions.PredictionRules

data class GamePoints(val points: Int, val outcomeHit: Boolean, val exactHit: Boolean)

data class AwardHit(val source: LedgerSource, val points: Int)

/** Prêmios reais do torneio e o palpite do aluno, só com ids. */
data class AwardIds(
    val champion: Long?, val runnerUp: Long?, val bestPlayer: Long?, val bestGoalkeeper: Long?, val topScorer: Long?,
)

/** Cálculo de pontos sem banco de dados. */
object ScoringCalculator {

    fun game(rule: ScoringRule, outcome: Outcome, predHome: Int?, predAway: Int?, home: Int, away: Int): GamePoints {
        val outcomeHit = outcome == PredictionRules.outcomeOf(home, away)
        val exactHit = predHome != null && predAway != null && predHome == home && predAway == away
        var points = 0
        if (outcomeHit) points += rule.pointsOutcome
        if (exactHit) points += rule.pointsExactScore
        return GamePoints(points, outcomeHit, exactHit)
    }

    /** Só pontua o que o admin já definiu (prêmio real não nulo) e o aluno acertou. */
    fun awards(rule: ScoringRule, actual: AwardIds, guess: AwardIds): List<AwardHit> = buildList {
        fun hit(a: Long?, g: Long?, source: LedgerSource, points: Int) {
            if (a != null && a == g) add(AwardHit(source, points))
        }
        hit(actual.champion, guess.champion, LedgerSource.CHAMPION, rule.pointsChampion)
        hit(actual.runnerUp, guess.runnerUp, LedgerSource.RUNNER_UP, rule.pointsRunnerUp)
        hit(actual.bestPlayer, guess.bestPlayer, LedgerSource.BEST_PLAYER, rule.pointsBestPlayer)
        hit(actual.bestGoalkeeper, guess.bestGoalkeeper, LedgerSource.BEST_GOALKEEPER, rule.pointsBestGoalkeeper)
        hit(actual.topScorer, guess.topScorer, LedgerSource.TOP_SCORER, rule.pointsTopScorer)
    }
}
