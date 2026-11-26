"use client";

import { CalendarPlus, Pencil, Plus, Trash2, Wand2, X } from "lucide-react";
import { useState } from "react";
import { useRun } from "@/components/admin-kit";
import { ResultEntry } from "@/components/result-entry";
import { Button, Empty, ErrorText, Field, IconButton, Panel, Select, Sheet } from "@/components/ui";
import { api } from "@/lib/api";
import { missingGroupGames, suggestKnockout, type Pair } from "@/lib/schedule";
import type { Game, Stage, TournamentDetail } from "@/lib/types";
import { nextKickoffInput, toLocalInput, type Reload } from "./shared";

/** Data, intervalo e local para criar vários jogos de uma vez. */
function ScheduleFields({ d }: { d: TournamentDetail }) {
  const last = [...d.games].sort((a, b) => b.kickoffAt.localeCompare(a.kickoffAt))[0];
  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="col-span-2">
        <Field label="Primeiro jogo" name="first" type="datetime-local" defaultValue={nextKickoffInput(last?.kickoffAt)} required />
      </div>
      <Field label="Minutos entre jogos" name="gap" type="number" inputMode="numeric" min={0} max={10080} defaultValue={40} />
      <Field label="Local" name="venue" defaultValue={last?.venue ?? "Quadra"} maxLength={80} />
    </div>
  );
}

function scheduleBody(form: HTMLFormElement, pairs: Pair[]) {
  const f = new FormData(form);
  return JSON.stringify({
    games: pairs,
    firstKickoff: new Date(String(f.get("first"))).toISOString(),
    minutesBetween: Number(f.get("gap") || 0),
    venue: f.get("venue"),
  });
}

/** Gera as rodadas que faltam na fase de grupos (todos contra todos em cada grupo). */
function RoundRobinSheet({ d, stage, onClose, reload }: { d: TournamentDetail; stage: Stage; onClose: () => void; reload: Reload }) {
  const pairs = missingGroupGames(d, stage);
  const name = (id: number | null) => d.teams.find((t) => t.team.id === id)?.team.name ?? "?";
  const { error, busy, run } = useRun();
  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={async (e) => {
        e.preventDefault();
        const body = scheduleBody(e.currentTarget, pairs);
        if (await run(() => api(`/api/admin/tournaments/${d.tournament.id}/stages/${stage.id}/games`, { method: "POST", body }))) {
          reload();
          onClose();
        }
      }}
    >
      {pairs.length === 0 ? (
        <p className="text-muted">Todos os confrontos desta fase já estão marcados.</p>
      ) : (
        <>
          <p className="text-sm text-muted">
            Serão criados <b className="text-foreground">{pairs.length} jogos</b> na ordem abaixo, um depois do outro.
          </p>
          <ol className="flex max-h-48 flex-col gap-1 overflow-y-auto rounded-xl bg-surface-2 p-3 text-sm">
            {pairs.map((p, i) => (
              <li key={i} className="flex gap-2">
                <span className="tabular w-5 text-muted">{i + 1}</span>
                <span className="truncate">
                  {name(p.homeTeamId)} x {name(p.awayTeamId)}
                </span>
              </li>
            ))}
          </ol>
          <ScheduleFields d={d} />
          <ErrorText>{error}</ErrorText>
          <Button type="submit" variant="whistle" disabled={busy}>
            Criar {pairs.length} jogos
          </Button>
        </>
      )}
    </form>
  );
}

