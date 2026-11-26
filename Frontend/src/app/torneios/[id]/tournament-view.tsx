"use client";

import { ArrowLeft, CalendarDays } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import useSWR from "swr";
import { useAuth } from "@/components/auth-provider";
import { Bracket } from "@/components/bracket";
import { ExtraPredictions } from "@/components/extra-predictions";
import { MatchCard } from "@/components/match";
import { PredictionBox } from "@/components/prediction-box";
import { Standings } from "@/components/standings-table";
import { Empty, Skeleton, Tabs, TeamBadge } from "@/components/ui";
import { api } from "@/lib/api";
import { dateLabel } from "@/lib/format";
import type { PredictionItem, TournamentDetail } from "@/lib/types";
import { useNow } from "@/lib/use-now";

type Tab = "jogos" | "tabela" | "chave" | "campeao";

function Games({ d, byGame, onChanged }: { d: TournamentDetail; byGame: Map<number, PredictionItem["prediction"]>; onChanged: () => void }) {
  const now = useNow();
  const [onlyOpen, setOnlyOpen] = useState(false);
  const open = (g: TournamentDetail["games"][number]) => g.status === "SCHEDULED" && new Date(g.kickoffAt).getTime() > now;
  const openCount = d.games.filter(open).length;

  if (d.games.length === 0) return <Empty icon={<CalendarDays className="size-10" />}>Os jogos deste torneio ainda não foram marcados.</Empty>;

  return (
    <div className="flex flex-col gap-6">
      {openCount > 0 && (
        <div className="flex gap-2" role="group" aria-label="Filtrar jogos">
          {[
            { v: false, label: "Todos" },
            { v: true, label: `Abertos para palpite (${openCount})` },
          ].map((f) => (
            <button
              key={f.label}
              type="button"
              aria-pressed={onlyOpen === f.v}
              onClick={() => setOnlyOpen(f.v)}
              className={`h-9 rounded-full px-4 text-sm font-bold transition ${onlyOpen === f.v ? "bg-foreground text-background" : "bg-surface-2 text-muted"}`}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}
      {d.stages.map((stage) => {
        const games = d.games.filter((g) => g.stageId === stage.id && (!onlyOpen || open(g)));
        if (games.length === 0) return null;
        return (
          <section key={stage.id} className="flex flex-col gap-3">
            <h2 className="font-display text-2xl font-bold">{stage.name}</h2>
            {games.map((g) => {
              const p = byGame.get(g.id);
              const group = d.groups.find((x) => x.id === g.groupId);
              return (
                <MatchCard key={g.id} game={g} href={`/jogos/${g.id}`} meta={group ? <span>{group.name}</span> : undefined}>
                  <PredictionBox key={g.id} game={g} mine={p} onChanged={onChanged} />
                </MatchCard>
              );
            })}
          </section>
        );
      })}
    </div>
  );
}

export function TournamentView() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>("jogos");
  const { data, error } = useSWR<TournamentDetail>(`/api/tournaments/${id}`, api);
  const { data: mine, mutate } = useSWR<PredictionItem[]>(user ? `/api/me/predictions?tournamentId=${id}` : null, api);

  if (error) return <Empty>Torneio não encontrado.</Empty>;
  if (!data) return <Skeleton className="h-64" />;

  const t = data.tournament;
  const byGame = new Map((mine ?? []).map((i) => [i.prediction.gameId, i.prediction]));
  const tabs: { id: Tab; label: string }[] = [{ id: "jogos", label: "Jogos" }];
  if (data.groups.length > 0) tabs.push({ id: "tabela", label: "Tabela" });
  if (data.stages.some((s) => s.type === "KNOCKOUT")) tabs.push({ id: "chave", label: "Chaveamento" });
  tabs.push({ id: "campeao", label: "Campeão" });

  return (
    <div className="flex flex-col gap-5">
      <Link href="/torneios" className="flex w-fit items-center gap-1 text-sm font-semibold text-muted hover:text-foreground">
        <ArrowLeft className="size-4" /> Torneios
      </Link>
      <header className="flex items-center gap-4">
        <TeamBadge team={{ name: t.name, logoUrl: t.logoUrl, color: null }} size={64} />
        <div className="min-w-0">
          <h1 className="font-display text-4xl font-black leading-none">{t.name}</h1>
          <p className="mt-1.5 text-sm text-muted">
            {t.sport}
            {t.startDate && t.endDate && (
              <span>
                {" "}
                de {dateLabel(t.startDate + "T12:00:00Z")} a {dateLabel(t.endDate + "T12:00:00Z")}
              </span>
            )}
            {t.status === "FINISHED" && <span className="ml-2 rounded-full bg-surface-2 px-2 py-0.5 text-xs font-bold">Encerrado</span>}
          </p>
        </div>
      </header>

      <Tabs tabs={tabs} value={tab} onChange={setTab} />

      {tab === "jogos" && <Games d={data} byGame={byGame} onChanged={() => mutate()} />}
      {tab === "tabela" && <Standings d={data} />}
      {tab === "chave" && <Bracket d={data} />}
      {tab === "campeao" && <ExtraPredictions tournamentId={t.id} teams={data.teams} awards={t.awards} />}
    </div>
  );
}
