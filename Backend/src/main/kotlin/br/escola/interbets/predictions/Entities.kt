package br.escola.interbets.predictions

import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.EnumType
import jakarta.persistence.Enumerated
import jakarta.persistence.GeneratedValue
import jakarta.persistence.GenerationType
import jakarta.persistence.Id
import jakarta.persistence.Table
import java.time.Instant

/** HOME = vitória do time da casa, AWAY = vitória do visitante. */
enum class Outcome { HOME, DRAW, AWAY }

@Entity
@Table(name = "predictions")
class Prediction(
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) var id: Long? = null,
    @Column(name = "user_id") var userId: Long,
    @Column(name = "game_id") var gameId: Long,
    @Enumerated(EnumType.STRING) var outcome: Outcome,
    @Column(name = "home_score") var homeScore: Int? = null,
    @Column(name = "away_score") var awayScore: Int? = null,
    var points: Int? = null,
    @Column(name = "created_at") var createdAt: Instant = Instant.now(),
    @Column(name = "updated_at") var updatedAt: Instant = Instant.now(),
)

@Entity
@Table(name = "tournament_predictions")
class TournamentPrediction(
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) var id: Long? = null,
    @Column(name = "user_id") var userId: Long,
    @Column(name = "tournament_id") var tournamentId: Long,
    @Column(name = "champion_team_id") var championTeamId: Long? = null,
    @Column(name = "runner_up_team_id") var runnerUpTeamId: Long? = null,
    @Column(name = "best_player_id") var bestPlayerId: Long? = null,
    @Column(name = "best_goalkeeper_id") var bestGoalkeeperId: Long? = null,
    @Column(name = "top_scorer_id") var topScorerId: Long? = null,
    var points: Int? = null,
    @Column(name = "created_at") var createdAt: Instant = Instant.now(),
    @Column(name = "updated_at") var updatedAt: Instant = Instant.now(),
)
