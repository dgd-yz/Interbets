"use client";

import { Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRun } from "@/components/admin-kit";
import { Button, ErrorText, Field, IconButton, Panel, SectionTitle, Select, TeamBadge } from "@/components/ui";
import { ImageUpload } from "@/components/admin-kit";
import { api } from "@/lib/api";
import type { TournamentDetail } from "@/lib/types";
import { saveTournament, toLocalInput, type Reload } from "./shared";

/** Dados do torneio, estrutura avançada (fases e grupos) e exclusão. */
export function SettingsTab({ d, reload }: { d: TournamentDetail; reload: Reload }) {
  const t = d.tournament;
  const router = useRouter();
  const data = useRun();
  const structure = useRun();
  const danger = useRun();
  const stages = [...d.stages].sort((a, b) => a.position - b.position);
  const groupStages = stages.filter((s) => s.type === "GROUP");

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-3">
        <SectionTitle>Dados</SectionTitle>
        <Panel className="p-4">
          <div className="mb-4 flex items-center gap-3">
            <div className="relative">
              <TeamBadge team={{ name: t.name, logoUrl: t.logoUrl, color: null }} size={56} />
              <div className="absolute -bottom-2 -right-2">
                <ImageUpload endpoint={`/api/admin/tournaments/${t.id}/logo`} onDone={reload} label="Enviar logo" />
              </div>
            </div>
            <p className="text-sm text-muted">O logo aparece na lista de torneios dos alunos.</p>
          </div>
          <form
            key={JSON.stringify(t)}
            className="flex flex-col gap-4"
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const patch = {
                name: String(f.get("name")),
                sport: String(f.get("sport")),
                startDate: (f.get("startDate") as string) || null,
                endDate: (f.get("endDate") as string) || null,
                predictionsCloseAt: f.get("closeAt") ? new Date(String(f.get("closeAt"))).toISOString() : null,
              };
              if (await data.run(() => saveTournament(t, patch))) reload();
            }}
          >
            <Field label="Nome" name="name" defaultValue={t.name} required maxLength={80} />
            <Field label="Esporte" name="sport" defaultValue={t.sport} required maxLength={30} />
            <div className="grid grid-cols-2 gap-3">
              <Field label="Começa em" name="startDate" type="date" defaultValue={t.startDate ?? ""} />
              <Field label="Termina em" name="endDate" type="date" defaultValue={t.endDate ?? ""} />
            </div>
            <Field
              label="Palpites de campeão fecham em"
              name="closeAt"
              type="datetime-local"
              defaultValue={t.predictionsCloseAt ? toLocalInput(t.predictionsCloseAt) : ""}
              hint="Em branco, fecham no horário do primeiro jogo."
            />
            <ErrorText>{data.error}</ErrorText>
            <Button type="submit" disabled={data.busy}>
              Salvar dados
            </Button>
          </form>
        </Panel>
      </section>

      <section className="flex flex-col gap-3">
        <SectionTitle>Fases e grupos</SectionTitle>
        <p className="-mt-1 text-sm text-muted">O assistente já cria isso. Use aqui só para ajustes, como incluir uma disputa de 3º lugar.</p>
        <Panel className="divide-y divide-border overflow-hidden">
          {stages.map((s) => (
            <div key={s.id} className="px-4 py-3">
              <div className="flex items-center gap-3">
                <span className="tabular grid size-8 place-items-center rounded-lg bg-surface-2 font-display text-lg font-bold">{s.position}</span>
                <span className="flex-1 font-semibold">
                  {s.name} <span className="text-xs font-normal text-muted">{s.type === "GROUP" ? "grupos" : "mata-mata"}</span>
                </span>
                <IconButton
                  label={`Excluir ${s.name}`}
                  onClick={async () => {
                    if (confirm(`Excluir a fase ${s.name}? Só é possível se ela não tiver jogos.`) && (await structure.run(() => api(`/api/admin/stages/${s.id}`, { method: "DELETE" })))) reload();
                  }}
                >
                  <Trash2 className="size-4" />
                </IconButton>
              </div>
              {d.groups.filter((g) => g.stageId === s.id).length > 0 && (
                <div className="ml-11 mt-2 flex flex-wrap gap-1.5">
                  {d.groups
                    .filter((g) => g.stageId === s.id)
                    .map((g) => (
                      <span key={g.id} className="flex items-center gap-1 rounded-full bg-surface-2 py-1 pl-3 pr-1 text-xs font-semibold">
                        {g.name}
                        <button
                          type="button"
                          aria-label={`Excluir ${g.name}`}
                          className="grid size-5 place-items-center rounded-full text-muted hover:text-danger"
                          onClick={async () => {
                            if (confirm(`Excluir ${g.name}? Os times ficam sem grupo.`) && (await structure.run(() => api(`/api/admin/groups/${g.id}`, { method: "DELETE" })))) reload();
                          }}
                        >
                          <Trash2 className="size-3" />
                        </button>
                      </span>
                    ))}
                </div>
              )}
            </div>
          ))}
          <form
            className="flex flex-wrap items-end gap-2 px-4 py-3"
            onSubmit={async (e) => {
              e.preventDefault();
              const form = e.currentTarget;
              const f = new FormData(form);
              if (await structure.run(() => api(`/api/admin/tournaments/${t.id}/stages`, { method: "POST", body: JSON.stringify({ name: f.get("name"), type: f.get("type") }) }))) {
                form.reset();
                reload();
              }
            }}
          >
            <input name="name" required maxLength={60} placeholder="Nova fase (ex.: 3º lugar)" aria-label="Nome da nova fase" className="h-10 min-w-0 flex-1 rounded-xl border border-border bg-surface px-3 text-sm outline-none focus:border-primary" />
            <select name="type" aria-label="Tipo da fase" className="h-10 rounded-xl border border-border bg-surface px-2 text-sm">
              <option value="KNOCKOUT">Mata-mata</option>
              <option value="GROUP">Grupos</option>
            </select>
            <Button size="sm" type="submit">
              <Plus className="size-4" /> Fase
            </Button>
          </form>
          {groupStages.length > 0 && (
            <form
              className="flex flex-wrap items-end gap-2 px-4 py-3"
              onSubmit={async (e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const f = new FormData(form);
                if (await structure.run(() => api(`/api/admin/tournaments/${t.id}/groups`, { method: "POST", body: JSON.stringify({ name: f.get("name"), stageId: Number(f.get("stageId")) }) }))) {
                  form.reset();
                  reload();
                }
              }}
            >
              <input name="name" required maxLength={30} placeholder="Novo grupo (ex.: Grupo C)" aria-label="Nome do novo grupo" className="h-10 min-w-0 flex-1 rounded-xl border border-border bg-surface px-3 text-sm outline-none focus:border-primary" />
              <select name="stageId" aria-label="Fase do grupo" className="h-10 rounded-xl border border-border bg-surface px-2 text-sm">
                {groupStages.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <Button size="sm" type="submit">
                <Plus className="size-4" /> Grupo
              </Button>
            </form>
          )}
        </Panel>
        <ErrorText>{structure.error}</ErrorText>
      </section>

      <section className="flex flex-col gap-3">
        <SectionTitle>Situação</SectionTitle>
        <Panel className="flex flex-col gap-3 p-4">
          <Select
            label="O torneio está"
            value={t.status}
            onChange={async (e) => {
              if (await danger.run(() => saveTournament(t, { status: e.target.value as typeof t.status }))) reload();
            }}
          >
            <option value="DRAFT">Em rascunho (só o admin vê)</option>
            <option value="ACTIVE">Publicado e em andamento</option>
            <option value="FINISHED">Encerrado</option>
          </Select>
          <Button
            variant="danger"
            onClick={async () => {
              if (confirm(`Excluir ${t.name}? Jogos, palpites e pontos deste torneio serão apagados.`) && (await danger.run(() => api(`/api/admin/tournaments/${t.id}`, { method: "DELETE" })))) {
                router.replace("/admin/torneios");
              }
            }}
          >
            <Trash2 className="size-5" /> Excluir torneio
          </Button>
          <ErrorText>{danger.error}</ErrorText>
        </Panel>
      </section>
    </div>
  );
}