/** Monta os confrontos de uma fase de mata-mata a partir da classificação ou dos vencedores. */
function KnockoutSheet({ d, stage, onClose, reload }: { d: TournamentDetail; stage: Stage; onClose: () => void; reload: Reload }) {
  const [pairs, setPairs] = useState<Pair[]>(() => suggestKnockout(d, stage));
  const { error, busy, run } = useRun();
  const set = (i: number, k: "homeTeamId" | "awayTeamId", v: string) => setPairs((ps) => ps.map((p, j) => (j === i ? { ...p, [k]: v ? Number(v) : null } : p)));
  const complete = pairs.filter((p) => p.homeTeamId && p.awayTeamId && p.homeTeamId !== p.awayTeamId);
  const teamSelect = (i: number, k: "homeTeamId" | "awayTeamId", label: string) => (
    <select aria-label={label} value={pairs[i][k] ?? ""} onChange={(e) => set(i, k, e.target.value)} className="h-11 min-w-0 flex-1 rounded-xl border border-border bg-surface px-2 text-sm font-semibold outline-none focus:border-primary">
      <option value="">A definir</option>
      {d.teams.map(({ team }) => (
        <option key={team.id} value={team.id}>
          {team.name}
        </option>
      ))}
    </select>
  );

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={async (e) => {
        e.preventDefault();
        const body = scheduleBody(e.currentTarget, complete.map(({ homeTeamId, awayTeamId }) => ({ homeTeamId, awayTeamId })));
        if (await run(() => api(`/api/admin/tournaments/${d.tournament.id}/stages/${stage.id}/games`, { method: "POST", body }))) {
          reload();
          onClose();
        }
      }}
    >
      <p className="text-sm text-muted">Sugerimos os confrontos pela classificação ou pelos vencedores da fase anterior. Troque o que precisar.</p>
      <div className="flex flex-col gap-2">
        {pairs.map((_, i) => (
          <div key={i} className="flex items-center gap-2">
            {teamSelect(i, "homeTeamId", `Confronto ${i + 1}, time da casa`)}
            <span className="text-sm font-bold text-muted">x</span>
            {teamSelect(i, "awayTeamId", `Confronto ${i + 1}, visitante`)}
            <IconButton label={`Remover confronto ${i + 1}`} onClick={() => setPairs((ps) => ps.filter((__, j) => j !== i))}>
              <X className="size-4" />
            </IconButton>
          </div>
        ))}
        <button type="button" className="self-start text-sm font-bold text-primary" onClick={() => setPairs((ps) => [...ps, { homeTeamId: null, awayTeamId: null }])}>
          Adicionar confronto
        </button>
      </div>
      <ScheduleFields d={d} />
      <ErrorText>{error}</ErrorText>
      <Button type="submit" variant="whistle" disabled={busy || complete.length === 0}>
        Criar {complete.length} {complete.length === 1 ? "jogo" : "jogos"}
      </Button>
    </form>
  );
}

