"use client";

import { CalendarDays, Timer } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/components/auth-provider";
import { pendingGames, useFeed } from "@/components/feed";
import { MatchCard, MatchRow } from "@/components/match";
import { PointsBadge, PredictionBox } from "@/components/prediction-box";
import { Standing } from "@/components/standing";
import { Empty, Panel, SectionTitle, Skeleton } from "@/components/ui";
import { countdown, dayGroupKey, dayLabel } from "@/lib/format";
import type { GameView, PredictionItem } from "@/lib/types";
import { useNow } from "@/lib/use-now";

function Feed({ upcoming, mine, logged, onChanged }: { upcoming: GameView[]; mine: PredictionItem[]; logged: boolean; onChanged: () => void }) {
  const now = useNow();
  const byGame = new Map(mine.map((i) => [i.prediction.gameId, i.prediction]));

  const featured =
    upcoming.find((v) => v.game.status === "LIVE") ??
    upcoming.find((v) => v.game.status === "SCHEDULED" && new Date(v.game.kickoffAt).getTime() > now) ??
    upcoming[0];
  const pending = logged ? pendingGames(upcoming, mine, now, 48).filter((v) => v.game.id !== featured?.game.id) : [];
  const rest = upcoming.filter((v) => v.game.id !== featured?.game.id && !pending.some((p) => p.game.id === v.game.id));

  const days = new Map<string, GameView[]>();
  for (const v of rest) {
    const k = dayGroupKey(v.game.kickoffAt);
    days.set(k, [...(days.get(k) ?? []), v]);
  }

  if (!featured) {
    return (
      <Empty icon={<CalendarDays className="size-10" />}>
        Nenhum jogo marcado. Quando o admin cadastrar os jogos, eles aparecem aqui.
      </Empty>
    );
  }

  const featuredMine = byGame.get(featured.game.id);
  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-3" aria-labelledby="proximo">
        <SectionTitle aside={featured.game.status === "SCHEDULED" && <span className="flex items-center gap-1 text-sm font-semibold text-muted"><Timer className="size-4" aria-hidden />{countdown(featured.game.kickoffAt, now)}</span>}>
          <span id="proximo">{featured.game.status === "LIVE" ? "Rolando agora" : "Próximo jogo"}</span>
        </SectionTitle>
        <MatchCard game={featured.game} href={`/jogos/${featured.game.id}`} size="lg" meta={<span>{featured.tournament.name}</span>}>
          <PredictionBox key={featured.game.id} game={featured.game} mine={featuredMine} onChanged={onChanged} />
        </MatchCard>
      </section>

      {pending.length > 0 && (
        <section className="flex flex-col gap-3">
          <SectionTitle aside={<span className="rounded-full bg-whistle px-2.5 py-0.5 font-display text-base font-black text-whistle-foreground">{pending.length}</span>}>
            Falta palpitar
          </SectionTitle>
          <Panel className="divide-y divide-border overflow-hidden">
            {pending.map(({ game }) => (
              <MatchRow key={game.id} game={game} href={`/jogos/${game.id}`} sub={dayLabel(game.kickoffAt, now)} />
            ))}
          </Panel>
        </section>
      )}

      {rest.length > 0 && (
        <section className="flex flex-col gap-4">
          <SectionTitle>Agenda</SectionTitle>
          {[...days.entries()].map(([key, list]) => (
            <div key={key} className="flex flex-col gap-2">
              <h3 className="text-sm font-bold text-muted">{dayLabel(list[0].game.kickoffAt, now)}</h3>
              <Panel className="divide-y divide-border overflow-hidden">
                {list.map(({ game, tournament }) => {
                  const p = byGame.get(game.id);
                  return (
                    <MatchRow
                      key={game.id}
                      game={game}
                      href={`/jogos/${game.id}`}
                      sub={tournament.name}
                      trailing={p ? <span className="text-xs font-bold text-primary">Palpitado</span> : null}
                    />
                  );
                })}
              </Panel>
            </div>
          ))}
        </section>
      )}

      {logged && mine.some((i) => i.prediction.points != null) && (
        <section className="flex flex-col gap-3">
          <SectionTitle aside={<Link href="/palpites" className="text-sm font-bold text-primary">Ver todos</Link>}>Seus últimos pontos</SectionTitle>
          <Panel className="divide-y divide-border overflow-hidden">
            {mine
              .filter((i) => i.prediction.points != null)
              .slice(0, 3)
              .map((i) => (
                <MatchRow key={i.game.id} game={i.game} href={`/jogos/${i.game.id}`} sub={dayLabel(i.game.kickoffAt, now)} trailing={<PointsBadge points={i.prediction.points} />} />
              ))}
          </Panel>
        </section>
      )}
    </div>
  );
}

function Welcome() {
  return (
    <section className="relative isolate overflow-hidden rounded-3xl bg-pitch px-6 py-8 text-white">
      <svg aria-hidden className="absolute inset-0 -z-10 h-full w-full text-white/[0.08]" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice">
        <rect x="8" y="8" width="304" height="184" rx="6" fill="none" stroke="currentColor" strokeWidth="2" />
        <line x1="160" y1="8" x2="160" y2="192" stroke="currentColor" strokeWidth="2" />
        <circle cx="160" cy="100" r="34" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M8 60 h44 a40 40 0 0 1 0 80 h-44 M312 60 h-44 a40 40 0 0 0 0 80 h44" fill="none" stroke="currentColor" strokeWidth="2" />
      </svg>
      <h1 className="font-display text-5xl font-black leading-[0.95]">Quem leva o interclasse?</h1>
      <p className="mt-3 max-w-xs text-white/80">Palpite nos jogos da escola, acerte placares e suba no ranking. Sem dinheiro, só pontos.</p>
      <div className="mt-6 flex gap-2">
        <Link href="/cadastro" className="flex h-12 items-center rounded-xl bg-whistle px-5 font-bold text-whistle-foreground">
          Criar conta
        </Link>
        <Link href="/entrar" className="flex h-12 items-center rounded-xl px-5 font-bold text-white ring-1 ring-white/30">
          Entrar
        </Link>
      </div>
    </section>
  );
}

export default function Home() {
  const { user } = useAuth();
  const { upcoming, mine, reloadMine } = useFeed();

  if (user === undefined) return <Skeleton className="h-64" />;
  const firstName = user?.name.split(" ")[0];

  return (
    <div className="flex flex-col gap-6">
      {user ? (
        <div className="flex flex-col gap-4">
          <h1 className="font-display text-4xl font-black leading-none">Oi, {firstName}</h1>
          {user.role === "USER" && <Standing />}
        </div>
      ) : (
        <Welcome />
      )}
      {!upcoming || (user && !mine) ? (
        <Skeleton className="h-72" />
      ) : (
        <Feed upcoming={upcoming} mine={mine ?? []} logged={!!user} onChanged={() => reloadMine()} />
      )}
    </div>
  );
}
