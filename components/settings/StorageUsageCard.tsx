"use client";
import { useMemo } from "react";
import { Card } from "@/components/ui/Card";
import type { AppData } from "@/lib/types";

const FIRESTORE_FREE_LIMIT_MB = 1024; // 1 GiB Spark free tier

export function StorageUsageCard({ data }: { data: AppData }) {
  const stats = useMemo(() => {
    const jsonString = JSON.stringify(data);
    const bytes = new Blob([jsonString]).size;
    const usedMB = bytes / (1024 * 1024);
    const remainingMB = Math.max(0, FIRESTORE_FREE_LIMIT_MB - usedMB);
    const pct = Math.min(100, (usedMB / FIRESTORE_FREE_LIMIT_MB) * 100);

    return {
      usedMB,
      remainingMB,
      pct,
      usedLabel: usedMB < 1 ? `${(bytes / 1024).toFixed(1)} KB` : `${usedMB.toFixed(2)} MB`,
      remainingLabel: `${remainingMB.toFixed(2)} MB`,
    };
  }, [data]);

  const totalDocs =
    (data.stock?.length ?? 0) +
    (data.sales?.length ?? 0) +
    (data.expenses?.length ?? 0) +
    (data.partyBills?.length ?? 0) +
    (data.partyPayments?.length ?? 0);

  return (
    <Card title="Firebase Firestore Storage (Estimated)">
      <div className="space-y-3 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-zinc-600 dark:text-zinc-300">
            Used: <b className="text-zinc-900 dark:text-white">{stats.usedLabel}</b> of{" "}
            <b>1,024 MB (1 GB)</b>
          </span>
          <span className="font-semibold text-emerald-600 dark:text-emerald-400">
            Left: {stats.remainingLabel}
          </span>
        </div>

        <div className="h-3 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
          <div
            className={`h-full transition-all ${
              stats.pct > 80 ? "bg-red-500" : stats.pct > 50 ? "bg-amber-500" : "bg-emerald-500"
            }`}
            style={{ width: `${Math.max(stats.pct, 1)}%` }}
          />
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1 text-xs text-zinc-500 sm:grid-cols-3">
          <div>Total Records: <b className="text-zinc-800 dark:text-zinc-200">{totalDocs}</b></div>
          <div>Sales Rows: <b className="text-zinc-800 dark:text-zinc-200">{data.sales?.length ?? 0}</b></div>
          <div>Stock Rows: <b className="text-zinc-800 dark:text-zinc-200">{data.stock?.length ?? 0}</b></div>
        </div>

        <p className="text-[11px] text-zinc-400">
          Estimated from loaded app data against the 1 GiB Firebase Spark free tier. Exact billing/storage totals appear in Firebase Console → Firestore → Usage.
        </p>
      </div>
    </Card>
  );
}