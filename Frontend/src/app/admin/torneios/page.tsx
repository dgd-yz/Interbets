"use client";

import { ChevronRight, Plus, Trophy } from "lucide-react";
import Link from "next/link";
import useSWR from "swr";
import { AdminGate, AdminHeader } from "@/components/admin-kit";
import { Empty, Panel, Skeleton, TeamBadge } from "@/components/ui";
import { api } from "@/lib/api";
import type { Tournament, TournamentStatus } from "@/lib/types";

const pill: Record<TournamentStatus, { label: string; className: string }> = {
  DRAFT: { label: "Rascunho", className: "bg-surface-2 text-muted" },
  ACTIVE: { label: "Em jogo", className: "bg-whistle text-whistle-foreground" },
  FINISHED: { label: "Encerrado", className: "bg-accent text-primary" },
};

export default function AdminTournaments() {
  const { data } = useSWR<Tournament[]>("/api/admin/tournaments", api);

  return (
    <AdminGate>
      <div className="flex flex-col gap-5">
        <AdminHeader
          title="Torneios"
          aside={
            <Link href="/admin/torneios/novo" className="flex h-10 items-center gap-1.5 rounded-xl bg-whistle px-3.5 text-sm font-bold text-whistle-foreground">
              <Plus className="size-4" /> Novo torneio
            </Link>
          }
        />
        {!data && <Skeleton className="h-60" />}
        {data?.length === 0 && (
          <Empty
            icon={<Trophy className="size-10" />}
            action={
              <Link href="/admin/torneios/novo" className="rounded-xl bg-whistle px-5 py-3 font-bold text-whistle-foreground">
                Criar torneio
              </Link>
            }
          >
            Nenhum torneio ainda. O assistente monta grupos, fases e jogos para você.
          </Empty>
        )}
        {data && data.length > 0 && (
          <Panel className="divide-y divide-border overflow-hidden">
            {data.map((t) => (
              <Link key={t.id} href={`/admin/torneios/${t.id}`} className="flex items-center gap-3 px-4 py-3.5 transition hover:bg-surface-2">
                <TeamBadge team={{ name: t.name, logoUrl: t.logoUrl, color: null }} size={44} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{t.name}</p>
                  <p className="text-xs text-muted">{t.sport}</p>
                </div>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${pill[t.status].className}`}>{pill[t.status].label}</span>
                <ChevronRight className="size-5 text-muted" />
              </Link>
            ))}
          </Panel>
        )}
      </div>
    </AdminGate>
  );
}
