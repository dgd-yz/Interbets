import Link from "next/link";
import { Empty, TeamBadge } from "@/components/ui";
import { timeLabel } from "@/lib/format";
import type { Game, TournamentDetail } from "@/lib/types";

function Side({ game, side }: { game: Game; side: "home" | "away" }) {
  const team = game[side];
  const own = side === "home" ? game.homeScore : game.awayScore;
  const other = side === "home" ? game.awayScore : game.homeScore;
  const finished = game.status === "FINISHED" && own != null && other != null;
  const won = finished && own > other;
  const lost = finished && own < other;
  return (
    <div className={`flex items-center gap-2.5 px-3 py-2.5 ${lost ? "opacity-50" : ""}`}>
      <TeamBadge team={team} size={26} />
      <span className={`min-w-0 flex-1 truncate ${won ? "font-bold" : "font-medium"}`}>{team.name}</span>
      <span className="tabular w-6 text-right font-display text-xl font-black">{finished ? own : ""}</span>
    </div>
  );
}

/** Mata-mata: uma coluna por fase, em rolagem horizontal. */
export function Bracket({ d }: { d: TournamentDetail }) {
  const stages = d.stages.filter((s) => s.type === "KNOCKOUT");
  if (stages.length === 0) return <Empty>Este torneio não tem mata-mata.</Empty>;

  return (
    <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-3 [scrollbar-width:none]">
      {stages.map((stage) => {
        const games = d.games.filter((g) => g.stageId === stage.id);
        return (
          <section key={stage.id} aria-label={stage.name} className="flex w-64 shrink-0 snap-start flex-col">
            <h2 className="mb-3 font-display text-2xl font-bold">{stage.name}</h2>
            <div className="flex flex-1 flex-col justify-around gap-4">
              {games.length === 0 && <p className="rounded-2xl border border-dashed border-border p-5 text-center text-sm text-muted">Confrontos a definir</p>}
              {games.map((g) => (
                <Link key={g.id} href={`/jogos/${g.id}`} className="overflow-hidden rounded-2xl border border-border bg-surface text-sm transition hover:border-primary/50">
                  <Side game={g} side="home" />
                  <div className="border-t border-border" />
                  <Side game={g} side="away" />
                  {g.status !== "FINISHED" && <p className="bg-surface-2 px-3 py-1.5 text-xs font-semibold text-muted">{g.status === "LIVE" ? "Ao vivo" : timeLabel(g.kickoffAt)}</p>}
                </Link>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
