import { api } from "@/lib/api";
import type { Tournament, TournamentStatus } from "@/lib/types";

export type Reload = () => void;

/** Atualiza dados do torneio mantendo os campos que não mudaram (a API pede todos). */
export function saveTournament(t: Tournament, patch: Partial<{ name: string; sport: string; status: TournamentStatus; startDate: string | null; endDate: string | null; predictionsCloseAt: string | null }>) {
  const body = {
    name: t.name,
    sport: t.sport,
    status: t.status,
    startDate: t.startDate,
    endDate: t.endDate,
    predictionsCloseAt: t.predictionsCloseAt,
    ...patch,
  };
  return api(`/api/admin/tournaments/${t.id}`, { method: "PUT", body: JSON.stringify(body) });
}

/** ISO (UTC) → valor de <input type="datetime-local"> no fuso local. */
export function toLocalInput(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function nextKickoffInput(lastIso?: string) {
  const d = lastIso ? new Date(new Date(lastIso).getTime() + 24 * 3_600_000) : new Date(Date.now() + 24 * 3_600_000);
  if (!lastIso) d.setHours(13, 0, 0, 0);
  return toLocalInput(d.toISOString());
}
