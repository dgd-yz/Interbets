import { standings } from "./standings";
import type { Game, Stage, TournamentDetail } from "./types";

export type Pair = { homeTeamId: number | null; awayTeamId: number | null; groupId?: number | null };

/** Todos contra todos (método do círculo), organizado em rodadas. */
export function roundRobinRounds(teamIds: number[]): [number, number][][] {
  const list: (number | null)[] = [...teamIds];
  if (list.length % 2) list.push(null);
  const n = list.length;
  const rounds: [number, number][][] = [];
  for (let r = 0; r < n - 1; r++) {
    const round: [number, number][] = [];
    for (let i = 0; i < n / 2; i++) {
      const a = list[i];
      const b = list[n - 1 - i];
      if (a != null && b != null) round.push(r % 2 ? [b, a] : [a, b]);
    }
    rounds.push(round);
    list.splice(1, 0, list.pop()!);
  }
  return rounds;
}

const pairKey = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);

/**
 * Jogos que faltam numa fase de grupos: todos contra todos dentro de cada grupo,
 * intercalando os grupos rodada a rodada e pulando confrontos já cadastrados.
 */
export function missingGroupGames(d: TournamentDetail, stage: Stage): Pair[] {
  const existing = new Set(d.games.filter((g) => g.stageId === stage.id).map((g) => pairKey(g.home.id, g.away.id)));
  const perGroup = d.groups
    .filter((g) => g.stageId === stage.id)
    .map((g) => ({
      groupId: g.id,
      rounds: roundRobinRounds(d.teams.filter((t) => t.groupId === g.id).map((t) => t.team.id)),
    }));
  const maxRounds = Math.max(0, ...perGroup.map((g) => g.rounds.length));
  const out: Pair[] = [];
  for (let r = 0; r < maxRounds; r++) {
    for (const g of perGroup) {
      for (const [h, a] of g.rounds[r] ?? []) {
        if (!existing.has(pairKey(h, a))) out.push({ homeTeamId: h, awayTeamId: a, groupId: g.groupId });
      }
    }
  }
  return out;
}

function winner(g: Game): number | null {
  if (g.status !== "FINISHED" || g.homeScore == null || g.awayScore == null || g.homeScore === g.awayScore) return null;
  return g.homeScore > g.awayScore ? g.home.id : g.away.id;
}

/** Quantos confrontos a fase de mata-mata deve ter, pelo nome. */
function expectedGames(stage: Stage) {
  const n = stage.name.toLowerCase();
  if (n.includes("final") && !n.includes("semi") && !n.includes("quartas") && !n.includes("oitavas") && !n.includes("avos")) return 1;
  if (n.includes("semi")) return 2;
  if (n.includes("quartas")) return 4;
  if (n.includes("oitavas")) return 8;
  if (n.includes("avos")) return 16;
  return 0;
}

/**
 * Sugestão de confrontos para uma fase de mata-mata:
 * vem dos vencedores da fase anterior, da classificação dos grupos (1º x 2º cruzado)
 * ou, se for a primeira fase, da lista de times do torneio. O admin pode trocar qualquer um.
 */
export function suggestKnockout(d: TournamentDetail, stage: Stage): Pair[] {
  const ordered = [...d.stages].sort((a, b) => a.position - b.position);
  const prev = ordered[ordered.findIndex((s) => s.id === stage.id) - 1];
  const target = expectedGames(stage);

  if (prev?.type === "KNOCKOUT") {
    const winners = d.games.filter((g) => g.stageId === prev.id).map(winner);
    const pairs: Pair[] = [];
    for (let i = 0; i < winners.length; i += 2) pairs.push({ homeTeamId: winners[i] ?? null, awayTeamId: winners[i + 1] ?? null });
    return pairs.length ? pairs : Array.from({ length: Math.max(target, 1) }, () => ({ homeTeamId: null, awayTeamId: null }));
  }

  if (prev?.type === "GROUP") {
    const groups = d.groups.filter((g) => g.stageId === prev.id);
    const tables = groups.map((g) =>
      standings(
        d.teams.filter((t) => t.groupId === g.id).map((t) => t.team),
        d.games.filter((x) => x.groupId === g.id),
      ).map((r) => r.team.id),
    );
    const games = target || Math.max(1, groups.length);
    const perGroup = Math.max(1, Math.round((games * 2) / Math.max(1, groups.length)));
    if (groups.length === 1) {
      const t = tables[0].slice(0, perGroup);
      return Array.from({ length: Math.floor(t.length / 2) }, (_, i) => ({ homeTeamId: t[i], awayTeamId: t[t.length - 1 - i] }));
    }
    const pairs: Pair[] = [];
    for (let i = 0; i + 1 < tables.length; i += 2) {
      const [a, b] = [tables[i], tables[i + 1]];
      for (let k = 0; k < perGroup; k += 2) {
        pairs.push({ homeTeamId: a[k] ?? null, awayTeamId: b[k + 1] ?? null });
        pairs.push({ homeTeamId: b[k] ?? null, awayTeamId: a[k + 1] ?? null });
      }
    }
    return pairs.slice(0, games);
  }

  const ids = d.teams.map((t) => t.team.id);
  const pairs: Pair[] = [];
  for (let i = 0; i < ids.length; i += 2) pairs.push({ homeTeamId: ids[i], awayTeamId: ids[i + 1] ?? null });
  return target ? pairs.slice(0, target) : pairs;
}

/** Mesmo cálculo do servidor: nomes das fases do mata-mata pelo número de times. */
export function knockoutStageNames(teams: number): string[] {
  const names: Record<number, string> = { 2: "Final", 4: "Semifinal", 8: "Quartas de final", 16: "Oitavas de final", 32: "16 avos de final" };
  let size = 2;
  while (size < teams && size < 32) size *= 2;
  const out: string[] = [];
  while (size >= 2) {
    out.push(names[size]);
    size /= 2;
  }
  return out;
}
