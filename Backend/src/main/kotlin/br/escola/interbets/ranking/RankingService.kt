package br.escola.interbets.ranking

import org.springframework.jdbc.core.simple.JdbcClient
import org.springframework.stereotype.Service
import java.sql.ResultSet
import javax.sql.DataSource

data class RankRow(
    val position: Int,
    val userId: Long,
    val name: String,
    val username: String,
    val avatarUrl: String?,
    val schoolClass: String?,
    val points: Int,
    val exactHits: Int,
    val outcomeHits: Int,
    val misses: Int,
)

data class RankingPage(val items: List<RankRow>, val total: Int, val me: RankRow?)

data class ClassRow(val position: Int, val schoolClass: String, val members: Int, val points: Int, val average: Double)

/**
 * Ranking calculado sobre o histórico de pontos (`points_ledger`).
 * Desempate: mais pontos → mais placares exatos → mais acertos de resultado →
 * menos palpites errados → cadastro mais antigo.
 */
@Service
class RankingService(dataSource: DataSource) {
    private val jdbc = JdbcClient.create(dataSource)

    private class Query(val sql: String, val params: Map<String, Any>)

    /** Um registro por aluno, já com os totais. `tid` restringe a um torneio. */
    private fun totals(tid: Long?, schoolClass: String?): Query {
        val params = mutableMapOf<String, Any>()
        val where = StringBuilder("u.banned = false AND u.role = 'USER'")
        if (tid != null) {
            params["tid"] = tid
            where.append(
                """ AND (EXISTS (SELECT 1 FROM predictions p JOIN matches m ON m.id = p.game_id
                               WHERE p.user_id = u.id AND m.tournament_id = :tid)
                      OR EXISTS (SELECT 1 FROM tournament_predictions tp
                                 WHERE tp.user_id = u.id AND tp.tournament_id = :tid))""",
            )
        }
        if (schoolClass != null) {
            params["cls"] = schoolClass
            where.append(" AND u.school_class = :cls")
        }
        val ledgerOn = if (tid != null) " AND l.tournament_id = :tid" else ""
        val sql = """
            SELECT u.id, u.name, u.username, u.avatar_path, u.school_class, u.created_at,
                   CAST(COALESCE(SUM(l.points), 0) AS int) AS points,
                   CAST(COUNT(*) FILTER (WHERE l.source_type = 'GAME' AND l.exact_hit) AS int) AS exact_hits,
                   CAST(COUNT(*) FILTER (WHERE l.source_type = 'GAME' AND l.outcome_hit) AS int) AS outcome_hits,
                   CAST(COUNT(*) FILTER (WHERE l.source_type = 'GAME' AND NOT l.outcome_hit) AS int) AS misses
            FROM users u
            LEFT JOIN points_ledger l ON l.user_id = u.id$ledgerOn
            WHERE $where
            GROUP BY u.id
        """
        return Query(sql, params)
    }

    private fun ranked(q: Query) = """
        SELECT g.*, ROW_NUMBER() OVER (
            ORDER BY points DESC, exact_hits DESC, outcome_hits DESC, misses ASC, created_at ASC, id ASC
        ) AS pos
        FROM (${q.sql}) g
    """

    private fun map(rs: ResultSet, @Suppress("UNUSED_PARAMETER") n: Int) = RankRow(
        position = rs.getInt("pos"),
        userId = rs.getLong("id"),
        name = rs.getString("name"),
        username = rs.getString("username"),
        avatarUrl = rs.getString("avatar_path")?.let { "/uploads/$it" },
        schoolClass = rs.getString("school_class"),
        points = rs.getInt("points"),
        exactHits = rs.getInt("exact_hits"),
        outcomeHits = rs.getInt("outcome_hits"),
        misses = rs.getInt("misses"),
    )

    fun ranking(tid: Long?, schoolClass: String?, page: Int, size: Int, meId: Long): RankingPage {
        val q = totals(tid, schoolClass)
        val ranked = ranked(q)
        val total = jdbc.sql("SELECT COUNT(*) FROM (${q.sql}) c").params(q.params).query(Int::class.java).single()
        val items = jdbc.sql("SELECT * FROM ($ranked) r ORDER BY pos LIMIT :limit OFFSET :offset")
            .params(q.params + mapOf("limit" to size, "offset" to page.toLong() * size))
            .query(::map).list()
        val me = jdbc.sql("SELECT * FROM ($ranked) r WHERE id = :me")
            .params(q.params + mapOf("me" to meId))
            .query(::map).optional().orElse(null)
        return RankingPage(items, total, me)
    }

    /** Turmas ordenadas pela média de pontos por aluno (justo para turmas de tamanhos diferentes). */
    fun classes(tid: Long?): List<ClassRow> {
        val q = totals(tid, null)
        return jdbc.sql(
            """
            SELECT school_class, COUNT(*) AS members, CAST(SUM(points) AS int) AS points, AVG(points) AS average
            FROM (${q.sql}) g WHERE school_class IS NOT NULL
            GROUP BY school_class
            ORDER BY average DESC, points DESC, school_class ASC
            """,
        ).params(q.params).query { rs, n ->
            ClassRow(n + 1, rs.getString("school_class"), rs.getInt("members"), rs.getInt("points"), rs.getDouble("average"))
        }.list()
    }

    fun classNames(): List<String> =
        jdbc.sql("SELECT DISTINCT school_class FROM users WHERE school_class IS NOT NULL AND banned = false AND role = 'USER' ORDER BY 1")
            .query(String::class.java).list().filterNotNull()
}
