import { Download, Share, SquarePlus, X } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

const DISMISS_KEY = "chococeres-install-dismissed";

/** Aviso para instalar la app de la tienda: botón directo en Android/PC y guía en iPhone. */
export function InstallPrompt({ raised }: { raised?: boolean }) {
  const [deferred, setDeferred] = useState<InstallEvent | null>(null);
  const [isIos, setIsIos] = useState(false);
  const [open, setOpen] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (standalone || localStorage.getItem(DISMISS_KEY)) return;
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    setIsIos(ios);
    const onPrompt = (e: Event) => { e.preventDefault(); setDeferred(e as InstallEvent); setOpen(true); };
    const onInstalled = () => { setOpen(false); localStorage.setItem(DISMISS_KEY, "1"); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    const t = ios ? window.setTimeout(() => setOpen(true), 2500) : undefined;
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
      if (t) window.clearTimeout(t);
    };
  }, []);

  if (!open) return null;

  const dismiss = () => { setOpen(false); localStorage.setItem(DISMISS_KEY, "1"); };
  const install = async () => {
    if (deferred) {
      await deferred.prompt();
      const { outcome } = await deferred.userChoice;
      setDeferred(null);
      if (outcome === "accepted") dismiss(); else setOpen(false);
    } else {
      setShowGuide(true);
    }
  };

  return (
    <div className={`fixed inset-x-3 z-50 mx-auto max-w-md ${raised ? "bottom-24 lg:bottom-4" : "bottom-4"}`} role="dialog" aria-label="Instalar la app de Chococeres">
      <div className="rounded-3xl border bg-card p-4 shadow-card">
        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3">
          <img src="/api/public/app-icon/store" alt="" className="size-12 shrink-0 rounded-2xl" />
          <div className="min-w-0">
            <p className="font-display font-semibold text-chocolate">Instala la app de Chococeres</p>
            <p className="text-sm text-muted-foreground">Tenla en tu pantalla de inicio y pide más rápido.</p>
          </div>
          <button type="button" onClick={dismiss} aria-label="Cerrar" className="shrink-0 rounded-full p-1 text-muted-foreground hover:bg-muted">
            <X className="size-4" />
          </button>
        </div>
        {showGuide ? (
          <ol className="mt-3 space-y-2 rounded-2xl bg-secondary/60 p-3 text-sm text-chocolate">
            <li className="flex items-center gap-2">1. Toca <Share className="size-4 shrink-0" /> <b>Compartir</b> en Safari.</li>
            <li className="flex items-center gap-2">2. Elige <SquarePlus className="size-4 shrink-0" /> <b>Agregar a inicio</b>.</li>
            <li>3. Pulsa <b>Agregar</b> y listo.</li>
          </ol>
        ) : (
          <div className="mt-3 flex gap-2">
            <Button type="button" className="flex-1" onClick={install}>
              <Download /> {isIos && !deferred ? "Ver cómo instalar" : "Instalar app"}
            </Button>
            <Button type="button" variant="ghost" onClick={dismiss}>Ahora no</Button>
          </div>
        )}
      </div>
    </div>
  );
}
