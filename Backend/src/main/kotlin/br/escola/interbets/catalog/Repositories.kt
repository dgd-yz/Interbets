package br.escola.interbets.catalog

import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query

interface TournamentRepository : JpaRepository<Tournament, Long> {
    fun findAllByOrderByIdDesc(): List<Tournament>
    fun findByStatusNotOrderByIdDesc(status: TournamentStatus): List<Tournament>
    fun countByStatus(status: TournamentStatus): Long
}

interface StageRepository : JpaRepository<Stage, Long> {
    fun findByTournamentIdOrderByPositionAscIdAsc(tournamentId: Long): List<Stage>
}

interface GroupRepository : JpaRepository<TournamentGroup, Long> {
    fun findByTournamentIdOrderByNameAsc(tournamentId: Long): List<TournamentGroup>
}

interface TeamRepository : JpaRepository<Team, Long> {
    fun findAllByOrderByNameAsc(): List<Team>
}

interface TournamentTeamRepository : JpaRepository<TournamentTeam, Long> {
    fun findByTournamentId(tournamentId: Long): List<TournamentTeam>
    fun findByTournamentIdAndTeamId(tournamentId: Long, teamId: Long): TournamentTeam?
}

interface PlayerRepository : JpaRepository<Player, Long> {
    fun findByTeamIdOrderByNameAsc(teamId: Long): List<Player>
    fun findByTeamIdIn(teamIds: Collection<Long>): List<Player>
}

interface GameRepository : JpaRepository<Game, Long> {
    fun findByTournamentIdOrderByKickoffAtAscIdAsc(tournamentId: Long): List<Game>
    fun findFirstByTournamentIdOrderByKickoffAtAsc(tournamentId: Long): Game?
    fun findByKickoffAtBeforeAndStatusNotOrderByKickoffAtAsc(
        before: java.time.Instant, status: GameStatus, page: org.springframework.data.domain.Pageable,
    ): List<Game>
    fun countByKickoffAtBetween(from: java.time.Instant, to: java.time.Instant): Long

    /** Jogos ainda não encerrados de torneios publicados, do mais antigo para o mais novo. */
    @Query(
        """select g from Game g
           where g.status <> br.escola.interbets.catalog.GameStatus.FINISHED
             and exists (select t.id from Tournament t
                         where t.id = g.tournamentId and t.status <> br.escola.interbets.catalog.TournamentStatus.DRAFT)
           order by g.kickoffAt asc""",
    )
    fun findUpcoming(page: org.springframework.data.domain.Pageable): List<Game>

    @Query("select count(g) > 0 from Game g where g.tournamentId = :tid and (g.homeTeamId = :teamId or g.awayTeamId = :teamId)")
    fun teamHasGames(tid: Long, teamId: Long): Boolean
}
