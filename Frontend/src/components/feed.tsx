"use client";

import useSWR from "swr";
import { useAuth } from "@/components/auth-provider";
import { api } from "@/lib/api";
import type { GameView, PredictionItem } from "@/lib/types";

/** Próximos jogos + palpites do aluno (cache compartilhado entre a tela inicial e o menu). */
export function useFeed() {
  const { user } = useAuth();
  const { data: upcoming } = useSWR<GameView[]>("/api/games/upcoming?limit=30", api);
  const { data: mine, mutate: reloadMine } = useSWR<PredictionItem[]>(user ? "/api/me/predictions" : null, api);
  return { user, upcoming, mine, reloadMine };
}

/** Jogos que começam nas próximas `hours` horas e ainda não têm palpite. */
export function pendingGames(upcoming: GameView[], mine: PredictionItem[], now: number, hours = 24): GameView[] {
  const done = new Set(mine.map((i) => i.prediction.gameId));
  const limit = now + hours * 3_600_000;
  return upcoming.filter((v) => {
    const t = new Date(v.game.kickoffAt).getTime();
    return v.game.status === "SCHEDULED" && !done.has(v.game.id) && t > now && t < limit;
  });
}
