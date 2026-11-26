"use client";

import { ChevronRight, Flag, Plus, Shirt, Trophy, UserCog } from "lucide-react";
import Link from "next/link";
import useSWR from "swr";
import { AdminGate } from "@/components/admin-kit";
import { ResultEntry } from "@/components/result-entry";
import { PageTitle, Panel, SectionTitle, Skeleton } from "@/components/ui";
import { api } from "@/lib/api";
import type { AdminOverview } from "@/lib/types";

const links = [
  { href: "/admin/torneios", label: "Torneios", icon: Trophy },
  { href: "/admin/times", label: "Times e jogadores", icon: Shirt },
  { href: "/admin/moderacao", label: "Denúncias", icon: Flag },
  { href: "/admin/usuarios", label: "Usuários", icon: UserCog },
];

function Dashboard() {
  const { data, mutate } = useSWR<AdminOverview>("/api/admin/overview", api);
  if (!data) return <Skeleton className="h-96" />;

  const stats = [
    { value: data.activeTournaments, label: data.activeTournaments === 1 ? "torneio em jogo" : "torneios em jogo", href: "/admin/torneios" },
    { value: data.gamesToday, label: data.gamesToday === 1 ? "jogo hoje" : "jogos hoje", href: "/admin/resultados" },
    { value: data.students, label: "alunos", href: "/admin/usuarios" },
    { value: data.pendingReports, label: data.pendingReports === 1 ? "denúncia" : "denúncias", href: "/admin/moderacao", alert: data.pendingReports > 0 },
  ];

  return (
    <div className="flex flex-col gap-7">
      <PageTitle
        aside={
          <Link href="/admin/torneios/novo" className="flex h-11 items-center gap-1.5 rounded-xl bg-whistle px-4 text-sm font-bold text-whistle-foreground">
            <Plus className="size-4" /> Novo torneio
          </Link>
        }
      >
        Painel
      </PageTitle>

      <div className="grid grid-cols-2 gap-2">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className={`flex flex-col gap-1 rounded-2xl p-4 transition hover:brightness-105 ${s.alert ? "bg-whistle text-whistle-foreground" : "border border-border bg-surface"}`}>
            <span className="tabular font-display text-5xl font-black leading-none">{s.value}</span>
            <span className={`text-sm font-semibold ${s.alert ? "" : "text-muted"}`}>{s.label}</span>
          </Link>
        ))}
      </div>

      <section className="flex flex-col gap-3">
        <SectionTitle aside={data.pendingResults.length > 0 && <Link href="/admin/resultados" className="text-sm font-bold text-primary">Ver todos</Link>}>
          Resultados para lançar
        </SectionTitle>
        {data.pendingResults.length === 0 ? (
          <p className="rounded-2xl bg-accent px-4 py-4 text-sm font-semibold">Tudo em dia. Nenhum jogo esperando resultado.</p>
        ) : (
          <Panel className="divide-y divide-border overflow-hidden">
            {data.pendingResults.slice(0, 4).map(({ game, tournament }) => (
              <ResultEntry key={`${game.id}-${game.status}-${game.homeScore}-${game.awayScore}`} game={game} context={tournament.name} onDone={() => mutate()} />
            ))}
          </Panel>
        )}
      </section>

      <nav aria-label="Áreas do admin">
        <Panel className="divide-y divide-border overflow-hidden">
          {links.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className="flex items-center gap-3 px-4 py-4 transition hover:bg-surface-2">
              <Icon className="size-5 text-primary" />
              <span className="flex-1 font-semibold">{label}</span>
              <ChevronRight className="size-5 text-muted" />
            </Link>
          ))}
        </Panel>
      </nav>
    </div>
  );
}

export default function AdminHome() {
  return (
    <AdminGate>
      <Dashboard />
    </AdminGate>
  );
}
