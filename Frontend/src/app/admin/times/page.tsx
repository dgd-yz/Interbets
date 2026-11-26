"use client";

import { Plus, Shirt } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import useSWR from "swr";
import { AdminGate, AdminHeader } from "@/components/admin-kit";
import { TeamForm } from "@/components/team-form";
import { Button, Empty, Sheet, Skeleton, TeamBadge } from "@/components/ui";
import { api } from "@/lib/api";
import { classLabel } from "@/lib/classes";
import type { Team } from "@/lib/types";

export default function AdminTeams() {
  const { data, mutate } = useSWR<Team[]>("/api/admin/teams", api);
  const [creating, setCreating] = useState(false);

  return (
    <AdminGate>
      <div className="flex flex-col gap-5">
        <AdminHeader
          title="Times"
          aside={
            <Button size="sm" variant="whistle" onClick={() => setCreating(true)}>
              <Plus className="size-4" /> Novo time
            </Button>
          }
        />
        <p className="text-sm text-muted">Os times valem para todos os torneios. Cadastre uma vez e escolha quais entram em cada torneio.</p>

        {!data && <Skeleton className="h-60" />}
        {data?.length === 0 && (
          <Empty icon={<Shirt className="size-10" />} action={<Button variant="whistle" onClick={() => setCreating(true)}>Criar o primeiro time</Button>}>
            Nenhum time cadastrado.
          </Empty>
        )}
        <div className="grid grid-cols-2 gap-3">
          {data?.map((t) => (
            <Link
              key={t.id}
              href={`/admin/times/${t.id}`}
              className="relative flex flex-col items-center gap-2 overflow-hidden rounded-2xl border border-border bg-surface px-3 pb-4 pt-5 text-center transition hover:bg-surface-2"
            >
              <span aria-hidden className="absolute inset-x-0 top-0 h-1.5" style={{ background: t.color ?? "var(--primary)" }} />
              <TeamBadge team={t} size={56} />
              <span className="line-clamp-1 font-bold">{t.name}</span>
              <span className="text-xs text-muted">{t.schoolClass ? classLabel(t.schoolClass) : "Sem turma"}</span>
            </Link>
          ))}
        </div>
      </div>

      <Sheet open={creating} onClose={() => setCreating(false)} title="Novo time">
        <TeamForm
          onSaved={() => {
            setCreating(false);
            mutate();
          }}
        />
      </Sheet>
    </AdminGate>
  );
}
