import type { ReactNode } from "react";

/** Moldura das telas de entrar e criar conta: faixa de quadra no topo e o formulário embaixo. */
export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-6">
      <section className="relative isolate -mx-4 -mt-5 overflow-hidden bg-pitch px-6 pb-8 pt-10 text-white">
        <svg aria-hidden className="absolute inset-0 -z-10 h-full w-full text-white/[0.08]" viewBox="0 0 320 160" preserveAspectRatio="xMidYMid slice">
          <line x1="0" y1="140" x2="320" y2="140" stroke="currentColor" strokeWidth="2" />
          <circle cx="160" cy="140" r="46" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="M20 140 v-50 h60 v50 M300 140 v-50 h-60 v50" fill="none" stroke="currentColor" strokeWidth="2" />
        </svg>
        <h1 className="font-display text-5xl font-black leading-none">{title}</h1>
        <p className="mt-2 text-white/75">{subtitle}</p>
      </section>
      {children}
    </div>
  );
}