/** Criar ou editar um jogo avulso. */
function GameSheetForm({ d, stage, game, onClose, reload }: { d: TournamentDetail; stage: Stage; game?: Game; onClose: () => void; reload: Reload }) {
  const [stageId, setStageId] = useState(String(game?.stageId ?? stage.id));
  const groups = d.groups.filter((g) => String(g.stageId) === stageId);
  const { error, busy, run } = useRun();
  const teams = d.teams.map(({ team }) => (
    <option key={team.id} value={team.id}>
      {team.name}
    </option>
  ));
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const body = JSON.stringify({
          stageId: Number(stageId),
          groupId: f.get("groupId") ? Number(f.get("groupId")) : null,
          homeTeamId: Number(f.get("home")),
          awayTeamId: Number(f.get("away")),
          kickoffAt: new Date(String(f.get("kickoff"))).toISOString(),
          venue: f.get("venue"),
        });
        const url = game ? `/api/admin/games/${game.id}` : `/api/admin/tournaments/${d.tournament.id}/games`;
        if (await run(() => api(url, { method: game ? "PUT" : "POST", body }))) {
          reload();
          onClose();
        }
      }}
    >
      <Select label="Fase" value={stageId} onChange={(e) => setStageId(e.target.value)}>
        {d.stages.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </Select>
      {groups.length > 0 && (
        <Select label="Grupo" name="groupId" defaultValue={game?.groupId ?? ""}>
          <option value="">Sem grupo</option>
          {groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </Select>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Select label="Casa" name="home" defaultValue={game?.home.id ?? d.teams[0]?.team.id}>
          {teams}
        </Select>
        <Select label="Visitante" name="away" defaultValue={game?.away.id ?? d.teams[1]?.team.id}>
          {teams}
        </Select>
      </div>
      <Field label="Data e hora" name="kickoff" type="datetime-local" defaultValue={game ? toLocalInput(game.kickoffAt) : nextKickoffInput()} required />
      <Field label="Local" name="venue" defaultValue={game?.venue ?? "Quadra"} maxLength={80} />
      <ErrorText>{error}</ErrorText>
      <Button type="submit" variant="whistle" disabled={busy}>
        {game ? "Salvar jogo" : "Criar jogo"}
      </Button>
    </form>
  );
}

type SheetState = { kind: "rr" | "ko" | "game"; stage: Stage; game?: Game } | null;

export function GamesTab({ d, reload }: { d: TournamentDetail; reload: Reload }) {
  const [sheet, setSheet] = useState<SheetState>(null);
  const { error, run } = useRun();
  const stages = [...d.stages].sort((a, b) => a.position - b.position);

  if (stages.length === 0) return <Empty>Este torneio ainda não tem fases. Crie em Ajustes.</Empty>;
  if (d.teams.length < 2) return <Empty>Adicione pelo menos dois times na aba Times.</Empty>;

  const close = () => setSheet(null);
  const title = sheet?.kind === "rr" ? `Rodadas: ${sheet.stage.name}` : sheet?.kind === "ko" ? `Confrontos: ${sheet.stage.name}` : sheet?.game ? "Editar jogo" : "Novo jogo";

  return (
    <div className="flex flex-col gap-7">
      <ErrorText>{error}</ErrorText>
      {stages.map((stage) => {
        const games = d.games.filter((g) => g.stageId === stage.id);
        const missing = stage.type === "GROUP" ? missingGroupGames(d, stage).length : 0;
        return (
          <section key={stage.id} className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-2xl font-bold">{stage.name}</h2>
              <div className="flex gap-2">
                {stage.type === "GROUP" && missing > 0 && (
                  <Button size="sm" variant="whistle" onClick={() => setSheet({ kind: "rr", stage })}>
                    <Wand2 className="size-4" /> Gerar {missing} {missing === 1 ? "jogo" : "jogos"}
                  </Button>
                )}
                {stage.type === "KNOCKOUT" && games.length === 0 && (
                  <Button size="sm" variant="whistle" onClick={() => setSheet({ kind: "ko", stage })}>
                    <Wand2 className="size-4" /> Montar confrontos
                  </Button>
                )}
                <Button size="sm" variant="ghost" onClick={() => setSheet({ kind: "game", stage })}>
                  <Plus className="size-4" /> Jogo
                </Button>
              </div>
            </div>
            {games.length === 0 ? (
              <p className="flex items-center gap-2 rounded-2xl border border-dashed border-border px-4 py-5 text-sm text-muted">
                <CalendarPlus className="size-5 shrink-0" /> Nenhum jogo nesta fase.
              </p>
            ) : (
              <Panel className="divide-y divide-border overflow-hidden">
                {games.map((g) => (
                  <ResultEntry
                    key={`${g.id}-${g.status}-${g.homeScore}-${g.awayScore}-${g.kickoffAt}`}
                    game={g}
                    context={d.groups.find((x) => x.id === g.groupId)?.name}
                    onDone={reload}
                    actions={
                      <>
                        <IconButton label="Editar jogo" className="!size-8" onClick={() => setSheet({ kind: "game", stage, game: g })}>
                          <Pencil className="size-4" />
                        </IconButton>
                        <IconButton
                          label="Excluir jogo"
                          className="!size-8"
                          onClick={async () => {
                            if (confirm(`Excluir ${g.home.name} x ${g.away.name}? Os palpites deste jogo também são apagados.`) && (await run(() => api(`/api/admin/games/${g.id}`, { method: "DELETE" })))) reload();
                          }}
                        >
                          <Trash2 className="size-4" />
                        </IconButton>
                      </>
                    }
                  />
                ))}
              </Panel>
            )}
          </section>
        );
      })}

      <Sheet open={!!sheet} onClose={close} title={title}>
        {sheet?.kind === "rr" && <RoundRobinSheet key={sheet.stage.id} d={d} stage={sheet.stage} onClose={close} reload={reload} />}
        {sheet?.kind === "ko" && <KnockoutSheet key={sheet.stage.id} d={d} stage={sheet.stage} onClose={close} reload={reload} />}
        {sheet?.kind === "game" && <GameSheetForm key={sheet.game?.id ?? `new-${sheet.stage.id}`} d={d} stage={sheet.stage} game={sheet.game} onClose={close} reload={reload} />}
      </Sheet>
    </div>
  );
}

