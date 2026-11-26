"use client";

import { Camera, ChevronRight, LogOut, Shield } from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { Standing } from "@/components/standing";
import { Button, ClassSelect, Empty, Field, Panel, SectionTitle, Skeleton, UserAvatar } from "@/components/ui";
import { classLabel } from "@/lib/classes";

export default function Perfil() {
  const { user, logout, updateProfile, uploadAvatar } = useAuth();
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<{ text: string; error: boolean } | null>(null);

  if (user === undefined) return <Skeleton className="h-60" />;
  if (user === null) {
    return (
      <Empty
        action={
          <div className="flex gap-2">
            <Link href="/entrar" className="rounded-xl bg-whistle px-5 py-3 font-bold text-whistle-foreground">
              Entrar
            </Link>
            <Link href="/cadastro" className="rounded-xl border border-border px-5 py-3 font-bold">
              Criar conta
            </Link>
          </div>
        }
      >
        Entre para palpitar e aparecer no ranking.
      </Empty>
    );
  }

  async function run(fn: () => Promise<void>, ok: string) {
    try {
      await fn();
      setMsg({ text: ok, error: false });
    } catch (err) {
      setMsg({ text: err instanceof Error ? err.message : "Não foi possível salvar", error: true });
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex items-center gap-4">
        <div className="relative">
          <UserAvatar name={user.name} url={user.avatarUrl} size={84} />
          <button
            type="button"
            aria-label="Trocar foto"
            onClick={() => fileRef.current?.click()}
            className="absolute -bottom-1 -right-1 grid size-9 place-items-center rounded-full bg-whistle text-whistle-foreground ring-4 ring-background"
          >
            <Camera className="size-4" />
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) run(() => uploadAvatar(file), "Foto atualizada");
            }}
          />
        </div>
        <div className="min-w-0">
          <h1 className="truncate font-display text-4xl font-black leading-none">{user.name}</h1>
          <p className="mt-1.5 text-sm text-muted">
            @{user.username}
            {user.schoolClass && <span>, {classLabel(user.schoolClass)}</span>}
          </p>
        </div>
      </header>

      {user.role === "ADMIN" ? (
        <Link href="/admin" className="flex items-center gap-4 rounded-3xl bg-pitch p-5 text-white transition hover:brightness-110">
          <span className="grid size-12 place-items-center rounded-2xl bg-whistle text-whistle-foreground">
            <Shield className="size-6" />
          </span>
          <span className="flex-1">
            <span className="block font-display text-2xl font-extrabold leading-none">Painel do admin</span>
            <span className="text-sm text-white/70">Torneios, resultados e moderação</span>
          </span>
          <ChevronRight className="size-5 text-white/60" />
        </Link>
      ) : (
        <Standing />
      )}

      <section className="flex flex-col gap-3">
        <SectionTitle>Seus dados</SectionTitle>
        <Panel className="p-4">
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              const d = new FormData(e.currentTarget);
              run(() => updateProfile(String(d.get("name")), String(d.get("schoolClass") ?? "")), "Dados salvos");
            }}
          >
            <Field label="Apelido" name="name" defaultValue={user.name} maxLength={60} required hint="É o nome que aparece no ranking." />
            <ClassSelect name="schoolClass" defaultValue={user.schoolClass ?? ""} required />
            {msg && (
              <p role="status" className={`text-sm font-semibold ${msg.error ? "text-danger" : "text-primary"}`}>
                {msg.text}
              </p>
            )}
            <Button type="submit">Salvar dados</Button>
          </form>
        </Panel>
      </section>

      <Button variant="plain" onClick={() => logout()} className="self-center">
        <LogOut className="size-5" /> Sair da conta
      </Button>
    </div>
  );
}
