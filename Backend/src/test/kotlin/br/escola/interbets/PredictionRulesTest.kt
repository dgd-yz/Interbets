package br.escola.interbets

import br.escola.interbets.predictions.Outcome
import br.escola.interbets.predictions.PredictionRules
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertFalse
import org.junit.jupiter.api.Assertions.assertNotNull
import org.junit.jupiter.api.Assertions.assertNull
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test
import java.time.Instant

class PredictionRulesTest {
    private val kickoff = Instant.parse("2026-12-01T13:00:00Z")

    @Test
    fun `aberto so antes do horario e se agendado`() {
        assertTrue(PredictionRules.isOpen(kickoff.minusSeconds(1), kickoff, true))
        assertFalse(PredictionRules.isOpen(kickoff, kickoff, true))
        assertFalse(PredictionRules.isOpen(kickoff.plusSeconds(60), kickoff, true))
        assertFalse(PredictionRules.isOpen(kickoff.minusSeconds(60), kickoff, false))
    }

    @Test
    fun `extras sem prazo ficam abertos e com prazo fecham`() {
        assertTrue(PredictionRules.extrasOpen(kickoff, null))
        assertTrue(PredictionRules.extrasOpen(kickoff.minusSeconds(1), kickoff))
        assertFalse(PredictionRules.extrasOpen(kickoff, kickoff))
    }

    @Test
    fun `resultado derivado do placar`() {
        assertEquals(Outcome.HOME, PredictionRules.outcomeOf(2, 1))
        assertEquals(Outcome.AWAY, PredictionRules.outcomeOf(0, 3))
        assertEquals(Outcome.DRAW, PredictionRules.outcomeOf(1, 1))
    }

    @Test
    fun `validacao do placar`() {
        assertNull(PredictionRules.validate(Outcome.HOME, null, null))
        assertNull(PredictionRules.validate(Outcome.HOME, 2, 1))
        assertNotNull(PredictionRules.validate(Outcome.HOME, 1, null))
        assertNotNull(PredictionRules.validate(Outcome.DRAW, 2, 1))
        assertNotNull(PredictionRules.validate(Outcome.HOME, 100, 1))
        assertNotNull(PredictionRules.validate(Outcome.HOME, -1, -2))
    }
}
