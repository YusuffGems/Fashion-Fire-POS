"use client";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

const Ctx = createContext<(msg: string, tone?: "ok" | "err") => void>(() => {});
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [t, setT] = useState<{ msg: string; tone: "ok" | "err"; id: number } | null>(null);
  const show = useCallback((msg: string, tone: "ok" | "err" = "ok") => {
    const id = Date.now();
    setT({ msg, tone, id });
    setTimeout(() => setT((cur) => (cur?.id === id ? null : cur)), 2600);
  }, []);
  return (
    <Ctx.Provider value={show}>
      {children}
      {t && (
        <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex justify-center px-4 md:bottom-8">
          <div className={`rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg ${t.tone === "ok" ? "bg-zinc-900 dark:bg-zinc-700" : "bg-red-600"}`}>{t.msg}</div>
        </div>
      )}
    </Ctx.Provider>
  );
}
