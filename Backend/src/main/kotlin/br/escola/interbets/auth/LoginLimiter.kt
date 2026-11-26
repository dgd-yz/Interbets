package br.escola.interbets.auth

import org.springframework.stereotype.Component
import java.time.Duration
import java.util.concurrent.ConcurrentHashMap

/** Limita tentativas de login falhas por chave (IP + usuário) numa janela de tempo. */
@Component
class LoginLimiter(
    private val maxFailures: Int = 8,
    private val window: Duration = Duration.ofMinutes(15),
    private val clock: () -> Long = System::currentTimeMillis,
) {
    private val failures = ConcurrentHashMap<String, MutableList<Long>>()

    fun isBlocked(key: String): Boolean {
        val list = failures[key] ?: return false
        synchronized(list) {
            prune(list)
            return list.size >= maxFailures
        }
    }

    fun recordFailure(key: String) {
        val list = failures.computeIfAbsent(key) { mutableListOf() }
        synchronized(list) {
            prune(list)
            list.add(clock())
        }
    }

    fun reset(key: String) {
        failures.remove(key)
    }

    private fun prune(list: MutableList<Long>) {
        val limit = clock() - window.toMillis()
        list.removeAll { it < limit }
    }
}
