/** Turmas do colégio (código guardado no banco → nome exibido). */
export const SCHOOL_CLASSES = [
  { code: "1A", label: "1ª Série A" },
  { code: "1B", label: "1ª Série B" },
  { code: "2C", label: "2ª Série C" },
  { code: "2D", label: "2ª Série D" },
  { code: "3A", label: "3ª Série A" },
  { code: "3B", label: "3ª Série B" },
  { code: "EXTERNO", label: "Público externo" },
] as const;

export function classLabel(code: string | null | undefined): string {
  if (!code) return "—";
  return SCHOOL_CLASSES.find((c) => c.code === code)?.label ?? code;
}
