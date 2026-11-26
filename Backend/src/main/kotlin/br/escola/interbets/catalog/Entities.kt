package br.escola.interbets.catalog

import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.EnumType
import jakarta.persistence.Enumerated
import jakarta.persistence.GeneratedValue
import jakarta.persistence.GenerationType
import jakarta.persistence.Id
import jakarta.persistence.Table
import java.time.Instant
import java.time.LocalDate

enum class TournamentStatus { DRAFT, ACTIVE, FINISHED }
enum class StageType { GROUP, KNOCKOUT }
enum class PlayerPosition { GOALKEEPER, FIELD }
enum class GameStatus { SCHEDULED, LIVE, FINISHED }

@Entity
@Table(name = "tournaments")
class Tournament(
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) var id: Long? = null,
    var name: String,
    var sport: String = "Futsal",
    @Enumerated(EnumType.STRING) var status: TournamentStatus = TournamentStatus.DRAFT,
    @Column(name = "start_date") var startDate: LocalDate? = null,
    @Column(name = "end_date") var endDate: LocalDate? = null,
    @Column(name = "logo_path") var logoPath: String? = null,
    @Column(name = "predictions_close_at") var predictionsCloseAt: Instant? = null,
    @Column(name = "champion_team_id") var championTeamId: Long? = null,
    @Column(name = "runner_up_team_id") var runnerUpTeamId: Long? = null,
    @Column(name = "best_player_id") var bestPlayerId: Long? = null,
    @Column(name = "best_goalkeeper_id") var bestGoalkeeperId: Long? = null,
    @Column(name = "top_scorer_id") var topScorerId: Long? = null,
    @Column(name = "created_at") var createdAt: Instant = Instant.now(),
)

@Entity
@Table(name = "stages")
class Stage(
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) var id: Long? = null,
    @Column(name = "tournament_id") var tournamentId: Long,
    var name: String,
    @Enumerated(EnumType.STRING) var type: StageType,
    var position: Int = 0,
)

@Entity
@Table(name = "tournament_groups")
class TournamentGroup(
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) var id: Long? = null,
    @Column(name = "tournament_id") var tournamentId: Long,
    @Column(name = "stage_id") var stageId: Long,
    var name: String,
)

@Entity
@Table(name = "teams")
class Team(
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) var id: Long? = null,
    var name: String,
    @Column(name = "school_class") var schoolClass: String? = null,
    @Column(name = "logo_path") var logoPath: String? = null,
    var color: String? = null,
    @Column(name = "created_at") var createdAt: Instant = Instant.now(),
)

@Entity
@Table(name = "tournament_teams")
class TournamentTeam(
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) var id: Long? = null,
    @Column(name = "tournament_id") var tournamentId: Long,
    @Column(name = "team_id") var teamId: Long,
    @Column(name = "group_id") var groupId: Long? = null,
)

@Entity
@Table(name = "players")
class Player(
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) var id: Long? = null,
    @Column(name = "team_id") var teamId: Long,
    var name: String,
    @Enumerated(EnumType.STRING) var position: PlayerPosition = PlayerPosition.FIELD,
    @Column(name = "shirt_number") var shirtNumber: Int? = null,
    @Column(name = "photo_path") var photoPath: String? = null,
)

@Entity
@Table(name = "matches")
class Game(
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) var id: Long? = null,
    @Column(name = "tournament_id") var tournamentId: Long,
    @Column(name = "stage_id") var stageId: Long,
    @Column(name = "group_id") var groupId: Long? = null,
    @Column(name = "home_team_id") var homeTeamId: Long,
    @Column(name = "away_team_id") var awayTeamId: Long,
    @Column(name = "kickoff_at") var kickoffAt: Instant,
    var venue: String? = null,
    @Enumerated(EnumType.STRING) var status: GameStatus = GameStatus.SCHEDULED,
    @Column(name = "home_score") var homeScore: Int? = null,
    @Column(name = "away_score") var awayScore: Int? = null,
)
