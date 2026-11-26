package br.escola.interbets

import br.escola.interbets.auth.LoginLimiter
import org.junit.jupiter.api.Assertions.assertFalse
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test
import java.time.Duration

class LoginLimiterTest {
    @Test
    fun `bloqueia apos o limite e libera depois da janela`() {
        var now = 0L
        val limiter = LoginLimiter(maxFailures = 3, window = Duration.ofMinutes(1), clock = { now })

        repeat(3) { limiter.recordFailure("k") }
        assertTrue(limiter.isBlocked("k"))

        now += Duration.ofMinutes(2).toMillis()
        assertFalse(limiter.isBlocked("k"))
    }

    @Test
    fun `reset limpa as falhas`() {
        val limiter = LoginLimiter(maxFailures = 1)
        limiter.recordFailure("k")
        limiter.reset("k")
        assertFalse(limiter.isBlocked("k"))
    }
}
