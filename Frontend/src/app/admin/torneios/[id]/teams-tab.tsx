"use client";

import { Check, Plus, Shuffle, X } from "lucide-react";
import { useState } from "react";
import useSWR from "swr";
import { useRun } from "@/components/admin-kit";
import { TeamForm } from "@/components/team-form";
import { Button, ErrorText, IconButton, Panel, Sheet, Skeleton, TeamBadge } from "@/components/ui";
import { api } from "@/lib/api";
import type { Team, TournamentDetail } from "@/lib/types";
import type { Reload } from "./shared";

function AddTeams({ d, onClose, reload }: { d: TournamentDetail; onClose: () => void; reload: Reload }) {
  const { data: all, mutate } = useSWR<Team[]>("/api/admin/teams", api);
  const groupStages = new Set(d.stages.filter((s) => s.type === "GROUP").map((s) => s.id));
  const groups = d.groups.filter((g) => groupStages.has(g.stageId));
  const [groupId, setGroupId] = useState<string>(groups[0] ? String(groups[0].id) : "");
  const [picked, setPicked] = useState<number[]>([]);
  const [creating, setCreating] = useState(false);
  const { error, busy, run } = useRun();
  const taken = new Set(d.teams.map((t) => t.team.id));
  const available = (all ?? []).filter((t) => !taken.has(t.id));

  if (creating) {
    return (
      <TeamForm
        submitLabel="Criar e selecionar"
        onSaved={(t) => {
          setCreating(false);
          setPicked((p) => [...p, t.id]);
          mutate();
        }}
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {!all ? (
        <Skeleton className="h-40" />
      ) : available.length === 0 ? (
        <p className="text-sm text-muted">Todos os times cadastrados já estão no torneio.</p>
      ) : (
        <div className="grid grid-cols-3 gap-2">
          {available.map((t) => {
            const on = picked.includes(t.id);
            return (
              <button
                key={t.id}
                type="button"
                aria-pressed={on}
                onClick={() => setPicked((p) => (on ? p.filter((x) => x !== t.id) : [...p, t.id]))}
                className={`relative flex flex-col items-center gap-1.5 rounded-2xl border-2 p-3 text-xs font-bold transition ${on ? "border-whistle" : "border-border opacity-70"}`}
              >
                {on && (
                  <span className="absolute right-1.5 top-1.5 grid size-5 place-items-center rounded-full bg-whistle text-whistle-foreground">
                    <Check className="size-3" strokeWidth={4} />
                  </span>
                )}
                <TeamBadge team={t} size={36} />
                <span className="line-clamp-2">{t.name}</span>
              </button>
            );
          })}
        </div>
      )}
      <button type="button" onClick={() => setCreating(true)} className="flex items-center gap-1.5 self-start text-sm font-bold text-primary">
        <Plus className="size-4" /> Cadastrar um time novo
      </button>
      {groups.length > 0 && (
        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          Entram no
          <select value={groupId} onChange={(e) => setGroupId(e.target.value)} className="h-12 rounded-xl border border-border bg-surface px-3 outline-none focus:border-primary">
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
            <option value="">Sem grupo</option>
          </select>
        </label>
      )}
      <ErrorText>{error}</ErrorText>
      <Button
        variant="whistle"
        disabled={busy || picked.length === 0}
        onClick={async () => {
          const ok = await run(async () => {
            for (const id of picked) {
              await api(`/api/admin/tournaments/${d.tournament.id}/teams/${id}`, { method: "PUT", body: JSON.stringify({ groupId: groupId ? Number(groupId) : null }) });
            }
          });
          if (ok) {
            reload();
            onClose();
          }
        }}
      >
        Adicionar {picked.length || ""} {picked.length === 1 ? "time" : "times"}
      </Button>
    </div>
  );
}

export function TeamsTab({ d, reload }: { d: TournamentDetail; reload: Reload }) {
  const [adding, setAdding] = useState(false);
  const { error, busy, run } = useRun();
  const groupStages = new Set(d.stages.filter((s) => s.type === "GROUP").map((s) => s.id));
  const groups = d.groups.filter((g) => groupStages.has(g.stageId));
  const hasGroupGames = d.games.some((g) => g.groupId != null);
  const base = `/api/admin/tournaments/${d.tournament.id}/teams`;
  const assign = (teamId: number, groupId: number | null) => api(`${base}/${teamId}`, { method: "PUT", body: JSON.stringify({ groupId }) });

  const sections = [
    ...groups.map((g) => ({ key: String(g.id), title: g.name, teams: d.teams.filter((t) => t.groupId === g.id) })),
    { key: "none", title: groups.length ? "Sem grupo" : "Participantes", teams: d.teams.filter((t) => t.groupId == null || !groups.some((g) => g.id === t.groupId)) },
  ].filter((s) => s.teams.length > 0 || s.key !== "none");

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="whistle" onClick={() => setAdding(true)}>
          <Plus className="size-4" /> Adicionar times
        </Button>
        {groups.length > 1 && (
          <Button
            size="sm"
            variant="ghost"
            disabled={busy || hasGroupGames}
            title={hasGroupGames ? "Já existem jogos de grupo" : undefined}
            onClick={async () => {
              if (!confirm("Sortear de novo os times entre os grupos?")) return;
              const ids = d.teams.map((t) => t.team.id).sort(() => Math.random() - 0.5);
              if (await run(async () => {
                for (const [i, id] of ids.entries()) await assign(id, groups[i % groups.length].id);
              })) reload();
            }}
          >
            <Shuffle className="size-4" /> Sortear grupos
          </Button>
        )}
      </div>
      {hasGroupGames && groups.length > 1 && <p className="-mt-3 text-xs text-muted">O sorteio fica bloqueado depois que os jogos dos grupos são criados.</p>}
      <ErrorText>{error}</ErrorText>

      {sections.map((s) => (
        <section key={s.key} className="flex flex-col gap-2">
          <h2 className="font-display text-2xl font-bold">
            {s.title} <span className="text-base font-semibold text-muted">({s.teams.length})</span>
          </h2>
          <Panel className="divide-y divide-border overflow-hidden">
            {s.teams.length === 0 && <p className="px-4 py-4 text-sm text-muted">Nenhum time neste grupo.</p>}
            {s.teams.map(({ team, groupId }) => (
              <div key={team.id} className="flex items-center gap-3 px-4 py-2.5">
                <TeamBadge team={team} size={34} />
                <span className="min-w-0 flex-1 truncate font-semibold">{team.name}</span>
                {groups.length > 0 && (
                  <select
                    aria-label={`Grupo de ${team.name}`}
                    value={groupId ?? ""}
                    onChange={async (e) => {
                      if (await run(() => assign(team.id, e.target.value ? Number(e.target.value) : null))) reload();
                    }}
                    className="h-9 rounded-lg border border-border bg-surface px-2 text-sm"
                  >
                    {groups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                    <option value="">Sem grupo</option>
                  </select>
                )}
                <IconButton
                  label={`Tirar ${team.name} do torneio`}
                  onClick={async () => {
                    if (confirm(`Tirar ${team.name} do torneio?`) && (await run(() => api(`${base}/${team.id}`, { method: "DELETE" })))) reload();
                  }}
                >
                  <X className="size-4" />
                </IconButton>
              </div>
            ))}
          </Panel>
        </section>
      ))}

      <Sheet open={adding} onClose={() => setAdding(false)} title="Adicionar times">
        {adding && <AddTeams d={d} onClose={() => setAdding(false)} reload={reload} />}
      </Sheet>
    </div>
  );
}
