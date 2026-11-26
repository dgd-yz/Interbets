package br.escola.interbets.predictions

import org.springframework.data.jpa.repository.JpaRepository

interface PredictionRepository : JpaRepository<Prediction, Long> {
    fun findByUserIdAndGameId(userId: Long, gameId: Long): Prediction?
    fun findByUserId(userId: Long): List<Prediction>
    fun findByUserIdAndGameIdIn(userId: Long, gameIds: Collection<Long>): List<Prediction>
    fun findByGameId(gameId: Long): List<Prediction>
    fun countByUserId(userId: Long): Long
}

interface TournamentPredictionRepository : JpaRepository<TournamentPrediction, Long> {
    fun findByUserIdAndTournamentId(userId: Long, tournamentId: Long): TournamentPrediction?
    fun findByTournamentId(tournamentId: Long): List<TournamentPrediction>
}
