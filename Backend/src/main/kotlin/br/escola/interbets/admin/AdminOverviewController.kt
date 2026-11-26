package br.escola.interbets.admin

import br.escola.interbets.catalog.CatalogService
import br.escola.interbets.catalog.GameRepository
import br.escola.interbets.catalog.GameView
import br.escola.interbets.catalog.TournamentRepository
import br.escola.interbets.catalog.TournamentStatus
import br.escola.interbets.comments.ReportRepository
import br.escola.interbets.comments.ReportStatus
import br.escola.interbets.user.Role
import br.escola.interbets.user.UserRepository
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.RestController
import java.time.LocalDate
import java.time.ZoneId

data class AdminOverview(
    val activeTournaments: Long,
    val draftTournaments: Long,
    val gamesToday: Long,
    val students: Long,
    val pendingReports: Long,
    /** Jogos que já começaram e ainda esperam o resultado final. */
    val pendingResults: List<GameView>,
)

@RestController
class AdminOverviewController(
    private val tournaments: TournamentRepository,
    private val games: GameRepository,
    private val reports: ReportRepository,
    private val users: UserRepository,
    private val catalog: CatalogService,
) {
    private val zone = ZoneId.of("America/Sao_Paulo")

    @GetMapping("/api/admin/overview")
    fun overview(): AdminOverview {
        val today = LocalDate.now(zone)
        return AdminOverview(
            activeTournaments = tournaments.countByStatus(TournamentStatus.ACTIVE),
            draftTournaments = tournaments.countByStatus(TournamentStatus.DRAFT),
            gamesToday = games.countByKickoffAtBetween(today.atStartOfDay(zone).toInstant(), today.plusDays(1).atStartOfDay(zone).toInstant()),
            students = users.countByRole(Role.USER),
            pendingReports = reports.countByStatus(ReportStatus.PENDING),
            pendingResults = catalog.pendingResults(10),
        )
    }
}
