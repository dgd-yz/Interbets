package br.escola.interbets.predictions

import java.time.Instant

/** Regras puras de palpite (sem banco), fáceis de testar. */
object PredictionRules {

    /** Palpites ficam abertos só antes do horário do jogo. */
    fun isOpen(now: Instant, kickoff: Instant, scheduled: Boolean): Boolean = scheduled && now.isBefore(kickoff)

    /** Palpites do torneio fecham em `closesAt`; sem prazo definido, ficam abertos. */
    fun extrasOpen(now: Instant, closesAt: Instant?): Boolean = closesAt == null || now.isBefore(closesAt)

    fun outcomeOf(home: Int, away: Int): Outcome = when {
        home > away -> Outcome.HOME
        home < away -> Outcome.AWAY
        else -> Outcome.DRAW
    }

    /** Devolve a mensagem de erro, ou null se o palpite é válido. */
    fun validate(outcome: Outcome, home: Int?, away: Int?): String? {
        if ((home == null) != (away == null)) return "Informe os dois lados do placar"
        if (home == null || away == null) return null
        if (home !in 0..99 || away !in 0..99) return "Placar: 0 a 99"
        if (outcomeOf(home, away) != outcome) return "O placar não bate com o resultado"
        return null
    }
}
