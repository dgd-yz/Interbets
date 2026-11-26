package br.escola.interbets.comments

import java.text.Normalizer

/** Filtro básico: troca palavrões conhecidos por asteriscos (comparando sem acento e sem caixa). */
object ProfanityFilter {
    private val words = setOf(
        "porra", "caralho", "merda", "puta", "puto", "viado", "buceta", "foda", "fodase", "fdp",
        "arrombado", "arrombada", "cuzao", "babaca", "idiota", "imbecil", "otario", "retardado",
    )
    private val token = Regex("\\p{L}+")

    private fun normalize(s: String) =
        Normalizer.normalize(s, Normalizer.Form.NFD).replace(Regex("\\p{M}+"), "").lowercase()

    fun mask(text: String): String = token.replace(text) { m ->
        if (normalize(m.value) in words) "*".repeat(m.value.length) else m.value
    }
}
