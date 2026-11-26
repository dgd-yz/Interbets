package br.escola.interbets.catalog

import jakarta.validation.constraints.Max
import jakarta.validation.constraints.Min
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotNull
import jakarta.validation.constraints.Size
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import org.springframework.web.server.ResponseStatusException
import java.time.LocalDate

/** Formatos prontos de competição. */
enum class TournamentFormat { GROUPS_KNOCKOUT, KNOCKOUT, LEAGUE }

data class SetupRequest(
    @field:NotBlank(message = "Informe o nome") @field:Size(max = 80) val name: String,
    @field:NotBlank(message = "Informe o esporte") @field:Size(max = 30) val sport: String = "Futsal",
    val startDate: LocalDate? = null,
    val endDate: LocalDate? = null,
    @field:NotNull(message = "Escolha o formato") val format: TournamentFormat?,
    @field:Min(1) @field:Max(8) val groupCount: Int = 2,
    @field:Min(1) @field:Max(4) val qualifiersPerGroup: Int = 2,
    @field:Size(min = 2, message = "Escolha pelo menos 2 times") val teamIds: List<Long> = emptyList(),
    val publish: Boolean = false,
)

data class SetupResponse(val id: Long)

/**
 * Monta a estrutura inteira de um torneio num passo só: fases, grupos com os times
 * distribuídos e as fases de mata-mata com o nome certo (oitavas, quartas, semi, final).
 */
@Service
class SetupService(
    private val tournaments: TournamentRepository,
    private val stages: StageRepository,
    private val groups: GroupRepository,
    private val teams: TeamRepository,
    private val tournamentTeams: TournamentTeamRepository,
) {
    companion object {
        /** Nome das fases de mata-mata do primeiro confronto até a final. */
        fun knockoutStages(teams: Int): List<String> {
            val names = mapOf(2 to "Final", 4 to "Semifinal", 8 to "Quartas de final", 16 to "Oitavas de final", 32 to "16 avos de final")
            var size = 2
            while (size < teams && size < 32) size *= 2
            val out = mutableListOf<String>()
            while (size >= 2) {
                out += names.getValue(size)
                size /= 2
            }
            return out
        }
    }

    @Transactional
    fun setup(r: SetupRequest): SetupResponse {
        if (r.startDate != null && r.endDate != null && r.endDate.isBefore(r.startDate)) bad("Data final antes da inicial")
        val ids = r.teamIds.distinct()
        if (ids.size < 2) bad("Escolha pelo menos 2 times")
        if (teams.findAllById(ids).size != ids.size) bad("Time inválido")

        val t = tournaments.save(
            Tournament(
                name = r.name.trim(), sport = r.sport.trim(), startDate = r.startDate, endDate = r.endDate,
                status = if (r.publish) TournamentStatus.ACTIVE else TournamentStatus.DRAFT,
            ),
        )
        val tid = t.id!!
        var position = 1
        fun stage(name: String, type: StageType) = stages.save(Stage(tournamentId = tid, name = name, type = type, position = position++)).id!!
        fun link(teamId: Long, groupId: Long?) = tournamentTeams.save(TournamentTeam(tournamentId = tid, teamId = teamId, groupId = groupId))

        when (r.format!!) {
            TournamentFormat.LEAGUE -> {
                val s = stage("Pontos corridos", StageType.GROUP)
                val g = groups.save(TournamentGroup(tournamentId = tid, stageId = s, name = "Tabela")).id!!
                ids.forEach { link(it, g) }
            }
            TournamentFormat.KNOCKOUT -> {
                knockoutStages(ids.size).forEach { stage(it, StageType.KNOCKOUT) }
                ids.forEach { link(it, null) }
            }
            TournamentFormat.GROUPS_KNOCKOUT -> {
                val groupCount = r.groupCount.coerceAtMost(ids.size / 2).coerceAtLeast(1)
                val s = stage("Fase de grupos", StageType.GROUP)
                val groupIds = (0 until groupCount).map {
                    groups.save(TournamentGroup(tournamentId = tid, stageId = s, name = "Grupo ${'A' + it}")).id!!
                }
                ids.forEachIndexed { i, team -> link(team, groupIds[i % groupCount]) }
                val qualifiers = groupCount * r.qualifiersPerGroup
                if (qualifiers >= 2) knockoutStages(qualifiers).forEach { stage(it, StageType.KNOCKOUT) }
            }
        }
        return SetupResponse(tid)
    }

    private fun bad(msg: String): Nothing = throw ResponseStatusException(HttpStatus.BAD_REQUEST, msg)
}
