"use client";

import { Ban, MicOff, Search, ShieldCheck } from "lucide-react";
import { useState } from "react";
import useSWR from "swr";
import { AdminGate, AdminHeader, useRun } from "@/components/admin-kit";
import { Empty, ErrorText, Panel, UserAvatar } from "@/components/ui";
import { api } from "@/lib/api";
import { classLabel } from "@/lib/classes";
import { formatShort, type AdminUser } from "@/lib/types";

export default function AdminUsers() {
  const [q, setQ] = useState("");
  const { data, mutate } = useSWR<AdminUser[]>(`/api/admin/users?q=${encodeURIComponent(q)}`, api, { keepPreviousData: true });

  return (
    <AdminGate>
      <div className="flex flex-col gap-3">
        <AdminHeader title="Usuários" />
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setQ(String(new FormData(e.currentTarget).get("q") ?? ""));
          }}
          className="relative"
        >
          <Search className="pointer-events-none absolute left-3 top-3.5 size-5 text-muted" />
          <input
            name="q"
            defaultValue={q}
            placeholder="Buscar"
            aria-label="Buscar usuário"
            className="h-12 w-full rounded-xl border border-border bg-surface pl-10 pr-3 text-base outline-none focus:border-primary"
          />
        </form>
        {data?.length === 0 && <Empty>Nenhum usuário</Empty>}
        {data?.map((u) => (
          <UserRow key={u.id} u={u} onChanged={() => mutate()} />
        ))}
      </div>
    </AdminGate>
  );
}

function UserRow({ u, onChanged }: { u: AdminUser; onChanged: () => void }) {
  // Relógio lido uma vez ao montar (esta linha só existe depois que os dados chegam).
  const [now] = useState(() => Date.now());
  const { error, run } = useRun();
  const muted = u.mutedUntil !== null && new Date(u.mutedUntil).getTime() > now;
  const btn = "flex h-10 flex-1 items-center justify-center gap-1 rounded-xl border border-border text-sm font-semibold";

  return (
    <Panel className="flex flex-col gap-3 p-3">
      <div className="flex items-center gap-3">
        <UserAvatar name={u.name} url={null} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{u.name}</p>
          <p className="truncate text-xs text-muted">
            @{u.username}
            {u.schoolClass ? `, ${classLabel(u.schoolClass)}` : ""}
          </p>
        </div>
        {u.role === "ADMIN" && (
          <span className="flex items-center gap-1 rounded-full bg-accent px-2 py-1 text-xs font-semibold text-primary">
            <ShieldCheck className="size-4" /> Admin
          </span>
        )}
        {u.banned && <span className="rounded-full bg-danger px-2 py-1 text-xs font-bold text-white">Bloqueado</span>}
        {muted && <span className="rounded-full bg-border px-2 py-1 text-xs text-muted">Silenciado até {formatShort(u.mutedUntil!)}</span>}
      </div>
      {u.role !== "ADMIN" && (
        <div className="flex gap-2">
          <button
            type="button"
            className={btn}
            onClick={async () => {
              if (await run(() => api(`/api/admin/users/${u.id}/mute`, { method: "POST", body: JSON.stringify({ hours: muted ? 0 : 24 }) }))) onChanged();
            }}
          >
            <MicOff className="size-4" /> {muted ? "Liberar" : "Silenciar 24h"}
          </button>
          <button
            type="button"
            className={`${btn} ${u.banned ? "" : "!border-danger/40 text-danger"}`}
            onClick={async () => {
              if ((u.banned || confirm(`Bloquear ${u.name}?`)) && (await run(() => api(`/api/admin/users/${u.id}/ban`, { method: "POST", body: JSON.stringify({ banned: !u.banned }) })))) onChanged();
            }}
          >
            <Ban className="size-4" /> {u.banned ? "Desbloquear" : "Bloquear"}
          </button>
        </div>
      )}
      <ErrorText>{error}</ErrorText>
    </Panel>
  );
}
