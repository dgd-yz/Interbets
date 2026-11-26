"use client";

import { MapPin } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { TeamBadge } from "@/components/ui";
import { dayLabel, timeLabel } from "@/lib/format";
import type { Game, Team } from "@/lib/types";
import { useNow } from "@/lib/use-now";

export function LivePill() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-danger px-2.5 py-0.5 text-xs font-bold text-white">
      <span className="size-1.5 animate-live rounded-full bg-white" /> Ao vivo
    </span>
  );
}

function Side({ team, align, size }: { team: Team; align: "left" | "right"; size: "md" | "lg" }) {
  const badge = size === "lg" ? 64 : 44;
  return (
    <div className={`flex min-w-0 flex-col gap-2 ${align === "right" ? "items-end text-right" : "items-start"}`}>
      <TeamBadge team={team} size={badge} className="ring-2 ring-white/10" />
      <span className={`line-clamp-2 font-bold leading-tight ${size === "lg" ? "text-base" : "text-sm"}`}>{team.name}</span>
    </div>
  );
}

/**
 * Placar no estilo do painel do ginásio: fundo verde-escuro, as cores das camisas
 * nas bordas e números grandes na fonte de placar.
 */
export function Scoreboard({ game, size = "md", meta, className = "" }: { game: Game; size?: "md" | "lg"; meta?: ReactNode; className?: string }) {
  const now = useNow();
  const showScore = game.status !== "SCHEDULED" && game.homeScore != null && game.awayScore != null;
  const big = size === "lg";
  return (
    <div className={`relative isolate overflow-hidden bg-pitch text-white ${className}`}>
      <span aria-hidden className="absolute inset-y-0 left-0 w-1.5" style={{ background: game.home.color ?? "var(--primary)" }} />
      <span aria-hidden className="absolute inset-y-0 right-0 w-1.5" style={{ background: game.away.color ?? "var(--primary)" }} />
      {/* círculo central da quadra, atrás do placar */}
      <span aria-hidden className={`absolute left-1/2 top-1/2 -z-10 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[0.07] ${big ? "size-40" : "size-28"}`} />

      <div className={`grid grid-cols-[1fr_auto_1fr] items-center gap-3 ${big ? "px-6 pb-4 pt-6" : "px-5 pb-3 pt-4"}`}>
        <Side team={game.home} align="left" size={size} />
        <div className="flex flex-col items-center gap-1">
          {showScore ? (
            <span className={`tabular font-display font-black leading-none ${big ? "text-6xl" : "text-5xl"}`}>
              {game.homeScore}
              <span className="mx-1.5 text-white/40">:</span>
              {game.awayScore}
            </span>
          ) : (
            <span className={`tabular font-display font-extrabold leading-none ${big ? "text-5xl" : "text-4xl"}`}>{timeLabel(game.kickoffAt)}</span>
          )}
          {game.status === "LIVE" ? (
            <LivePill />
          ) : (
            <span className="text-xs font-semibold text-white/65">{game.status === "FINISHED" ? "Encerrado" : dayLabel(game.kickoffAt, now)}</span>
          )}
        </div>
        <Side team={game.away} align="right" size={size} />
      </div>

      {(meta || game.venue) && (
        <div className={`flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-white/10 text-xs text-white/70 ${big ? "px-6 py-3" : "px-5 py-2.5"}`}>
          {meta}
          {game.venue && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3.5" aria-hidden /> {game.venue}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

/** Cartão de jogo: placar em cima e, embaixo, o que o aluno pode fazer (palpite). */
export function MatchCard({ game, href, meta, children, size }: { game: Game; href?: string; meta?: ReactNode; children?: ReactNode; size?: "md" | "lg" }) {
  const board = <Scoreboard game={game} meta={meta} size={size} />;
  return (
    <article className="overflow-hidden rounded-3xl border border-border bg-surface">
      {href ? (
        <Link href={href} className="block transition hover:brightness-110">
          {board}
        </Link>
      ) : (
        board
      )}
      {children && <div className="p-3">{children}</div>}
    </article>
  );
}

/** Linha compacta de jogo, para agendas e listas longas. */
export function MatchRow({ game, href, trailing, sub }: { game: Game; href: string; trailing?: ReactNode; sub?: ReactNode }) {
  const showScore = game.status !== "SCHEDULED" && game.homeScore != null;
  return (
    <Link href={href} className="flex items-center gap-3 px-4 py-3 transition hover:bg-surface-2">
      <div className="flex -space-x-2">
        <TeamBadge team={game.home} size={34} className="ring-2 ring-surface" />
        <TeamBadge team={game.away} size={34} className="ring-2 ring-surface" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">
          {game.home.name} <span className="font-normal text-muted">x</span> {game.away.name}
        </p>
        {sub && <div className="truncate text-xs text-muted">{sub}</div>}
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        {game.status === "LIVE" ? <LivePill /> : null}
        {showScore ? (
          <span className="tabular font-display text-2xl font-extrabold leading-none">
            {game.homeScore}:{game.awayScore}
          </span>
        ) : game.status === "SCHEDULED" ? (
          <span className="tabular font-display text-xl font-bold leading-none">{timeLabel(game.kickoffAt)}</span>
        ) : null}
        {trailing}
      </div>
    </Link>
  );
}
