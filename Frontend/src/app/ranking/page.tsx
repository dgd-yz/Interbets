"use client";

import { Medal } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import useSWR from "swr";
import { useAuth } from "@/components/auth-provider";
import { Button, Empty, PageTitle, Panel, Skeleton, Tabs, UserAvatar } from "@/components/ui";
import { api } from "@/lib/api";
import { classLabel } from "@/lib/classes";
import type { Tournament } from "@/lib/types";

type Row = {
  position: number;
  userId: number;
  name: string;
  username: string;
  avatarUrl: string | null;
  schoolClass: string | null;
  points: number;
  exactHits: number;
  outcomeHits: number;
  misses: number;
};
type RankingPage = { items: Row[]; total: number; me: Row | null };
type ClassRow = { position: number; schoolClass: string; members: number; points: number; average: number };

const filterSelect = "h-10 min-w-0 flex-1 rounded-xl border border-border bg-surface px-3 text-sm font-semibold outline-none focus:border-primary";

/** Pódio: 2º, 1º e 3º lado a lado, com o primeiro no painel de placar. */
function Podium({ rows, meId }: { rows: Row[]; meId: number }) {
  const order = [rows[1], rows[0], rows[2]].filter(Boolean) as Row[];
  const height = (p: number) => (p === 1 ? "h-36" : p === 2 ? "h-28" : "h-24");
  return (
    <div className="grid grid-cols-3 items-end gap-2">
      {order.map((r) => (
        <div key={r.userId} className="flex min-w-0 flex-col items-center gap-2 text-center">
          <UserAvatar name={r.name} url={r.avatarUrl} size={r.position === 1 ? 64 : 52} />
          <span className={`w-full truncate text-sm font-bold ${r.userId === meId ? "text-primary" : ""}`}>{r.name}</span>
          <div
            className={`flex w-full flex-col items-center justify-start gap-1 rounded-t-2xl pt-3 ${height(r.position)} ${
              r.position === 1 ? "bg-pitch text-white ring-2 ring-inset ring-whistle/70" : "bg-surface-2"
            }`}
          >
            <span className={`font-display text-4xl font-black leading-none ${r.position === 1 ? "text-whistle" : ""}`}>{r.position}º</span>
            <span className="tabular text-sm font-bold opacity-80">{r.points} pts</span>
          </div>
        </div>
      ))}
    </div>
  );
}

function RankRow({ r, mine }: { r: Row; mine: boolean }) {
  return (
    <li className={`flex items-center gap-3 px-4 py-3 ${mine ? "bg-accent" : ""}`}>
      <span className="tabular w-8 text-center font-display text-2xl font-bold text-muted">{r.position}</span>
      <UserAvatar name={r.name} url={r.avatarUrl} size={38} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">
          {r.name}
          {mine && <span className="ml-1.5 text-xs font-bold text-primary">você</span>}
        </p>
        <p className="truncate text-xs text-muted">
          {classLabel(r.schoolClass)}, {r.exactHits} {r.exactHits === 1 ? "placar cravado" : "placares cravados"}
        </p>
      </div>
      <span className="tabular font-display text-2xl font-black">{r.points}</span>
    </li>
  );
}

