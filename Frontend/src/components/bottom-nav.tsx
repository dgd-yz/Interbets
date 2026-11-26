"use client";

import { Home, Medal, Shield, Target, Trophy, User } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/components/auth-provider";
import { pendingGames, useFeed } from "@/components/feed";
import type { GameView, PredictionItem } from "@/lib/types";
import { useNow } from "@/lib/use-now";

const items = [
  { href: "/", label: "Início", icon: Home },
  { href: "/torneios", label: "Torneios", icon: Trophy },
  { href: "/palpites", label: "Palpites", icon: Target },
  { href: "/ranking", label: "Ranking", icon: Medal },
  { href: "/perfil", label: "Perfil", icon: User },
];

function Count({ upcoming, mine }: { upcoming: GameView[]; mine: PredictionItem[] }) {
  const now = useNow(60_000);
  const n = pendingGames(upcoming, mine, now).length;
  if (n === 0) return null;
  return (
    <span aria-label={`${n} jogos sem palpite`} className="absolute -right-2.5 -top-1.5 grid min-w-5 place-items-center rounded-full bg-whistle px-1 font-display text-xs font-black leading-5 text-whistle-foreground">
      {n}
    </span>
  );
}

/** Aviso de jogos prestes a começar sem palpite (só depois que os dados chegam). */
function PendingBadge() {
  const { user, upcoming, mine } = useFeed();
  if (!user || user.role !== "USER" || !upcoming || !mine) return null;
  return <Count upcoming={upcoming} mine={mine} />;
}

export function BottomNav() {
  const pathname = usePathname();
  const { user } = useAuth();
  // Para o admin, a aba de palpites vira o atalho do painel.
  const nav = user?.role === "ADMIN" ? items.map((i) => (i.href === "/palpites" ? { href: "/admin", label: "Admin", icon: Shield } : i)) : items;
  return (
    <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
      <ul className="mx-auto flex max-w-xl">
        {nav.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`relative flex flex-col items-center gap-1 pb-2 pt-2.5 text-[11px] font-bold transition-colors ${active ? "text-primary" : "text-muted hover:text-foreground"}`}
              >
                {active && <span aria-hidden className="absolute inset-x-5 top-0 h-[3px] rounded-b-full bg-whistle" />}
                <span className="relative">
                  <Icon className="size-6" strokeWidth={active ? 2.4 : 2} />
                  {href === "/palpites" && <PendingBadge />}
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
