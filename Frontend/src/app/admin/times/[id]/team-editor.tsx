"use client";

import { Plus, Trash2 } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import useSWR from "swr";
import { AdminGate, AdminHeader, ImageUpload, useRun } from "@/components/admin-kit";
import { TeamForm } from "@/components/team-form";
import { Button, ErrorText, IconButton, Panel, SectionTitle, Skeleton, TeamBadge, UserAvatar } from "@/components/ui";
import { api } from "@/lib/api";
import type { Player, Team } from "@/lib/types";

function AddPlayer({ teamId, onAdded }: { teamId: string; onAdded: () => void }) {
  const [goalkeeper, setGoalkeeper] = useState(false);
  const { error, busy, run } = useRun();
  return (
    <form
      className="flex flex-col gap-3 p-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const d = new FormData(form);
        const shirt = String(d.get("shirt") ?? "");
        const ok = await run(() =>
          api(`/api/admin/teams/${teamId}/players`, {
            method: "POST",
            body: JSON.stringify({ name: d.get("name"), position: goalkeeper ? "GOALKEEPER" : "FIELD", shirtNumber: shirt === "" ? null : Number(shirt) }),
          }),
        );
        if (ok) {
          form.reset();
          setGoalkeeper(false);
          (form.elements.namedItem("name") as HTMLInputElement | null)?.focus();
          onAdded();
        }
      }}
    >
      <div className="flex gap-2">
        <input name="shirt" aria-label="Número da camisa" type="number" inputMode="numeric" min={0} max={99} placeholder="Nº" className="tabular h-12 w-16 rounded-xl border border-border bg-surface text-center font-display text-2xl font-bold outline-none focus:border-primary" />
        <input name="name" aria-label="Nome do jogador" required maxLength={60} placeholder="Nome do jogador" className="h-12 min-w-0 flex-1 rounded-xl border border-border bg-surface px-3.5 outline-none focus:border-primary" />
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-pressed={goalkeeper}
          onClick={() => setGoalkeeper(!goalkeeper)}
          className={`h-10 rounded-full px-4 text-sm font-bold transition ${goalkeeper ? "bg-foreground text-background" : "bg-surface-2 text-muted"}`}
        >
          Goleiro
        </button>
        <Button type="submit" size="sm" className="ml-auto" disabled={busy}>
          <Plus className="size-4" /> Adicionar jogador
        </Button>
      </div>
      <ErrorText>{error}</ErrorText>
    </form>
  );
}

export function TeamEditor() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: team, mutate: reloadTeam } = useSWR<Team>(`/api/admin/teams/${id}`, api);
  const { data: players, mutate: reloadPlayers } = useSWR<Player[]>(`/api/admin/teams/${id}/players`, api);
  const { error, run } = useRun();

  return (
    <AdminGate>
      {!team ? (
        <Skeleton className="h-80" />
      ) : (
        <div className="flex flex-col gap-7">
          <AdminHeader title={team.name} back="/admin/times" backLabel="Times" />

          <Panel className="p-4">
            <div className="mb-4 flex items-center gap-3">
              <div className="relative">
                <TeamBadge team={team} size={64} />
                <div className="absolute -bottom-2 -right-2">
                  <ImageUpload endpoint={`/api/admin/teams/${id}/logo`} onDone={() => reloadTeam()} label="Enviar escudo" />
                </div>
              </div>
              <p className="text-sm text-muted">Sem escudo, o time aparece com a cor da camisa e as iniciais.</p>
            </div>
            <TeamForm key={JSON.stringify(team)} team={team} onSaved={() => reloadTeam()} />
          </Panel>

          <section className="flex flex-col gap-3">
            <SectionTitle aside={<span className="text-sm font-semibold text-muted">{players?.length ?? 0} no elenco</span>}>Elenco</SectionTitle>
            <Panel className="divide-y divide-border overflow-hidden">
              <AddPlayer teamId={id} onAdded={() => reloadPlayers()} />
              {players?.map((p) => (
                <div key={p.id} className="flex items-center gap-3 px-4 py-3">
                  <span
                    className="tabular grid size-11 shrink-0 place-items-center rounded-xl font-display text-xl font-black text-white"
                    style={{ background: team.color ?? "var(--primary)" }}
                  >
                    {p.shirtNumber ?? "–"}
                  </span>
                  <div className="relative">
                    <UserAvatar name={p.name} url={p.photoUrl} size={36} />
                    <div className="absolute -bottom-2 -right-2 scale-[0.7]">
                      <ImageUpload endpoint={`/api/admin/players/${p.id}/photo`} onDone={() => reloadPlayers()} label={`Foto de ${p.name}`} />
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{p.name}</p>
                    {p.position === "GOALKEEPER" && <p className="text-xs font-bold text-primary">Goleiro</p>}
                  </div>
                  <IconButton
                    label={`Remover ${p.name}`}
                    onClick={async () => {
                      if (confirm(`Remover ${p.name} do elenco?`) && (await run(() => api(`/api/admin/players/${p.id}`, { method: "DELETE" })))) reloadPlayers();
                    }}
                  >
                    <Trash2 className="size-5" />
                  </IconButton>
                </div>
              ))}
            </Panel>
            <ErrorText>{error}</ErrorText>
          </section>

          <Button
            variant="danger"
            onClick={async () => {
              if (confirm(`Excluir ${team.name}? Só é possível se o time não tiver jogos.`) && (await run(() => api(`/api/admin/teams/${id}`, { method: "DELETE" })))) router.replace("/admin/times");
            }}
          >
            <Trash2 className="size-5" /> Excluir time
          </Button>
        </div>
      )}
    </AdminGate>
  );
}
