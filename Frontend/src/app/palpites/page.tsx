"use client";

import { Target } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import useSWR from "swr";
import { useAuth } from "@/components/auth-provider";
import { MatchRow } from "@/components/match";
import { PointsBadge, PredictionSummary } from "@/components/prediction-box";
import { Standing } from "@/components/standing";
import { Empty, PageTitle, Panel, Skeleton, Tabs } from "@/components/ui";
import { api } from "@/lib/api";
import { dayLabel } from "@/lib/format";
import type { PredictionItem } from "@/lib/types";
import { useNow } from "@/lib/use-now";

/** Só é montado depois que os dados chegam, então pode ler o relógio. */
function PredictionList({ items }: { items: PredictionItem[] }) {
  const now = useNow();
  const isOpen = (i: PredictionItem) => i.game.status === "SCHEDULED" && new Date(i.game.kickoffAt).getTime() > now;
  const open = items.filter(isOpen).reverse();
  const closed = items.filter((i) => !isOpen(i));
  const [tab, setTab] = useState<"abertos" | "encerrados">(open.length ? "abertos" : "encerrados");

  if (items.length === 0) {
    return (
      <Empty
        icon={<Target className="size-10" />}
        action={
          <Link href="/" className="rounded-xl bg-whistle px-5 py-3 font-bold text-whistle-foreground">
            Ver próximos jogos
          </Link>
        }
      >
        Você ainda não palpitou em nenhum jogo.
      </Empty>
    );
  }

  const list = tab === "abertos" ? open : closed;
  return (
    <div className="flex flex-col gap-4">
      <Tabs
        tabs={[
          { id: "abertos", label: "Em aberto", badge: open.length },
          { id: "encerrados", label: "Encerrados" },
        ]}
        value={tab}
        onChange={setTab}
      />
      {list.length === 0 ? (
        <p className="py-6 text-center text-muted">{tab === "abertos" ? "Nenhum palpite esperando jogo." : "Nenhum jogo encerrado ainda."}</p>
      ) : (
        <Panel className="divide-y divide-border overflow-hidden">
          {list.map((i) => (
            <MatchRow
              key={i.game.id}
              game={i.game}
              href={`/jogos/${i.game.id}`}
              sub={
                <span>
                  {dayLabel(i.game.kickoffAt, now)} — <PredictionSummary game={i.game} mine={i.prediction} />
                </span>
              }
              trailing={<PointsBadge points={i.prediction.points} />}
            />
          ))}
        </Panel>
      )}
    </div>
  );
}

export default function Palpites() {
  const { user } = useAuth();
  const { data } = useSWR<PredictionItem[]>(user ? "/api/me/predictions" : null, api);

  if (user === undefined) return <Skeleton className="h-40" />;
  if (user === null) {
    return (
      <Empty action={<Link href="/entrar" className="rounded-xl bg-whistle px-5 py-3 font-bold text-whistle-foreground">Entrar</Link>}>
        Entre para ver seus palpites.
      </Empty>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <PageTitle>Palpites</PageTitle>
      {user.role === "USER" && <Standing />}
      {data ? <PredictionList items={data} /> : <Skeleton className="h-60" />}
    </div>
  );
}
