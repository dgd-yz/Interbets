package br.escola.interbets.catalog

import jakarta.validation.constraints.Max
import jakarta.validation.constraints.Min
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotNull
import jakarta.validation.constraints.Size
import java.time.Instant
import java.time.LocalDate

// ---------- Requests ----------

data class TournamentRequest(
    @field:NotBlank(message = "Informe o nome") @field:Size(max = 80, message = "Nome muito longo") val name: String,
    @field:NotBlank(message = "Informe o esporte") @field:Size(max = 30) val sport: String = "Futsal",
    val status: TournamentStatus = TournamentStatus.DRAFT,
    val startDate: LocalDate? = null,
    val endDate: LocalDate? = null,
    val predictionsCloseAt: Instant? = null,
)

data class StageRequest(
    @field:NotBlank(message = "Informe o nome") @field:Size(max = 60) val name: String,
    @field:NotNull(message = "Informe o tipo") val type: StageType?,
    val position: Int? = null,
)

data class GroupRequest(
    @field:NotBlank(message = "Informe o nome") @field:Size(max = 30) val name: String,
    @field:NotNull(message = "Informe a fase") val stageId: Long?,
)

data class TeamRequest(
    @field:NotBlank(message = "Informe o nome") @field:Size(max = 60, message = "Nome muito longo") val name: String,
    @field:Size(max = 30) val schoolClass: String? = null,
    @field:jakarta.validation.constraints.Pattern(regexp = "^#[0-9A-Fa-f]{6}$", message = "Cor inválida") val color: String? = null,
)

data class TeamAssignRequest(val groupId: Long? = null)

data class PlayerRequest(
    @field:NotBlank(message = "Informe o nome") @field:Size(max = 60) val name: String,
    val position: PlayerPosition = PlayerPosition.FIELD,
    @field:Min(0, message = "Camisa: 0 a 99") @field:Max(99, message = "Camisa: 0 a 99") val shirtNumber: Int? = null,
)

data class GameRequest(
    @field:NotNull(message = "Informe a fase") val stageId: Long?,
    val groupId: Long? = null,
    @field:NotNull(message = "Informe o time da casa") val homeTeamId: Long?,
    @field:NotNull(message = "Informe o time visitante") val awayTeamId: Long?,
    @field:NotNull(message = "Informe data e hora") val kickoffAt: Instant?,
    @field:Size(max = 80) val venue: String? = null,
)

data class BatchGame(
    @field:NotNull val homeTeamId: Long?,
    @field:NotNull val awayTeamId: Long?,
    val groupId: Long? = null,
)

data class BatchGamesRequest(
    @field:jakarta.validation.constraints.NotEmpty(message = "Nenhum jogo para criar") @field:jakarta.validation.Valid val games: List<BatchGame>,
    @field:NotNull(message = "Informe a data do primeiro jogo") val firstKickoff: Instant?,
    @field:Min(0) @field:Max(10080) val minutesBetween: Int = 60,
    @field:Size(max = 80) val venue: String? = null,
)

// ---------- Responses ----------

data class TournamentDto(
    val id: Long, val name: String, val sport: String, val status: TournamentStatus,
    val startDate: LocalDate?, val endDate: LocalDate?, val logoUrl: String?,
    val predictionsCloseAt: Instant?,
    val awards: AwardsDto,
)

/** Resultado real do torneio (quando o admin já definiu). */
data class AwardsDto(
    val championTeamId: Long?, val runnerUpTeamId: Long?, val bestPlayerId: Long?,
    val bestGoalkeeperId: Long?, val topScorerId: Long?,
)

data class StageDto(val id: Long, val name: String, val type: StageType, val position: Int)
data class GroupDto(val id: Long, val stageId: Long, val name: String)
data class TeamDto(val id: Long, val name: String, val schoolClass: String?, val logoUrl: String?, val color: String?)
data class TournamentTeamDto(val team: TeamDto, val groupId: Long?)

data class PlayerDto(
    val id: Long, val teamId: Long, val name: String, val position: PlayerPosition,
    val shirtNumber: Int?, val photoUrl: String?,
)

data class GameDto(
    val id: Long, val tournamentId: Long, val stageId: Long, val groupId: Long?,
    val home: TeamDto, val away: TeamDto, val kickoffAt: Instant, val venue: String?,
    val status: GameStatus, val homeScore: Int?, val awayScore: Int?,
)

data class GameView(val game: GameDto, val tournament: TournamentDto)

data class TournamentDetail(
    val tournament: TournamentDto,
    val stages: List<StageDto>,
    val groups: List<GroupDto>,
    val teams: List<TournamentTeamDto>,
    val games: List<GameDto>,
)