export default function Ranking() {
  const { user } = useAuth();
  const [tab, setTab] = useState<"alunos" | "turmas">("alunos");
  const [tournamentId, setTournamentId] = useState("");
  const [schoolClass, setSchoolClass] = useState("");
  const [size, setSize] = useState(20);

  const logged = !!user;
  const { data: tournaments } = useSWR<Tournament[]>(logged ? "/api/tournaments" : null, api);
  const { data: classNames } = useSWR<string[]>(logged ? "/api/ranking/classes" : null, api);

  const params = new URLSearchParams();
  if (tournamentId) params.set("tournamentId", tournamentId);
  const classParams = new URLSearchParams(params);
  if (schoolClass) params.set("schoolClass", schoolClass);
  params.set("size", String(size));

  const { data } = useSWR<RankingPage>(logged && tab === "alunos" ? `/api/ranking?${params}` : null, api, { keepPreviousData: true });
  const { data: classes } = useSWR<ClassRow[]>(logged && tab === "turmas" ? `/api/ranking/by-class?${classParams}` : null, api, { keepPreviousData: true });

  if (user === undefined) return <Skeleton className="h-40" />;
  if (user === null) {
    return (
      <Empty action={<Link href="/entrar" className="rounded-xl bg-whistle px-5 py-3 font-bold text-whistle-foreground">Entrar</Link>}>
        Entre para ver o ranking da escola.
      </Empty>
    );
  }

  const items = data?.items ?? [];
  const podium = items.slice(0, 3).length === 3 && items[0].position === 1 ? items.slice(0, 3) : [];
  const list = podium.length ? items.slice(3) : items;
  const meOutside = data?.me && !items.some((r) => r.userId === data.me!.userId);

  return (
    <div className="flex flex-col gap-5">
      <PageTitle>Ranking</PageTitle>
      <Tabs tabs={[{ id: "alunos", label: "Alunos" }, { id: "turmas", label: "Turmas" }]} value={tab} onChange={setTab} />

      <div className="flex gap-2">
        <select aria-label="Torneio" className={filterSelect} value={tournamentId} onChange={(e) => { setTournamentId(e.target.value); setSize(20); }}>
          <option value="">Todos os torneios</option>
          {tournaments?.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
        {tab === "alunos" && (
          <select aria-label="Turma" className={filterSelect} value={schoolClass} onChange={(e) => { setSchoolClass(e.target.value); setSize(20); }}>
            <option value="">Todas as turmas</option>
            {classNames?.map((c) => (
              <option key={c} value={c}>
                {classLabel(c)}
              </option>
            ))}
          </select>
        )}
      </div>

      {tab === "alunos" && (
        <>
          {!data && <Skeleton className="h-60" />}
          {data && items.length === 0 && <Empty icon={<Medal className="size-10" />}>Ninguém pontuou neste filtro ainda.</Empty>}
          {podium.length > 0 && <Podium rows={podium} meId={user.id} />}
          {list.length > 0 && (
            <Panel className="overflow-hidden">
              <ol className="divide-y divide-border">
                {list.map((r) => (
                  <RankRow key={r.userId} r={r} mine={r.userId === user.id} />
                ))}
              </ol>
            </Panel>
          )}
          {data && items.length < data.total && (
            <Button variant="ghost" onClick={() => setSize(size + 20)}>
              Ver mais
            </Button>
          )}
          {meOutside && data?.me && (
            <div className="sticky bottom-24 overflow-hidden rounded-2xl border-2 border-primary bg-surface">
              <ol>
                <RankRow r={data.me} mine />
              </ol>
            </div>
          )}
        </>
      )}

      {tab === "turmas" && (
        <>
          <p className="text-sm text-muted">Média de pontos por aluno, para turmas de tamanhos diferentes competirem igual.</p>
          {!classes && <Skeleton className="h-60" />}
          {classes?.length === 0 && <Empty>Nenhuma turma pontuou ainda.</Empty>}
          {classes && classes.length > 0 && (
            <Panel className="overflow-hidden">
              <ol className="divide-y divide-border">
                {classes.map((c) => (
                  <li key={c.schoolClass} className={`flex items-center gap-3 px-4 py-3.5 ${c.position === 1 ? "bg-pitch text-white" : ""}`}>
                    <span className={`tabular w-8 text-center font-display text-2xl font-bold ${c.position === 1 ? "text-whistle" : "text-muted"}`}>{c.position}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold">{classLabel(c.schoolClass)}</p>
                      <p className={`text-xs ${c.position === 1 ? "text-white/70" : "text-muted"}`}>
                        {c.members} {c.members === 1 ? "aluno" : "alunos"}, {c.points} pts no total
                      </p>
                    </div>
                    <span className="tabular font-display text-3xl font-black">{c.average.toFixed(1)}</span>
                  </li>
                ))}
              </ol>
            </Panel>
          )}
        </>
      )}
    </div>
  );
}
