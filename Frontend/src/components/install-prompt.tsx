"use client";

import { Download, Share, SquarePlus, X } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

type InstallEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

type InstallState = {
  /** Falso quando o app já está instalado (aberto como aplicativo). */
  available: boolean;
  /** Abre o instalador do navegador ou, se não houver, as instruções. */
  install: () => void;
};

const InstallContext = createContext<InstallState | null>(null);
const SEEN_KEY = "ib_install_seen";

export function InstallProvider({ children }: { children: React.ReactNode }) {
  const [event, setEvent] = useState<InstallEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [open, setOpen] = useState(false);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setEvent(e as InstallEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setOpen(false);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);

    // Leituras do navegador adiadas para fora do render/efeito síncrono.
    const timer = window.setTimeout(() => {
      const standalone =
        window.matchMedia("(display-mode: standalone)").matches ||
        (navigator as Navigator & { standalone?: boolean }).standalone === true;
      if (standalone) {
        setInstalled(true);
        return;
      }
      setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
      // Convite ao entrar: uma vez por sessão do navegador.
      if (!sessionStorage.getItem(SEEN_KEY)) {
        sessionStorage.setItem(SEEN_KEY, "1");
        setOpen(true);
      }
    }, 1200);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const install = useCallback(async () => {
    if (!event) {
      setOpen(true); // sem instalador nativo: mostra o passo a passo
      return;
    }
    await event.prompt();
    const { outcome } = await event.userChoice;
    setEvent(null);
    if (outcome === "accepted") setInstalled(true);
    setOpen(false);
  }, [event]);

  return (
    <InstallContext.Provider value={{ available: !installed, install }}>
      {children}
      {!installed && <InstallDialog open={open} onClose={() => setOpen(false)} canPrompt={!!event} ios={ios} onInstall={install} />}
    </InstallContext.Provider>
  );
}

export function useInstall() {
  const ctx = useContext(InstallContext);
  if (!ctx) throw new Error("useInstall fora do InstallProvider");
  return ctx;
}

/** Botão fixo no cabeçalho, visível enquanto o app não estiver instalado. */
export function InstallButton() {
  const { available, install } = useInstall();
  if (!available) return null;
  return (
    <button
      type="button"
      onClick={install}
      className="flex h-10 items-center gap-1.5 rounded-xl bg-whistle px-3 text-sm font-bold text-whistle-foreground active:scale-95"
    >
      <Download className="size-4" aria-hidden /> Instalar
    </button>
  );
}

function InstallDialog({ open, onClose, canPrompt, ios, onInstall }: { open: boolean; onClose: () => void; canPrompt: boolean; ios: boolean; onInstall: () => void }) {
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
      aria-labelledby="install-title"
      className="m-auto w-[min(92vw,24rem)] rounded-3xl border border-border bg-surface p-0 text-foreground shadow-2xl backdrop:bg-black/60"
    >
      <div className="relative overflow-hidden rounded-t-3xl bg-pitch px-6 pb-6 pt-8 text-center text-white">
        <button type="button" onClick={onClose} aria-label="Fechar" className="absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-white/15 active:scale-95">
          <X className="size-5" />
        </button>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icon-192.png" alt="" width={72} height={72} className="mx-auto rounded-2xl shadow-lg" />
        <h2 id="install-title" className="mt-4 font-display text-3xl font-black">
          Instale o Interbets
        </h2>
        <p className="mt-1 text-sm text-white/85">Abra direto da tela inicial, como um app.</p>
      </div>

      <div className="flex flex-col gap-3 p-5">
        {canPrompt ? (
          <button type="button" onClick={onInstall} className="flex h-12 items-center justify-center gap-2 rounded-xl bg-whistle font-bold text-whistle-foreground active:scale-[0.98]">
            <Download className="size-5" /> Instalar agora
          </button>
        ) : ios ? (
          <ol className="flex flex-col gap-3 text-sm">
            <li className="flex items-center gap-3">
              <Share className="size-5 shrink-0 text-primary" /> Toque em <b>Compartilhar</b>
            </li>
            <li className="flex items-center gap-3">
              <SquarePlus className="size-5 shrink-0 text-primary" /> Escolha <b>Adicionar à Tela de Início</b>
            </li>
          </ol>
        ) : (
          <p className="text-sm text-muted">No menu do navegador, escolha <b className="text-foreground">Instalar app</b> ou <b className="text-foreground">Adicionar à tela inicial</b>.</p>
        )}
        <button type="button" onClick={onClose} className="h-11 rounded-xl text-sm font-semibold text-muted active:scale-[0.98]">
          Agora não
        </button>
      </div>
    </dialog>
  );
}
