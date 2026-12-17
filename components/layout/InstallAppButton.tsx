"use client";
import { Download, Smartphone } from "lucide-react";
import { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function InstallAppButton({ compact = false }: { compact?: boolean }) {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isIOS, setIsIOS] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      // @ts-expect-error Safari iOS standalone flag
      window.navigator.standalone === true;
    setInstalled(standalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed) return null;

  const handleInstall = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const res = await deferredPrompt.userChoice;
      if (res.outcome === "accepted") {
        setDeferredPrompt(null);
      }
      return;
    }
    setShowGuide((prev) => !prev);
  };

  return (
    <div className="relative">
      {compact ? (
        <button
          type="button"
          onClick={handleInstall}
          className="inline-flex h-8 items-center gap-1 rounded-xl bg-brand-600 px-2.5 text-xs font-semibold text-white shadow-xs hover:bg-brand-700"
        >
          <Download size={13} /> Install App
        </button>
      ) : (
        <button
          type="button"
          onClick={handleInstall}
          className="mb-3 flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-900 px-3 py-2.5 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-800 dark:hover:bg-zinc-700"
        >
          <Smartphone size={15} /> Install Desktop / Mobile App
        </button>
      )}

      {showGuide && (
        <div className="absolute right-0 z-50 mt-2 w-64 rounded-lg border border-zinc-200 bg-white p-3 text-xs text-zinc-700 shadow-lg dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
          {isIOS ? (
            <>
              To install on iPhone/iPad: tap <strong>Share</strong> in Safari,
              then <strong>Add to Home Screen</strong>.
            </>
          ) : (
            <>
              To install: click the <strong>Install</strong> icon in your
              browser address bar, or open menu{" "}
              <strong>⋮ → Cast, save, and share → Install page as app</strong>.
            </>
          )}
        </div>
      )}
    </div>
  );
}