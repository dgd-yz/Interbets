"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { AuthShell } from "@/components/auth-shell";
import { Button, ClassSelect, ErrorText, Field } from "@/components/ui";

export default function Cadastro() {
  const { register } = useAuth();
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      await register({
        name: String(d.get("name")),
        username: String(d.get("username")),
        password: String(d.get("password")),
        schoolClass: String(d.get("schoolClass") ?? ""),
        email: String(d.get("email") ?? ""),
      });
      router.replace("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível criar a conta");
      setBusy(false);
    }
  }

  return (
    <AuthShell title="Entra no time" subtitle="Crie sua conta para palpitar nos jogos do interclasse.">
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <Field label="Apelido" name="name" autoComplete="nickname" maxLength={60} required hint="Aparece no ranking. Pode ser como te chamam na escola." />
        <Field label="Usuário" name="username" autoComplete="username" autoCapitalize="none" maxLength={30} required hint="Letras, números, ponto ou _. Você usa para entrar." />
        <Field label="E-mail" name="email" type="email" autoComplete="email" maxLength={120} required />
        <Field label="Senha" name="password" type="password" autoComplete="new-password" minLength={6} required hint="Pelo menos 6 caracteres." />
        <ClassSelect name="schoolClass" defaultValue="" required />
        <ErrorText>{error}</ErrorText>
        <Button type="submit" variant="whistle" disabled={busy}>
          {busy ? "Criando…" : "Criar conta"}
        </Button>
        <p className="text-center text-sm text-muted">
          Já tem conta?{" "}
          <Link href="/entrar" className="font-bold text-primary">
            Entrar
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
