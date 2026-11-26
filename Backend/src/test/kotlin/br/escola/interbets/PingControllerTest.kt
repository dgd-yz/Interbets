package br.escola.interbets

import br.escola.interbets.web.PingController
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Test

class PingControllerTest {
    @Test
    fun `ping responde ok`() {
        assertEquals("ok", PingController().ping()["status"])
    }
}
