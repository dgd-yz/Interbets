package br.escola.interbets.demo

import br.escola.interbets.catalog.Game
import br.escola.interbets.catalog.GameRepository
import br.escola.interbets.catalog.GameStatus
import br.escola.interbets.catalog.GroupRepository
import br.escola.interbets.catalog.Player
import br.escola.interbets.catalog.PlayerPosition
import br.escola.interbets.catalog.PlayerRepository
import br.escola.interbets.catalog.Stage
import br.escola.interbets.catalog.StageRepository
import br.escola.interbets.catalog.StageType
import br.escola.interbets.catalog.Team
import br.escola.interbets.catalog.TeamRepository
import br.escola.interbets.catalog.Tournament
import br.escola.interbets.catalog.TournamentGroup
import br.escola.interbets.catalog.TournamentRepository
import br.escola.interbets.catalog.TournamentStatus
import br.escola.interbets.catalog.TournamentTeam
import br.escola.interbets.catalog.TournamentTeamRepository
import br.escola.interbets.comments.Comment
import br.escola.interbets.comments.CommentRepository
import br.escola.interbets.comments.Report
import br.escola.interbets.comments.ReportReason
import br.escola.interbets.comments.ReportRepository
import br.escola.interbets.predictions.Outcome
import br.escola.interbets.predictions.Prediction
import br.escola.interbets.predictions.PredictionRepository
import br.escola.interbets.predictions.TournamentPrediction
import br.escola.interbets.predictions.TournamentPredictionRepository
import br.escola.interbets.scoring.AwardsRequest
import br.escola.interbets.scoring.ResultRequest
import br.escola.interbets.scoring.ScoringService
import br.escola.interbets.user.User
import br.escola.interbets.user.UserRepository
import org.slf4j.LoggerFactory
import org.springframework.beans.factory.annotation.Value
import org.springframework.boot.ApplicationArguments
import org.springframework.boot.ApplicationRunner
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty
import org.springframework.security.crypto.password.PasswordEncoder
import org.springframework.stereotype.Component
import java.nio.file.Files
import java.nio.file.Path
import java.time.Duration
import java.time.Instant
import java.time.LocalDate
import kotlin.random.Random

/**
 * Dados de demonstração para validar o sistema localmente.
 * Só roda com SEED_DEMO=true e quando ainda não existe nenhum torneio.
 */
