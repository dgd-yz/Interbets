"use client";

import { useState } from "react";
import useSWR from "swr";
import { useRun } from "@/components/admin-kit";
import { Button, ErrorText, Panel, Select, SectionTitle, Skeleton } from "@/components/ui";
import { api } from "@/lib/api";
import type { Player, ScoringRules, TournamentDetail } from "@/lib/types";
import type { Reload } from "./shared";

const ruleFields: { key: keyof ScoringRules; label: string }[] = [
  { key: "pointsOutcome", label: "Acertou o vencedor" },
  { key: "pointsExactScore", label: "Cravou o placar (bônus)" },
  { key: "pointsChampion", label: "Campeão" },
  { key: "pointsRunnerUp", label: "Vice" },
  { key: "pointsBestPlayer", label: "Melhor jogador" },
  { key: "pointsBestGoalkeeper", label: "Melhor goleiro" },
  { key: "pointsTopScorer", label: "Artilheiro" },
];

/** Quanto vale cada acerto e o resultado final do torneio (campeão, vice e destaques). */
export function PointsTab({ d, reload }: { d: TournamentDetail; reload: Reload }) {
  const id = d.tournament.id;
  const { data: rules, mutate: reloadRules } = useSWR<ScoringRules>(`/api/admin/tournaments/${id}/scoring-rules`, api);
  const { data: players } = useSWR<Player[]>(`/api/admin/tournaments/${id}/players`, api);
  const rulesRun = useRun();
  const awardsRun = useRun();
  const [msg, setMsg] = useState("");
  const a = d.tournament.awards;
  const list = players ?? [];
  const teamName = (teamId: number) => d.teams.find((t) => t.team.id === teamId)?.team.name ?? "";
  const playerOptions = (ps: Player[]) =>
    ps.map((p) => (
      <option key={p.id} value={p.id}>
        {p.name} ({teamName(p.teamId)})
      </option>
    ));
  const teamOptions = d.teams.map(({ team }) => (
    <option key={team.id} value={team.id}>
      {team.name}
    </option>
  ));

  return (
    <div className="flex flex-col gap-7">
      <section className="flex flex-col gap-3">
        <SectionTitle>Pontos por acerto</SectionTitle>
        {!rules ? (
          <Skeleton className="h-60" />
        ) : (
          <Panel className="p-4">
            <form
              key={JSON.stringify(rules)}
              className="flex flex-col gap-4"
              onSubmit={async (e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                const body = Object.fromEntries(ruleFields.map(({ key }) => [key, Number(f.get(key))]));
                setMsg("");
                if (await rulesRun.run(() => api(`/api/admin/tournaments/${id}/scoring-rules`, { method: "PUT", body: JSON.stringify(body) }))) {
                  setMsg("Regras salvas. Os pontos já foram recalculados.");
                  reloadRules();
                }
              }}
            >
              <ul className="flex flex-col divide-y divide-border">
                {ruleFields.map(({ key, label }) => (
                  <li key={key} className="flex items-center justify-between gap-3 py-2.5">
                    <label htmlFor={key} className="text-sm font-semibold">
                      {label}
                    </label>
                    <input
                      id={key}
                      name={key}
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={1000}
                      required
                      defaultValue={rules[key]}
                      className="tabular h-11 w-20 rounded-xl border border-border bg-surface text-center font-display text-2xl font-black outline-none focus:border-primary"
                    />
                  </li>
                ))}
              </ul>
              <p className="text-xs text-muted">Quem crava o placar ganha o acerto do vencedor e o bônus juntos.</p>
              <ErrorText>{rulesRun.error}</ErrorText>
              {msg && <p role="status" className="text-sm font-semibold text-primary">{msg}</p>}
              <Button type="submit" disabled={rulesRun.busy}>
                Salvar regras
              </Button>
            </form>
          </Panel>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <SectionTitle>Resultado final</SectionTitle>
        <p className="-mt-1 text-sm text-muted">Preencha quando o torneio acabar. Os pontos de campeão e destaques são distribuídos na hora.</p>
        <Panel className="p-4">
          <form
            key={JSON.stringify(a)}
            className="flex flex-col gap-4"
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const v = (k: string) => (f.get(k) ? Number(f.get(k)) : null);
              const body = { championTeamId: v("champion"), runnerUpTeamId: v("runnerUp"), bestPlayerId: v("bestPlayer"), bestGoalkeeperId: v("bestGoalkeeper"), topScorerId: v("topScorer") };
              if (await awardsRun.run(() => api(`/api/admin/tournaments/${id}/awards`, { method: "PUT", body: JSON.stringify(body) }))) reload();
            }}
          >
            <div className="grid grid-cols-2 gap-3">
              <Select label="Campeão" name="champion" defaultValue={a.championTeamId ?? ""}>
                <option value="">A definir</option>
                {teamOptions}
              </Select>
              <Select label="Vice" name="runnerUp" defaultValue={a.runnerUpTeamId ?? ""}>
                <option value="">A definir</option>
                {teamOptions}
              </Select>
            </div>
            <Select label="Melhor jogador" name="bestPlayer" defaultValue={a.bestPlayerId ?? ""}>
              <option value="">A definir</option>
              {playerOptions(list)}
            </Select>
            <Select label="Melhor goleiro" name="bestGoalkeeper" defaultValue={a.bestGoalkeeperId ?? ""}>
              <option value="">A definir</option>
              {playerOptions(list.filter((p) => p.position === "GOALKEEPER"))}
            </Select>
            <Select label="Artilheiro" name="topScorer" defaultValue={a.topScorerId ?? ""}>
              <option value="">A definir</option>
              {playerOptions(list)}
            </Select>
            <ErrorText>{awardsRun.error}</ErrorText>
            <Button type="submit" variant="whistle" disabled={awardsRun.busy}>
              Salvar resultado final
            </Button>
          </form>
        </Panel>
      </section>
    </div>
  );
}
