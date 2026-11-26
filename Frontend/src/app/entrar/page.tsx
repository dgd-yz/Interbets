"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { AuthShell } from "@/components/auth-shell";
import { Button, ErrorText, Field } from "@/components/ui";

export default function Entrar() {
  const { login } = useAuth();
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      const u = await login(String(data.get("login")), String(data.get("password")));
      router.replace(u.role === "ADMIN" ? "/admin" : "/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível entrar");
      setBusy(false);
    }
  }

  return (
    <AuthShell title="Bora pro jogo" subtitle="Entre para palpitar e acompanhar o ranking.">
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <Field label="Usuário ou e-mail" name="login" autoComplete="username" autoCapitalize="none" required />
        <Field label="Senha" name="password" type="password" autoComplete="current-password" required />
        <ErrorText>{error}</ErrorText>
        <Button type="submit" variant="whistle" disabled={busy}>
          {busy ? "Entrando…" : "Entrar"}
        </Button>
        <p className="text-center text-sm text-muted">
          Primeira vez?{" "}
          <Link href="/cadastro" className="font-bold text-primary">
            Criar conta
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
