"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, type User } from "@/lib/api";

type RegisterInput = {
  name: string;
  username: string;
  password: string;
  email?: string;
  schoolClass?: string;
};

type AuthState = {
  /** undefined = carregando, null = visitante */
  user: User | null | undefined;
  login: (login: string, password: string) => Promise<User>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (name: string, schoolClass: string) => Promise<void>;
  uploadAvatar: (file: File) => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null | undefined>(undefined);

  useEffect(() => {
    api<User | undefined>("/api/auth/session")
      .then((u) => setUser(u ?? null))
      .catch(() => setUser(null));
  }, []);

  const login = useCallback(async (login: string, password: string) => {
    const u = await api<User>("/api/auth/login", { method: "POST", body: JSON.stringify({ login, password }) });
    setUser(u);
    return u;
  }, []);

  const register = useCallback(async (input: RegisterInput) => {
    setUser(await api<User>("/api/auth/register", { method: "POST", body: JSON.stringify(input) }));
  }, []);

  const logout = useCallback(async () => {
    await api("/api/auth/logout", { method: "POST" });
    setUser(null);
  }, []);

  const updateProfile = useCallback(async (name: string, schoolClass: string) => {
    setUser(await api<User>("/api/me", { method: "PATCH", body: JSON.stringify({ name, schoolClass }) }));
  }, []);

  const uploadAvatar = useCallback(async (file: File) => {
    const body = new FormData();
    body.append("file", file);
    setUser(await api<User>("/api/me/avatar", { method: "POST", body }));
  }, []);

  const value = useMemo(
    () => ({ user, login, register, logout, updateProfile, uploadAvatar }),
    [user, login, register, logout, updateProfile, uploadAvatar],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth fora do AuthProvider");
  return ctx;
}
