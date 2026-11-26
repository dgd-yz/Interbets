"use client";

import { CircleCheck } from "lucide-react";
import useSWR from "swr";
import { AdminGate, AdminHeader } from "@/components/admin-kit";
import { ResultEntry } from "@/components/result-entry";
import { Empty, Panel, Skeleton } from "@/components/ui";
import { api } from "@/lib/api";
import type { GameView } from "@/lib/types";

function Pending() {
  const { data, mutate } = useSWR<GameView[]>("/api/admin/results/pending", api);
  if (!data) return <Skeleton className="h-80" />;
  if (data.length === 0) return <Empty icon={<CircleCheck className="size-10 text-primary" />}>Nenhum jogo esperando resultado.</Empty>;
  return (
    <Panel className="divide-y divide-border overflow-hidden">
      {data.map(({ game, tournament }) => (
        <ResultEntry key={`${game.id}-${game.status}-${game.homeScore}-${game.awayScore}`} game={game} context={tournament.name} onDone={() => mutate()} />
      ))}
    </Panel>
  );
}

export default function Resultados() {
  return (
    <AdminGate>
      <div className="flex flex-col gap-5">
        <AdminHeader title="Resultados" />
        <p className="text-sm text-muted">Jogos que já começaram e ainda não foram encerrados. Ao encerrar, os pontos dos palpites são calculados na hora.</p>
        <Pending />
      </div>
    </AdminGate>
  );
}
