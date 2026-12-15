"use client";
import type { ReactNode } from "react";
import { useData } from "@/lib/api";
import type { AppData } from "@/lib/types";
import { Database, Loader2 } from "lucide-react";

export function DataGate({ children }: { children: (d: AppData) => ReactNode }) {
  const { data, error, isLoading } = useData();
  if (error && !data) {
    return (
      <div className="rounded-2xl bg-red-50 p-6 text-red-700 dark:bg-red-950 dark:text-red-300">
        Could not load data: {String(error.message)}
      </div>
    );
  }
  if (isLoading || !data) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-24 text-zinc-500">
        <Loader2 className="h-8 w-8 animate-spin text-brand-600" />
        <span className="text-sm font-medium">Loading Fashion Fire POS…</span>
      </div>
    );
  }
  if (data.storage === "none") {
    return (
      <div className="mx-auto my-8 max-w-lg rounded-3xl bg-white p-6 text-left ring-1 ring-zinc-200 shadow-lg dark:bg-zinc-900 dark:ring-zinc-800">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-brand-900/30 dark:text-brand-400">
            <Database size={24} />
          </div>
          <div>
            <h2 className="text-lg font-bold">Connect Firebase Firestore</h2>
            <p className="text-xs text-zinc-500">Required when deployed on Vercel cloud</p>
          </div>
        </div>
        <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-zinc-600 dark:text-zinc-300">
          <li>Open Firebase Console and enable <b>Firestore Database</b>.</li>
          <li>Go to <b>Project Settings → Service Accounts → Generate new private key</b>.</li>
          <li>Add <code>FIREBASE_PROJECT_ID</code>, <code>FIREBASE_CLIENT_EMAIL</code>, and <code>FIREBASE_PRIVATE_KEY</code> in your environment variables and redeploy.</li>
        </ol>
      </div>
    );
  }
  return <>{children(data)}</>;
}
