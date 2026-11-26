package br.escola.interbets

import br.escola.interbets.comments.ProfanityFilter
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Test

class ProfanityFilterTest {
    @Test
    fun `troca palavrao por asteriscos sem afetar o resto`() {
        assertEquals("que ***** de jogo", ProfanityFilter.mask("que merda de jogo"))
    }

    @Test
    fun `ignora caixa e acento`() {
        assertEquals("****** e ******", ProfanityFilter.mask("OTÁRIO e Babaca"))
    }

    @Test
    fun `nao mexe em palavras que apenas contem o trecho`() {
        assertEquals("computador e fofoca", ProfanityFilter.mask("computador e fofoca"))
    }
}
