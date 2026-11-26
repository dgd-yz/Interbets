"use client";

import { Check, Lock, Minus, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useSWRConfig } from "swr";
import { useAuth } from "@/components/auth-provider";
import { useRun } from "@/components/admin-kit";
import { ErrorText, TeamBadge } from "@/components/ui";
import { api } from "@/lib/api";
import { outcomeOf, pickLabel, type Game, type Outcome, type Prediction } from "@/lib/types";
import { useNow } from "@/lib/use-now";

export function PointsBadge({ points }: { points: number | null }) {
  if (points == null) return null;
  return (
    <span className={`tabular rounded-full px-2.5 py-0.5 font-display text-base font-extrabold ${points > 0 ? "bg-whistle text-whistle-foreground" : "bg-surface-2 text-muted"}`}>
      {points > 0 ? `+${points}` : "0"}
    </span>
  );
}

export function PredictionSummary({ game, mine }: { game: Game; mine: Prediction }) {
  return (
    <span>
      {pickLabel(game, mine.outcome)}
      {mine.homeScore != null && (
        <span className="tabular ml-1.5 font-bold">
          {mine.homeScore}:{mine.awayScore}
        </span>
      )}
    </span>
  );
}

function Stepper({ value, onChange, label }: { value: number; onChange: (n: number) => void; label: string }) {
  const btn = "grid size-10 place-items-center rounded-xl bg-surface-2 text-foreground active:scale-90 disabled:opacity-40";
  return (
    <div className="flex items-center gap-2" role="group" aria-label={label}>
      <button type="button" aria-label={`Menos um gol, ${label}`} className={btn} disabled={value <= 0} onClick={() => onChange(value - 1)}>
        <Minus className="size-4" />
      </button>
      <span className="tabular w-8 text-center font-display text-4xl font-black leading-none" aria-live="polite">
        {value}
      </span>
      <button type="button" aria-label={`Mais um gol, ${label}`} className={btn} disabled={value >= 99} onClick={() => onChange(value + 1)}>
        <Plus className="size-4" />
      </button>
    </div>
  );
}

const defaultScore: Record<Outcome, [number, number]> = { HOME: [1, 0], DRAW: [0, 0], AWAY: [0, 1] };

