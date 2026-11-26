package br.escola.interbets.catalog

import br.escola.interbets.auth.ImageStorage
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import org.springframework.web.multipart.MultipartFile
import org.springframework.web.server.ResponseStatusException

private fun notFound(what: String): Nothing = throw ResponseStatusException(HttpStatus.NOT_FOUND, "$what não encontrado")
private fun bad(msg: String): Nothing = throw ResponseStatusException(HttpStatus.BAD_REQUEST, msg)
private fun conflict(msg: String): Nothing = throw ResponseStatusException(HttpStatus.CONFLICT, msg)
private fun url(path: String?) = path?.let { "/uploads/$it" }

fun Tournament.toDto() = TournamentDto(
    id!!, name, sport, status, startDate, endDate, url(logoPath), predictionsCloseAt,
    AwardsDto(championTeamId, runnerUpTeamId, bestPlayerId, bestGoalkeeperId, topScorerId),
)
fun Stage.toDto() = StageDto(id!!, name, type, position)
fun TournamentGroup.toDto() = GroupDto(id!!, stageId, name)
fun Team.toDto() = TeamDto(id!!, name, schoolClass, url(logoPath), color)
fun Player.toDto() = PlayerDto(id!!, teamId, name, position, shirtNumber, url(photoPath))

@Service
class CatalogService(
    private val tournaments: TournamentRepository,
    private val stages: StageRepository,
    private val groups: GroupRepository,
    private val teams: TeamRepository,
    private val tournamentTeams: TournamentTeamRepository,
    private val players: PlayerRepository,
    private val games: GameRepository,
    private val images: ImageStorage,
) {

    // ---------- Torneios ----------

    fun listTournaments(onlyPublic: Boolean): List<TournamentDto> =
        (if (onlyPublic) tournaments.findByStatusNotOrderByIdDesc(TournamentStatus.DRAFT) else tournaments.findAllByOrderByIdDesc())
            .map { it.toDto() }

    @Transactional(readOnly = true)
    fun tournamentDetail(id: Long, onlyPublic: Boolean): TournamentDetail {
        val t = tournaments.findById(id).orElse(null) ?: notFound("Torneio")
        if (onlyPublic && t.status == TournamentStatus.DRAFT) notFound("Torneio")
        val links = tournamentTeams.findByTournamentId(id)
        val teamMap = teams.findAllById(links.map { it.teamId }).associateBy { it.id!! }
        val gameList = games.findByTournamentIdOrderByKickoffAtAscIdAsc(id)
        val extra = teams.findAllById(gameList.flatMap { listOf(it.homeTeamId, it.awayTeamId) }.toSet() - teamMap.keys)
            .associateBy { it.id!! }
        val allTeams = teamMap + extra
        return TournamentDetail(
            tournament = t.toDto(),
            stages = stages.findByTournamentIdOrderByPositionAscIdAsc(id).map { it.toDto() },
            groups = groups.findByTournamentIdOrderByNameAsc(id).map { it.toDto() },
            teams = links.mapNotNull { l -> teamMap[l.teamId]?.let { TournamentTeamDto(it.toDto(), l.groupId) } }
                .sortedBy { it.team.name.lowercase() },
            games = gameList.map { g -> toGameDto(g, allTeams) },
        )
    }

    @Transactional
    fun createTournament(r: TournamentRequest): TournamentDto {
        checkDates(r)
        return tournaments.save(
            Tournament(
                name = r.name.trim(), sport = r.sport.trim(), status = r.status,
                startDate = r.startDate, endDate = r.endDate, predictionsCloseAt = r.predictionsCloseAt,
            ),
        ).toDto()
    }

    @Transactional
    fun updateTournament(id: Long, r: TournamentRequest): TournamentDto {
        checkDates(r)
        val t = tournaments.findById(id).orElse(null) ?: notFound("Torneio")
        t.name = r.name.trim(); t.sport = r.sport.trim(); t.status = r.status
        t.startDate = r.startDate; t.endDate = r.endDate; t.predictionsCloseAt = r.predictionsCloseAt
        return t.toDto()
    }

    @Transactional
    fun deleteTournament(id: Long) {
        val t = tournaments.findById(id).orElse(null) ?: notFound("Torneio")
        tournaments.delete(t)
        tournaments.flush()
        images.delete(t.logoPath)
    }

    @Transactional
    fun setTournamentLogo(id: Long, file: MultipartFile): TournamentDto {
        val t = tournaments.findById(id).orElse(null) ?: notFound("Torneio")
        val new = images.save("tournaments", file)
        images.delete(t.logoPath)
        t.logoPath = new
        return t.toDto()
    }

    private fun checkDates(r: TournamentRequest) {
        if (r.startDate != null && r.endDate != null && r.endDate.isBefore(r.startDate)) bad("Data final antes da inicial")
    }

    // ---------- Fases e grupos ----------

    private fun requireTournament(id: Long) {
        if (!tournaments.existsById(id)) notFound("Torneio")
    }

    @Transactional
    fun createStage(tid: Long, r: StageRequest): StageDto {
        requireTournament(tid)
        val pos = r.position ?: ((stages.findByTournamentIdOrderByPositionAscIdAsc(tid).maxOfOrNull { it.position } ?: 0) + 1)
        return stages.save(Stage(tournamentId = tid, name = r.name.trim(), type = r.type!!, position = pos)).toDto()
    }

    @Transactional
    fun updateStage(id: Long, r: StageRequest): StageDto {
        val s = stages.findById(id).orElse(null) ?: notFound("Fase")
        s.name = r.name.trim(); s.type = r.type!!
        r.position?.let { s.position = it }
        return s.toDto()
    }

    @Transactional
    fun deleteStage(id: Long) {
        val s = stages.findById(id).orElse(null) ?: notFound("Fase")
        stages.delete(s)
        stages.flush()
    }

    @Transactional
    fun createGroup(tid: Long, r: GroupRequest): GroupDto {
        requireTournament(tid)
        val stage = stages.findById(r.stageId!!).orElse(null)
        if (stage == null || stage.tournamentId != tid) bad("Fase inválida")
        return groups.save(TournamentGroup(tournamentId = tid, stageId = stage.id!!, name = r.name.trim())).toDto()
    }

    @Transactional
    fun updateGroup(id: Long, r: GroupRequest): GroupDto {
        val g = groups.findById(id).orElse(null) ?: notFound("Grupo")
        val stage = stages.findById(r.stageId!!).orElse(null)
        if (stage == null || stage.tournamentId != g.tournamentId) bad("Fase inválida")
        g.name = r.name.trim(); g.stageId = stage.id!!
        return g.toDto()
    }

    @Transactional
    fun deleteGroup(id: Long) {
        val g = groups.findById(id).orElse(null) ?: notFound("Grupo")
        groups.delete(g)
        groups.flush()
    }

    // ---------- Times ----------

    fun listTeams(): List<TeamDto> = teams.findAllByOrderByNameAsc().map { it.toDto() }

    fun getTeam(id: Long): TeamDto = (teams.findById(id).orElse(null) ?: notFound("Time")).toDto()

    @Transactional
    fun createTeam(r: TeamRequest): TeamDto =
        teams.save(Team(name = r.name.trim(), schoolClass = r.schoolClass?.trim()?.ifEmpty { null }, color = r.color?.lowercase())).toDto()

    @Transactional
    fun updateTeam(id: Long, r: TeamRequest): TeamDto {
        val t = teams.findById(id).orElse(null) ?: notFound("Time")
        t.name = r.name.trim(); t.schoolClass = r.schoolClass?.trim()?.ifEmpty { null }
        if (r.color != null) t.color = r.color.lowercase()
        return t.toDto()
    }

    @Transactional
    fun deleteTeam(id: Long) {
        val t = teams.findById(id).orElse(null) ?: notFound("Time")
        val photos = players.findByTeamIdOrderByNameAsc(id).map { it.photoPath }
        teams.delete(t)
        teams.flush()
        images.delete(t.logoPath)
        photos.forEach(images::delete)
    }

    @Transactional
    fun setTeamLogo(id: Long, file: MultipartFile): TeamDto {
        val t = teams.findById(id).orElse(null) ?: notFound("Time")
        val new = images.save("teams", file)
        images.delete(t.logoPath)
        t.logoPath = new
        return t.toDto()
    }

    // ---------- Times no torneio ----------

    @Transactional
    fun assignTeam(tid: Long, teamId: Long, groupId: Long?): TournamentTeamDto {
        requireTournament(tid)
        val team = teams.findById(teamId).orElse(null) ?: notFound("Time")
        if (groupId != null) {
            val g = groups.findById(groupId).orElse(null)
            if (g == null || g.tournamentId != tid) bad("Grupo inválido")
        }
        val link = tournamentTeams.findByTournamentIdAndTeamId(tid, teamId)
            ?: TournamentTeam(tournamentId = tid, teamId = teamId)
        link.groupId = groupId
        tournamentTeams.save(link)
        return TournamentTeamDto(team.toDto(), link.groupId)
    }

    @Transactional
    fun removeTeam(tid: Long, teamId: Long) {
        val link = tournamentTeams.findByTournamentIdAndTeamId(tid, teamId) ?: notFound("Time")
        if (games.teamHasGames(tid, teamId)) conflict("Time tem jogos neste torneio")
        tournamentTeams.delete(link)
    }

    // ---------- Jogadores ----------

    fun listPlayers(teamId: Long): List<PlayerDto> = players.findByTeamIdOrderByNameAsc(teamId).map { it.toDto() }

    @Transactional
    fun createPlayer(teamId: Long, r: PlayerRequest): PlayerDto {
        if (!teams.existsById(teamId)) notFound("Time")
        return players.save(Player(teamId = teamId, name = r.name.trim(), position = r.position, shirtNumber = r.shirtNumber)).toDto()
    }

    @Transactional
    fun updatePlayer(id: Long, r: PlayerRequest): PlayerDto {
        val p = players.findById(id).orElse(null) ?: notFound("Jogador")
        p.name = r.name.trim(); p.position = r.position; p.shirtNumber = r.shirtNumber
        return p.toDto()
    }

    @Transactional
    fun deletePlayer(id: Long) {
        val p = players.findById(id).orElse(null) ?: notFound("Jogador")
        players.delete(p)
        images.delete(p.photoPath)
    }

    @Transactional
    fun setPlayerPhoto(id: Long, file: MultipartFile): PlayerDto {
        val p = players.findById(id).orElse(null) ?: notFound("Jogador")
        val new = images.save("players", file)
        images.delete(p.photoPath)
        p.photoPath = new
        return p.toDto()
    }

    // ---------- Consultas para palpites ----------

    /** Jogadores de todos os times do torneio (para os palpites de melhor jogador, goleiro e artilheiro). */
    fun tournamentPlayers(tid: Long, onlyPublic: Boolean): List<PlayerDto> {
        val t = tournaments.findById(tid).orElse(null) ?: notFound("Torneio")
        if (onlyPublic && t.status == TournamentStatus.DRAFT) notFound("Torneio")
        val teamIds = tournamentTeams.findByTournamentId(tid).map { it.teamId }
        return players.findByTeamIdIn(teamIds).sortedBy { it.name.lowercase() }.map { it.toDto() }
    }

    /** Próximos jogos de todos os torneios publicados (tela inicial). */
    fun upcoming(limit: Int): List<GameView> {
        val list = games.findUpcoming(org.springframework.data.domain.PageRequest.of(0, limit))
        val ts = tournaments.findAllById(list.map { it.tournamentId }.toSet()).associateBy { it.id!! }
        return gameDtos(list).mapNotNull { d -> ts[d.tournamentId]?.let { GameView(d, it.toDto()) } }
    }

    /** Jogo de um torneio publicado, com o torneio (página do jogo). */
    fun gameView(id: Long): GameView {
        val g = games.findById(id).orElse(null) ?: notFound("Jogo")
        val t = tournaments.findById(g.tournamentId).orElse(null)
        if (t == null || t.status == TournamentStatus.DRAFT) notFound("Jogo")
        return GameView(gameDtos(listOf(g)).first(), t.toDto())
    }

    /** Converte jogos em DTOs buscando os times em lote. */
    fun gameDtos(list: List<Game>): List<GameDto> {
        val map = teams.findAllById(list.flatMap { listOf(it.homeTeamId, it.awayTeamId) }.toSet()).associateBy { it.id!! }
        return list.map { toGameDto(it, map) }
    }

    // ---------- Jogos ----------

    @Transactional
    fun createGame(tid: Long, r: GameRequest): GameDto {
        requireTournament(tid)
        val g = Game(tournamentId = tid, stageId = 0, homeTeamId = 0, awayTeamId = 0, kickoffAt = r.kickoffAt!!)
        applyGame(g, r)
        return toGameDto(games.save(g))
    }

    /**
     * Cria vários jogos de uma fase de uma vez (rodada de grupos ou confrontos do mata-mata).
     * Os horários começam em `firstKickoff` e avançam `minutesBetween` a cada jogo.
     */
    @Transactional
    fun createGamesBatch(tid: Long, stageId: Long, r: BatchGamesRequest): List<GameDto> {
        requireTournament(tid)
        val first = r.firstKickoff!!
        val created = r.games.mapIndexed { i, b ->
            val kickoff = first.plusSeconds(60L * r.minutesBetween * i)
            val g = Game(tournamentId = tid, stageId = 0, homeTeamId = 0, awayTeamId = 0, kickoffAt = kickoff)
            applyGame(g, GameRequest(stageId, b.groupId, b.homeTeamId, b.awayTeamId, kickoff, r.venue))
            games.save(g)
        }
        return gameDtos(created)
    }

    /** Jogos que já começaram e ainda não têm resultado final (para a central de resultados). */
    fun pendingResults(limit: Int): List<GameView> {
        val list = games.findByKickoffAtBeforeAndStatusNotOrderByKickoffAtAsc(
            java.time.Instant.now(), GameStatus.FINISHED, org.springframework.data.domain.PageRequest.of(0, limit),
        )
        val ts = tournaments.findAllById(list.map { it.tournamentId }.toSet()).associateBy { it.id!! }
        return gameDtos(list).mapNotNull { d -> ts[d.tournamentId]?.let { GameView(d, it.toDto()) } }
    }

    @Transactional
    fun updateGame(id: Long, r: GameRequest): GameDto {
        val g = games.findById(id).orElse(null) ?: notFound("Jogo")
        applyGame(g, r)
        return toGameDto(g)
    }

    @Transactional
    fun deleteGame(id: Long) {
        val g = games.findById(id).orElse(null) ?: notFound("Jogo")
        games.delete(g)
    }

    private fun applyGame(g: Game, r: GameRequest) {
        val tid = g.tournamentId
        val stage = stages.findById(r.stageId!!).orElse(null)
        if (stage == null || stage.tournamentId != tid) bad("Fase inválida")
        if (r.groupId != null) {
            val grp = groups.findById(r.groupId).orElse(null)
            if (grp == null || grp.tournamentId != tid) bad("Grupo inválido")
        }
        if (r.homeTeamId == r.awayTeamId) bad("Os times devem ser diferentes")
        for (teamId in listOf(r.homeTeamId!!, r.awayTeamId!!)) {
            if (tournamentTeams.findByTournamentIdAndTeamId(tid, teamId) == null) bad("Time fora do torneio")
        }
        g.stageId = stage.id!!
        g.groupId = r.groupId
        g.homeTeamId = r.homeTeamId
        g.awayTeamId = r.awayTeamId
        g.kickoffAt = r.kickoffAt!!
        g.venue = r.venue?.trim()?.ifEmpty { null }
    }

    private fun toGameDto(g: Game, known: Map<Long, Team> = emptyMap()): GameDto {
        fun team(id: Long) = (known[id] ?: teams.findById(id).orElse(null) ?: notFound("Time")).toDto()
        return GameDto(
            g.id!!, g.tournamentId, g.stageId, g.groupId, team(g.homeTeamId), team(g.awayTeamId),
            g.kickoffAt, g.venue, g.status, g.homeScore, g.awayScore,
        )
    }
}
