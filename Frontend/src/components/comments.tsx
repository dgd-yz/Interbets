"use client";

import { CornerDownRight, Flag, Send, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import useSWR from "swr";
import { useRun } from "@/components/admin-kit";
import { useAuth } from "@/components/auth-provider";
import { Button, Empty, ErrorText, UserAvatar } from "@/components/ui";
import { api } from "@/lib/api";
import { classLabel } from "@/lib/classes";
import { formatShort, reasonLabel, type CommentItem, type ReportReason } from "@/lib/types";

const placeholder = { HIDDEN: "Comentário ocultado pela moderação", DELETED: "Comentário apagado" } as const;

/** Comentários de um jogo, com respostas, denúncia e exclusão. */
export function Comments({ gameId }: { gameId: number }) {
  const { user } = useAuth();
  const key = `/api/games/${gameId}/comments`;
  const { data, mutate } = useSWR<CommentItem[]>(user ? key : null, api);
  const [replyTo, setReplyTo] = useState<CommentItem | null>(null);
  const [text, setText] = useState("");
  const { error, run } = useRun();

  if (!user) {
    return (
      <Link href="/entrar" className="block py-4 text-center text-sm font-semibold text-primary">
        Entre para ver os comentários
      </Link>
    );
  }

  const roots = (data ?? []).filter((c) => c.parentId === null);
  const repliesOf = (id: number) => (data ?? []).filter((c) => c.parentId === id);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const body = { body: text, parentId: replyTo?.id ?? null };
    if (await run(() => api(key, { method: "POST", body: JSON.stringify(body) }))) {
      setText("");
      setReplyTo(null);
      mutate();
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <form onSubmit={send} className="flex flex-col gap-2">
        {replyTo && (
          <p className="flex items-center gap-2 text-xs text-muted">
            <CornerDownRight className="size-4" /> Respondendo a {replyTo.userName}
            <button type="button" aria-label="Cancelar resposta" onClick={() => setReplyTo(null)}>
              <X className="size-4" />
            </button>
          </p>
        )}
        <div className="flex items-end gap-2">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={500}
            rows={2}
            placeholder="Manda a resenha…"
            aria-label="Comentário"
            className="min-h-12 flex-1 resize-none rounded-2xl border border-border bg-surface px-4 py-3 text-base outline-none focus:border-primary focus:ring-2 focus:ring-primary/30"
          />
          <Button type="submit" aria-label="Enviar" disabled={!text.trim()} className="!h-12 !px-4">
            <Send className="size-5" />
          </Button>
        </div>
        <ErrorText>{error}</ErrorText>
      </form>

      {data?.length === 0 && <Empty>Ninguém comentou ainda. Comece a resenha.</Empty>}
      {roots.map((c) => (
        <div key={c.id} className="flex flex-col gap-2">
          <CommentRow c={c} onReply={() => setReplyTo(c)} onChanged={() => mutate()} />
          {repliesOf(c.id).map((r) => (
            <div key={r.id} className="ml-8 border-l border-border pl-3">
              <CommentRow c={r} onReply={() => setReplyTo(c)} onChanged={() => mutate()} />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function CommentRow({ c, onReply, onChanged }: { c: CommentItem; onReply: () => void; onChanged: () => void }) {
  const { user } = useAuth();
  const [reporting, setReporting] = useState(false);
  const { error, run } = useRun();
  const isAdmin = user?.role === "ADMIN";
  const visible = c.status === "VISIBLE";
  const canDelete = c.status !== "DELETED" && (c.mine || isAdmin);
  const action = "flex items-center gap-1 text-xs text-muted active:scale-95";

  return (
    <div className="flex gap-2">
      <UserAvatar name={c.userName} url={c.avatarUrl} size={34} />
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
          <span className="font-semibold">{c.userName}</span>
          {c.schoolClass && <span className="text-xs text-muted">{classLabel(c.schoolClass)}</span>}
          <span className="text-xs text-muted">{formatShort(c.createdAt)}</span>
        </p>
        {c.body !== null ? (
          <p className={`whitespace-pre-wrap break-words text-sm ${visible ? "" : "italic text-muted"}`}>
            {c.body}
            {!visible && <span className="ml-2 text-xs">({placeholder[c.status as "HIDDEN" | "DELETED"]})</span>}
          </p>
        ) : (
          <p className="text-sm italic text-muted">{placeholder[c.status as "HIDDEN" | "DELETED"]}</p>
        )}

        {visible && (
          <div className="mt-1 flex items-center gap-4">
            <button type="button" onClick={onReply} className={action}>
              <CornerDownRight className="size-4" /> Responder
            </button>
            {!c.mine && (c.reported ? (
              <span className="text-xs text-muted">Denunciado</span>
            ) : (
              <button type="button" onClick={() => setReporting(!reporting)} className={action}>
                <Flag className="size-4" /> Denunciar
              </button>
            ))}
            {canDelete && (
              <button
                type="button"
                onClick={async () => {
                  if (confirm("Apagar este comentário?") && (await run(() => api(`/api/comments/${c.id}`, { method: "DELETE" })))) onChanged();
                }}
                className={action}
              >
                <Trash2 className="size-4" /> Apagar
              </button>
            )}
          </div>
        )}

        {reporting && (
          <form
            className="mt-2 flex items-center gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              const reason = String(new FormData(e.currentTarget).get("reason"));
              if (await run(() => api(`/api/comments/${c.id}/report`, { method: "POST", body: JSON.stringify({ reason }) }))) {
                setReporting(false);
                onChanged();
              }
            }}
          >
            <select name="reason" aria-label="Motivo" className="h-10 flex-1 rounded-lg border border-border bg-surface px-2 text-sm">
              {(Object.keys(reasonLabel) as ReportReason[]).map((r) => (
                <option key={r} value={r}>
                  {reasonLabel[r]}
                </option>
              ))}
            </select>
            <button type="submit" className="h-10 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground">
              Enviar
            </button>
          </form>
        )}
        <ErrorText>{error}</ErrorText>
      </div>
    </div>
  );
}
