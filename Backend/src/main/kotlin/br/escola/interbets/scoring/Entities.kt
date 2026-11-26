package br.escola.interbets.scoring

import jakarta.persistence.Column
import jakarta.persistence.Entity
import jakarta.persistence.EnumType
import jakarta.persistence.Enumerated
import jakarta.persistence.GeneratedValue
import jakarta.persistence.GenerationType
import jakarta.persistence.Id
import jakarta.persistence.Table
import java.time.Instant

/** Pontos por torneio. O placar exato é um bônus que SOMA ao acerto do resultado. */
@Entity
@Table(name = "scoring_rules")
class ScoringRule(
    @Id @Column(name = "tournament_id") var tournamentId: Long,
    @Column(name = "points_outcome") var pointsOutcome: Int = 3,
    @Column(name = "points_exact_score") var pointsExactScore: Int = 5,
    @Column(name = "points_champion") var pointsChampion: Int = 15,
    @Column(name = "points_runner_up") var pointsRunnerUp: Int = 10,
    @Column(name = "points_best_player") var pointsBestPlayer: Int = 10,
    @Column(name = "points_best_goalkeeper") var pointsBestGoalkeeper: Int = 10,
    @Column(name = "points_top_scorer") var pointsTopScorer: Int = 10,
)

enum class LedgerSource { GAME, CHAMPION, RUNNER_UP, BEST_PLAYER, BEST_GOALKEEPER, TOP_SCORER }

@Entity
@Table(name = "points_ledger")
class LedgerEntry(
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) var id: Long? = null,
    @Column(name = "user_id") var userId: Long,
    @Column(name = "tournament_id") var tournamentId: Long,
    @Enumerated(EnumType.STRING) @Column(name = "source_type") var sourceType: LedgerSource,
    @Column(name = "source_id") var sourceId: Long,
    var points: Int,
    @Column(name = "outcome_hit") var outcomeHit: Boolean = false,
    @Column(name = "exact_hit") var exactHit: Boolean = false,
    @Column(name = "created_at") var createdAt: Instant = Instant.now(),
)
