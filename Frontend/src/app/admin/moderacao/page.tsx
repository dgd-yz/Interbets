"use client";

import { Check, EyeOff } from "lucide-react";
import Link from "next/link";
import useSWR from "swr";
import { AdminGate, AdminHeader, useRun } from "@/components/admin-kit";
import { Empty, ErrorText, Panel } from "@/components/ui";
import { api } from "@/lib/api";
import { formatShort, reasonLabel, type ReportItem } from "@/lib/types";

export default function Moderation() {
  const { data, mutate } = useSWR<ReportItem[]>("/api/admin/reports", api);
  const { error, run } = useRun();

  const moderate = async (id: number, action: "HIDE" | "KEEP") => {
    if (await run(() => api(`/api/admin/comments/${id}/moderate`, { method: "POST", body: JSON.stringify({ action }) }))) mutate();
  };

  return (
    <AdminGate>
      <div className="flex flex-col gap-3">
        <AdminHeader title="Denúncias" />
        <ErrorText>{error}</ErrorText>
        {data?.length === 0 && <Empty>Nenhuma denúncia esperando revisão.</Empty>}
        {data?.map((r) => (
          <Panel key={r.commentId} className="flex flex-col gap-3 p-4">
            <div className="flex items-center justify-between gap-2 text-xs text-muted">
              <span className="truncate">
                {r.authorName} (@{r.authorUsername}) em{" "}
                <Link href={`/jogos/${r.gameId}`} className="text-primary">
                  {r.gameLabel}
                </Link>
              </span>
              <span className="shrink-0">{formatShort(r.latestAt)}</span>
            </div>
            <p className="whitespace-pre-wrap break-words">{r.body}</p>
            <p className="text-xs text-muted">
              {r.reports} {r.reports === 1 ? "denúncia" : "denúncias"}: {r.reasons.map((x) => reasonLabel[x]).join(", ")}
              {r.commentStatus === "HIDDEN" && ". Já está oculto"}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => moderate(r.commentId, "HIDE")} className="flex h-11 items-center justify-center gap-2 rounded-xl border border-danger/40 font-bold text-danger">
                <EyeOff className="size-5" /> Ocultar
              </button>
              <button type="button" onClick={() => moderate(r.commentId, "KEEP")} className="flex h-11 items-center justify-center gap-2 rounded-xl bg-whistle font-bold text-whistle-foreground">
                <Check className="size-5" /> Manter
              </button>
            </div>
          </Panel>
        ))}
      </div>
    </AdminGate>
  );
}
