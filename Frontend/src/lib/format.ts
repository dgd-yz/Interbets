const TZ = "America/Sao_Paulo";

function dayKey(d: Date) {
  return d.toLocaleDateString("en-CA", { timeZone: TZ });
}

/** "Hoje", "Amanhã", "Ontem" ou "qua, 26 nov". `now` vem de quem chama (render puro). */
export function dayLabel(iso: string, now: number) {
  const d = new Date(iso);
  const today = new Date(now);
  const diff = Math.round((Date.parse(dayKey(d)) - Date.parse(dayKey(today))) / 86_400_000);
  if (diff === 0) return "Hoje";
  if (diff === 1) return "Amanhã";
  if (diff === -1) return "Ontem";
  return d.toLocaleDateString("pt-BR", { timeZone: TZ, weekday: "short", day: "numeric", month: "short" }).replace(".", "");
}

export function timeLabel(iso: string) {
  return new Date(iso).toLocaleTimeString("pt-BR", { timeZone: TZ, hour: "2-digit", minute: "2-digit" });
}

export function dateLabel(iso: string) {
  return new Date(iso).toLocaleDateString("pt-BR", { timeZone: TZ, day: "numeric", month: "short", year: "numeric" }).replace(".", "");
}

/** Chave de agrupamento por dia (fuso de Brasília). */
export function dayGroupKey(iso: string) {
  return dayKey(new Date(iso));
}

/** "em 2h 15min", "em 3 dias" ou "agora". */
export function countdown(iso: string, now: number) {
  const ms = new Date(iso).getTime() - now;
  if (ms <= 0) return "agora";
  const min = Math.floor(ms / 60_000);
  if (min < 60) return `em ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `em ${h}h ${String(min % 60).padStart(2, "0")}min`;
  const days = Math.round(h / 24);
  return days === 1 ? "amanhã" : `em ${days} dias`;
}

/** Iniciais para escudos e avatares sem imagem. */
export function initials(name: string) {
  const clean = name.replace(/ª|º/g, "").replace(/série/i, "").trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
