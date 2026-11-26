"use client";

import { X } from "lucide-react";
import { useEffect, useRef, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from "react";
import { SCHOOL_CLASSES } from "@/lib/classes";
import { initials } from "@/lib/format";
import type { Team } from "@/lib/types";

const control =
  "h-12 w-full rounded-xl border border-border bg-surface px-3.5 text-base text-foreground outline-none transition-colors placeholder:text-muted/70 focus:border-primary focus:ring-2 focus:ring-primary/25 disabled:opacity-60";

export function Field({ label, hint, ...props }: { label: string; hint?: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-semibold">
      {label}
      <input {...props} className={control} />
      {hint && <span className="text-xs font-normal text-muted">{hint}</span>}
    </label>
  );
}

export function Select({ label, children, ...props }: { label: string; children: ReactNode } & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-semibold">
      {label}
      <select {...props} className={control}>
        {children}
      </select>
    </label>
  );
}

/** Turma em lista fixa. `optional` adiciona a opção vazia. */
export function ClassSelect({ label = "Turma", optional = false, ...props }: { label?: string; optional?: boolean } & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <Select label={label} {...props}>
      {optional ? <option value="">Sem turma</option> : <option value="" disabled>Escolha a turma</option>}
      {SCHOOL_CLASSES.map((c) => (
        <option key={c.code} value={c.code}>
          {c.label}
        </option>
      ))}
    </Select>
  );
}

type Variant = "primary" | "whistle" | "ghost" | "danger" | "plain";
const variants: Record<Variant, string> = {
  primary: "bg-primary text-primary-foreground hover:bg-primary-strong",
  whistle: "bg-whistle text-whistle-foreground hover:brightness-95",
  ghost: "border border-border bg-surface text-foreground hover:bg-surface-2",
  danger: "border border-danger/40 bg-surface text-danger hover:bg-danger/5",
  plain: "text-muted hover:text-foreground",
};

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  ...props
}: { variant?: Variant; size?: "md" | "sm" } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const sz = size === "md" ? "h-12 px-5 text-base" : "h-10 px-3.5 text-sm";
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-xl font-bold transition active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 ${sz} ${variants[variant]} ${className}`}
    />
  );
}

export function IconButton({ label, className = "", ...props }: { label: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      {...props}
      className={`grid size-10 shrink-0 place-items-center rounded-xl text-muted transition hover:bg-surface-2 hover:text-foreground active:scale-95 ${className}`}
    />
  );
}

/** Painel neutro para agrupar conteúdo (sem sombra: a hierarquia vem do placar). */
export function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-border bg-surface ${className}`}>{children}</div>;
}

/** Título de página na fonte de placar. */
export function PageTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-3">
      <h1 className="font-display text-4xl font-extrabold leading-none tracking-tight">{children}</h1>
      {aside}
    </div>
  );
}

export function SectionTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="font-display text-2xl font-bold leading-none">{children}</h2>
      {aside}
    </div>
  );
}

export function ErrorText({ children }: { children?: string }) {
  return children ? (
    <p role="alert" className="text-sm font-medium text-danger">
      {children}
    </p>
  ) : null;
}

export function Empty({ icon, children, action }: { icon?: ReactNode; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border px-6 py-10 text-center text-muted">
      {icon}
      <p className="max-w-xs">{children}</p>
      {action}
    </div>
  );
}

export function Skeleton({ className = "h-32" }: { className?: string }) {
  return <div className={`animate-pulse rounded-2xl bg-surface-2 ${className}`} />;
}

/** Escudo do time: imagem enviada ou a cor da camisa com as iniciais. */
export function TeamBadge({ team, size = 40, className = "" }: { team: Pick<Team, "name" | "logoUrl" | "color">; size?: number; className?: string }) {
  const style = { width: size, height: size };
  if (team.logoUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={team.logoUrl} alt="" style={style} className={`shrink-0 rounded-[28%] object-cover ${className}`} />;
  }
  return (
    <span
      aria-hidden
      style={{ ...style, background: team.color ?? "var(--primary)", fontSize: size * 0.38 }}
      className={`grid shrink-0 place-items-center rounded-[28%] font-display font-extrabold text-white ${className}`}
    >
      {initials(team.name)}
    </span>
  );
}

export function UserAvatar({ name, url, size = 40 }: { name: string; url: string | null; size?: number }) {
  const style = { width: size, height: size };
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt="" style={style} className="shrink-0 rounded-full object-cover" />;
  }
  return (
    <span aria-hidden style={{ ...style, fontSize: size * 0.4 }} className="grid shrink-0 place-items-center rounded-full bg-accent font-display font-bold text-primary">
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}

/** Abas segmentadas; a aba ativa ganha a linha amarela de quadra. */
export function Tabs<T extends string>({ tabs, value, onChange, className = "" }: { tabs: { id: T; label: string; badge?: number }[]; value: T; onChange: (v: T) => void; className?: string }) {
  return (
    <div role="tablist" className={`flex gap-1 overflow-x-auto border-b border-border [scrollbar-width:none] ${className}`}>
      {tabs.map((t) => {
        const active = t.id === value;
        return (
          <button
            key={t.id}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(t.id)}
            className={`relative flex shrink-0 items-center gap-1.5 px-3 pb-3 pt-1 text-sm font-bold transition-colors ${active ? "text-foreground" : "text-muted hover:text-foreground"}`}
          >
            {t.label}
            {!!t.badge && <span className="rounded-full bg-whistle px-1.5 text-[11px] leading-5 text-whistle-foreground">{t.badge}</span>}
            {active && <span className="absolute inset-x-2 -bottom-px h-[3px] rounded-full bg-whistle" />}
          </button>
        );
      })}
    </div>
  );
}

/** Folha (bottom sheet no celular, janela no computador) para formulários curtos. */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-label={title}
      className="mb-0 mt-auto w-full max-w-none rounded-t-3xl border border-border bg-surface p-0 text-foreground backdrop:bg-black/55 sm:m-auto sm:max-w-lg sm:rounded-3xl"
    >
      <div className="flex max-h-[85dvh] flex-col">
        <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
          <h2 className="font-display text-2xl font-bold">{title}</h2>
          <IconButton label="Fechar" onClick={onClose}>
            <X className="size-5" />
          </IconButton>
        </div>
        <div className="overflow-y-auto px-5 py-5">{children}</div>
      </div>
    </dialog>
  );
}

/** Seletor de cor de camisa. */
export function ColorPicker({ name, value, onChange, colors }: { name: string; value: string; onChange: (c: string) => void; colors: string[] }) {
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 text-sm font-semibold">Cor da camisa</legend>
      <input type="hidden" name={name} value={value} />
      <div className="flex flex-wrap gap-2">
        {colors.map((c) => (
          <button
            key={c}
            type="button"
            aria-label={`Cor ${c}`}
            aria-pressed={value === c}
            onClick={() => onChange(c)}
            style={{ background: c }}
            className={`size-9 rounded-full ring-offset-2 ring-offset-surface transition ${value === c ? "ring-2 ring-foreground" : ""}`}
          />
        ))}
      </div>
    </fieldset>
  );
}
