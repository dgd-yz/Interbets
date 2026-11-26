"use client";

import { Check, Lock, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import useSWR from "swr";
import { useRun } from "@/components/admin-kit";
import { useAuth } from "@/components/auth-provider";
import { PointsBadge } from "@/components/prediction-box";
import { Button, ErrorText, Select, Skeleton, TeamBadge } from "@/components/ui";
import { api } from "@/lib/api";
import { dayLabel, timeLabel } from "@/lib/format";
import type { ExtraResponse, Player, Tournament, TournamentTeam } from "@/lib/types";
import { useNow } from "@/lib/use-now";

type Pick = { championTeamId: number | null; runnerUpTeamId: number | null; bestPlayerId: number | null; bestGoalkeeperId: number | null; topScorerId: number | null };

function Verdict({ actual, guess }: { actual: number | null; guess: number | null }) {
  if (actual == null) return null;
  return actual === guess ? (
    <span className="flex items-center gap-1 text-xs font-bold text-primary"><Check className="size-4" /> Acertou</span>
  ) : (
    <span className="flex items-center gap-1 text-xs font-bold text-muted"><X className="size-4" /> Errou</span>
  );
}

function TeamPicker({ label, teams, value, exclude, disabled, onChange, actual }: {
  label: string; teams: TournamentTeam[]; value: number | null; exclude?: number | null; disabled: boolean; onChange: (id: number) => void; actual: number | null;
}) {
  return (
    <fieldset className="flex flex-col gap-2.5">
      <legend className="mb-2.5 flex w-full items-center justify-between font-display text-2xl font-bold">
        {label}
        <Verdict actual={actual} guess={value} />
      </legend>
      <div className="grid grid-cols-3 gap-2">
        {teams.map(({ team }) => {
          const on = value === team.id;
          const off = exclude === team.id;
          return (
            <button
              key={team.id}
              type="button"
              aria-pressed={on}
              disabled={disabled || off}
              onClick={() => onChange(team.id)}
              className={`flex flex-col items-center gap-1.5 rounded-2xl border-2 p-2.5 text-xs font-bold transition active:scale-95 disabled:cursor-not-allowed ${
                on ? "border-whistle bg-whistle text-whistle-foreground" : "border-border bg-surface"
              } ${off ? "opacity-30" : ""} ${actual === team.id ? "ring-2 ring-primary ring-offset-2 ring-offset-background" : ""}`}
            >
              <TeamBadge team={team} size={36} />
              <span className="line-clamp-1">{team.name}</span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Palpites do torneio: campeão, vice, melhor jogador, melhor goleiro e artilheiro. */
export function ExtraPredictions({ tournamentId, teams, awards }: { tournamentId: number; teams: TournamentTeam[]; awards: Tournament["awards"] }) {
  const { user } = useAuth();
  const { data, mutate } = useSWR<ExtraResponse>(user ? `/api/me/tournaments/${tournamentId}/prediction` : null, api);
  const { data: players } = useSWR<Player[]>(`/api/tournaments/${tournamentId}/players`, api);

  if (user === null) {
    return (
      <Link href="/entrar" className="flex h-12 items-center justify-center rounded-2xl bg-whistle font-bold text-whistle-foreground">
        Entre para escolher o campeão
      </Link>
    );
  }
  if (!data || !players) return <Skeleton className="h-80" />;
  return <ExtraForm key={JSON.stringify(data.prediction)} data={data} players={players} teams={teams} awards={awards} tournamentId={tournamentId} onSaved={() => mutate()} />;
}

function ExtraForm({ data, players, teams, awards, tournamentId, onSaved }: {
  data: ExtraResponse; players: Player[]; teams: TournamentTeam[]; awards: Tournament["awards"]; tournamentId: number; onSaved: () => void;
}) {
  const now = useNow();
  const p = data.prediction;
  const [pick, setPick] = useState<Pick>({
    championTeamId: p?.championTeamId ?? null, runnerUpTeamId: p?.runnerUpTeamId ?? null,
    bestPlayerId: p?.bestPlayerId ?? null, bestGoalkeeperId: p?.bestGoalkeeperId ?? null, topScorerId: p?.topScorerId ?? null,
  });
  const [saved, setSaved] = useState(false);
  const { error, run } = useRun();
  const locked = !data.open;
  const set = (k: keyof Pick, v: number | null) => {
    setPick((x) => ({ ...x, [k]: v, ...(k === "championTeamId" && x.runnerUpTeamId === v ? { runnerUpTeamId: null } : {}) }));
    setSaved(false);
  };
  const teamName = (id: number) => teams.find((t) => t.team.id === id)?.team.name ?? "";

  const playerSelect = (label: string, k: "bestPlayerId" | "bestGoalkeeperId" | "topScorerId", list: Player[], actual: number | null) => (
    <div className="flex flex-col gap-1">
      <Select label={label} value={pick[k] ?? ""} disabled={locked} onChange={(e) => set(k, e.target.value ? Number(e.target.value) : null)}>
        <option value="">Escolher</option>
        {list.map((pl) => (
          <option key={pl.id} value={pl.id}>
            {pl.name} ({teamName(pl.teamId)})
          </option>
        ))}
      </Select>
      <Verdict actual={actual} guess={pick[k]} />
    </div>
  );

  return (
    <div className="flex flex-col gap-7">
      <div className={`flex items-center justify-between gap-3 rounded-2xl px-4 py-3 text-sm font-semibold ${locked ? "bg-surface-2 text-muted" : "bg-accent text-foreground"}`}>
        <span className="flex items-center gap-2">
          {locked && <Lock className="size-4" aria-hidden />}
          {locked ? "Palpites do torneio encerrados" : data.closesAt ? `Aberto até ${dayLabel(data.closesAt, now).toLowerCase()}, ${timeLabel(data.closesAt)}` : "Aberto"}
        </span>
        {p && <PointsBadge points={p.points} />}
      </div>

      <TeamPicker label="Campeão" teams={teams} value={pick.championTeamId} disabled={locked} onChange={(id) => set("championTeamId", id)} actual={awards.championTeamId} />
      <TeamPicker label="Vice" teams={teams} value={pick.runnerUpTeamId} exclude={pick.championTeamId} disabled={locked} onChange={(id) => set("runnerUpTeamId", id)} actual={awards.runnerUpTeamId} />

      <div className="flex flex-col gap-4">
        <h3 className="font-display text-2xl font-bold">Destaques</h3>
        {playerSelect("Melhor jogador", "bestPlayerId", players, awards.bestPlayerId)}
        {playerSelect("Melhor goleiro", "bestGoalkeeperId", players.filter((x) => x.position === "GOALKEEPER"), awards.bestGoalkeeperId)}
        {playerSelect("Artilheiro", "topScorerId", players, awards.topScorerId)}
      </div>

      {!locked && (
        <div className="sticky bottom-24 flex flex-col gap-2">
          <ErrorText>{error}</ErrorText>
          <Button
            variant={saved ? "primary" : "whistle"}
            className={saved ? "animate-pop" : ""}
            onClick={async () => {
              if (await run(() => api(`/api/me/tournaments/${tournamentId}/prediction`, { method: "PUT", body: JSON.stringify(pick) }))) {
                setSaved(true);
                onSaved();
              }
            }}
          >
            <Check className="size-5" /> {saved ? "Palpites salvos" : "Salvar palpites do torneio"}
          </Button>
        </div>
      )}
    </div>
  );
}
