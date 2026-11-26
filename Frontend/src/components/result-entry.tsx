"use client";

import { Flag, Radio, RotateCcw } from "lucide-react";
import { useState } from "react";
import { useRun } from "@/components/admin-kit";
import { LivePill } from "@/components/match";
import { ErrorText, TeamBadge } from "@/components/ui";
import { api } from "@/lib/api";
import { dayLabel, timeLabel } from "@/lib/format";
import type { Game } from "@/lib/types";
import { useNow } from "@/lib/use-now";

const scoreInput =
  "tabular h-12 w-14 rounded-xl border border-border bg-surface text-center font-display text-3xl font-black outline-none focus:border-primary focus:ring-2 focus:ring-primary/25";

/**
 * Lançamento rápido de resultado: placar, "ao vivo", encerrar e reabrir.
 * Encerrar calcula os pontos de todos os palpites na hora.
 */
export function ResultEntry({ game, onDone, context, actions }: { game: Game; onDone: () => void; context?: string; actions?: React.ReactNode }) {
  const now = useNow();
  const [home, setHome] = useState(game.homeScore?.toString() ?? "");
  const [away, setAway] = useState(game.awayScore?.toString() ?? "");
  const { error, busy, run } = useRun();
  const finished = game.status === "FINISHED";
  const filled = home !== "" && away !== "";

  const send = (status: "LIVE" | "FINISHED") =>
    run(() =>
      api(`/api/admin/games/${game.id}/result`, {
        method: "PUT",
        body: JSON.stringify({ status, homeScore: home === "" ? null : Number(home), awayScore: away === "" ? null : Number(away) }),
      }),
    ).then((ok) => ok && onDone());

  return (
    <div className="flex flex-col gap-3 px-4 py-4">
      <div className="flex items-center justify-between gap-2 text-xs text-muted">
        <span className="truncate">
          {context && <span className="font-semibold text-foreground">{context}, </span>}
          {dayLabel(game.kickoffAt, now)} às {timeLabel(game.kickoffAt)}
        </span>
        <span className="flex shrink-0 items-center gap-1">
          {game.status === "LIVE" && <LivePill />}
          {finished && <span className="rounded-full bg-accent px-2 py-0.5 font-bold text-primary">Encerrado</span>}
          {actions}
        </span>
      </div>
      <form
        className="flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          send("FINISHED");
        }}
      >
        {([
          [game.home, home, setHome],
          [game.away, away, setAway],
        ] as const).map(([team, value, set]) => (
          <label key={team.id} className="flex items-center gap-3">
            <TeamBadge team={team} size={32} />
            <span className="min-w-0 flex-1 truncate font-bold">{team.name}</span>
            <input aria-label={`Gols ${team.name}`} inputMode="numeric" type="number" min={0} max={99} value={value} onChange={(e) => set(e.target.value)} className={scoreInput} />
          </label>
        ))}
        <div className="mt-1 flex gap-2">
          {!finished && (
            <button type="button" disabled={busy} onClick={() => send("LIVE")} className="flex h-10 items-center gap-1.5 rounded-xl border border-border px-3 text-sm font-bold text-muted hover:text-foreground disabled:opacity-50">
              <Radio className="size-4" /> {game.status === "LIVE" ? "Atualizar placar" : "Ao vivo"}
            </button>
          )}
          {finished && (
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                if (confirm("Reabrir o jogo? Os pontos dele são zerados até você encerrar de novo.") && (await run(() => api(`/api/admin/games/${game.id}/result`, { method: "DELETE" })))) onDone();
              }}
              className="flex h-10 items-center gap-1.5 rounded-xl border border-border px-3 text-sm font-bold text-muted hover:text-foreground disabled:opacity-50"
            >
              <RotateCcw className="size-4" /> Reabrir
            </button>
          )}
          <button type="submit" disabled={busy || !filled} className="ml-auto flex h-10 items-center gap-1.5 rounded-xl bg-whistle px-4 text-sm font-bold text-whistle-foreground disabled:opacity-45">
            <Flag className="size-4" /> {finished ? "Corrigir resultado" : "Encerrar jogo"}
          </button>
        </div>
      </form>
      <ErrorText>{error}</ErrorText>
    </div>
  );
}
