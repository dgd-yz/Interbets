"use client";

import { ArrowLeft, MessageCircle } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import useSWR from "swr";
import { useAuth } from "@/components/auth-provider";
import { Comments } from "@/components/comments";
import { Scoreboard } from "@/components/match";
import { PredictionBox } from "@/components/prediction-box";
import { Empty, SectionTitle, Skeleton } from "@/components/ui";
import { api } from "@/lib/api";
import type { GameView, PredictionItem } from "@/lib/types";

export function GamePage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { data: view, error } = useSWR<GameView>(`/api/games/${id}`, api);
  const tid = view?.tournament.id;
  const { data: mine, mutate } = useSWR<PredictionItem[]>(user && tid ? `/api/me/predictions?tournamentId=${tid}` : null, api);

  if (error) return <Empty>Jogo não encontrado.</Empty>;
  if (!view) return <Skeleton className="h-80" />;

  const g = view.game;
  const prediction = mine?.find((i) => i.prediction.gameId === g.id)?.prediction;

  return (
    <div className="flex flex-col gap-6">
      <Link href={`/torneios/${view.tournament.id}`} className="flex w-fit items-center gap-1 text-sm font-semibold text-muted hover:text-foreground">
        <ArrowLeft className="size-4" /> {view.tournament.name}
      </Link>

      <div className="-mx-4 sm:mx-0">
        <Scoreboard game={g} size="lg" className="sm:rounded-3xl" />
      </div>

      <section className="flex flex-col gap-3" aria-label="Seu palpite">
        <SectionTitle>Seu palpite</SectionTitle>
        <PredictionBox key={g.id} game={g} mine={prediction} onChanged={() => mutate()} />
      </section>

      <section className="flex flex-col gap-4">
        <SectionTitle aside={<MessageCircle className="size-5 text-muted" aria-hidden />}>Resenha</SectionTitle>
        <Comments gameId={g.id} />
      </section>
    </div>
  );
}
