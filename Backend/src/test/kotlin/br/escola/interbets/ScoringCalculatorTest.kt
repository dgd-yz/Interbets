package br.escola.interbets

import br.escola.interbets.predictions.Outcome
import br.escola.interbets.scoring.AwardIds
import br.escola.interbets.scoring.LedgerSource
import br.escola.interbets.scoring.ScoringCalculator
import br.escola.interbets.scoring.ScoringRule
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertFalse
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test

class ScoringCalculatorTest {
    private val rule = ScoringRule(tournamentId = 1) // 3 resultado, +5 placar exato

    @Test
    fun `placar exato soma ao resultado`() {
        val r = ScoringCalculator.game(rule, Outcome.HOME, 2, 1, 2, 1)
        assertEquals(8, r.points)
        assertTrue(r.outcomeHit); assertTrue(r.exactHit)
    }

    @Test
    fun `acertou so o resultado`() {
        val r = ScoringCalculator.game(rule, Outcome.HOME, 3, 0, 2, 1)
        assertEquals(3, r.points)
        assertTrue(r.outcomeHit); assertFalse(r.exactHit)
    }

    @Test
    fun `sem placar palpitado so pontua o resultado`() {
        assertEquals(3, ScoringCalculator.game(rule, Outcome.DRAW, null, null, 1, 1).points)
    }

    @Test
    fun `errou tudo gera zero`() {
        val r = ScoringCalculator.game(rule, Outcome.AWAY, null, null, 2, 1)
        assertEquals(0, r.points)
        assertFalse(r.outcomeHit)
    }

    @Test
    fun `regras personalizadas`() {
        val custom = ScoringRule(tournamentId = 1, pointsOutcome = 1, pointsExactScore = 0)
        assertEquals(1, ScoringCalculator.game(custom, Outcome.HOME, 1, 0, 1, 0).points)
    }

    @Test
    fun `premios so pontuam o que ja foi definido e acertado`() {
        val actual = AwardIds(champion = 1, runnerUp = 2, bestPlayer = null, bestGoalkeeper = 7, topScorer = null)
        val guess = AwardIds(champion = 1, runnerUp = 3, bestPlayer = 9, bestGoalkeeper = 7, topScorer = 5)
        val hits = ScoringCalculator.awards(rule, actual, guess)
        assertEquals(setOf(LedgerSource.CHAMPION, LedgerSource.BEST_GOALKEEPER), hits.map { it.source }.toSet())
        assertEquals(25, hits.sumOf { it.points })
    }
}