/** Palpite de um jogo: aberto até o horário da partida, depois só leitura. */
export function PredictionBox({ game, mine, onChanged }: { game: Game; mine?: Prediction; onChanged: () => void }) {
  const { user } = useAuth();
  const now = useNow();
  const open = game.status === "SCHEDULED" && now < new Date(game.kickoffAt).getTime();
  const [outcome, setOutcome] = useState<Outcome | null>(mine?.outcome ?? null);
  const [exact, setExact] = useState(mine?.homeScore != null);
  const [score, setScore] = useState<[number, number]>(mine?.homeScore != null ? [mine.homeScore, mine.awayScore!] : [0, 0]);
  const [saved, setSaved] = useState(false);
  const { error, run } = useRun();
  const { mutate } = useSWRConfig();

  // Quando o palpite salvo muda no servidor, a tela acompanha (sem perder o "Palpite salvo").
  const sig = JSON.stringify(mine ?? null);
  const [prevSig, setPrevSig] = useState(sig);
  if (sig !== prevSig) {
    setPrevSig(sig);
    setOutcome(mine?.outcome ?? null);
    setExact(mine?.homeScore != null);
    if (mine?.homeScore != null) setScore([mine.homeScore, mine.awayScore!]);
  }

  if (!open) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-2xl bg-surface-2 px-4 py-3 text-sm">
        <span className="flex min-w-0 items-center gap-2 text-muted">
          <Lock className="size-4 shrink-0" aria-hidden />
          {mine ? (
            <span className="truncate text-foreground">
              Seu palpite: <PredictionSummary game={game} mine={mine} />
            </span>
          ) : (
            "Palpites fechados"
          )}
        </span>
        {mine && <PointsBadge points={mine.points} />}
      </div>
    );
  }

  if (!user) {
    return (
      <Link href="/entrar" className="flex h-12 items-center justify-center rounded-2xl bg-whistle font-bold text-whistle-foreground">
        Entre para palpitar
      </Link>
    );
  }

  const choose = (o: Outcome) => {
    setOutcome(o);
    setSaved(false);
    if (exact && outcomeOf(score[0], score[1]) !== o) setScore(defaultScore[o]);
  };
  const changeScore = (s: [number, number]) => {
    setScore(s);
    setOutcome(outcomeOf(s[0], s[1]));
    setSaved(false);
  };
  const toggleExact = () => {
    const next = !exact;
    setExact(next);
    setSaved(false);
    if (next) setScore(outcome ? defaultScore[outcome] : [0, 0]);
    if (next && !outcome) setOutcome("DRAW");
  };

  const chips: { value: Outcome; label: string; team?: Game["home"] }[] = [
    { value: "HOME", label: game.home.name, team: game.home },
    { value: "DRAW", label: "Empate" },
    { value: "AWAY", label: game.away.name, team: game.away },
  ];

  async function save() {
    const body = { outcome, homeScore: exact ? score[0] : null, awayScore: exact ? score[1] : null };
    if (await run(() => api(`/api/games/${game.id}/prediction`, { method: "PUT", body: JSON.stringify(body) }))) {
      setSaved(true);
      onChanged();
      mutate("/api/me/predictions"); // contador de pendentes no menu
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div role="radiogroup" aria-label="Quem vence" className="grid grid-cols-3 gap-2">
        {chips.map((c) => {
          const on = outcome === c.value;
          return (
            <button
              key={c.value}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => choose(c.value)}
              className={`flex min-h-16 flex-col items-center justify-center gap-1 rounded-2xl border-2 px-2 py-2 text-xs font-bold transition active:scale-95 ${
                on ? "border-whistle bg-whistle text-whistle-foreground" : "border-border bg-surface hover:border-primary/40"
              }`}
            >
              {c.team ? <TeamBadge team={c.team} size={26} /> : <span className="font-display text-xl font-black leading-6">=</span>}
              <span className="line-clamp-1">{c.label}</span>
            </button>
          );
        })}
      </div>

      <button type="button" onClick={toggleExact} aria-expanded={exact} className="self-start text-sm font-semibold text-primary">
        {exact ? "Palpitar só o vencedor" : "Cravar o placar exato"}
      </button>

      {exact && (
        <div className="flex items-center justify-center gap-4 rounded-2xl bg-surface-2/60 py-3">
          <Stepper label={game.home.name} value={score[0]} onChange={(n) => changeScore([n, score[1]])} />
          <span className="font-display text-2xl font-bold text-muted">:</span>
          <Stepper label={game.away.name} value={score[1]} onChange={(n) => changeScore([score[0], n])} />
        </div>
      )}

      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={!outcome}
          onClick={save}
          key={saved ? "saved" : "idle"}
          className={`flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl font-bold transition active:scale-[0.98] disabled:opacity-45 ${
            saved ? "animate-pop bg-primary text-primary-foreground" : "bg-whistle text-whistle-foreground"
          }`}
        >
          <Check className="size-5" aria-hidden />
          {saved ? "Palpite salvo" : mine ? "Atualizar palpite" : "Palpitar"}
        </button>
        {mine && (
          <button
            type="button"
            aria-label="Apagar palpite"
            onClick={async () => {
              if (await run(() => api(`/api/games/${game.id}/prediction`, { method: "DELETE" }))) {
                setSaved(false);
                onChanged();
                mutate("/api/me/predictions");
              }
            }}
            className="grid size-12 place-items-center rounded-2xl border border-border text-muted hover:text-danger"
          >
            <Trash2 className="size-5" />
          </button>
        )}
      </div>
      <ErrorText>{error}</ErrorText>
    </div>
  );
}
