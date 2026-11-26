"use client";

import Link from "next/link";
import useSWR from "swr";
import { Skeleton } from "@/components/ui";
import { api } from "@/lib/api";
import type { MySummary } from "@/lib/types";

/** Faixa com a situação do aluno no ranking geral. */
export function Standing({ href = "/ranking" }: { href?: string }) {
  const { data } = useSWR<MySummary>("/api/ranking/me", api);
  if (!data) return <Skeleton className="h-[88px]" />;
  const cells = [
    { value: data.position ? `${data.position}º` : "–", label: `de ${data.totalPlayers} no ranking` },
    { value: data.points, label: "pontos" },
    { value: data.exactHits, label: data.exactHits === 1 ? "placar cravado" : "placares cravados" },
  ];
  return (
    <Link href={href} className="grid grid-cols-3 divide-x divide-border rounded-2xl border border-border bg-surface py-3.5 transition hover:bg-surface-2">
      {cells.map((c) => (
        <div key={c.label} className="flex flex-col items-center gap-1 px-2 text-center">
          <span className="tabular font-display text-4xl font-black leading-none">{c.value}</span>
          <span className="text-xs leading-tight text-muted">{c.label}</span>
        </div>
      ))}
    </Link>
  );
}
