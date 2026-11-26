"use client";

import { useState } from "react";
import { useRun } from "@/components/admin-kit";
import { Button, ClassSelect, ColorPicker, ErrorText, Field, TeamBadge } from "@/components/ui";
import { api } from "@/lib/api";
import { TEAM_COLORS, type Team } from "@/lib/types";

/** Criar ou editar um time: nome, turma e cor da camisa, com prévia do escudo. */
export function TeamForm({ team, onSaved, submitLabel }: { team?: Team; onSaved: (t: Team) => void; submitLabel?: string }) {
  const [name, setName] = useState(team?.name ?? "");
  const [color, setColor] = useState(team?.color ?? TEAM_COLORS[0]);
  const { error, busy, run } = useRun();

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const d = new FormData(form);
        const body = JSON.stringify({ name: d.get("name"), schoolClass: d.get("schoolClass"), color });
        let saved: Team | null = null;
        const ok = await run(async () => {
          saved = await api<Team>(team ? `/api/admin/teams/${team.id}` : "/api/admin/teams", { method: team ? "PUT" : "POST", body });
        });
        if (ok && saved) {
          if (!team) {
            form.reset();
            setName("");
          }
          onSaved(saved);
        }
      }}
    >
      <div className="flex items-center gap-3">
        <TeamBadge team={{ name: name || "?", logoUrl: team?.logoUrl ?? null, color }} size={56} />
        <div className="flex-1">
          <Field label="Nome do time" name="name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={60} placeholder="Ex.: 2ª Série C" />
        </div>
      </div>
      <ClassSelect name="schoolClass" optional defaultValue={team?.schoolClass ?? ""} />
      <ColorPicker name="color" value={color} onChange={setColor} colors={TEAM_COLORS} />
      <ErrorText>{error}</ErrorText>
      <Button type="submit" disabled={busy}>
        {submitLabel ?? (team ? "Salvar time" : "Criar time")}
      </Button>
    </form>
  );
}
