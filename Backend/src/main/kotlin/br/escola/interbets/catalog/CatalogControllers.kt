package br.escola.interbets.catalog

import br.escola.interbets.scoring.ScoringService
import jakarta.validation.Valid
import org.springframework.http.HttpStatus
import org.springframework.web.bind.annotation.DeleteMapping
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.PutMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestPart
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController
import org.springframework.web.multipart.MultipartFile

/** Leitura pública (torneios publicados). Rascunhos só aparecem no admin. */
@RestController
@RequestMapping("/api/tournaments")
class PublicCatalogController(private val svc: CatalogService) {
    @GetMapping
    fun list() = svc.listTournaments(onlyPublic = true)

    @GetMapping("/{id}")
    fun detail(@PathVariable id: Long) = svc.tournamentDetail(id, onlyPublic = true)

    @GetMapping("/{id}/players")
    fun players(@PathVariable id: Long) = svc.tournamentPlayers(id, onlyPublic = true)
}

@RestController
@RequestMapping("/api/admin")
class AdminCatalogController(
    private val svc: CatalogService,
    private val scoring: ScoringService,
    private val setup: SetupService,
) {

    /** Assistente: cria torneio, fases, grupos e times participantes de uma vez. */
    @PostMapping("/tournaments/setup") @ResponseStatus(HttpStatus.CREATED)
    fun setupTournament(@Valid @RequestBody r: SetupRequest) = setup.setup(r)

    /** Cria vários jogos de uma fase (rodadas dos grupos ou confrontos do mata-mata). */
    @PostMapping("/tournaments/{id}/stages/{stageId}/games") @ResponseStatus(HttpStatus.CREATED)
    fun createGames(@PathVariable id: Long, @PathVariable stageId: Long, @Valid @RequestBody r: BatchGamesRequest) =
        svc.createGamesBatch(id, stageId, r)

    @GetMapping("/results/pending")
    fun pendingResults() = svc.pendingResults(50)

    // Torneios
    @GetMapping("/tournaments")
    fun tournaments() = svc.listTournaments(onlyPublic = false)

    @GetMapping("/tournaments/{id}")
    fun tournament(@PathVariable id: Long) = svc.tournamentDetail(id, onlyPublic = false)

    @PostMapping("/tournaments") @ResponseStatus(HttpStatus.CREATED)
    fun createTournament(@Valid @RequestBody r: TournamentRequest) = svc.createTournament(r)

    @PutMapping("/tournaments/{id}")
    fun updateTournament(@PathVariable id: Long, @Valid @RequestBody r: TournamentRequest) = svc.updateTournament(id, r)

    @DeleteMapping("/tournaments/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    fun deleteTournament(@PathVariable id: Long) = svc.deleteTournament(id)

    @PostMapping("/tournaments/{id}/logo")
    fun tournamentLogo(@PathVariable id: Long, @RequestPart("file") file: MultipartFile) = svc.setTournamentLogo(id, file)

    // Fases
    @PostMapping("/tournaments/{id}/stages") @ResponseStatus(HttpStatus.CREATED)
    fun createStage(@PathVariable id: Long, @Valid @RequestBody r: StageRequest) = svc.createStage(id, r)

    @PutMapping("/stages/{id}")
    fun updateStage(@PathVariable id: Long, @Valid @RequestBody r: StageRequest) = svc.updateStage(id, r)

    @DeleteMapping("/stages/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    fun deleteStage(@PathVariable id: Long) = svc.deleteStage(id)

    // Grupos
    @PostMapping("/tournaments/{id}/groups") @ResponseStatus(HttpStatus.CREATED)
    fun createGroup(@PathVariable id: Long, @Valid @RequestBody r: GroupRequest) = svc.createGroup(id, r)

    @PutMapping("/groups/{id}")
    fun updateGroup(@PathVariable id: Long, @Valid @RequestBody r: GroupRequest) = svc.updateGroup(id, r)

    @DeleteMapping("/groups/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    fun deleteGroup(@PathVariable id: Long) = svc.deleteGroup(id)

    // Times no torneio
    @PutMapping("/tournaments/{id}/teams/{teamId}")
    fun assignTeam(@PathVariable id: Long, @PathVariable teamId: Long, @RequestBody r: TeamAssignRequest) =
        svc.assignTeam(id, teamId, r.groupId)

    @DeleteMapping("/tournaments/{id}/teams/{teamId}") @ResponseStatus(HttpStatus.NO_CONTENT)
    fun removeTeam(@PathVariable id: Long, @PathVariable teamId: Long) = svc.removeTeam(id, teamId)

    // Times
    @GetMapping("/teams")
    fun teams() = svc.listTeams()

    @GetMapping("/teams/{id}")
    fun team(@PathVariable id: Long) = svc.getTeam(id)

    @PostMapping("/teams") @ResponseStatus(HttpStatus.CREATED)
    fun createTeam(@Valid @RequestBody r: TeamRequest) = svc.createTeam(r)

    @PutMapping("/teams/{id}")
    fun updateTeam(@PathVariable id: Long, @Valid @RequestBody r: TeamRequest) = svc.updateTeam(id, r)

    @DeleteMapping("/teams/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    fun deleteTeam(@PathVariable id: Long) = svc.deleteTeam(id)

    @PostMapping("/teams/{id}/logo")
    fun teamLogo(@PathVariable id: Long, @RequestPart("file") file: MultipartFile) = svc.setTeamLogo(id, file)

    // Jogadores
    @GetMapping("/tournaments/{id}/players")
    fun tournamentPlayers(@PathVariable id: Long) = svc.tournamentPlayers(id, onlyPublic = false)

    @GetMapping("/teams/{id}/players")
    fun players(@PathVariable id: Long) = svc.listPlayers(id)

    @PostMapping("/teams/{id}/players") @ResponseStatus(HttpStatus.CREATED)
    fun createPlayer(@PathVariable id: Long, @Valid @RequestBody r: PlayerRequest) = svc.createPlayer(id, r)

    @PutMapping("/players/{id}")
    fun updatePlayer(@PathVariable id: Long, @Valid @RequestBody r: PlayerRequest) = svc.updatePlayer(id, r)

    @DeleteMapping("/players/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    fun deletePlayer(@PathVariable id: Long) = svc.deletePlayer(id)

    @PostMapping("/players/{id}/photo")
    fun playerPhoto(@PathVariable id: Long, @RequestPart("file") file: MultipartFile) = svc.setPlayerPhoto(id, file)

    // Jogos
    @PostMapping("/tournaments/{id}/games") @ResponseStatus(HttpStatus.CREATED)
    fun createGame(@PathVariable id: Long, @Valid @RequestBody r: GameRequest) = svc.createGame(id, r)

    @PutMapping("/games/{id}")
    fun updateGame(@PathVariable id: Long, @Valid @RequestBody r: GameRequest) = svc.updateGame(id, r)

    @DeleteMapping("/games/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    fun deleteGame(@PathVariable id: Long) {
        scoring.clearGame(id)
        svc.deleteGame(id)
    }
}
