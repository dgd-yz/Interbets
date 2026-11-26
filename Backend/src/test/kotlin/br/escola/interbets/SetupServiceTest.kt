package br.escola.interbets

import br.escola.interbets.catalog.SetupService
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Test

class SetupServiceTest {
    @Test
    fun `nomes das fases do mata-mata pelo numero de times`() {
        assertEquals(listOf("Final"), SetupService.knockoutStages(2))
        assertEquals(listOf("Semifinal", "Final"), SetupService.knockoutStages(4))
        assertEquals(listOf("Quartas de final", "Semifinal", "Final"), SetupService.knockoutStages(6))
        assertEquals(listOf("Oitavas de final", "Quartas de final", "Semifinal", "Final"), SetupService.knockoutStages(16))
    }
}
