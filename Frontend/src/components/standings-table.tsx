import { Empty, TeamBadge } from "@/components/ui";
import { standings } from "@/lib/standings";
import type { TournamentDetail } from "@/lib/types";

/** Tabela de classificação de cada grupo, no estilo de quadro de pontos. */
export function Standings({ d }: { d: TournamentDetail }) {
  const groupStageIds = new Set(d.stages.filter((s) => s.type === "GROUP").map((s) => s.id));
  const groups = d.groups.filter((g) => groupStageIds.has(g.stageId));
  if (groups.length === 0) return <Empty>Este torneio não tem grupos.</Empty>;

  return (
    <div className="flex flex-col gap-5">
      {groups.map((g) => {
        const teams = d.teams.filter((t) => t.groupId === g.id).map((t) => t.team);
        const rows = standings(teams, d.games.filter((x) => x.groupId === g.id));
        return (
          <section key={g.id} className="overflow-hidden rounded-3xl border border-border bg-surface">
            <table className="w-full text-sm">
              <caption className="bg-pitch px-4 py-3 text-left font-display text-2xl font-bold text-white">{g.name}</caption>
              <thead>
                <tr className="text-xs text-muted">
                  <th scope="col" className="py-2.5 pl-4 text-left font-semibold">Time</th>
                  {[
                    ["J", "Jogos"],
                    ["V", "Vitórias"],
                    ["E", "Empates"],
                    ["D", "Derrotas"],
                    ["SG", "Saldo de gols"],
                  ].map(([abbr, title]) => (
                    <th key={abbr} scope="col" className="w-9 py-2.5 text-center font-semibold">
                      <abbr title={title} className="no-underline">
                        {abbr}
                      </abbr>
                    </th>
                  ))}
                  <th scope="col" className="w-12 py-2.5 pr-4 text-right font-semibold">
                    <abbr title="Pontos" className="no-underline">
                      Pts
                    </abbr>
                  </th>
                </tr>
              </thead>
              <tbody className="tabular">
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-4 text-center text-muted">
                      Sem times neste grupo
                    </td>
                  </tr>
                )}
                {rows.map((r, i) => (
                  <tr key={r.team.id} className="border-t border-border">
                    <td className="max-w-0 py-3 pl-4">
                      <span className="flex items-center gap-2.5">
                        <span className={`w-4 font-display text-lg font-bold ${i < 2 ? "text-primary" : "text-muted"}`}>{i + 1}</span>
                        <TeamBadge team={r.team} size={26} />
                        <span className="truncate font-semibold">{r.team.name}</span>
                      </span>
                    </td>
                    <td className="text-center">{r.played}</td>
                    <td className="text-center">{r.wins}</td>
                    <td className="text-center">{r.draws}</td>
                    <td className="text-center">{r.losses}</td>
                    <td className="text-center">{r.goalDiff > 0 ? `+${r.goalDiff}` : r.goalDiff}</td>
                    <td className="py-3 pr-4 text-right font-display text-xl font-black">{r.points}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        );
      })}
    </div>
  );
}
