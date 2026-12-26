"use client";

import { RefreshCw, X } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

export type InstallOutcome = "idle" | "prompting" | "accepted" | "dismissed" | "installed";

interface PwaInstallContextValue {
  canInstall: boolean;
  outcome: InstallOutcome;
  updateAvailable: boolean;
  triggerInstall: () => Promise<InstallOutcome>;
  applyUpdate: () => void;
}

const PwaInstallContext = createContext<PwaInstallContextValue | null>(null);

export function PwaInstallProvider({ children }: { children: ReactNode }) {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [outcome, setOutcome] = useState<InstallOutcome>("idle");
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);
  const [dismissUpdateBanner, setDismissUpdateBanner] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const onBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const onAppInstalled = () => {
      setDeferredPrompt(null);
      setOutcome("installed");
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", onAppInstalled);

    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .then((registration) => {
          if (registration.waiting) {
            setWaitingWorker(registration.waiting);
          }
          registration.addEventListener("updatefound", () => {
            const nextWorker = registration.installing;
            if (!nextWorker) return;
            nextWorker.addEventListener("statechange", () => {
              if (nextWorker.state === "installed" && navigator.serviceWorker.controller) {
                setWaitingWorker(nextWorker);
              }
            });
          });
        })
        .catch(() => undefined);
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  const triggerInstall = useCallback(async (): Promise<InstallOutcome> => {
    if (!deferredPrompt) return "idle";
    setOutcome("prompting");
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      const next: InstallOutcome = choice.outcome === "accepted" ? "accepted" : "dismissed";
      setOutcome(next);
      return next;
    } catch {
      setOutcome("dismissed");
      return "dismissed";
    }
  }, [deferredPrompt]);

  const applyUpdate = useCallback(() => {
    if (!waitingWorker) return;
    waitingWorker.postMessage({ type: "SKIP_WAITING" });
    window.location.reload();
  }, [waitingWorker]);

  const value = useMemo<PwaInstallContextValue>(
    () => ({
      canInstall: Boolean(deferredPrompt),
      outcome,
      updateAvailable: Boolean(waitingWorker),
      triggerInstall,
      applyUpdate,
    }),
    [deferredPrompt, outcome, waitingWorker, triggerInstall, applyUpdate]
  );

  return (
    <PwaInstallContext.Provider value={value}>
      {children}
      {waitingWorker && !dismissUpdateBanner && (
        <div
          role="status"
          className="fixed bottom-4 right-4 z-50 flex max-w-sm items-center gap-3 rounded-xl border border-emerald-200 bg-white px-4 py-3 shadow-lg"
        >
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-foreground">Update Available</p>
            <p className="text-[11px] text-muted-foreground">
              A newer version of PacknTry is ready.
            </p>
          </div>
          <button
            type="button"
            onClick={applyUpdate}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#0E5A36] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0B472B]"
          >
            <RefreshCw className="h-3 w-3" aria-hidden="true" />
            Update
          </button>
          <button
            type="button"
            aria-label="Dismiss update notification"
            onClick={() => setDismissUpdateBanner(true)}
            className="rounded p-1 text-muted-foreground hover:bg-muted-surface"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </PwaInstallContext.Provider>
  );
}

export function usePwaInstall(): PwaInstallContextValue {
  const ctx = useContext(PwaInstallContext);
  if (!ctx) {
    throw new Error("usePwaInstall must be used within PwaInstallProvider");
  }
  return ctx;
}