@Component
@ConditionalOnProperty(name = ["app.seed-demo"], havingValue = "true")
class DemoDataSeeder(
    private val tournaments: TournamentRepository,
    private val stages: StageRepository,
    private val groups: GroupRepository,
    private val teams: TeamRepository,
    private val tournamentTeams: TournamentTeamRepository,
    private val players: PlayerRepository,
    private val games: GameRepository,
    private val users: UserRepository,
    private val encoder: PasswordEncoder,
    private val predictions: PredictionRepository,
    private val extras: TournamentPredictionRepository,
    private val comments: CommentRepository,
    private val reports: ReportRepository,
    private val scoring: ScoringService,
    @Value("\${app.uploads-dir}") uploadsDir: String,
) : ApplicationRunner {

    private val log = LoggerFactory.getLogger(javaClass)
    private val root: Path = Path.of(uploadsDir).toAbsolutePath().normalize()
    private val rnd = Random(42)
    private val now: Instant = Instant.now()

    private fun at(days: Long, hours: Long = 0): Instant = now.plus(Duration.ofDays(days)).plus(Duration.ofHours(hours))

    private val classes = listOf(
        Triple("1A", "1ª Série A", "#0F9D58"),
        Triple("1B", "1ª Série B", "#1E88E5"),
        Triple("2C", "2ª Série C", "#F59E0B"),
        Triple("2D", "2ª Série D", "#8E24AA"),
        Triple("3A", "3ª Série A", "#E53935"),
        Triple("3B", "3ª Série B", "#00897B"),
    )
    private val teamIds = mutableMapOf<String, Long>()
    private val playersByTeam = mutableMapOf<Long, List<Player>>()
    private val userIds = mutableListOf<Long>()
    private val userByName = mutableMapOf<String, Long>()

    override fun run(args: ApplicationArguments) {
        if (tournaments.count() > 0L) return
        createTeams()
        createUsers()
        val a = tournamentA()
        tournamentB()
        tournamentC()
        commentsFor(a)
        log.info("Dados de demonstração criados ({} times, {} alunos)", teamIds.size, userIds.size)
    }

    // ---------- Times, jogadores e alunos ----------

    private fun logo(slug: String, color: String, label: String): String {
        val dir = root.resolve("teams")
        Files.createDirectories(dir)
        val svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" rx="22" fill="$color"/><text x="48" y="62" font-size="40" font-family="Arial,sans-serif" font-weight="700" text-anchor="middle" fill="#fff">$label</text></svg>"""
        Files.writeString(dir.resolve("$slug.svg"), svg)
        return "teams/$slug.svg"
    }

    private fun createTeams() {
        val firsts = listOf("Lucas", "Mateus", "Gabriel", "Pedro", "Rafael", "Bruno", "Thiago", "Felipe", "Davi", "Enzo", "Caio", "Henrique", "Vinícius", "João", "Arthur", "Heitor", "Murilo", "Samuel")
        val lasts = listOf("Silva", "Souza", "Oliveira", "Santos", "Lima", "Pereira", "Costa", "Rodrigues", "Almeida", "Nascimento", "Ferreira", "Ribeiro", "Carvalho", "Gomes")
        val used = mutableSetOf<String>()
        for ((code, label, color) in classes) {
            val team = teams.save(Team(name = label, schoolClass = code, logoPath = logo("demo-team-$code", color, code), color = color.lowercase()))
            val list = (1..7).map { n ->
                var name: String
                do name = "${firsts.random(rnd)} ${lasts.random(rnd)}" while (!used.add(name))
                players.save(
                    Player(
                        teamId = team.id!!, name = name, shirtNumber = if (n == 1) 1 else n + 3,
                        position = if (n == 1) PlayerPosition.GOALKEEPER else PlayerPosition.FIELD,
                    ),
                )
            }
            teamIds[code] = team.id!!
            playersByTeam[team.id!!] = list
        }
    }

    private fun createUsers() {
        val students = listOf(
            Triple("Ana Clara", "anaclara", "1A"), Triple("Bruno", "bruno", "1A"), Triple("Camila", "camila", "1B"),
            Triple("Diego", "diego", "1B"), Triple("Eduarda", "eduarda", "2C"), Triple("Fábio", "fabio", "2C"),
            Triple("Gabi", "gabi", "2D"), Triple("Heitor", "heitor", "2D"), Triple("Isabela", "isabela", "3A"),
            Triple("João Pedro", "joaopedro", "3A"), Triple("Karen", "karen", "3B"), Triple("Leo", "leo", "3B"),
            Triple("Márcia (mãe)", "marcia", "EXTERNO"), Triple("Paulo (visitante)", "paulo", "EXTERNO"),
        )
        val hash = encoder.encode("aluno123")!!
        for ((name, username, cls) in students) {
            val u = users.save(User(name = name, username = username, email = "$username@demo.local", passwordHash = hash, schoolClass = cls))
            userIds += u.id!!
            userByName[username] = u.id!!
        }
    }

    // ---------- Helpers ----------

    private fun newGame(tid: Long, stage: Long, group: Long?, home: String, away: String, kickoff: Instant, venue: String = "Quadra"): Long =
        games.save(
            Game(tournamentId = tid, stageId = stage, groupId = group, homeTeamId = teamIds[home]!!, awayTeamId = teamIds[away]!!, kickoffAt = kickoff, venue = venue),
        ).id!!

    private fun outcomeOf(h: Int, a: Int) = if (h > a) Outcome.HOME else if (h < a) Outcome.AWAY else Outcome.DRAW

    private fun randomScore(outcome: Outcome): Pair<Int, Int> = when (outcome) {
        Outcome.HOME -> { val h = 1 + rnd.nextInt(3); h to rnd.nextInt(h) }
        Outcome.AWAY -> { val a = 1 + rnd.nextInt(3); rnd.nextInt(a) to a }
        Outcome.DRAW -> { val s = rnd.nextInt(3); s to s }
    }

    /** Palpites de um grupo de alunos; se o resultado já é conhecido, parte deles acerta. */
    private fun predictGame(gameId: Long, share: Double, actual: Pair<Int, Int>? = null) {
        for (uid in userIds) {
            if (rnd.nextDouble() > share) continue
            val roll = rnd.nextDouble()
            val outcome: Outcome
            var score: Pair<Int, Int>? = null
            if (actual != null && roll < 0.22) {
                outcome = outcomeOf(actual.first, actual.second); score = actual
            } else if (actual != null && roll < 0.5) {
                outcome = outcomeOf(actual.first, actual.second)
                if (rnd.nextBoolean()) score = randomScore(outcome)
            } else {
                outcome = Outcome.entries[rnd.nextInt(3)]
                if (rnd.nextDouble() < 0.55) score = randomScore(outcome)
            }
            predictions.save(Prediction(userId = uid, gameId = gameId, outcome = outcome, homeScore = score?.first, awayScore = score?.second))
        }
    }

    private fun finish(gameId: Long, h: Int, a: Int) {
        predictGame(gameId, 0.85, h to a)
        scoring.setResult(gameId, ResultRequest(GameStatus.FINISHED, h, a))
    }

    private fun extraGuesses(tid: Long, teamCodes: List<String>, count: Int) {
        val ids = teamCodes.map { teamIds[it]!! }
        val pool = ids.flatMap { playersByTeam[it]!! }
        for (uid in userIds.shuffled(rnd).take(count)) {
            val champ = ids.random(rnd)
            extras.save(
                TournamentPrediction(
                    userId = uid, tournamentId = tid, championTeamId = champ, runnerUpTeamId = ids.filter { it != champ }.random(rnd),
                    bestPlayerId = pool.random(rnd).id, bestGoalkeeperId = pool.filter { it.position == PlayerPosition.GOALKEEPER }.random(rnd).id,
                    topScorerId = pool.random(rnd).id,
                ),
            )
        }
    }

    private fun linkTeams(tid: Long, codes: List<String>, groupOf: (String) -> Long?) =
        codes.forEach { tournamentTeams.save(TournamentTeam(tournamentId = tid, teamId = teamIds[it]!!, groupId = groupOf(it))) }

    // ---------- Torneios ----------

    private fun tournamentA(): Long {
        val t = tournaments.save(
            Tournament(
                name = "Interclasse 2026 · Futsal", sport = "Futsal", status = TournamentStatus.ACTIVE,
                startDate = LocalDate.now().minusDays(2), endDate = LocalDate.now().plusDays(6),
                logoPath = logo("demo-tournament-futsal", "#0B7A44", "IC"), predictionsCloseAt = at(3),
            ),
        ).id!!
        val groupStage = stages.save(Stage(tournamentId = t, name = "Fase de grupos", type = StageType.GROUP, position = 1)).id!!
        val semi = stages.save(Stage(tournamentId = t, name = "Semifinal", type = StageType.KNOCKOUT, position = 2)).id!!
        val final = stages.save(Stage(tournamentId = t, name = "Final", type = StageType.KNOCKOUT, position = 3)).id!!
        val gA = groups.save(TournamentGroup(tournamentId = t, stageId = groupStage, name = "Grupo A")).id!!
        val gB = groups.save(TournamentGroup(tournamentId = t, stageId = groupStage, name = "Grupo B")).id!!
        linkTeams(t, classes.map { it.first }) { if (it in listOf("1A", "1B", "2C")) gA else gB }

        // Grupos: 4 jogos encerrados, 1 ao vivo e 1 a começar
        finish(newGame(t, groupStage, gA, "1A", "1B", at(-2, 0)), 3, 1)
        finish(newGame(t, groupStage, gB, "2D", "3A", at(-2, 1)), 2, 2)
        finish(newGame(t, groupStage, gA, "1B", "2C", at(-1, 0)), 0, 1)
        finish(newGame(t, groupStage, gB, "3A", "3B", at(-1, 1)), 4, 0)
        val live = newGame(t, groupStage, gA, "2C", "1A", now.minus(Duration.ofMinutes(25)))
        predictGame(live, 0.8)
        scoring.setResult(live, ResultRequest(GameStatus.LIVE, 1, 0))
        val next = newGame(t, groupStage, gB, "3B", "2D", at(0, 3))
        predictGame(next, 0.55)

        // Mata-mata (palpites abertos)
        val sf1 = newGame(t, semi, null, "2C", "3A", at(3, 0), "Quadra principal")
        val sf2 = newGame(t, semi, null, "1A", "2D", at(3, 1), "Quadra principal")
        val fin = newGame(t, final, null, "2C", "1A", at(5, 2), "Quadra principal")
        listOf(sf1, sf2, fin).forEach { predictGame(it, 0.35) }

        extraGuesses(t, classes.map { it.first }, 9)
        return next
    }

    private fun tournamentB() {
        val t = tournaments.save(
            Tournament(
                name = "Torneio de Vôlei 2026", sport = "Vôlei", status = TournamentStatus.ACTIVE,
                startDate = LocalDate.now().minusDays(1), endDate = LocalDate.now().plusDays(4),
                logoPath = logo("demo-tournament-volei", "#1E88E5", "VL"), predictionsCloseAt = at(2),
            ),
        ).id!!
        val stage = stages.save(Stage(tournamentId = t, name = "Fase única", type = StageType.GROUP, position = 1)).id!!
        val g = groups.save(TournamentGroup(tournamentId = t, stageId = stage, name = "Grupo único")).id!!
        val codes = listOf("1B", "2D", "3A", "3B")
        linkTeams(t, codes) { g }
        finish(newGame(t, stage, g, "1B", "2D", at(-1, 0), "Ginásio"), 3, 1)
        finish(newGame(t, stage, g, "3A", "3B", at(-1, 1), "Ginásio"), 3, 2)
        val upcoming = listOf(
            Triple("1B", "3A", at(1, 0)), Triple("2D", "3B", at(1, 1)),
            Triple("1B", "3B", at(2, 0)), Triple("2D", "3A", at(3, 0)),
        )
        upcoming.forEach { (h, a, k) -> predictGame(newGame(t, stage, g, h, a, k, "Ginásio"), 0.45) }
        extraGuesses(t, codes, 5)
    }

    private fun tournamentC() {
        val t = tournaments.save(
            Tournament(
                name = "Interclasse 2025 · Futsal", sport = "Futsal", status = TournamentStatus.FINISHED,
                startDate = LocalDate.of(2025, 10, 6), endDate = LocalDate.of(2025, 10, 10),
                logoPath = logo("demo-tournament-2025", "#8D6E63", "25"), predictionsCloseAt = Instant.parse("2025-10-05T12:00:00Z"),
            ),
        ).id!!
        val semi = stages.save(Stage(tournamentId = t, name = "Semifinal", type = StageType.KNOCKOUT, position = 1)).id!!
        val final = stages.save(Stage(tournamentId = t, name = "Final", type = StageType.KNOCKOUT, position = 2)).id!!
        val codes = listOf("1A", "2C", "3A", "3B")
        linkTeams(t, codes) { null }
        extraGuesses(t, codes, 10)
        finish(newGame(t, semi, null, "1A", "3B", Instant.parse("2025-10-08T13:00:00Z")), 2, 1)
        finish(newGame(t, semi, null, "2C", "3A", Instant.parse("2025-10-08T14:00:00Z")), 0, 3)
        finish(newGame(t, final, null, "1A", "3A", Instant.parse("2025-10-10T14:00:00Z")), 1, 2)
        val champion = teamIds["3A"]!!
        val pool = playersByTeam[champion]!!
        scoring.setAwards(
            t,
            AwardsRequest(
                championTeamId = champion, runnerUpTeamId = teamIds["1A"],
                bestPlayerId = pool[2].id, bestGoalkeeperId = pool[0].id, topScorerId = pool[3].id,
            ),
        )
    }

    // ---------- Comentários e uma denúncia para a moderação ----------

    private fun commentsFor(gameId: Long) {
        fun say(user: String, text: String, parent: Long? = null) =
            comments.save(Comment(gameId = gameId, userId = userByName[user]!!, parentId = parent, body = text)).id!!

        val c1 = say("anaclara", "Hoje a 3ª Série B vai surpreender! 🔥")
        say("leo", "Contra a 2ª D? Duvido kkk", c1)
        say("karen", "Vamos, 3ª B!! Já ganhamos o treino de ontem", c1)
        val c2 = say("diego", "Quem vocês acham que leva o campeonato?")
        say("gabi", "A 3ª A, sem dúvida", c2)
        say("bruno", "1ª A tem o melhor goleiro", c2)
        val rude = say("fabio", "A 2ª Série D é muito fraca, nem precisa jogar")
        reports.save(Report(commentId = rude, reporterId = userByName["heitor"]!!, reason = ReportReason.BULLYING, details = "Zombando da turma"))
        reports.save(Report(commentId = rude, reporterId = userByName["gabi"]!!, reason = ReportReason.OFFENSIVE))
    }
}
