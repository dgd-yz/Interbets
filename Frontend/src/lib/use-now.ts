"use client";

import { useEffect, useState } from "react";

/**
 * Relógio para contagens regressivas. Só use em componentes montados depois que os
 * dados chegam (o valor inicial não pode ser lido durante o pré-render).
 */
export function useNow(intervalMs = 30_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(t);
  }, [intervalMs]);
  return now;
}
