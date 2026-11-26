package br.escola.interbets.scoring

import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Modifying
import org.springframework.data.jpa.repository.Query

interface ScoringRuleRepository : JpaRepository<ScoringRule, Long>

interface LedgerRepository : JpaRepository<LedgerEntry, Long> {
    /** Remoção em massa imediata (evita conflito com os inserts do mesmo flush). */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("delete from LedgerEntry l where l.sourceType in :types and l.sourceId = :sourceId")
    fun deleteBySource(types: Collection<LedgerSource>, sourceId: Long): Int
}
