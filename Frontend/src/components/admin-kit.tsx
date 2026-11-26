"use client";

import { ArrowLeft, Camera, Lock } from "lucide-react";
import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import { useAuth } from "@/components/auth-provider";
import { Skeleton } from "@/components/ui";
import { api } from "@/lib/api";

/** Só deixa passar administradores. */
export function AdminGate({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  if (user === undefined) return <Skeleton className="h-40" />;
  if (!user || user.role !== "ADMIN") {
    return (
      <div className="flex flex-col items-center gap-3 pt-16 text-center text-muted">
        <Lock className="size-10" />
        <p>Esta área é só para administradores.</p>
        <Link href="/entrar" className="rounded-xl bg-whistle px-5 py-3 font-bold text-whistle-foreground">
          Entrar como admin
        </Link>
      </div>
    );
  }
  return <>{children}</>;
}

/** Cabeçalho das páginas do admin: volta para o painel e título. */
export function AdminHeader({ title, back = "/admin", backLabel = "Painel", aside }: { title: ReactNode; back?: string; backLabel?: string; aside?: ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      <Link href={back} className="flex w-fit items-center gap-1 text-sm font-semibold text-muted hover:text-foreground">
        <ArrowLeft className="size-4" /> {backLabel}
      </Link>
      <div className="flex items-end justify-between gap-3">
        <h1 className="min-w-0 font-display text-4xl font-black leading-none">{title}</h1>
        {aside}
      </div>
    </div>
  );
}

/** Executa ações e guarda a mensagem de erro para exibir. */
export function useRun() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function run(fn: () => Promise<unknown>) {
    setError("");
    setBusy(true);
    try {
      await fn();
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Algo deu errado");
      return false;
    } finally {
      setBusy(false);
    }
  }
  return { error, busy, run };
}

/** Botão de câmera que envia a imagem para `endpoint` (multipart, campo "file"). */
export function ImageUpload({ endpoint, onDone, label = "Trocar imagem" }: { endpoint: string; onDone: () => void; label?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const { error, run } = useRun();
  return (
    <>
      <button
        type="button"
        aria-label={label}
        title={error || label}
        onClick={() => ref.current?.click()}
        className={`grid size-9 place-items-center rounded-full ring-4 ring-surface ${error ? "bg-danger text-white" : "bg-whistle text-whistle-foreground"}`}
      >
        <Camera className="size-4" />
      </button>
      <input
        ref={ref}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          const body = new FormData();
          body.append("file", file);
          if (await run(() => api(endpoint, { method: "POST", body }))) onDone();
        }}
      />
    </>
  );
}
