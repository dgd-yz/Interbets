import type { Game, Team } from "./types";

export type Standing = {
  team: Team;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDiff: number;
  points: number;
};

/**
 * Classificação de um grupo a partir dos jogos encerrados (vitória 3, empate 1).
 * Desempate: pontos, saldo de gols, gols marcados, nome.
 */
export function standings(teams: Team[], games: Game[]): Standing[] {
  const rows = new Map<number, Standing>(
    teams.map((team) => [team.id, { team, played: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0, goalDiff: 0, points: 0 }]),
  );
  for (const g of games) {
    if (g.status !== "FINISHED" || g.homeScore == null || g.awayScore == null) continue;
    const home = rows.get(g.home.id);
    const away = rows.get(g.away.id);
    if (!home || !away) continue;
    for (const [row, gf, ga] of [
      [home, g.homeScore, g.awayScore],
      [away, g.awayScore, g.homeScore],
    ] as const) {
      row.played++;
      row.goalsFor += gf;
      row.goalsAgainst += ga;
      if (gf > ga) {
        row.wins++;
        row.points += 3;
      } else if (gf === ga) {
        row.draws++;
        row.points += 1;
      } else {
        row.losses++;
      }
    }
  }
  const list = [...rows.values()];
  for (const r of list) r.goalDiff = r.goalsFor - r.goalsAgainst;
  return list.sort(
    (a, b) => b.points - a.points || b.goalDiff - a.goalDiff || b.goalsFor - a.goalsFor || a.team.name.localeCompare(b.team.name, "pt-BR"),
  );
}
