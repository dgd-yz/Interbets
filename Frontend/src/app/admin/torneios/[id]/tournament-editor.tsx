"use client";

import { Check, Eye } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import useSWR from "swr";
import { AdminGate, AdminHeader, useRun } from "@/components/admin-kit";
import { Button, ErrorText, Skeleton, Tabs, TeamBadge } from "@/components/ui";
import { api } from "@/lib/api";
import type { TournamentDetail } from "@/lib/types";
import { GamesTab } from "./games-tab";
import { PointsTab } from "./points-tab";
import { SettingsTab } from "./settings-tab";
import { saveTournament } from "./shared";
import { TeamsTab } from "./teams-tab";

type Tab = "jogos" | "times" | "pontos" | "ajustes";

/** O que falta para o torneio ficar pronto, na ordem em que se faz. */
function Checklist({ d, onPublish, busy }: { d: TournamentDetail; onPublish: () => void; busy: boolean }) {
  const items = [
    { done: d.stages.length > 0, label: "Fases criadas" },
    { done: d.teams.length >= 2, label: "Times no torneio" },
    { done: d.games.length > 0, label: "Jogos marcados" },
    { done: d.tournament.status !== "DRAFT", label: "Publicado para os alunos" },
  ];
  if (items.every((i) => i.done)) return null;
  const ready = items.slice(0, 3).every((i) => i.done);
  return (
    <div className="flex flex-col gap-3 rounded-3xl bg-pitch p-5 text-white">
      <p className="font-display text-2xl font-bold">Falta pouco</p>
      <ol className="flex flex-col gap-2">
        {items.map((i, n) => (
          <li key={i.label} className={`flex items-center gap-2.5 text-sm ${i.done ? "text-white/60" : "font-semibold"}`}>
            <span className={`tabular grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold ${i.done ? "bg-whistle text-whistle-foreground" : "ring-1 ring-white/40"}`}>
              {i.done ? <Check className="size-3.5" strokeWidth={4} /> : n + 1}
            </span>
            {i.label}
          </li>
        ))}
      </ol>
      {d.tournament.status === "DRAFT" && (
        <Button variant="whistle" disabled={!ready || busy} onClick={onPublish}>
          {ready ? "Publicar torneio" : "Complete os passos para publicar"}
        </Button>
      )}
    </div>
  );
}

export function TournamentEditor() {
  const { id } = useParams<{ id: string }>();
  const { data, mutate } = useSWR<TournamentDetail>(`/api/admin/tournaments/${id}`, api);
  const [tab, setTab] = useState<Tab>("jogos");
  const { error, busy, run } = useRun();

  return (
    <AdminGate>
      {!data ? (
        <Skeleton className="h-96" />
      ) : (
        <div className="flex flex-col gap-5">
          <AdminHeader
            back="/admin/torneios"
            backLabel="Torneios"
            title={
              <span className="flex items-center gap-3">
                <TeamBadge team={{ name: data.tournament.name, logoUrl: data.tournament.logoUrl, color: null }} size={44} />
                <span className="line-clamp-2 text-3xl leading-none">{data.tournament.name}</span>
              </span>
            }
            aside={
              data.tournament.status !== "DRAFT" && (
                <Link href={`/torneios/${id}`} className="flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-border px-3 text-sm font-bold text-muted hover:text-foreground">
                  <Eye className="size-4" /> Ver
                </Link>
              )
            }
          />

          <Checklist d={data} busy={busy} onPublish={async () => (await run(() => saveTournament(data.tournament, { status: "ACTIVE" }))) && mutate()} />
          <ErrorText>{error}</ErrorText>

          <Tabs
            tabs={[
              { id: "jogos", label: "Jogos", badge: data.games.length },
              { id: "times", label: "Times", badge: data.teams.length },
              { id: "pontos", label: "Pontos" },
              { id: "ajustes", label: "Ajustes" },
            ]}
            value={tab}
            onChange={setTab}
          />

          {tab === "jogos" && <GamesTab d={data} reload={() => mutate()} />}
          {tab === "times" && <TeamsTab d={data} reload={() => mutate()} />}
          {tab === "pontos" && <PointsTab d={data} reload={() => mutate()} />}
          {tab === "ajustes" && <SettingsTab d={data} reload={() => mutate()} />}
        </div>
      )}
    </AdminGate>
  );
}
