"use client";

import { Trophy } from "lucide-react";
import Link from "next/link";
import useSWR from "swr";
import { Empty, PageTitle, Skeleton, TeamBadge } from "@/components/ui";
import { api } from "@/lib/api";
import { dateLabel } from "@/lib/format";
import type { Tournament } from "@/lib/types";

function TournamentTile({ t }: { t: Tournament }) {
  const live = t.status === "ACTIVE";
  return (
    <Link
      href={`/torneios/${t.id}`}
      className={`group flex items-center gap-4 rounded-3xl p-4 transition active:scale-[0.99] ${live ? "bg-pitch text-white hover:brightness-110" : "border border-border bg-surface hover:bg-surface-2"}`}
    >
      <TeamBadge team={{ name: t.name, logoUrl: t.logoUrl, color: null }} size={56} />
      <div className="min-w-0 flex-1">
        <p className="font-display text-2xl font-extrabold leading-tight">{t.name}</p>
        <p className={`mt-0.5 text-sm ${live ? "text-white/70" : "text-muted"}`}>
          {t.sport}
          {t.startDate && <span>, desde {dateLabel(t.startDate + "T12:00:00Z")}</span>}
        </p>
      </div>
      {live && <span className="rounded-full bg-whistle px-2.5 py-1 text-xs font-bold text-whistle-foreground">Em jogo</span>}
    </Link>
  );
}

export default function Torneios() {
  const { data } = useSWR<Tournament[]>("/api/tournaments", api);
  const active = data?.filter((t) => t.status === "ACTIVE") ?? [];
  const finished = data?.filter((t) => t.status === "FINISHED") ?? [];

  return (
    <div className="flex flex-col gap-6">
      <PageTitle>Torneios</PageTitle>
      {!data && <Skeleton className="h-48" />}
      {data?.length === 0 && <Empty icon={<Trophy className="size-10" />}>Nenhum torneio publicado ainda.</Empty>}
      {active.length > 0 && <div className="flex flex-col gap-3">{active.map((t) => <TournamentTile key={t.id} t={t} />)}</div>}
      {finished.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-sm font-bold text-muted">Encerrados</h2>
          {finished.map((t) => (
            <TournamentTile key={t.id} t={t} />
          ))}
        </section>
      )}
    </div>
  );
}
