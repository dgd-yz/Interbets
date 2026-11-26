"use client";

import { Check, Minus, Plus, Shuffle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import useSWR from "swr";
import { AdminGate, AdminHeader, useRun } from "@/components/admin-kit";
import { TeamForm } from "@/components/team-form";
import { Button, ErrorText, Field, Panel, Sheet, Skeleton, TeamBadge } from "@/components/ui";
import { api } from "@/lib/api";
import { knockoutStageNames, missingGroupGames, suggestKnockout } from "@/lib/schedule";
import type { Team, TournamentDetail } from "@/lib/types";

type Format = "GROUPS_KNOCKOUT" | "KNOCKOUT" | "LEAGUE";

const formats: { id: Format; title: string; text: string }[] = [
  { id: "GROUPS_KNOCKOUT", title: "Grupos + mata-mata", text: "Os times jogam em grupos e os melhores de cada grupo seguem para o mata-mata. O formato clássico do interclasse." },
  { id: "KNOCKOUT", title: "Mata-mata", text: "Perdeu, saiu. Rápido, bom para poucos dias de torneio." },
  { id: "LEAGUE", title: "Pontos corridos", text: "Todos jogam contra todos e quem somar mais pontos é campeão." },
];
const sports = ["Futsal", "Futebol", "Vôlei", "Basquete", "Handebol"];
const steps = ["Torneio", "Formato", "Times", "Revisar"];

function Counter({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  const btn = "grid size-10 place-items-center rounded-xl bg-surface-2 active:scale-90 disabled:opacity-40";
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-sm font-semibold">{label}</span>
      <div className="flex items-center gap-2">
        <button type="button" aria-label={`Diminuir ${label}`} className={btn} disabled={value <= min} onClick={() => onChange(value - 1)}>
          <Minus className="size-4" />
        </button>
        <span className="tabular w-8 text-center font-display text-3xl font-black">{value}</span>
        <button type="button" aria-label={`Aumentar ${label}`} className={btn} disabled={value >= max} onClick={() => onChange(value + 1)}>
          <Plus className="size-4" />
        </button>
      </div>
    </div>
  );
}

function defaultKickoff() {
  // Amanhã às 13h no horário local, no formato do <input type="datetime-local">.
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(13, 0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T13:00`;
}

function Wizard() {
  const router = useRouter();
  const { data: allTeams, mutate: reloadTeams } = useSWR<Team[]>("/api/admin/teams", api);
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [sport, setSport] = useState("Futsal");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [format, setFormat] = useState<Format>("GROUPS_KNOCKOUT");
  const [groupCount, setGroupCount] = useState(2);
  const [qualifiers, setQualifiers] = useState(2);
  const [picked, setPicked] = useState<number[]>([]);
  const [creatingTeam, setCreatingTeam] = useState(false);
  const [schedule, setSchedule] = useState(true);
  const [firstKickoff, setFirstKickoff] = useState(defaultKickoff);
  const [gapMinutes, setGapMinutes] = useState(40);
  const [venue, setVenue] = useState("Quadra");
  const [publish, setPublish] = useState(false);
  const { error, busy, run } = useRun();

  const teamById = new Map((allTeams ?? []).map((t) => [t.id, t]));
  const groups = Math.max(1, Math.min(groupCount, Math.floor(picked.length / 2) || 1));
  const groupPreview = Array.from({ length: groups }, (_, g) => picked.filter((_, i) => i % groups === g));
  const knockout =
    format === "KNOCKOUT" ? knockoutStageNames(picked.length) : format === "GROUPS_KNOCKOUT" && groups * qualifiers >= 2 ? knockoutStageNames(groups * qualifiers) : [];

  const canNext = [name.trim().length > 0 && sport.trim().length > 0, true, picked.length >= 2, true][step];

  const toggle = (id: number) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const shuffle = () => setPicked((p) => [...p].sort(() => Math.random() - 0.5));

  async function create() {
    let newId = 0;
    const ok = await run(async () => {
      const { id } = await api<{ id: number }>("/api/admin/tournaments/setup", {
        method: "POST",
        body: JSON.stringify({ name, sport, startDate: startDate || null, endDate: endDate || null, format, groupCount: groups, qualifiersPerGroup: qualifiers, teamIds: picked, publish }),
      });
      newId = id;
      if (schedule) {
        const d = await api<TournamentDetail>(`/api/admin/tournaments/${id}`);
        const first = [...d.stages].sort((a, b) => a.position - b.position)[0];
        if (first) {
          const pairs = (first.type === "GROUP" ? missingGroupGames(d, first) : suggestKnockout(d, first)).filter((p) => p.homeTeamId && p.awayTeamId);
          if (pairs.length) {
            await api(`/api/admin/tournaments/${id}/stages/${first.id}/games`, {
              method: "POST",
              body: JSON.stringify({ games: pairs, firstKickoff: new Date(firstKickoff).toISOString(), minutesBetween: gapMinutes, venue }),
            });
          }
        }
      }
    });
    if (ok) router.replace(`/admin/torneios/${newId}`);
  }

  return (
    <div className="flex flex-col gap-6 pb-24">
      <AdminHeader title="Novo torneio" back="/admin/torneios" backLabel="Torneios" />

      <ol className="grid grid-cols-4 gap-1.5" aria-label="Passos">
        {steps.map((s, i) => (
          <li key={s} aria-current={i === step ? "step" : undefined} className="flex flex-col gap-1.5">
            <span className={`h-1.5 rounded-full ${i <= step ? "bg-whistle" : "bg-surface-2"}`} />
            <span className={`text-xs font-bold ${i === step ? "text-foreground" : "text-muted"}`}>
              {i + 1}. {s}
            </span>
          </li>
        ))}
      </ol>

      {step === 0 && (
        <div className="flex flex-col gap-4">
          <Field label="Nome do torneio" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Interclasse 2026" maxLength={80} autoFocus />
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1.5 text-sm font-semibold">Esporte</legend>
            <div className="flex flex-wrap gap-2">
              {sports.map((s) => (
                <button key={s} type="button" aria-pressed={sport === s} onClick={() => setSport(s)} className={`h-10 rounded-full px-4 text-sm font-bold transition ${sport === s ? "bg-foreground text-background" : "bg-surface-2 text-muted"}`}>
                  {s}
                </button>
              ))}
            </div>
            <input aria-label="Outro esporte" value={sports.includes(sport) ? "" : sport} onChange={(e) => setSport(e.target.value || "Futsal")} placeholder="Outro esporte" maxLength={30} className="mt-1 h-11 rounded-xl border border-border bg-surface px-3.5 text-sm outline-none focus:border-primary" />
          </fieldset>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Começa em" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            <Field label="Termina em" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
        </div>
      )}

      {step === 1 && (
        <div role="radiogroup" aria-label="Formato" className="flex flex-col gap-3">
          {formats.map((f) => {
            const on = format === f.id;
            return (
              <div key={f.id} className={`rounded-2xl border-2 transition ${on ? "border-whistle bg-surface" : "border-border bg-surface"}`}>
                <button type="button" role="radio" aria-checked={on} onClick={() => setFormat(f.id)} className="flex w-full items-start gap-3 p-4 text-left">
                  <span className={`mt-1 grid size-5 shrink-0 place-items-center rounded-full border-2 ${on ? "border-whistle bg-whistle" : "border-border"}`}>
                    {on && <Check className="size-3 text-whistle-foreground" strokeWidth={4} />}
                  </span>
                  <span>
                    <span className="block font-display text-2xl font-bold leading-tight">{f.title}</span>
                    <span className="mt-1 block text-sm text-muted">{f.text}</span>
                  </span>
                </button>
                {on && f.id === "GROUPS_KNOCKOUT" && (
                  <div className="flex flex-col gap-3 border-t border-border px-4 py-4">
                    <Counter label="Grupos" value={groupCount} min={1} max={8} onChange={setGroupCount} />
                    <Counter label="Classificados por grupo" value={qualifiers} min={1} max={4} onChange={setQualifiers} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {step === 2 && (
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-muted">
              <span className="font-display text-2xl font-black text-foreground">{picked.length}</span> {picked.length === 1 ? "time escolhido" : "times escolhidos"}
            </p>
            <Button size="sm" variant="ghost" onClick={() => setCreatingTeam(true)}>
              <Plus className="size-4" /> Novo time
            </Button>
          </div>
          {!allTeams ? (
            <Skeleton className="h-60" />
          ) : (
            <div className="grid grid-cols-3 gap-2">
              {allTeams.map((t) => {
                const on = picked.includes(t.id);
                return (
                  <button
                    key={t.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggle(t.id)}
                    className={`relative flex flex-col items-center gap-1.5 rounded-2xl border-2 p-3 text-xs font-bold transition active:scale-95 ${on ? "border-whistle bg-surface" : "border-border bg-surface opacity-70"}`}
                  >
                    {on && (
                      <span className="absolute right-1.5 top-1.5 grid size-5 place-items-center rounded-full bg-whistle text-whistle-foreground">
                        <Check className="size-3" strokeWidth={4} />
                      </span>
                    )}
                    <TeamBadge team={t} size={40} />
                    <span className="line-clamp-2">{t.name}</span>
                  </button>
                );
              })}
            </div>
          )}
          {allTeams && (
            <button type="button" className="self-start text-sm font-bold text-primary" onClick={() => setPicked(picked.length === allTeams.length ? [] : allTeams.map((t) => t.id))}>
              {picked.length === allTeams.length ? "Limpar seleção" : "Selecionar todos"}
            </button>
          )}
        </div>
      )}

      {step === 3 && (
        <div className="flex flex-col gap-5">
          <Panel className="p-4">
            <p className="font-display text-3xl font-black leading-none">{name}</p>
            <p className="mt-1 text-sm text-muted">
              {sport}, {formats.find((f) => f.id === format)!.title.toLowerCase()}, {picked.length} times
            </p>
          </Panel>

          {format !== "KNOCKOUT" && (
            <section className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-bold">{format === "LEAGUE" ? "Tabela" : "Grupos"}</h2>
                {format === "GROUPS_KNOCKOUT" && (
                  <Button size="sm" variant="ghost" onClick={shuffle}>
                    <Shuffle className="size-4" /> Sortear
                  </Button>
                )}
              </div>
              <div className={`grid gap-2 ${format === "LEAGUE" || groups === 1 ? "grid-cols-1" : "grid-cols-2"}`}>
                {(format === "LEAGUE" ? [picked] : groupPreview).map((ids, g) => (
                  <Panel key={g} className="p-3">
                    <p className="mb-2 text-sm font-bold text-muted">{format === "LEAGUE" ? "Todos contra todos" : `Grupo ${String.fromCharCode(65 + g)}`}</p>
                    <ul className="flex flex-col gap-1.5">
                      {ids.map((id) => {
                        const t = teamById.get(id);
                        return t ? (
                          <li key={id} className="flex items-center gap-2 text-sm font-semibold">
                            <TeamBadge team={t} size={24} />
                            <span className="truncate">{t.name}</span>
                          </li>
                        ) : null;
                      })}
                    </ul>
                  </Panel>
                ))}
              </div>
            </section>
          )}

          {knockout.length > 0 && (
            <p className="text-sm text-muted">
              Mata-mata: <span className="font-semibold text-foreground">{knockout.join(", ")}</span>
            </p>
          )}

          <Panel className="flex flex-col gap-4 p-4">
            <label className="flex items-start gap-3">
              <input type="checkbox" checked={schedule} onChange={(e) => setSchedule(e.target.checked)} className="mt-1 size-5 accent-[var(--primary)]" />
              <span>
                <span className="block font-bold">Montar a tabela de jogos agora</span>
                <span className="text-sm text-muted">
                  {format === "KNOCKOUT" ? "Cria os confrontos da primeira fase na ordem dos times." : "Cria todos os jogos da fase de grupos (todos contra todos)."} Dá para ajustar depois.
                </span>
              </span>
            </label>
            {schedule && (
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <Field label="Primeiro jogo" type="datetime-local" value={firstKickoff} onChange={(e) => setFirstKickoff(e.target.value)} required />
                </div>
                <Field label="Minutos entre jogos" type="number" inputMode="numeric" min={0} max={10080} value={gapMinutes} onChange={(e) => setGapMinutes(Number(e.target.value))} />
                <Field label="Local" value={venue} onChange={(e) => setVenue(e.target.value)} maxLength={80} />
              </div>
            )}
            <label className="flex items-start gap-3 border-t border-border pt-4">
              <input type="checkbox" checked={publish} onChange={(e) => setPublish(e.target.checked)} className="mt-1 size-5 accent-[var(--primary)]" />
              <span>
                <span className="block font-bold">Publicar para os alunos</span>
                <span className="text-sm text-muted">Sem isso o torneio fica como rascunho e só o admin vê.</span>
              </span>
            </label>
          </Panel>
          <ErrorText>{error}</ErrorText>
        </div>
      )}

      <div className="fixed inset-x-0 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-10 border-t border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-xl gap-2 px-4 py-3">
          {step > 0 && (
            <Button variant="ghost" onClick={() => setStep(step - 1)}>
              Voltar
            </Button>
          )}
          {step < 3 ? (
            <Button variant="whistle" className="flex-1" disabled={!canNext} onClick={() => setStep(step + 1)}>
              {step === 2 && picked.length < 2 ? "Escolha pelo menos 2 times" : "Continuar"}
            </Button>
          ) : (
            <Button variant="whistle" className="flex-1" disabled={busy} onClick={create}>
              {busy ? "Criando…" : "Criar torneio"}
            </Button>
          )}
        </div>
      </div>

      <Sheet open={creatingTeam} onClose={() => setCreatingTeam(false)} title="Novo time">
        <TeamForm
          submitLabel="Criar e adicionar"
          onSaved={(t) => {
            setCreatingTeam(false);
            setPicked((p) => [...p, t.id]);
            reloadTeams();
          }}
        />
      </Sheet>
    </div>
  );
}

export default function NovoTorneio() {
  return (
    <AdminGate>
      <Wizard />
    </AdminGate>
  );
}
